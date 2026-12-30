export const upcomingDays = 30;
export const upcomingKm = 500;

export function addDays(day: string, days: number) {
  const date = new Date(`${day}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function dueStatus(due: { dueOn: string | null; dueMileage: number | null }, today: string, mileage: number) {
  if ((due.dueOn !== null && due.dueOn < today) ||
    (due.dueMileage !== null && due.dueMileage < mileage)) return "overdue";
  if ((due.dueOn !== null && due.dueOn <= addDays(today, upcomingDays)) ||
    (due.dueMileage !== null && due.dueMileage <= mileage + upcomingKm)) return "upcoming";
  return "scheduled";
}
