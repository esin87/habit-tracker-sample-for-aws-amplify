export type HabitRow = {
  id: string;
  name: string;
  emoji: string;
  /** Completed days in the current week, as YYYY-MM-DD keys. */
  completions: string[];
  /** Streak length ending the day before this week's Monday (from the database). */
  prior: number;
  streak: number;
};

export type WeekDay = {
  key: string;
  label: string;
  date: number;
  isToday: boolean;
  isFuture: boolean;
};
