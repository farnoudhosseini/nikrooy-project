// farnoudhosseini */ Assistant of Sayareh. It answers only from the numbers the signed-in person may already see:
// the same dashboard service builds its brief. Without a model key it gives the same numbers in a short local
// answer, so the screen is never a dead button; with a key it sends the brief and the question to the model.
import { getDb, newId, withTransaction } from "./db";
import { can } from "./permissions";
import { roleDashboard } from "./dashboard";
import { assistantEnabled } from "./settings";
import type { ActionResult, AssistantBrief, AssistantLine, AssistantMessage, CrmUser } from "./types";

const BASE_URL = process.env.CRM_AI_BASE_URL ?? "https://inference.baseten.co/v1";
const MODEL = process.env.CRM_AI_MODEL ?? "deepseek-ai/DeepSeek-V3-0324";

export function modelConfigured(): boolean {
  return Boolean(process.env.CRM_AI_API_KEY);
}

// farnoudhosseini */ The brief is small on purpose: a model can only repeat what these lines say, and a person
// never gets a number from outside his own scope.
export function assistantBrief(actor: CrmUser): AssistantBrief {
  const data = roleDashboard(actor);
  const lines: AssistantLine[] = [];

  if (data.leads) {
    lines.push({ label: "سرنخ فعال", value: String(data.leads.total) });
    lines.push({ label: "سرنخ ثبت‌نام‌شده", value: String(data.leads.registered) });
    lines.push({ label: "نرخ تبدیل", value: `${data.leads.conversion}٪` });
    for (const stage of data.leads.byStage) lines.push({ label: `سرنخ در وضعیت ${stage.stage}`, value: String(stage.count) });
  }

  if (data.followups) {
    lines.push({ label: "پیگیری باز", value: String(data.followups.open) });
    lines.push({ label: "پیگیری گذشته از موعد", value: String(data.followups.overdue) });
  }

  if (data.registrations) {
    lines.push({ label: "ثبت‌نام منتظر تطبیق", value: String(data.registrations.pending) });
    lines.push({ label: "ثبت‌نام چند گزینه", value: String(data.registrations.ambiguous) });
  }

  if (data.finance) {
    lines.push({ label: "فروش", value: String(data.finance.sales) });
    lines.push({ label: "مبلغ قرارداد", value: String(data.finance.totalAmount) });
    lines.push({ label: "وصولی", value: String(data.finance.paid) });
    lines.push({ label: "بدهی مشتریان", value: String(data.finance.debt) });
    lines.push({ label: "پورسانت کارشناسان", value: String(data.finance.agentCommission) });
    lines.push({ label: "پورسانت مدیر فروش", value: String(data.finance.managerCommission) });

    for (const person of data.finance.agents)
      lines.push({ label: `پورسانت ${person.name}`, value: `${person.commission} (${person.sales} فروش)` });
  }

  if (data.agents) {
    for (const agent of data.agents)
      lines.push({
        label: `کارشناس ${agent.name}`,
        value: `${agent.leads} سرنخ، ${agent.registered} ثبت‌نام، نرخ تبدیل ${agent.conversion}٪، میانگین اولین تماس ${
          agent.firstContactHours === null ? "بدون تماس" : `${agent.firstContactHours} ساعت`
        }`,
      });
  }

  const scope = can(actor.role, "lead.view.all") ? "همهٔ شعب" : actor.branchName || "شعبهٔ شما";

  return { scope, role: actor.role, lines };
}

// farnoudhosseini */ A question about one topic gets the matching lines first; anything else gets the whole brief.
function localAnswer(question: string, brief: AssistantBrief): string {
  const words = question.split(/[\s،.؟?!:]+/).filter((word) => word.length > 2);
  const matched = brief.lines.filter((line) => words.some((word) => line.label.includes(word)));

  const chosen = matched.length > 0 ? matched : brief.lines;
  if (chosen.length === 0) return "در محدودهٔ دسترسی شما هنوز داده‌ای ثبت نشده است.";

  const body = chosen.map((line) => `- ${line.label}: ${line.value}`).join("\n");

  return `اعداد ${brief.scope} از دادهٔ همین CRM:\n${body}\n\nاین پاسخ محلی و بدون مدل ساخته شد. برای پرسش آزاد، کلید دستیار را تنظیم کنید.`;
}

async function askModel(question: string, brief: AssistantBrief): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 40_000);

  try {
    const response = await fetch(`${BASE_URL.replace(/\/+$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.CRM_AI_API_KEY ?? ""}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.2,
        max_tokens: 600,
        messages: [
          {
            role: "system",
            content:
              "تو دستیار CRM سیاره (پنل مدیریت ثبت‌نام دانش‌آموز) هستی. فقط از اعداد خلاصهٔ زیر پاسخ بده. " +
              "اگر پاسخ در خلاصه نیست، بگو در محدودهٔ دسترسی این نقش نیست. کوتاه، فارسی و بدون حدس بنویس. " +
              "مبلغ‌ها به تومان و بدون اعشار هستند.\n\n" +
              `محدودهٔ دسترسی: ${brief.scope}\n` +
              brief.lines.map((line) => `${line.label}: ${line.value}`).join("\n"),
          },
          { role: "user", content: question },
        ],
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`پاسخ مدل با کد ${response.status}: ${text.slice(0, 160)}`);
    }

    const payload = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const answer = payload.choices?.[0]?.message?.content?.trim() ?? "";
    if (!answer) throw new Error("مدل پاسخ خالی داد.");

    return answer;
  } finally {
    clearTimeout(timer);
  }
}

export async function askAssistant(question: string, actor: CrmUser): Promise<ActionResult<AssistantMessage>> {
  if (!can(actor.role, "ai.use")) return { ok: false, error: "این نقش اجازهٔ استفاده از دستیار را ندارد." };
  if (!assistantEnabled()) return { ok: false, error: "مدیر کل دستیار را بسته است." };

  const text = question.trim();
  if (text.length < 3) return { ok: false, error: "پرسش کوتاه است. کمی بیشتر بنویسید." };
  if (text.length > 500) return { ok: false, error: "پرسش باید کمتر از ۵۰۰ نویسه باشد." };

  const brief = assistantBrief(actor);
  let answer: string;
  let source: "model" | "local" = "local";

  if (modelConfigured()) {
    try {
      answer = await askModel(text, brief);
      source = "model";
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : "دستیار پاسخ نداد." };
    }
  } else {
    answer = localAnswer(text, brief);
  }

  const at = new Date().toISOString();
  const reply: AssistantMessage = { id: newId("aimsg"), question: text, body: answer, source, at };

  withTransaction((tx) => {
    const insert = tx.prepare("INSERT INTO assistant_messages (id, actor_id, role, body, source, at) VALUES (?, ?, ?, ?, ?, ?)");
    insert.run(reply.id, actor.id, "assistant", answer, source, at);
    insert.run(newId("aimsg"), actor.id, "user", text, "question", at);
  });

  return { ok: true, data: reply };
}

export function listAssistantMessages(actor: CrmUser, limit = 40): AssistantMessage[] {
  if (!can(actor.role, "ai.use")) return [];

  const rows = getDb()
    .prepare(
      `SELECT q.id, q.body AS question, a.body AS answer, a.source, a.at
         FROM assistant_messages a
         JOIN assistant_messages q
           ON q.actor_id = a.actor_id AND q.role = 'user' AND q.at = a.at
        WHERE a.actor_id = ? AND a.role = 'assistant'
     ORDER BY a.at DESC, a.id DESC LIMIT ?`,
    )
    .all(actor.id, limit) as { id: string; question: string; answer: string; source: string; at: string }[];

  return rows.map((row) => ({
    id: row.id,
    question: row.question,
    body: row.answer,
    source: row.source === "model" ? "model" : "local",
    at: row.at,
  }));
}

export function clearAssistantHistory(actor: CrmUser): ActionResult {
  if (!can(actor.role, "ai.use")) return { ok: false, error: "این نقش اجازهٔ استفاده از دستیار را ندارد." };

  getDb().prepare("DELETE FROM assistant_messages WHERE actor_id = ?").run(actor.id);

  return { ok: true, data: undefined };
}
