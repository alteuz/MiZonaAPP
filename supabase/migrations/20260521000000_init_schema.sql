-- Enable PostGIS extension
CREATE EXTENSION IF NOT EXISTS postgis;

-- 1. Create public.users table (linked to auth.users)
CREATE TABLE public.users (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  screen_name VARCHAR(100) NOT NULL,
  avatar_url TEXT,
  reports_count INT DEFAULT 0 NOT NULL,
  is_admin BOOLEAN DEFAULT false NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on users
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- 2. Create public.zones table (GeoJSON Polygons)
CREATE TABLE public.zones (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  risk_level VARCHAR(30) CHECK (risk_level IN ('safe', 'caution', 'danger', 'tourist')),
  geometry geometry(Polygon, 4326) NOT NULL,
  votes_count_safe INT DEFAULT 0 NOT NULL,
  votes_count_unsafe INT DEFAULT 0 NOT NULL,
  reports_count INT DEFAULT 0 NOT NULL,
  city VARCHAR(100) NOT NULL DEFAULT 'Bogotá', -- Prepared for multi-city
  status VARCHAR(30) CHECK (status IN ('pending', 'active', 'rejected')) DEFAULT 'active' NOT NULL,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  activation_threshold INT DEFAULT 10 NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb NOT NULL,   -- Prepared for future AI integration
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Index the geometry column for spatial queries
CREATE INDEX zones_geom_idx ON public.zones USING GIST (geometry);

-- Enable RLS on zones
ALTER TABLE public.zones ENABLE ROW LEVEL SECURITY;

-- 3. Create public.reports table (GeoJSON Points)
CREATE TABLE public.reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  zone_id UUID REFERENCES public.zones(id) ON DELETE SET NULL,
  title VARCHAR(150) NOT NULL DEFAULT 'Reporte de incidente',
  incident_type VARCHAR(50) NOT NULL, -- 'Robo/Hurto', 'Vandalismo', 'Iluminación deficiente', 'Presencia sospechosa', 'Accidente', 'Otro'
  description TEXT,
  photo_url TEXT,
  location geometry(Point, 4326), -- Optional geo coordinates, falls back to zone center
  status VARCHAR(30) CHECK (status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending' NOT NULL,
  upvotes INT DEFAULT 0 NOT NULL,
  downvotes INT DEFAULT 0 NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Index the location column for proximity queries
CREATE INDEX reports_location_idx ON public.reports USING GIST (location);

-- Enable RLS on reports
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- 4. Create public.votes table (One vote per user per zone)
CREATE TABLE public.votes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  zone_id UUID REFERENCES public.zones(id) ON DELETE CASCADE NOT NULL,
  vote_type VARCHAR(10) CHECK (vote_type IN ('safe', 'unsafe')) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE (user_id, zone_id)
);

-- Enable RLS on votes
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;

-- 5. Create public.places table (GeoJSON Points for Tourist/Sponsored Places)
CREATE TABLE public.places (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  category VARCHAR(50) CHECK (category IN ('Restaurante', 'Hotel', 'Museo', 'Parque', 'Entretenimiento', 'Transporte', 'Comercio', 'Otro')) NOT NULL,
  location geometry(Point, 4326) NOT NULL,
  photos TEXT[] DEFAULT '{}' NOT NULL,
  schedule TEXT,
  place_type VARCHAR(30) CHECK (place_type IN ('tourist', 'sponsored')) NOT NULL,
  is_active BOOLEAN DEFAULT true NOT NULL,
  zone_id UUID REFERENCES public.zones(id) ON DELETE SET NULL,
  city VARCHAR(100) NOT NULL DEFAULT 'Bogotá', -- Prepared for multi-city
  google_place_id VARCHAR(255),
  rating NUMERIC(3,2),
  total_ratings INT DEFAULT 0 NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Index the location column
CREATE INDEX places_location_idx ON public.places USING GIST (location);

-- Enable RLS on places
ALTER TABLE public.places ENABLE ROW LEVEL SECURITY;

-- 6. Create public.report_verifications table (Community safety validation)
CREATE TABLE public.report_verifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  report_id UUID REFERENCES public.reports(id) ON DELETE CASCADE NOT NULL,
  verdict VARCHAR(10) CHECK (verdict IN ('up', 'down')) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE (user_id, report_id)
);

-- Enable RLS on report_verifications
ALTER TABLE public.report_verifications ENABLE ROW LEVEL SECURITY;


--------------------------------------------------------------------------------
-- TRIGGERS & FUNCTIONS
--------------------------------------------------------------------------------

-- 1. Auto Profile Creation on Auth Signup (Handles Google metadata as well)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, screen_name, avatar_url, is_admin)
  VALUES (
    new.id,
    COALESCE(
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'screen_name',
      split_part(new.email, '@', 1)
    ),
    COALESCE(
      new.raw_user_meta_data->>'avatar_url',
      new.raw_user_meta_data->>'picture'
    ),
    COALESCE((new.raw_user_meta_data->>'is_admin')::boolean, false)
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Anti-Spam Trigger (Max 10 reports in 24 hours per user)
CREATE OR REPLACE FUNCTION public.check_report_limit()
RETURNS TRIGGER AS $$
DECLARE
  report_count INT;
BEGIN
  -- Bypass check for admins if they create reports directly
  IF EXISTS (SELECT 1 FROM public.users WHERE id = NEW.user_id AND is_admin = true) THEN
    RETURN NEW;
  END IF;

  SELECT COUNT(*)
  INTO report_count
  FROM public.reports
  WHERE user_id = NEW.user_id
    AND created_at > NOW() - INTERVAL '24 hours';
     
  IF report_count >= 10 THEN
    RAISE EXCEPTION 'Límite de reportes excedido. Máximo 10 reportes cada 24 horas.';
  END IF;
   
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER before_report_inserted
  BEFORE INSERT ON public.reports
  FOR EACH ROW EXECUTE FUNCTION public.check_report_limit();

-- 3. Automatic verification updater for report counts
CREATE OR REPLACE FUNCTION public.update_report_verification_counts()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.verdict = 'up' THEN
      UPDATE public.reports SET upvotes = upvotes + 1 WHERE id = NEW.report_id;
    ELSIF NEW.verdict = 'down' THEN
      UPDATE public.reports SET downvotes = downvotes + 1 WHERE id = NEW.report_id;
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.verdict = NEW.verdict THEN
      RETURN NEW;
    END IF;
    
    IF NEW.verdict = 'up' THEN
      UPDATE public.reports SET upvotes = upvotes + 1, downvotes = GREATEST(0, downvotes - 1) WHERE id = NEW.report_id;
    ELSIF NEW.verdict = 'down' THEN
      UPDATE public.reports SET downvotes = downvotes + 1, upvotes = GREATEST(0, upvotes - 1) WHERE id = NEW.report_id;
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.verdict = 'up' THEN
      UPDATE public.reports SET upvotes = GREATEST(0, upvotes - 1) WHERE id = OLD.report_id;
    ELSIF OLD.verdict = 'down' THEN
      UPDATE public.reports SET downvotes = GREATEST(0, downvotes - 1) WHERE id = OLD.report_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_report_verification_changes
  AFTER INSERT OR UPDATE OR DELETE ON public.report_verifications
  FOR EACH ROW EXECUTE FUNCTION public.update_report_verification_counts();


--------------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS) POLICIES
--------------------------------------------------------------------------------

-- Helper function to check if a user is an admin
CREATE OR REPLACE FUNCTION public.is_admin(user_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.users
    WHERE id = user_uuid AND is_admin = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Users table policies
CREATE POLICY "Users are readable by anyone authenticated"
  ON public.users FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Users can update their own profile"
  ON public.users FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Zones table policies
CREATE POLICY "Zones are readable by anyone (including anonymous)"
  ON public.zones FOR SELECT
  ALL TO public
  USING (true);

CREATE POLICY "Authenticated users can propose zones"
  ON public.zones FOR INSERT
  WITH CHECK (
    auth.role() = 'authenticated' AND 
    (
      (NOT public.is_admin(auth.uid()) AND status = 'pending' AND created_by = auth.uid()) OR
      (public.is_admin(auth.uid()))
    )
  );

CREATE POLICY "Admins can update zones"
  ON public.zones FOR UPDATE
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Admins can delete zones"
  ON public.zones FOR DELETE
  USING (public.is_admin(auth.uid()));

-- Reports table policies
CREATE POLICY "Reports are readable by anyone (including anonymous)"
  ON public.reports FOR SELECT
  ALL TO public
  USING (true);

CREATE POLICY "Users can create their own reports"
  ON public.reports FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Only admins can update or delete reports"
  ON public.reports FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Votes table policies
CREATE POLICY "Votes are readable by anyone authenticated"
  ON public.votes FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Users can insert their own votes"
  ON public.votes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own votes"
  ON public.votes FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own votes"
  ON public.votes FOR DELETE
  USING (auth.uid() = user_id);

-- Places table policies
CREATE POLICY "Places are readable by anyone (including anonymous)"
  ON public.places FOR SELECT
  ALL TO public
  USING (true);

CREATE POLICY "Only admins can modify places"
  ON public.places FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Report verifications policies
CREATE POLICY "Verifications are readable by anyone (including anonymous)"
  ON public.report_verifications FOR SELECT
  ALL TO public
  USING (true);

CREATE POLICY "Users can insert their own verifications"
  ON public.report_verifications FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own verifications"
  ON public.report_verifications FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own verifications"
  ON public.report_verifications FOR DELETE
  USING (auth.uid() = user_id);

-- 4. Automatic zone vote updater and activation
CREATE OR REPLACE FUNCTION public.update_zone_vote_counts_and_activate()
RETURNS TRIGGER AS $$
DECLARE
  total_votes INT;
  safe_count INT;
  unsafe_count INT;
  v_threshold INT;
  v_status VARCHAR(30);
  new_risk_level VARCHAR(30);
  target_zone_id UUID;
BEGIN
  -- Determine which zone we need to update
  IF TG_OP = 'DELETE' THEN
    target_zone_id := OLD.zone_id;
  ELSE
    target_zone_id := NEW.zone_id;
  END IF;

  -- Recalculate counts
  SELECT 
    COUNT(CASE WHEN vote_type = 'safe' THEN 1 END),
    COUNT(CASE WHEN vote_type = 'unsafe' THEN 1 END)
  INTO 
    safe_count,
    unsafe_count
  FROM public.votes
  WHERE zone_id = target_zone_id;

  -- Get current status and threshold
  SELECT status, activation_threshold 
  INTO v_status, v_threshold
  FROM public.zones
  WHERE id = target_zone_id;

  total_votes := safe_count + unsafe_count;

  -- If total votes meets the threshold, check if we should activate a pending zone
  IF v_status = 'pending' AND total_votes >= v_threshold THEN
    v_status := 'active';
  END IF;

  -- If active, determine risk level dynamically
  IF v_status = 'active' THEN
    IF total_votes = 0 THEN
      new_risk_level := 'caution';
    ELSIF (safe_count::float / total_votes::float) >= 0.70 THEN
      new_risk_level := 'safe';
    ELSIF (unsafe_count::float / total_votes::float) >= 0.70 THEN
      new_risk_level := 'danger';
    ELSE
      new_risk_level := 'caution';
    END IF;
  ELSE
    new_risk_level := NULL;
  END IF;

  UPDATE public.zones
  SET 
    votes_count_safe = safe_count,
    votes_count_unsafe = unsafe_count,
    status = v_status,
    risk_level = COALESCE(new_risk_level, risk_level),
    updated_at = timezone('utc'::text, now())
  WHERE id = target_zone_id;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_zone_vote_changes
  AFTER INSERT OR UPDATE OR DELETE ON public.votes
  FOR EACH ROW EXECUTE FUNCTION public.update_zone_vote_counts_and_activate();
