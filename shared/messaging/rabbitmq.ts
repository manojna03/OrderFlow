
import dotenv from "dotenv";
import amqp from "amqplib";

import type {
  ChannelModel,
  ConfirmChannel,
} from "amqplib";

dotenv.config();

let connection: ChannelModel | null = null;
let channel: ConfirmChannel | null = null;

let connecting: Promise<ConfirmChannel> | null = null;

async function establishConnection(): Promise<ConfirmChannel> {
  const url = process.env.RABBITMQ_URL;

  if (!url) {
    throw new Error("RABBITMQ_URL is not configured");
  }

  const currentConnection = await amqp.connect(url, {
    timeout: 5000,
  });

  connection = currentConnection;

  currentConnection.on("error", (error) => {
    console.error("RabbitMQ connection error:", error.message);
  });

  currentConnection.on("close", () => {
    console.log("RabbitMQ connection closed");

    if (connection === currentConnection) {
      connection = null;
      channel = null;
    }
  });

  try {
    const currentChannel =
      await currentConnection.createConfirmChannel();

    channel = currentChannel;

    currentChannel.on("error", (error) => {
      console.error("RabbitMQ channel error:", error.message);
    });

    currentChannel.on("close", () => {
      if (channel === currentChannel) {
        channel = null;
      }

      if (connection === currentConnection) {
        connection = null;

        void currentConnection.close().catch(() => {});
      }
    });

    console.log("Connected to RabbitMQ");

    return currentChannel;

  } catch (error) {
    if (connection === currentConnection) {
      connection = null;
      channel = null;
    }

    await currentConnection.close().catch(() => {});

    throw error;
  }
}

export async function connectRabbitMQ(): Promise<ConfirmChannel> {
  if (channel) {
    return channel;
  }

  if (connecting) {
    return connecting;
  }

  connecting = establishConnection();

  try {
    return await connecting;
  } finally {
    connecting = null;
  }
}

export async function closeRabbitMQ() {
  if (connecting) {
    await connecting.catch(() => {});
  }

  const currentChannel = channel;
  const currentConnection = connection;

  channel = null;
  connection = null;

  if (currentChannel) {
    await currentChannel.close().catch(() => {});
  }

  if (currentConnection) {
    await currentConnection.close().catch(() => {});
  }
}
