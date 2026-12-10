"use server";

// farnoudhosseini */ Server actions of the statistics screen: read-only, one snapshot per date range.
import { salesStats } from "./stats";
import type { StatsRange } from "./stats-types";

export async function statsAction(range: StatsRange) {
  return salesStats(range);
}
