// farnoudhosseini */ Data access for the registration module. Every function is async on purpose: it
// mirrors the shape of the future API, so only this file changes when the backend arrives.
import { jalaliValue, todayJalali } from "@/lib/jalali";
import { mergeColumns, defaultPaymentColumns, defaultStudentColumns, paymentColumnCatalog, studentColumnCatalog } from "./columns";
import { defaultSettings, seedRegistrations } from "./defaults";
import type { RegistrationDraft, RegistrationSettings, StudentRegistration } from "./types";

const SETTINGS_KEY = "sims-registration-settings-v1";
const REGISTRATIONS_KEY = "sims-registrations-v1";

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;

  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;

    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // farnoudhosseini */ A full quota must not break the form; the screen reports it separately.
  }
}

// farnoudhosseini */ Settings saved before a new screen existed have no such field yet; filling the gaps
// from the defaults keeps old local storage working without wiping the user's own edits.
function normalizeSettings(stored: Partial<RegistrationSettings>): RegistrationSettings {
  return {
    products: stored.products ?? defaultSettings.products,
    rules: stored.rules ?? defaultSettings.rules,
    accounts: stored.accounts ?? defaultSettings.accounts,
    excelColumns: stored.excelColumns?.length ? stored.excelColumns : defaultSettings.excelColumns,
    staffName: stored.staffName?.trim() || defaultSettings.staffName,
    studentColumns: mergeColumns(studentColumnCatalog, stored.studentColumns, defaultStudentColumns()),
    paymentColumns: mergeColumns(paymentColumnCatalog, stored.paymentColumns, defaultPaymentColumns()),
  };
}

// farnoudhosseini */ Files written before the registrar and the collection mark existed get both filled in
// on read, so no screen ever meets an undefined name or checkbox.
function normalizeRegistrations(stored: StudentRegistration[]): StudentRegistration[] {
  return stored.map((registration) => ({
    ...registration,
    registrar: registration.registrar ?? "",
    studentPhone: registration.studentPhone ?? "",
    payments: registration.payments.map((payment) => ({ ...payment, collected: payment.collected ?? false })),
  }));
}

export async function getRegistrationSettings(): Promise<RegistrationSettings> {
  const stored = read<Partial<RegistrationSettings> | null>(SETTINGS_KEY, null);

  if (stored) return normalizeSettings(stored);

  write(SETTINGS_KEY, defaultSettings);
  return defaultSettings;
}

export async function saveRegistrationSettings(settings: RegistrationSettings): Promise<RegistrationSettings> {
  write(SETTINGS_KEY, settings);
  return settings;
}

export async function listRegistrations(): Promise<StudentRegistration[]> {
  const stored = read<StudentRegistration[] | null>(REGISTRATIONS_KEY, null);

  if (stored) return sortNewestFirst(normalizeRegistrations(stored));

  write(REGISTRATIONS_KEY, seedRegistrations);
  return sortNewestFirst(seedRegistrations);
}

function sortNewestFirst(registrations: StudentRegistration[]): StudentRegistration[] {
  return [...registrations].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// farnoudhosseini */ "1405-005": the current Jalali year plus one more than the highest sequence.
export function buildStudentNumber(registrations: StudentRegistration[]): string {
  const { year } = todayJalali();
  const prefix = `${year}-`;
  const highest = registrations.reduce((max, registration) => {
    if (!registration.studentNumber.startsWith(prefix)) return max;

    const sequence = Number(registration.studentNumber.slice(prefix.length));
    return Number.isFinite(sequence) ? Math.max(max, sequence) : max;
  }, 0);

  return `${prefix}${String(highest + 1).padStart(3, "0")}`;
}

export async function nextStudentNumber(): Promise<string> {
  return buildStudentNumber(await listRegistrations());
}

export async function createRegistration(draft: RegistrationDraft): Promise<StudentRegistration> {
  const registrations = await listRegistrations();
  const registration: StudentRegistration = {
    ...draft,
    id: `reg-${Date.now().toString(36)}`,
    studentNumber: buildStudentNumber(registrations),
    createdAt: new Date().toISOString(),
  };

  write(REGISTRATIONS_KEY, [registration, ...registrations]);

  return registration;
}

export async function getRegistration(id: string): Promise<StudentRegistration | null> {
  const registrations = await listRegistrations();

  return registrations.find((registration) => registration.id === id) ?? null;
}

// farnoudhosseini */ Editing keeps the id, the student number and the creation date: those identify the
// file and never change when the data behind it is corrected.
export async function updateRegistration(
  id: string,
  draft: RegistrationDraft,
): Promise<StudentRegistration | null> {
  const registrations = await listRegistrations();
  const current = registrations.find((registration) => registration.id === id);

  if (!current) return null;

  const updated: StudentRegistration = { ...current, ...draft };
  write(
    REGISTRATIONS_KEY,
    registrations.map((registration) => (registration.id === id ? updated : registration)),
  );

  return updated;
}

// farnoudhosseini */ The collection check is a confirmation mark, so it is written without touching the
// paid total or the remaining amount of the file.
export async function setPaymentCollected(
  id: string,
  paymentId: string,
  collected: boolean,
): Promise<StudentRegistration | null> {
  const registrations = await listRegistrations();
  const current = registrations.find((registration) => registration.id === id);

  if (!current) return null;

  const updated: StudentRegistration = {
    ...current,
    payments: current.payments.map((payment) => (payment.id === paymentId ? { ...payment, collected } : payment)),
  };
  write(
    REGISTRATIONS_KEY,
    registrations.map((registration) => (registration.id === id ? updated : registration)),
  );

  return updated;
}

// farnoudhosseini */ Used by the screens for their "today" defaults without duplicating the parser.
export const todayValue = jalaliValue;
