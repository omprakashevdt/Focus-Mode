import { Task, PomodoroSession, FocusSession } from "@/src/store/AppContext";

export const pad = (n: number) => String(n).padStart(2, "0");

export function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${pad(h)}:${pad(m)}:${pad(s)}`;
  return `${pad(m)}:${pad(s)}`;
}

export function formatStopwatch(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 100);
  return `${pad(m)}:${pad(s)}.${pad(ms)}`;
}

export function formatHuman(seconds: number): string {
  if (seconds < 60) return `${Math.floor(seconds)}s`;
  const m = Math.floor(seconds / 60);
  const h = Math.floor(m / 60);
  if (h > 0) return `${h}h ${m % 60}m`;
  return `${m}m`;
}

export function dateKey(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayKey(): string {
  return dateKey(new Date());
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function isSameDay(a: Date, b: Date): boolean {
  return dateKey(a) === dateKey(b);
}

export function formatDateLong(date: Date = new Date()): string {
  return date.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
}

export function formatClock(hour: number, minute: number): string {
  const h12 = ((hour + 11) % 12) + 1;
  const ampm = hour >= 12 ? "PM" : "AM";
  return `${h12}:${pad(minute)} ${ampm}`;
}

export interface DailyAnalytics {
  date: string;
  completedTasks: number;
  pomodoroCount: number;
  focusSeconds: number;
}

export function getDailyAnalytics(
  tasks: Task[],
  pomodoros: PomodoroSession[],
  focus: FocusSession[],
  daysBack: number = 7
): DailyAnalytics[] {
  const result: DailyAnalytics[] = [];
  const today = startOfDay(new Date());
  for (let i = daysBack - 1; i >= 0; i--) {
    const d = addDays(today, -i);
    const key = dateKey(d);
    const completedTasks = tasks.filter((t) => t.completedAt && dateKey(t.completedAt) === key).length;
    const dayPomos = pomodoros.filter((p) => p.date === key && p.completed);
    const dayFocus = focus.filter((f) => dateKey(f.createdAt) === key && f.completed);
    const focusSeconds = dayPomos.reduce((s, p) => s + p.focusSeconds, 0) + dayFocus.reduce((s, f) => s + f.durationSeconds, 0);
    result.push({
      date: key,
      completedTasks,
      pomodoroCount: dayPomos.length,
      focusSeconds,
    });
  }
  return result;
}

export function calculateStreak(daily: DailyAnalytics[]): { current: number; longest: number; missedDays: number } {
  // daily is in chronological order (oldest first)
  let current = 0;
  let longest = 0;
  let run = 0;
  let missed = 0;

  for (const d of daily) {
    const active = d.completedTasks > 0 || d.pomodoroCount > 0;
    if (active) {
      run += 1;
      longest = Math.max(longest, run);
    } else {
      missed += 1;
      run = 0;
    }
  }
  // Current streak: count from the end backwards
  for (let i = daily.length - 1; i >= 0; i--) {
    const d = daily[i];
    const active = d.completedTasks > 0 || d.pomodoroCount > 0;
    if (active) current += 1;
    else break;
  }
  return { current, longest, missedDays: missed };
}

export function dayLabel(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString(undefined, { weekday: "short" });
}

export function shortMonth(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
