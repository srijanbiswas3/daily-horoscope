/**
 * Formats a Date as local YYYY-MM-DD (never UTC-shifted).
 */
export function toLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses a YYYY-MM-DD string into a local Date at midnight.
 */
export function parseLocalIsoDate(isoDate: string): Date {
  const [yearStr, monthStr, dayStr] = isoDate.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    throw new Error(`Invalid ISO date string: "${isoDate}"`);
  }

  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    throw new Error(`Calendar date does not exist: "${isoDate}"`);
  }
  return parsed;
}

/**
 * Returns a human-friendly formatted date like "Sun, Nov 29, 2026".
 */
export function formatDisplayDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Computes current age in whole years and days remaining until next birthday.
 */
export function getBirthdayStats(
  dobIso: string,
  referenceDate: Date = new Date()
): { age: number; daysUntilBirthday: number; isBirthdayToday: boolean } {
  const dob = parseLocalIsoDate(dobIso);
  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );

  let age = today.getFullYear() - dob.getFullYear();
  const hasHadBirthdayThisYear =
    today.getMonth() > dob.getMonth() ||
    (today.getMonth() === dob.getMonth() && today.getDate() >= dob.getDate());
  if (!hasHadBirthdayThisYear) {
    age -= 1;
  }

  const nextBirthdayYear = hasHadBirthdayThisYear
    ? today.getFullYear() + 1
    : today.getFullYear();
  const nextBirthday = new Date(nextBirthdayYear, dob.getMonth(), dob.getDate());
  const isBirthdayToday =
    today.getMonth() === dob.getMonth() && today.getDate() === dob.getDate();

  if (isBirthdayToday) {
    return { age: Math.max(0, age), daysUntilBirthday: 0, isBirthdayToday: true };
  }

  const msPerDay = 1000 * 60 * 60 * 24;
  const daysUntilBirthday = Math.round(
    (nextBirthday.getTime() - today.getTime()) / msPerDay
  );

  return {
    age: Math.max(0, age),
    daysUntilBirthday,
    isBirthdayToday: false,
  };
}

/**
 * Time-aware greeting for the user's home header.
 */
export function getTimeGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

/**
 * Formats raw API date labels into human-friendly strings (e.g. "Week of Nov 30 – Dec 6").
 */
export function formatHumanPeriodLabel(
  rawDateLabel: string,
  period: 'daily' | 'weekly' | 'monthly'
): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawDateLabel)) {
    const start = parseLocalIsoDate(rawDateLabel);
    if (period === 'weekly') {
      const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
      const startFmt = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const endFmt = end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return `Week of ${startFmt} – ${endFmt}`;
    }
    if (period === 'monthly') {
      return start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }
    return start.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  }

  if (/^\d{4}-\d{2}$/.test(rawDateLabel) && period === 'monthly') {
    const [y, m] = rawDateLabel.split('-').map(Number);
    const monthDate = new Date(y, m - 1, 1);
    return monthDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }

  return rawDateLabel;
}

/**
 * Returns true when the given YYYY-MM-DD birth date is at least `minAge` years old.
 */
export function isAtLeastAge(
  dobIso: string,
  minAge = 13,
  referenceDate: Date = new Date()
): boolean {
  const dob = parseLocalIsoDate(dobIso);
  const cutoff = new Date(
    referenceDate.getFullYear() - minAge,
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  return dob.getTime() <= cutoff.getTime();
}
