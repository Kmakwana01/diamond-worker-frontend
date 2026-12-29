package com.kmsoftx.diarycrypto

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec

internal fun deriveKey(password: String, saltHex: String): String {
  require(saltHex.matches(Regex("[0-9a-fA-F]{32}")))
  val salt = saltHex.chunked(2).map { it.toInt(16).toByte() }.toByteArray()
  val chars = password.toCharArray()
  val spec = PBEKeySpec(chars, salt, 600000, 256)
  return try {
    SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")
      .generateSecret(spec).encoded.joinToString("") { "%02x".format(it.toInt() and 255) }
  } finally {
    spec.clearPassword()
    chars.fill('\u0000')
  }
}
class DiaryCryptoModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("DiaryCrypto")
    AsyncFunction("derive") { password: String, saltHex: String ->
      deriveKey(password, saltHex)
    }
  }
}

