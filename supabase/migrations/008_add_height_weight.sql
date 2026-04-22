-- Migration 008: Add height and weight to patient_profiles

ALTER TABLE public.patient_profiles
  ADD COLUMN IF NOT EXISTS height_cm NUMERIC(5,1),
  ADD COLUMN IF NOT EXISTS weight_kg NUMERIC(5,1);
