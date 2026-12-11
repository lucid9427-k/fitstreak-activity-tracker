import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  ArrowUpRight,
  CalendarDays,
  Check,
  Clock3,
  Dumbbell,
  Footprints,
  LayoutDashboard,
  Moon,
  Palette,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Sun,
  Target,
  Trash2,
  Trophy,
  Bike,
  Zap,
  Flame,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ACTIVITY_CATEGORIES,
  buildAlerts,
  calculateStreak,
  calculateDashboard,
  createSampleActivities,
  DEFAULT_WEEKLY_GOAL,
  FITSTREAK_STORAGE_KEY,
  MAX_WEEKLY_GOAL,
  sanitizeActivities,
  toDateKey,
  validateActivity,
} from "@/lib/fitstreak-data.js";

type ThemePreference = { scheme: "green" | "amber"; mode: "light" | "dark" | "system" };
type ActivityRecord = {
  id: string;
  date: string;
  category: string;
  duration: number;
  energy: number;
  note: string;
};

const ACTIVITY_ICONS: Record<string, typeof Activity> = {
  Walking: Footprints,
  Strength: Dumbbell,
  Cycling: Bike,
  Running: Activity,
  Yoga: Sparkles,
  Sports: Trophy,
  Other: Zap,
};

const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "history", label: "Activity log", icon: CalendarDays },
  { id: "goal", label: "Weekly goal", icon: Target },
  { id: "preferences", label: "Appearance", icon: Palette },
];

type ViewId = "overview" | "history" | "goal" | "preferences";
const VIEW_TITLES: Record<ViewId, string> = {
  overview: "Your movement overview",
  history: "Activity log",
  goal: "Weekly goal",
  preferences: "Appearance and data",
};

const EMPTY_DRAFT = {
  date: "",
  category: "Walking",
  duration: "30",
  energy: 4,
  note: "",
};

function formatActivityDate(dateKey: string, options: Intl.DateTimeFormatOptions = {}) {
  const [yearText, monthText, dayText] = dateKey.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);

  if (!year || !month || !day) return dateKey;

  return new Intl.DateTimeFormat("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...options,
  }).format(new Date(year, month - 1, day));
}

function formatWeekRange(startDate: string, endDate: string) {
  const start = formatActivityDate(startDate, { weekday: "short" });
  const end = formatActivityDate(endDate, { weekday: "short" });
  return `${start} — ${end}`;
}

function getChainDays(referenceDate: Date, entries: ActivityRecord[]) {
  const minutesByDate = new Map<string, number>();
  entries.forEach((entry) => {
    minutesByDate.set(entry.date, (minutesByDate.get(entry.date) || 0) + entry.duration);
  });
  return Array.from({ length: 14 }, (_, index) => {
    const date = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate() - (13 - index),
    );
    const dateKey = toDateKey(date);
    const minutes = minutesByDate.get(dateKey) || 0;
    return {
      dateKey,
      date,
      minutes,
      active: minutes > 0,
      intensity: minutes >= 60 ? 4 : minutes >= 45 ? 3 : minutes >= 25 ? 2 : 1,
      today: index === 13,
    };
  });
}

function ThemeControls({
  theme,
  setTheme,
}: {
  theme: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
}) {
  const modes: Array<{ id: ThemePreference["mode"]; label: string; icon: typeof Sun | null }> = [
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon },
    { id: "system", label: "System", icon: null },
  ];

  return (
    <div className="theme-controls">
      <div className="theme-control-group">
        <p className="control-label">Color scheme</p>
        <div className="scheme-options" role="group" aria-label="Color scheme">
          <Button
            type="button"
            size="sm"
            variant={theme.scheme === "green" ? "secondary" : "outline"}
            aria-pressed={theme.scheme === "green"}
            onClick={() => setTheme({ ...theme, scheme: "green" })}
          >
            <span className="scheme-swatch scheme-swatch-green" aria-hidden="true" />
            Graphite + blue
          </Button>
          <Button
            type="button"
            size="sm"
            variant={theme.scheme === "amber" ? "secondary" : "outline"}
            aria-pressed={theme.scheme === "amber"}
            onClick={() => setTheme({ ...theme, scheme: "amber" })}
          >
            <span className="scheme-swatch scheme-swatch-amber" aria-hidden="true" />
            Black + amber
          </Button>
        </div>
      </div>
      <div className="theme-control-group">
        <p className="control-label">Appearance</p>
        <div className="mode-options" role="group" aria-label="Appearance mode">
          {modes.map(({ id, label, icon: Icon }) => (
            <Button
              key={id}
              type="button"
              size="sm"
              variant={theme.mode === id ? "default" : "ghost"}
              aria-pressed={theme.mode === id}
              onClick={() => setTheme({ ...theme, mode: id })}
            >
              {Icon ? <Icon aria-hidden="true" /> : null}
              {label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FitStreak — your movement habit dashboard" },
      {
        name: "description",
        content:
          "Track movement, celebrate active days, and keep your weekly activity goal in view with FitStreak.",
      },
      { property: "og:title", content: "FitStreak — your movement habit dashboard" },
      {
        property: "og:description",
        content: "A simple, private way to track activity and build a steady movement habit.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const [activities, setActivities] = useState<ActivityRecord[]>([]);
  const [goalMinutes, setGoalMinutes] = useState(DEFAULT_WEEKLY_GOAL);
  const [goalDraft, setGoalDraft] = useState(String(DEFAULT_WEEKLY_GOAL));
  const [theme, setTheme] = useState<ThemePreference>({ scheme: "green", mode: "dark" });
  const [ready, setReady] = useState(false);
  const [currentDate, setCurrentDate] = useState<Date | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [storageWarning, setStorageWarning] = useState(false);
  const [saveNotice, setSaveNotice] = useState("");
  const [activeView, setActiveView] = useState<ViewId>(() => {
    if (typeof window === "undefined") return "overview";
    const view = window.location.hash.slice(1) as ViewId;
    return ["overview", "history", "goal", "preferences"].includes(view) ? view : "overview";
  });

  useEffect(() => {
    const syncViewFromHash = () => {
      const view = window.location.hash.slice(1) as ViewId;
      if (["overview", "history", "goal", "preferences"].includes(view)) setActiveView(view);
    };
    window.addEventListener("hashchange", syncViewFromHash);
    return () => window.removeEventListener("hashchange", syncViewFromHash);
  }, []);

  function navigateTo(view: ViewId) {
    setActiveView(view);
    window.history.replaceState(null, "", `#${view}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Load saved values after hydration so server rendering never reads browser storage.
  useEffect(() => {
    const today = new Date();
    let saved: {
      activities?: ActivityRecord[];
      goalMinutes?: number;
      theme?: ThemePreference;
    } | null = null;

    try {
      saved = JSON.parse(window.localStorage.getItem(FITSTREAK_STORAGE_KEY) || "null");
    } catch {
      saved = null;
      setStorageWarning(true);
    }

    const hasSavedActivities = Array.isArray(saved?.activities);
    const initialActivities = hasSavedActivities ? sanitizeActivities(saved.activities) : [];
    const savedGoal = Number(saved?.goalMinutes);

    setActivities(initialActivities);
    const safeSavedGoal =
      Number.isInteger(savedGoal) && savedGoal >= 1
        ? Math.min(MAX_WEEKLY_GOAL, savedGoal)
        : DEFAULT_WEEKLY_GOAL;
    setGoalMinutes(safeSavedGoal);
    setGoalDraft(String(safeSavedGoal));
    setCurrentDate(today);

    if (
      (saved?.theme?.["scheme"] === "green" || saved?.theme?.["scheme"] === "amber") &&
      ["light", "dark", "system"].includes(saved?.theme?.["mode"] || "")
    ) {
      setTheme(saved.theme);
    }

    setReady(true);
  }, []);

  // Store every change as one small browser-only document; empty activity lists stay empty.
  useEffect(() => {
    if (!ready) return;

    try {
      window.localStorage.setItem(
        FITSTREAK_STORAGE_KEY,
        JSON.stringify({ activities, goalMinutes, theme }),
      );
      setStorageWarning(false);
    } catch {
      // The current session remains usable if browser storage is unavailable or full.
      setStorageWarning(true);
    }
  }, [activities, goalMinutes, ready, theme]);

  // Apply the effective light/dark palette and follow operating-system changes in System mode.
  useEffect(() => {
    const root = window.document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    const applyTheme = () => {
      const isDark = theme.mode === "dark" || (theme.mode === "system" && media.matches);
      root.dataset.scheme = theme.scheme;
      root.dataset.mode = isDark ? "dark" : "light";
      root.classList.toggle("dark", isDark);
    };

    applyTheme();
    if (theme.mode === "system") media.addEventListener("change", applyTheme);
    return () => media.removeEventListener("change", applyTheme);
  }, [theme]);

  const stats = useMemo(
    () => calculateDashboard(activities, goalMinutes, currentDate || new Date()),
    [activities, currentDate, goalMinutes],
  );

  const filteredActivities = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return stats.entries.filter((entry) => {
      const matchesSearch =
        !normalizedSearch ||
        entry.category.toLowerCase().includes(normalizedSearch) ||
        (entry.note || "").toLowerCase().includes(normalizedSearch);
      const matchesCategory = categoryFilter === "all" || entry.category === categoryFilter;
      const matchesStart = !dateFrom || entry.date >= dateFrom;
      const matchesEnd = !dateTo || entry.date <= dateTo;

      return matchesSearch && matchesCategory && matchesStart && matchesEnd;
    });
  }, [categoryFilter, dateFrom, dateTo, search, stats.entries]);

  const peakDay = Math.max(1, ...stats.dailyMinutes.map((day) => day.minutes));
  const alerts = buildAlerts(stats);
  const currentStreak = calculateStreak(activities, currentDate || new Date());
  const chainDays = getChainDays(currentDate || new Date(), activities);
  const latestMessage = stats.latestEntry
    ? `Your latest activity was ${formatActivityDate(stats.latestEntry.date)} — ${stats.latestEntry.category.toLowerCase()} for ${stats.latestEntry.duration} minutes.`
    : null;

  function loadSampleData() {
    if (activities.length && !window.confirm("Replace your current activities with sample data?"))
      return;
    setActivities(createSampleActivities(new Date()));
  }

  function clearAllActivities() {
    if (!activities.length) return;
    if (window.confirm("Delete all of your activities? This can't be undone.")) setActivities([]);
  }

  function openNewActivity() {
    setEditingId(null);
    setDraft({ ...EMPTY_DRAFT, date: toDateKey(new Date()) });
    setEditorOpen(true);
  }

  function openEditActivity(entry) {
    setEditingId(entry.id);
    setDraft({
      date: entry.date,
      category: entry.category,
      duration: String(entry.duration),
      energy: entry.energy,
      note: entry.note || "",
    });
    setEditorOpen(true);
  }

  function saveActivity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors = validateActivity(draft, currentDate || new Date());
    setFormErrors(errors);
    if (Object.keys(errors).length) return;
    const duration = Number(draft.duration);

    const updatedEntry = {
      id:
        editingId ||
        `activity-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      date: draft.date,
      category: draft.category,
      duration,
      energy: draft.energy,
      note: draft.note.trim(),
    };

    setActivities((existing) =>
      editingId
        ? existing.map((entry) => (entry.id === editingId ? updatedEntry : entry))
        : [updatedEntry, ...existing],
    );
    setEditorOpen(false);
    setEditingId(null);
    setFormErrors({});
    setSaveNotice(editingId ? "Activity updated" : "Activity saved");
    window.setTimeout(() => setSaveNotice(""), 2200);
  }

  function deleteActivity(entry) {
    const confirmed = window.confirm(
      `Delete your ${entry.category.toLowerCase()} activity from ${formatActivityDate(entry.date)}?`,
    );
    if (confirmed) setActivities((existing) => existing.filter((item) => item.id !== entry.id));
  }

  function saveGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextGoal = Number(goalDraft);
    if (!Number.isInteger(nextGoal) || nextGoal < 1 || nextGoal > MAX_WEEKLY_GOAL) return;
    setGoalMinutes(nextGoal);
  }

  if (!ready) {
    return (
      <div className="fitstreak-loading" aria-label="Loading FitStreak">
        <Activity aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="fitstreak-layout">
      <aside className="fitstreak-sidebar">
        <a className="brand-lockup" href="#overview" aria-label="FitStreak overview">
          <span className="brand-mark">
            <Activity aria-hidden="true" />
          </span>
          <span>FitStreak</span>
        </a>

        <p className="sidebar-kicker">YOUR SPACE</p>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`sidebar-link${activeView === id ? " is-current" : ""}`}
              onClick={() => navigateTo(id)}
              aria-current={activeView === id ? "page" : undefined}
            >
              <Icon aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-week-note">
          <span className="sidebar-note-icon">
            <Zap aria-hidden="true" />
          </span>
          <p className="sidebar-note-label">This week</p>
          <p className="sidebar-note-value">
            {stats.weeklyMinutes}
            <span> min</span>
          </p>
          <p className="sidebar-note-caption">
            {stats.activeDays} active {stats.activeDays === 1 ? "day" : "days"}
          </p>
        </div>

        <div className="sidebar-footer">
          <span className="privacy-dot" aria-hidden="true" />
          <span>Your activity stays on this device</span>
        </div>
      </aside>

      <main className="fitstreak-main">
        {storageWarning ? (
          <div className="storage-warning" role="status">
            Browser storage is unavailable or full. FitStreak still works in this session, but your
            changes may not be saved after closing the page.
          </div>
        ) : null}
        {saveNotice ? (
          <div className="save-notice" role="status">
            {saveNotice}
          </div>
        ) : null}
        <header className="page-topline">
          <div className="topline-title">{VIEW_TITLES[activeView]}</div>
          <div className="local-badge">
            <span className="privacy-dot" aria-hidden="true" /> Private on this device
          </div>
        </header>

        <section
          id="overview"
          className={`overview-section page-view${activeView !== "overview" ? " page-view-hidden" : ""}`}
        >
          <div className="overview-heading">
            <div>
              <p className="eyebrow">YOUR MOVEMENT, YOUR RHYTHM</p>
              <h1>Keep the chain moving.</h1>
              <p className="intro-copy">Small sessions add up. Here’s where you’re at this week.</p>
              <div className="week-range">
                <CalendarDays aria-hidden="true" />
                {formatWeekRange(stats.weekStart, stats.weekEnd)}
              </div>
            </div>
            <Button type="button" size="lg" onClick={openNewActivity}>
              <Plus aria-hidden="true" /> Add activity
            </Button>
          </div>

          <section className="streak-hero" aria-labelledby="streak-title">
            <div className="streak-chain-copy">
              <div className="streak-chain-heading">
                <span className="streak-kicker">
                  <Flame aria-hidden="true" /> Recent rhythm
                </span>
                <span className="streak-range">Last 14 days</span>
              </div>
              <div
                className="streak-chain"
                role="list"
                aria-label="Activity streak for the last 14 days"
              >
                {chainDays.map((day) => (
                  <span
                    className={`chain-day${day.active ? " is-active" : ""}${day.today ? " is-today" : ""}`}
                    style={{ "--chain-intensity": day.active ? day.intensity : 0 } as CSSProperties}
                    key={day.dateKey}
                    role="listitem"
                    title={`${formatActivityDate(day.dateKey)}${day.active ? ": active" : ": no activity"}`}
                  >
                    <span className="chain-day-label">
                      {new Intl.DateTimeFormat("en", { weekday: "short" })
                        .format(day.date)
                        .slice(0, 2)}
                    </span>
                    <span className="chain-day-core" />
                  </span>
                ))}
              </div>
              <p className="streak-chain-note">
                Filled capsules mark days you moved. Today is outlined.
              </p>
            </div>
            <div className="streak-number-block">
              <span className="streak-number" id="streak-title">
                {currentStreak}
              </span>
              <span className="streak-label">day streak</span>
            </div>
            <div className="streak-goal-block">
              <div className="streak-goal-topline">
                <span>Weekly goal</span>
                <strong>{stats.goalProgress}%</strong>
              </div>
              <div
                className="streak-goal-track"
                role="progressbar"
                aria-label="Weekly goal progress"
                aria-valuenow={stats.goalProgress}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <span style={{ width: `${stats.goalProgress}%` }} />
              </div>
              <span className="streak-goal-caption">
                {stats.weeklyMinutes} of {goalMinutes} minutes
              </span>
            </div>
          </section>

          <section className="theme-toolbar" aria-label="Color and appearance settings">
            <ThemeControls theme={theme} setTheme={setTheme} />
          </section>

          <div className="stats-grid" aria-label="This week at a glance">
            <article className="stat-card stat-card-primary">
              <div className="stat-card-top">
                <span>Active minutes</span>
                <span className="stat-icon">
                  <Clock3 aria-hidden="true" />
                </span>
              </div>
              <p className="stat-value">
                {stats.weeklyMinutes}
                <span> min</span>
              </p>
              <p className="stat-caption">of {goalMinutes} min weekly goal</p>
              <div
                className="stat-mini-progress"
                role="progressbar"
                aria-label="Weekly goal progress"
                aria-valuenow={stats.goalProgress}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <span style={{ width: `${stats.goalProgress}%` }} />
              </div>
            </article>
            <article className="stat-card">
              <div className="stat-card-top">
                <span>Active days</span>
                <span className="stat-icon stat-icon-violet">
                  <CalendarDays aria-hidden="true" />
                </span>
              </div>
              <p className="stat-value">
                {stats.activeDays}
                <span> / 7</span>
              </p>
              <p className="stat-caption">days with recorded movement</p>
              <div className="day-dots" aria-hidden="true">
                {stats.dailyMinutes.map((day) => (
                  <span
                    key={day.date}
                    className={day.minutes > 0 ? "day-dot day-dot-active" : "day-dot"}
                  />
                ))}
              </div>
            </article>
            <article className="stat-card">
              <div className="stat-card-top">
                <span>Goal progress</span>
                <span className="stat-icon stat-icon-amber">
                  <Target aria-hidden="true" />
                </span>
              </div>
              <p className="stat-value">
                {stats.goalProgress}
                <span>%</span>
              </p>
              <p className="stat-caption">{stats.minutesRemaining} min left to your goal</p>
              <p className="stat-footnote">
                {stats.goalProgress >= 100 ? "Goal reached" : "You’ve got this"}
                <ArrowUpRight aria-hidden="true" />
              </p>
            </article>
          </div>
        </section>

        <section
          className={`dashboard-grid page-view${activeView !== "overview" ? " page-view-hidden" : ""}`}
          aria-label="Weekly activity charts"
        >
          <article className="panel weekly-chart-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">WEEKLY RHYTHM</p>
                <h2>Minutes by day</h2>
              </div>
              <span className="chart-total">
                <strong>{stats.weeklyMinutes}</strong> min total
              </span>
            </div>
            <div
              className="weekly-bars"
              role="img"
              aria-label={`Daily activity minutes this week: ${stats.dailyMinutes.map((day) => `${day.label} ${day.minutes}`).join(", ")}`}
            >
              {stats.dailyMinutes.map((day) => {
                const height = day.minutes ? Math.max(9, (day.minutes / peakDay) * 100) : 0;
                return (
                  <div className="weekly-bar-column" key={day.date}>
                    <span className="bar-value">{day.minutes || ""}</span>
                    <div className="bar-track">
                      <span className="bar-fill" style={{ height: `${height}%` }} />
                    </div>
                    <span className="bar-day">{day.label}</span>
                  </div>
                );
              })}
            </div>
            <div className="chart-legend">
              <span className="legend-dot" /> Active minutes
            </div>
          </article>

          <article className="panel category-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">YOUR MIX</p>
                <h2>Activity types</h2>
              </div>
              <span className="category-total">{stats.weekEntries.length} sessions</span>
            </div>
            {stats.categories.length ? (
              <div className="category-list">
                {stats.categories.slice(0, 4).map((item, index) => {
                  const percentage = stats.weeklyMinutes
                    ? Math.round((item.minutes / stats.weeklyMinutes) * 100)
                    : 0;
                  return (
                    <div className="category-row" key={item.category}>
                      <div className="category-row-copy">
                        <span className={`category-dot category-dot-${index + 1}`} />
                        <span>{item.category}</span>
                        <strong>{item.minutes} min</strong>
                      </div>
                      <div
                        className="category-track"
                        role="progressbar"
                        aria-label={`${item.category} share of this week's minutes`}
                        aria-valuenow={percentage}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <span
                          className={`category-fill category-fill-${index + 1}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="chart-empty">
                <Activity aria-hidden="true" />
                <span>Your weekly mix will show here.</span>
              </div>
            )}
            <p className="category-footnote">Based on activities logged this week</p>
          </article>
        </section>

        <section
          className={`insights-section page-view${activeView !== "overview" ? " page-view-hidden" : ""}`}
          aria-labelledby="insights-title"
        >
          <div className="section-heading-inline">
            <div>
              <p className="eyebrow">SMART ALERTS</p>
              <h2 id="insights-title">Your momentum</h2>
            </div>
            <span className="insights-mark">
              <Sparkles aria-hidden="true" />
            </span>
          </div>
          <div className="insights-grid">
            {alerts.map((alert) => (
              <article key={alert.id} className="insight-item" data-tone={alert.tone} role="status">
                <span
                  className={
                    alert.id.startsWith("goal") ? "insight-icon insight-icon-goal" : "insight-icon"
                  }
                >
                  {alert.id.startsWith("goal") ? (
                    <Target aria-hidden="true" />
                  ) : (
                    <CalendarDays aria-hidden="true" />
                  )}
                </span>
                <div>
                  <p className="insight-label">{alert.title}</p>
                  <p className="insight-message">{alert.message}</p>
                </div>
              </article>
            ))}
            {latestMessage ? (
              <article className="insight-item">
                <span className="insight-icon">
                  <CalendarDays aria-hidden="true" />
                </span>
                <div>
                  <p className="insight-label">Most recent</p>
                  <p className="insight-message">{latestMessage}</p>
                </div>
              </article>
            ) : null}
          </div>
        </section>

        <section
          id="goal"
          className={`goal-section page-view${activeView !== "goal" ? " page-view-hidden" : ""}`}
        >
          <div className="goal-copy">
            <p className="eyebrow">MAKE IT YOURS</p>
            <h2>Set a weekly goal</h2>
            <p>Pick a number that fits your week. You can change it anytime.</p>
          </div>
          <form className="goal-form" onSubmit={saveGoal}>
            <label htmlFor="weekly-goal">Active minutes each week</label>
            <div className="goal-input-row">
              <Input
                id="weekly-goal"
                type="number"
                min="1"
                max={MAX_WEEKLY_GOAL}
                step="1"
                required
                value={goalDraft}
                onChange={(event) => setGoalDraft(event.target.value)}
              />
              <span>minutes</span>
              <Button type="submit" variant="secondary">
                Save goal
              </Button>
            </div>
            <p className="goal-progress-line">
              <span>
                {stats.weeklyMinutes} of {goalMinutes} min
              </span>
              <span>{stats.goalProgress}%</span>
            </p>
            <div
              className="goal-progress-track"
              role="progressbar"
              aria-label="Weekly goal progress"
              aria-valuenow={stats.goalProgress}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <span style={{ width: `${stats.goalProgress}%` }} />
            </div>
          </form>
        </section>

        <section
          id="history"
          className={`history-section page-view${activeView !== "history" ? " page-view-hidden" : ""}`}
        >
          <div className="section-heading-inline history-heading">
            <div>
              <p className="eyebrow">ONE SESSION AT A TIME</p>
              <h2>Activity log</h2>
              <p className="section-subtitle">
                {stats.entries.length} {stats.entries.length === 1 ? "activity" : "activities"}{" "}
                saved on this device
              </p>
            </div>
            <Button type="button" variant="outline" onClick={openNewActivity}>
              <Plus aria-hidden="true" /> Add activity
            </Button>
          </div>

          <div className="activity-filters">
            <label className="search-control" htmlFor="activity-search">
              <Search aria-hidden="true" />
              <Input
                id="activity-search"
                type="search"
                placeholder="Search activity or note"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger aria-label="Filter by activity type">
                <SelectValue placeholder="All activities" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All activities</SelectItem>
                {ACTIVITY_CATEGORIES.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <label className="date-filter" htmlFor="date-from">
              <span>From</span>
              <Input
                id="date-from"
                type="date"
                value={dateFrom}
                onChange={(event) => setDateFrom(event.target.value)}
              />
            </label>
            <label className="date-filter" htmlFor="date-to">
              <span>To</span>
              <Input
                id="date-to"
                type="date"
                value={dateTo}
                onChange={(event) => setDateTo(event.target.value)}
              />
            </label>
            {search || categoryFilter !== "all" || dateFrom || dateTo ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setCategoryFilter("all");
                  setDateFrom("");
                  setDateTo("");
                }}
              >
                Clear
              </Button>
            ) : null}
          </div>

          <div className="activity-list" aria-live="polite">
            {filteredActivities.length ? (
              filteredActivities.map((entry) => {
                const Icon = ACTIVITY_ICONS[entry.category] || Activity;
                return (
                  <article className="activity-row" key={entry.id}>
                    <div className="activity-date">
                      <span>{formatActivityDate(entry.date)}</span>
                    </div>
                    <span className="activity-kind-icon">
                      <Icon aria-hidden="true" />
                    </span>
                    <div className="activity-details">
                      <h3>{entry.category}</h3>
                      <p>{entry.note || "No note added"}</p>
                    </div>
                    <div
                      className="activity-energy"
                      aria-label={`Energy after activity: ${entry.energy} out of 5`}
                    >
                      <Zap aria-hidden="true" />
                      <span>{entry.energy}/5</span>
                    </div>
                    <div className="activity-duration">
                      <strong>{entry.duration}</strong>
                      <span>min</span>
                    </div>
                    <div className="activity-actions">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${entry.category} activity`}
                        onClick={() => openEditActivity(entry)}
                      >
                        <Pencil aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${entry.category} activity`}
                        onClick={() => deleteActivity(entry)}
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                  </article>
                );
              })
            ) : (
              <div className="empty-history">
                <span className="empty-icon">
                  <Activity aria-hidden="true" />
                </span>
                <h3>
                  {stats.entries.length
                    ? "No activities match those filters"
                    : "Your next activity starts here"}
                </h3>
                <p>
                  {stats.entries.length
                    ? "Try a different search or date range."
                    : "Log a walk, workout, stretch, or any movement you want to remember."}
                </p>
                {!stats.entries.length ? (
                  <div className="empty-actions">
                    <Button type="button" onClick={openNewActivity}>
                      <Plus aria-hidden="true" /> Add activity
                    </Button>
                    <Button type="button" variant="outline" onClick={loadSampleData}>
                      Load sample data
                    </Button>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </section>

        <section
          id="preferences"
          className={`preferences-section page-view${activeView !== "preferences" ? " page-view-hidden" : ""}`}
        >
          <div>
            <p className="eyebrow">MAKE IT FEEL LIKE YOURS</p>
            <h2>Appearance</h2>
            <p>Choose a color scheme and how it follows your device.</p>
          </div>
          <ThemeControls theme={theme} setTheme={setTheme} />
        </section>

        <section
          id="data"
          className={`preferences-section page-view${activeView !== "preferences" ? " page-view-hidden" : ""}`}
        >
          <div>
            <p className="eyebrow">YOUR DATA</p>
            <h2>Sample data and reset</h2>
            <p>Try the app with made-up activities, or clear everything saved in this browser.</p>
          </div>
          <div className="empty-actions">
            <Button type="button" variant="outline" onClick={loadSampleData}>
              Load sample data
            </Button>
            <Button type="button" variant="outline" onClick={clearAllActivities}>
              Clear all activities
            </Button>
          </div>
        </section>

        <footer className="page-footer">
          <span>FitStreak</span>
          <span>
            Private by design. Saved in this browser. General activity tracking, not medical advice.
          </span>
        </footer>
      </main>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className={`mobile-nav-link${activeView === id ? " is-current" : ""}`}
            onClick={() => navigateTo(id)}
            aria-current={activeView === id ? "page" : undefined}
          >
            <Icon aria-hidden="true" />
            <span>
              {label === "Activity log"
                ? "Log"
                : label === "Weekly goal"
                  ? "Goal"
                  : label === "Appearance"
                    ? "Theme"
                    : "Home"}
            </span>
          </button>
        ))}
      </nav>

      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="activity-dialog">
          <DialogHeader>
            <p className="eyebrow">A MOMENT FOR YOU</p>
            <DialogTitle>{editingId ? "Edit activity" : "Add an activity"}</DialogTitle>
            <DialogDescription>Capture the movement you want to remember.</DialogDescription>
          </DialogHeader>
          <form className="activity-form" onSubmit={saveActivity}>
            <div className="form-two-columns">
              <label className="form-field" htmlFor="activity-date">
                <span>Date</span>
                <Input
                  id="activity-date"
                  type="date"
                  required
                  value={draft.date}
                  onChange={(event) => {
                    setDraft({ ...draft, date: event.target.value });
                    setFormErrors({ ...formErrors, date: "" });
                  }}
                />
                {formErrors.date ? (
                  <span className="field-error" role="alert">
                    {formErrors.date}
                  </span>
                ) : null}
              </label>
              <div className="form-field">
                <span>Activity</span>
                <Select
                  value={draft.category}
                  onValueChange={(category) => setDraft({ ...draft, category })}
                >
                  <SelectTrigger aria-label="Activity category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ACTIVITY_CATEGORIES.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="form-two-columns">
              <label className="form-field" htmlFor="activity-duration">
                <span>Duration in whole minutes</span>
                <Input
                  id="activity-duration"
                  type="number"
                  min="1"
                  max="600"
                  step="1"
                  required
                  value={draft.duration}
                  onChange={(event) => {
                    setDraft({ ...draft, duration: event.target.value });
                    setFormErrors({ ...formErrors, duration: "" });
                  }}
                />
                <div className="duration-chips" aria-label="Common durations">
                  {[15, 30, 45, 60].map((minutes) => (
                    <button
                      className={
                        Number(draft.duration) === minutes
                          ? "duration-chip is-selected"
                          : "duration-chip"
                      }
                      key={minutes}
                      type="button"
                      onClick={() => setDraft({ ...draft, duration: String(minutes) })}
                    >
                      {minutes} min
                    </button>
                  ))}
                </div>
                {formErrors.duration ? (
                  <span className="field-error" role="alert">
                    {formErrors.duration}
                  </span>
                ) : null}
              </label>
              <div className="form-field">
                <span>Energy after activity</span>
                <div
                  className="energy-picker"
                  role="group"
                  aria-label="Energy after activity from 1 to 5"
                >
                  {[1, 2, 3, 4, 5].map((score) => (
                    <Button
                      key={score}
                      type="button"
                      size="icon"
                      variant={draft.energy === score ? "default" : "outline"}
                      aria-label={`Energy ${score} of 5`}
                      aria-pressed={draft.energy === score}
                      onClick={() => setDraft({ ...draft, energy: score })}
                    >
                      {score}
                    </Button>
                  ))}
                </div>
                <span className="field-hint">1 = low, 5 = energized</span>
                {formErrors.energy ? (
                  <span className="field-error" role="alert">
                    {formErrors.energy}
                  </span>
                ) : null}
              </div>
            </div>
            <label className="form-field" htmlFor="activity-note">
              <span>
                Note <em>optional</em>
              </span>
              <Input
                id="activity-note"
                type="text"
                maxLength={200}
                placeholder="A detail you’d like to remember"
                value={draft.note}
                onChange={(event) => {
                  setDraft({ ...draft, note: event.target.value });
                  setFormErrors({ ...formErrors, note: "" });
                }}
              />
              {formErrors.note ? (
                <span className="field-error" role="alert">
                  {formErrors.note}
                </span>
              ) : null}
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditorOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                <Check aria-hidden="true" /> {editingId ? "Save changes" : "Save activity"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
