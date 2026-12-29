import { pbkdf2Async } from "@noble/hashes/pbkdf2";
import { sha256 } from "@noble/hashes/sha256";
import { bytesToHex, hexToBytes } from "@noble/hashes/utils";

export type NativeDerivation = {
  derive(password: string, saltHex: string): Promise<string>;
};

export async function deriveCompatibleKey(
  password: string,
  salt: Uint8Array,
  native: NativeDerivation | null,
  androidApi?: number,
) {
  // Android's baseline provider supports this algorithm from API 26.
  // Keep precisely the same KDF and parameters on every supported device.
  if (native && (androidApi === undefined || androidApi >= 26)) {
    try {
      return hexToBytes(await native.derive(password, bytesToHex(salt)));
    } catch (error) {
      if (
        !error ||
        typeof error !== "object" ||
        !("code" in error) ||
        error.code !== "ERR_CRYPTO_UNAVAILABLE"
      )
        throw error;
    }
  }
  return pbkdf2Async(sha256, password, salt, {
    c: 600000,
    dkLen: 32,
    asyncTick: 12,
  });
}
