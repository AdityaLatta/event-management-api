import { logger } from '../../shared/logger';

interface AffectedCustomer {
  customer_id: string;
  customer_name: string;
  customer_email: string;
}

interface EventUpdateNotificationPayload {
  eventId: string;
  eventTitle: string;
  updatedFields: string[];
  affectedCustomers: AffectedCustomer[];
}

export async function processEventUpdateNotification(payload: unknown): Promise<void> {
  const data = payload as EventUpdateNotificationPayload;

  // Simulate notification dispatch with slight delay
  await new Promise((resolve) => setTimeout(resolve, 100));

  for (const customer of data.affectedCustomers) {
    logger.info(
      {
        eventId: data.eventId,
        to: customer.customer_email,
        updatedFields: data.updatedFields,
      },
      `[NOTIFICATION] Event update for '${data.eventTitle}' sent to ${customer.customer_email} (fields changed: ${data.updatedFields.join(', ')})`
    );
  }

  logger.info(
    { eventId: data.eventId, notified: data.affectedCustomers.length },
    `[NOTIFICATION] ${data.affectedCustomers.length} customer(s) notified about event update`
  );
}
