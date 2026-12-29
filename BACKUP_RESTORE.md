# Backup and recovery

Open Settings → Backup and restore. Save to a separate device or user-selected storage. A blank password creates readable JSON. An optional password of at least eight characters uses PBKDF2-SHA256 with a random salt and AES-GCM. Lost passwords cannot be recovered. The app does not keep a password.

daily-work-1 includes settings, employers, templates and entries. daily-work-aes-1 wraps the encrypted data. Login tokens, local lock state and OS notification schedules are excluded. Re-enable reminders after restoration. Save uses the Android document provider, reads the result back, and logs a verified save. Share does not prove the recipient saved it.

Restore validates the version, settings, unique identifiers, employer links and calculated amounts. Confirm the counts before replacement. An app-private readable safety copy is taken first. The replacement is transactional. Previous copy offers the most recent safety file. A local reset removes these copies. External files remain under user control.

No cloud backup runs automatically. PDF and CSV are for reading, not full restoration. Keep backup files private. Uninstalling without an external backup risks irrecoverable loss.
