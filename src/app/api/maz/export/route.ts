// farnoudhosseini */ Excel export route: one request, one file, built from the same rules as the screens.
import { exportSheet } from "@/lib/maz/exchange";
import type { ExportKind } from "@/lib/maz/exchange-types";

export const runtime = "nodejs";

const KINDS: ExportKind[] = ["books", "orders", "customers", "pending"];

export async function GET(request: Request) {
  const value = new URL(request.url).searchParams.get("kind") ?? "";
  const kind = KINDS.find((item) => item === value);

  if (!kind) return Response.json({ ok: false, error: "نوع خروجی معتبر نیست." }, { status: 400 });

  const file = exportSheet(kind);

  return new Response(new Uint8Array(file.buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="export-${kind}.xlsx"; filename*=UTF-8''${encodeURIComponent(file.fileName)}`,
      "Cache-Control": "no-store",
    },
  });
}
