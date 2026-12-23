create extension if not exists pgcrypto with schema extensions;

-- ---------- profiles ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 80),
  email text not null default '',
  phone text not null default '' check (char_length(phone) <= 20),
  city text not null default '' check (char_length(city) <= 60),
  created_at timestamptz not null default now()
);
create unique index profiles_email_key on public.profiles (lower(email)) where email <> '';
grant select on public.profiles to authenticated;
grant update (full_name, phone, city) on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Customers read their own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "Customers update their own profile" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- ---------- bank_accounts ----------
create table public.bank_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  account_number text not null check (account_number ~ '^[0-9]{12}$'),
  balance numeric(14,2) not null default 0 check (balance >= 0),
  status text not null default 'active' check (status in ('active', 'frozen', 'closed')),
  created_at timestamptz not null default now(),
  constraint bank_accounts_user_id_key unique (user_id),
  constraint bank_accounts_account_number_key unique (account_number)
);
grant select on public.bank_accounts to authenticated;
grant all on public.bank_accounts to service_role;
alter table public.bank_accounts enable row level security;
create policy "Customers read their own account" on public.bank_accounts
  for select to authenticated using (user_id = (select auth.uid()));

-- ---------- transactions ----------
create sequence public.transaction_reference_seq start 10000001;
revoke all on sequence public.transaction_reference_seq from public, anon, authenticated;

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.bank_accounts(id) on delete cascade,
  transaction_type text not null check (transaction_type in ('deposit', 'withdrawal')),
  amount numeric(14,2) not null check (amount > 0),
  balance_after numeric(14,2) not null check (balance_after >= 0),
  status text not null default 'completed' check (status in ('completed', 'pending', 'failed')),
  description text not null default '',
  method text not null default '',
  reference text not null,
  created_at timestamptz not null default now(),
  constraint transactions_reference_key unique (reference)
);
create index transactions_account_created_idx on public.transactions (account_id, created_at desc);
grant select on public.transactions to authenticated;
grant all on public.transactions to service_role;
alter table public.transactions enable row level security;
create policy "Customers read their own transactions" on public.transactions
  for select to authenticated
  using (account_id in (select id from public.bank_accounts where user_id = (select auth.uid())));

-- ---------- transaction_security ----------
create table public.transaction_security (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  pin_hash text not null,
  failed_attempts integer not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
revoke all on public.transaction_security from public, anon, authenticated;
grant all on public.transaction_security to service_role;
alter table public.transaction_security enable row level security;
-- No policies on purpose: only the functions below may read or write PIN data.

-- ---------- sign-up: profile + account ----------
create function public.generate_account_number() returns text
language plpgsql volatile security definer set search_path = public as $$
declare
  candidate text;
begin
  loop
    candidate := '50' || lpad((floor(random() * 10000000000))::bigint::text, 10, '0');
    exit when not exists (select 1 from public.bank_accounts where account_number = candidate);
  end loop;
  return candidate;
end;
$$;

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(coalesce(new.email, ''), '@', 1)), 80),
    coalesce(new.email, '')
  )
  on conflict (id) do nothing;

  insert into public.bank_accounts (user_id, account_number)
  values (new.id, public.generate_account_number())
  on conflict (user_id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- transaction PIN ----------
create function public.check_transaction_pin(p_user uuid, p_pin text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  sec public.transaction_security%rowtype;
  attempts integer;
begin
  select * into sec from public.transaction_security where user_id = p_user for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'pin_not_set');
  end if;

  if sec.locked_until is not null and sec.locked_until > now() then
    return jsonb_build_object('ok', false, 'code', 'pin_locked', 'locked_until', sec.locked_until);
  end if;

  if p_pin is not null and p_pin ~ '^[0-9]{4}$' and sec.pin_hash = crypt(p_pin, sec.pin_hash) then
    if sec.failed_attempts <> 0 or sec.locked_until is not null then
      update public.transaction_security set failed_attempts = 0, locked_until = null where user_id = p_user;
    end if;
    return jsonb_build_object('ok', true);
  end if;

  attempts := sec.failed_attempts + 1;
  if attempts >= 5 then
    update public.transaction_security
      set failed_attempts = 0, locked_until = now() + interval '15 minutes'
      where user_id = p_user
      returning locked_until into sec.locked_until;
    return jsonb_build_object('ok', false, 'code', 'pin_locked', 'locked_until', sec.locked_until);
  end if;

  update public.transaction_security set failed_attempts = attempts, locked_until = null where user_id = p_user;
  return jsonb_build_object('ok', false, 'code', 'wrong_pin', 'attempts_left', 5 - attempts);
end;
$$;

create function public.has_transaction_pin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.transaction_security where user_id = (select auth.uid()));
$$;

create function public.set_transaction_pin(p_new_pin text, p_current_pin text default null) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  uid uuid := auth.uid();
  checked jsonb;
begin
  if uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if p_new_pin is null or p_new_pin !~ '^[0-9]{4}$' then
    return jsonb_build_object('ok', false, 'code', 'invalid_pin');
  end if;

  if exists (select 1 from public.transaction_security where user_id = uid) then
    checked := public.check_transaction_pin(uid, p_current_pin);
    if not (checked ->> 'ok')::boolean then
      return checked;
    end if;
    update public.transaction_security
      set pin_hash = crypt(p_new_pin, gen_salt('bf', 10)), failed_attempts = 0, locked_until = null, updated_at = now()
      where user_id = uid;
  else
    insert into public.transaction_security (user_id, pin_hash)
    values (uid, crypt(p_new_pin, gen_salt('bf', 10)))
    on conflict (user_id) do nothing;
    if not found then
      return jsonb_build_object('ok', false, 'code', 'pin_exists');
    end if;
  end if;

  return jsonb_build_object('ok', true);
end;
$$;

-- ---------- moving money ----------
create function public.post_transaction(p_type text, p_amount numeric, p_pin text, p_method text, p_note text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  uid uuid := auth.uid();
  acct public.bank_accounts%rowtype;
  tx public.transactions%rowtype;
  checked jsonb;
  new_balance numeric;
  v_method text;
  v_description text;
begin
  if uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if p_type not in ('deposit', 'withdrawal') then
    raise exception 'Unknown transaction type';
  end if;
  if p_amount is null or p_amount <= 0 or p_amount <> round(p_amount, 2) or p_amount > 10000000 then
    return jsonb_build_object('ok', false, 'code', 'invalid_amount');
  end if;

  -- Lock the account row so two requests can never work from the same balance.
  select * into acct from public.bank_accounts where user_id = uid for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'account_not_found');
  end if;
  if acct.status <> 'active' then
    return jsonb_build_object('ok', false, 'code', 'account_inactive');
  end if;

  checked := public.check_transaction_pin(uid, p_pin);
  if not (checked ->> 'ok')::boolean then
    return checked;
  end if;

  if p_type = 'withdrawal' then
    if p_amount > acct.balance then
      return jsonb_build_object('ok', false, 'code', 'insufficient_funds', 'balance', acct.balance);
    end if;
    new_balance := acct.balance - p_amount;
  else
    new_balance := acct.balance + p_amount;
    if new_balance > 999999999999.99 then
      return jsonb_build_object('ok', false, 'code', 'balance_limit');
    end if;
  end if;

  v_method := left(coalesce(nullif(trim(p_method), ''), 'Bank transfer'), 40);
  v_description := coalesce(
    nullif(left(trim(coalesce(p_note, '')), 60), ''),
    (case when p_type = 'deposit' then 'Deposit' else 'Withdrawal' end) || ' via ' || v_method
  );

  update public.bank_accounts set balance = new_balance where id = acct.id;

  insert into public.transactions (account_id, transaction_type, amount, balance_after, status, description, method, reference)
  values (acct.id, p_type, p_amount, new_balance, 'completed', v_description, v_method,
          'NXB' || lpad(nextval('public.transaction_reference_seq')::text, 8, '0'))
  returning * into tx;

  return jsonb_build_object('ok', true, 'transaction', jsonb_build_object(
    'id', tx.id,
    'transaction_type', tx.transaction_type,
    'amount', tx.amount,
    'balance_after', tx.balance_after,
    'status', tx.status,
    'description', tx.description,
    'method', tx.method,
    'reference', tx.reference,
    'created_at', tx.created_at
  ));
end;
$$;

create function public.deposit_money(p_amount numeric, p_pin text, p_method text default null, p_note text default null) returns jsonb
language sql volatile security definer set search_path = public as $$
  select public.post_transaction('deposit', p_amount, p_pin, p_method, p_note);
$$;

create function public.withdraw_money(p_amount numeric, p_pin text, p_method text default null, p_note text default null) returns jsonb
language sql volatile security definer set search_path = public as $$
  select public.post_transaction('withdrawal', p_amount, p_pin, p_method, p_note);
$$;

-- ---------- who may call what ----------
revoke execute on function public.generate_account_number() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.check_transaction_pin(uuid, text) from public, anon, authenticated;
revoke execute on function public.post_transaction(text, numeric, text, text, text) from public, anon, authenticated;

revoke execute on function public.has_transaction_pin() from public, anon;
revoke execute on function public.set_transaction_pin(text, text) from public, anon;
revoke execute on function public.deposit_money(numeric, text, text, text) from public, anon;
revoke execute on function public.withdraw_money(numeric, text, text, text) from public, anon;
grant execute on function public.has_transaction_pin() to authenticated, service_role;
grant execute on function public.set_transaction_pin(text, text) to authenticated, service_role;
grant execute on function public.deposit_money(numeric, text, text, text) to authenticated, service_role;
grant execute on function public.withdraw_money(numeric, text, text, text) to authenticated, service_role;