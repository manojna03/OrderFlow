
import {
  connectRabbitMQ,
  closeRabbitMQ,
} from "./rabbitmq";

import { setupTopology } from "./topology";

async function main() {
  try {
    const channel = await connectRabbitMQ();

    await setupTopology(channel);

    console.log(
      "RabbitMQ initialization successful"
    );
  } finally {
    await closeRabbitMQ();
  }
}

main().catch((error) => {
  console.error(
    "RabbitMQ initialization failed:",
    error
  );

  process.exitCode = 1;
});
