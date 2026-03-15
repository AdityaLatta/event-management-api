import { logger } from '../shared/logger';

// In production: swap this with BullMQ + Redis for persistence and retries.
// This in-process queue uses setImmediate for non-blocking async processing.

type Processor = (payload: unknown) => Promise<void>;

export class JobQueue {
  private processors = new Map<string, Processor>();

  /**
   * Register a named job processor.
   * Call this at startup for each job type.
   */
  register(jobName: string, processor: Processor): void {
    this.processors.set(jobName, processor);
    logger.info({ jobName }, 'Job processor registered');
  }

  /**
   * Enqueue a job for async processing.
   * The job runs on the next event loop tick via setImmediate — non-blocking.
   */
  enqueue(jobName: string, payload: unknown): void {
    const processor = this.processors.get(jobName);

    if (!processor) {
      logger.warn({ jobName }, 'No processor registered for job, skipping');
      return;
    }

    logger.info({ jobName }, 'Job enqueued');

    // Process asynchronously — does not block the current request
    setImmediate(async () => {
      try {
        await processor(payload);
        logger.info({ jobName }, 'Job completed successfully');
      } catch (error) {
        logger.error({ jobName, error }, 'Job processing failed');
      }
    });
  }
}
