package com.kmsoftx.diarycrypto

import org.junit.Assert.assertEquals
import org.junit.Test

class DiaryCryptoTest {
  @Test fun unicodePasswordMatchesStandardPbkdf2() {
    assertEquals(
      "60ab3133828f98b5024e56253007747c5ddbe9eec6788e2561bb5442da4c5f10",
      deriveKey("pässword123", "000102030405060708090a0b0c0d0e0f")
    )
  }
}
