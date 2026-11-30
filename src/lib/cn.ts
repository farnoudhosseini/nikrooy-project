export type ClassValue = string | number | null | false | undefined;

// farnoudhosseini */ Joins conditional class names without pulling in a utility dependency.
export function cn(...values: ClassValue[]): string {
  return values.filter(Boolean).join(" ");
}
