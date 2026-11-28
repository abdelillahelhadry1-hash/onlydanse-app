-- Contact form storage: messages are stored here so none are lost, even
-- before a contact email address is configured. No public access: reads and
-- writes happen through the service role only.

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  topic text,
  message text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.contact_messages enable row level security;
-- no policies on purpose: only the service role can read or write

-- anyone (even signed-out visitors) can submit a message; nobody can read them
create policy "anyone can send a contact message"
  on public.contact_messages for insert
  with check (true);
