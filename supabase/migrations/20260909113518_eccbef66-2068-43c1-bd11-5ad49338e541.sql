
-- ============ roles ============
CREATE TYPE public.app_role AS ENUM ('admin', 'agent');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin');
$$;

CREATE POLICY "own roles readable" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());

-- ============ admins ============
CREATE TABLE public.admins (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text,
  phone text,
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  notifications_enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.admins TO authenticated;
GRANT ALL ON public.admins TO service_role;
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins read" ON public.admins FOR SELECT TO authenticated USING (id = auth.uid() OR public.is_admin());
CREATE POLICY "admins update self" ON public.admins FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- first signup becomes admin
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE existing int;
BEGIN
  INSERT INTO public.admins (id, email, full_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name')
  ON CONFLICT (id) DO NOTHING;

  SELECT count(*) INTO existing FROM public.user_roles WHERE role = 'admin';
  IF existing = 0 THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- ============ calls ============
CREATE TABLE public.calls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_call_id text UNIQUE,
  provider text,
  caller_phone text NOT NULL,
  caller_name text,
  to_number text,
  start_time timestamptz NOT NULL DEFAULT now(),
  end_time timestamptz,
  duration integer NOT NULL DEFAULT 0,
  routing_type text NOT NULL DEFAULT 'ai',
  language text NOT NULL DEFAULT 'hi',
  status text NOT NULL DEFAULT 'in_progress',
  outcome text,
  summary text,
  recording_url text,
  lead_captured boolean NOT NULL DEFAULT false,
  follow_up_required boolean NOT NULL DEFAULT false,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_calls_phone ON public.calls (caller_phone);
CREATE INDEX idx_calls_created_at ON public.calls (created_at DESC);
CREATE INDEX idx_calls_status ON public.calls (status);
CREATE INDEX idx_calls_routing ON public.calls (routing_type);
CREATE TRIGGER calls_touch BEFORE UPDATE ON public.calls FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
GRANT SELECT, INSERT, UPDATE, DELETE ON public.calls TO authenticated;
GRANT ALL ON public.calls TO service_role;
ALTER TABLE public.calls ENABLE ROW LEVEL SECURITY;
CREATE POLICY "calls admin all" ON public.calls FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ============ call_transcripts ============
CREATE TABLE public.call_transcripts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  call_id uuid NOT NULL REFERENCES public.calls(id) ON DELETE CASCADE,
  speaker text NOT NULL,
  text text NOT NULL,
  "timestamp" timestamptz NOT NULL DEFAULT now(),
  language text NOT NULL DEFAULT 'hi',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_transcripts_call_id ON public.call_transcripts (call_id, "timestamp");
GRANT SELECT, INSERT, UPDATE, DELETE ON public.call_transcripts TO authenticated;
GRANT ALL ON public.call_transcripts TO service_role;
ALTER TABLE public.call_transcripts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "transcripts admin all" ON public.call_transcripts FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ============ leads ============
CREATE TABLE public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  call_id uuid REFERENCES public.calls(id) ON DELETE SET NULL,
  name text,
  phone text NOT NULL,
  business_name text,
  business_category text,
  location text,
  advertising_requirement text,
  budget text,
  preferred_callback_time text,
  source text NOT NULL DEFAULT 'ai_call',
  status text NOT NULL DEFAULT 'new',
  assigned_to text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_leads_phone ON public.leads (phone);
CREATE INDEX idx_leads_status ON public.leads (status);
CREATE INDEX idx_leads_created_at ON public.leads (created_at DESC);
CREATE TRIGGER leads_touch BEFORE UPDATE ON public.leads FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
GRANT SELECT, INSERT, UPDATE, DELETE ON public.leads TO authenticated;
GRANT ALL ON public.leads TO service_role;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "leads admin all" ON public.leads FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ============ follow_ups ============
CREATE TABLE public.follow_ups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid REFERENCES public.leads(id) ON DELETE CASCADE,
  call_id uuid REFERENCES public.calls(id) ON DELETE SET NULL,
  customer_name text,
  phone text NOT NULL,
  business_name text,
  callback_date date,
  callback_time text,
  status text NOT NULL DEFAULT 'pending',
  assigned_to text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_follow_ups_status ON public.follow_ups (status);
CREATE INDEX idx_follow_ups_phone ON public.follow_ups (phone);
CREATE INDEX idx_follow_ups_created_at ON public.follow_ups (created_at DESC);
CREATE TRIGGER follow_ups_touch BEFORE UPDATE ON public.follow_ups FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
GRANT SELECT, INSERT, UPDATE, DELETE ON public.follow_ups TO authenticated;
GRANT ALL ON public.follow_ups TO service_role;
ALTER TABLE public.follow_ups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "follow_ups admin all" ON public.follow_ups FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ============ ai_settings ============
CREATE TABLE public.ai_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enabled boolean NOT NULL DEFAULT true,
  ai_name text NOT NULL DEFAULT 'SmartAds AI Assistant',
  primary_language text NOT NULL DEFAULT 'hi',
  supported_languages text[] NOT NULL DEFAULT ARRAY['hi','hinglish','en'],
  greeting text NOT NULL DEFAULT 'नमस्ते, SmartAds में आपका स्वागत है। अभी हमारी टीम उपलब्ध नहीं है, लेकिन मैं आपकी सहायता कर सकता हूँ। आप किस बारे में जानकारी चाहते हैं?',
  personality text NOT NULL DEFAULT 'Professional, friendly, calm, natural, helpful and concise.',
  max_call_duration integer NOT NULL DEFAULT 600,
  human_transfer_enabled boolean NOT NULL DEFAULT false,
  human_transfer_number text,
  callback_enabled boolean NOT NULL DEFAULT true,
  lead_collection_enabled boolean NOT NULL DEFAULT true,
  recording_enabled boolean NOT NULL DEFAULT false,
  transcript_enabled boolean NOT NULL DEFAULT true,
  response_length text NOT NULL DEFAULT 'short',
  llm_model text NOT NULL DEFAULT 'google/gemini-3.8-flash',
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER ai_settings_touch BEFORE UPDATE ON public.ai_settings FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_settings TO authenticated;
GRANT ALL ON public.ai_settings TO service_role;
ALTER TABLE public.ai_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ai_settings admin all" ON public.ai_settings FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
INSERT INTO public.ai_settings (id) VALUES (gen_random_uuid());

-- ============ business_information ============
CREATE TABLE public.business_information (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_description text NOT NULL DEFAULT '',
  services text NOT NULL DEFAULT '',
  advertising_solutions text NOT NULL DEFAULT '',
  packages text NOT NULL DEFAULT '',
  pricing text NOT NULL DEFAULT '',
  faqs text NOT NULL DEFAULT '',
  policies text NOT NULL DEFAULT '',
  contact_information text NOT NULL DEFAULT '',
  working_process text NOT NULL DEFAULT '',
  important_instructions text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER business_information_touch BEFORE UPDATE ON public.business_information FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
GRANT SELECT, INSERT, UPDATE, DELETE ON public.business_information TO authenticated;
GRANT ALL ON public.business_information TO service_role;
ALTER TABLE public.business_information ENABLE ROW LEVEL SECURITY;
CREATE POLICY "business_information admin all" ON public.business_information FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
INSERT INTO public.business_information (id) VALUES (gen_random_uuid());

-- ============ working_hours ============
CREATE TABLE public.working_hours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  day_of_week integer NOT NULL UNIQUE CHECK (day_of_week BETWEEN 0 AND 6),
  is_open boolean NOT NULL DEFAULT true,
  open_time time NOT NULL DEFAULT '09:00',
  close_time time NOT NULL DEFAULT '18:00',
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  ai_after_hours_enabled boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER working_hours_touch BEFORE UPDATE ON public.working_hours FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
GRANT SELECT, INSERT, UPDATE, DELETE ON public.working_hours TO authenticated;
GRANT ALL ON public.working_hours TO service_role;
ALTER TABLE public.working_hours ENABLE ROW LEVEL SECURITY;
CREATE POLICY "working_hours admin all" ON public.working_hours FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
INSERT INTO public.working_hours (day_of_week, is_open, open_time, close_time) VALUES
  (0, false, '09:00', '18:00'),
  (1, true, '09:00', '18:00'),
  (2, true, '09:00', '18:00'),
  (3, true, '09:00', '18:00'),
  (4, true, '09:00', '18:00'),
  (5, true, '09:00', '18:00'),
  (6, true, '09:00', '18:00');

-- ============ holidays ============
CREATE TABLE public.holidays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  holiday_date date NOT NULL,
  ai_enabled boolean NOT NULL DEFAULT true,
  human_unavailable boolean NOT NULL DEFAULT true,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX idx_holidays_date ON public.holidays (holiday_date);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.holidays TO authenticated;
GRANT ALL ON public.holidays TO service_role;
ALTER TABLE public.holidays ENABLE ROW LEVEL SECURITY;
CREATE POLICY "holidays admin all" ON public.holidays FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ============ phone_numbers ============
CREATE TABLE public.phone_numbers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_number text NOT NULL UNIQUE,
  label text,
  provider text NOT NULL DEFAULT 'unconfigured',
  is_active boolean NOT NULL DEFAULT true,
  ai_routing_enabled boolean NOT NULL DEFAULT true,
  connection_status text NOT NULL DEFAULT 'not_connected',
  webhook_status text NOT NULL DEFAULT 'not_configured',
  webhook_url text,
  last_call_at timestamptz,
  last_webhook_at timestamptz,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_phone_numbers_phone ON public.phone_numbers (phone_number);
CREATE TRIGGER phone_numbers_touch BEFORE UPDATE ON public.phone_numbers FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
GRANT SELECT, INSERT, UPDATE, DELETE ON public.phone_numbers TO authenticated;
GRANT ALL ON public.phone_numbers TO service_role;
ALTER TABLE public.phone_numbers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "phone_numbers admin all" ON public.phone_numbers FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ============ call_outcomes ============
CREATE TABLE public.call_outcomes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  label text NOT NULL,
  description text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.call_outcomes TO authenticated;
GRANT ALL ON public.call_outcomes TO service_role;
ALTER TABLE public.call_outcomes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "call_outcomes admin all" ON public.call_outcomes FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
INSERT INTO public.call_outcomes (code, label, description) VALUES
  ('lead_captured','Lead Captured','Caller shared business details and a lead was saved'),
  ('information_provided','Information Provided','Caller only needed information'),
  ('callback_requested','Callback Requested','Caller asked the team to call back'),
  ('human_requested','Human Requested','Caller asked to speak to the team'),
  ('not_interested','Not Interested','Caller was not interested'),
  ('caller_disconnected','Caller Disconnected','Call ended before completion'),
  ('spam','Spam / Wrong Number','Irrelevant call'),
  ('technical_failure','Technical Failure','Call could not be handled due to an error');
