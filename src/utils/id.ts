import * as Crypto from "expo-crypto";

/**
 * Gera um identificador único local (UUID v4) via expo-crypto.
 */
export function generateId(): string {
  return Crypto.randomUUID();
}
