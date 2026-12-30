const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

function asDate(value: Date | string | number | null | undefined): Date | null {
  if (value === null || value === undefined) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function isSameDay(left: Date, right: Date) {
  return left.getFullYear() === right.getFullYear() && left.getMonth() === right.getMonth() && left.getDate() === right.getDate();
}

function clock(date: Date) {
  const hours = date.getHours().toString().padStart(2, "0");
  const minutes = date.getMinutes().toString().padStart(2, "0");
  return `${hours}:${minutes}`;
}

export function formatHeaderDate(now = new Date()) {
  return `${now.getMonth() + 1}月${now.getDate()}日 · 周${WEEKDAYS[now.getDay()]}`;
}

export function formatTaskTime(value: Date | string, now = new Date()) {
  const date = asDate(value);
  if (!date) return "刚刚";
  if (isSameDay(date, now)) return `今天 ${clock(date)}`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(date, yesterday)) return `昨天 ${clock(date)}`;
  if (date.getFullYear() === now.getFullYear()) return `${date.getMonth() + 1}月${date.getDate()}日`;
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

export function formatReminderShort(value: Date | string, now = new Date()) {
  const date = asDate(value);
  if (!date) return "提醒时间";
  if (isSameDay(date, now)) return `今天 ${clock(date)}`;
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  if (isSameDay(date, tomorrow)) return `明天 ${clock(date)}`;
  if (date.getFullYear() === now.getFullYear()) return `${date.getMonth() + 1}月${date.getDate()}日 ${clock(date)}`;
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${clock(date)}`;
}

export function formatDueDate(value: Date | string | null, now = new Date()) {
  const date = asDate(value);
  if (!date) return "无截止日期";
  if (date.getTime() < now.getTime()) return `已逾期 · ${formatReminderShort(date, now)}`;
  if (isSameDay(date, now)) return `今天截止 · ${clock(date)}`;
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  if (isSameDay(date, tomorrow)) return `明天截止 · ${clock(date)}`;
  return `${formatReminderShort(date, now)} 截止`;
}

export function isDueSoon(value: Date | string | null, now = new Date()) {
  const date = asDate(value);
  if (!date) return false;
  const delta = date.getTime() - now.getTime();
  return delta >= 0 && delta <= 24 * 60 * 60 * 1000;
}

export function formatRepeatRule(rule: string | null | undefined) {
  switch (rule) {
    case "daily": return "每天重复";
    case "weekly": return "每周重复";
    case "weekdays": return "工作日重复";
    case "custom-2": return "每 2 天重复";
    case "custom-3": return "每 3 天重复";
    default: return "不重复";
  }
}
