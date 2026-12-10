// farnoudhosseini */ Backup route: GET downloads one database file, POST restores a checked file.
import { createBackup, restoreBackup } from "@/lib/maz/backup";

export const runtime = "nodejs";

function attachmentName(name: string): string {
  return `attachment; filename="maz-backup.sqlite"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

export async function GET() {
  const file = createBackup();

  return new Response(new Uint8Array(file.buffer), {
    headers: {
      "Content-Type": "application/x-sqlite3",
      "Content-Disposition": attachmentName(file.fileName),
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: Request) {
  const form = await request.formData();
  const file = form.get("file");

  if (!(file instanceof File)) {
    return Response.json({ ok: false, error: "فایلی انتخاب نشد." }, { status: 400 });
  }

  const result = restoreBackup(Buffer.from(await file.arrayBuffer()));
  return Response.json(result, { status: result.ok ? 200 : 400 });
}
