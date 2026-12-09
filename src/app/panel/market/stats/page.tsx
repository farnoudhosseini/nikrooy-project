import type { Metadata } from "next";
import { LibraryPlaceholder } from "@/components/maz/placeholder";

export const metadata: Metadata = {
  title: "داده‌ها و آمار",
};

export default function StatsPage() {
  return <LibraryPlaceholder section="stats" />;
}
