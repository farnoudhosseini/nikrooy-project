// farnoudhosseini */ Write route of the lead import. It takes the batch id from the preview, so the same file
// cannot be imported twice, and checks the permission again.
import { applyLeadImport } from "@/lib/crm/lead-import";
import { getCurrentUser } from "@/lib/crm/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const actor = await getCurrentUser();
  const body = (await request.json().catch(() => ({}))) as { batchId?: string };

  if (!body.batchId) return Response.json({ ok: false, error: "شناسهٔ فایل ورودی نیامده است." }, { status: 400 });

  const result = applyLeadImport(body.batchId, actor);
  return Response.json(result, { status: result.ok ? 200 : 400 });
}
