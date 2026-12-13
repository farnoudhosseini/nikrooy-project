import { redirect } from "next/navigation";

// farnoudhosseini */ Messages left the CRM and became a section of the panel. An old address or bookmark still
// lands on the messenger instead of a placeholder page.
export default function OldCrmMessagesPage() {
  redirect("/panel/messages");
}
