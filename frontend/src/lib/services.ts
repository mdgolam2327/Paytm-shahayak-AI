import type { Draft } from "./api";
import {
  ScanLine,
  UserRound,
  Landmark,
  History,
  ArrowDownLeft,
  Split,
  Coins,
  Zap,
  Smartphone,
  CreditCard,
  Lightbulb,
  Car,
  HandCoins,
  Tv,
  LayoutGrid,
  PhoneCall,
  Flame,
  Droplets,
  CalendarDays,
  CalendarCheck,
  PiggyBank,
  RotateCw,
  ChartPie,
  Bike,
  Receipt,
  ChartNoAxesCombined,
  WalletCards,
  Gauge,
  ChartColumn,
  TrainFront,
  Ticket,
  Gift,
  BadgePercent,
  Bell,
  ShieldCheck,
} from "lucide-react";
export const catalog = {
  scan: ["Scan any QR", ScanLine],
  pay: ["Pay Anyone", UserRound],
  bank: ["To Bank & Self A/c", Landmark],
  history: ["Balance & History", History],
  receive: ["Receive Money", ArrowDownLeft],
  split: ["Split Bills", Split],
  pocket: ["Pocket Money", Coins],
  lite: ["UPI Lite", Zap],
  mobile: ["Mobile Recharge/Bill", Smartphone],
  card: ["Credit Card Bill", CreditCard],
  electric: ["Electricity Bill", Lightbulb],
  fastag: ["FASTag Recharge", Car],
  loanEmi: ["Loan EMI Payment", HandCoins],
  dth: ["DTH Recharge", Tv],
  bills: ["View All", LayoutGrid],
  broadband: ["Broadband/Landline", PhoneCall],
  gas: ["Piped Gas", Flame],
  water: ["Water Bill", Droplets],
  dailyGold: ["Save Gold Daily", CalendarDays],
  dailySilver: ["Save Silver Daily", CalendarCheck],
  gold: ["Save in Gold", PiggyBank],
  round: ["Gold Round-Up", RotateCw],
  loan: ["Loan", HandCoins],
  fund: ["Mutual Fund", ChartPie],
  car: ["Car Insurance", Car],
  bike: ["Bike Insurance", Bike],
  postpaid: ["Paytm Postpaid", Receipt],
  stocks: ["Stocks", ChartNoAxesCombined],
  credit: ["Get Credit Card", WalletCards],
  finance: ["View All", LayoutGrid],
  insurance: ["Insurance Premium", ShieldCheck],
  score: ["Check Your Credit Score", Gauge],
  roundTool: ["Round Up Spends In Gold", Coins],
  spends: ["Track Your Spends", ChartColumn],
  pnr: ["IRCTC PNR Status", TrainFront],
  deals: ["Claim Deals", Ticket],
  vouchers: ["Gift Vouchers", Gift],
  offers: ["Cashback & Offers", BadgePercent],
  all: ["See All Services", LayoutGrid],
  reminder: ["Set Reminder", Bell],
} as const;
export type Service = keyof typeof catalog;
export const ids = Object.keys(catalog) as Service[];
export const transfers: Service[] = ["scan", "pay", "bank", "history"];
export const pills: Service[] = ["receive", "split", "pocket", "lite"];
export const bills: Service[] = [
  "mobile",
  "card",
  "electric",
  "fastag",
  "loanEmi",
  "dth",
  "bills",
];
export const allBills: Service[] = [
  ...bills.filter((k) => k !== "bills"),
  "broadband",
  "gas",
  "water",
];
export const metals: Service[] = ["dailyGold", "dailySilver", "gold", "round"];
export const finance: Service[] = [
  "loan",
  "fund",
  "car",
  "bike",
  "postpaid",
  "stocks",
  "credit",
  "finance",
];
export const tools: Service[] = ["score", "roundTool", "spends", "pnr"];
export const more: Service[] = ["deals", "vouchers", "offers", "all"];
export type Open = (key: Service) => void;
export type Payment = {
  name: string;
  amount: number;
  detail: string;
  vpa: string;
  verified: boolean;
  locale?: string;
  match?: string;
  mismatch?: boolean;
};
export type Checkout = (payment: Payment) => void;
export type Fields = Draft["extractedFields"];
export const currency = (value: number) =>
  "₹" + value.toLocaleString("en-IN", { maximumFractionDigits: 2 });
export function amount(value: string) {
  const n = Number(value);
  return /^\d{1,7}(?:\.\d{1,2})?$/.test(value) && n > 0 && n <= 1000000 ? n : 0;
}
export function roundUp(value: number) {
  const paise = Math.round(value * 100);
  return ((1000 - (paise % 1000)) % 1000) / 100;
}
export function emi(principal: number, annual: number, months: number) {
  const r = annual / 1200;
  return r
    ? (principal * r) / (1 - Math.pow(1 + r, -months))
    : principal / months;
}
export function dateAfter(delta = 0) {
  const d = new Date();
  d.setDate(d.getDate() + delta);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
export function serviceFor(d: Draft): Service | "travel" {
  const f = d.extractedFields;
  switch (d.intent) {
    case "PAY_BILL":
      return (
        (
          {
            water: "water",
            fastag: "fastag",
            gas: "gas",
            dth: "dth",
            emi: "loanEmi",
            broadband: "broadband",
          } as Record<string, Service>
        )[f.biller?.toLowerCase() ?? ""] ?? "electric"
      );
    case "RECHARGE_MOBILE":
      return "mobile";
    case "PAY_CREDIT_CARD":
      return "card";
    case "PAY_INSURANCE":
      return "insurance";
    case "BOOK_TRAVEL":
    case "HOTELS":
      return "travel";
    case "PNR_CHECK":
      return "pnr";
    case "GOLD_SILVER":
      return f.metal === "Silver" ? "dailySilver" : "gold";
    case "TRACK_SPENDS":
      return "spends";
    case "FINANCIAL_SERVICE":
      return "finance";
    case "SET_REMINDER":
      return "reminder";
    default:
      return "pay";
  }
}
