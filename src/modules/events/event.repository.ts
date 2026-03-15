import { pool } from '../../config/db';

export interface EventRow {
  id: string;
  organizer_id: string;
  title: string;
  description: string | null;
  event_date: Date;
  total_tickets: number;
  available_tickets: number;
  price: string; // DECIMAL comes as string from pg
  status: string;
  created_at: Date;
  updated_at: Date;
}

export interface EventFilters {
  status?: string;
  page?: number;
  limit?: number;
}

export class EventRepository {
  async create(data: {
    organizerId: string;
    title: string;
    description?: string;
    eventDate: Date;
    totalTickets: number;
    price: number;
    status: string;
  }): Promise<EventRow> {
    const result = await pool.query<EventRow>(
      `INSERT INTO events (organizer_id, title, description, event_date, total_tickets, available_tickets, price, status)
       VALUES ($1, $2, $3, $4, $5, $5, $6, $7)
       RETURNING *`,
      [data.organizerId, data.title, data.description || null, data.eventDate, data.totalTickets, data.price, data.status]
    );
    return result.rows[0];
  }

  async findById(id: string): Promise<EventRow | null> {
    const result = await pool.query<EventRow>('SELECT * FROM events WHERE id = $1', [id]);
    return result.rows[0] || null;
  }

  async findAll(filters: EventFilters = {}): Promise<{ events: EventRow[]; total: number }> {
    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const offset = (page - 1) * limit;

    // Only show published events to public
    const status = filters.status || 'PUBLISHED';

    const countResult = await pool.query<{ count: string }>(
      'SELECT COUNT(*) FROM events WHERE status = $1',
      [status]
    );

    const result = await pool.query<EventRow>(
      `SELECT * FROM events WHERE status = $1 
       ORDER BY event_date ASC 
       LIMIT $2 OFFSET $3`,
      [status, limit, offset]
    );

    return {
      events: result.rows,
      total: parseInt(countResult.rows[0].count, 10),
    };
  }

  async findByOrganizer(organizerId: string): Promise<EventRow[]> {
    const result = await pool.query<EventRow>(
      'SELECT * FROM events WHERE organizer_id = $1 ORDER BY created_at DESC',
      [organizerId]
    );
    return result.rows;
  }

  async update(
    id: string,
    data: Partial<{
      title: string;
      description: string;
      eventDate: Date;
      totalTickets: number;
      availableTickets: number;
      price: number;
      status: string;
    }>
  ): Promise<EventRow | null> {
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    const fieldMap: Record<string, string> = {
      title: 'title',
      description: 'description',
      eventDate: 'event_date',
      totalTickets: 'total_tickets',
      availableTickets: 'available_tickets',
      price: 'price',
      status: 'status',
    };

    for (const [key, column] of Object.entries(fieldMap)) {
      if (data[key as keyof typeof data] !== undefined) {
        fields.push(`${column} = $${paramIndex}`);
        values.push(data[key as keyof typeof data]);
        paramIndex++;
      }
    }

    if (fields.length === 0) return this.findById(id);

    fields.push(`updated_at = NOW()`);
    values.push(id);

    const result = await pool.query<EventRow>(
      `UPDATE events SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      values
    );

    return result.rows[0] || null;
  }

  async delete(id: string): Promise<boolean> {
    const result = await pool.query('DELETE FROM events WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
  }

  /**
   * Atomically decrement available tickets. Returns false if not enough tickets.
   */
  async decrementTickets(eventId: string, count: number): Promise<boolean> {
    const result = await pool.query(
      `UPDATE events 
       SET available_tickets = available_tickets - $1, updated_at = NOW()
       WHERE id = $2 AND available_tickets >= $1 AND status = 'PUBLISHED'`,
      [count, eventId]
    );
    return (result.rowCount ?? 0) > 0;
  }

  /**
   * Restore tickets when a booking is cancelled.
   */
  async incrementTickets(eventId: string, count: number): Promise<void> {
    await pool.query(
      `UPDATE events 
       SET available_tickets = available_tickets + $1, updated_at = NOW()
       WHERE id = $2`,
      [count, eventId]
    );
  }
}
