import { requireOptionalNativeModule } from "expo-modules-core";
const screenPrivacy = requireOptionalNativeModule<{
  protectScreen(enabled: boolean): Promise<void>;
}>("DiaryCrypto");
export async function protectDiaryScreen(enabled: boolean) {
  if (screenPrivacy?.protectScreen) await screenPrivacy.protectScreen(enabled);
}
import React, { useState } from "react";
import { Alert, View } from "react-native";
import * as Secure from "expo-secure-store";
import { getRandomBytesAsync } from "expo-crypto";
import { deriveKey } from "./key";
import { bytesToHex, hexToBytes } from "@noble/hashes/utils";
import { Btn, Input, Txt, useApp } from "./ui";
import * as Local from "expo-local-authentication";
async function derive(pin: string, salt: string) {
  return bytesToHex(await deriveKey(pin, hexToBytes(salt)));
}
export async function device(label: string) {
  if ((await Local.getEnrolledLevelAsync()) === Local.SecurityLevel.NONE)
    throw Error("Set up a screen lock in Android Settings first.");
  try {
    return (
      await Local.authenticateAsync({
        promptMessage: label,
        disableDeviceFallback: false,
      })
    ).success;
  } catch {
    return false;
  }
}
export async function protectedDiary() {
  return !!(
    (await Secure.getItemAsync("local-lock")) ||
    (await Secure.getItemAsync("diary-pin"))
  );
}
export function PIN({ unlock }: { unlock?: () => void }) {
  const { t, run } = useApp();
  const [pin, set] = useState(""),
    [repeat, check] = useState("");
  const [waiting, hold] = useState(false);
  async function verify() {
    if (waiting) return;
    hold(true);
    try {
      const value = await Secure.getItemAsync("diary-pin");
      if (!value) throw Error();
      const parsed = JSON.parse(value);
      if (parsed.until > Date.now()) {
        Alert.alert(t("Try again"));
        return;
      }
      if ((await derive(pin, parsed.salt)) === parsed.digest) {
        await Secure.setItemAsync(
          "diary-pin",
          JSON.stringify({ ...parsed, tries: 0, until: 0 }),
        );
        unlock?.();
      } else {
        const tries = parsed.tries + 1;
        await Secure.setItemAsync(
          "diary-pin",
          JSON.stringify({
            ...parsed,
            tries,
            until: Date.now() + Math.min(300000, 1000 * 2 ** tries),
          }),
        );
        throw Error();
      }
    } catch {
      Alert.alert(t("Try again"));
    } finally {
      set("");
      hold(false);
    }
  }
  const save = (disable = false) =>
    run(async () => {
      if (!disable && !/^\d{6,12}$/.test(pin))
        throw Error("Use 6–12 digits for your PIN.");
      if (!disable && pin !== repeat) throw Error("The PINs do not match.");
      if (!(await device(t("Unlock")))) throw Error("Unlock");
      if (disable) await Secure.deleteItemAsync("diary-pin");
      else {
        const salt = bytesToHex(await getRandomBytesAsync(16));
        await Secure.setItemAsync(
          "diary-pin",
          JSON.stringify({
            salt,
            digest: await derive(pin, salt),
            tries: 0,
            until: 0,
          }),
        );
      }
    });
  return (
    <View style={{ gap: 12, minWidth: 240 }}>
      <Input label="PIN (6–12)" value={pin} secret numeric set={set} />
      {unlock ? (
        <Btn
          primary
          label={waiting ? "Checking PIN…" : "Unlock"}
          disabled={waiting || !pin}
          on={verify}
        />
      ) : (
        <>
          <Input label="Confirm" value={repeat} secret numeric set={check} />
          <Txt>{t("Use 6–12 digits for your PIN.")}</Txt>
          <Txt>
            {t("Use device authentication to change or recover your PIN.")}
          </Txt>
          <Btn
            primary
            label="Save"
            disabled={!/^\d{6,12}$/.test(pin) || pin !== repeat}
            on={() => save()}
          />
          <Btn label="Off" on={() => save(true)} />
        </>
      )}
    </View>
  );
}
export function Unlock({ done }: { done: () => void }) {
  const { t } = useApp();
  const [pin, show] = useState(false);
  React.useEffect(() => {
    Secure.getItemAsync("diary-pin")
      .then((v) => show(!!v))
      .catch(() => {});
  }, []);
  return (
    <>
      {pin && <PIN unlock={done} />}
      <Btn
        primary={!pin}
        label="Device lock"
        on={async () => {
          try {
            if (await device(t("Unlock"))) done();
          } catch (e) {
            Alert.alert(t((e as Error).message));
          }
        }}
      />
    </>
  );
}
