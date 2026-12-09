<?php
/**
 * Plugin Name: CMS Event Bridge
 * Description: Manages event submissions, approvals and AWS integration.
 * Version: 1.5.0
 * Author: Your Project
 */

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Register roles and capabilities.
 */
function ceb_register_event_roles()
{
    $user_caps = [
        'read' => true,
        'edit_events' => true,
        'create_events' => true,
        'upload_files' => true,
    ];

    $publisher_caps = [
        'read' => true,
        'edit_posts' => true,
        'edit_events' => true,
        'read_private_events' => true,
        'review_events' => true,
    ];

    if (!get_role('event_user')) {
        add_role('event_user', 'Event User', $user_caps);
    }

    if (!get_role('event_publisher')) {
        add_role('event_publisher', 'Event Publisher', $publisher_caps);
    }

    $user_role = get_role('event_user');
    if ($user_role) {
        foreach ($user_caps as $cap => $grant) {
            $user_role->add_cap($cap, $grant);
        }
        foreach ([
            'edit_event', 'edit_others_events', 'edit_private_events',
            'edit_published_events', 'publish_events', 'read_private_events',
            'delete_events', 'review_events',
        ] as $cap) {
            $user_role->remove_cap($cap);
        }
    }

    $publisher_role = get_role('event_publisher');
    if ($publisher_role) {
        foreach ($publisher_caps as $cap => $grant) {
            $publisher_role->add_cap($cap, $grant);
        }
        foreach ([
            'edit_event', 'edit_others_events', 'edit_private_events',
            'edit_published_events', 'publish_events', 'read_private_events',
            'create_events', 'delete_events', 'delete_event',
            'delete_others_events', 'upload_files',
        ] as $cap) {
            $publisher_role->remove_cap($cap);
        }
    }

    $admin_role = get_role('administrator');
    if ($admin_role) {
        foreach ([
            'edit_event', 'read_event', 'delete_event', 'edit_events',
            'edit_others_events', 'publish_events', 'read_private_events',
            'delete_events', 'delete_private_events', 'delete_published_events',
            'delete_others_events', 'edit_private_events', 'edit_published_events',
            'create_events', 'review_events', 'upload_files',
        ] as $cap) {
            $admin_role->add_cap($cap);
        }
    }
}
add_action('init', 'ceb_register_event_roles', 0);

/** Register the Event post type. */
function ceb_register_event_post_type()
{
    $labels = [
        'name' => 'Events',
        'singular_name' => 'Event',
        'add_new' => 'Add New Event',
        'add_new_item' => 'Add New Event',
        'edit_item' => 'Edit Event',
        'new_item' => 'New Event',
        'view_item' => 'View Event',
        'search_items' => 'Search Events',
        'not_found' => 'No events found',
        'menu_name' => 'Events',
    ];

    $event_capabilities = [
        'edit_post' => 'edit_event',
        'read_post' => 'read_event',
        'delete_post' => 'delete_event',
        'edit_posts' => 'edit_events',
        'edit_others_posts' => 'edit_others_events',
        'publish_posts' => 'publish_events',
        'read_private_posts' => 'read_private_events',
        'delete_posts' => 'delete_events',
        'delete_private_posts' => 'delete_private_events',
        'delete_published_posts' => 'delete_published_events',
        'delete_others_posts' => 'delete_others_events',
        'edit_private_posts' => 'edit_private_events',
        'edit_published_posts' => 'edit_published_events',
        'create_posts' => 'create_events',
    ];

    register_post_type('event', [
        'labels' => $labels,
        'public' => true,
        'show_ui' => true,
        'show_in_menu' => true,
        'show_in_rest' => true,
        'supports' => ['title', 'editor', 'excerpt', 'thumbnail', 'author'],
        'has_archive' => true,
        'rewrite' => ['slug' => 'events'],
        'capability_type' => ['event', 'events'],
        'capabilities' => $event_capabilities,
        'map_meta_cap' => true,
    ]);
}
add_action('init', 'ceb_register_event_post_type', 1);

/** Register Event Category taxonomy. */
function ceb_register_event_category_taxonomy()
{
    register_taxonomy('event_category', ['event'], [
        'labels' => [
            'name' => 'Event Categories',
            'singular_name' => 'Event Category',
            'search_items' => 'Search Event Categories',
            'all_items' => 'All Event Categories',
            'edit_item' => 'Edit Event Category',
            'add_new_item' => 'Add New Event Category',
            'menu_name' => 'Event Categories',
        ],
        'public' => true,
        'hierarchical' => true,
        'show_ui' => true,
        'show_admin_column' => true,
        'show_in_rest' => true,
        'capabilities' => [
            'manage_terms' => 'manage_categories',
            'edit_terms' => 'manage_categories',
            'delete_terms' => 'manage_categories',
            'assign_terms' => 'edit_events',
        ],
        'rewrite' => ['slug' => 'event-category'],
    ]);
}
add_action('init', 'ceb_register_event_category_taxonomy', 2);

/** Add starter categories so Event Users can select a category immediately. */
function ceb_seed_event_categories()
{
    $default_categories = [
        'Conference',
        'Workshop',
        'Seminar',
        'Sports',
        'Cultural Event',
        'Other',
    ];

    foreach ($default_categories as $category_name) {
        if (!term_exists($category_name, 'event_category')) {
            wp_insert_term($category_name, 'event_category');
        }
    }
}
add_action('init', 'ceb_seed_event_categories', 5);

/** Register the separate Rejected status. */
function ceb_register_rejected_status()
{
    register_post_status('rejected', [
        'label' => 'Rejected',
        'public' => false,
        'internal' => false,
        'protected' => true,
        'exclude_from_search' => true,
        'show_in_admin_all_list' => true,
        'show_in_admin_status_list' => true,
        'label_count' => _n_noop(
            'Rejected <span class="count">(%s)</span>',
            'Rejected <span class="count">(%s)</span>'
        ),
    ]);
}
add_action('init', 'ceb_register_rejected_status', 3);

/** Restrict Event User to their own events; Publisher and Admin see all. */
function ceb_filter_event_admin_list($query)
{
    if (!is_admin() || !$query->is_main_query() || $query->get('post_type') !== 'event') {
        return;
    }

    if (current_user_can('manage_options') || current_user_can('review_events')) {
        $query->set('author', '');
        $query->set('perm', '');
        return;
    }

    if (in_array('event_user', wp_get_current_user()->roles, true)) {
        $query->set('author', get_current_user_id());
        $query->set('perm', '');
    }
}
add_action('pre_get_posts', 'ceb_filter_event_admin_list');

/** Ensure Publisher cannot edit or delete Event posts, including by direct URL. */
function ceb_block_publisher_event_mutations($caps, $cap, $user_id, $args)
{
    if (!in_array($cap, ['edit_post', 'delete_post'], true) || empty($args[0])) {
        return $caps;
    }

    $post = get_post((int) $args[0]);
    if (!$post || $post->post_type !== 'event') {
        return $caps;
    }

    $user = get_userdata($user_id);
    if (
        $user &&
        in_array('event_publisher', (array) $user->roles, true) &&
        !user_can($user_id, 'manage_options')
    ) {
        return ['do_not_allow'];
    }

    return $caps;
}
add_filter('map_meta_cap', 'ceb_block_publisher_event_mutations', 10, 4);

/** Add event detail fields to the Event editor. */
function ceb_add_event_details_meta_box()
{
    add_meta_box(
        'ceb_event_details',
        'Event Details and Organizer Information',
        'ceb_render_event_details_meta_box',
        'event',
        'normal',
        'high'
    );
}
add_action('add_meta_boxes_event', 'ceb_add_event_details_meta_box');

function ceb_render_event_details_meta_box($post)
{
    wp_nonce_field('ceb_save_event_details', 'ceb_event_details_nonce');

    $fields = [
        'event_date' => get_post_meta($post->ID, '_ceb_event_date', true),
        'start_time' => get_post_meta($post->ID, '_ceb_start_time', true),
        'end_time' => get_post_meta($post->ID, '_ceb_end_time', true),
        'venue' => get_post_meta($post->ID, '_ceb_venue', true),
        'organizer_name' => get_post_meta($post->ID, '_ceb_organizer_name', true),
        'mobile' => get_post_meta($post->ID, '_ceb_mobile', true),
        'email' => get_post_meta($post->ID, '_ceb_email', true),
        'registration_url' => get_post_meta($post->ID, '_ceb_registration_url', true),
        'capacity' => get_post_meta($post->ID, '_ceb_capacity', true),
    ];
    ?>
    <style>
        .ceb-fields { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px 20px; }
        .ceb-field label { display:block; font-weight:600; margin-bottom:5px; }
        .ceb-field input { width:100%; max-width:100%; }
        @media(max-width:700px) { .ceb-fields { grid-template-columns:1fr; } }
    </style>
    <div class="ceb-fields">
        <div class="ceb-field">
            <label for="ceb_event_date">Event date *</label>
            <input type="date" id="ceb_event_date" name="ceb_event_date" value="<?php echo esc_attr($fields['event_date']); ?>" required>
        </div>
        <div class="ceb-field">
            <label for="ceb_venue">Venue *</label>
            <input type="text" id="ceb_venue" name="ceb_venue" value="<?php echo esc_attr($fields['venue']); ?>" required>
        </div>
        <div class="ceb-field">
            <label for="ceb_start_time">Start time *</label>
            <input type="time" id="ceb_start_time" name="ceb_start_time" value="<?php echo esc_attr($fields['start_time']); ?>" required>
        </div>
        <div class="ceb-field">
            <label for="ceb_end_time">End time *</label>
            <input type="time" id="ceb_end_time" name="ceb_end_time" value="<?php echo esc_attr($fields['end_time']); ?>" required>
        </div>
        <div class="ceb-field">
            <label for="ceb_organizer_name">Organizer name</label>
            <input type="text" id="ceb_organizer_name" name="ceb_organizer_name" value="<?php echo esc_attr($fields['organizer_name']); ?>">
        </div>
        <div class="ceb-field">
            <label for="ceb_mobile">Mobile number *</label>
            <input type="tel" id="ceb_mobile" name="ceb_mobile" value="<?php echo esc_attr($fields['mobile']); ?>" required>
        </div>
        <div class="ceb-field">
            <label for="ceb_email">Email address *</label>
            <input type="email" id="ceb_email" name="ceb_email" value="<?php echo esc_attr($fields['email']); ?>" required>
        </div>
        <div class="ceb-field">
            <label for="ceb_registration_url">Registration URL</label>
            <input type="url" id="ceb_registration_url" name="ceb_registration_url" value="<?php echo esc_attr($fields['registration_url']); ?>" placeholder="https://">
        </div>
        <div class="ceb-field">
            <label for="ceb_capacity">Maximum attendee capacity</label>
            <input type="number" min="1" step="1" id="ceb_capacity" name="ceb_capacity" value="<?php echo esc_attr($fields['capacity']); ?>">
        </div>
    </div>
    <p class="description">Choose an Event Category in the Event Categories panel and set the Event Image using the Featured Image panel.</p>
    <?php
}

/** Save event metadata for users who are allowed to edit that event. */
function ceb_save_event_details($post_id)
{
    if (
        !isset($_POST['ceb_event_details_nonce']) ||
        !wp_verify_nonce(sanitize_text_field(wp_unslash($_POST['ceb_event_details_nonce'])), 'ceb_save_event_details')
    ) {
        return;
    }

    if (defined('DOING_AUTOSAVE') && DOING_AUTOSAVE) {
        return;
    }

    if (wp_is_post_revision($post_id) || get_post_type($post_id) !== 'event') {
        return;
    }

    if (!current_user_can('edit_post', $post_id)) {
        $post = get_post($post_id);

        $is_event_owner_submission = (
            $post &&
            $post->post_type === 'event' &&
            (int) $post->post_author === get_current_user_id() &&
            in_array('event_user', wp_get_current_user()->roles, true) &&
            in_array($post->post_status, ['pending', 'draft'], true)
        );

        $is_administrator = current_user_can('manage_options')
            && current_user_can('edit_post', $post_id);

        if (!$is_event_owner_submission && !$is_administrator) {
            return;
        }
    }

    $text_fields = [
        'event_date' => '_ceb_event_date',
        'start_time' => '_ceb_start_time',
        'end_time' => '_ceb_end_time',
        'venue' => '_ceb_venue',
        'organizer_name' => '_ceb_organizer_name',
        'mobile' => '_ceb_mobile',
    ];

    foreach ($text_fields as $field => $meta_key) {
        $input_key = 'ceb_' . $field;
        if (isset($_POST[$input_key])) {
            $value = sanitize_text_field(wp_unslash($_POST[$input_key]));
            update_post_meta($post_id, $meta_key, $value);
        }
    }

    if (isset($_POST['ceb_email'])) {
        $email = sanitize_email(wp_unslash($_POST['ceb_email']));
        update_post_meta($post_id, '_ceb_email', $email);
    }

    if (isset($_POST['ceb_registration_url'])) {
        $url = esc_url_raw(wp_unslash($_POST['ceb_registration_url']));
        update_post_meta($post_id, '_ceb_registration_url', $url);
    }

    if (isset($_POST['ceb_capacity'])) {
        $capacity = absint($_POST['ceb_capacity']);
        update_post_meta($post_id, '_ceb_capacity', $capacity);
    }
}
add_action('save_post_event', 'ceb_save_event_details');

/** Add review link to Publisher's Events list. */
function ceb_add_review_link($actions, $post)
{
    if (
        $post->post_type === 'event' &&
        current_user_can('review_events') &&
        !current_user_can('manage_options')
    ) {
        unset($actions['edit'], $actions['inline hide-if-no-js'], $actions['trash'], $actions['delete']);
        $review_url = add_query_arg(
            ['page' => 'ceb-review-event', 'post_id' => $post->ID],
            admin_url('admin.php')
        );
        $actions['ceb_review'] = '<a href="' . esc_url($review_url) . '">Review details</a>';
    }
    return $actions;
}
add_filter('post_row_actions', 'ceb_add_review_link', 10, 2);

/** Remove bulk edit and delete actions for Publisher. */
function ceb_remove_publisher_bulk_actions($actions)
{
    if (current_user_can('review_events') && !current_user_can('manage_options')) {
        unset($actions['edit'], $actions['trash']);
    }
    return $actions;
}
add_filter('bulk_actions-edit-event', 'ceb_remove_publisher_bulk_actions');

/** Add a read-only review screen for Publisher. */
function ceb_register_review_page()
{
    add_submenu_page(
        null,
        'Review Event',
        'Review Event',
        'review_events',
        'ceb-review-event',
        'ceb_render_review_page'
    );
}
add_action('admin_menu', 'ceb_register_review_page');

function ceb_render_review_page()
{
    if (!current_user_can('review_events')) {
        wp_die('You are not allowed to review events.');
    }

    $post_id = isset($_GET['post_id']) ? absint($_GET['post_id']) : 0;
    $post = get_post($post_id);
    if (!$post || $post->post_type !== 'event') {
        wp_die('Event not found.');
    }

    $meta = [
        'Event date' => get_post_meta($post_id, '_ceb_event_date', true),
        'Start time' => get_post_meta($post_id, '_ceb_start_time', true),
        'End time' => get_post_meta($post_id, '_ceb_end_time', true),
        'Venue' => get_post_meta($post_id, '_ceb_venue', true),
        'Organizer' => get_post_meta($post_id, '_ceb_organizer_name', true),
        'Mobile' => get_post_meta($post_id, '_ceb_mobile', true),
        'Email' => get_post_meta($post_id, '_ceb_email', true),
        'Registration URL' => get_post_meta($post_id, '_ceb_registration_url', true),
        'Capacity' => get_post_meta($post_id, '_ceb_capacity', true),
    ];
    $categories = get_the_terms($post_id, 'event_category');
    ?>
    <div class="wrap">
        <h1>Review Event Submission</h1>
        <h2><?php echo esc_html(get_the_title($post)); ?></h2>
        <p><strong>Status:</strong> <?php echo esc_html(get_post_status_object($post->post_status)->label); ?></p>
        <h3>Description</h3>
        <div style="background:#fff;border:1px solid #ccd0d4;padding:16px;max-width:900px;">
            <?php echo wp_kses_post(wpautop($post->post_content)); ?>
        </div>
        <h3>Event details</h3>
        <table class="widefat striped" style="max-width:900px;"><tbody>
            <?php foreach ($meta as $label => $value) : ?>
                <tr><th style="width:220px;"><?php echo esc_html($label); ?></th><td><?php echo esc_html($value !== '' ? $value : 'Not provided'); ?></td></tr>
            <?php endforeach; ?>
            <tr><th>Category</th><td><?php echo esc_html($categories && !is_wp_error($categories) ? implode(', ', wp_list_pluck($categories, 'name')) : 'Not selected'); ?></td></tr>
        </tbody></table>
        <h3>Event image</h3>
        <?php
        if (has_post_thumbnail($post_id)) {
            echo get_the_post_thumbnail($post_id, 'large', ['style' => 'max-width:500px;height:auto;']);
        } else {
            echo '<p>No event image uploaded.</p>';
        }
        ?>
        <?php if ($post->post_status === 'pending') : ?>
            <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>" style="margin-top:24px;display:flex;gap:12px;">
                <?php wp_nonce_field('ceb_review_event_' . $post_id); ?>
                <input type="hidden" name="action" value="ceb_process_event_review">
                <input type="hidden" name="post_id" value="<?php echo esc_attr($post_id); ?>">
                <button class="button button-primary" type="submit" name="review_decision" value="approve">Approve &amp; Publish</button>
                <button class="button" type="submit" name="review_decision" value="reject" onclick="return confirm('Reject this event submission?');">Reject</button>
            </form>
        <?php endif; ?>
        <p style="margin-top:20px;"><a href="<?php echo esc_url(admin_url('edit.php?post_type=event')); ?>">Back to Events</a></p>
    </div>
    <?php
}

/** Process Publisher approval or rejection. */
function ceb_process_event_review()
{
    if (!current_user_can('review_events')) {
        wp_die('You are not allowed to review events.');
    }

    $post_id = isset($_POST['post_id']) ? absint($_POST['post_id']) : 0;
    if (!$post_id) {
        wp_die('Invalid event.');
    }

    check_admin_referer('ceb_review_event_' . $post_id);

    $post = get_post($post_id);
    if (!$post || $post->post_type !== 'event' || $post->post_status !== 'pending') {
        wp_die('This event is not available for review.');
    }

    $decision = isset($_POST['review_decision'])
        ? sanitize_key(wp_unslash($_POST['review_decision']))
        : '';

    if ($decision === 'approve') {
        $new_status = 'publish';
        $notice = 'approved';
    } elseif ($decision === 'reject') {
        $new_status = 'rejected';
        $notice = 'rejected';
    } else {
        wp_die('Invalid review decision.');
    }

    $result = wp_update_post(['ID' => $post_id, 'post_status' => $new_status], true);
    if (is_wp_error($result)) {
        wp_die(esc_html($result->get_error_message()));
    }

    wp_safe_redirect(add_query_arg(
        'ceb_notice',
        $notice,
        admin_url('edit.php?post_type=event')
    ));
    exit;
}
add_action('admin_post_ceb_process_event_review', 'ceb_process_event_review');

/** Display approval/rejection confirmation. */
function ceb_event_review_notice()
{
    if (!isset($_GET['ceb_notice']) || !current_user_can('edit_events')) {
        return;
    }
    $notice = sanitize_key($_GET['ceb_notice']);
    if ($notice === 'approved') {
        echo '<div class="notice notice-success is-dismissible"><p>Event approved and published successfully.</p></div>';
    } elseif ($notice === 'rejected') {
        echo '<div class="notice notice-warning is-dismissible"><p>Event rejected successfully.</p></div>';
    }
}
add_action('admin_notices', 'ceb_event_review_notice');

/** Capture published Posts, Pages and Events and send to AWS. */
add_action('transition_post_status', 'ceb_capture_content_event', 10, 3);
function ceb_capture_content_event($new_status, $old_status, $post)
{
    $diagnostic_file = dirname(ABSPATH, 2) . DIRECTORY_SEPARATOR . 'cms-event-bridge-debug.log';

    $trace = wp_debug_backtrace_summary();

    file_put_contents(
        $diagnostic_file,
        '[DIAGNOSTIC] Post ID: ' . $post->ID .
        ' | Old status: ' . $old_status .
        ' | New status: ' . $new_status .
        ' | Request: ' . ($_SERVER['REQUEST_URI'] ?? 'unknown') .
        ' | REST: ' . (defined('REST_REQUEST') && REST_REQUEST ? 'yes' : 'no') .
        ' | Trace: ' . $trace .
        ' | Time: ' . date('Y-m-d H:i:s') . PHP_EOL,
        FILE_APPEND | LOCK_EX
    );
    if ($new_status !== 'publish') {
        return;
    }

    if (wp_is_post_autosave($post->ID) || wp_is_post_revision($post->ID)) {
        return;
    }

    if (!in_array($post->post_type, ['post', 'page', 'event'], true)) {
        return;
    }

    $event_type = ($old_status === 'publish') ? 'content.updated' : 'content.created';
    $content_html = apply_filters('the_content', $post->post_content);
    $featured_image = get_the_post_thumbnail_url($post->ID, 'full');

    $event_details = [
        'event_date' => get_post_meta($post->ID, '_ceb_event_date', true),
        'start_time' => get_post_meta($post->ID, '_ceb_start_time', true),
        'end_time' => get_post_meta($post->ID, '_ceb_end_time', true),
        'venue' => get_post_meta($post->ID, '_ceb_venue', true),
        'organizer_name' => get_post_meta($post->ID, '_ceb_organizer_name', true),
        'mobile' => get_post_meta($post->ID, '_ceb_mobile', true),
        'email' => get_post_meta($post->ID, '_ceb_email', true),
        'registration_url' => get_post_meta($post->ID, '_ceb_registration_url', true),
        'capacity' => get_post_meta($post->ID, '_ceb_capacity', true),
    ];

    $category_terms = get_the_terms($post->ID, 'event_category');
    $event_categories = ($category_terms && !is_wp_error($category_terms))
        ? wp_list_pluck($category_terms, 'name')
        : [];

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
            'content_html' => $content_html,
            'content_text' => wp_strip_all_tags($content_html),
            'featured_image' => $featured_image ?: null,
            'event_details' => $event_details,
            'event_categories' => $event_categories,
        ],
    ];

    // Write event payload to a dedicated local debug file.
        $local_log_file = dirname(ABSPATH, 2) . DIRECTORY_SEPARATOR . 'cms-event-bridge-debug.log';

        file_put_contents(
            $local_log_file,
            '[' . date('Y-m-d H:i:s') . '] ' . wp_json_encode($event, JSON_PRETTY_PRINT) . PHP_EOL . PHP_EOL,
            FILE_APPEND | LOCK_EX
        );

        error_log('[CMS Event Bridge] ' . wp_json_encode($event));

    // Local testing safety switch: never send local test events to AWS.
    if (defined('CEB_DISABLE_AWS_SYNC') && CEB_DISABLE_AWS_SYNC === true) {
        error_log('[CMS Event Bridge] AWS sync disabled by local configuration.');
        return;
    }

    if (!defined('CMS_API_SECRET') || empty(CMS_API_SECRET) || !defined('AMAZON_EVENTS_URL')) {
        error_log('[CMS Event Bridge] AWS configuration is missing.');
        return;
    }

    $response = wp_remote_post(AMAZON_EVENTS_URL, [
        'method' => 'POST',
        'timeout' => 15,
        'headers' => [
            'Content-Type' => 'application/json',
            'x-cms-secret' => CMS_API_SECRET,
        ],
        'body' => wp_json_encode($event),
    ]);

    if (is_wp_error($response)) {
        error_log('[CMS Event Bridge] AWS request failed: ' . $response->get_error_message());
        return;
    }

    $status_code = wp_remote_retrieve_response_code($response);
    $response_body = wp_remote_retrieve_body($response);

    if ($status_code >= 200 && $status_code < 300) {
        error_log('[CMS Event Bridge] AWS event sent successfully. HTTP ' . $status_code . '. Response: ' . $response_body);
    } else {
        error_log('[CMS Event Bridge] AWS returned HTTP ' . $status_code . '. Response: ' . $response_body);
    }
}

/**
 * Add Status column immediately after the Event Title.
 */
add_filter('manage_event_posts_columns', 'ceb_add_event_status_column');

function ceb_add_event_status_column($columns) {

    $new_columns = array();

    foreach ($columns as $key => $label) {

        $new_columns[$key] = $label;

        if ($key === 'title') {
            $new_columns['ceb_event_status'] = 'Status';
        }
    }

    return $new_columns;
}

/**
 * Display event status in the custom Status column.
 */
add_action(
    'manage_event_posts_custom_column',
    'ceb_display_event_status_column',
    10,
    2
);

function ceb_display_event_status_column($column, $post_id) {

    if ($column !== 'ceb_event_status') {
        return;
    }

    $status = get_post_status($post_id);

    $statuses = array(
        'publish' => 'Approved / Published',
        'rejected' => 'Rejected',
        'pending' => 'Pending',
        'draft' => 'Draft',
    );

    echo esc_html(
        isset($statuses[$status])
            ? $statuses[$status]
            : ucfirst($status)
    );
}


/**
 * Display event details on the public single Event page.
 * This keeps the existing Astra theme and works with the current Event fields.
 */
function ceb_display_public_event_details($content)
{
    if (!is_singular('event') || !in_the_loop() || !is_main_query()) {
        return $content;
    }

    $post_id = get_the_ID();

    if (!$post_id || get_post_type($post_id) !== 'event') {
        return $content;
    }

    $details = [
        'Event date' => get_post_meta($post_id, '_ceb_event_date', true),
        'Start time' => get_post_meta($post_id, '_ceb_start_time', true),
        'End time' => get_post_meta($post_id, '_ceb_end_time', true),
        'Venue' => get_post_meta($post_id, '_ceb_venue', true),
        'Organizer' => get_post_meta($post_id, '_ceb_organizer_name', true),
        'Mobile' => get_post_meta($post_id, '_ceb_mobile', true),
        'Email' => get_post_meta($post_id, '_ceb_email', true),
        'Registration URL' => get_post_meta($post_id, '_ceb_registration_url', true),
        'Capacity' => get_post_meta($post_id, '_ceb_capacity', true),
    ];

    $categories = get_the_terms($post_id, 'event_category');
    $category_names = ($categories && !is_wp_error($categories))
        ? wp_list_pluck($categories, 'name')
        : [];

    ob_start();
    ?>
    <section class="ceb-public-event-details">
        <h2>Event Information</h2>

        <?php if (has_post_thumbnail($post_id)) : ?>
            <div class="ceb-public-event-image">
                <?php echo get_the_post_thumbnail($post_id, 'large', ['loading' => 'lazy']); ?>
            </div>
        <?php endif; ?>

        <table class="ceb-public-event-table">
            <tbody>
                <?php foreach ($details as $label => $value) : ?>
                    <?php if ($value !== '' && $value !== null) : ?>
                        <tr>
                            <th scope="row"><?php echo esc_html($label); ?></th>
                            <td>
                                <?php
                                if ($label === 'Email') {
                                    echo '<a href="mailto:' . esc_attr($value) . '">' . esc_html($value) . '</a>';
                                } elseif ($label === 'Mobile') {
                                    echo '<a href="tel:' . esc_attr(preg_replace('/[^0-9+]/', '', $value)) . '">' . esc_html($value) . '</a>';
                                } elseif ($label === 'Registration URL') {
                                    $safe_url = esc_url($value);
                                    if ($safe_url) {
                                        echo '<a href="' . $safe_url . '" target="_blank" rel="noopener noreferrer">Register for this event</a>';
                                    }
                                } else {
                                    echo esc_html($value);
                                }
                                ?>
                            </td>
                        </tr>
                    <?php endif; ?>
                <?php endforeach; ?>

                <?php if (!empty($category_names)) : ?>
                    <tr>
                        <th scope="row">Category</th>
                        <td><?php echo esc_html(implode(', ', $category_names)); ?></td>
                    </tr>
                <?php endif; ?>
            </tbody>
        </table>
    </section>

    <style>
        .ceb-public-event-details { margin-top: 32px; }
        .ceb-public-event-image { margin: 16px 0 24px; }
        .ceb-public-event-image img { display: block; max-width: 100%; height: auto; }
        .ceb-public-event-table { width: 100%; border-collapse: collapse; }
        .ceb-public-event-table th,
        .ceb-public-event-table td { padding: 12px; border: 1px solid #e5e5e5; text-align: left; }
        .ceb-public-event-table th { width: 32%; }
        @media (max-width: 600px) {
            .ceb-public-event-table th,
            .ceb-public-event-table td { padding: 8px; }
        }
    </style>
    <?php

    return $content . ob_get_clean();
}
add_filter('the_content', 'ceb_display_public_event_details', 20);
