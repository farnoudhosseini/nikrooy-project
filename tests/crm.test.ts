// farnoudhosseini */ Integration test of the CRM server layer. It runs on a temporary database: the head account,
// the permission checks, messages with their notice, the local assistant answer and the export scope.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const DB_PATH = join(tmpdir(), `crm-test-${Date.now()}.sqlite`);
const BACKUP_DIR = join(tmpdir(), `crm-test-backups-${Date.now()}`);
const COPY_DIR = join(tmpdir(), `crm-test-copy-${Date.now()}`);
process.env.CRM_DB_PATH = DB_PATH;
process.env.CRM_BACKUP_DIR = BACKUP_DIR;
process.env.CRM_BACKUP_COPY_DIR = COPY_DIR;
process.env.CRM_AI_API_KEY = "";

type DirectoryModule = typeof import("../src/lib/crm/directory");
type MessagesModule = typeof import("../src/lib/messages");
type AssistantModule = typeof import("../src/lib/crm/assistant");
type ReportsModule = typeof import("../src/lib/crm/reports");
type CommissionModule = typeof import("../src/lib/crm/commission");
type PeriodsModule = typeof import("../src/lib/crm/periods");
type LeadsModule = typeof import("../src/lib/crm/leads");
type FinanceModule = typeof import("../src/lib/crm/finance");
type DbModule = typeof import("../src/lib/crm/db");
type LeadColumnsModule = typeof import("../src/lib/crm/lead-columns");
type SalesOpsModule = typeof import("../src/lib/crm/sales-ops");
type BackupModule = typeof import("../src/lib/crm/backup");
type PlanModule = typeof import("../src/lib/crm/plan");

let directory: DirectoryModule;
let messages: MessagesModule;
let assistant: AssistantModule;
let reports: ReportsModule;
let commission: CommissionModule;
let periods: PeriodsModule;
let leads: LeadsModule;
let finance: FinanceModule;
let db: DbModule;
let leadColumns: LeadColumnsModule;
let salesOps: SalesOpsModule;
let backup: BackupModule;
let plan: PlanModule;

beforeAll(async () => {
  db = await import("../src/lib/crm/db");
  directory = await import("../src/lib/crm/directory");
  messages = await import("../src/lib/messages");
  assistant = await import("../src/lib/crm/assistant");
  reports = await import("../src/lib/crm/reports");
  commission = await import("../src/lib/crm/commission");
  periods = await import("../src/lib/crm/periods");
  leads = await import("../src/lib/crm/leads");
  finance = await import("../src/lib/crm/finance");
  leadColumns = await import("../src/lib/crm/lead-columns");
  salesOps = await import("../src/lib/crm/sales-ops");
  backup = await import("../src/lib/crm/backup");
  plan = await import("../src/lib/crm/plan");
});

afterAll(() => {
  db.resetDb();
  for (const suffix of ["", "-wal", "-shm"]) rmSync(`${DB_PATH}${suffix}`, { force: true });
  rmSync(BACKUP_DIR, { recursive: true, force: true });
  rmSync(COPY_DIR, { recursive: true, force: true });
});

function admin() {
  const user = directory.getUser("user-admin");
  if (!user) throw new Error("seed admin is missing");
  return user;
}

function staff(name: string, role: "sales_agent" | "sales_manager" | "accountant" | "observer") {
  const result = directory.saveUser({ name, phone: "", role, section: "crm", branchId: "", active: true }, admin());
  expect(result.ok).toBe(true);

  const created = directory.listUsers(admin()).find((user) => user.name === name);
  if (!created) throw new Error("staff was not created");

  return created;
}

describe("the head account without a login", () => {
  test("the panel acts with the active admin and has no credentials", () => {
    const user = directory.panelOwner();
    expect(user?.id).toBe("user-admin");
    expect(user?.role).toBe("admin");
    expect(Object.keys(user ?? {})).not.toContain("username");
    expect(Object.keys(user ?? {})).not.toContain("mustChangePassword");
  });

  test("a login table and its columns are gone from the schema", () => {
    const tables = db.getDb().prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[];
    const names = tables.map((table) => table.name);
    expect(names).not.toContain("sessions");
    expect(names).not.toContain("login_attempts");

    const columns = db.getDb().prepare("PRAGMA table_info(users)").all() as { name: string }[];
    const fields = columns.map((column) => column.name);
    expect(fields).not.toContain("username");
    expect(fields).not.toContain("password_hash");
    expect(fields).not.toContain("must_change_password");
  });
});

describe("permissions on the real account", () => {
  test("an agent cannot create an account", () => {
    const agent = staff("permission-agent", "sales_agent");
    const result = directory.saveUser({ name: "دوم", phone: "", role: "observer", section: "crm", branchId: "", active: true }, agent);

    expect(result.ok).toBe(false);
  });

  test("each role exports only the files of its scope", () => {
    const agent = staff("export-agent", "sales_agent");
    const accountant = staff("export-accountant", "accountant");

    // An agent sees his own sales, his own leads and his own row.
    expect(reports.reportKindAllowed(agent, "sales")).toBe(true);
    expect(reports.reportKindAllowed(agent, "leads")).toBe(true);

    // An accountant sees the money, not the leads and not the agent indices.
    expect(reports.reportKindAllowed(accountant, "sales")).toBe(true);
    expect(reports.reportKindAllowed(accountant, "leads")).toBe(false);
    expect(reports.reportKindAllowed(accountant, "agents")).toBe(false);

    expect(reports.reportKindAllowed(admin(), "leads")).toBe(true);
    expect(reports.reportKindAllowed(admin(), "agents")).toBe(true);
  });

  test("the admin builds an account from a name, a role and a branch", () => {
    const user = staff("account-target", "accountant");
    expect(user.role).toBe("accountant");
    expect(user.active).toBe(true);
  });
});

describe("per-agent commission rates", () => {
  test("each sale uses the rate of its own agent and its own day", () => {
    const first = staff("rate-agent", "sales_agent");
    const second = staff("rate-agent-2", "sales_agent");

    expect(commission.saveAgentRate({ userId: first.id, effectiveFrom: "2026-12-01", rate: 10, note: "" }, admin()).ok).toBe(true);
    expect(commission.saveAgentRate({ userId: first.id, effectiveFrom: "2027-01-01", rate: 20, note: "" }, admin()).ok).toBe(true);

    const older = commission.commissionFor({ soldAt: "2026-12-20T10:00:00.000Z", paid: 1_000_000, agentId: first.id });
    expect(older?.agentRate).toBe(10);
    expect(older?.agentAmount).toBe(100_000);

    const newer = commission.commissionFor({ soldAt: "2027-01-10T10:00:00.000Z", paid: 1_000_000, agentId: first.id });
    expect(newer?.agentRate).toBe(20);
    expect(newer?.agentAmount).toBe(200_000);

    // A person without his own version uses the fallback rate of the global rule.
    const fallback = commission.commissionFor({ soldAt: "2026-12-20T10:00:00.000Z", paid: 1_000_000, agentId: second.id });
    expect(fallback?.agentRate).toBe(commission.ruleFor("2026-12-20")?.agentRate ?? 0);
  });

  test("only the admin sets a rate, and one day has one rate per person", () => {
    const agent = staff("rate-denied", "sales_agent");

    expect(commission.saveAgentRate({ userId: agent.id, effectiveFrom: "2026-12-01", rate: 50, note: "" }, agent).ok).toBe(false);
    expect(commission.saveAgentRate({ userId: agent.id, effectiveFrom: "2026-12-01", rate: 7, note: "" }, admin()).ok).toBe(true);
    expect(commission.saveAgentRate({ userId: agent.id, effectiveFrom: "2026-12-01", rate: 9, note: "" }, admin()).ok).toBe(false);
  });

  test("the rate board shows the current rate of each person", () => {
    const agent = staff("rate-board", "sales_agent");
    commission.saveAgentRate({ userId: agent.id, effectiveFrom: "2026-12-01", rate: 12, note: "" }, admin());

    const row = commission.agentRateRows(admin(), "2026-12-15").find((item) => item.userId === agent.id);
    expect(row?.rate).toBe(12);
    expect(row?.own).toBe(true);
    expect(row?.effectiveFrom).toBe("2026-12-01");
  });
});

describe("monthly commission periods", () => {
  test("a payment enters its own month, and a closed month keeps its numbers", () => {
    const agent = staff("period-agent", "sales_agent");
    expect(commission.saveAgentRate({ userId: agent.id, effectiveFrom: "2026-12-01", rate: 10, note: "" }, admin()).ok).toBe(true);

    const lead = leads.saveLead(
      {
        fullName: "سرنخ دورهٔ آزمون",
        phone: "09120000001",
        grade: "",
        city: "",
        source: "",
        intent: "",
        branchId: "branch-main",
        guardianName: "",
        guardianPhone: "",
        note: "",
      },
      admin(),
    );
    expect(lead.ok).toBe(true);
    if (!lead.ok) return;

    db.getDb().prepare("UPDATE leads SET stage = 'registered', owner_id = ? WHERE id = ?").run(agent.id, lead.data.id);

    const sale = finance.createSale(
      { leadId: lead.data.id, totalAmount: 3_000_000, soldAt: "2026-12-15T09:00:00.000Z", note: "" },
      admin(),
    );
    expect(sale.ok).toBe(true);
    if (!sale.ok) return;

    const first = finance.addPayment(
      sale.data.id,
      { amount: 1_000_000, method: "cash", paidAt: "2026-12-16T09:00:00.000Z", receiptNo: "R1", note: "" },
      admin(),
    );
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    const open = periods.periodSummary(admin(), "2026-12");
    expect(open?.status).toBe("open");
    expect(open?.paid).toBe(1_000_000);
    expect(open?.agentCommission).toBe(100_000);

    expect(periods.closePeriod("2026-12", admin()).ok).toBe(true);
    expect(periods.periodSummary(admin(), "2026-12")?.status).toBe("closed");
    expect(periods.closePeriod("2026-12", admin()).ok).toBe(false);

    // A payment dated inside the closed month is written in the next open month.
    const late = finance.addPayment(
      sale.data.id,
      { amount: 500_000, method: "cash", paidAt: "2026-12-20T09:00:00.000Z", receiptNo: "R2", note: "دیر" },
      admin(),
    );
    expect(late.ok).toBe(true);

    const lateRow = db.getDb().prepare("SELECT period, note FROM sale_payments WHERE receipt_no = 'R2'").get() as
      | { period: string; note: string }
      | undefined;
    expect(lateRow?.period).toBe("2027-01");
    expect(lateRow?.note).toContain("دیرهنگام");

    const frozen = periods.periodSummary(admin(), "2026-12");
    expect(frozen?.paid).toBe(1_000_000);
    expect(frozen?.agentCommission).toBe(100_000);

    // A receipt of a closed month is not corrected any more.
    expect(finance.correctPayment(first.data.id, { amount: 900_000, reason: "اشتباه" }, admin()).ok).toBe(false);
  });

  test("only the admin closes a month, and an empty month is refused", () => {
    const agent = staff("period-denied", "sales_agent");

    expect(periods.closePeriod("2026-12", agent).ok).toBe(false);
    expect(periods.closePeriod("2025-01", admin()).ok).toBe(false);
    expect(periods.closePeriod("bad-month", admin()).ok).toBe(false);
  });
});

describe("internal messages", () => {
  test("a message reaches the receiver with a notice and a read state", () => {
    const sender = admin();
    const receiver = staff("message-target", "sales_agent");

    const sent = messages.sendMessage({ toIds: [receiver.id], body: "سلام، پروندهٔ تازه را ببین." }, sender);
    expect(sent.ok).toBe(true);
    expect(messages.unreadMessages(receiver)).toBe(1);

    const inbox = messages.inbox(receiver);
    expect(inbox.length).toBe(1);
    expect(inbox[0]?.fromName).toBe(sender.name);

    const notice = db
      .getDb()
      .prepare("SELECT title FROM notifications WHERE user_id = ? AND kind = 'message'")
      .get(receiver.id) as { title: string } | undefined;
    expect(notice?.title).toContain(sender.name);

    const read = messages.markMessageRead(inbox[0]!.id, receiver);
    expect(read.ok).toBe(true);
    expect(messages.unreadMessages(receiver)).toBe(0);
  });

  test("a message to an inactive account is refused", () => {
    const target = staff("inactive-target", "observer");
    directory.setUserActive(target.id, false, admin());

    const result = messages.sendMessage({ toIds: [target.id], body: "پیام" }, admin());
    expect(result.ok).toBe(false);
  });

  test("a message to a role group reaches every person of the group", () => {
    const first = staff("group-manager-one", "sales_manager");
    const second = staff("group-manager-two", "sales_manager");
    const others = messages.messageContacts(admin()).filter((contact) => contact.role === "sales_manager");
    expect(others.length).toBeGreaterThanOrEqual(1);

    const result = messages.sendMessage({ toIds: [first.id, second.id], body: "جلسهٔ فروش فردا صبح." }, admin());
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.sent).toBe(2);

    expect(messages.unreadMessages(first)).toBe(1);
    expect(messages.unreadMessages(second)).toBe(1);
  });

  test("the same account cannot send a message to itself", () => {
    const sender = staff("self-message", "sales_agent");

    expect(messages.sendMessage({ toIds: [sender.id], body: "سلام" }, sender).ok).toBe(false);
  });

  test("the messenger needs no permission of a product", () => {
    // farnoudhosseini */ An observer may open almost nothing, but he still has a panel account and a messenger.
    const observer = staff("messenger-observer", "observer");

    expect(messages.messageContacts(observer).length).toBeGreaterThan(0);
    expect(messages.sendMessage({ toIds: [admin().id], body: "سلام از ناظر" }, observer).ok).toBe(true);
    expect(messages.unreadMessages(admin())).toBeGreaterThanOrEqual(1);
  });
});

describe("the day plan", () => {
  test("today and tomorrow keep their own tasks under their owner", () => {
    const lead = leads.saveLead(
      {
        fullName: "سرنخ برنامهٔ روز",
        phone: "09120000031",
        grade: "",
        city: "",
        source: "",
        intent: "",
        branchId: "branch-main",
        guardianName: "",
        guardianPhone: "",
        note: "",
      },
      admin(),
    );
    expect(lead.ok).toBe(true);
    if (!lead.ok) return;

    const today = plan.planDayBounds("today");
    const tomorrow = plan.planDayBounds("tomorrow");

    expect(
      salesOps.createFollowup(
        lead.data.id,
        { priority: "high", dueAt: new Date(today.from + 3 * 3_600_000).toISOString(), note: "کار امروز" },
        admin(),
      ).ok,
    ).toBe(true);
    expect(
      salesOps.createFollowup(
        lead.data.id,
        { priority: "normal", dueAt: new Date(tomorrow.from + 3 * 3_600_000).toISOString(), note: "کار فردا" },
        admin(),
      ).ok,
    ).toBe(true);

    const counts = plan.planCounts(admin());
    expect(counts.today).toBeGreaterThanOrEqual(1);
    expect(counts.tomorrow).toBeGreaterThanOrEqual(1);

    const todayGroups = plan.planGroups(admin(), "today");
    const mine = todayGroups.find((group) => group.userId === "user-admin");
    expect(mine?.tasks.some((task) => task.note === "کار امروز")).toBe(true);
    expect(mine?.tasks.some((task) => task.note === "کار فردا")).toBe(false);

    const tomorrowGroups = plan.planGroups(admin(), "tomorrow");
    expect(tomorrowGroups.some((group) => group.tasks.some((task) => task.note === "کار فردا"))).toBe(true);
  });
});

describe("assistant", () => {
  test("without a model key it answers from the brief of the role", async () => {
    const result = await assistant.askAssistant("نرخ تبدیل چقدر است؟", admin());
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.source).toBe("local");
      expect(result.data.body).toContain("نرخ تبدیل");
    }
  });

  test("the history belongs to one account", async () => {
    const agent = staff("assistant-agent", "sales_agent");
    await assistant.askAssistant("پیگیری‌ها چطور است؟", agent);

    expect(assistant.listAssistantMessages(agent).length).toBe(1);
    expect(assistant.listAssistantMessages(admin()).every((item) => item.id !== assistant.listAssistantMessages(agent)[0]?.id)).toBe(true);

    assistant.clearAssistantHistory(agent);
    expect(assistant.listAssistantMessages(agent).length).toBe(0);
  });
});

describe("personal lead columns", () => {
  test("each account keeps its own columns", () => {
    const first = staff("columns-agent", "sales_agent");
    const second = staff("columns-agent-2", "sales_agent");

    expect(leadColumns.leadColumnsFor(first.id)).toEqual(["gradeCity"]);

    expect(leadColumns.saveLeadColumns(["note", "source"], first).ok).toBe(true);
    expect(leadColumns.leadColumnsFor(first.id)).toEqual(["source", "note"]);
    expect(leadColumns.leadColumnsFor(second.id)).toEqual(["gradeCity"]);

    expect(leadColumns.saveLeadColumns([], first).ok).toBe(false);
    expect(leadColumns.saveLeadColumns(["unknown"], first).ok).toBe(false);
    expect(leadColumns.leadColumnsFor(first.id)).toEqual(["source", "note"]);
  });
});

describe("trend, comparison and follow-up export", () => {
  test("the trend and the comparison read the period numbers", () => {
    const trend = periods.periodTrend(admin());
    const december = trend.find((point) => point.month === "2026-12");

    expect(december?.paid).toBe(1_000_000);
    expect(december?.status).toBe("closed");
    expect(trend.map((point) => point.month)).toContain("2027-01");

    const comparison = periods.comparePeriods(admin(), "2027-01");
    expect(comparison.current?.paid).toBe(500_000);
    expect(comparison.previous?.paid).toBe(1_000_000);
  });

  test("a follow-up export has the rows of the scope", () => {
    const lead = leads.saveLead(
      {
        fullName: "سرنخ پیگیری آزمون",
        phone: "09120000002",
        grade: "",
        city: "",
        source: "",
        intent: "",
        branchId: "branch-main",
        guardianName: "",
        guardianPhone: "",
        note: "",
      },
      admin(),
    );
    expect(lead.ok).toBe(true);
    if (!lead.ok) return;

    expect(salesOps.createFollowup(lead.data.id, { priority: "high", dueAt: "", note: "تماس دوباره" }, admin()).ok).toBe(true);

    const table = reports.exportTable(admin(), "followups");
    expect(table?.headers).toContain("وضعیت");
    expect(table?.rows.some((row) => row[2] === "تماس دوباره" && row[6] === "باز")).toBe(true);

    expect(reports.reportKindAllowed(staff("followup-agent", "sales_agent"), "followups")).toBe(true);
    expect(reports.reportKindAllowed(staff("followup-accountant", "accountant"), "followups")).toBe(false);
  });

  test("the daily backup also writes the outer copy", () => {
    const file = backup.runBackup(new Date("2026-12-11T03:00:00.000Z"));

    expect(existsSync(file.path)).toBe(true);
    expect(file.copied).toBe(join(COPY_DIR, file.name));
    if (file.copied) expect(existsSync(file.copied)).toBe(true);
  });
});
