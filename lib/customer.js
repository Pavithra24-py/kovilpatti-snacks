import 'server-only';
import { cookies } from 'next/headers';
import { query, one } from './db';
import { CUSTOMER_COOKIE, verifyCustomer, signCustomer } from './session';

// Adds the columns/tables for customer accounts to databases created before this feature.
let schemaReady = null;
export function ensureCustomerSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      await query('alter table customers add column if not exists password_hash text');
      await query(`create table if not exists customer_addresses (
        id serial primary key,
        customer_id int not null references customers(id) on delete cascade,
        label text not null default 'Home',
        address_line text not null,
        area text not null,
        pincode text not null,
        is_default boolean not null default false,
        created_at timestamptz not null default now())`);
      await query('create index if not exists customer_addresses_customer_idx on customer_addresses(customer_id)');
    })().catch((e) => { schemaReady = null; throw e; });
  }
  return schemaReady;
}

export async function getCustomer() {
  const jar = await cookies();
  const p = await verifyCustomer(jar.get(CUSTOMER_COOKIE)?.value);
  if (!p) return null;
  await ensureCustomerSchema();
  return one('select id, name, phone, email from customers where id = $1 and password_hash is not null', [Number(p.sub)]);
}

export async function getAddresses(customerId) {
  await ensureCustomerSchema();
  return query('select id, label, address_line, area, pincode, is_default from customer_addresses where customer_id = $1 order by is_default desc, id', [customerId]);
}

export async function startCustomerSession(c) {
  const jar = await cookies();
  jar.set(CUSTOMER_COOKIE, await signCustomer(c), {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 90,
  });
}

export async function endCustomerSession() {
  const jar = await cookies();
  jar.delete(CUSTOMER_COOKIE);
}
