# Upgrade from Diamond Work

Keep com.kmsoftx.dailywork and use Play App Signing for production upgrades. The initial migration reads @worker_app:language, @worker_app:user and selectedCategory without clearing AsyncStorage. Known legacy profiles skip setup and see a history notice. No tokens are used to access a remote service.

A local upgrade cannot recover records held exclusively in MongoDB. Verify backup availability and ownership separately. Never distribute a multi-user database. Only use a reviewed export containing one worker's completed records. Compare totals and account for the old handling of deductions and bonuses before handoff.

For an authorized normalized INR export use Settings → Backup and restore → Restore. The adapter accepts this example structure.

```json
{"format":"daily-work-legacy-1","currency":"INR","records":[{"id":"work-id","date":"2025-03-02","kind":"Work","title":"Polishing","amount":"825.00"},{"id":"payment-id","date":"2025-03-04","kind":"Payment","channel":"Cash","amount":"500.00"}]}
```

Amounts are decimal currency strings. Work imports as fixed historical earnings. Only Work and Payment are accepted. Stable source IDs prevent reimport. A duplicate aborts the batch. Records are added to the current default employer. The adapter does not accept raw MongoDB dumps or recover server credentials.

Alternatively enter a signed opening balance with an effective date. Do not duplicate the same history through both methods.
