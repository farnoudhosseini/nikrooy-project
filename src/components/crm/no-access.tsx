// farnoudhosseini */ One honest state for a page the current role may not open. The server also refuses the
// matching actions, so this screen is not the only guard.
import { Lock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export function NoAccess({ what }: { what: string }) {
  return (
    <Card className="flex min-h-44 items-center justify-center p-6">
      <EmptyState icon={Lock} title="دسترسی ندارید" description={`نقش فعلی شما اجازهٔ مشاهدهٔ ${what} را ندارد.`} />
    </Card>
  );
}
