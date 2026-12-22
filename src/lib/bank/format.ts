import { CURRENCY, LOCALE } from "./config";

const money = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: CURRENCY,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const compactMoney = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: CURRENCY,
  notation: "compact",
  maximumFractionDigits: 1,
});

export const CURRENCY_SYMBOL =
  money.formatToParts(0).find((part) => part.type === "currency")?.value ?? CURRENCY;

export const formatMoney = (amount: number) => money.format(amount);
export const formatCompactMoney = (amount: number) => compactMoney.format(amount);

export const formatAccountNumber = (value: string) => value.replace(/(.{4})/g, "$1 ").trim();
export const maskAccountNumber = (value: string) => `•••• •••• ${value.slice(-4)}`;

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(LOCALE, { day: "numeric", month: "short", year: "numeric" });

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString(LOCALE, { hour: "numeric", minute: "2-digit" });

export const formatLongDate = (date: Date) =>
  date.toLocaleDateString(LOCALE, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

export const formatMonthYear = (iso: string) =>
  new Date(iso).toLocaleDateString(LOCALE, { month: "long", year: "numeric" });

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase() || "N";
}
