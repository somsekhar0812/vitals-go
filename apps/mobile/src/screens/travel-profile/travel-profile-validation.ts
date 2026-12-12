import type { TravelPlan } from "./travel-profile-service";

function calendarDay(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const day = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(day.valueOf()) || day.toISOString().slice(0, 10) !== value
    ? null
    : Math.floor(day.getTime() / 86_400_000);
}

export function validateTravelPlan(plan: TravelPlan, today = new Date()): string | null {
  if (!plan.currentCity.trim() || !plan.destination.trim()) return "Enter your current city and destination.";
  if (plan.currentCity.trim().length > 100 || plan.destination.trim().length > 100) return "City names must be 100 characters or fewer.";
  const departure = calendarDay(plan.departureDate);
  const returning = calendarDay(plan.returnDate);
  if (departure === null || returning === null) return "Enter travel dates in YYYY-MM-DD format.";
  const todayDay = Math.floor(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86_400_000);
  if (departure < todayDay) return "Departure date cannot be in the past.";
  if (returning <= departure) return "Return date must be after departure date.";
  if (plan.accommodation.trim().length > 300) return "Accommodation details must be 300 characters or fewer.";
  return null;
}
