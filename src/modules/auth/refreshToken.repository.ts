import { pool } from '../../config/db';

export interface RefreshTokenRow {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: Date;
  revoked: boolean;
  created_at: Date;
}

export class RefreshTokenRepository {
  async create(data: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<RefreshTokenRow> {
    const result = await pool.query<RefreshTokenRow>(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at) 
       VALUES ($1, $2, $3) 
       RETURNING *`,
      [data.userId, data.tokenHash, data.expiresAt]
    );
    return result.rows[0];
  }

  async findValidByHash(tokenHash: string): Promise<RefreshTokenRow | null> {
    const result = await pool.query<RefreshTokenRow>(
      `SELECT * FROM refresh_tokens 
       WHERE token_hash = $1 AND revoked = false AND expires_at > NOW()`,
      [tokenHash]
    );
    return result.rows[0] || null;
  }

  async revoke(id: string): Promise<void> {
    await pool.query('UPDATE refresh_tokens SET revoked = true WHERE id = $1', [id]);
  }

  async revokeAllForUser(userId: string): Promise<void> {
    await pool.query(
      'UPDATE refresh_tokens SET revoked = true WHERE user_id = $1',
      [userId]
    );
  }

  async deleteExpired(): Promise<number> {
    const result = await pool.query(
      'DELETE FROM refresh_tokens WHERE expires_at < NOW() OR revoked = true'
    );
    return result.rowCount ?? 0;
  }
}
