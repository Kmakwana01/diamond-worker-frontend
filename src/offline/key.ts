import { requireOptionalNativeModule } from "expo-modules-core";
import { Platform } from "react-native";
import { deriveCompatibleKey } from "./derivation";

const native = requireOptionalNativeModule<{
  derive(password: string, saltHex: string): Promise<string>;
}>("DiaryCrypto");

export async function deriveKey(password: string, salt: Uint8Array) {
  return deriveCompatibleKey(
    password,
    salt,
    native,
    Platform.OS === "android" ? Number(Platform.Version) : undefined,
  );
}
