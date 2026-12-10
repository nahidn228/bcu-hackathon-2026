const UK_TIMEZONE = "Europe/London";

export interface UkDateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  ukDateString: string;
  ukTimeString: string;
}

const ukFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: UK_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

export function getUkDateParts(input: Date | string = new Date()): UkDateParts {
  const date = typeof input === "string" ? new Date(input) : input;
  const parts = ukFormatter.formatToParts(date);

  const getNum = (type: Intl.DateTimeFormatPartTypes): number => {
    const val = parts.find((p) => p.type === type)?.value ?? "0";
    return Number.parseInt(val, 10);
  };

  const year = getNum("year");
  const month = getNum("month");
  const day = getNum("day");
  // Intl hour12:false can return 24 for midnight in some locales; normalize to 0
  const rawHour = getNum("hour");
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = getNum("minute");
  const second = getNum("second");

  const pad = (n: number) => String(n).padStart(2, "0");

  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    ukDateString: `${year}-${pad(month)}-${pad(day)}`,
    ukTimeString: `${pad(hour)}:${pad(minute)}:${pad(second)}`,
  };
}

/**
 * Converts a UK local date ("YYYY-MM-DD") and time ("HH:MM") into a UTC Date,
 * accurately accounting for GMT (+00:00) and BST (+01:00) transitions.
 */
export function ukLocalTimeToUtc(ukDateString: string, hhmm: string): Date {
  const [yearStr, monthStr, dayStr] = ukDateString.split("-");
  const [hourStr, minuteStr] = hhmm.split(":");

  const year = Number.parseInt(yearStr, 10);
  const month = Number.parseInt(monthStr, 10);
  const day = Number.parseInt(dayStr, 10);
  const hour = Number.parseInt(hourStr, 10);
  const minute = Number.parseInt(minuteStr, 10);

  const targetUtcWall = Date.UTC(year, month - 1, day, hour, minute, 0);

  // First pass: estimate offset at targetUtcWall
  let guess = new Date(targetUtcWall);
  for (let i = 0; i < 2; i++) {
    const actualUk = getUkDateParts(guess);
    const actualUkAsUtc = Date.UTC(
      actualUk.year,
      actualUk.month - 1,
      actualUk.day,
      actualUk.hour,
      actualUk.minute,
      0
    );
    const diffMs = targetUtcWall - actualUkAsUtc;
    if (diffMs === 0) break;
    guess = new Date(guess.getTime() + diffMs);
  }

  return guess;
}

export function formatUkDateTime(input: Date | string | null): string {
  if (!input) return "—";
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: UK_TIMEZONE,
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);
}
