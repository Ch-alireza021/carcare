import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

function connect(url: string) {
  const client = postgres(url, { max: 5, prepare: false });
  return drizzle(client, { schema, casing: "snake_case" });
}

const cache = globalThis as typeof globalThis & {
  carCareDatabase?: ReturnType<typeof connect>;
};

export function getDatabase() {
  if (cache.carCareDatabase) return cache.carCareDatabase;

  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required for database access.");

  cache.carCareDatabase = connect(url);
  return cache.carCareDatabase;
}
