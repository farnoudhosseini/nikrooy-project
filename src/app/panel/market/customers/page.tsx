import type { Metadata } from "next";
import { LibraryPlaceholder } from "@/components/maz/placeholder";

export const metadata: Metadata = {
  title: "مشتریان",
};

export default function CustomersPage() {
  return <LibraryPlaceholder section="customers" />;
}
