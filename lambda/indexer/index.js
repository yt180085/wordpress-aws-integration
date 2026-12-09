
import {
    DynamoDBClient,
    ScanCommand
} from "@aws-sdk/client-dynamodb";

import {
    S3Client,
    PutObjectCommand
} from "@aws-sdk/client-s3";

import {
    unmarshall
} from "@aws-sdk/util-dynamodb";

const dynamodb = new DynamoDBClient({});
const s3 = new S3Client({});

export const handler = async () => {
    const tableName = process.env.DYNAMODB_TABLE;
    const bucketName = process.env.S3_BUCKET;

    if (!tableName || !bucketName) {
        throw new Error(
            "Missing DYNAMODB_TABLE or S3_BUCKET environment variable"
        );
    }

    console.log("Reading records from DynamoDB:", tableName);

    const items = [];
    let lastKey;

    // Read all DynamoDB records.
    do {
        const response = await dynamodb.send(
            new ScanCommand({
                TableName: tableName,
                ExclusiveStartKey: lastKey
            })
        );

        items.push(
            ...(response.Items || []).map(item => unmarshall(item))
        );

        lastKey = response.LastEvaluatedKey;

    } while (lastKey);

    // Build S3 catalogue.
    const catalogue = {
        generated_at: new Date().toISOString(),
        total_items: items.length,

        items: items.map(item => {
            let normalizedEvent = {};

            try {
                normalizedEvent = JSON.parse(
                    item.normalized_event || "{}"
                );
            } catch (error) {
                console.error(
                    "Invalid normalized event:",
                    item.event_id
                );
            }

            return {
                event_id: item.event_id,
                event_type: item.event_type,
                source: item.source,
                occurred_at: item.occurred_at,
                site_url: item.site_url,

                content: normalizedEvent.content || {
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

                // WordPress Event Management fields.
                event_details: normalizedEvent.event_details || {},

                event_categories: normalizedEvent.event_categories || []
            };
        })
    };

    const body = JSON.stringify(catalogue, null, 2);

    // Upload catalogue to S3.
    await s3.send(
        new PutObjectCommand({
            Bucket: bucketName,
            Key: "catalogue.json",
            Body: body,
            ContentType: "application/json"
        })
    );

    console.log("Catalogue uploaded successfully");
    console.log("Total records:", items.length);

    return {
        success: true,
        total_items: items.length,
        bucket: bucketName,
        key: "catalogue.json"
    };
};
