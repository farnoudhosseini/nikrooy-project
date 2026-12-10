// farnoudhosseini */ Upload route of the book import. The file never touches the screens; the preview comes back
// as JSON and the write happens only after the user confirms.
import { previewBookImport } from "@/lib/maz/exchange";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const form = await request.formData();
  const file = form.get("file");

  if (!(file instanceof File)) {
    return Response.json({ ok: false, error: "فایلی انتخاب نشد." }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const result = previewBookImport({ name: file.name, data: buffer });

  return Response.json(result, { status: result.ok ? 200 : 400 });
}
