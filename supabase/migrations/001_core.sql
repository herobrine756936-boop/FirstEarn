begin;

-- No browser table or RPC access. B2/B3 must explicitly grant service_role
-- access on their objects and keep their migrations transactional.
revoke all on schema public from public, anon, authenticated;
grant usage on schema public to service_role;
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from public, anon, authenticated;

create function public.valid_demo_skills(values_to_check text[]) returns boolean
language sql immutable set search_path = '' as $$
  select values_to_check is not null
    and coalesce(array_ndims(values_to_check), 1) = 1
    and not exists (select 1 from unnest(values_to_check) as s where s is null or s not in ('html','css','javascript'))
    and cardinality(values_to_check) = (select count(distinct s) from unnest(values_to_check) as s);
$$;
revoke all on function public.valid_demo_skills(text[]) from public, anon, authenticated;
grant execute on function public.valid_demo_skills(text[]) to service_role;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (length(btrim(name)) > 0),
  role text not null check (role in ('student','employer')),
  skills text[] not null default '{}' check (public.valid_demo_skills(skills)),
  first_eligible boolean not null default true,
  created_at timestamptz not null default now(),
  constraint employers_not_first_eligible check (role = 'student' or first_eligible = false)
);

-- Roles are provisioned only by the isolated admin seed, never auth metadata.
-- Role-dependent insert default, while B3 may later clear the student flag.
create function public.initialize_profile_eligibility() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.first_eligible := (new.role = 'student');
  return new;
end;
$$;
revoke all on function public.initialize_profile_eligibility() from public, anon, authenticated;
create trigger initialize_profile_eligibility before insert on public.profiles
for each row execute function public.initialize_profile_eligibility();

create table public.gigs (
  id uuid primary key default gen_random_uuid(),
  employer_id uuid not null constraint gigs_employer_id_fkey references public.profiles(id),
  title text not null check (length(btrim(title)) > 0),
  description text not null check (length(btrim(description)) > 0),
  amount_inr integer not null check (amount_inr > 0),
  skills text[] not null check (public.valid_demo_skills(skills) and cardinality(skills) > 0),
  first_only boolean not null,
  status text not null default 'open' check (status in ('open','assigned','completed')),
  created_at timestamptz not null default now()
);
create index gigs_employer_id_idx on public.gigs(employer_id);

create function public.require_gig_employer() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles where id = new.employer_id and role = 'employer') then
    raise exception 'Gig owner must be an employer' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function public.require_gig_employer() from public, anon, authenticated;
create trigger require_gig_employer before insert or update of employer_id on public.gigs
for each row execute function public.require_gig_employer();

alter table public.profiles enable row level security;
alter table public.gigs enable row level security;
revoke all on table public.profiles, public.gigs from public, anon, authenticated;
grant select, insert, update, delete on table public.profiles, public.gigs to service_role;
-- Intentionally no anon/authenticated policies; service_role remains server-only.
commit;
