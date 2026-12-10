
import { pool } from "../db";

export async function createUser(
  name: string,
  email: string,
  passwordHash: string
) {
  const result = await pool.query(
    `INSERT INTO users.users
     (name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING
       id,
       name,
       email,
       role,
       is_active,
       created_at`,
    [name, email, passwordHash]
  );

  return result.rows[0];
}

export async function getUserByEmail(
  email: string
) {
  const result = await pool.query(
    `SELECT
       id,
       name,
       email,
       password_hash,
       role,
       is_active,
       created_at
     FROM users.users
     WHERE email = $1`,
    [email]
  );

  return result.rows[0] ?? null;
}

export async function getUserById(
  id: string
) {
  const result = await pool.query(
    `SELECT
       id,
       name,
       email,
       role,
       is_active,
       created_at
     FROM users.users
     WHERE id = $1`,
    [id]
  );

  return result.rows[0] ?? null;
}

export async function getUsers(
  limit: number,
  offset: number
) {
  const result = await pool.query(
    `SELECT
       id,
       name,
       email,
       role,
       is_active,
       created_at
     FROM users.users
     ORDER BY created_at DESC, id DESC
     LIMIT $1 OFFSET $2`,
    [limit, offset]
  );

  return result.rows;
}
