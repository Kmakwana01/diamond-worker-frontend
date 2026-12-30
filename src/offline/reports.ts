import { Share } from "react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import * as FS from "expo-file-system/legacy";
import { parseISO, subDays } from "date-fns";
import { Filter, list, totals } from "./ledger";
import { dayKey, fromCash } from "./money";
import type { State } from "./ui";
import { saveAs, cleanupTemporaryExports } from "./backup";
export async function report(ctx: State, f: Filter, mode: string) {
  const { p, t, money, employers } = ctx;
  const header = [
    "Date",
    "Employer",
    "Details",
    "Title",
    "Quantity",
    "Unit",
    "Rate",
    "Method",
    "Amount",
    "Notes",
  ].map(t);
  const rows: string[][] = [];
  for (let offset = 0; ; offset += 300) {
    const batch = await list(f, 300, offset);
    for (const e of batch) {
      const d = JSON.parse(e.data);
      rows.push([
        e.date,
        employers.find((x) => x.id === e.employer)?.name || t("Personal"),
        t(e.kind),
        t(
          e.title ||
            (e.kind === "Attendance"
              ? d.status
              : e.kind === "Payment"
                ? d.type
                : "") ||
            "",
        ),
        e.kind === "Work" ? d.qty || "" : "",
        e.kind === "Work" ? t(d.unit || "") : "",
        e.kind === "Work" ? d.rate : "",
        t(e.kind === "Work" ? d.method : d.channel || ""),
        fromCash(e.value, p.currency),
        d.note || "",
      ]);
    }
    if (batch.length < 300) break;
  }
  const data = await totals(f);
  const filtered = !!(f.kind || f.method || f.search);
  const opening = f.from
    ? (
        await totals({
          ...f,
          from: undefined,
          to: dayKey(subDays(parseISO(f.from), 1)),
        })
      ).balance
    : 0;
  const info = [
    ["Opening", opening + data.opening],
    ["Earned", data.earned],
    ["Received", data.paid],
    ["Expense", data.cost],
    ["Net income", data.net],
    ["Outstanding", opening + data.balance],
  ]
    .filter(
      ([k]) => !filtered || !["Opening", "Outstanding"].includes(String(k)),
    )
    .map(([k, n]) => [t(String(k)), money(Number(n))]);
  const title = ["Daily Work", p.name, f.from, f.to, p.currency]
    .filter(Boolean)
    .join(" · ");
  const file = "DailyWork-" + Date.now();
  if (mode === "CSV") {
    const csv = [header, ...rows, ...info]
      .map((row) =>
        row
          .map(
            (s) =>
              '"' +
              (/^[\s]*[=+@-]/.test(s) ? "'" : "") +
              s.replace(/"/g, '""') +
              '"',
          )
          .join(","),
      )
      .join("\r\n");
    await saveAs(file + ".csv", "text/csv", "\ufeff" + csv);
    return;
  }
  if (mode === "Share") {
    await Share.share({
      message: [
        title,
        ...info.map((r) => r.join("  ")),
        ...rows.slice(0, 200).map((r) => r.filter(Boolean).join(" · ")),
        rows.length > 200 ? "… " + t("More") + " (PDF)" : "",
      ].join("\n"),
    });
    return;
  }
  const escape = (s: string) =>
    s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  const cells = (r: string[]) =>
    "<tr>" + r.map((s) => "<td>" + escape(s) + "</td>").join("") + "</tr>";
  const html =
    '<html><head><meta charset="UTF-8"><style>@page{size:A4 landscape;margin:12mm}body{font:12px sans-serif;color:#162a45}h2{color:#2057d4}table{width:100%;border-collapse:collapse}td{padding:7px;border-bottom:1px solid #dde4ee;max-width:140px;overflow-wrap:anywhere}thead{background:#e6efff;font-weight:bold;display:table-header-group}tr{break-inside:avoid}</style></head><body><h2>' +
    escape(title) +
    "</h2><table>" +
    info.map(cells).join("") +
    "</table><br><table><thead>" +
    cells(header) +
    "</thead><tbody>" +
    rows.map(cells).join("") +
    "</tbody></table></body></html>";
  if (mode === "Preview") {
    await Print.printAsync({ html });
    return;
  }
  const { uri } = await Print.printToFileAsync({
    html,
    width: 842,
    height: 595,
  });
  if (mode === "PDF") {
    await cleanupTemporaryExports().catch(() => {});
    const shared = FS.cacheDirectory + file + ".pdf";
    await FS.copyAsync({ from: uri, to: shared });
    await FS.deleteAsync(uri, { idempotent: true });
    await Sharing.shareAsync(shared, { mimeType: "application/pdf" });
  } else
    try {
      await saveAs(
        file + ".pdf",
        "application/pdf",
        await FS.readAsStringAsync(uri, { encoding: FS.EncodingType.Base64 }),
        false,
        true,
      );
    } finally {
      await FS.deleteAsync(uri, { idempotent: true }).catch(() => {});
    }
}
