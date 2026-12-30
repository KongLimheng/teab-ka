// Wedding times are entered and shown in Cambodia time (UTC+7, no DST).

export const toLocal = (iso: string) =>
  new Date(Date.parse(iso) + 7 * 3_600_000).toISOString().slice(0, 16);

export const fromLocal = (local: string) => `${local}:00+07:00`;
