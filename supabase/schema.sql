-- Daily Horoscope App — Commercial PostgreSQL Schema & Row-Level Security
-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard)

-- 1. User Profiles & Retention Counters
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0 and char_length(name) <= 80),
  dob date,
  birth_time text check (birth_time is null or char_length(birth_time) <= 16),
  birth_place text check (birth_place is null or char_length(birth_place) <= 160),
  birth_lat double precision,
  birth_lng double precision,
  birth_timezone text check (birth_timezone is null or char_length(birth_timezone) <= 64),
  total_readings_count integer not null default 0 check (total_readings_count >= 0),
  ai_questions_count integer not null default 0 check (ai_questions_count >= 0),
  tokens_balance integer not null default 15 check (tokens_balance >= 0),
  current_streak integer not null default 0 check (current_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  last_checkin_date date,
  dob_change_date date,
  dob_changes_today integer not null default 0 check (dob_changes_today >= 0),
  referral_code text unique,
  referred_by uuid references auth.users (id) on delete set null,
  referrals_count integer not null default 0 check (referrals_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_referred_by
  on public.profiles (referred_by);

alter table public.profiles enable row level security;

create policy "Users can view their own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- (Direct profile row DELETE disabled; users must call delete_own_account RPC)

-- 2. Reading Accuracy Feedback (Retention & Quality Loop)
create table if not exists public.reading_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  sign text not null check (char_length(trim(sign)) between 1 and 24),
  period text not null check (period in ('daily', 'weekly', 'monthly')),
  reading_date date not null,
  accurate text not null check (accurate in ('yes', 'kinda', 'nope')),
  created_at timestamptz not null default now(),
  unique (user_id, sign, period, reading_date)
);

alter table public.reading_feedback enable row level security;

create policy "Users can manage their own reading feedback"
  on public.reading_feedback for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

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
  to authenticated
  using ((select auth.uid()) = user_id);

-- 4. Self-Service Account Deletion & Atomic +5/+5 Referral RPCs
create or replace function public.redeem_referral_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_my_email text;
  v_my_phone text;
  v_my_hash text;
  v_already uuid;
  v_ledger_claimed boolean := false;
  v_referrer uuid;
  v_referrer_by uuid;
  v_referrer_count integer;
begin
  if v_me is null then
    return jsonb_build_object('ok', false, 'error', 'Sign in required.');
  end if;

  select email, phone into v_my_email, v_my_phone from auth.users where id = v_me;
  if public.is_disposable_email(v_my_email) then
    return jsonb_build_object('ok', false, 'error', 'Disposable email addresses are not eligible for referral bonuses.');
  end if;

  select referred_by into v_already
  from public.profiles
  where id = v_me
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Profile not found.');
  end if;

  if v_already is not null then
    return jsonb_build_object('ok', false, 'error', 'Referral code already redeemed.');
  end if;

  v_my_hash := public.signup_bonus_hash(v_my_email, v_my_phone);

  if v_my_hash is not null then
    insert into public.signup_bonus_ledger (email_hash)
    values (v_my_hash)
    on conflict (email_hash) do nothing;

    select referral_claimed into v_ledger_claimed
    from public.signup_bonus_ledger
    where email_hash = v_my_hash
    for update;

    if coalesce(v_ledger_claimed, false) then
      return jsonb_build_object('ok', false, 'error', 'Referral bonus already claimed for this email.');
    end if;
  end if;

  select id, referred_by, referrals_count
  into v_referrer, v_referrer_by, v_referrer_count
  from public.profiles
  where upper(referral_code) = upper(trim(coalesce(p_code, '')))
  for update;

  if v_referrer is null or v_referrer = v_me or v_referrer_by = v_me then
    return jsonb_build_object('ok', false, 'error', 'Invalid referral code.');
  end if;

  if v_referrer_count >= 50 then
    return jsonb_build_object('ok', false, 'error', 'This referral code has reached its reward limit.');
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

  if v_my_hash is not null then
    update public.signup_bonus_ledger
    set referral_claimed = true,
        referred_by = v_referrer
    where email_hash = v_my_hash;
  end if;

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

-- 5. Verified Token Unlocks & Atomic Server-Side Token Spend RPC
create table if not exists public.token_unlocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  feature text not null check (feature in ('ai_question', 'compatibility_match', 'dosha_reveal', 'dob_change', 'theme')),
  target_key text not null,
  cost integer not null check (cost > 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_token_unlocks_user_feature
  on public.token_unlocks (user_id, feature, target_key);

alter table public.token_unlocks enable row level security;

create policy "Users can view their own token unlocks"
  on public.token_unlocks for select
  to authenticated
  using ((select auth.uid()) = user_id);

create or replace function public.spend_cosmic_tokens(
  p_cost integer,
  p_feature text default 'ai_question',
  p_target_key text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_remaining integer;
  v_key text := left(trim(coalesce(p_target_key, '')), 100);
begin
  if v_me is null then
    return jsonb_build_object('ok', false, 'error', 'Sign in required.');
  end if;

  if p_feature = 'theme' then
    if v_key = '' then
      return jsonb_build_object('ok', false, 'error', 'Invalid theme key.');
    end if;
    if exists (
      select 1
      from public.token_unlocks
      where user_id = v_me
        and feature = 'theme'
        and target_key = v_key
    ) then
      select tokens_balance into v_remaining from public.profiles where id = v_me;
      return jsonb_build_object(
        'ok', true,
        'alreadyUnlocked', true,
        'remaining', coalesce(v_remaining, 0)
      );
    end if;
    p_cost := 25;
  elsif p_feature = 'dosha_reveal' then
    -- 1st dosha is free, 2nd dosha ('dosha_2') is a 1-time 5-token unlock, 3rd dosha requires Plus purchase.
    if v_key <> 'dosha_2' then
      return jsonb_build_object(
        'ok', false,
        'error', 'Only the 2nd dosha can be unlocked with tokens. Upgrade to Plus for the 3rd.'
      );
    end if;
    if exists (
      select 1 from public.token_unlocks
      where user_id = v_me and feature = 'dosha_reveal'
    ) then
      select tokens_balance into v_remaining from public.profiles where id = v_me;
      return jsonb_build_object(
        'ok', true,
        'alreadyUnlocked', true,
        'remaining', coalesce(v_remaining, 0)
      );
    end if;
    p_cost := 5;
  elsif p_feature in ('ai_question', 'compatibility_match', 'dob_change') then
    p_cost := 5;
  else
    return jsonb_build_object('ok', false, 'error', 'Invalid feature.');
  end if;

  update public.profiles
  set tokens_balance = tokens_balance - p_cost,
      ai_questions_count = ai_questions_count + case when p_feature = 'ai_question' then 1 else 0 end,
      updated_at = now()
  where id = v_me
    and tokens_balance >= p_cost
  returning tokens_balance into v_remaining;

  if v_remaining is null then
    select tokens_balance into v_remaining from public.profiles where id = v_me;
    return jsonb_build_object(
      'ok', false,
      'remaining', coalesce(v_remaining, 0),
      'error', 'Insufficient Cosmic Tokens.'
    );
  end if;

  insert into public.token_unlocks (user_id, feature, target_key, cost)
  values (v_me, p_feature, v_key, p_cost);

  return jsonb_build_object('ok', true, 'remaining', v_remaining);
end;
$$;

-- 6. Anti-Tampering Protection: Prevent clients from directly editing or forging tokens, streaks, or referral counts
create or replace function public.protect_sensitive_profile_columns()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  -- Use current_user (NOT current_setting('role', true)):
  -- In PostgREST, current_setting('role', true) remains 'authenticated' even inside
  -- SECURITY DEFINER RPCs, which silently reverted token deductions, streaks, and referrals.
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      new.tokens_balance := 0;
      new.total_readings_count := 0;
      new.ai_questions_count := 0;
      new.current_streak := 0;
      new.longest_streak := 0;
      new.last_checkin_date := null;
      new.dob_change_date := null;
      new.dob_changes_today := 0;
      new.referrals_count := 0;
      new.referred_by := null;
      if new.referral_code is not null and new.referral_code !~ '^COSMIC-[A-Z0-9]{6}$' then
        new.referral_code := null;
      end if;
    else
      new.tokens_balance := old.tokens_balance;
      new.total_readings_count := old.total_readings_count;
      new.ai_questions_count := old.ai_questions_count;
      new.current_streak := old.current_streak;
      new.longest_streak := old.longest_streak;
      new.last_checkin_date := old.last_checkin_date;
      new.dob_change_date := old.dob_change_date;
      new.dob_changes_today := old.dob_changes_today;
      new.referrals_count := old.referrals_count;
      new.referred_by := old.referred_by;
      -- Prevent free DOB cycling to share horoscopes for others; initial setup (null -> date) is free,
      -- subsequent changes must go through public.change_profile_dob() which charges 5 Cosmic Tokens.
      if old.dob is not null then
        new.dob := old.dob;
      end if;
      if old.referral_code is not null then
        new.referral_code := old.referral_code;
      elsif new.referral_code is not null and new.referral_code !~ '^COSMIC-[A-Z0-9]{6}$' then
        new.referral_code := null;
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_sensitive_profile_columns on public.profiles;
create trigger trg_protect_sensitive_profile_columns
  before insert or update on public.profiles
  for each row
  execute function public.protect_sensitive_profile_columns();

-- 7. Server-Only Token Grant (callable ONLY by service_role / Stripe Webhook)
create or replace function public.grant_cosmic_tokens(
  p_user_id uuid,
  p_amount integer
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance integer;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Invalid grant amount';
  end if;

  update public.profiles
  set tokens_balance = tokens_balance + p_amount,
      updated_at = now()
  where id = p_user_id
  returning tokens_balance into v_balance;

  return coalesce(v_balance, 0);
end;
$$;

revoke all on function public.grant_cosmic_tokens(uuid, integer) from public, anon, authenticated;

-- 8. Server-Side Daily Check-In & Streak Bonus RPC (prevents client clock/streak spoofing)
create or replace function public.record_daily_checkin()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_today date := current_date;
  v_last date;
  v_streak integer;
  v_longest integer;
  v_bonus integer := 0;
  v_awarded integer := 0;
  v_new_balance integer;
begin
  if v_me is null then
    return jsonb_build_object('ok', false, 'error', 'Sign in required.');
  end if;

  select last_checkin_date, current_streak, longest_streak, tokens_balance
  into v_last, v_streak, v_longest, v_new_balance
  from public.profiles
  where id = v_me
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Profile not found.');
  end if;

  if v_last = v_today then
    return jsonb_build_object(
      'ok', true,
      'alreadyCheckedIn', true,
      'currentStreak', v_streak,
      'longestStreak', v_longest,
      'tokensBalance', v_new_balance,
      'awarded', 0
    );
  end if;

  if v_last = v_today - 1 then
    v_streak := v_streak + 1;
  else
    v_streak := 1;
  end if;

  if v_streak > v_longest then
    v_longest := v_streak;
  end if;

  if v_streak in (3, 5, 7, 10, 15, 20, 30) then
    v_bonus := 1;
  end if;
  v_awarded := 1 + v_bonus;

  update public.profiles
  set last_checkin_date = v_today,
      current_streak = v_streak,
      longest_streak = v_longest,
      total_readings_count = total_readings_count + 1,
      tokens_balance = tokens_balance + v_awarded,
      updated_at = now()
  where id = v_me
  returning tokens_balance into v_new_balance;

  return jsonb_build_object(
    'ok', true,
    'alreadyCheckedIn', false,
    'currentStreak', v_streak,
    'longestStreak', v_longest,
    'tokensBalance', v_new_balance,
    'awarded', v_awarded
  );
end;
$$;

-- 9. Auto-create public.profiles on auth.users signup (awards 15 Cosmic Tokens immediately)
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_hash text;
  v_inserted text;
  v_starter_tokens integer := 0;
begin
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(split_part(coalesce(new.email, ''), '@', 1)), ''),
    'Cosmic Explorer'
  );

  if not public.is_disposable_email(new.email) then
    v_hash := public.signup_bonus_hash(new.email, new.phone);
    if v_hash is not null then
      insert into public.signup_bonus_ledger (email_hash)
      values (v_hash)
      on conflict (email_hash) do nothing
      returning email_hash into v_inserted;

      if v_inserted is not null then
        v_starter_tokens := 15;
      end if;
    end if;
  end if;

  insert into public.profiles (id, name, dob, tokens_balance)
  values (new.id, v_name, null, v_starter_tokens)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- 10. Server-Cached Daily/Weekly/Monthly Readings (1 AI/commercial generation per sign+system+day)
create table if not exists public.daily_readings (
  reading_date date not null,
  system text not null check (system in ('vedic', 'western')),
  sign text not null,
  period text not null check (period in ('daily', 'weekly', 'monthly')),
  language text not null default 'en' check (language in ('en', 'hi', 'bn', 'mr', 'ta', 'gu')),
  reading_text text not null,
  provider text not null default 'cosmic-engine',
  created_at timestamptz not null default now(),
  primary key (reading_date, system, sign, period, language)
);

-- Server-only webhook idempotency ledger (prevents Stripe retry double-token grants)
create table if not exists public.stripe_webhook_events (
  event_id text primary key,
  event_type text not null,
  processed_at timestamptz not null default now()
);

alter table public.stripe_webhook_events enable row level security;
revoke all on table public.stripe_webhook_events from public, anon, authenticated;

-- Server-only RevenueCat webhook idempotency ledger (Google Play / App Store IAP)
create table if not exists public.revenuecat_webhook_events (
  event_id text primary key,
  event_type text not null,
  processed_at timestamptz not null default now()
);

alter table public.revenuecat_webhook_events enable row level security;
revoke all on table public.revenuecat_webhook_events from public, anon, authenticated;

alter table public.daily_readings enable row level security;

create policy "Anyone can read daily readings"
  on public.daily_readings for select
  using (true);

-- 11. Saved "Ask the Stars" Q&A History (Written server-side only after token verification)
create table if not exists public.ai_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  sign text not null,
  period text not null check (period in ('daily', 'weekly', 'monthly')),
  language text not null default 'en' check (language in ('en', 'hi', 'bn', 'mr', 'ta', 'gu')),
  question text not null check (char_length(trim(question)) > 0 and char_length(question) <= 280),
  answer text not null,
  pun text,
  receipts text,
  provider text not null default 'groq',
  tokens_cost integer not null default 5 check (tokens_cost >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_questions_user_created_at
  on public.ai_questions (user_id, created_at desc);

alter table public.ai_questions enable row level security;

create policy "Users can view their own AI questions"
  on public.ai_questions for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can delete their own AI questions"
  on public.ai_questions for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 12. Least-Privilege Function Execution Grants & One-Time Bonus Ledger
create or replace function public.email_bonus_hash(p_email text)
returns text
language plpgsql
immutable
set search_path = public
as $$
declare
  v_norm text := lower(trim(coalesce(p_email, '')));
  v_local text;
  v_domain text;
begin
  if v_norm = '' or position('@' in v_norm) = 0 then
    return null;
  end if;
  v_local := split_part(split_part(v_norm, '@', 1), '+', 1);
  v_domain := split_part(v_norm, '@', 2);
  if v_domain in ('gmail.com', 'googlemail.com') then
    v_local := replace(v_local, '.', '');
    v_domain := 'gmail.com';
  end if;
  return encode(sha256(convert_to(v_local || '@' || v_domain, 'UTF8')), 'hex');
end;
$$;

create table if not exists public.signup_bonus_ledger (
  email_hash text primary key,
  bonus_claimed_at timestamptz not null default now(),
  referral_claimed boolean not null default false,
  referred_by uuid
);

alter table public.signup_bonus_ledger enable row level security;
revoke all on table public.signup_bonus_ledger from public, anon, authenticated;

revoke all on function public.email_bonus_hash(text) from public, anon, authenticated;
create or replace function public.signup_bonus_hash(p_email text, p_phone text)
returns text
language plpgsql
immutable
set search_path = public
as $$
declare
  v_email_hash text;
  v_digits text;
begin
  v_email_hash := public.email_bonus_hash(p_email);
  if v_email_hash is not null then
    return v_email_hash;
  end if;
  v_digits := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  if length(v_digits) >= 7 then
    return encode(sha256(convert_to('phone:' || v_digits, 'UTF8')), 'hex');
  end if;
  return null;
end;
$$;
revoke all on function public.signup_bonus_hash(text, text) from public, anon, authenticated;
revoke all on function public.handle_new_auth_user() from public, anon, authenticated;
revoke all on function public.protect_sensitive_profile_columns() from public, anon, authenticated;
revoke all on function public.grant_cosmic_tokens(uuid, integer) from public, anon, authenticated;
revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
revoke all on function public.record_daily_checkin() from public, anon;
grant execute on function public.record_daily_checkin() to authenticated;
revoke all on function public.redeem_referral_code(text) from public, anon;
grant execute on function public.redeem_referral_code(text) to authenticated;
create or replace function public.change_profile_dob(p_new_dob date)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_old_dob date;
  v_remaining integer;
  v_change_date date;
  v_changes_today integer := 0;
  v_is_premium boolean := false;
  v_free_limit integer := 2;
  v_cost integer := 5;
begin
  if v_me is null then
    return jsonb_build_object('ok', false, 'error', 'Sign in required.');
  end if;
  if p_new_dob is null or p_new_dob > (current_date - interval '13 years')::date then
    return jsonb_build_object('ok', false, 'error', 'You must be at least 13 years old to use AstroDrop.');
  end if;

  select dob, tokens_balance, dob_change_date, dob_changes_today
  into v_old_dob, v_remaining, v_change_date, v_changes_today
  from public.profiles
  where id = v_me
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Profile not found.');
  end if;

  select exists (
    select 1
    from public.subscriptions
    where user_id = v_me
      and status in ('active', 'trialing')
      and (expires_at is null or expires_at > now())
  ) into v_is_premium;

  if v_change_date is distinct from current_date then
    v_changes_today := 0;
  end if;

  -- First-time setup or unchanged DOB is free
  if v_old_dob is null or v_old_dob = p_new_dob then
    update public.profiles
    set dob = p_new_dob,
        updated_at = now()
    where id = v_me;
    return jsonb_build_object(
      'ok', true,
      'remaining', coalesce(v_remaining, 0),
      'charged', 0,
      'freeRemaining', case when v_is_premium then 0 else greatest(0, v_free_limit - v_changes_today) end,
      'isPremium', v_is_premium
    );
  end if;

  -- Free users get 2 free birthday changes per day; Plus users pay tokens to prevent sharing premium charts.
  if not v_is_premium and v_changes_today < v_free_limit then
    update public.profiles
    set dob = p_new_dob,
        dob_change_date = current_date,
        dob_changes_today = v_changes_today + 1,
        updated_at = now()
    where id = v_me;

    return jsonb_build_object(
      'ok', true,
      'remaining', coalesce(v_remaining, 0),
      'charged', 0,
      'freeRemaining', greatest(0, v_free_limit - (v_changes_today + 1)),
      'isPremium', false
    );
  end if;

  update public.profiles
  set dob = p_new_dob,
      dob_change_date = current_date,
      dob_changes_today = v_changes_today + 1,
      tokens_balance = tokens_balance - v_cost,
      updated_at = now()
  where id = v_me
    and tokens_balance >= v_cost
  returning tokens_balance into v_remaining;

  if v_remaining is null then
    select tokens_balance into v_remaining from public.profiles where id = v_me;
    return jsonb_build_object(
      'ok', false,
      'remaining', coalesce(v_remaining, 0),
      'freeRemaining', 0,
      'isPremium', v_is_premium,
      'error', 'Changing your birthday requires 5 Cosmic Tokens.'
    );
  end if;

  insert into public.token_unlocks (user_id, feature, target_key, cost)
  values (v_me, 'dob_change', p_new_dob::text, v_cost);

  return jsonb_build_object(
    'ok', true,
    'remaining', v_remaining,
    'charged', v_cost,
    'freeRemaining', 0,
    'isPremium', v_is_premium
  );
end;
$$;

revoke all on function public.change_profile_dob(date) from public, anon;
grant execute on function public.change_profile_dob(date) to authenticated;

revoke all on function public.spend_cosmic_tokens(integer, text, text) from public, anon;
grant execute on function public.spend_cosmic_tokens(integer, text, text) to authenticated;

do $$
begin
  revoke all on function public.rls_auto_enable() from public, anon, authenticated;
exception when undefined_function then
  null;
end $$;

-- 13. Real Server-Verified Coupons & Redemptions (Zero-stacking, per-user & identity-hash limits)
create table if not exists public.coupons (
  code text primary key check (code = upper(trim(code)) and code ~ '^[A-Z0-9_-]{3,32}$'),
  discount_percent integer not null check (discount_percent between 1 and 90),
  applies_to text not null default 'all' check (applies_to in ('all', 'combo', 'tokens')),
  max_redemptions integer check (max_redemptions is null or max_redemptions > 0),
  redeemed_count integer not null default 0 check (redeemed_count >= 0),
  per_user_limit integer not null default 1 check (per_user_limit >= 1),
  stackable boolean not null default false,
  is_active boolean not null default true,
  expires_at timestamptz,
  note text check (note is null or char_length(note) <= 200),
  created_at timestamptz not null default now()
);

alter table public.coupons enable row level security;
revoke all on table public.coupons from public, anon, authenticated;

create table if not exists public.coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_code text not null,
  user_id uuid references auth.users (id) on delete set null,
  identity_hash text,
  product_id text not null,
  discount_percent integer not null check (discount_percent between 1 and 90),
  stripe_session_id text unique,
  created_at timestamptz not null default now()
);

create index if not exists idx_coupon_redemptions_code_user
  on public.coupon_redemptions (coupon_code, user_id);
create index if not exists idx_coupon_redemptions_code_hash
  on public.coupon_redemptions (coupon_code, identity_hash);

alter table public.coupon_redemptions enable row level security;
revoke all on table public.coupon_redemptions from public, anon, authenticated;

create or replace function public.validate_coupon_code(
  p_code text,
  p_product_id text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_code text := upper(trim(coalesce(p_code, '')));
  v_prod text := lower(trim(coalesce(p_product_id, '')));
  v_coupon public.coupons%rowtype;
  v_email text;
  v_phone text;
  v_hash text;
  v_used_count integer := 0;
  v_streak integer := 0;
  v_loyalty integer := 0;
begin
  if v_me is null then
    return jsonb_build_object('ok', false, 'error', 'Please sign in to apply a coupon code.');
  end if;

  if v_code = '' or v_code !~ '^[A-Z0-9_-]{3,32}$' then
    return jsonb_build_object('ok', false, 'error', 'Invalid coupon code.');
  end if;

  select * into v_coupon
  from public.coupons
  where code = v_code
    and is_active = true;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Coupon code is invalid or no longer active.');
  end if;

  if v_coupon.expires_at is not null and v_coupon.expires_at <= now() then
    return jsonb_build_object('ok', false, 'error', 'This coupon code has expired.');
  end if;

  if v_coupon.max_redemptions is not null and v_coupon.redeemed_count >= v_coupon.max_redemptions then
    return jsonb_build_object('ok', false, 'error', 'This coupon code has reached its redemption limit.');
  end if;

  if v_coupon.applies_to = 'combo' and v_prod <> '' and v_prod not like 'combo_%' then
    return jsonb_build_object('ok', false, 'error', 'This coupon applies to Plus bundles only.');
  end if;

  if v_coupon.applies_to = 'tokens' and v_prod <> '' and v_prod not like 'pack_%' then
    return jsonb_build_object('ok', false, 'error', 'This coupon applies to Cosmic Token packs only.');
  end if;

  select email, phone into v_email, v_phone from auth.users where id = v_me;
  v_hash := public.signup_bonus_hash(v_email, v_phone);

  select count(*) into v_used_count
  from public.coupon_redemptions
  where coupon_code = v_code
    and (user_id = v_me or (v_hash is not null and identity_hash = v_hash));

  if v_used_count >= v_coupon.per_user_limit then
    return jsonb_build_object('ok', false, 'error', 'You have already used this coupon code.');
  end if;

  select current_streak into v_streak from public.profiles where id = v_me;
  if coalesce(v_streak, 0) >= 20 and v_prod like 'combo_%' then
    v_loyalty := 25;
  end if;

  if not v_coupon.stackable and v_loyalty > 0 and v_coupon.discount_percent <= v_loyalty then
    return jsonb_build_object(
      'ok', false,
      'error', 'Your 25% streak loyalty discount is already better. Discounts cannot be stacked.'
    );
  end if;

  return jsonb_build_object(
    'ok', true,
    'code', v_coupon.code,
    'discountPercent', v_coupon.discount_percent,
    'appliesTo', v_coupon.applies_to,
    'stackable', v_coupon.stackable,
    'replacesLoyalty', (not v_coupon.stackable and v_loyalty > 0 and v_coupon.discount_percent > v_loyalty)
  );
end;
$$;

create or replace function public.record_coupon_redemption(
  p_code text,
  p_user_id uuid,
  p_product_id text,
  p_discount_percent integer,
  p_stripe_session_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(trim(coalesce(p_code, '')));
  v_email text;
  v_phone text;
  v_hash text;
  v_inserted uuid;
begin
  if v_code = '' or p_user_id is null or p_stripe_session_id is null then
    return jsonb_build_object('ok', false, 'error', 'Missing redemption fields.');
  end if;

  select email, phone into v_email, v_phone from auth.users where id = p_user_id;
  v_hash := public.signup_bonus_hash(v_email, v_phone);

  insert into public.coupon_redemptions (
    coupon_code, user_id, identity_hash, product_id, discount_percent, stripe_session_id
  )
  values (
    v_code, p_user_id, v_hash, coalesce(p_product_id, ''), least(greatest(coalesce(p_discount_percent, 1), 1), 90), p_stripe_session_id
  )
  on conflict (stripe_session_id) do nothing
  returning id into v_inserted;

  if v_inserted is null then
    return jsonb_build_object('ok', true, 'duplicate', true);
  end if;

  update public.coupons
  set redeemed_count = redeemed_count + 1
  where code = v_code;

  return jsonb_build_object('ok', true, 'duplicate', false);
end;
$$;

revoke all on function public.validate_coupon_code(text, text) from public, anon;
grant execute on function public.validate_coupon_code(text, text) to authenticated;
revoke all on function public.record_coupon_redemption(text, uuid, text, integer, text) from public, anon, authenticated;

-- 14. Lightweight Product Analytics & Retention Events + Disposable Email Guard
create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  distinct_id text not null check (char_length(distinct_id) between 6 and 80),
  event text not null check (event in (
    'app_open',
    'onboarding_complete',
    'auth_success',
    'reading_viewed',
    'reading_feedback',
    'sign_explored',
    'share_tapped',
    'ai_question_asked',
    'paywall_opened',
    'coupon_applied',
    'token_spent',
    'streak_checkin'
  )),
  platform text check (platform is null or platform in ('android', 'ios', 'web')),
  properties jsonb not null default '{}'::jsonb check (pg_column_size(properties) <= 2048),
  created_at timestamptz not null default now()
);

create index if not exists idx_analytics_events_created_at
  on public.analytics_events (created_at desc);
create index if not exists idx_analytics_events_distinct_event_created
  on public.analytics_events (distinct_id, event, created_at desc);
create index if not exists idx_analytics_events_user_created
  on public.analytics_events (user_id, created_at desc)
  where user_id is not null;

alter table public.analytics_events enable row level security;
revoke all on table public.analytics_events from public, anon, authenticated;
grant insert (user_id, distinct_id, event, platform, properties) on public.analytics_events to anon, authenticated;

create policy "Clients can insert own analytics events"
  on public.analytics_events for insert
  to anon, authenticated
  with check (
    (user_id is null and (select auth.uid()) is null)
    or (user_id = (select auth.uid()))
  );

create or replace function public.is_disposable_email(p_email text)
returns boolean
language plpgsql
immutable
set search_path = public
as $$
declare
  v_domain text := lower(split_part(trim(coalesce(p_email, '')), '@', 2));
begin
  if v_domain = '' then
    return false;
  end if;
  return v_domain = any (array[
    'mailinator.com', 'guerrillamail.com', 'guerrillamail.net', 'guerrillamail.org',
    'sharklasers.com', 'grr.la', 'pokemail.net', 'spam4.me',
    '10minutemail.com', '10minutemail.net', 'tempmail.com', 'temp-mail.org',
    'yopmail.com', 'yopmail.fr', 'yopmail.net', 'trashmail.com',
    'throwawaymail.com', 'fakeinbox.com', 'getnada.com', 'nada.email',
    'dispostable.com', 'maildrop.cc', 'mintemail.com', 'mohmal.com',
    'emailondeck.com', 'mailnesia.com', 'tempr.email', 'discard.email',
    'mailcatch.com', 'mytemp.email', 'moakt.com', 'tmpmail.org', 'tmpmail.net'
  ]);
end;
$$;
revoke all on function public.is_disposable_email(text) from public, anon, authenticated;

-- Admin-only analytics views (security_invoker + revoked from public/anon/authenticated)
create or replace view public.admin_daily_metrics
with (security_invoker = true) as
select
  created_at::date as day,
  count(distinct distinct_id) as dau,
  count(*) as total_events,
  count(*) filter (where event = 'reading_viewed') as readings_viewed,
  count(*) filter (where event = 'ai_question_asked') as ai_questions,
  count(*) filter (where event = 'paywall_opened') as paywall_opens,
  count(*) filter (where event = 'coupon_applied') as coupons_applied,
  count(*) filter (where event = 'token_spent') as tokens_spent,
  count(*) filter (where event = 'share_tapped') as shares,
  count(*) filter (where event = 'streak_checkin') as checkins,
  count(*) filter (where event = 'auth_success') as auth_successes
from public.analytics_events
where created_at >= now() - interval '90 days'
group by created_at::date
order by day desc;

create or replace view public.admin_retention_cohorts
with (security_invoker = true) as
with first_seen as (
  select distinct_id, min(created_at::date) as cohort_date
  from public.analytics_events
  group by distinct_id
),
activity as (
  select distinct distinct_id, created_at::date as active_date
  from public.analytics_events
)
select
  f.cohort_date,
  count(distinct f.distinct_id) as cohort_size,
  count(distinct a.distinct_id) filter (where a.active_date = f.cohort_date + 1) as d1_users,
  round(100.0 * count(distinct a.distinct_id) filter (where a.active_date = f.cohort_date + 1) / nullif(count(distinct f.distinct_id), 0), 1) as d1_pct,
  count(distinct a.distinct_id) filter (where a.active_date = f.cohort_date + 7) as d7_users,
  round(100.0 * count(distinct a.distinct_id) filter (where a.active_date = f.cohort_date + 7) / nullif(count(distinct f.distinct_id), 0), 1) as d7_pct,
  count(distinct a.distinct_id) filter (where a.active_date = f.cohort_date + 30) as d30_users,
  round(100.0 * count(distinct a.distinct_id) filter (where a.active_date = f.cohort_date + 30) / nullif(count(distinct f.distinct_id), 0), 1) as d30_pct
from first_seen f
left join activity a on a.distinct_id = f.distinct_id
group by f.cohort_date
order by f.cohort_date desc;

create or replace view public.admin_feature_breakdown
with (security_invoker = true) as
select
  event,
  coalesce(platform, 'unknown') as platform,
  count(*) as total_count,
  count(distinct distinct_id) as unique_users
from public.analytics_events
where created_at >= now() - interval '30 days'
group by event, coalesce(platform, 'unknown')
order by total_count desc;

revoke all on public.admin_daily_metrics from public, anon, authenticated;
revoke all on public.admin_retention_cohorts from public, anon, authenticated;
revoke all on public.admin_feature_breakdown from public, anon, authenticated;

-- 15. Shared Daily Meme Cache (1 upstream Reddit proxy fetch per subreddit/day serves all users)
create table if not exists public.daily_memes (
  meme_date date not null,
  subreddit text not null check (char_length(trim(subreddit)) between 2 and 48),
  memes jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  primary key (meme_date, subreddit)
);

alter table public.daily_memes enable row level security;

drop policy if exists "Public can read cached daily memes" on public.daily_memes;
create policy "Public can read cached daily memes"
  on public.daily_memes for select
  to anon, authenticated
  using (true);

revoke insert, update, delete on table public.daily_memes from public, anon, authenticated;
