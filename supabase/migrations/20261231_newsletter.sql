-- Newsletter and alerts: subscribers (double opt-in) and sent campaigns.
-- Links in emails are HMAC-signed from the subscriber id (src/lib/newsletter.js), so no tokens are stored.

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null check (char_length(email) between 3 and 254),
  name text check (name is null or char_length(name) <= 120),
  topics text[] not null default array['jobs', 'news', 'insights']::text[],
  status text not null default 'pending' check (status in ('pending', 'active', 'unsubscribed')),
  source text check (source is null or char_length(source) <= 40),
  consent_text text check (consent_text is null or char_length(consent_text) <= 400),
  ip_hash text check (ip_hash is null or char_length(ip_hash) <= 64),
  created_at timestamptz not null default now(),
  confirm_sent_at timestamptz,
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  last_sent_at timestamptz
);
create unique index if not exists newsletter_subscribers_email_key on public.newsletter_subscribers (lower(email));
create index if not exists newsletter_subscribers_status_idx on public.newsletter_subscribers (status);

create table if not exists public.newsletter_campaigns (
  id uuid primary key default gen_random_uuid(),
  subject text not null check (char_length(subject) between 2 and 200),
  body text not null check (char_length(body) between 2 and 20000),
  topic text not null default 'all' check (topic in ('all', 'jobs', 'news', 'insights')),
  action_label text check (action_label is null or char_length(action_label) <= 60),
  action_url text check (action_url is null or char_length(action_url) <= 500),
  status text not null default 'sending' check (status in ('sending', 'sent', 'stopped')),
  sent_count integer not null default 0,
  failed_count integer not null default 0,
  last_subscriber_id uuid,
  sent_by uuid references auth.users (id) on delete set null,
  sent_by_name text check (sent_by_name is null or char_length(sent_by_name) <= 120),
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index if not exists newsletter_campaigns_created_idx on public.newsletter_campaigns (created_at desc);

alter table public.newsletter_subscribers enable row level security;
alter table public.newsletter_campaigns enable row level security;
drop policy if exists "service role manages newsletter subscribers" on public.newsletter_subscribers;
create policy "service role manages newsletter subscribers" on public.newsletter_subscribers for all to service_role using (true) with check (true);
drop policy if exists "service role manages newsletter campaigns" on public.newsletter_campaigns;
create policy "service role manages newsletter campaigns" on public.newsletter_campaigns for all to service_role using (true) with check (true);
revoke all on public.newsletter_subscribers from anon, authenticated;
revoke all on public.newsletter_campaigns from anon, authenticated;

-- Permissions: view and send go to roles that can already publish content or jobs; delete to admins.
insert into public.permissions (key, module, action, label, description)
select v.key, 'newsletter', v.action, v.label, v.description
from (values
  ('newsletter.view', 'view', 'View newsletter & alerts', 'Allows user to see newsletter subscribers and campaigns.'),
  ('newsletter.send', 'send', 'Send newsletter & alerts', 'Allows user to send newsletters and job or news alerts to subscribers.'),
  ('newsletter.delete', 'delete', 'Delete newsletter subscribers', 'Allows user to delete subscribers permanently.')
) as v(key, action, label, description)
where not exists (select 1 from public.permissions p where p.key = v.key);

insert into public.role_permissions (role_id, permission_id)
select distinct rp.role_id, p_new.id
from public.role_permissions rp
join public.permissions p_old on p_old.id = rp.permission_id and p_old.key in ('content.publish', 'jobs.publish')
cross join (select id from public.permissions where key in ('newsletter.view', 'newsletter.send')) p_new
where not exists (select 1 from public.role_permissions x where x.role_id = rp.role_id and x.permission_id = p_new.id);

insert into public.role_permissions (role_id, permission_id)
select distinct rp.role_id, p_new.id
from public.role_permissions rp
join public.permissions p_old on p_old.id = rp.permission_id and p_old.key = 'staff.manage'
cross join (select id from public.permissions where key = 'newsletter.delete') p_new
where not exists (select 1 from public.role_permissions x where x.role_id = rp.role_id and x.permission_id = p_new.id);
