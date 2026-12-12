export type NearbyProvider = {
  id: string;
  name: string;
  type: "hospital" | "doctor";
  address: string;
  city: string;
  state: string;
  phone: string;
  fax: string;
  npi: string;
  credentials: string;
  specialties: string[];
  distanceKm: number;
};

export type NearbyProvidersResponse = {
  hospitals: NearbyProvider[];
  doctors: NearbyProvider[];
  radiusKm: number;
  warnings: string[];
};
