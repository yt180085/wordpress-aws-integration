
<?php
/**
 * Plugin Name: CMS Event Bridge
 * Description: Captures WordPress content events and sends them to AWS.
 * Version: 1.2.0
 * Author: Your Project
 */

if (!defined('ABSPATH')) {
    exit;
}

add_action('transition_post_status', 'ceb_capture_content_event', 10, 3);

function ceb_capture_content_event($new_status, $old_status, $post)
{
    // Only process published content.
    if ($new_status !== 'publish') {
        return;
    }

    // Ignore autosaves and revisions.
    if (wp_is_post_autosave($post->ID) || wp_is_post_revision($post->ID)) {
        return;
    }

    // Only process posts and pages.
    if (!in_array($post->post_type, ['post', 'page'], true)) {
        return;
    }

    // Identify event type.
    $event_type = ($old_status === 'publish')
        ? 'content.updated'
        : 'content.created';

    // Get complete WordPress content with Image blocks rendered.
    $content_html = apply_filters(
        'the_content',
        $post->post_content
    );

    // Get featured image URL if available.
    $featured_image = get_the_post_thumbnail_url(
        $post->ID,
        'full'
    );

    // Build event payload.
    $event = [
        'event_id' => wp_generate_uuid4(),
        'event_type' => $event_type,
        'source' => 'wordpress',
        'occurred_at' => gmdate('c'),
        'site_url' => get_site_url(),

        'content' => [
            'id' => (int) $post->ID,
            'type' => $post->post_type,
            'status' => $new_status,
            'title' => get_the_title($post),
            'slug' => $post->post_name,
            'url' => get_permalink($post),
            'modified_gmt' => $post->post_modified_gmt,

            // New fields.
            'content_html' => $content_html,
            'content_text' => wp_strip_all_tags($content_html),
            'featured_image' => $featured_image ?: null,
        ],
    ];

    // Keep a local log for debugging.
    error_log(
        '[CMS Event Bridge] ' . wp_json_encode($event)
    );

    // Check AWS secret.
    if (!defined('CMS_API_SECRET') || empty(CMS_API_SECRET)) {
        error_log(
            '[CMS Event Bridge] AWS API secret is not configured.'
        );
        return;
    }

    // Send event to AWS API Gateway.
    $response = wp_remote_post(
        AMAZON_EVENTS_URL,
        [
            'method' => 'POST',
            'timeout' => 15,
            'headers' => [
                'Content-Type' => 'application/json',
                'x-cms-secret' => CMS_API_SECRET,
            ],
            'body' => wp_json_encode($event),
        ]
    );

    // Handle connection errors.
    if (is_wp_error($response)) {
        error_log(
            '[CMS Event Bridge] AWS request failed: ' .
            $response->get_error_message()
        );
        return;
    }

    // Check AWS response.
    $status_code = wp_remote_retrieve_response_code($response);
    $response_body = wp_remote_retrieve_body($response);

    if ($status_code >= 200 && $status_code < 300) {
        error_log(
            '[CMS Event Bridge] AWS event sent successfully. HTTP ' .
            $status_code . '. Response: ' . $response_body
        );
    } else {
        error_log(
            '[CMS Event Bridge] AWS returned HTTP ' .
            $status_code . '. Response: ' . $response_body
        );
    }
}
