// farnoudhosseini */ Upload route of the lead import. The file stays on the server; the browser gets a preview and
// the write happens only after a second click.
import { previewLeadImport } from "@/lib/crm/lead-import";
import { getCurrentUser } from "@/lib/crm/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const actor = await getCurrentUser();
  const form = await request.formData();
  const file = form.get("file");

  if (!(file instanceof File)) {
    return Response.json({ ok: false, error: "فایلی انتخاب نشد." }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const result = previewLeadImport({ name: file.name, data: buffer }, actor);

  return Response.json(result, { status: result.ok ? 200 : 400 });
}
