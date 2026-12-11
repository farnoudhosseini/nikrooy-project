// farnoudhosseini */ Excel export of the CRM. The server checks the role and the scope first, then writes one sheet
// with the same rows the screen shows.
import { exportTable, reportKindAllowed } from "@/lib/crm/reports";
import { getCurrentUser } from "@/lib/crm/session";
import { writeSheet } from "@/lib/maz/xlsx";
import type { ReportKind } from "@/lib/crm/types";

export const runtime = "nodejs";

const kinds: ReportKind[] = ["leads", "agents", "sales", "followups"];

export async function GET(request: Request) {
  const actor = await getCurrentUser();
  const kind = new URL(request.url).searchParams.get("kind") ?? "";

  if (!kinds.includes(kind as ReportKind)) {
    return Response.json({ ok: false, error: "نوع خروجی شناخته نشد." }, { status: 400 });
  }

  if (!reportKindAllowed(actor, kind as ReportKind)) {
    return Response.json({ ok: false, error: "این خروجی را ندارید." }, { status: 403 });
  }

  const table = exportTable(actor, kind as ReportKind);
  if (!table) {
    return Response.json({ ok: false, error: "داده‌ای برای این خروجی نیست." }, { status: 400 });
  }

  const buffer = writeSheet(table);
  const stamp = new Date().toISOString().slice(0, 10);

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="crm-${kind}-${stamp}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
