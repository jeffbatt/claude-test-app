import { Pool, PoolClient } from "pg";
import { BARBERS, SLOT_STEP, findService } from "./config";
import { hoursFor, shopNow } from "./time";

export type Booking = {
  id: string;
  service: string;
  minutes: number;
  barber: string;
  date: string;
  start_min: number;
  name: string;
  phone: string;
  note: string;
  status: "booked" | "done" | "cancelled";
  created_at: string;
};

const globalForPool = globalThis as unknown as { pool?: Pool; schemaReady?: Promise<void> };

function pool() {
  if (!globalForPool.pool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    globalForPool.pool = new Pool({
      connectionString: url,
      ssl: process.env.DATABASE_SSL === "false" ? false : { rejectUnauthorized: false },
      max: 5,
    });
  }
  return globalForPool.pool;
}

async function ensureSchema() {
  if (!globalForPool.schemaReady) {
    globalForPool.schemaReady = pool()
      .query(
        `create table if not exists bookings (
          id uuid primary key default gen_random_uuid(),
          service text not null,
          minutes int not null,
          barber text not null,
          date date not null,
          start_min int not null,
          name text not null,
          phone text not null,
          note text not null default '',
          status text not null default 'booked' check (status in ('booked','done','cancelled')),
          created_at timestamptz not null default now()
        );
        create index if not exists bookings_day on bookings (date, barber);`,
      )
      .then(() => undefined)
      .catch((e) => {
        globalForPool.schemaReady = undefined;
        throw e;
      });
  }
  return globalForPool.schemaReady;
}

const COLS = `id, service, minutes, barber, date::text as date, start_min, name, phone, note, status, created_at`;

export const tz = () => process.env.SHOP_TZ || "America/New_York";

export async function bookingsOn(date: string): Promise<Booking[]> {
  await ensureSchema();
  const r = await pool().query(`select ${COLS} from bookings where date = $1 order by start_min`, [date]);
  return r.rows;
}

export async function upcomingBookings(from: string): Promise<Booking[]> {
  await ensureSchema();
  const r = await pool().query(
    `select ${COLS} from bookings where date >= $1 order by date, start_min limit 500`,
    [from],
  );
  return r.rows;
}

export async function searchBookings(q: string): Promise<Booking[]> {
  await ensureSchema();
  const like = `%${q.replace(/[%_\\]/g, (c) => "\\" + c)}%`;
  const r = await pool().query(
    `select ${COLS} from bookings where name ilike $1 or phone ilike $1 order by date desc, start_min limit 100`,
    [like],
  );
  return r.rows;
}

export async function setStatus(id: string, status: Booking["status"]) {
  await ensureSchema();
  const r = await pool().query(`update bookings set status = $2 where id = $1 returning ${COLS}`, [id, status]);
  return r.rows[0] as Booking | undefined;
}

const overlaps = (b: Pick<Booking, "start_min" | "minutes">, start: number, dur: number) =>
  start < b.start_min + b.minutes && b.start_min < start + dur;

function isFree(list: Booking[], barber: string, date: string, start: number, dur: number) {
  const now = shopNow(tz());
  if (date < now.date || (date === now.date && start <= now.minute)) return false;
  return !list.some((b) => b.status !== "cancelled" && b.barber === barber && overlaps(b, start, dur));
}

export async function availability(date: string, serviceId: string, barber: string) {
  const svc = findService(serviceId);
  const h = hoursFor(date);
  if (!svc || !h) return [];
  const list = await bookingsOn(date);
  const barbers = barber === "any" ? BARBERS.map((b) => b.id) : [barber];
  const out: { t: number; free: boolean }[] = [];
  for (let t = h[0]; t + svc.minutes <= h[1]; t += SLOT_STEP) {
    out.push({ t, free: barbers.some((b) => isFree(list, b, date, t, svc.minutes)) });
  }
  return out;
}

export class SlotTaken extends Error {}

// Books the slot inside a transaction, holding a lock per barber and day so two
// people can never take overlapping times with the same barber.
export async function createBooking(input: {
  service: string;
  barber: string;
  date: string;
  start: number;
  name: string;
  phone: string;
  note: string;
}): Promise<Booking> {
  await ensureSchema();
  const svc = findService(input.service)!;
  const candidates = input.barber === "any" ? BARBERS.map((b) => b.id) : [input.barber];
  const client: PoolClient = await pool().connect();
  try {
    for (const barber of candidates) {
      await client.query("begin");
      await client.query("select pg_advisory_xact_lock(hashtext($1))", [`${barber}:${input.date}`]);
      const r = await client.query(
        `select ${COLS} from bookings where date = $1 and barber = $2 and status <> 'cancelled'`,
        [input.date, barber],
      );
      if (!isFree(r.rows, barber, input.date, input.start, svc.minutes)) {
        await client.query("rollback");
        continue;
      }
      const ins = await client.query(
        `insert into bookings (service, minutes, barber, date, start_min, name, phone, note)
         values ($1,$2,$3,$4,$5,$6,$7,$8) returning ${COLS}`,
        [svc.id, svc.minutes, barber, input.date, input.start, input.name, input.phone, input.note],
      );
      await client.query("commit");
      return ins.rows[0];
    }
    throw new SlotTaken("That time was just taken.");
  } catch (e) {
    await client.query("rollback").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}
