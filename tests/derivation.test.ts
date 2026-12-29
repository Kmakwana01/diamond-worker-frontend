import assert from "node:assert/strict";
import { test } from "node:test";
import { pbkdf2Sync } from "node:crypto";
import { deriveCompatibleKey } from "../src/offline/derivation";

const salt = Uint8Array.from({ length: 16 }, (_, i) => i);
const password = "pässword123";
const expected = pbkdf2Sync(password, salt, 600000, 32, "sha256").toString(
  "hex",
);
const hex = (value: Uint8Array) => Buffer.from(value).toString("hex");

test("API 24 and 25 use the interoperable fallback even when native is present", async () => {
  for (const api of [24, 25]) {
    let calls = 0;
    const value = await deriveCompatibleKey(
      password,
      salt,
      {
        derive: async () => {
          calls++;
          throw Error("must not invoke unavailable provider");
        },
      },
      api,
    );
    assert.equal(hex(value), expected);
    assert.equal(calls, 0);
  }
});

test("API 26+ uses native derivation with the same inputs and encoding", async () => {
  let calls = 0;
  const value = await deriveCompatibleKey(
    password,
    salt,
    {
      derive: async (p, s) => {
        calls++;
        assert.equal(p, password);
        assert.equal(s, Buffer.from(salt).toString("hex"));
        return expected;
      },
    },
    26,
  );
  assert.equal(hex(value), expected);
  assert.equal(calls, 1);
});

test("missing native module or explicit unavailable-provider error uses the same fallback", async () => {
  assert.equal(
    hex(await deriveCompatibleKey(password, salt, null, 30)),
    expected,
  );
  assert.equal(
    hex(
      await deriveCompatibleKey(
        password,
        salt,
        {
          derive: async () => {
            throw { code: "ERR_CRYPTO_UNAVAILABLE" };
          },
        },
        30,
      ),
    ),
    expected,
  );
});

test("unrelated native failures are not hidden by fallback", async () => {
  await assert.rejects(
    deriveCompatibleKey(
      password,
      salt,
      {
        derive: async () => {
          throw Error("native internal failure");
        },
      },
      30,
    ),
    /native internal failure/,
  );
});
