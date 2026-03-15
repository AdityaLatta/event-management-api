import { pool } from '../../config/db';

export interface BookingRow {
  id: string;
  customer_id: string;
  event_id: string;
  tickets_count: number;
  total_price: string; // DECIMAL from pg
  status: string;
  booked_at: Date;
}

export interface BookedCustomer {
  customer_id: string;
  customer_name: string;
  customer_email: string;
}

export class BookingRepository {
  async create(data: {
    customerId: string;
    eventId: string;
    ticketsCount: number;
    totalPrice: number;
  }): Promise<BookingRow> {
    const result = await pool.query<BookingRow>(
      `INSERT INTO bookings (customer_id, event_id, tickets_count, total_price)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [data.customerId, data.eventId, data.ticketsCount, data.totalPrice]
    );
    return result.rows[0];
  }

  async findById(id: string): Promise<BookingRow | null> {
    const result = await pool.query<BookingRow>(
      'SELECT * FROM bookings WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  }

  async findByCustomer(customerId: string): Promise<BookingRow[]> {
    const result = await pool.query<BookingRow>(
      `SELECT b.*, e.title as event_title
       FROM bookings b 
       JOIN events e ON b.event_id = e.id 
       WHERE b.customer_id = $1 
       ORDER BY b.booked_at DESC`,
      [customerId]
    );
    return result.rows;
  }

  async cancel(id: string): Promise<BookingRow | null> {
    const result = await pool.query<BookingRow>(
      `UPDATE bookings SET status = 'CANCELLED' WHERE id = $1 AND status = 'CONFIRMED' RETURNING *`,
      [id]
    );
    return result.rows[0] || null;
  }

  /**
   * Find all customers who have booked (confirmed) tickets for a specific event.
   * Used by the event-update-notification background job.
   */
  async findCustomersByEvent(eventId: string): Promise<BookedCustomer[]> {
    const result = await pool.query<BookedCustomer>(
      `SELECT DISTINCT u.id as customer_id, u.name as customer_name, u.email as customer_email
       FROM bookings b
       JOIN users u ON b.customer_id = u.id
       WHERE b.event_id = $1 AND b.status = 'CONFIRMED'`,
      [eventId]
    );
    return result.rows;
  }
}
