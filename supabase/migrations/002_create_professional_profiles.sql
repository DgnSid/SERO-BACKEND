create table if not exists public.professional_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  identity_document_path text not null,
  official_full_name text not null,
  birth_date date not null,
  birth_place text not null,
  professional_photo_path text not null,
  medical_degree_path text not null,
  specialty_degree_path text,
  training_certificate_path text not null,
  medical_order_number text,
  practice_license_path text not null,
  professional_card_path text not null,
  hospital_name text not null,
  workplace_address text not null,
  department_name text not null,
  job_title text not null,
  professional_phone text not null,
  professional_email text not null,
  whatsapp_number text not null,
  onboarding_completed boolean not null default false,
  submitted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_professional_profiles_updated_at on public.professional_profiles;

create trigger trg_professional_profiles_updated_at
before update on public.professional_profiles
for each row
execute function public.set_profiles_updated_at();

alter table public.professional_profiles enable row level security;

drop policy if exists "Professionals can read their onboarding file" on public.professional_profiles;
create policy "Professionals can read their onboarding file"
on public.professional_profiles
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "Professionals can update their onboarding file" on public.professional_profiles;
create policy "Professionals can update their onboarding file"
on public.professional_profiles
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Professionals can insert their onboarding file" on public.professional_profiles;
create policy "Professionals can insert their onboarding file"
on public.professional_profiles
for insert
to authenticated
with check (auth.uid() = user_id);
