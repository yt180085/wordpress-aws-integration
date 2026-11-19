
import { DynamoDBClient, PutItemCommand } from "@aws-sdk/client-dynamodb";

const dynamodb = new DynamoDBClient({});
const tableName = process.env.DYNAMODB_TABLE;

export const handler = async (event) => {
    console.log("Received SQS event batch");

    let processed = 0;

    for (const record of event.Records || []) {
        try {
            const payload = JSON.parse(record.body);

            const normalizedEvent = {
                event_id: payload.event_id || "unknown",
                event_type: payload.event_type || "unknown",
                source: payload.source || "wordpress",
                occurred_at: payload.occurred_at || new Date().toISOString(),
                site_url: payload.site_url || "",

                content: {
                    id: Number(payload.content?.id || 0),
                    type: payload.content?.type || "",
                    status: payload.content?.status || "",
                    title: payload.content?.title || "",
                    slug: payload.content?.slug || "",
                    url: payload.content?.url || "",
                    modified_gmt: payload.content?.modified_gmt || "",

                    // New image and content fields.
                    content_html: payload.content?.content_html || "",
                    content_text: payload.content?.content_text || "",
                    featured_image: payload.content?.featured_image || ""
                }
            };

            if (!tableName) {
                throw new Error(
                    "DYNAMODB_TABLE environment variable is missing"
                );
            }

            const item = {
                event_id: { S: normalizedEvent.event_id },
                event_type: { S: normalizedEvent.event_type },
                source: { S: normalizedEvent.source },
                occurred_at: { S: normalizedEvent.occurred_at },
                site_url: { S: normalizedEvent.site_url },

                content_id: {
                    N: String(normalizedEvent.content.id)
                },

                content_type: {
                    S: normalizedEvent.content.type
                },

                content_status: {
                    S: normalizedEvent.content.status
                },

                title: {
                    S: normalizedEvent.content.title
                },

                slug: {
                    S: normalizedEvent.content.slug
                },

                url: {
                    S: normalizedEvent.content.url
                },

                modified_gmt: {
                    S: normalizedEvent.content.modified_gmt
                },

                // Store complete WordPress content.
                content_html: {
                    S: normalizedEvent.content.content_html
                },

                content_text: {
                    S: normalizedEvent.content.content_text
                },

                featured_image: {
                    S: normalizedEvent.content.featured_image
                },

                // Preserve complete normalized event.
                normalized_event: {
                    S: JSON.stringify(normalizedEvent)
                },

                processed_at: {
                    S: new Date().toISOString()
                }
            };

            await dynamodb.send(
                new PutItemCommand({
                    TableName: tableName,
                    Item: item
                })
            );

            console.log(
                "Saved event to DynamoDB:",
                normalizedEvent.event_id
            );

            processed++;

        } catch (error) {
            console.error(
                "Failed to process message:",
                record.messageId,
                error
            );

            throw error;
        }
    }

    return {
        statusCode: 200,
        body: JSON.stringify({
            success: true,
            processed
        })
    };
};
