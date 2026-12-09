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
export const ACTIVITY_CATEGORIES: string[];

export function toDateKey(date: Date): string;
export function shiftDate(date: Date, days: number): Date;
export function getWeekRange(referenceDate?: Date): {
  start: Date;
  end: Date;
  startDate: string;
  endDate: string;
};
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
};
export function createSampleActivities(today?: Date): ActivityRecord[];