export const CALENDAR_YEAR = 2027;

export const CALENDAR_MONTHS = [
	'2026-12',
	...Array.from({ length: 12 }, (_, month) => `${CALENDAR_YEAR}-${String(month + 1).padStart(2, '0')}`),
];

export function getDefaultCalendarMonth(date: Date): string {
	const month = date.toISOString().slice(0, 7);
	const firstMonth = CALENDAR_MONTHS[0];
	const lastMonth = CALENDAR_MONTHS[CALENDAR_MONTHS.length - 1];
	return month < firstMonth ? firstMonth : month > lastMonth ? lastMonth : month;
}
