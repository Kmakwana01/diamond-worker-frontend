import { getDocumentAsync } from "expo-document-picker";
import * as File from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { getRandomBytesAsync, randomUUID } from "expo-crypto";
import { deriveKey } from "./key";
import {
  checkBackupSize,
  utf8Size,
  recoveryOrder,
  RECOVERY_COPIES,
} from "./file-policy";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils";
import { gcm } from "@noble/ciphers/aes";
import {
  database,
  insert,
  prefs,
  setPrefs,
  Entry,
  Employer,
  Template,
  initial,
  make,
} from "./ledger";
import { Fields, calculate, asCash, methods } from "./money";
import { currencyDigits } from "./locale";
type Snapshot = {
  format: "daily-work-1";
  settings: Fields;
  companies: Employer[];
  templates: Template[];
  entries: Entry[];
};
const saf = File.StorageAccessFramework;
export async function saveAs(
  name: string,
  mime: string,
  body: string,
  share = false,
  base64 = false,
) {
  await cleanupTemporaryExports().catch(() => {});
  const opts = base64 ? { encoding: File.EncodingType.Base64 } : undefined;
  if (share) {
    const uri = File.cacheDirectory + name;
    await File.writeAsStringAsync(uri, body, opts);
    await Sharing.shareAsync(uri, { mimeType: mime });
    return false;
  }
  const dir = await saf.requestDirectoryPermissionsAsync();
  if (!dir.granted) return false;
  const uri = await saf.createFileAsync(dir.directoryUri, name, mime);
  await File.writeAsStringAsync(uri, body, opts);
  const read = await File.readAsStringAsync(uri, opts);
  if (read !== body) throw Error("Check values");
  return true;
}
async function snapshot() {
  const db = await database();
  let data: Snapshot | undefined;
  await db.withExclusiveTransactionAsync(async (tx) => {
    data = {
      format: "daily-work-1",
      settings: await prefs(tx),
      companies: await tx.getAllAsync<Employer>("SELECT * FROM employers"),
      templates: await tx.getAllAsync<Template>("SELECT * FROM templates"),
      entries: await tx.getAllAsync<Entry>("SELECT * FROM entries"),
    };
  });
  return data!;
}
async function cipher(pass: string, salt: Uint8Array, nonce: Uint8Array) {
  if (pass.length < 8 || salt.length !== 16 || nonce.length !== 12)
    throw Error("Password");
  const key = await deriveKey(pass, salt);
  return gcm(key, nonce);
}
export async function backup(pass: string, share = false) {
  const snapshotData = await snapshot();
  let body = JSON.stringify(snapshotData);
  checkBackupSize(utf8Size(body));
  if (pass) {
    // The existing hex envelope doubles ciphertext bytes, including GCM tag.
    const overhead = JSON.stringify({
      format: "daily-work-aes-1",
      salt: "0".repeat(32),
      nonce: "0".repeat(24),
      data: "",
    }).length;
    checkBackupSize(overhead + 2 * (utf8Size(body) + 16));
    const salt = await getRandomBytesAsync(16),
      nonce = await getRandomBytesAsync(12);
    const encrypted = (await cipher(pass, salt, nonce)).encrypt(
      utf8ToBytes(body),
    );
    body = JSON.stringify({
      format: "daily-work-aes-1",
      salt: bytesToHex(salt),
      nonce: bytesToHex(nonce),
      data: bytesToHex(encrypted),
    });
  }
  checkBackupSize(utf8Size(body));
  if (
    await saveAs(
      "DailyWork-" + Date.now() + ".json",
      "application/json",
      body,
      share,
    )
  ) {
    await (
      await database()
    ).runAsync(
      "INSERT INTO backups VALUES(?,?,?,'SAF')",
      randomUUID(),
      Date.now(),
      snapshotData.entries.length,
    );
    return true;
  }
  return false;
}
function requireValid(condition: unknown): asserts condition {
  if (!condition) throw Error("Check values");
}
function fields(v: unknown): asserts v is Fields {
  requireValid(
    v &&
      typeof v === "object" &&
      !Array.isArray(v) &&
      Object.values(v).every((x) => typeof x === "string" && x.length <= 1000),
  );
}
export function validate(s: Snapshot) {
  requireValid(
    s.format === "daily-work-1" &&
      Array.isArray(s.companies) &&
      Array.isArray(s.entries) &&
      Array.isArray(s.templates),
  );
  fields(s.settings);
  requireValid(
    ["en", "hi", "gu", "es", "fr"].includes(s.settings.lang) &&
      methods.includes(s.settings.method) &&
      currencyDigits(s.settings.currency) !== null,
  );
  if (s.settings.goal) asCash(s.settings.goal, s.settings.currency);
  const ids = new Set(s.companies.map((c) => c.id));
  requireValid(
    ids.size === s.companies.length &&
      ids.has("personal") &&
      ids.has(s.settings.employer),
  );
  const seen = new Set<string>();
  for (const c of s.companies)
    requireValid(
      typeof c.id === "string" &&
        c.id &&
        typeof c.name === "string" &&
        typeof c.details === "string" &&
        [0, 1].includes(c.archived),
    );
  const records = new Set<Template>(s.entries);
  for (const v of [...s.templates, ...s.entries]) {
    requireValid(
      !seen.has(v.id) &&
        typeof v.id === "string" &&
        v.id &&
        ids.has(v.employer) &&
        typeof v.title === "string",
    );
    seen.add(v.id);
    const f = JSON.parse(v.data);
    fields(f);
    if (records.has(v)) {
      requireValid("value" in v);
      requireValid(
        "created" in v &&
          "modified" in v &&
          "date" in v &&
          typeof v.date === "string" &&
          "kind" in v &&
          typeof v.kind === "string",
      );
      requireValid(
        Number.isSafeInteger(v.created) &&
          Number.isSafeInteger(v.modified) &&
          calculate(v.kind, v.date, {
            ...f,
            currency: f.currency || s.settings.currency,
          }) === v.value,
      );
    } else requireValid(methods.includes(f.method));
  }
  return s;
}
export async function pick() {
  const file = await getDocumentAsync({
    copyToCacheDirectory: true,
    type: "*/*",
  });
  if (file.canceled) return;
  const a = file.assets[0];
  try {
    const info =
      typeof a.size === "number"
        ? { exists: true, size: a.size }
        : await File.getInfoAsync(a.uri);
    checkBackupSize(info.exists && "size" in info ? info.size : NaN);
    const text = await File.readAsStringAsync(a.uri);
    checkBackupSize(utf8Size(text));
    return JSON.parse(text);
  } finally {
    if (a.uri.startsWith(File.cacheDirectory || "cache:"))
      await File.deleteAsync(a.uri, { idempotent: true });
  }
}
export async function decode(raw: any, password: string) {
  requireValid(raw && typeof raw === "object");
  checkBackupSize(utf8Size(JSON.stringify(raw)));
  if (raw.format === "daily-work-aes-1") {
    const decryptor = await cipher(
      password,
      hexToBytes(raw.salt),
      hexToBytes(raw.nonce),
    );
    return validate(
      JSON.parse(
        new TextDecoder().decode(decryptor.decrypt(hexToBytes(raw.data))),
      ),
    );
  }
  return validate(raw);
}
export async function replace(s?: Snapshot) {
  if (s) validate(s);
  const db = await database();
  const safety = JSON.stringify(await snapshot());
  const path =
    File.documentDirectory +
    "before-" +
    Date.now() +
    "-" +
    randomUUID() +
    ".json";
  await File.writeAsStringAsync(path, safety);
  requireValid((await File.readAsStringAsync(path)) === safety);
  // Only prune once a new safety copy has been fully written and read back.
  try {
    validate(JSON.parse(safety));
    await pruneRecovery(path);
  } catch {
    console.warn("Recovery cleanup deferred");
  }
  await db.withExclusiveTransactionAsync(async (tx) => {
    await tx.execAsync(
      "DELETE FROM entries;DELETE FROM templates;DELETE FROM employers;DELETE FROM backups;",
    );
    for (const e of s?.companies || [
      { id: "personal", name: "", details: "", archived: 0 },
    ])
      await tx.runAsync(
        "INSERT INTO employers VALUES(?,?,?,?)",
        e.id,
        e.name,
        e.details,
        e.archived,
      );
    for (const v of s?.templates || [])
      await tx.runAsync(
        "INSERT INTO templates VALUES(?,?,?,?)",
        v.id,
        v.employer,
        v.title,
        v.data,
      );
    for (const e of s?.entries || []) await insert(tx, e);
    const settings = { ...(s?.settings || initial) };
    for (const key of Object.keys(settings))
      if (key.startsWith("notify")) delete settings[key];
    settings.remindersPending = "1";
    settings.recoveryCleanupPending = s ? "" : "1";
    await setPrefs(settings, tx);
  });
}
export async function finishRecoveryCleanup() {
  const current = await prefs();
  await pruneRecovery(undefined, current.recoveryCleanupPending === "1");
  await cleanupTemporaryExports();
  if (current.recoveryCleanupPending === "1") {
    const latest = await prefs();
    await setPrefs({ ...latest, recoveryCleanupPending: "" });
  }
}
export async function cleanupTemporaryExports() {
  if (!File.cacheDirectory) return;
  for (const name of await File.readDirectoryAsync(File.cacheDirectory)) {
    if (!/^DailyWork-\d+\.(json|csv|pdf)$/.test(name)) continue;
    const uri = File.cacheDirectory + name;
    const info = await File.getInfoAsync(uri);
    // Sharing can resolve before the receiving app reads the file.
    if (info.exists && info.modificationTime * 1000 < Date.now() - 86400000)
      await File.deleteAsync(uri, { idempotent: true });
  }
}
async function recoveryFiles() {
  const folder = File.documentDirectory!;
  const names = await File.readDirectoryAsync(folder);
  const files = await Promise.all(
    names
      .filter((n) => /^before-[a-z0-9-]+\.json$/i.test(n))
      .map(async (name) => {
        const info = await File.getInfoAsync(folder + name);
        return {
          name,
          stamp: info.exists ? info.modificationTime : 0,
          exists: info.exists,
        };
      }),
  );
  return recoveryOrder(files.filter((f) => f.exists));
}
async function pruneRecovery(protectedPath?: string, clear = false) {
  const files = await recoveryFiles();
  const protectedName = protectedPath?.slice(File.documentDirectory!.length);
  const ordered = protectedName
    ? [
        ...files.filter((f) => f.name === protectedName),
        ...files.filter((f) => f.name !== protectedName),
      ]
    : files;
  for (const file of ordered.slice(clear ? 0 : RECOVERY_COPIES))
    await File.deleteAsync(File.documentDirectory + file.name, {
      idempotent: true,
    });
}
export async function recovery() {
  for (const file of await recoveryFiles()) {
    try {
      return validate(
        JSON.parse(
          await File.readAsStringAsync(File.documentDirectory + file.name),
        ),
      );
    } catch {
      /* Keep older valid copies usable if the latest file is damaged. */
    }
  }
  throw Error("No valid recovery copy is available.");
}
// A deliberately narrow adapter for an authorized, single-user, normalized legacy export.
export function legacy(raw: any, employer: string) {
  requireValid(
    raw.format === "daily-work-legacy-1" &&
      raw.currency === "INR" &&
      Array.isArray(raw.records),
  );
  return raw.records.map((r: any) => {
    requireValid(
      ["Work", "Payment"].includes(r.kind) &&
        typeof r.id === "string" &&
        r.id.length > 0 &&
        typeof r.amount === "string",
    );
    const fields: Fields =
      r.kind === "Work"
        ? { method: "Fixed", rate: r.amount, job: "Other" }
        : { amount: r.amount, type: "Other", channel: r.channel || "Other" };
    const e = make(r.kind, employer, r.date, String(r.title || ""), fields);
    return { ...e, id: "legacy-" + r.kind + "-" + r.id };
  }) as Entry[];
}
