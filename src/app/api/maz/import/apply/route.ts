// farnoudhosseini */ Write route of the book import: it takes the batch id from the preview, so the same
// file cannot be imported twice.
import { applyBookImport } from "@/lib/maz/exchange";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { batchId?: string };
  if (!body.batchId) return Response.json({ ok: false, error: "شناسهٔ فایل ورودی نیامده است." }, { status: 400 });

  const result = applyBookImport(body.batchId);
  return Response.json(result, { status: result.ok ? 200 : 400 });
}
