import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";

const client = new PGlite();

try {
  const db = drizzle(client);
  const options = { migrationsFolder: "./drizzle" };
  await migrate(db, options);
  await migrate(db, options);

  const { rows: [catalogs] } = await client.query(`
    SELECT (SELECT count(*)::int FROM specialties) AS specialties,
           (SELECT count(*)::int FROM maintenance_types) AS maintenance_types
  `);
  assert.equal(catalogs.specialties, 10);
  assert.ok(catalogs.maintenance_types > 0);

  const { rows: [owner, other] } = await client.query(`
    INSERT INTO users (email, name, password_hash)
    VALUES ('owner@example.test', 'Owner', 'test'), ('other@example.test', 'Other', 'test')
    RETURNING id
  `);
  const { rows: [first, second] } = await client.query(`
    INSERT INTO vehicles (user_id, name, make, model)
    VALUES ($1, 'First', 'Test', 'Model'), ($1, 'Second', 'Test', 'Model')
    RETURNING id
  `, [owner.id]);
  const { rows: [repair] } = await client.query(`
    INSERT INTO repair_orders (user_id, vehicle_id, title, opened_on)
    VALUES ($1, $2, 'Service', CURRENT_DATE) RETURNING id
  `, [owner.id, first.id]);

  const insertMileage = "INSERT INTO vehicle_odometer_logs (user_id, vehicle_id, mileage) VALUES ($1, $2, $3)";
  await client.query(insertMileage, [owner.id, first.id, 100]);
  await assert.rejects(client.query(insertMileage, [other.id, first.id, 100]), { code: "23503" });
  await assert.rejects(client.query(insertMileage, [owner.id, first.id, -100]), { code: "23514" });

  const insertExpense = `
    INSERT INTO expenses (user_id, vehicle_id, repair_order_id, category, amount_rials, occurred_on)
    VALUES ($1, $2, $3, 'repairs', 100, CURRENT_DATE)
  `;
  await client.query(insertExpense, [owner.id, first.id, repair.id]);
  await assert.rejects(client.query(insertExpense, [owner.id, second.id, repair.id]), { code: "23503" });

  console.log("Migrations, catalog seeds, ownership and data constraints verified.");
} finally {
  await client.close();
}
