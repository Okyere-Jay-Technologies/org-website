-- Email replies to contact enquiries, sent from the admin dashboard.
-- Each reply keeps the enquiry's reference (e.g. OJT-MSG-...) so the client and the team see one
-- thread. The enquiry gets a new status, 'replied', once someone has answered it.

create table if not exists public.contact_replies (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.contact_messages (id) on delete cascade,
  sender_id uuid references auth.users (id) on delete set null,
  sender_name text check (char_length(sender_name) <= 120),
  sender_email text check (char_length(sender_email) <= 254),
  recipient text not null check (char_length(recipient) <= 254),
  subject text not null check (char_length(subject) <= 200),
  body text not null check (char_length(body) between 1 and 10000),
  email_status text not null default 'queued' check (char_length(email_status) <= 20),
  email_log_id uuid,
  created_at timestamptz not null default now()
);

create index if not exists contact_replies_message_idx on public.contact_replies (message_id, created_at);

alter table public.contact_replies enable row level security;

drop policy if exists "service role manages contact replies" on public.contact_replies;
create policy "service role manages contact replies"
  on public.contact_replies
  for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

revoke all on public.contact_replies from anon, authenticated;
grant all on public.contact_replies to service_role;

alter table public.contact_messages drop constraint if exists contact_messages_status_check;
alter table public.contact_messages
  add constraint contact_messages_status_check check (status in ('new', 'reviewed', 'replied', 'archived'));

-- Sending a reply is its own permission, granted to the roles that can already review enquiries.
insert into public.permissions (key, module, action, label, description)
select 'contacts.reply', 'contacts', 'reply', 'Reply contact enquiries', 'Allows user to reply to contact enquiries by email.'
where not exists (select 1 from public.permissions where key = 'contacts.reply');

insert into public.role_permissions (role_id, permission_id)
select distinct rp.role_id, p_new.id
from public.role_permissions rp
join public.permissions p_old on p_old.id = rp.permission_id and p_old.key = 'contacts.review'
cross join (select id from public.permissions where key = 'contacts.reply') p_new
where not exists (
  select 1 from public.role_permissions x where x.role_id = rp.role_id and x.permission_id = p_new.id
);
