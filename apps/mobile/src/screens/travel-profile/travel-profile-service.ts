import * as SecureStore from "@/utils/secure-storage";

const travelProfileKey = "vitalsgo.travelPlan";

export type TravelPlan = {
  currentCity: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  accommodation: string;
};

export async function loadTravelPlan(): Promise<TravelPlan | null> {
  const saved = await SecureStore.getItemAsync(travelProfileKey);
  if (!saved) return null;
  const plan: unknown = JSON.parse(saved);
  if (
    !plan || typeof plan !== "object" ||
    !("currentCity" in plan) || typeof plan.currentCity !== "string" ||
    !("destination" in plan) || typeof plan.destination !== "string" ||
    !("departureDate" in plan) || typeof plan.departureDate !== "string" ||
    !("returnDate" in plan) || typeof plan.returnDate !== "string" ||
    !("accommodation" in plan) || typeof plan.accommodation !== "string"
  ) return null;
  return plan as TravelPlan;
}

export function saveTravelPlan(plan: TravelPlan): Promise<void> {
  return SecureStore.setItemAsync(travelProfileKey, JSON.stringify(plan));
}
