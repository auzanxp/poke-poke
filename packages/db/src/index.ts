import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

type Library = "pokemon" | "berry";

function withDatabase<T>(run: (db: DatabaseSync) => T): T {
  const path = process.env.SQLITE_PATH ?? "../../data/explorer.sqlite";
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  try {
    db.exec(`
      PRAGMA busy_timeout = 3000;
      CREATE TABLE IF NOT EXISTS custom_entries (
        id INTEGER PRIMARY KEY,
        library TEXT NOT NULL CHECK (library IN ('pokemon', 'berry')),
        payload TEXT NOT NULL CHECK (json_valid(payload))
      );
    `);
    return run(db);
  } finally {
    db.close();
  }
}

export function insertEntry(library: Library, values: { name: string }) {
  return withDatabase((db) => {
    const result = db
      .prepare("INSERT INTO custom_entries (library, payload) VALUES (?, ?)")
      .run(library, JSON.stringify(values));
    // Negative IDs keep local entries distinct from PokéAPI entries.
    return -Number(result.lastInsertRowid);
  });
}

export function listEntries<T>(library: Library, parse: (value: unknown) => T) {
  try {
    return withDatabase((db) => {
      const rows = db
        .prepare("SELECT id, payload FROM custom_entries WHERE library = ? ORDER BY id DESC")
        .all(library);
      return rows.map(({ id, payload }) => ({
        id: -Number(id),
        ...parse(JSON.parse(String(payload))),
      }));
    });
  } catch (error) {
    console.error("SQLite", error);
    return null;
  }
}
