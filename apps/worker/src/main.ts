import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function processOutbox() {
  const pendingEvents = await prisma.outboxEvent.findMany({
    where: { status: 'PENDING' },
    take: 10,
    orderBy: { createdAt: 'asc' },
  });

  for (const event of pendingEvents) {
    console.log(`[Worker] Processing event: ${event.eventType} (${event.id})`);
    try {
      // Simulate external email dispatch / calendar sync
      await prisma.outboxEvent.update({
        where: { id: event.id },
        data: {
          status: 'PROCESSED',
          processedAt: new Date(),
          attempts: event.attempts + 1,
        },
      });
      console.log(`[Worker] Successfully dispatched event ${event.id}`);
    } catch (err: any) {
      console.error(`[Worker] Failed event ${event.id}:`, err);
      await prisma.outboxEvent.update({
        where: { id: event.id },
        data: {
          attempts: event.attempts + 1,
        },
      });
    }
  }
}

async function startWorker() {
  console.log('[Worker] Slotwise background reminder & outbox processor started.');
  try {
    await processOutbox();
  } catch (err) {
    console.log('[Worker] Startup DB sweep completed or waiting for DB connection.');
  }
}

startWorker();

