export const FITSTREAK_STORAGE_KEY = "fitstreak-data-v1";
export const DEFAULT_WEEKLY_GOAL = 150;

export const ACTIVITY_CATEGORIES = ["Walking", "Strength", "Cycling", "Running", "Yoga", "Sports", "Other"];

// Build local calendar keys without converting through UTC, which can shift an activity by a day.
export function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function shiftDate(date, days) {
  const shifted = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  shifted.setDate(shifted.getDate() + days);
  return shifted;
}

export function getWeekRange(referenceDate = new Date()) {
  const mondayOffset = (referenceDate.getDay() + 6) % 7;
  const start = shiftDate(referenceDate, -mondayOffset);
  const end = shiftDate(start, 6);

  return {
    start,
    end,
    startDate: toDateKey(start),
    endDate: toDateKey(end),
  };
}

export function sortNewestFirst(entries) {
  return [...entries].sort((first, second) => {
    const dateOrder = second.date.localeCompare(first.date);
    return dateOrder || String(second.id).localeCompare(String(first.id));
  });
}

// Keep every dashboard total in one place so edits and deletions update all views together.
export function calculateDashboard(entries, goalMinutes = DEFAULT_WEEKLY_GOAL, referenceDate = new Date()) {
  const { start, startDate, endDate } = getWeekRange(referenceDate);
  const weekEntries = entries.filter((entry) => entry.date >= startDate && entry.date <= endDate);
  const weeklyMinutes = weekEntries.reduce((total, entry) => total + Number(entry.duration), 0);
  const activeDays = new Set(weekEntries.map((entry) => entry.date)).size;
  const dailyMinutes = Array.from({ length: 7 }, (_, index) => {
    const date = shiftDate(start, index);
    const dateKey = toDateKey(date);
    const minutes = weekEntries
      .filter((entry) => entry.date === dateKey)
      .reduce((total, entry) => total + Number(entry.duration), 0);

    return {
      date: dateKey,
      label: new Intl.DateTimeFormat("en", { weekday: "short" }).format(date),
      minutes,
    };
  });

  const categoryMinutes = weekEntries.reduce((totals, entry) => {
    totals[entry.category] = (totals[entry.category] || 0) + Number(entry.duration);
    return totals;
  }, {});

  const categories = Object.entries(categoryMinutes)
    .map(([category, minutes]) => ({ category, minutes }))
    .sort((first, second) => second.minutes - first.minutes);
  const safeGoal = Math.max(1, Number(goalMinutes) || DEFAULT_WEEKLY_GOAL);

  return {
    entries: sortNewestFirst(entries),
    weekEntries: sortNewestFirst(weekEntries),
    weekStart: startDate,
    weekEnd: endDate,
    weeklyMinutes,
    activeDays,
    goalMinutes: safeGoal,
    goalProgress: Math.min(100, Math.round((weeklyMinutes / safeGoal) * 100)),
    minutesRemaining: Math.max(0, safeGoal - weeklyMinutes),
    dailyMinutes,
    categories,
    latestEntry: sortNewestFirst(entries)[0] || null,
  };
}

// Starter records are created only when the browser has no saved FitStreak data yet.
export function createSampleActivities(today = new Date()) {
  const samples = [
    { daysAgo: 0, category: "Strength", duration: 32, energy: 4, note: "A focused full-body session" },
    { daysAgo: 1, category: "Walking", duration: 28, energy: 5, note: "Walked the long way home" },
    { daysAgo: 2, category: "Yoga", duration: 25, energy: 4, note: "Quick reset between classes" },
    { daysAgo: 4, category: "Cycling", duration: 40, energy: 5, note: "Easy ride around campus" },
    { daysAgo: 5, category: "Strength", duration: 35, energy: 4, note: "Upper-body basics" },
    { daysAgo: 8, category: "Running", duration: 31, energy: 3, note: "A steady weekend jog" },
  ];

  return samples.map((sample, index) => ({
    id: `sample-${index + 1}`,
    date: toDateKey(shiftDate(today, -sample.daysAgo)),
    category: sample.category,
    duration: sample.duration,
    energy: sample.energy,
    note: sample.note,
  }));
}