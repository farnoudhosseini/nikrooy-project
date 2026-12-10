// farnoudhosseini */ Sync route of the registration section. The panel page reads the files from the browser and
// sends them here; the server decides the match and sets the protected stage, never the browser.
import { syncRegistrations } from "@/lib/crm/registrations";
import { getCurrentUser } from "@/lib/crm/session";
import type { RegistrationSyncItem } from "@/lib/crm/types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const actor = await getCurrentUser();
  const body = (await request.json().catch(() => ({}))) as { items?: RegistrationSyncItem[] };

  if (!Array.isArray(body.items)) {
    return Response.json({ ok: false, error: "فهرست ثبت‌نام‌ها نیامده است." }, { status: 400 });
  }

  const result = syncRegistrations(body.items, actor);
  return Response.json(result, { status: result.ok ? 200 : 400 });
}
