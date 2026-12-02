import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { schemaSql } from './schema';

export type Db = Database.Database;

// Abre o banco, aplica o schema e popula contas de exemplo na primeira execução.
// Usa ':memory:' nos testes. Se mudar o schema, apague api/data/app.db para recriar.
export function openDb(path: string = process.env.DB_PATH ?? 'data/app.db'): Db {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });

  const db = new Database(path);
  db.pragma('foreign_keys = ON');
  db.exec(schemaSql);
  seed(db);
  return db;
}

function seed(db: Db): void {
  const { total } = db.prepare('SELECT COUNT(*) AS total FROM accounts').get() as { total: number };
  if (total > 0) return;

  const insert = db.prepare('INSERT INTO accounts (owner_name, balance_cents) VALUES (?, ?)');
  insert.run('Alice', 100000); // R$ 1.000,00
  insert.run('Bob', 50000); // R$ 500,00
}
