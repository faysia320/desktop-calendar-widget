import { toDayKey } from "./events";

export function pickerDay(date: Date): string {
  return `${String(date.getFullYear()).padStart(4, "0")}${toDayKey(date).slice(String(date.getFullYear()).length)}`;
}

export function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(0, 0, 0, 0);
  return year >= 1 && date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function validTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function monthDays(month: string): string[] {
  const [year, number] = month.split("-").map(Number);
  const first = new Date(0);
  first.setFullYear(year, number - 1, 1);
  first.setHours(12, 0, 0, 0);
  const offset = first.getDay();
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(first);
    date.setDate(1 - offset + index);
    return pickerDay(date);
  });
}

export function pickerPosition(anchor: { left: number; top: number; bottom: number }, width: number, height: number,
  viewportWidth: number, viewportHeight: number): { left: number; top: number } {
  const gap = 6, margin = 8;
  const below = anchor.bottom + gap;
  return {
    left: Math.max(margin, Math.min(anchor.left, viewportWidth - width - margin)),
    top: Math.max(margin, Math.min(below + height <= viewportHeight - margin ? below : anchor.top - height - gap,
      viewportHeight - height - margin)),
  };
}
