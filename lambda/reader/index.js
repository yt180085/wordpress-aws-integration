
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";

import {
    DynamoDBDocumentClient,
    ScanCommand
} from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
const db = DynamoDBDocumentClient.from(client);

export const handler = async () => {
    try {
        const tableName = process.env.DYNAMODB_TABLE;

        if (!tableName) {
            throw new Error("DYNAMODB_TABLE environment variable is missing");
        }

        let items = [];
        let lastKey;

        // Read all DynamoDB records.
        do {
            const result = await db.send(
                new ScanCommand({
                    TableName: tableName,
                    ExclusiveStartKey: lastKey
                })
            );

            items = items.concat(result.Items || []);
            lastKey = result.LastEvaluatedKey;

        } while (lastKey);

        // Find the latest published event for each WordPress content ID.
        const latestPosts = new Map();

        for (const item of items) {
            if (item.source !== "wordpress") continue;
            if (item.content_status !== "publish") continue;

            const existing = latestPosts.get(item.content_id);

            if (
                !existing ||
                new Date(item.occurred_at) >
                    new Date(existing.occurred_at)
            ) {
                latestPosts.set(item.content_id, item);
            }
        }

        // Prepare frontend response.
        const posts = Array.from(latestPosts.values()).map(item => {
            let event = {};

            try {
                event = JSON.parse(item.normalized_event || "{}");
            } catch (error) {
                console.error(
                    "Invalid normalized event:",
                    item.event_id
                );
            }

            return {
                event_id: item.event_id,
                event_type: item.event_type,
                occurred_at: item.occurred_at,

                content: event.content || {
                    id: Number(item.content_id || 0),
                    type: item.content_type || "",
                    status: item.content_status || "",
                    title: item.title || "",
                    slug: item.slug || "",
                    url: item.url || "",
                    modified_gmt: item.modified_gmt || "",
                    content_html: item.content_html || "",
                    content_text: item.content_text || "",
                    featured_image: item.featured_image || ""
                },

                // Event Management fields.
                event_details: event.event_details || {},
                event_categories: event.event_categories || []
            };
        });

        return {
            statusCode: 200,

            headers: {
                "Content-Type": "application/json",
                "Access-Control-Allow-Origin": "*"
            },

            body: JSON.stringify({
                success: true,
                total_items: posts.length,
                items: posts
            })
        };

    } catch (error) {
        console.error(error);

        return {
            statusCode: 500,

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                success: false,
                message: "Unable to retrieve content"
            })
        };
    }
};
