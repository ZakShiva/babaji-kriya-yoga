# BABAJI'S KRIYA YOGA — THE APP
## Complete Architecture & Implementation Guide

**Version:** 1.0  
**Date:** 2026-03-27  
**Author:** Claude (Anthropic) + The One (ZakShiva)  
**Status:** Ready for development

---

## TABLE OF CONTENTS

1. [Executive Summary](#executive-summary)
2. [Project Vision](#project-vision)
3. [Technology Stack](#technology-stack)
4. [Database Schema](#database-schema)
5. [Features Specification](#features-specification)
6. [Wireframes (11 Screens)](#wireframes-11-screens)
7. [User Roles & Permissions](#user-roles--permissions)
8. [AI Integration](#ai-integration)
9. [Content Strategy](#content-strategy)
10. [Development Roadmap](#development-roadmap)
11. [Cost Structure](#cost-structure)
12. [Setup Checklist](#setup-checklist)
13. [Next Actions](#next-actions)

---

## EXECUTIVE SUMMARY

**Babaji's Kriya Yoga — The App** is a spiritual community platform for global Kriya Yoga practitioners combining personal practice tracking (sadhana, mala counter), educational content (RAG-powered library), community features (blog, events), and a structured 3-level initiation system managed by authorized teachers (Acharyas).

**Key differentiators:**
- Progressive 3-level initiation system (Student → L1 → L2 → L3)
- Mala counter with traditional milestones (108/1008/10008/100008)
- AI Assistant with knowledge scope filtered by initiation level
- Anonymous community aggregate sadhana stats
- Multi-language auto-translation (7 languages)
- Privacy-first private mantra support (RLS-enforced)

**Target users:**
- Kriya Yoga students (global, multi-language)
- Acharyas (initiation conferment, event organization)
- Teachers (Kriya Hatha Yoga instructors)
- Admin (content management, user oversight)

**Timeline:** 6-8 weeks MVP → 2-3 weeks content population → ongoing polish

**Infrastructure:** Supabase Pro (€45/mese, 3 projects shared with Kriyasthenics + Tokine)

---

## PROJECT VISION

### Core Purpose

To create a **unified digital home** for the global Babaji Kriya Yoga community that:

1. **Supports daily practice** — structured sadhana tracking, mala counter, guided sessions
2. **Preserves tradition** — 3-level initiation system, 18 Siddha teachings, sacred calendar
3. **Enables community** — blog, events, crowdfunding, anonymous aggregate stats
4. **Provides knowledge** — RAG-powered library with initiation-level gating
5. **Respects privacy** — private mantras never visible to anyone (including admin)

### Guiding Principles

- **Tradition first** — honor the lineage and authentic transmission
- **Privacy sacred** — personal practice data is private by default
- **Community transparent** — anonymous aggregates build collective inspiration
- **Knowledge gated** — respect initiation levels for esoteric content
- **Mobile-first** — practitioners use this during morning/evening sadhana
- **Multi-language** — global sangha, 7 languages supported

---

## TECHNOLOGY STACK

### Frontend
```
Platform:     React + TypeScript (Lovable.dev)
Build:        Vite
Mobile:       Capacitor (Android + iOS)
UI Library:   shadcn/ui + Tailwind CSS
State:        React Context + hooks
Storage:      localStorage (drafts) + Supabase (persistent)
```

### Backend
```
Database:     Supabase Pro (PostgreSQL 15)
Vector DB:    pgvector (native, for RAG)
Auth:         Supabase Auth (email/password + magic link)
Storage:      Supabase Storage (avatars, photos, PDFs)
Functions:    Supabase Edge Functions (Deno)
Realtime:     Supabase Realtime (blog updates, community stats)
```

### AI & Translation
```
LLM:          OpenAI GPT-4o-mini
Embeddings:   text-embedding-3-small (1536 dimensions)
Translation:  DeepL API (7 languages: IT, EN, FR, DE, PT, HI, TA)
RAG:          pgvector native (no external service)
```

### DevOps
```
Repository:   GitHub (github.com/ZakShiva/babaji-kriya-yoga)
CI/CD:        Lovable auto-deploy + Capacitor manual builds
Monitoring:   Supabase built-in (no external APM)
Backups:      Supabase automatic daily backups
```

---

## DATABASE SCHEMA

### Core Tables

#### 1. profiles (extends auth.users)
```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Basic info
  display_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  date_of_birth DATE,
  
  -- Initiation system
  initiation_level INTEGER DEFAULT 0 CHECK (initiation_level IN (0, 1, 2, 3)),
  
  -- Role flags (cumulative)
  is_admin BOOLEAN DEFAULT FALSE,
  is_acharya BOOLEAN DEFAULT FALSE,
  is_teacher BOOLEAN DEFAULT FALSE,
  
  -- Preferences
  language TEXT DEFAULT 'en' CHECK (language IN ('it', 'en', 'fr', 'de', 'pt', 'hi', 'ta')),
  timezone TEXT DEFAULT 'UTC',
  
  -- External integrations
  patreon_tier TEXT,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Public profiles viewable by all"
  ON profiles FOR SELECT
  USING (TRUE); -- display_name, avatar_url only exposed in JOINs
```

#### 2. initiations (historical record)
```sql
CREATE TABLE initiations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  acharya_id UUID NOT NULL REFERENCES profiles(id) ON DELETE SET NULL,
  
  level INTEGER NOT NULL CHECK (level IN (1, 2, 3)),
  date DATE NOT NULL,
  location TEXT,
  
  -- Attendance tracking
  was_present BOOLEAN DEFAULT TRUE, -- FALSE = remote/absent during ceremony
  
  notes TEXT, -- Acharya's notes
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_initiations_student ON initiations(student_id);
CREATE INDEX idx_initiations_acharya ON initiations(acharya_id);

-- RLS
ALTER TABLE initiations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students can view own initiations"
  ON initiations FOR SELECT
  USING (auth.uid() = student_id);

CREATE POLICY "Acharyas can view their conferred initiations"
  ON initiations FOR SELECT
  USING (auth.uid() = acharya_id);

CREATE POLICY "Acharyas can insert initiations"
  ON initiations FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_acharya = TRUE)
  );
```

#### 3. sadhana_log (daily practice tracking)
```sql
CREATE TABLE sadhana_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  
  date DATE NOT NULL,
  session_type TEXT NOT NULL CHECK (session_type IN ('morning', 'evening')),
  
  -- Base practice (always available)
  pranayama_done BOOLEAN DEFAULT FALSE,
  dhyana_done BOOLEAN DEFAULT FALSE,
  
  -- Optional practices
  hatha_done BOOLEAN DEFAULT FALSE, -- 18 postures
  japa_done BOOLEAN DEFAULT FALSE, -- Mala
  
  -- Kriya techniques (array of IDs, gated by initiation_level)
  kriya_techniques_done INTEGER[] DEFAULT '{}',
  
  -- Duration tracking
  duration_minutes INTEGER,
  
  notes TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(user_id, date, session_type)
);

CREATE INDEX idx_sadhana_user_date ON sadhana_log(user_id, date DESC);

-- RLS
ALTER TABLE sadhana_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own sadhana"
  ON sadhana_log FOR ALL
  USING (auth.uid() = user_id);
```

#### 4. mala_log (mantra counting)
```sql
CREATE TABLE mala_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  
  mantra_name TEXT NOT NULL,
  is_private BOOLEAN DEFAULT FALSE, -- Private mantras: name hidden from everyone
  
  count INTEGER NOT NULL CHECK (count > 0),
  date TIMESTAMPTZ DEFAULT NOW(),
  
  -- Draft recovery
  is_draft BOOLEAN DEFAULT FALSE,
  draft_progress INTEGER, -- Resume incomplete mala
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_mala_user_date ON mala_log(user_id, date DESC);

-- RLS
ALTER TABLE mala_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own mala"
  ON mala_log FOR ALL
  USING (auth.uid() = user_id);

-- Private mantras: even aggregates exclude these
CREATE POLICY "Private mantras never exposed"
  ON mala_log FOR SELECT
  USING (
    (auth.uid() = user_id) OR 
    (is_private = FALSE)
  );
```

#### 5. mala_milestones (achievement tracking)
```sql
CREATE TABLE mala_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  
  milestone INTEGER NOT NULL CHECK (milestone IN (108, 1008, 10008, 100008)),
  mantra_name TEXT NOT NULL,
  
  achieved_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(user_id, milestone, mantra_name)
);

CREATE INDEX idx_milestones_user ON mala_milestones(user_id);

-- RLS
ALTER TABLE mala_milestones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own milestones"
  ON mala_milestones FOR SELECT
  USING (auth.uid() = user_id);
```

#### 6. kriya_techniques (144 techniques, gated by level)
```sql
CREATE TABLE kriya_techniques (
  id SERIAL PRIMARY KEY,
  
  name_original TEXT NOT NULL, -- Tamil name
  name_translated TEXT NOT NULL, -- English/Italian translation
  
  description TEXT NOT NULL,
  
  min_level INTEGER NOT NULL CHECK (min_level IN (1, 2, 3)),
  
  -- Multi-language support
  translations JSONB DEFAULT '{}', -- {it: {...}, fr: {...}, de: {...}}
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS
ALTER TABLE kriya_techniques ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Techniques visible based on initiation level"
  ON kriya_techniques FOR SELECT
  USING (
    min_level <= (
      SELECT initiation_level FROM profiles WHERE id = auth.uid()
    )
  );
```

#### 7. blog_posts (community feed)
```sql
CREATE TABLE blog_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  author_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  
  content TEXT NOT NULL,
  photo_url TEXT, -- Supabase Storage URL
  
  original_language TEXT NOT NULL,
  
  -- Auto-translation (background job)
  translations JSONB DEFAULT '{}', -- {en: "...", it: "...", fr: "..."}
  
  -- Moderation
  is_flagged BOOLEAN DEFAULT FALSE,
  flag_count INTEGER DEFAULT 0,
  is_removed BOOLEAN DEFAULT FALSE,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_blog_created ON blog_posts(created_at DESC);

-- RLS
ALTER TABLE blog_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view non-removed posts"
  ON blog_posts FOR SELECT
  USING (is_removed = FALSE);

CREATE POLICY "Authors can insert posts"
  ON blog_posts FOR INSERT
  WITH CHECK (auth.uid() = author_id);
```

#### 8. blog_likes
```sql
CREATE TABLE blog_likes (
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  post_id UUID NOT NULL REFERENCES blog_posts(id) ON DELETE CASCADE,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  PRIMARY KEY (user_id, post_id)
);

-- RLS
ALTER TABLE blog_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view likes"
  ON blog_likes FOR SELECT
  USING (TRUE);

CREATE POLICY "Users can manage own likes"
  ON blog_likes FOR ALL
  USING (auth.uid() = user_id);
```

#### 9. library_documents (books, articles, teachings)
```sql
CREATE TABLE library_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  title TEXT NOT NULL,
  author TEXT,
  content TEXT NOT NULL,
  
  category TEXT NOT NULL CHECK (
    category IN ('hatha', 'kriya_l1', 'kriya_l2', 'kriya_l3', 'siddha', 'journal', 'teaching')
  ),
  
  -- Access control
  min_initiation_level INTEGER DEFAULT 0 CHECK (min_initiation_level IN (0, 1, 2, 3)),
  is_teacher_only BOOLEAN DEFAULT FALSE,
  
  -- Multi-language
  language TEXT DEFAULT 'en',
  translations JSONB DEFAULT '{}',
  
  -- Metadata
  source_url TEXT,
  pdf_url TEXT, -- Supabase Storage
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_library_category ON library_documents(category);

-- RLS
ALTER TABLE library_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Documents visible based on initiation + teacher status"
  ON library_documents FOR SELECT
  USING (
    (min_initiation_level <= (SELECT initiation_level FROM profiles WHERE id = auth.uid()))
    AND
    (is_teacher_only = FALSE OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_teacher = TRUE))
  );
```

#### 10. library_embeddings (RAG vector search)
```sql
CREATE TABLE library_embeddings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES library_documents(id) ON DELETE CASCADE,
  
  chunk_text TEXT NOT NULL,
  chunk_index INTEGER NOT NULL,
  
  embedding VECTOR(1536) NOT NULL, -- text-embedding-3-small
  
  -- Inherit access control from parent document
  min_initiation_level INTEGER NOT NULL,
  is_teacher_only BOOLEAN NOT NULL,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_embeddings_doc ON library_embeddings(document_id);
CREATE INDEX idx_embeddings_vector ON library_embeddings 
  USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- RLS
ALTER TABLE library_embeddings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Embeddings visible based on initiation + teacher status"
  ON library_embeddings FOR SELECT
  USING (
    (min_initiation_level <= (SELECT initiation_level FROM profiles WHERE id = auth.uid()))
    AND
    (is_teacher_only = FALSE OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_teacher = TRUE))
  );
```

#### 11. liturgical_calendar (vedic dates, festivals)
```sql
CREATE TABLE liturgical_calendar (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  name TEXT NOT NULL,
  date DATE NOT NULL,
  year INTEGER NOT NULL,
  
  type TEXT NOT NULL CHECK (
    type IN ('ekadashi', 'amavasya', 'purnima', 'festival', 'eclipse', 'siddha_birthday')
  ),
  
  description TEXT,
  
  -- Multi-language
  translations JSONB DEFAULT '{}',
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_calendar_date ON liturgical_calendar(date);

-- Public read
ALTER TABLE liturgical_calendar ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Calendar visible to all"
  ON liturgical_calendar FOR SELECT
  USING (TRUE);
```

#### 12. community_events (sangha gatherings, initiations, retreats)
```sql
CREATE TABLE community_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  organizer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  
  event_date TIMESTAMPTZ NOT NULL,
  location TEXT NOT NULL,
  
  event_type TEXT NOT NULL CHECK (
    event_type IN ('initiation', 'retreat', 'pilgrimage', 'group_practice', 'teaching')
  ),
  
  -- Visibility
  language TEXT DEFAULT 'en',
  translations JSONB DEFAULT '{}',
  
  -- Contact
  contact_email TEXT,
  contact_phone TEXT,
  
  -- Moderation
  is_flagged BOOLEAN DEFAULT FALSE,
  flag_count INTEGER DEFAULT 0,
  is_removed BOOLEAN DEFAULT FALSE,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_events_date ON community_events(event_date);

-- RLS
ALTER TABLE community_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Non-removed events visible to all"
  ON community_events FOR SELECT
  USING (is_removed = FALSE);

CREATE POLICY "Acharyas can insert events"
  ON community_events FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_acharya = TRUE)
  );
```

#### 13. siddha_masters (18 Siddha teachings)
```sql
CREATE TABLE siddha_masters (
  id SERIAL PRIMARY KEY,
  
  name TEXT NOT NULL UNIQUE,
  
  bio TEXT NOT NULL,
  teachings TEXT NOT NULL,
  
  birth_date DATE,
  commemoration_date DATE,
  
  photo_url TEXT, -- Supabase Storage
  
  -- Multi-language
  translations JSONB DEFAULT '{}',
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Public read
ALTER TABLE siddha_masters ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Siddha masters visible to all"
  ON siddha_masters FOR SELECT
  USING (TRUE);
```

#### 14. crowdfunding_projects
```sql
CREATE TABLE crowdfunding_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  creator_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  
  goal_amount DECIMAL(10, 2),
  currency TEXT DEFAULT 'EUR',
  
  project_type TEXT NOT NULL CHECK (
    project_type IN ('temple', 'pilgrimage', 'book', 'technology', 'humanitarian', 'other')
  ),
  
  -- Multi-language
  translations JSONB DEFAULT '{}',
  
  -- Moderation
  is_flagged BOOLEAN DEFAULT FALSE,
  flag_count INTEGER DEFAULT 0,
  is_removed BOOLEAN DEFAULT FALSE,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS
ALTER TABLE crowdfunding_projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Non-removed projects visible to all"
  ON crowdfunding_projects FOR SELECT
  USING (is_removed = FALSE);

CREATE POLICY "Acharyas can create projects"
  ON crowdfunding_projects FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_acharya = TRUE)
  );
```

#### 15. crowdfunding_contributions (self-reported, trust-based)
```sql
CREATE TABLE crowdfunding_contributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES crowdfunding_projects(id) ON DELETE CASCADE,
  
  amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
  currency TEXT DEFAULT 'EUR',
  
  country TEXT, -- For transparency stats by country
  
  -- Auto-accept (trust system)
  is_verified BOOLEAN DEFAULT TRUE,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_contributions_project ON crowdfunding_contributions(project_id);

-- RLS
ALTER TABLE crowdfunding_contributions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Contributions visible to all (anonymous aggregate)"
  ON crowdfunding_contributions FOR SELECT
  USING (TRUE); -- Only aggregates exposed in UI

CREATE POLICY "Users can insert own contributions"
  ON crowdfunding_contributions FOR INSERT
  WITH CHECK (auth.uid() = user_id);
```

### Database Functions & Triggers

#### Auto-update timestamps
```sql
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();
```

#### Mala milestone auto-detection
```sql
CREATE OR REPLACE FUNCTION check_mala_milestones()
RETURNS TRIGGER AS $$
DECLARE
  total_count INTEGER;
  milestones INTEGER[] := ARRAY[108, 1008, 10008, 100008];
  milestone INTEGER;
BEGIN
  -- Calculate total mala count for this user + mantra
  SELECT COALESCE(SUM(count), 0) INTO total_count
  FROM mala_log
  WHERE user_id = NEW.user_id
    AND mantra_name = NEW.mantra_name
    AND is_draft = FALSE;
  
  -- Check each milestone
  FOREACH milestone IN ARRAY milestones
  LOOP
    IF total_count >= milestone THEN
      INSERT INTO mala_milestones (user_id, milestone, mantra_name)
      VALUES (NEW.user_id, milestone, NEW.mantra_name)
      ON CONFLICT (user_id, milestone, mantra_name) DO NOTHING;
    END IF;
  END LOOP;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER mala_milestone_check
  AFTER INSERT OR UPDATE ON mala_log
  FOR EACH ROW
  EXECUTE FUNCTION check_mala_milestones();
```

#### Update profiles.initiation_level on new initiation
```sql
CREATE OR REPLACE FUNCTION update_initiation_level()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE profiles
  SET initiation_level = GREATEST(initiation_level, NEW.level)
  WHERE id = NEW.student_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER initiation_level_update
  AFTER INSERT ON initiations
  FOR EACH ROW
  EXECUTE FUNCTION update_initiation_level();
```

---

## FEATURES SPECIFICATION

### 1. SADHANA TRACKER (Daily Practice)

**Purpose:** Track morning and evening practice sessions with granular detail.

**Base practices (always available):**
- ✅ Pranayama (breath work)
- ✅ Dhyana (meditation)

**Optional practices:**
- ✅ 18 Hatha postures (Babaji tradition)
- ✅ Mantra Japa (mala counter)
- ✅ 144 Kriya techniques (gated by initiation level)

**UI Flow:**

1. **Home screen** shows today's sadhana status:
   ```
   SADHANA OGGI — 27 MARZO 2026
   
   ☀️ MATTINA
   ✅ Pranayama (15 min)
   ✅ Dhyana (20 min)
   ⏹️ 18 Hatha
   
   🌙 SERA
   ⏹️ Pranayama
   ⏹️ Dhyana
   ```

2. **Tap session** → opens checklist with timer per practice
3. **Tap "Completa"** → saves to `sadhana_log`
4. **Stats view** (monthly heat map GitHub-style)

**Push notifications:**
- Morning reminder: 06:00 local time (configurable)
- Evening reminder: 18:00 local time (configurable)
- Level-specific reminders:
  - L2: "Nityananda practice reminder"
  - L3: "Meditazione Prana reminder"

**V2 Features (post-MVP):**
- Timer guidato 18 posture (gong every 3min, shavasana between postures)
- Custom durations per posture
- Audio cues (optional)

---

### 2. MALA COUNTER

**Purpose:** Traditional mantra counting with milestone tracking.

**Milestones:**
- 108 (1 mala)
- 1,008 (10 malas)
- 10,008 (100 malas)
- 100,008 (1,000 malas)

**UI Design:**

**Visual:** 108-bead circle (like a rosary)

```
         ●
    ●         ●
  ●             ●
 ●      OM      ●
●     27/108     ●
 ●               ●
  ●             ●
    ●         ●
         ●
```

**Interaction:**
- Tap anywhere on screen → +1 bead
- Vibration feedback:
  - Light: every bead
  - Medium: every 27 beads (quarter mala)
  - Strong: at 108 (completion)

**Features:**
- Multiple mantras in single session
- Draft recovery (e.g., 100/108 → exit → resume later)
- Private mantra support (`is_private = true` → name never exposed)
- Personal counter + community aggregate (anonymous)

**Community Stats:**
```
CONTATORE GLOBALE COMMUNITY
Mala completati oggi: 2,847
Mala completati questo mese: 94,231
```

---

### 3. INIZIAZIONI (3-Level System)

**Levels:**
- **L0:** Student (default)
- **L1:** First Initiation
- **L2:** Second Initiation
- **L3:** Third Initiation

**Access Gating:**

| Feature | L0 | L1 | L2 | L3 |
|---------|----|----|----|----|
| Sadhana base (Pranayama, Dhyana) | ✅ | ✅ | ✅ | ✅ |
| 18 Hatha | ✅ | ✅ | ✅ | ✅ |
| Mala counter | ✅ | ✅ | ✅ | ✅ |
| Blog community | ✅ | ✅ | ✅ | ✅ |
| Calendar | ✅ | ✅ | ✅ | ✅ |
| Library (public) | ✅ | ✅ | ✅ | ✅ |
| Kriya L1 techniques | ❌ | ✅ | ✅ | ✅ |
| Kriya L2 techniques | ❌ | ❌ | ✅ | ✅ |
| Kriya L3 techniques | ❌ | ❌ | ❌ | ✅ |
| Library (Kriya L1) | ❌ | ✅ | ✅ | ✅ |
| Library (Kriya L2) | ❌ | ❌ | ✅ | ✅ |
| Library (Kriya L3) | ❌ | ❌ | ❌ | ✅ |
| AI Assistant (L1 knowledge) | ❌ | ✅ | ✅ | ✅ |
| AI Assistant (L2 knowledge) | ❌ | ❌ | ✅ | ✅ |
| AI Assistant (L3 knowledge) | ❌ | ❌ | ❌ | ✅ |

**Acharya Workflow (Conferring Initiation):**

1. Navigate to **Acharya Panel** → **Registra Iniziazione**
2. Select students (checklist, physically present)
3. Add student manually if not in system (→ generates invite link)
4. Select level (L1 / L2 / L3)
5. Warning if skipping level (e.g., L0 → L2 without L1)
6. Add location, date, notes
7. Confirm → updates `initiations` table + `profiles.initiation_level`

**Student View:**

**Timeline storico iniziazioni:**
```
🕉️ INIZIAZIONI

L3 — Third Initiation
📍 Badrinath, India
📅 12 Dicembre 2023
🧘 Acharya: Shivani Devi

L2 — Second Initiation
📍 Rome, Italy
📅 3 Marzo 2021
🧘 Acharya: Marco Rossi

L1 — First Initiation
📍 Milan, Italy
📅 15 Settembre 2019
🧘 Acharya: Marco Rossi
```

**QR Code (optional V2):**
- Profile → QR code
- Acharya scans during event → auto-adds to attendee list

---

### 4. BLOG COMMUNITY

**Purpose:** Share practice experiences, insights, photos.

**Features:**
- Post text + photo
- Like + comment
- Auto-translation (DeepL, 7 languages)
- Moderation: 1 flag → auto-remove
- Ban system: 5 removals → 30-day ban, 2 bans → permanent

**Trust System:**
- First 3 posts → pending approval (Acharya/Admin)
- After 3 approved posts → auto-publish

**UI:**

```
───────────────────────────────
📷 [Photo]

@username · L2 · 2h ago
Completato 1,008 mala di Om Kriya Babaji Nama Aum 🙏

Dopo 3 mesi di pratica costante, ho raggiunto il secondo milestone. 
La presenza durante la pratica è più profonda ogni giorno.

❤️ 127   💬 12

[Auto-tradotto da IT → mostra originale]
───────────────────────────────
```

**Moderation:**
- Flag button (1 flag = instant removal)
- Appeals → manual admin review
- Removed posts → notification to author

---

### 5. CALENDARIO

**Two types:**

#### A) Calendario Vedico (Liturgical)
- Ekadashi dates (2026–2030 pre-populated)
- Amavasya, Purnima (new moon, full moon)
- Eclipses
- Major festivals (Mahashivaratri, Navaratri, etc.)
- Siddha birthdays/commemoration dates

**Source:** Import from public vedic calendar APIs or manual entry

#### B) Eventi Sangha (Community Events)
- Iniziazioni (Acharya-published)
- Ritiri (Retreats)
- Pellegrinaggi (Pilgrimages)
- Pratiche di gruppo (Group practices)

**UI:**

```
MARZO 2026

🌑 1 — Amavasya (New Moon)
🕉️ 5 — Ekadashi
🎉 8 — Mahashivaratri
📅 12 — L2 Initiation (Rome) — Acharya: Marco Rossi
🕉️ 19 — Ekadashi
🌕 30 — Purnima (Full Moon)
```

**Filters:**
- Per tipo (vedico / eventi)
- Per location
- Per lingua

**Detail view:**
```
L2 INITIATION — ROME

📅 12 Marzo 2026, 10:00 AM
📍 Via Appia Antica 123, Rome, Italy

Organized by: Acharya Marco Rossi
Contact: marco@kriyayoga.it
Language: Italiano, English

Descrizione:
Iniziazione al secondo livello per studenti qualificati...

[Mostra interesse] [Contatta organizzatore]
```

---

### 6. LIBRARY (Knowledge Base)

**Sections:**

1. **Hatha (pubblico)**
   - 18 posture Babaji (testi completi)
   - Istruzioni tecniche
   - Anatomia
   - Modifiche per infortuni

2. **Kriya L1 / L2 / L3 (gated)**
   - Tecniche iniziatiche
   - Istruzioni avanzate
   - Commentari

3. **Journal Articles (pubblico + gated)**
   - Articoli dal Journal 1994–2025
   - Alcuni pubblici, alcuni L1+

4. **18 Siddha (pubblico)**
   - Biografia
   - Insegnamenti
   - Date commemorative

5. **Shop (link esterni, directory)**
   - Link multi-Sangha (Italy, USA, Canada, India)
   - Zero tracking in-app
   - No commissioni

6. **Corso della Grazia (link esterno)**
   - Info + link a sito esterno

**Teacher Resources (is_teacher = true only):**
- Manuali insegnanti
- Class planning templates
- Anatomy deep dives
- Sequencing guides

**UI:**

```
LIBRARY

🕉️ HATHA YOGA
18 Posture di Babaji

🔒 KRIYA L1 (Richiede iniziazione L1)
144 Tecniche — Livello 1

🔒 KRIYA L2 (Richiede iniziazione L2)
144 Tecniche — Livello 2

🔒 KRIYA L3 (Richiede iniziazione L3)
144 Tecniche — Livello 3

📚 JOURNAL ARTICLES
Insegnamenti 1994–2025

👤 18 SIDDHA
Maestri della tradizione

🛒 SHOP (link esterni)
Libri, Mala, Statue

📖 CORSO DELLA GRAZIA
Info + Iscrizione
```

**Locked content UX:**
```
🔒 KRIYA L2 TECHNIQUES

[Sfocato CSS blur]

Questa sezione richiede Iniziazione L2.

[Contatta il tuo Acharya]
```

---

### 7. CROWDFUNDING

**Purpose:** Transparent community funding for projects (temples, pilgrimages, books, technology).

**Workflow:**

1. **Acharya creates project**
   - Title, description, goal amount, category
   - Publishes to community

2. **Users self-report donations**
   - "I donated €50 to this project"
   - Auto-accepted (trust-based)
   - Optional: country field (for transparency)

3. **Stats visible to all**
   - Total raised
   - By country (e.g., "India €28k, USA €7k, Italy €5k")
   - Leaderboard (projects by total raised)

**Moderation:**
- 3 flags → project hidden (pending review)
- Ban check: users with ban history → donations flagged for manual review

**No payment processing in-app** — external coordination.

---

### 8. AI ASSISTANT

**Purpose:** Answer questions about practice, teachings, calendar, with knowledge gated by initiation level.

**Three Knowledge Scopes (RLS-enforced):**

1. **Public** (L0):
   - 18 Hatha instructions
   - Public Journal articles
   - FAQ
   - Calendar (vedic + events)
   - 18 Siddha public bios

2. **Initiated (L1 / L2 / L3):**
   - Kriya techniques (up to user's level)
   - Advanced Journal articles
   - Esoteric teachings
   - Private commentaries

3. **Teacher-only:**
   - Teaching manuals
   - Class sequencing
   - Anatomy for teachers
   - Injury modifications

**Implementation:**

**Edge Function:** `ai-assistant/index.ts`

```typescript
// Simplified flow
export default async (req: Request) => {
  const { message } = await req.json();
  const user = await getUser(req); // JWT auth
  
  // Get user context
  const { initiation_level, is_teacher } = await getUserProfile(user.id);
  
  // RAG: pgvector search on library_embeddings
  // RLS automatically filters by initiation_level + is_teacher
  const context = await searchLibrary(message, user.id);
  
  // System prompt varies by level
  const systemPrompt = buildSystemPrompt(initiation_level, is_teacher);
  
  // Call OpenAI GPT-4o-mini
  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: message },
      { role: 'system', content: `Context:\n${context}` }
    ]
  });
  
  return new Response(JSON.stringify({ reply: response.choices[0].message.content }));
};
```

**System Prompt Examples:**

**L0 (Student):**
```
You are a knowledgeable guide for Babaji's Kriya Yoga practice. 
The user is a Student (not yet initiated). You can answer questions about:
- 18 Hatha postures (technique, benefits, modifications)
- General pranayama and meditation guidance
- Vedic calendar and festival significance
- The 18 Siddha masters (public teachings)

Do NOT discuss Kriya initiation techniques or esoteric practices.
Encourage the user to seek initiation from an authorized Acharya.
```

**L2 (Second Initiation):**
```
You are a knowledgeable guide for Babaji's Kriya Yoga practice.
The user has received Second Initiation (L2). You can answer questions about:
- All L1 and L2 Kriya techniques
- Advanced pranayama and meditation
- Esoteric teachings from the Journal (L1 and L2 articles)
- Subtle body anatomy and chakras

The user does NOT have L3 initiation. Do not discuss L3 techniques.
```

**Teacher:**
```
You are a teaching assistant for authorized Kriya Hatha Yoga teachers.
You can answer questions about:
- Class sequencing and planning
- Anatomy and biomechanics for yoga
- Injury modifications and contraindications
- How to explain techniques to students

You have access to teacher-only manuals and resources.
```

**UI:**

**Floating widget (bottom-right, all screens):**
```
[🕉️]  ← Tap to open AI Assistant
```

**Chat interface:**
```
AI ASSISTANT (L2)

💬 Come posso aiutarti con la tua pratica?

───────────────────────────────
Tu: Qual è la differenza tra Nadi Shodhana 
e Pranayama 18?

🕉️: Nadi Shodhana (respirazione a narici 
alternate) è una tecnica di purificazione...
[risposta completa]
───────────────────────────────
```

---

## WIREFRAMES (11 SCREENS)

### 1. HOME / DASHBOARD

```
┌─────────────────────────────────────┐
│  🕉️ BABAJI KRIYA YOGA         ☰    │
├─────────────────────────────────────┤
│                                     │
│  SADHANA OGGI — 27 MARZO 2026      │
│  ┌───────────────────────────────┐ │
│  │ ☀️ MATTINA                    │ │
│  │ ✅ Pranayama (15 min)         │ │
│  │ ✅ Dhyana (20 min)            │ │
│  │ ⏹️ 18 Hatha                   │ │
│  │ ⏹️ Mala                       │ │
│  └───────────────────────────────┘ │
│  ┌───────────────────────────────┐ │
│  │ 🌙 SERA                       │ │
│  │ ⏹️ Pranayama                  │ │
│  │ ⏹️ Dhyana                     │ │
│  └───────────────────────────────┘ │
│                                     │
│  📊 STATISTICHE                     │
│  ┌───────────────────────────────┐ │
│  │ Streak: 47 giorni 🔥          │ │
│  │ Mala questo mese: 28          │ │
│  │ Sessioni complete: 94/120     │ │
│  └───────────────────────────────┘ │
│                                     │
│  📰 COMMUNITY FEED (preview)        │
│  [Post 1]                          │
│  [Post 2]                          │
│  [Vedi tutti]                      │
│                                     │
├─────────────────────────────────────┤
│  [Home] [📅] [📚] [👤]        [🕉️] │
└─────────────────────────────────────┘
```

### 2. SADHANA CHECKLIST (Morning Session Detail)

```
┌─────────────────────────────────────┐
│  ← SADHANA MATTINA                  │
├─────────────────────────────────────┤
│                                     │
│  PRATICA BASE                       │
│  ┌───────────────────────────────┐ │
│  │ ✅ PRANAYAMA                  │ │
│  │    Durata: 15 min             │ │
│  │    [Timer: ▶️]                │ │
│  └───────────────────────────────┘ │
│  ┌───────────────────────────────┐ │
│  │ ⏹️ DHYANA                     │ │
│  │    Durata: — min              │ │
│  │    [Inizia]                   │ │
│  └───────────────────────────────┘ │
│                                     │
│  OPZIONALI                          │
│  ┌───────────────────────────────┐ │
│  │ ⏹️ 18 HATHA POSTURE           │ │
│  │    [Inizia pratica guidata]   │ │
│  └───────────────────────────────┘ │
│  ┌───────────────────────────────┐ │
│  │ ⏹️ MALA                       │ │
│  │    [Apri contatore]           │ │
│  └───────────────────────────────┘ │
│  ┌───────────────────────────────┐ │
│  │ ⏹️ KRIYA TECHNIQUES (L2)      │ │
│  │    [Seleziona tecniche]       │ │
│  └───────────────────────────────┘ │
│                                     │
│  📝 Note (opzionale)                │
│  [                              ]  │
│                                     │
│  [Salva sessione]                   │
│                                     │
├─────────────────────────────────────┤
│  [Home] [📅] [📚] [👤]        [🕉️] │
└─────────────────────────────────────┘
```

### 3. MALA COUNTER

```
┌─────────────────────────────────────┐
│  ← MALA COUNTER                     │
├─────────────────────────────────────┤
│                                     │
│  MANTRA                             │
│  [Om Kriya Babaji Nama Aum      ▾] │
│                                     │
│         ●                           │
│    ●         ●                      │
│  ●             ●                    │
│ ●      OM      ●                    │
│●     27/108     ●                   │
│ ●               ●                   │
│  ●             ●                    │
│    ●         ●                      │
│         ●                           │
│                                     │
│  [Tap ovunque per +1]               │
│                                     │
│  ┌───────────────────────────────┐ │
│  │ MILESTONE PROSSIMO             │ │
│  │ 108 (primo mala)               │ │
│  │ Mancano: 81                    │ │
│  └───────────────────────────────┘ │
│                                     │
│  [Pausa] [Completa mala]            │
│                                     │
│  ───────────────────────────────   │
│  CONTATORE GLOBALE COMMUNITY       │
│  Mala oggi: 2,847                  │
│  Mala questo mese: 94,231          │
│  ───────────────────────────────   │
│                                     │
├─────────────────────────────────────┤
│  [Home] [📅] [📚] [👤]        [🕉️] │
└─────────────────────────────────────┘
```

### 4. KRIYA TECHNIQUES (144 List)

```
┌─────────────────────────────────────┐
│  ← KRIYA TECHNIQUES                 │
├─────────────────────────────────────┤
│  🔍 [Cerca tecnica...]              │
│                                     │
│  ✅ DISPONIBILI (L2)                │
│  ┌───────────────────────────────┐ │
│  │ #1 — Kriya Pranayama I        │ │
│  │ L1 · Base · Respiro           │ │
│  │ [Dettagli]                    │ │
│  └───────────────────────────────┘ │
│  ┌───────────────────────────────┐ │
│  │ #2 — Navi Kriya               │ │
│  │ L1 · Intermedio · Chakra      │ │
│  │ [Dettagli]                    │ │
│  └───────────────────────────────┘ │
│  ...                                │
│                                     │
│  🔒 BLOCCATE (Richiede L3)          │
│  ┌───────────────────────────────┐ │
│  │ #89 — [████████]  🔒          │ │
│  │ L3 · Avanzato                 │ │
│  │ [Richiede Iniziazione L3]     │ │
│  └───────────────────────────────┘ │
│  ...                                │
│                                     │
├─────────────────────────────────────┤
│  [Home] [📅] [📚] [👤]        [🕉️] │
└─────────────────────────────────────┘
```

**Detail view (tap on technique):**
```
┌─────────────────────────────────────┐
│  ← KRIYA PRANAYAMA I                │
├─────────────────────────────────────┤
│  LIVELLO: L1                        │
│  CATEGORIA: Pranayama Base          │
│                                     │
│  DESCRIZIONE                        │
│  Tecnica fondamentale di respirazione│
│  circolare che purifica i nadi e   │
│  prepara il corpo sottile...        │
│                                     │
│  ISTRUZIONI                         │
│  1. Siediti in posizione meditativa │
│  2. Inspira lentamente attraverso...│
│  3. Trattieni il respiro per...     │
│  ...                                │
│                                     │
│  DURATA CONSIGLIATA: 10-15 min      │
│                                     │
│  📚 [Leggi articolo completo]       │
│                                     │
│  [Segna come praticato oggi]        │
│                                     │
├─────────────────────────────────────┤
│  [Home] [📅] [📚] [👤]        [🕉️] │
└─────────────────────────────────────┘
```

### 5. BLOG COMMUNITY FEED

```
┌─────────────────────────────────────┐
│  🕉️ BLOG COMMUNITY           [✏️]  │
├─────────────────────────────────────┤
│                                     │
│  ┌───────────────────────────────┐ │
│  │ 📷 [Photo: Sunrise meditation] │ │
│  │                               │ │
│  │ @username · L2 · 2h ago       │ │
│  │ Completato 1,008 mala di Om   │ │
│  │ Kriya Babaji Nama Aum 🙏      │ │
│  │                               │ │
│  │ Dopo 3 mesi di pratica...     │ │
│  │                               │ │
│  │ ❤️ 127   💬 12   🚩           │ │
│  │ [Auto-tradotto da IT]         │ │
│  └───────────────────────────────┘ │
│                                     │
│  ┌───────────────────────────────┐ │
│  │ @user2 · L1 · 5h ago          │ │
│  │ Prima pratica delle 18 posture│ │
│  │ completata oggi! 🧘            │ │
│  │                               │ │
│  │ ❤️ 84    💬 7    🚩           │ │
│  └───────────────────────────────┘ │
│                                     │
│  [Carica altri post]                │
│                                     │
├─────────────────────────────────────┤
│  [Home] [📅] [📚] [👤]        [🕉️] │
└─────────────────────────────────────┘
```

**New post screen (tap ✏️):**
```
┌─────────────────────────────────────┐
│  ← NUOVO POST                       │
├─────────────────────────────────────┤
│                                     │
│  📷 [Aggiungi foto (opzionale)]     │
│                                     │
│  Scrivi il tuo post...              │
│  [                              ]  │
│  [                              ]  │
│  [                              ]  │
│                                     │
│  🌍 Lingua: Italiano                │
│                                     │
│  ℹ️ Il tuo post sarà tradotto       │
│     automaticamente in 6 lingue.   │
│                                     │
│  [Annulla]            [Pubblica]    │
│                                     │
├─────────────────────────────────────┤
│  [Home] [📅] [📚] [👤]        [🕉️] │
└─────────────────────────────────────┘
```

### 6. CALENDARIO

```
┌─────────────────────────────────────┐
│  📅 CALENDARIO                  [⚙️] │
├─────────────────────────────────────┤
│                                     │
│  MARZO 2026                         │
│  ┌───┬───┬───┬───┬───┬───┬───┐    │
│  │ L │ M │ M │ G │ V │ S │ D │    │
│  ├───┼───┼───┼───┼───┼───┼───┤    │
│  │   │   │   │   │   │   │🌑1│    │
│  ├───┼───┼───┼───┼───┴───┴───┤    │
│  │ 2 │ 3 │ 4 │🕉️5│ 6 │ 7 │🎉8│    │
│  ├───┼───┼───┼───┼───┼───┼───┤    │
│  │ 9 │10 │11 │📅12│13│14│15│    │
│  └───┴───┴───┴───┴───┴───┴───┘    │
│                                     │
│  EVENTI                             │
│  ┌───────────────────────────────┐ │
│  │ 🌑 1 — Amavasya (New Moon)    │ │
│  │ 🕉️ 5 — Ekadashi               │ │
│  │ 🎉 8 — Mahashivaratri         │ │
│  │ 📅 12 — L2 Initiation (Rome)  │ │
│  │ 🕉️ 19 — Ekadashi              │ │
│  │ 🌕 30 — Purnima (Full Moon)   │ │
│  └───────────────────────────────┘ │
│                                     │
│  [Filtra: Vedico · Eventi]          │
│                                     │
├─────────────────────────────────────┤
│  [Home] [📅] [📚] [👤]        [🕉️] │
└─────────────────────────────────────┘
```

**Event detail (tap on event):**
```
┌─────────────────────────────────────┐
│  ← L2 INITIATION — ROME             │
├─────────────────────────────────────┤
│                                     │
│  📅 12 Marzo 2026, 10:00 AM         │
│  📍 Via Appia Antica 123            │
│     Rome, Italy                     │
│                                     │
│  🧘 ORGANIZZATORE                   │
│  Acharya Marco Rossi                │
│  📧 marco@kriyayoga.it              │
│                                     │
│  🌍 LINGUA                          │
│  Italiano, English                  │
│                                     │
│  📖 DESCRIZIONE                     │
│  Iniziazione al secondo livello per │
│  studenti qualificati. La cerimonia │
│  include...                         │
│                                     │
│  [Mostra interesse]                 │
│  [Contatta organizzatore]           │
│                                     │
├─────────────────────────────────────┤
│  [Home] [📅] [📚] [👤]        [🕉️] │
└─────────────────────────────────────┘
```

### 7. LIBRARY

```
┌─────────────────────────────────────┐
│  📚 LIBRARY                         │
├─────────────────────────────────────┤
│  🔍 [Cerca nella biblioteca...]     │
│                                     │
│  🕉️ HATHA YOGA                      │
│  ┌───────────────────────────────┐ │
│  │ 18 Posture di Babaji          │ │
│  │ Testi completi · Pubblico     │ │
│  │ [Apri]                        │ │
│  └───────────────────────────────┘ │
│                                     │
│  🔒 KRIYA L1                        │
│  ┌───────────────────────────────┐ │
│  │ 144 Tecniche — Livello 1      │ │
│  │ Richiede Iniziazione L1       │ │
│  │ [Apri]                        │ │
│  └───────────────────────────────┘ │
│                                     │
│  🔒 KRIYA L2 (Bloccato)             │
│  ┌───────────────────────────────┐ │
│  │ [████████████]  🔒            │ │
│  │ Richiede Iniziazione L2       │ │
│  │ [Contatta Acharya]            │ │
│  └───────────────────────────────┘ │
│                                     │
│  📚 JOURNAL ARTICLES                │
│  ┌───────────────────────────────┐ │
│  │ Insegnamenti 1994–2025        │ │
│  │ 180+ articoli                 │ │
│  │ [Sfoglia]                     │ │
│  └───────────────────────────────┘ │
│                                     │
│  👤 18 SIDDHA                       │
│  🛒 SHOP (link esterni)             │
│  📖 CORSO DELLA GRAZIA              │
│                                     │
├─────────────────────────────────────┤
│  [Home] [📅] [📚] [👤]        [🕉️] │
└─────────────────────────────────────┘
```

### 8. PROFILE

```
┌─────────────────────────────────────┐
│  👤 PROFILO                     [⚙️] │
├─────────────────────────────────────┤
│                                     │
│  [Avatar]                           │
│  Username                           │
│  @username                          │
│                                     │
│  🕉️ INIZIAZIONE                     │
│  ┌───────────────────────────────┐ │
│  │ Livello 2 (Second Initiation) │ │
│  │ [Vedi timeline]               │ │
│  └───────────────────────────────┘ │
│                                     │
│  📊 STATISTICHE                     │
│  ┌───────────────────────────────┐ │
│  │ Streak: 47 giorni 🔥          │ │
│  │ Mala totali: 1,428            │ │
│  │ Milestone: 1,008 ✅           │ │
│  │ Sessioni 2026: 94             │ │
│  └───────────────────────────────┘ │
│                                     │
│  ⚙️ SETTINGS                        │
│  [Lingua: Italiano ▾]               │
│  [Timezone: Europe/Rome ▾]          │
│  [Notifiche]                        │
│                                     │
│  [Esci dall'account]                │
│                                     │
├─────────────────────────────────────┤
│  [Home] [📅] [📚] [👤]        [🕉️] │
└─────────────────────────────────────┘
```

**Timeline iniziazioni (tap "Vedi timeline"):**
```
┌─────────────────────────────────────┐
│  ← INIZIAZIONI                      │
├─────────────────────────────────────┤
│                                     │
│  🕉️ L2 — Second Initiation          │
│  ┌───────────────────────────────┐ │
│  │ 📍 Rome, Italy                │ │
│  │ 📅 3 Marzo 2021               │ │
│  │ 🧘 Acharya: Marco Rossi       │ │
│  └───────────────────────────────┘ │
│                                     │
│  🕉️ L1 — First Initiation           │
│  ┌───────────────────────────────┐ │
│  │ 📍 Milan, Italy               │ │
│  │ 📅 15 Settembre 2019          │ │
│  │ 🧘 Acharya: Marco Rossi       │ │
│  └───────────────────────────────┘ │
│                                     │
├─────────────────────────────────────┤
│  [Home] [📅] [📚] [👤]        [🕉️] │
└─────────────────────────────────────┘
```

### 9. ACHARYA PANEL

```
┌─────────────────────────────────────┐
│  🧘 ACHARYA PANEL                   │
├─────────────────────────────────────┤
│                                     │
│  AZIONI                             │
│  ┌───────────────────────────────┐ │
│  │ 📝 Registra Iniziazione       │ │
│  └───────────────────────────────┘ │
│  ┌───────────────────────────────┐ │
│  │ 📅 Pubblica Evento            │ │
│  └───────────────────────────────┘ │
│  ┌───────────────────────────────┐ │
│  │ 💰 Crea Progetto Crowdfunding │ │
│  └───────────────────────────────┘ │
│  ┌───────────────────────────────┐ │
│  │ 👥 Modera Blog/Eventi         │ │
│  └───────────────────────────────┘ │
│                                     │
│  STATISTICHE                        │
│  ┌───────────────────────────────┐ │
│  │ Iniziazioni conferite: 47     │ │
│  │ Eventi organizzati: 12        │ │
│  │ Progetti attivi: 2            │ │
│  └───────────────────────────────┘ │
│                                     │
├─────────────────────────────────────┤
│  [Home] [📅] [📚] [👤]        [🕉️] │
└─────────────────────────────────────┘
```

**Registra iniziazione screen:**
```
┌─────────────────────────────────────┐
│  ← REGISTRA INIZIAZIONE             │
├─────────────────────────────────────┤
│                                     │
│  LIVELLO                            │
│  ○ L1   ● L2   ○ L3                │
│                                     │
│  STUDENTI PRESENTI                  │
│  ┌───────────────────────────────┐ │
│  │ ☑ Marco Bianchi (@marco_b)    │ │
│  │ ☑ Anna Verdi (@anna_v)        │ │
│  │ ☐ Luca Neri (@luca_n)         │ │
│  │ ...                           │ │
│  └───────────────────────────────┘ │
│                                     │
│  [+ Aggiungi studente manualmente]  │
│                                     │
│  DETTAGLI                           │
│  Data: [12/03/2026]                 │
│  Location: [Rome, Italy]            │
│                                     │
│  Note (opzionali):                  │
│  [                              ]  │
│                                     │
│  ⚠️ Marco Bianchi passa da L0 a L2  │
│     senza L1. Confermi?             │
│                                     │
│  [Annulla]            [Conferma]    │
│                                     │
├─────────────────────────────────────┤
│  [Home] [📅] [📚] [👤]        [🕉️] │
└─────────────────────────────────────┘
```

### 10. TEACHER RESOURCES

```
┌─────────────────────────────────────┐
│  📚 TEACHER RESOURCES               │
├─────────────────────────────────────┤
│  🔍 [Cerca...]                      │
│                                     │
│  📖 MANUALI                         │
│  ┌───────────────────────────────┐ │
│  │ Kriya Hatha Yoga Teacher      │ │
│  │ Manual (2024 Edition)         │ │
│  │ [PDF · 247 pages]             │ │
│  └───────────────────────────────┘ │
│                                     │
│  🧘 SEQUENCING                      │
│  ┌───────────────────────────────┐ │
│  │ Class Planning Templates      │ │
│  │ 60min / 90min / 120min        │ │
│  │ [Apri]                        │ │
│  └───────────────────────────────┘ │
│                                     │
│  🦴 ANATOMIA                        │
│  ┌───────────────────────────────┐ │
│  │ Anatomy for Yoga Teachers     │ │
│  │ Muscles, joints, injuries     │ │
│  │ [Apri]                        │ │
│  └───────────────────────────────┘ │
│                                     │
│  🤖 AI SEQUENCE BUILDER             │
│  ┌───────────────────────────────┐ │
│  │ Generate custom class plans   │ │
│  │ [Apri]                        │ │
│  └───────────────────────────────┘ │
│                                     │
├─────────────────────────────────────┤
│  [Home] [📅] [📚] [👤]        [🕉️] │
└─────────────────────────────────────┘
```

### 11. AI ASSISTANT (Fullscreen Chat)

```
┌─────────────────────────────────────┐
│  ← AI ASSISTANT (L2)            [X] │
├─────────────────────────────────────┤
│                                     │
│  💬 Come posso aiutarti con la tua  │
│     pratica oggi?                   │
│                                     │
│  ───────────────────────────────   │
│  Tu: Qual è la differenza tra Nadi │
│      Shodhana e Pranayama 18?      │
│                                     │
│  🕉️: Nadi Shodhana (respirazione a │
│      narici alternate) è una tecnica│
│      di purificazione dei canali   │
│      energetici (nadi). Si pratica │
│      alternando inspirazione ed    │
│      espirazione tra narice destra │
│      e sinistra...                 │
│                                     │
│      Pranayama 18 è una sequenza   │
│      specifica delle 18 posture    │
│      Hatha di Babaji, integrata con│
│      respiro coordinato durante... │
│                                     │
│      Entrambe lavorano sul corpo   │
│      sottile ma con focus diversi. │
│  ───────────────────────────────   │
│  Tu: Come posso integrare entrambe │
│      nella mia pratica quotidiana? │
│                                     │
│  🕉️: [Risposta in corso...]         │
│  ───────────────────────────────   │
│                                     │
│  [Scrivi il tuo messaggio...]       │
│                                     │
├─────────────────────────────────────┤
│  ℹ️ L'assistente ha accesso ai      │
│     contenuti fino a Livello 2.    │
└─────────────────────────────────────┘
```

---

## USER ROLES & PERMISSIONS

### Role Matrix

| Role | Description | Count (estimated) | Permissions |
|------|-------------|-------------------|-------------|
| **Student (L0)** | Default, not yet initiated | 1000+ | View public content, sadhana tracking, mala counter, blog read/write, calendar view |
| **Initiated (L1/L2/L3)** | Received 1st/2nd/3rd initiation | 500+ | + Kriya techniques (up to level), Library (gated), AI Assistant (level-scoped) |
| **Acharya** | Authorized teacher, confers initiations | 20-50 | + Confer initiations, publish events, create crowdfunding, moderate blog/events |
| **Teacher** | Kriya Hatha Yoga instructor | 10-20 | + Access Teacher Resources, AI Assistant (teacher knowledge) |
| **Admin** | Content management, user oversight | 1-2 | + Full CRUD on all content, user management UI, ban/unban, manual initiation level override |
| **Super Admin** | Full backend access | 1 (The One) | + Direct DB access, code deployment, enable Teacher role manually |

### Cumulative Flags

Roles are **cumulative** via boolean flags:

```typescript
interface UserProfile {
  initiation_level: 0 | 1 | 2 | 3;
  is_acharya: boolean;
  is_teacher: boolean;
  is_admin: boolean;
}

// Example: An Acharya who is also L3 and Teacher
{
  initiation_level: 3,
  is_acharya: true,
  is_teacher: true,
  is_admin: false
}
```

### Access Control via RLS

**Example: library_documents RLS policy**

```sql
CREATE POLICY "Documents visible based on initiation + teacher status"
  ON library_documents FOR SELECT
  USING (
    (min_initiation_level <= (SELECT initiation_level FROM profiles WHERE id = auth.uid()))
    AND
    (is_teacher_only = FALSE OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_teacher = TRUE))
  );
```

This automatically filters:
- L0 student → sees only `min_initiation_level = 0`
- L2 student → sees `min_initiation_level IN (0, 1, 2)`
- L3 Teacher → sees all + `is_teacher_only = TRUE` content

**No application-side logic needed.** Supabase enforces this at DB level.

---

## AI INTEGRATION

### RAG Architecture

**Workflow:**

1. **User sends message** → AI Assistant UI
2. **Edge Function receives** → authenticates user via JWT
3. **Load user context**:
   ```typescript
   const { initiation_level, is_teacher } = await getUserProfile(user.id);
   ```
4. **Generate embedding** for user message:
   ```typescript
   const embedding = await openai.embeddings.create({
     model: 'text-embedding-3-small',
     input: message
   });
   ```
5. **Vector search on `library_embeddings`** (RLS auto-filters by user level):
   ```sql
   SELECT chunk_text, document_id
   FROM library_embeddings
   ORDER BY embedding <=> $1::vector
   LIMIT 5;
   ```
6. **Build system prompt** based on initiation level:
   ```typescript
   const systemPrompt = buildSystemPrompt(initiation_level, is_teacher);
   ```
7. **Call GPT-4o-mini**:
   ```typescript
   const response = await openai.chat.completions.create({
     model: 'gpt-4o-mini',
     messages: [
       { role: 'system', content: systemPrompt },
       { role: 'user', content: message },
       { role: 'system', content: `Context:\n${context}` }
     ]
   });
   ```
8. **Return response** → UI displays

### Embedding Generation (Content Population Phase)

**When adding documents to Library:**

1. **Chunk document** (500-1000 chars per chunk)
2. **Generate embeddings**:
   ```typescript
   for (const chunk of chunks) {
     const embedding = await openai.embeddings.create({
       model: 'text-embedding-3-small',
       input: chunk.text
     });
     
     await supabase.from('library_embeddings').insert({
       document_id: doc.id,
       chunk_text: chunk.text,
       chunk_index: chunk.index,
       embedding: embedding.data[0].embedding,
       min_initiation_level: doc.min_initiation_level,
       is_teacher_only: doc.is_teacher_only
     });
   }
   ```

**Cost:**
- text-embedding-3-small: $0.00002 / 1K tokens
- 1M tokens of library content → ~$0.02
- Negligible.

### Translation Integration (DeepL)

**Auto-translate blog posts:**

```typescript
// Supabase Edge Function: translate-post
export default async (req: Request) => {
  const { post_id } = await req.json();
  
  const { data: post } = await supabase
    .from('blog_posts')
    .select('content, original_language')
    .eq('id', post_id)
    .single();
  
  const languages = ['en', 'it', 'fr', 'de', 'pt', 'hi', 'ta'];
  const translations = {};
  
  for (const lang of languages) {
    if (lang === post.original_language) continue;
    
    const response = await fetch('https://api-free.deepl.com/v2/translate', {
      method: 'POST',
      headers: {
        'Authorization': `DeepL-Auth-Key ${DEEPL_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        text: [post.content],
        target_lang: lang.toUpperCase()
      })
    });
    
    const result = await response.json();
    translations[lang] = result.translations[0].text;
  }
  
  await supabase
    .from('blog_posts')
    .update({ translations })
    .eq('id', post_id);
  
  return new Response(JSON.stringify({ success: true }));
};
```

**Triggered:** Background job after post insert, or on-demand when user switches language.

**Cost:**
- DeepL free tier: 500k chars/month
- Paid: €4.99 / 500k chars
- Estimated: <€10/month even at 1000+ users

---

## CONTENT STRATEGY

### Phase 1 — MVP Skeleton (NO content, placeholder data)

**Goal:** Get app running end-to-end with mock data.

**Includes:**
- Database schema (all tables, RLS, triggers)
- UI components (11 screens)
- Auth flow
- Navigation
- Placeholder content:
  - 3 mock Kriya techniques
  - 2 mock blog posts
  - 5 mock calendar events
  - 1 mock Siddha bio

**Output:** Functional app, empty library.

### Phase 2 — Content Population (Real data)

**The One provides:**

1. **144 Kriya Techniques** — spreadsheet:
   ```
   | ID | Name (Tamil) | Name (IT/EN) | Description | Level |
   |----|--------------|--------------|-------------|-------|
   | 1  | [Tamil]      | Kriya Pranayama I | ... | 1 |
   | 2  | [Tamil]      | Navi Kriya | ... | 1 |
   ...
   ```

2. **Permission to scrape/import from babajiskriyayoga.net:**
   - 18 Siddha bios
   - Journal articles (1994–2025)
   - Vedic calendar dates
   - Event listings

**Claude does:**

1. **Scraping script** (Python + BeautifulSoup):
   ```bash
   python3 scripts/scrape_siddha.py
   python3 scripts/scrape_journal.py
   python3 scripts/scrape_calendar.py
   ```

2. **Import to Supabase**:
   ```bash
   python3 scripts/import_library.py
   ```

3. **Generate embeddings**:
   ```bash
   python3 scripts/generate_embeddings.py
   ```

**Output:** App with real content, 90% complete.

### Phase 3 — Teacher Content + Polish (Post-launch)

**The One creates:**

1. **Teacher Manual** (book):
   - Foto via Adobe Scan (300 pages)
   - OCR via Google Drive → Google Docs
   - Export as structured Markdown

2. **Additional manuals:**
   - Class planning templates
   - Anatomy for teachers
   - Sequencing guides

**Claude integrates:**

1. Upload Teacher content to Library
2. Fine-tune AI Assistant system prompts
3. Polish UI/UX based on beta feedback

**Output:** App 100% complete.

---

## DEVELOPMENT ROADMAP

### PHASE 1 — MVP SKELETON (3-4 weeks)

**Week 1: Database + Auth**
- ✅ Create Supabase project
- ✅ Enable pgvector
- ✅ Run SQL migrations (001-012)
- ✅ Configure Supabase Auth (email/password + magic link)
- ✅ Set up Supabase Storage buckets (avatars, photos, pdfs)
- ✅ Configure Edge Function secrets (OPENAI_API_KEY, DEEPL_API_KEY)

**Week 2-3: Frontend Core**
- Build 11 screens (React + TypeScript, Lovable)
- Implement navigation (4-tab bottom nav + floating AI widget)
- Connect Supabase Auth
- Implement Sadhana tracker (checklist + timer)
- Implement Mala counter (visual + haptic)
- Implement Blog feed (read/write/like)

**Week 3-4: Features + Polish**
- Implement Kriya Techniques list (gated UI)
- Implement Calendar (vedic + events, mock data)
- Implement Library (sections, gated content, mock data)
- Implement Profile + Settings
- Implement Acharya Panel (initiation workflow)
- Implement Teacher Resources (mock data)
- Implement AI Assistant UI (chat interface)

**Week 4: Edge Functions**
- `ai-assistant/index.ts` — RAG + GPT-4o-mini integration
- `translate-post/index.ts` — DeepL auto-translation
- `check-mala-milestones/index.ts` — milestone detection (or trigger)
- `moderate-content/index.ts` — flag/ban logic

**Deliverable:** Functional app with placeholder content, ready for testing.

---

### PHASE 2 — CONTENT POPULATION (1-2 weeks)

**The One provides:**
- ✅ 144 Kriya Techniques spreadsheet
- ✅ Permission to scrape babajiskriyayoga.net

**Claude executes:**

**Week 1:**
- Write scraping scripts (Python):
  - `scrape_siddha.py` — 18 Siddha bios
  - `scrape_journal.py` — Journal articles (1994–2025)
  - `scrape_calendar.py` — Vedic calendar (2026–2030)
  - `scrape_events.py` — Community events
- Import scripts:
  - `import_library.py` — Load all library documents
  - `import_techniques.py` — Load 144 Kriya techniques
  - `import_calendar.py` — Load vedic calendar
  - `generate_embeddings.py` — RAG vector generation

**Week 2:**
- Run all scripts → populate Supabase
- Test AI Assistant with real content
- Test Library search
- Test access gating (L0 vs L1 vs L2 vs L3)
- Beta testing with 5-10 real users

**Deliverable:** App with real content, production-ready.

---

### PHASE 3 — TEACHER CONTENT + POLISH (Post-launch, ongoing)

**The One creates:**
- Teacher Manual (Adobe Scan + OCR + editing)
- Additional teacher resources

**Claude integrates:**
- Upload Teacher content to Library
- Fine-tune AI Assistant system prompts
- Polish UI/UX based on beta feedback
- Performance optimization
- Implement V2 features:
  - Timer guidato 18 posture
  - Audio cues
  - Advanced stats dashboard

**Deliverable:** App 100% complete, all features polished.

---

## COST STRUCTURE

### Fixed Costs (Monthly)

| Service | Plan | Cost |
|---------|------|------|
| **Supabase Pro** | Shared (3 projects) | €45 |
| **Lovable** | Pro (optional) | €20 |
| **TOTAL FIXED** | | **€45-65** |

### Variable Costs (Monthly, 500 active users baseline)

| Service | Usage | Cost |
|---------|-------|------|
| **OpenAI API** | 1000 AI queries/month, 500k tokens | €10 |
| **DeepL API** | 500k chars/month (free tier) | €0 |
| **TOTAL VARIABLE** | | **€10** |

### Scaling (1000+ users)

| Users | Supabase | OpenAI | DeepL | Total |
|-------|----------|--------|-------|-------|
| 500 | €45 | €10 | €0 | €55 |
| 1000 | €45 | €20 | €5 | €70 |
| 2000 | €45 | €40 | €10 | €95 |
| 5000 | €45 | €100 | €20 | €165 |

**Supabase stays flat** (Pro plan handles 5000+ users easily).

**Optimization options if costs rise:**
- Consolidate Supabase projects (3 → 1 schema-separated) → save €20/month
- Cache AI responses (reduce OpenAI calls)
- Batch DeepL translations (reduce API calls)

---

## SETUP CHECKLIST

### Supabase Configuration

- [x] Create Supabase Pro project: `babaji-kriya-yoga`
- [x] Region: Europe (Frankfurt)
- [x] Enable pgvector: `CREATE EXTENSION vector;`
- [ ] Run SQL migrations (001-012)
- [ ] Configure secrets:
  - [ ] `OPENAI_API_KEY`
  - [ ] `DEEPL_API_KEY`
- [ ] Create Storage buckets:
  - [ ] `avatars` (public)
  - [ ] `blog_photos` (public)
  - [ ] `library_pdfs` (authenticated)
- [ ] Configure Auth:
  - [ ] Enable email/password
  - [ ] Enable magic link
  - [ ] Set Site URL
  - [ ] Add redirect URLs
- [ ] Deploy Edge Functions:
  - [ ] `ai-assistant`
  - [ ] `translate-post`

### Lovable Setup

- [ ] Create Lovable project: `babaji-kriya-yoga`
- [ ] Connect to Supabase (Project URL + anon key)
- [ ] Add environment variables:
  - [ ] `VITE_SUPABASE_URL`
  - [ ] `VITE_SUPABASE_ANON_KEY`

### GitHub Repository

- [ ] Create repo: `github.com/ZakShiva/babaji-kriya-yoga`
- [ ] Connect Lovable to GitHub
- [ ] Setup `.gitignore`:
  ```
  node_modules/
  .env
  .env.local
  dist/
  android/build/
  ios/build/
  *.jks
  *.keystore
  ```
- [ ] Initial commit with project structure

### Content Preparation

- [ ] The One: Create 144 Kriya Techniques spreadsheet
- [ ] The One: Confirm permission to scrape babajiskriyayoga.net
- [ ] Claude: Write scraping scripts
- [ ] Claude: Test import pipeline

### Beta Testing

- [ ] Recruit 5-10 beta testers (mix of L0, L1, L2, L3)
- [ ] Create Google Play Internal Testing track
- [ ] Send invite links
- [ ] Collect feedback

---

## NEXT ACTIONS

### Immediate (Next 30 minutes)

1. **Review this document** — The One reads, confirms architecture
2. **Execute SQL migrations** — Claude provides migration files, The One runs in Supabase SQL Editor
3. **Confirm content strategy** — The One confirms timeline for 144 techniques spreadsheet

### This Week

1. **Lovable project setup** — Create project, connect Supabase
2. **Build Home screen** — Sadhana tracker UI (mockup data)
3. **Build Mala counter** — Visual circle, tap interaction, haptic feedback
4. **Auth flow** — Signup, login, magic link

### Next 2 Weeks

1. **Complete 11 screens** — All UI components
2. **Edge Functions** — AI Assistant, translation
3. **Placeholder content** — Mock data for testing

### Next 4 Weeks

1. **Content import** — Real data (144 techniques, articles, Siddha bios)
2. **Beta testing** — Internal Testing track, 5-10 users
3. **Polish + fixes** — Based on feedback

### Next 6-8 Weeks

1. **Production launch** — Google Play + App Store
2. **Teacher content** — Manual upload, AI fine-tuning
3. **V2 features** — Timer guidato, audio cues

---

## APPENDIX

### Key Contacts

- **The One (ZakShiva):** Project owner, developer, content provider
- **amica:** Admin role, content oversight, potential book rights holder

### Useful Commands

```bash
# Supabase CLI
supabase login
supabase link --project-ref [project-id]
supabase db push
supabase functions deploy ai-assistant

# Lovable
# (UI-based, no CLI)

# Git
git status
git add .
git commit -m "message"
git push origin main

# Python (content scripts)
python3 scripts/scrape_siddha.py
python3 scripts/import_library.py
python3 scripts/generate_embeddings.py
```

### Important Links

- **Supabase Dashboard:** https://supabase.com/dashboard/project/[project-id]
- **Lovable Project:** https://lovable.dev/projects/[project-id]
- **GitHub Repo:** https://github.com/ZakShiva/babaji-kriya-yoga
- **Reference Site:** https://www.babajiskriyayoga.net/italian/

---

**END OF ARCHITECTURE DOCUMENT**

This document is the single source of truth for Babaji's Kriya Yoga app development. Update it as the project evolves.

**Version Control:** Commit to GitHub after every major milestone.

**Next Document:** SQL Migrations (001-012.sql) — ready in 20 minutes.
