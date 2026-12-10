// farnoudhosseini */ Types of the statistics screen only: one snapshot for one date range.
export type StatsRange = "7" | "30" | "90" | "365" | "all";

export type StatsMonth = {
  key: string;
  label: string;
  orders: number;
  sales: number;
  profit: number;
};

export type StatsSnapshot = {
  range: StatsRange;
  from: string | null;
  totals: {
    orders: number;
    items: number;
    sales: number;
    paid: number;
    balance: number;
    profit: number;
    delivered: number;
    undelivered: number;
    problem: number;
  };
  monthly: StatsMonth[];
  topBooks: { id: string; name: string; count: number; sales: number; profit: number }[];
  pending: { orderId: string; customerName: string; bookName: string; status: string; at: string }[];
  lowStock: { id: string; name: string; stock: number }[];
};
