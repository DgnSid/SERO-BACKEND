create table if not exists public.patient_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,

  -- Section 1 : Identité (obligatoire)
  full_name             text,
  date_of_birth         date,
  address               text,
  phone                 text,
  identity_document_url text,
  emergency_contacts    jsonb not null default '[]'::jsonb,

  -- Section 2 : Antécédents médicaux
  past_illnesses              text,
  previous_hospitalizations   text,
  surgeries                   text,
  family_illnesses            text,

  -- Section 3 : Traitements en cours
  current_medications jsonb not null default '[]'::jsonb,
  supplements         text,

  -- Section 4 : Allergies
  drug_allergies   text,
  food_allergies   text,
  known_reactions  text,

  -- Section 5 : Résultats médicaux (tableau de { label, url })
  medical_files jsonb not null default '[]'::jsonb,

  -- Section 6 : Carnet de vaccination (tableau de { name, date })
  vaccinations jsonb not null default '[]'::jsonb,

  -- Section 7 : Motif de consultation
  current_symptoms  text,
  symptoms_since    text,
  symptoms_severity text,

  -- Section 8 : Documents administratifs
  insurance_info       text,
  referral_letter_url  text,
  consent_document_url text,

  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_patient_profiles_updated_at on public.patient_profiles;
create trigger trg_patient_profiles_updated_at
before update on public.patient_profiles
for each row execute function public.set_profiles_updated_at();

alter table public.patient_profiles enable row level security;

drop policy if exists "Patients can read their profile" on public.patient_profiles;
create policy "Patients can read their profile"
on public.patient_profiles for select to authenticated
using (auth.uid() = user_id);

drop policy if exists "Patients can insert their profile" on public.patient_profiles;
create policy "Patients can insert their profile"
on public.patient_profiles for insert to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Patients can update their profile" on public.patient_profiles;
create policy "Patients can update their profile"
on public.patient_profiles for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);
