const format = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/**
 * A moment as the site writes it, in WIB whatever the phone's own zone:
 * "Selasa, 8 Desember 2026 pukul 14.32". The caller adds " WIB".
 */
export function wib(iso: string) {
  return format.format(new Date(iso));
}

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** A day in WIB, as an update is dated: "8 Desember 2026". */
export function wibDate(iso: string) {
  return dateFormat.format(new Date(iso));
}

const shortFormat = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** A list row's moment, in WIB: "7 Des 2026, 14.32". */
export function wibShort(iso: string) {
  return shortFormat.format(new Date(iso));
}

const relative = new Intl.RelativeTimeFormat("id-ID", { numeric: "auto" });
const steps: [Intl.RelativeTimeFormatUnit, number][] = [
  ["minute", 60],
  ["hour", 24],
  ["day", 30],
  ["month", 12],
  ["year", Infinity],
];

/** How long ago, in words: "2 jam yang lalu", "kemarin". */
export function ago(iso: string, now = Date.now()) {
  let amount = (new Date(iso).getTime() - now) / 60_000;
  for (const [unit, size] of steps) {
    // Round first: 59.6 minutes is "1 jam", never "60 menit".
    const rounded = Math.round(amount);
    if (Math.abs(rounded) < size) return relative.format(rounded, unit);
    amount /= size;
  }

  return relative.format(Math.round(amount), "year");
}
