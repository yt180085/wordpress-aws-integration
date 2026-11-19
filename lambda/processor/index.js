
import { SQSClient, SendMessageCommand } from "@aws-sdk/client-sqs";

const sqs = new SQSClient({ region: "ap-southeast-2" });

const QUEUE_URL =
  "https://sqs.ap-southeast-2.amazonaws.com/072128243432/MyDemoQueue";

const CMS_API_SECRET = process.env.CMS_API_SECRET;

export const handler = async (event) => {
  try {
    // Verify the shared secret
    const suppliedSecret = event.headers?.["x-cms-secret"];

    if (!CMS_API_SECRET || suppliedSecret !== CMS_API_SECRET) {
      return {
        statusCode: 401,
        body: JSON.stringify({
          success: false,
          message: "Unauthorized"
        })
      };
    }

    // Read the incoming event
    const payload =
      typeof event.body === "string"
        ? JSON.parse(event.body)
        : event;

    // Send event to SQS
    const result = await sqs.send(
      new SendMessageCommand({
        QueueUrl: QUEUE_URL,
        MessageBody: JSON.stringify(payload)
      })
    );

    console.log("Message sent:", result.MessageId);

    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        message: "Event sent to SQS",
        messageId: result.MessageId
      })
    };

  } catch (error) {
    console.error("Error:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        success: false,
        message: "Internal server error"
      })
    };
  }
};