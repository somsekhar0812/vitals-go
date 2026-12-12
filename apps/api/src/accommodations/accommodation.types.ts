export type PolicyState = 'provided' | 'not_provided';

export interface DemoAccommodation {
  id: string;
  name: string;
  destination: string;
  description: string;
  category: 'hotel' | 'hostel' | 'guesthouse';
  maxGuestsPerRoom: number;
  demoInventory: {
    rooms: number;
    source: 'synthetic_demo';
  };
  indicativePricing: {
    currency: 'INR';
    nightlyAmount: number;
    source: 'synthetic_demo';
    isQuote: false;
  };
  taxesAndFees: {
    state: PolicyState;
    amount: null;
  };
  policies: {
    cancellation: {
      state: PolicyState;
      description: null;
    };
  };
}

export interface StayDates {
  checkIn: string;
  checkOut: string;
}

export interface DemoAvailability {
  propertyId: string;
  stay: StayDates;
  guests: number;
  status: 'demo_only';
  isAuthoritative: false;
  dataSource: 'synthetic_demo';
  demoInventory: {
    totalRooms: number;
    requestedRooms: 1;
  };
  indicativePricing: DemoAccommodation['indicativePricing'];
  taxesAndFees: DemoAccommodation['taxesAndFees'];
  policies: DemoAccommodation['policies'];
  message: string;
}
