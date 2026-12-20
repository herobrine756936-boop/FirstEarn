begin;

create table public.proofs (
  student_id uuid primary key references public.profiles(id) on delete cascade,
  passed text[] not null,
  gaps text[] not null,
  feedback text not null check (length(trim(feedback)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint proof_partition check (
    cardinality(passed) + cardinality(gaps) = 3
    and (passed || gaps) @> array['html','css','javascript']::text[]
  )
);

alter table public.proofs enable row level security;
revoke all on public.proofs from public, anon, authenticated;
grant select, insert, update on public.proofs to service_role;

commit;
