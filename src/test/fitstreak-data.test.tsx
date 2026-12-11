import { describe, expect, it } from "vitest";

import {
  buildAlerts,
  calculateStreak,
  calculateDashboard,
  getWeekRange,
  MAX_WEEKLY_GOAL,
  sanitizeActivities,
  validateActivity,
} from "@/lib/fitstreak-data.js";

describe("FitStreak dashboard calculations", () => {
  const referenceDate = new Date(2026, 2, 18);

  const activity = (id: string, date: string) => ({
    id,
    date,
    category: "Walking",
    duration: 20,
    energy: 4,
    note: "",
  });

  it("calculates streaks from active local calendar dates", () => {
    expect(calculateStreak([], referenceDate)).toBe(0);
    expect(calculateStreak([activity("today", "2026-03-18")], referenceDate)).toBe(1);
    expect(
      calculateStreak(
        [activity("today", "2026-03-18"), activity("yesterday", "2026-03-17")],
        referenceDate,
      ),
    ).toBe(2);
    expect(
      calculateStreak(
        [activity("today", "2026-03-18"), activity("two-days-ago", "2026-03-16")],
        referenceDate,
      ),
    ).toBe(1);
    expect(calculateStreak([activity("yesterday", "2026-03-17")], referenceDate)).toBe(1);
    expect(
      calculateStreak(
        [activity("today-a", "2026-03-18"), activity("today-b", "2026-03-18")],
        referenceDate,
      ),
    ).toBe(1);
  });

  it("calculates a rolling 7-day window and weekly activity totals", () => {
    const range = getWeekRange(referenceDate);
    const stats = calculateDashboard(
      [
        { id: "a", date: "2026-03-16", category: "Walking", duration: 45, energy: 4, note: "" },
        { id: "b", date: "2026-03-18", category: "Yoga", duration: 30, energy: 5, note: "" },
        { id: "c", date: "2026-03-18", category: "Yoga", duration: 12, energy: 4, note: "" },
        { id: "d", date: "2026-03-15", category: "Running", duration: 60, energy: 3, note: "" },
      ],
      120,
      referenceDate,
    );

    expect(range.startDate).toBe("2026-03-12");
    expect(range.endDate).toBe("2026-03-18");
    expect(stats.weeklyMinutes).toBe(147);
    expect(stats.activeDays).toBe(3);
    expect(stats.goalProgress).toBe(100);
    expect(stats.minutesRemaining).toBe(0);
  });

  it("caps weekly goals at the documented maximum", () => {
    const stats = calculateDashboard([], MAX_WEEKLY_GOAL + 1, referenceDate);
    expect(stats.goalMinutes).toBe(MAX_WEEKLY_GOAL);
  });

  it("includes activity six days ago and excludes activity seven days ago", () => {
    const stats = calculateDashboard(
      [
        { id: "inside", date: "2026-03-12", category: "Walking", duration: 20 },
        { id: "outside", date: "2026-03-11", category: "Running", duration: 60 },
      ],
      100,
      referenceDate,
    );
    expect(stats.weeklyMinutes).toBe(20);
    expect(stats.weekEntries.map((entry) => entry.id)).toEqual(["inside"]);
  });

  it("validates dates, duration, energy, category, and note length", () => {
    const today = new Date(2026, 2, 18);
    const valid = {
      date: "2026-03-18",
      duration: "30",
      energy: 4,
      category: "Walking",
      note: " okay ",
    };
    expect(validateActivity(valid, today)).toEqual({});
    expect(validateActivity({ ...valid, date: "2026-03-19" }, today).date).toMatch(/future/);
    expect(validateActivity({ ...valid, date: "2026-02-30" }, today).date).toBeTruthy();
    expect(validateActivity({ ...valid, duration: "601" }, today).duration).toBeTruthy();
    expect(validateActivity({ ...valid, energy: 6 }, today).energy).toBeTruthy();
    expect(validateActivity({ ...valid, category: "Flying" }, today).category).toBeTruthy();
    expect(validateActivity({ ...valid, note: "x".repeat(201) }, today).note).toBeTruthy();
  });

  it("recalculates every total after an activity is edited or deleted", () => {
    const original = [
      { id: "a", date: "2026-03-16", category: "Walking", duration: 40, energy: 3, note: "" },
      { id: "b", date: "2026-03-18", category: "Cycling", duration: 20, energy: 4, note: "" },
    ];
    const edited = original.map((entry) =>
      entry.id === "a" ? { ...entry, duration: 50, category: "Running" } : entry,
    );
    const afterEdit = calculateDashboard(edited, 100, referenceDate);
    const afterDelete = calculateDashboard(
      edited.filter((entry) => entry.id !== "b"),
      100,
      referenceDate,
    );

    expect(afterEdit.weeklyMinutes).toBe(70);
    expect(afterEdit.activeDays).toBe(2);
    expect(afterEdit.categories[0]?.category).toBe("Running");
    expect(afterDelete.weeklyMinutes).toBe(50);
    expect(afterDelete.activeDays).toBe(1);
  });

  it("shows history in newest-first order", () => {
    const stats = calculateDashboard(
      [
        { id: "a", date: "2026-03-16", category: "Walking", duration: 20, energy: 3, note: "" },
        { id: "b", date: "2026-03-18", category: "Yoga", duration: 25, energy: 4, note: "" },
      ],
      150,
      referenceDate,
    );

    expect(stats.entries.map((entry) => entry.id)).toEqual(["b", "a"]);
  });

  it("shows an inactivity alert after 3 quiet days and removes it once an activity is logged", () => {
    const quiet = [
      { id: "a", date: "2026-03-15", category: "Walking", duration: 20, energy: 3, note: "" },
    ];
    const before = buildAlerts(calculateDashboard(quiet, 100, referenceDate));
    expect(before.find((alert) => alert.id === "inactivity")?.title).toBe("No activity for 3 days");

    const logged = [
      ...quiet,
      { id: "b", date: "2026-03-18", category: "Yoga", duration: 25, energy: 4, note: "" },
    ];
    const after = buildAlerts(calculateDashboard(logged, 100, referenceDate));
    expect(after.some((alert) => alert.id === "inactivity")).toBe(false);
  });

  it("reports minutes short of the goal, then a reached-goal alert", () => {
    const entries = [
      { id: "a", date: "2026-03-18", category: "Walking", duration: 30, energy: 3, note: "" },
    ];
    const short = buildAlerts(calculateDashboard(entries, 150, referenceDate));
    expect(short.find((alert) => alert.id === "goal-gap")?.title).toMatch(/^120 minutes short/);

    const met = buildAlerts(calculateDashboard(entries, 30, referenceDate));
    expect(met.some((alert) => alert.id === "goal-met")).toBe(true);
  });

  it("shows a welcome alert when there are no activities", () => {
    const alerts = buildAlerts(calculateDashboard([], 150, referenceDate));
    expect(alerts.map((alert) => alert.id)).toEqual(["welcome"]);
  });

  it("drops corrupt saved entries instead of crashing", () => {
    const cleaned = sanitizeActivities(
      [
        { id: "ok", date: "2026-03-18", category: "Walking", duration: 30, energy: 4, note: "hi" },
        { id: "no-date", category: "Walking", duration: 30, energy: 4 },
        { id: "bad-minutes", date: "2026-03-18", category: "Yoga", duration: -5, energy: 4 },
        { id: "bad-energy", date: "2026-03-18", category: "Yoga", duration: 20, energy: 9 },
        null,
        "text",
        { id: "odd-category", date: "2026-03-17", category: "Flying", duration: 10, energy: 3 },
        { id: "future", date: "2026-03-19", category: "Walking", duration: 10, energy: 3 },
      ],
      referenceDate,
    );
    expect(cleaned.map((entry) => entry.id)).toEqual(["ok", "odd-category"]);
    expect(cleaned[1].category).toBe("Other");
    expect(sanitizeActivities("not an array")).toEqual([]);
  });
});
