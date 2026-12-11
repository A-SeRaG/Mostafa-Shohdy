-- Phase 1: identity, plans, subscriptions, payments, enrollments.
-- All timestamps are timestamptz (stored UTC). Money is numeric(12,2).

create extension if not exists pgcrypto;

-- ───────────────────────── enums ─────────────────────────
create type public.user_role as enum ('student', 'teacher', 'supervisor');
create type public.subscription_status as enum ('pending', 'active', 'past_due', 'expired', 'cancelled');
create type public.payment_status as enum ('pending', 'succeeded', 'failed', 'refunded');
create type public.payment_provider as enum ('paymob', 'fawry', 'manual');
create type public.enrollment_status as enum ('active', 'paused', 'ended');

-- ───────────────────────── helpers ─────────────────────────
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ───────────────────────── identity ─────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'student',
  full_name text not null default '',
  phone_whatsapp text,
  timezone text not null default 'Africa/Cairo',
  locale text not null default 'ar' check (locale in ('ar', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create table public.teacher_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  bio text not null default '',
  ijazat text not null default '',
  specialties text[] not null default '{}',
  hourly_rate numeric(12, 2) not null default 0 check (hourly_rate >= 0),
  currency text not null default 'EGP',
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger teacher_profiles_updated_at before update on public.teacher_profiles
  for each row execute function public.set_updated_at();

-- Role helpers (security definer so RLS policies can call them without recursion).
create or replace function public.app_role()
returns public.user_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_supervisor()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'supervisor' from public.profiles where id = auth.uid()), false)
$$;

-- New auth user → profile. Self sign-up always creates a student;
-- teacher and supervisor roles are granted by a supervisor.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, role, full_name, phone_whatsapp, locale)
  values (
    new.id,
    'student',
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.raw_user_meta_data ->> 'phone_whatsapp',
    case when new.raw_user_meta_data ->> 'locale' = 'en' then 'en' else 'ar' end
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Users may edit their own profile, but never their own role.
-- auth.uid() is null for the service role and the SQL editor, which may change roles.
create or replace function public.prevent_role_self_change()
returns trigger language plpgsql as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_supervisor() then
    raise exception 'only supervisors can change roles';
  end if;
  return new;
end $$;
create trigger profiles_role_guard before update on public.profiles
  for each row execute function public.prevent_role_self_change();

-- ───────────────────────── plans & billing ─────────────────────────
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_ar text not null,
  name_en text not null,
  description_ar text not null default '',
  description_en text not null default '',
  sessions_per_week int not null check (sessions_per_week between 1 and 14),
  session_minutes int not null check (session_minutes between 10 and 180),
  price numeric(12, 2) not null check (price >= 0),
  currency text not null default 'EGP',
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger plans_updated_at before update on public.plans
  for each row execute function public.set_updated_at();

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  plan_id uuid not null references public.plans (id),
  status public.subscription_status not null default 'pending',
  period_start timestamptz,
  period_end timestamptz,
  sessions_quota int not null default 0,
  sessions_used int not null default 0,
  reschedules_used int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (period_end is null or period_start is null or period_end > period_start)
);
create index subscriptions_student_idx on public.subscriptions (student_id, status);
create trigger subscriptions_updated_at before update on public.subscriptions
  for each row execute function public.set_updated_at();

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.subscriptions (id) on delete cascade,
  amount numeric(12, 2) not null check (amount >= 0),
  currency text not null default 'EGP',
  provider public.payment_provider not null,
  provider_ref text,
  status public.payment_status not null default 'pending',
  paid_at timestamptz,
  recorded_by uuid references public.profiles (id),
  raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Idempotency for webhooks: one row per provider transaction.
create unique index payments_provider_ref_uidx on public.payments (provider, provider_ref)
  where provider_ref is not null;
create trigger payments_updated_at before update on public.payments
  for each row execute function public.set_updated_at();

-- ───────────────────────── enrollments ─────────────────────────
create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  teacher_id uuid not null references public.profiles (id),
  subscription_id uuid references public.subscriptions (id) on delete set null,
  status public.enrollment_status not null default 'active',
  started_on date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- A student has at most one active enrollment per teacher.
create unique index enrollments_active_uidx on public.enrollments (student_id, teacher_id)
  where status = 'active';
create trigger enrollments_updated_at before update on public.enrollments
  for each row execute function public.set_updated_at();

create table public.recurring_slots (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.enrollments (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6), -- 0 = Sunday
  start_time time not null,
  duration_minutes int not null check (duration_minutes between 10 and 180),
  timezone text not null default 'Africa/Cairo',
  created_at timestamptz not null default now(),
  unique (enrollment_id, weekday, start_time)
);

-- ───────────────────────── infrastructure ─────────────────────────
create table public.domain_events (
  id bigint generated always as identity primary key,
  type text not null,
  payload jsonb not null default '{}',
  occurred_at timestamptz not null default now(),
  processed_at timestamptz
);
create index domain_events_unprocessed_idx on public.domain_events (occurred_at) where processed_at is null;

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id),
  action text not null,
  entity text not null,
  entity_id text,
  diff jsonb,
  created_at timestamptz not null default now()
);

create table public.settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- ───────────────────────── Row Level Security ─────────────────────────
alter table public.profiles enable row level security;
alter table public.teacher_profiles enable row level security;
alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;
alter table public.enrollments enable row level security;
alter table public.recurring_slots enable row level security;
alter table public.domain_events enable row level security;
alter table public.audit_log enable row level security;
alter table public.settings enable row level security;

-- profiles
create policy "profiles: self read" on public.profiles for select
  using (id = auth.uid() or public.is_supervisor()
         or exists (select 1 from public.enrollments e
                    where e.teacher_id = auth.uid() and e.student_id = profiles.id and e.status = 'active')
         or exists (select 1 from public.enrollments e
                    where e.student_id = auth.uid() and e.teacher_id = profiles.id and e.status = 'active'));
create policy "profiles: self update" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles: supervisor all" on public.profiles for all
  using (public.is_supervisor()) with check (public.is_supervisor());

-- teacher_profiles (public cards are readable by anyone, incl. anonymous visitors)
create policy "teacher_profiles: public read" on public.teacher_profiles for select
  using (is_public or user_id = auth.uid() or public.is_supervisor());
create policy "teacher_profiles: self update" on public.teacher_profiles for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "teacher_profiles: supervisor all" on public.teacher_profiles for all
  using (public.is_supervisor()) with check (public.is_supervisor());

-- plans
create policy "plans: read active" on public.plans for select
  using (is_active or public.is_supervisor());
create policy "plans: supervisor write" on public.plans for all
  using (public.is_supervisor()) with check (public.is_supervisor());

-- subscriptions (writes go through server-side use cases with the service role)
create policy "subscriptions: read own" on public.subscriptions for select
  using (student_id = auth.uid() or public.is_supervisor());
create policy "subscriptions: supervisor write" on public.subscriptions for all
  using (public.is_supervisor()) with check (public.is_supervisor());

-- payments
create policy "payments: read own" on public.payments for select
  using (public.is_supervisor() or exists (
    select 1 from public.subscriptions s
    where s.id = payments.subscription_id
      and s.student_id = auth.uid()));
create policy "payments: supervisor write" on public.payments for all
  using (public.is_supervisor()) with check (public.is_supervisor());

-- enrollments
create policy "enrollments: read involved" on public.enrollments for select
  using (student_id = auth.uid() or teacher_id = auth.uid() or public.is_supervisor());
create policy "enrollments: supervisor write" on public.enrollments for all
  using (public.is_supervisor()) with check (public.is_supervisor());

-- recurring_slots
create policy "recurring_slots: read involved" on public.recurring_slots for select
  using (exists (select 1 from public.enrollments e where e.id = recurring_slots.enrollment_id
                 and (e.student_id = auth.uid() or e.teacher_id = auth.uid() or public.is_supervisor())));
create policy "recurring_slots: supervisor write" on public.recurring_slots for all
  using (public.is_supervisor()) with check (public.is_supervisor());

-- infrastructure tables: supervisors read; writes only via service role
create policy "domain_events: supervisor read" on public.domain_events for select using (public.is_supervisor());
create policy "audit_log: supervisor read" on public.audit_log for select using (public.is_supervisor());
create policy "settings: supervisor read" on public.settings for select using (public.is_supervisor());
create policy "settings: supervisor write" on public.settings for all
  using (public.is_supervisor()) with check (public.is_supervisor());
