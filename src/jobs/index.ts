import { JobQueue } from './JobQueue';
import { processBookingConfirmation } from './processors/bookingConfirmation';
import { processEventUpdateNotification } from './processors/eventUpdateNotification';

// Singleton job queue instance
export const jobQueue = new JobQueue();

/**
 * Register all job processors. Call once at application startup.
 */
export function registerJobProcessors(): void {
  jobQueue.register('booking-confirmation', processBookingConfirmation);
  jobQueue.register('event-update-notification', processEventUpdateNotification);
}
