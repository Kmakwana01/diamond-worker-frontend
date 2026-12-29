package com.kmsoftx.diarycrypto

import android.os.Build
import android.view.WindowManager

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.exception.CodedException
import java.security.NoSuchAlgorithmException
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
    AsyncFunction("protectScreen") { enabled: Boolean ->
      val activity = appContext.currentActivity ?: throw CodedException("ERR_ACTIVITY_UNAVAILABLE", "Activity unavailable", null)
      activity.runOnUiThread {
        if (enabled) activity.window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
        else activity.window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
        if (Build.VERSION.SDK_INT >= 33) activity.setRecentsScreenshotEnabled(!enabled)
      }
    }
    AsyncFunction("derive") { password: String, saltHex: String ->
      try {
        deriveKey(password, saltHex)
      } catch (error: NoSuchAlgorithmException) {
        throw CodedException("ERR_CRYPTO_UNAVAILABLE", "Native key derivation is unavailable", error)
      }
    }
  }
}

