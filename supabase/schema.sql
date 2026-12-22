create table shops(id uuid primary key default gen_random_uuid(), name text not null, slug text unique not null,
 gcash_number text, gcash_qr_url text, prices jsonb not null, settings jsonb not null default '{}');
create table print_jobs(id uuid primary key default gen_random_uuid(), shop_id uuid not null references shops,
 claim_code text unique not null, customer_name text not null, file_name text not null, file_url text unique,
 file_type text not null, page_count int not null, color_mode text not null check(color_mode in('bw','color')),
 paper_size text not null check(paper_size in('A4','short','long')), copies int not null check(copies between 1 and 100),
 page_range text not null default 'all', amount numeric(10,2) not null,
 payment_method text not null check(payment_method in('gcash','cash')), payment_status text not null default 'unpaid',
 gcash_reference text, receipt_url text,
 status text not null default 'pending' check(status in('pending','approved','printing','ready','claimed','rejected')),
 reject_reason text, created_at timestamptz not null default now(), printed_at timestamptz, claimed_at timestamptz);
create table agent_tokens(shop_id uuid primary key references shops, token_hash text not null, last_seen_at timestamptz);
create table rate_hits(ip_hash text not null, created_at timestamptz not null default now());
create index on rate_hits(ip_hash, created_at);

-- RLS on with NO policies: the public/anon key can read and write nothing.
-- Only the server (service_role) reaches the data. Browsers upload via one-time signed URLs.
alter table shops enable row level security;
alter table print_jobs enable row level security;
alter table agent_tokens enable row level security;
alter table rate_hits enable row level security;

insert into storage.buckets(id,name,public,file_size_limit) values('uploads','uploads',false,26214400);

insert into shops(name,slug,gcash_number,prices,settings) values('Kapten Print','kapten-print','09XX XXX XXXX',
 '{"bw":{"A4":5,"short":5,"long":7},"color":{"A4":15,"short":15,"long":20}}','{"maxMb":25,"autoApprove":false}');
