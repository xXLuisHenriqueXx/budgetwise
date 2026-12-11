import type { SQLiteDatabase } from "expo-sqlite";

export type DatabaseExecutor = Pick<
  SQLiteDatabase,
  "execAsync" | "runAsync" | "getFirstAsync" | "getAllAsync"
>;

export type DatabaseConnection = DatabaseExecutor &
  Pick<
    SQLiteDatabase,
    "withExclusiveTransactionAsync" | "withTransactionAsync"
  >;
