const compact = new Intl.NumberFormat('en-US');
const shortDay = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export const number = (n: number): string => compact.format(Math.round(n));
export const signed = (n: number): string => (n === 0 ? '0' : `${n > 0 ? '+' : '\u2212'}${number(Math.abs(n))}`);
export const date = (day: string): string => shortDay.format(new Date(`${day}T00:00:00Z`));
