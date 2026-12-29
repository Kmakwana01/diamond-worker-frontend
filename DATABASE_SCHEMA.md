# Database v1

daily-work.db uses SQLite WAL and PRAGMA user_version. See src/offline/ledger.ts for the executable schema. Only version zero creates the initial tables. Unknown newer versions fail closed. For v2 add a transactional migration, update user_version only after success, test with an older populated file, and define how backup v1 imports map to v2.

| Table | Role |
|---|---|
| settings | One local profile and UI preferences as a JSON document |
| employers | Stable key, name, optional details, archive flag. personal is the default |
| templates | Employer-scoped work form defaults |
| entries | Dated work, payment, attendance, expense, bonus, deduction and opening records in one ledger |
| backups | Verified document saves on this installation |

Entry columns include an immutable UUID, employer reference, local day, kind, title, integer minor units, creation and modification times, and a JSON snapshot of dynamic fields. Static occupation definitions are shipped with the app. Salary basis and settlement period live in the affected entry. Derived balances are not stored.

Indexes cover date ordering, employer lookups, daily attendance, single opening, paid attendance and monthly salary. The database rejects duplicate final settlement periods. Inserts enforce the employer relationship and prevent attendance wages from duplicating work. Edits replace a row inside one transaction and check the previous modification timestamp.
