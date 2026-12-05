/** Bugünün tarihi Europe/Istanbul'da (YYYY-AA-GG). Son başvuru günü TR'de bitiyor. */
export function istanbulBugun(simdi = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(simdi);
}
