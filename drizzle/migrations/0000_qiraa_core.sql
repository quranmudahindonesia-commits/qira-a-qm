
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  trial_ends_at timestamptz NOT NULL DEFAULT (now() + interval '3 days'),
  pro_ends_at timestamptz,
  pro_plan text,
  daily_streak integer NOT NULL DEFAULT 0,
  last_active_date date,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (name) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles select own" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "profiles update own" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'name', NEW.raw_user_meta_data->>'full_name', split_part(COALESCE(NEW.email,''), '@', 1)))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.membership_status(_uid uuid) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE
    WHEN p.pro_ends_at IS NOT NULL AND p.pro_ends_at > now() THEN 'pro_active'
    WHEN p.trial_ends_at > now() THEN 'trial_active'
    ELSE 'trial_expired' END
  FROM public.profiles p WHERE p.id = _uid
$$;
CREATE OR REPLACE FUNCTION public.has_access() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(public.membership_status(auth.uid()) IN ('trial_active','pro_active'), false)
$$;
CREATE OR REPLACE FUNCTION public.is_pro() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(public.membership_status(auth.uid()) = 'pro_active', false)
$$;

CREATE TABLE public.user_tahsin_progress (
  user_id uuid NOT NULL DEFAULT auth.uid(),
  lesson_id text NOT NULL,
  status text NOT NULL DEFAULT 'in_progress',
  best_ai_score integer,
  attempts_count integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, lesson_id)
);
GRANT SELECT, INSERT, UPDATE ON public.user_tahsin_progress TO authenticated;
GRANT ALL ON public.user_tahsin_progress TO service_role;
ALTER TABLE public.user_tahsin_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tahsin select own" ON public.user_tahsin_progress FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "tahsin insert own" ON public.user_tahsin_progress FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND public.has_access());
CREATE POLICY "tahsin update own" ON public.user_tahsin_progress FOR UPDATE TO authenticated USING (user_id = auth.uid() AND public.has_access()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.user_hafalan_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  surah_id integer NOT NULL,
  ayah_start integer NOT NULL,
  ayah_end integer NOT NULL,
  mastery_level integer NOT NULL DEFAULT 0,
  next_review_at date,
  last_reviewed_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, surah_id, ayah_start, ayah_end)
);
CREATE INDEX user_hafalan_user_idx ON public.user_hafalan_progress (user_id, next_review_at);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_hafalan_progress TO authenticated;
GRANT ALL ON public.user_hafalan_progress TO service_role;
ALTER TABLE public.user_hafalan_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "hafalan select own" ON public.user_hafalan_progress FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "hafalan insert own" ON public.user_hafalan_progress FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND public.has_access());
CREATE POLICY "hafalan update own" ON public.user_hafalan_progress FOR UPDATE TO authenticated USING (user_id = auth.uid() AND public.has_access()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "hafalan delete own" ON public.user_hafalan_progress FOR DELETE TO authenticated USING (user_id = auth.uid() AND public.has_access());

CREATE TABLE public.mushaf_bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  page_number integer NOT NULL,
  surah_id integer NOT NULL,
  ayah_number integer NOT NULL,
  highlight_color text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, surah_id, ayah_number)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mushaf_bookmarks TO authenticated;
GRANT ALL ON public.mushaf_bookmarks TO service_role;
ALTER TABLE public.mushaf_bookmarks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "bookmarks select own" ON public.mushaf_bookmarks FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "bookmarks insert own" ON public.mushaf_bookmarks FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND public.has_access());
CREATE POLICY "bookmarks update own" ON public.mushaf_bookmarks FOR UPDATE TO authenticated USING (user_id = auth.uid() AND public.has_access()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "bookmarks delete own" ON public.mushaf_bookmarks FOR DELETE TO authenticated USING (user_id = auth.uid() AND public.has_access());

CREATE TABLE public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  activity_type text NOT NULL,
  duration_sec integer NOT NULL DEFAULT 0,
  score integer,
  ayah_count integer NOT NULL DEFAULT 0,
  lesson_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX activity_logs_user_idx ON public.activity_logs (user_id, created_at DESC);
GRANT SELECT ON public.activity_logs TO authenticated;
GRANT ALL ON public.activity_logs TO service_role;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "logs select own" ON public.activity_logs FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.log_activity(_type text, _duration integer DEFAULT 0, _score integer DEFAULT NULL, _ayah integer DEFAULT 0, _lesson text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE today date := (now() AT TIME ZONE 'Asia/Jakarta')::date; last date;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_access() THEN RAISE EXCEPTION 'Akses terkunci'; END IF;
  IF _type NOT IN ('tahsin','mushaf','tahfidz','video') THEN RAISE EXCEPTION 'Jenis aktivitas tidak dikenal'; END IF;
  INSERT INTO public.activity_logs (user_id, activity_type, duration_sec, score, ayah_count, lesson_id)
  VALUES (auth.uid(), _type, GREATEST(0, LEAST(COALESCE(_duration,0), 14400)), CASE WHEN _score IS NULL THEN NULL ELSE GREATEST(0, LEAST(_score,100)) END, GREATEST(0, COALESCE(_ayah,0)), _lesson);
  SELECT last_active_date INTO last FROM public.profiles WHERE id = auth.uid();
  IF last IS DISTINCT FROM today THEN
    UPDATE public.profiles SET last_active_date = today,
      daily_streak = CASE WHEN last = today - 1 THEN daily_streak + 1 ELSE 1 END
    WHERE id = auth.uid();
  END IF;
END $$;

CREATE TABLE public.video_courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL,
  description text NOT NULL DEFAULT '',
  order_index integer NOT NULL DEFAULT 0
);
CREATE TABLE public.video_lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.video_courses(id) ON DELETE CASCADE,
  title text NOT NULL,
  duration_sec integer NOT NULL DEFAULT 0,
  is_pro_only boolean NOT NULL DEFAULT true,
  notes text NOT NULL DEFAULT '',
  chapters jsonb NOT NULL DEFAULT '[]'::jsonb,
  order_index integer NOT NULL DEFAULT 0
);
CREATE INDEX video_lessons_course_idx ON public.video_lessons (course_id);
CREATE TABLE public.video_lesson_media (
  lesson_id uuid PRIMARY KEY REFERENCES public.video_lessons(id) ON DELETE CASCADE,
  video_url text NOT NULL
);
GRANT SELECT ON public.video_courses, public.video_lessons, public.video_lesson_media TO authenticated;
GRANT ALL ON public.video_courses, public.video_lessons, public.video_lesson_media TO service_role;
ALTER TABLE public.video_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.video_lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.video_lesson_media ENABLE ROW LEVEL SECURITY;
CREATE POLICY "courses readable" ON public.video_courses FOR SELECT TO authenticated USING (true);
CREATE POLICY "lessons readable" ON public.video_lessons FOR SELECT TO authenticated USING (true);
CREATE POLICY "media pro only" ON public.video_lesson_media FOR SELECT TO authenticated USING (public.is_pro());

CREATE TABLE public.user_video_progress (
  user_id uuid NOT NULL DEFAULT auth.uid(),
  video_lesson_id uuid NOT NULL REFERENCES public.video_lessons(id) ON DELETE CASCADE,
  watched_seconds integer NOT NULL DEFAULT 0,
  is_completed boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, video_lesson_id)
);
CREATE INDEX user_video_progress_lesson_idx ON public.user_video_progress (video_lesson_id);
GRANT SELECT, INSERT, UPDATE ON public.user_video_progress TO authenticated;
GRANT ALL ON public.user_video_progress TO service_role;
ALTER TABLE public.user_video_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "vprog select own" ON public.user_video_progress FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "vprog insert pro" ON public.user_video_progress FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND public.is_pro());
CREATE POLICY "vprog update pro" ON public.user_video_progress FOR UPDATE TO authenticated USING (user_id = auth.uid() AND public.is_pro()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.vouchers (
  code text PRIMARY KEY,
  days integer NOT NULL,
  max_uses integer NOT NULL DEFAULT 100,
  used_count integer NOT NULL DEFAULT 0
);
CREATE TABLE public.voucher_redemptions (
  code text NOT NULL REFERENCES public.vouchers(code) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (code, user_id)
);
GRANT ALL ON public.vouchers, public.voucher_redemptions TO service_role;
ALTER TABLE public.vouchers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voucher_redemptions ENABLE ROW LEVEL SECURITY;
INSERT INTO public.vouchers (code, days, max_uses) VALUES ('QIRAAPRO', 30, 100);

CREATE OR REPLACE FUNCTION public.activate_pro(_plan text, _voucher text DEFAULT NULL)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d integer; v public.vouchers%ROWTYPE; code_n text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Harus masuk terlebih dahulu'; END IF;
  IF _voucher IS NOT NULL AND btrim(_voucher) <> '' THEN
    code_n := upper(btrim(_voucher));
    SELECT * INTO v FROM public.vouchers WHERE code = code_n FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Kode voucher tidak valid'; END IF;
    IF v.used_count >= v.max_uses THEN RAISE EXCEPTION 'Kuota voucher sudah habis'; END IF;
    IF EXISTS (SELECT 1 FROM public.voucher_redemptions WHERE code = code_n AND user_id = auth.uid()) THEN RAISE EXCEPTION 'Voucher sudah pernah Anda gunakan'; END IF;
    INSERT INTO public.voucher_redemptions (code, user_id) VALUES (code_n, auth.uid());
    UPDATE public.vouchers SET used_count = used_count + 1 WHERE code = code_n;
    d := v.days; _plan := 'voucher';
  ELSIF _plan = 'bulanan' THEN d := 30;
  ELSIF _plan = 'tahunan' THEN d := 365;
  ELSE RAISE EXCEPTION 'Paket tidak dikenal';
  END IF;
  UPDATE public.profiles SET pro_plan = _plan,
    pro_ends_at = GREATEST(now(), COALESCE(pro_ends_at, now())) + make_interval(days => d)
  WHERE id = auth.uid();
  RETURN public.membership_status(auth.uid());
END $$;

CREATE OR REPLACE FUNCTION public.simulate_membership(_state text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Harus masuk terlebih dahulu'; END IF;
  IF _state = 'trial_expired' THEN
    UPDATE public.profiles SET trial_ends_at = now() - interval '1 minute', pro_ends_at = NULL, pro_plan = NULL WHERE id = auth.uid();
  ELSE RAISE EXCEPTION 'Status simulasi tidak dikenal';
  END IF;
  RETURN public.membership_status(auth.uid());
END $$;

REVOKE EXECUTE ON FUNCTION public.activate_pro(text, text), public.simulate_membership(text), public.log_activity(text, integer, integer, integer, text), public.membership_status(uuid), public.has_access(), public.is_pro(), public.handle_new_user() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.activate_pro(text, text), public.simulate_membership(text), public.log_activity(text, integer, integer, integer, text), public.has_access(), public.is_pro() TO authenticated;

WITH c AS (
  INSERT INTO public.video_courses (title, category, description, order_index) VALUES
  ('Fundamental Makharijul Huruf', 'Tahsin', 'Mengenal lima tempat keluar huruf beserta cara melatihnya.', 1),
  ('Bedah Sifatul Huruf', 'Tajwid', 'Memahami karakter bunyi tiap huruf: sifat berlawanan dan sifat khusus.', 2),
  ('Klinik Kesalahan Umum Bacaan', 'Tahsin', 'Membedah kesalahan yang paling sering terjadi dan cara memperbaikinya.', 3),
  ('Strategi Hafalan Mandiri', 'Tahfidz', 'Teknik menghafal, mengulang, dan menjaga hafalan secara mandiri.', 4)
  RETURNING id, order_index
)
INSERT INTO public.video_lessons (course_id, title, order_index, notes)
SELECT c.id, l.title, l.ord, l.notes FROM c JOIN (VALUES
  (1, 1, 'Pengantar: 5 kelompok makhraj', 'Rujukan modul My Tahsin hlm. 3.'),
  (1, 2, 'Al-Jauf dan Al-Halq', 'Rujukan modul My Tahsin hlm. 5–21.'),
  (1, 3, 'Al-Lisan: 18 huruf lidah', 'Rujukan modul My Tahsin hlm. 22–58.'),
  (1, 4, 'Asy-Syafatan dan Al-Khaisyum', 'Rujukan modul My Tahsin hlm. 59–69.'),
  (2, 1, 'Sifat yang memiliki lawan', 'Rujukan modul My Tahsin hlm. 4.'),
  (2, 2, 'Sifat khusus: Qolqolah, Shofir, Lin', 'Rujukan modul My Tahsin hlm. 4.'),
  (2, 3, 'Membaca tabel rangkuman 28 huruf', 'Rujukan modul My Tahsin hlm. 70.'),
  (3, 1, 'Huruf tebal yang dibaca menyerupai "O"', 'Lihat bagian Kesalahan pada huruf Qaf, Kha, Dhad, Tha, Shad, Dzha.'),
  (3, 2, 'Pantulan yang tidak pada tempatnya', 'Lihat bagian Kesalahan pada huruf Nun, Ra, Lam, Kaf, Ta.'),
  (3, 3, 'Huruf yang sering tertukar', 'Contoh: Ha Besar–Ha Kecil, Tsa–Sin, Dzal–Zay.'),
  (4, 1, 'Menyusun target hafalan', ''),
  (4, 2, 'Teknik sembunyikan ayat bertahap', ''),
  (4, 3, 'Jadwal muraja''ah H+1, H+3, H+7', '')
) AS l(course_ord, ord, title, notes) ON l.course_ord = c.order_index;
