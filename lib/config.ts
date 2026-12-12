// Edit this file to set up your own shop.
export const SHOP = {
  name: "Northside Barber Co.",
  hoursText: "Mon–Fri 9am–6pm · Sat 9am–4pm · Sun closed",
};

export type Service = { id: string; name: string; minutes: number; price: number };
export const SERVICES: Service[] = [
  { id: "cut", name: "Classic cut", minutes: 30, price: 35 },
  { id: "fade", name: "Skin fade", minutes: 60, price: 45 },
  { id: "beard", name: "Beard trim", minutes: 30, price: 20 },
  { id: "combo", name: "Cut + beard", minutes: 60, price: 55 },
  { id: "shave", name: "Hot towel shave", minutes: 30, price: 30 },
  { id: "kids", name: "Kids cut (under 12)", minutes: 30, price: 25 },
];

export type Barber = { id: string; name: string };
export const BARBERS: Barber[] = [
  { id: "marcus", name: "Marcus" },
  { id: "dee", name: "Dee" },
  { id: "theo", name: "Theo" },
];

// Opening hours in minutes after midnight, by weekday (0 = Sunday). null = closed.
export const HOURS: ([number, number] | null)[] = [
  null,
  [540, 1080],
  [540, 1080],
  [540, 1080],
  [540, 1080],
  [540, 1080],
  [540, 960],
];

// Slots start every this many minutes.
export const SLOT_STEP = 30;
// How many days ahead customers can book.
export const DAYS_AHEAD = 21;

export const findService = (id: string) => SERVICES.find((s) => s.id === id);
export const findBarber = (id: string) => BARBERS.find((b) => b.id === id);
