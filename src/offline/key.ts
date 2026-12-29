import { requireOptionalNativeModule } from "expo-modules-core";
import { pbkdf2Async } from "@noble/hashes/pbkdf2";
import { sha256 } from "@noble/hashes/sha256";
import { bytesToHex, hexToBytes } from "@noble/hashes/utils";

const native = requireOptionalNativeModule<{
  derive(password: string, saltHex: string): Promise<string>;
}>("DiaryCrypto");

export async function deriveKey(password: string, salt: Uint8Array) {
  if (native) return hexToBytes(await native.derive(password, bytesToHex(salt)));
  return pbkdf2Async(sha256, password, salt, {
    c: 600000,
    dkLen: 32,
    asyncTick: 12,
  });
}

