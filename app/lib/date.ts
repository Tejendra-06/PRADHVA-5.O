const format = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

const inputFormat = new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Kolkata" });

/** A date as a datetime-local box wants it, in Indian time: 2027-01-28T18:00. */
export const toDateInput = (date: Date) => inputFormat.format(date).replace(" ", "T");

/** The reverse. Null if it isn't a real date and time. */
export function fromDateInput(value: string) {
  const date = new Date(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) ? `${value}:00+05:30` : NaN);
  return Number.isNaN(date.getTime()) ? null : date;
}

export const formatDate = (date: Date) => format.format(date);
