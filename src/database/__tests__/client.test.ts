import * as SQLite from "expo-sqlite";

import {
  DATABASE_NAME,
  getDatabase,
  resetDatabaseClient,
  runInTransaction,
} from "@/database/client";
import type { DatabaseConnection, DatabaseExecutor } from "@/database/types";

jest.mock("expo-sqlite", () => ({
  openDatabaseAsync: jest.fn(),
}));

describe("database client", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetDatabaseClient();
  });

  it("opens budgetwise.db once as a singleton and configures WAL and foreign_keys pragmas", async () => {
    const execAsync = jest.fn().mockResolvedValue(undefined);
    const mockDb = { execAsync } as unknown as SQLite.SQLiteDatabase;
    (SQLite.openDatabaseAsync as jest.Mock).mockResolvedValue(mockDb);

    const [first, second] = await Promise.all([getDatabase(), getDatabase()]);

    expect(first).toBe(mockDb);
    expect(second).toBe(mockDb);
    expect(SQLite.openDatabaseAsync).toHaveBeenCalledTimes(1);
    expect(SQLite.openDatabaseAsync).toHaveBeenCalledWith(DATABASE_NAME);
    expect(execAsync).toHaveBeenCalledTimes(1);
    const pragmaSql = execAsync.mock.calls[0][0] as string;
    expect(pragmaSql).toContain("PRAGMA journal_mode = WAL;");
    expect(pragmaSql).toContain("PRAGMA foreign_keys = ON;");
  });

  it("resets cached promise if opening the database fails so retry can succeed", async () => {
    const mockDb = {
      execAsync: jest.fn().mockResolvedValue(undefined),
    } as unknown as SQLite.SQLiteDatabase;

    (SQLite.openDatabaseAsync as jest.Mock)
      .mockRejectedValueOnce(new Error("disk error"))
      .mockResolvedValueOnce(mockDb);

    await expect(getDatabase()).rejects.toThrow("disk error");

    const recovered = await getDatabase();
    expect(recovered).toBe(mockDb);
    expect(SQLite.openDatabaseAsync).toHaveBeenCalledTimes(2);
  });

  it("runs callback inside withExclusiveTransactionAsync and returns its value", async () => {
    const txMock = {
      execAsync: jest.fn(),
      runAsync: jest.fn(),
      getFirstAsync: jest.fn(),
      getAllAsync: jest.fn(),
    } as unknown as DatabaseExecutor;

    const dbMock = {
      withExclusiveTransactionAsync: jest.fn(async (task) => {
        await task(txMock);
      }),
      withTransactionAsync: jest.fn(),
    } as unknown as DatabaseConnection;

    const result = await runInTransaction(dbMock, async (tx) => {
      expect(tx).toBe(txMock);
      return "committed-value";
    });

    expect(result).toBe("committed-value");
    expect(dbMock.withExclusiveTransactionAsync).toHaveBeenCalledTimes(1);
    expect(dbMock.withTransactionAsync).not.toHaveBeenCalled();
  });
});
