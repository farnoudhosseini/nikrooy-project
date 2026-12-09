// farnoudhosseini */ Personalization of the exam tool. The tool page reads this key in the browser, so the
// panel settings screen and the tool agree without a server. The shape must stay backward compatible.
export const EXAM_BRAND_KEY = "nk-exam-brand-v1";

export type ExamBrand = {
  orgName: string;
  examName: string;
  credit: string;
  logo: string;
  fontText: string;
  fontTitle: string;
  cardTitle: string;
  cardNote: string;
  cardWatermark: string;
  defaultDate: string;
};

export const defaultExamBrand: ExamBrand = {
  orgName: "ابزار ساخت فایل‌های آزمون",
  examName: "آزمون ماز",
  credit: "designed by Amir.N",
  logo: "",
  fontText: "B Nazanin",
  fontTitle: "B Titr",
  cardTitle: "",
  cardNote: "",
  cardWatermark: "",
  defaultDate: "",
};

const text = (value: unknown, fallback: string) => (typeof value === "string" ? value : fallback);

// farnoudhosseini */ Unknown or missing fields fall back to the default, so an old saved object never breaks.
export function normalizeExamBrand(raw: unknown): ExamBrand {
  const source = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof ExamBrand, unknown>>;

  return {
    orgName: text(source.orgName, defaultExamBrand.orgName),
    examName: text(source.examName, defaultExamBrand.examName),
    credit: text(source.credit, defaultExamBrand.credit),
    logo: text(source.logo, defaultExamBrand.logo),
    fontText: text(source.fontText, defaultExamBrand.fontText),
    fontTitle: text(source.fontTitle, defaultExamBrand.fontTitle),
    cardTitle: text(source.cardTitle, defaultExamBrand.cardTitle),
    cardNote: text(source.cardNote, defaultExamBrand.cardNote),
    cardWatermark: text(source.cardWatermark, defaultExamBrand.cardWatermark),
    defaultDate: text(source.defaultDate, defaultExamBrand.defaultDate),
  };
}

export function loadExamBrand(): ExamBrand {
  try {
    return normalizeExamBrand(JSON.parse(window.localStorage.getItem(EXAM_BRAND_KEY) ?? "null"));
  } catch {
    return { ...defaultExamBrand };
  }
}

export function saveExamBrand(brand: ExamBrand): void {
  window.localStorage.setItem(EXAM_BRAND_KEY, JSON.stringify(normalizeExamBrand(brand)));
}
