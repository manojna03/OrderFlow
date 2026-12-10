
import { pool } from "../db";
import type {
  CreateProductInput
} from "../validators/product.validator";

export async function createProduct(
  product: CreateProductInput
) {
  const query = `
    INSERT INTO inventory.products
    (name, description, sku, price, available_stock)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *;
  `;

  const values = [
    product.name,
    product.description ?? null,
    product.sku,
    product.price,
    product.available_stock,
  ];

  const result = await pool.query(query, values);

  return result.rows[0];
}

export async function getProducts(
  limit: number,
  offset: number
) {
  const result = await pool.query(
    `SELECT *
     FROM inventory.products
     ORDER BY created_at DESC, id DESC
     LIMIT $1 OFFSET $2`,
    [limit, offset]
  );

  return result.rows;
}

export async function getProductById(id: string) {
  const result = await pool.query(
    `SELECT *
     FROM inventory.products
     WHERE id = $1`,
    [id]
  );

  return result.rows[0] ?? null;
}

export async function addStock(
  id: string,
  quantity: number
) {
  const result = await pool.query(
    `UPDATE inventory.products
     SET available_stock = available_stock + $1,
         updated_at = NOW()
     WHERE id = $2
     RETURNING *`,
    [quantity, id]
  );

  return result.rows[0] ?? null;
}
