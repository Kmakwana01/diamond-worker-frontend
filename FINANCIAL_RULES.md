# Ledger rules

Amounts are stored in minor units. Input rates permit six decimal places and unit quantities permit five. Decimal.js rounds each entry half up to the nearest minor unit. Dates are local ISO days. Hours use integer minutes. The user supplies regular hours separately from overtime. Overnight shifts wrap at midnight.

Piece and unit earnings multiply rate by quantity. Job rates are per job. Day rates support full and half days. Fixed amounts are entered directly. Monthly salary is added explicitly once per calendar month per employer. Calendar and scheduled proration subtract user-entered unpaid days. Scheduled mode excludes the selected weekly off. Paid leave does not reduce salary.

Attendance is informational unless daily wages are explicitly enabled. Paid attendance is incompatible with same-day work or salary for the month. Existing salary and payment records preserve original rates and amounts.

Adjusted earnings = work + paid attendance + bonuses − deductions.
Employer balance = opening + adjusted earnings − payments.
Personal net = adjusted earnings − unreimbursed expenses.

Negative balances are advances. A closing payment is an actual payment, never another expense or earning. Partial payments use Partial. The settlement view derives the remaining balance through the selected date, so later edits change it. There is no immutable payslip snapshot. Save a PDF when settling.

Changing currency is blocked once a record exists. There is no exchange-rate conversion.
