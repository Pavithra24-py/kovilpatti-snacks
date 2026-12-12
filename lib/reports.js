import { query } from './db';

const TZ = `'Asia/Kolkata'`;
export async function periodReport(period) {
  const cfg = { daily: ['day', '13 days', 'DD Mon'], weekly: ['week', '7 weeks', '"Week of" DD Mon'], monthly: ['month', '11 months', 'Mon YYYY'] }[period];
  return query(
    `with periods as (
       select generate_series(date_trunc('${cfg[0]}', now() at time zone ${TZ}) - interval '${cfg[1]}', date_trunc('${cfg[0]}', now() at time zone ${TZ}), interval '1 ${cfg[0]}') as p)
     select to_char(p, '${cfg[2]}') as label, p as start,
       count(o.id)::int as orders,
       count(o.id) filter (where o.status = 'cancelled')::int as cancelled,
       coalesce(sum(o.total) filter (where o.status <> 'cancelled'), 0)::int as sales,
       coalesce(sum(o.total_packets) filter (where o.status <> 'cancelled'), 0)::int as packets
     from periods left join orders o on date_trunc('${cfg[0]}', o.created_at at time zone ${TZ}) = p
     group by p order by p desc`);
}

export async function productReport(days = 30) {
  return query(
    `select i.product_name, i.weight_grams, sum(i.quantity)::int as packets, sum(i.quantity * i.weight_grams)::int as grams, sum(i.line_total)::int as sales
     from order_items i join orders o on o.id = i.order_id
     where o.status <> 'cancelled' and o.created_at > now() - make_interval(days => $1)
     group by i.product_name, i.weight_grams order by packets desc`, [days]);
}

export async function pendingOrders() {
  return query(
    `select o.code, o.created_at, o.customer_name, o.customer_phone, o.status, o.total, o.total_packets
     from orders o where o.status not in ('delivered','cancelled') order by o.created_at`);
}

export async function supplierRequirements() {
  return query(
    `select i.product_name, i.weight_grams, sum(i.quantity)::int as packets, sum(i.quantity * i.weight_grams)::int as grams, count(distinct o.id)::int as orders
     from order_items i join orders o on o.id = i.order_id
     where o.status = 'confirmed' and o.supplier_order_id is null
     group by i.variant_id, i.product_name, i.weight_grams order by i.product_name, i.weight_grams`);
}

export async function allOrdersExport() {
  return query(
    `select o.code, o.created_at, o.status, o.customer_name, o.customer_phone, o.customer_email, o.address_line, o.area, o.pincode,
       o.payment_method, o.payment_status, o.subtotal, o.delivery_fee, o.total, o.total_packets, o.total_grams, o.instructions,
       (select string_agg(product_name || ' ' || weight_grams || 'g x' || quantity, '; ' order by id) from order_items where order_id = o.id) as items
     from orders o order by o.created_at desc`);
}
