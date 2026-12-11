import { type SQLiteDatabase } from "expo-sqlite";

const DATABASE_VERSION = 1;

export async function migrateDbIfNeeded(db: SQLiteDatabase) {
  await db.execAsync(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
  `);

  const result = await db.getFirstAsync<{ user_version: number }>(
    "PRAGMA user_version",
  );
  let currentVersion = result?.user_version ?? 0;
  if (currentVersion >= DATABASE_VERSION) return;

  await db.withTransactionAsync(async () => {
    if (currentVersion < 1) {
      await migrateToV1(db);
      currentVersion = 1;
    }
  });

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}

async function migrateToV1(db: SQLiteDatabase) {
  await db.execAsync(`
    CREATE TABLE categories (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('FIXED', 'VARIABLE', 'SYSTEM')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE services (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      category_id TEXT NOT NULL,
      FOREIGN KEY (category_id)
        REFERENCES categories(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
    );

    CREATE TABLE plans (
      id TEXT PRIMARY KEY NOT NULL,
      service_id TEXT NOT NULL,
      name TEXT NOT NULL,
      default_amount_cents INTEGER NOT NULL CHECK(default_amount_cents >= 0),
      FOREIGN KEY (service_id)
        REFERENCES services(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
    );

    CREATE TABLE fixed_expenses (
      id TEXT PRIMARY KEY NOT NULL,
      service_id TEXT NOT NULL,
      plan_id TEXT NOT NULL,
      category_id TEXT NOT NULL,
      amount_cents INTEGER NOT NULL CHECK(amount_cents >= 0),
      start_date TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0, 1)),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),

      FOREIGN KEY (service_id)
        REFERENCES services(id)
        ON DELETE RESTRICT,

      FOREIGN KEY (plan_id)
        REFERENCES plans(id)
        ON DELETE RESTRICT,

      FOREIGN KEY (category_id)
        REFERENCES categories(id)
        ON DELETE RESTRICT
    );

    CREATE TABLE expenses (
      id TEXT PRIMARY KEY NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('FIXED', 'VARIABLE')),
      title TEXT NOT NULL,
      amount_cents INTEGER NOT NULL CHECK(amount_cents >= 0),
      category_id TEXT NOT NULL,
      expense_date TEXT NOT NULL,
      fixed_expense_id TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),

      FOREIGN KEY (category_id)
        REFERENCES categories(id)
        ON DELETE RESTRICT,

      FOREIGN KEY (fixed_expense_id)
        REFERENCES fixed_expenses(id)
        ON DELETE SET NULL
    );

    CREATE INDEX idx_expenses_date
      ON expenses(expense_date);

    CREATE INDEX idx_expenses_category
      ON expenses(category_id);

    CREATE INDEX idx_expenses_type
      ON expenses(type);

    CREATE INDEX idx_expenses_fixed_id
      ON expenses(fixed_expense_id);

    CREATE INDEX idx_services_category
      ON services(category_id);

    CREATE INDEX idx_plans_service
      ON plans(service_id);

    CREATE INDEX idx_fixed_expenses_active
      ON fixed_expenses(active);

    CREATE INDEX idx_fixed_expenses_start_date
      ON fixed_expenses(start_date);
  `);

  await seedV1(db);
}

async function seedV1(db: SQLiteDatabase) {
  await db.execAsync(`
    INSERT OR IGNORE INTO categories (id, name, type) VALUES
      ('cat_1', 'Supermercado', 'VARIABLE'),
      ('cat_2', 'Alimentação', 'VARIABLE'),
      ('cat_3', 'Transporte', 'VARIABLE'),
      ('cat_4', 'Lazer', 'VARIABLE'),
      ('cat_5', 'Assinaturas', 'SYSTEM'),
      ('cat_6', 'Streaming', 'SYSTEM'),
      ('cat_7', 'Educação', 'VARIABLE'),
      ('cat_8', 'Contas de consumo', 'VARIABLE');

    INSERT OR IGNORE INTO services (id, name, category_id) VALUES
      ('srv_1', 'Netflix', 'cat_6'),
      ('srv_2', 'Amazon Prime', 'cat_6'),
      ('srv_3', 'Spotify', 'cat_6'),
      ('srv_4', 'Youtube Premium', 'cat_6'),
      ('srv_5', 'HBO Max', 'cat_6'),
      ('srv_6', 'Disney+', 'cat_6'),
      ('srv_7', 'Globoplay', 'cat_6'),
      ('srv_8', 'Apple TV+', 'cat_6'),
      ('srv_9', 'Paramount', 'cat_6'),
      ('srv_10', 'Crunchyroll', 'cat_6');

    INSERT OR IGNORE INTO plans (id, service_id, name, default_amount_cents) VALUES
      ('pln_1', 'srv_1', 'Padrão com anúncios', 2090),
      ('pln_2', 'srv_1', 'Padrão', 4490),
      ('pln_3', 'srv_1', 'Premium', 5990),
      ('pln_4', 'srv_2', 'Mensal', 1990),
      ('pln_5', 'srv_3', 'Individual', 2390),
      ('pln_6', 'srv_3', 'Universitário', 1290),
      ('pln_7', 'srv_3', 'Duo', 3190),
      ('pln_8', 'srv_3', 'Família', 4090),
      ('pln_9', 'srv_4', 'Individual', 2690),
      ('pln_10', 'srv_4', 'Família', 5390),
      ('pln_11', 'srv_4', 'Estudante', 1690),
      ('pln_12', 'srv_5', 'Básico com Anúncios', 2990),
      ('pln_13', 'srv_5', 'Standart', 4490),
      ('pln_14', 'srv_5', 'Platinum', 5590),
      ('pln_15', 'srv_6', 'Padrão com Anúncios', 2990),
      ('pln_16', 'srv_6', 'Padrão', 4990),
      ('pln_17', 'srv_6', 'Premium', 6990),
      ('pln_18', 'srv_7', 'Premium', 3990),
      ('pln_19', 'srv_8', 'Mensal', 3490),
      ('pln_20', 'srv_9', 'Padrão', 3490),
      ('pln_21', 'srv_9', 'Premium', 4490),
      ('pln_22', 'srv_10', 'Fan', 1990),
      ('pln_23', 'srv_10', 'Mega Fan', 2490);
  `);
}
