export const FITSTREAK_STORAGE_KEY = "fitstreak-data-v1";
export const DEFAULT_WEEKLY_GOAL = 150;
export const MAX_WEEKLY_GOAL = 3000;

export const ACTIVITY_CATEGORIES = [
  "Walking",
  "Strength",
  "Cycling",
  "Running",
  "Yoga",
  "Sports",
  "Other",
];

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
  const end = shiftDate(referenceDate, 0);
  const start = shiftDate(end, -6);

  return {
    start,
    end,
    startDate: toDateKey(start),
    endDate: toDateKey(end),
  };
}

// Consecutive active calendar days ending today. If today is still empty,
// count from yesterday so the current streak is not reset before midnight.
export function calculateStreak(entries, referenceDate = new Date()) {
  const activeDates = new Set(entries.map((entry) => entry.date));
  const todayKey = toDateKey(referenceDate);
  const startOffset = activeDates.has(todayKey) ? 0 : 1;
  let streak = 0;

  for (let offset = startOffset; ; offset += 1) {
    const dateKey = toDateKey(shiftDate(referenceDate, -offset));
    if (!activeDates.has(dateKey)) break;
    streak += 1;
  }

  return streak;
}

export function validateActivity(draft, today = new Date()) {
  const errors = {};
  const date = draft.date;
  const duration = Number(draft.duration);
  const energy = Number(draft.energy);
  const note = String(draft.note ?? "").trim();
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(date)
    ? new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)))
    : null;

  if (!parsedDate || toDateKey(parsedDate) !== date) errors.date = "Enter a valid date.";
  else if (date > toDateKey(today)) errors.date = "Date cannot be in the future.";
  if (!Number.isInteger(duration) || duration < 1 || duration > 600)
    errors.duration = "Enter a whole number from 1 to 600 minutes.";
  if (!Number.isInteger(energy) || energy < 1 || energy > 5)
    errors.energy = "Choose an energy rating from 1 to 5.";
  if (note.length > 200) errors.note = "Keep the note to 200 characters or fewer.";
  if (!ACTIVITY_CATEGORIES.includes(draft.category))
    errors.category = "Choose an activity from the list.";
  return errors;
}

export function sortNewestFirst(entries) {
  return [...entries].sort((first, second) => {
    const dateOrder = second.date.localeCompare(first.date);
    return dateOrder || String(second.id).localeCompare(String(first.id));
  });
}

// Keep every dashboard total in one place so edits and deletions update all views together.
export function calculateDashboard(
  entries,
  goalMinutes = DEFAULT_WEEKLY_GOAL,
  referenceDate = new Date(),
) {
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
  const safeGoal = Math.min(
    MAX_WEEKLY_GOAL,
    Math.max(1, Number(goalMinutes) || DEFAULT_WEEKLY_GOAL),
  );
  const latestEntry = sortNewestFirst(entries)[0] || null;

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
    latestEntry,
    daysSinceLastActivity: latestEntry ? daysBetween(latestEntry.date, referenceDate) : null,
  };
}

// Whole calendar days from a YYYY-MM-DD key to the reference date, computed from local date parts.
export function daysBetween(dateKey, referenceDate = new Date()) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const then = Date.UTC(year, month - 1, day);
  const now = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  return Math.max(0, Math.round((now - then) / 86400000));
}

export const INACTIVITY_ALERT_DAYS = 3;

// Alerts are recalculated from the saved data on every render, so they appear and disappear as it changes.
export function buildAlerts(stats) {
  if (!stats.entries.length) {
    return [
      {
        id: "welcome",
        tone: "info",
        title: "Start your log",
        message: "Add your first activity to see your weekly progress and alerts.",
      },
    ];
  }

  const alerts = [];
  const days = stats.daysSinceLastActivity ?? 0;

  if (days >= INACTIVITY_ALERT_DAYS) {
    alerts.push({
      id: "inactivity",
      tone: "warning",
      title: `No activity for ${days} days`,
      message: "Time to move! Even a short walk counts toward your week.",
    });
  }

  if (stats.weeklyMinutes >= stats.goalMinutes) {
    alerts.push({
      id: "goal-met",
      tone: "success",
      title: "Weekly goal reached",
      message: `You've logged ${stats.weeklyMinutes} of ${stats.goalMinutes} minutes in the last 7 days.`,
    });
  } else {
    alerts.push({
      id: "goal-gap",
      tone: "info",
      title: `${stats.minutesRemaining} minutes short of this week's goal`,
      message: `You've logged ${stats.weeklyMinutes} of ${stats.goalMinutes} minutes in the last 7 days.`,
    });
  }

  return alerts;
}

// Saved data can be edited or corrupted outside the app, so keep only entries that are safe to use.
export function sanitizeActivities(list, today = new Date()) {
  if (!Array.isArray(list)) return [];
  const todayKey = toDateKey(today);
  const seen = new Set();
  const clean = [];

  list.forEach((item, index) => {
    if (!item || typeof item !== "object") return;
    const date = typeof item.date === "string" ? item.date : "";
    const parsed = /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)))
      : null;
    const duration = Number(item.duration);
    const energy = Number(item.energy);
    if (!parsed || toDateKey(parsed) !== date || date > todayKey) return;
    if (!Number.isInteger(duration) || duration < 1 || duration > 600) return;
    if (!Number.isInteger(energy) || energy < 1 || energy > 5) return;

    let id = typeof item.id === "string" && item.id ? item.id : `restored-${index}`;
    while (seen.has(id)) id = `${id}-x`;
    seen.add(id);

    clean.push({
      id,
      date,
      category: ACTIVITY_CATEGORIES.includes(item.category) ? item.category : "Other",
      duration,
      energy,
      note: typeof item.note === "string" ? item.note.trim().slice(0, 200) : "",
    });
  });

  return clean;
}

// Starter records are created only when the browser has no saved FitStreak data yet.
export function createSampleActivities(today = new Date()) {
  const samples = [
    {
      daysAgo: 0,
      category: "Strength",
      duration: 32,
      energy: 4,
      note: "A focused full-body session",
    },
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
