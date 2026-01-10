export type Currency = 'JPY' | 'TWD' | 'USD' | 'EUR' | 'KRW';

export interface Member {
  id: string;
  name: string;
  avatarColor: string;
}

export interface Wallet {
  id: string;
  name: string;
  type: 'CASH' | 'CREDIT' | 'IC_CARD' | 'PUBLIC';
  currency: Currency;
  initialBalance: number;
}

export type TransactionType = 'EXPENSE' | 'INCOME' | 'TRANSFER';

export interface Expense {
  id: string;
  type?: TransactionType; // Default to EXPENSE if undefined for backward compatibility
  date: string; // ISO date string
  amount: number;
  currency: Currency;
  walletId: string; // For Transfer: From Wallet
  
  // Expense specific
  category?: string;
  splitWith?: string[]; // Member IDs
  receiptImage?: string; // Base64 string
  
  // Transfer specific
  toWalletId?: string; // To Wallet
  toAmount?: number;   // Amount received (allows for exchange rates)
  toCurrency?: Currency;

  note: string;
  createdAt: number;
}

export interface Booking {
  id: string;
  type: 'FLIGHT' | 'HOTEL' | 'CAR' | 'OTHER';
  status: 'BOOKED' | 'PENDING' | 'CANCELLED';
  notes?: string;
  
  // Common / Legacy
  title?: string; // Used as Airline, Hotel Name, or Generic Title
  price?: number;
  currency?: Currency;
  bookingUrl?: string; // Website
  confirmationImage?: string; // Base64 string for order file/photo

  // Flight Specific
  flightNumber?: string;
  departureDate?: string;
  departureTime?: string;
  originAirport?: string;
  arrivalDate?: string;
  arrivalTime?: string;
  destinationAirport?: string;
  luggageWeight?: string;
  aircraftModel?: string;

  // Hotel Specific
  checkInDate?: string;
  checkOutDate?: string;
  
  // Car Rental Specific
  rentalCompany?: string;
  pickupDate?: string;
  pickupTime?: string;
  dropoffDate?: string;
  dropoffTime?: string;
  
  // Other / Legacy
  date?: string; // Generic date for 'OTHER' type
}

export interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
  note?: string;      // New field
  category?: string;  // New field (e.g., 'Transport', 'Self')
}

export interface ChecklistCategory {
  id: string;
  title: string;
  items: ChecklistItem[];
}

export interface ItineraryItem {
  id: string;
  dayIndex: number; // 0 for day 1, etc.
  time: string;
  title: string;
  location: string;
  notes: string;
  bookingId?: string; // Reference to a Booking object
  lat?: number;
  lng?: number;
}

export interface TripSettings {
  homeCurrency: Currency;
  tripCurrency: Currency;
  cashRate: number; // 1 TripCurrency = X HomeCurrency
  cardRate: number;
}

export interface TripData {
  id: string;
  title: string;
  destination: string;
  startDate: string;
  endDate: string;
  members: Member[];
  settings: TripSettings;
  wallets: Wallet[];
  expenses: Expense[];
  bookings: Booking[];
  checklists: ChecklistCategory[];
  itinerary: ItineraryItem[];
}