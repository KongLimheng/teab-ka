import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema.js";

export function createDb(url: string) {
  const db = drizzle(url, { schema });
  // A database restart drops idle connections. Without this the server would
  // crash; the pool opens new connections by itself.
  db.$client.on("error", (err) => {
    console.error("Database connection lost:", err.message);
  });
  return db;
}
