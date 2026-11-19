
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

    let items = [];
    let lastKey;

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

    const posts = Array.from(latestPosts.values()).map(item => {
      const event = JSON.parse(item.normalized_event);

      return {
        event_id: item.event_id,
        event_type: item.event_type,
        occurred_at: item.occurred_at,
        content: event.content
      };
    });

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json"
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
