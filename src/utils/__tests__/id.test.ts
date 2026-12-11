import * as Crypto from "expo-crypto";

import { generateId } from "@/utils/id";

jest.mock("expo-crypto", () => ({
  randomUUID: jest.fn(() => "550e8400-e29b-41d4-a716-446655440000"),
}));

describe("id utils", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("generates a UUID via expo-crypto randomUUID", () => {
    const id = generateId();

    expect(Crypto.randomUUID).toHaveBeenCalledTimes(1);
    expect(id).toBe("550e8400-e29b-41d4-a716-446655440000");
  });
});
