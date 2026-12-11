export interface ActivityRecord {
  id: string;
  date: string;
  category: string;
  duration: number;
  energy: number;
  note: string;
}

export interface DailyMinutes {
  date: string;
  label: string;
  minutes: number;
}

export const FITSTREAK_STORAGE_KEY: string;
export const DEFAULT_WEEKLY_GOAL: number;
export const MAX_WEEKLY_GOAL: number;
export const ACTIVITY_CATEGORIES: string[];

export function toDateKey(date: Date): string;
export function shiftDate(date: Date, days: number): Date;
export function validateActivity(
  draft: {
    date: string;
    duration: string | number;
    energy: number;
    category: string;
    note?: string;
  },
  today?: Date,
): Partial<Record<"date" | "duration" | "energy" | "category" | "note", string>>;
export function getWeekRange(referenceDate?: Date): {
  start: Date;
  end: Date;
  startDate: string;
  endDate: string;
};
export function calculateStreak(entries: ActivityRecord[], referenceDate?: Date): number;
export function sortNewestFirst(entries: ActivityRecord[]): ActivityRecord[];
export function calculateDashboard(
  entries: ActivityRecord[],
  goalMinutes?: number,
  referenceDate?: Date,
): {
  entries: ActivityRecord[];
  weekEntries: ActivityRecord[];
  weekStart: string;
  weekEnd: string;
  weeklyMinutes: number;
  activeDays: number;
  goalMinutes: number;
  goalProgress: number;
  minutesRemaining: number;
  dailyMinutes: DailyMinutes[];
  categories: Array<{ category: string; minutes: number }>;
  latestEntry: ActivityRecord | null;
  daysSinceLastActivity: number | null;
};
export interface AlertItem {
  id: string;
  tone: "info" | "warning" | "success";
  title: string;
  message: string;
}
export const INACTIVITY_ALERT_DAYS: number;
export function daysBetween(dateKey: string, referenceDate?: Date): number;
export function buildAlerts(stats: ReturnType<typeof calculateDashboard>): AlertItem[];
export function sanitizeActivities(list: unknown, today?: Date): ActivityRecord[];
export function createSampleActivities(today?: Date): ActivityRecord[];
