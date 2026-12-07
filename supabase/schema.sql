-- Daily Horoscope App — Commercial PostgreSQL Schema & Row-Level Security
-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard)

-- 1. User Profiles & Retention Counters
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  dob date not null,
  birth_time text,
  birth_place text,
  birth_lat double precision,
  birth_lng double precision,
  birth_timezone text,
  total_readings_count integer not null default 0 check (total_readings_count >= 0),
  ai_questions_count integer not null default 0 check (ai_questions_count >= 0),
  tokens_balance integer not null default 15 check (tokens_balance >= 0),
  current_streak integer not null default 0 check (current_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  last_checkin_date date,
  referral_code text unique,
  referred_by uuid references auth.users (id),
  referrals_count integer not null default 0 check (referrals_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users can delete their own profile"
  on public.profiles for delete
  using (auth.uid() = id);

-- 2. Reading Accuracy Feedback (Retention & Quality Loop)
create table if not exists public.reading_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  sign text not null,
  period text not null check (period in ('daily', 'weekly', 'monthly')),
  reading_date date not null,
  accurate text not null check (accurate in ('yes', 'kinda', 'nope')),
  created_at timestamptz not null default now(),
  unique (user_id, sign, period, reading_date)
);

alter table public.reading_feedback enable row level security;

create policy "Users can manage their own reading feedback"
  on public.reading_feedback for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Verified Subscriptions (Read-only for users; written only by server/RevenueCat webhooks)
create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  entitlement text not null default 'plus',
  status text not null check (status in ('active', 'trialing', 'expired', 'canceled')),
  expires_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.subscriptions enable row level security;

create policy "Users can view their own subscription"
  on public.subscriptions for select
  using (auth.uid() = user_id);

-- 4. Self-Service Account Deletion & Atomic +5/+5 Referral RPCs
create or replace function public.redeem_referral_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_referrer uuid;
  v_already uuid;
begin
  if v_me is null then
    return jsonb_build_object('ok', false, 'error', 'Sign in required.');
  end if;

  select referred_by into v_already from public.profiles where id = v_me;
  if v_already is not null then
    return jsonb_build_object('ok', false, 'error', 'Referral code already redeemed.');
  end if;

  select id into v_referrer
  from public.profiles
  where upper(referral_code) = upper(trim(p_code))
  limit 1;

  if v_referrer is null or v_referrer = v_me then
    return jsonb_build_object('ok', false, 'error', 'Invalid referral code.');
  end if;

  update public.profiles
  set referred_by = v_referrer,
      tokens_balance = tokens_balance + 5,
      updated_at = now()
  where id = v_me;

  update public.profiles
  set referrals_count = referrals_count + 1,
      tokens_balance = tokens_balance + 5,
      updated_at = now()
  where id = v_referrer;

  return jsonb_build_object('ok', true, 'bonusTokens', 5);
end;
$$;

create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from auth.users where id = auth.uid();
end;
$$;
