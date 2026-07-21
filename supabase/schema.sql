-- WeddingAI — Supabase Schema
-- Run this entire file in Supabase SQL Editor

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- coordinators
CREATE TABLE IF NOT EXISTS coordinators (
  coordinator_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id   UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name           TEXT NOT NULL,
  email          TEXT UNIQUE NOT NULL,
  role           TEXT DEFAULT 'coordinator' CHECK (role IN ('coordinator','admin')),
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- leads
CREATE TABLE IF NOT EXISTS leads (
  lead_id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source         TEXT NOT NULL CHECK (source IN ('whatsapp','email','website')),
  sender_name    TEXT,
  sender_phone   TEXT,
  sender_email   TEXT,
  raw_message    TEXT,
  classification TEXT CHECK (classification IN ('spam','unqualified','qualified','hot')),
  confidence     FLOAT DEFAULT 0,
  status         TEXT DEFAULT 'new' CHECK (status IN (
                   'new','intake','proposal_ready','proposal_sent','negotiating','booked','lost')),
  coordinator_id UUID REFERENCES coordinators(coordinator_id),
  received_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_leads_status ON leads(status);
CREATE INDEX idx_leads_received_at ON leads(received_at DESC);

-- lead_profiles
CREATE TABLE IF NOT EXISTS lead_profiles (
  profile_id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id      UUID REFERENCES leads(lead_id) ON DELETE CASCADE UNIQUE,
  wedding_date DATE,
  guest_count  INT,
  budget_min   NUMERIC(12,2),
  budget_max   NUMERIC(12,2),
  style_tags   TEXT[] DEFAULT '{}',
  location     TEXT,
  notes        TEXT,
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

-- lead_events (CRM timeline)
CREATE TABLE IF NOT EXISTS lead_events (
  event_id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id     UUID REFERENCES leads(lead_id) ON DELETE CASCADE,
  event_type  TEXT NOT NULL,
  description TEXT,
  actor       TEXT,
  metadata    JSONB DEFAULT '{}',
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_lead_events_lead ON lead_events(lead_id);

-- vendors
CREATE TABLE IF NOT EXISTS vendors (
  vendor_id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name               TEXT NOT NULL,
  category           TEXT NOT NULL,
  style_tags         TEXT[] DEFAULT '{}',
  budget_min         NUMERIC(12,2) DEFAULT 0,
  budget_max         NUMERIC(12,2) DEFAULT 999999,
  location           TEXT,
  phone              TEXT,
  email              TEXT,
  rating             FLOAT DEFAULT 0 CHECK (rating >= 0 AND rating <= 5),
  is_active          BOOLEAN DEFAULT TRUE,
  pinecone_synced_at TIMESTAMPTZ,
  updated_at         TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_vendors_category ON vendors(category);

-- vendor_availability
CREATE TABLE IF NOT EXISTS vendor_availability (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id    UUID REFERENCES vendors(vendor_id) ON DELETE CASCADE,
  wedding_date DATE NOT NULL,
  status       TEXT DEFAULT 'unknown' CHECK (status IN ('available','unavailable','no_response','confirmed')),
  lead_id      UUID REFERENCES leads(lead_id),
  checked_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(vendor_id, wedding_date, lead_id)
);

-- proposals
CREATE TABLE IF NOT EXISTS proposals (
  proposal_id  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id      UUID REFERENCES leads(lead_id) ON DELETE CASCADE,
  version      INT DEFAULT 1,
  content_json JSONB DEFAULT '{}',
  pdf_url      TEXT,
  status       TEXT DEFAULT 'draft' CHECK (status IN ('draft','flagged','approved','sent','accepted','rejected')),
  approved_by  UUID REFERENCES coordinators(coordinator_id),
  flag_reason  TEXT,
  generated_at TIMESTAMPTZ DEFAULT NOW(),
  approved_at  TIMESTAMPTZ,
  sent_at      TIMESTAMPTZ
);
CREATE INDEX idx_proposals_lead ON proposals(lead_id);

-- agent_states (LangGraph checkpoints)
CREATE TABLE IF NOT EXISTS agent_states (
  engagement_id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id             UUID REFERENCES leads(lead_id) ON DELETE CASCADE UNIQUE,
  current_phase       TEXT DEFAULT 'intake',
  state_json          JSONB DEFAULT '{}',
  api_spend_inr       FLOAT DEFAULT 0,
  message_count_today INT DEFAULT 0,
  loop_count          INT DEFAULT 0,
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- approvals (Tier 2 gates)
CREATE TABLE IF NOT EXISTS approvals (
  approval_id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id        UUID REFERENCES leads(lead_id) ON DELETE CASCADE,
  action_type    TEXT NOT NULL,
  action_payload JSONB DEFAULT '{}',
  status         TEXT DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','expired')),
  coordinator_id UUID REFERENCES coordinators(coordinator_id),
  requested_at   TIMESTAMPTZ DEFAULT NOW(),
  expires_at     TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '24 hours'),
  resolved_at    TIMESTAMPTZ
);
CREATE INDEX idx_approvals_status ON approvals(status);

-- audit_log (append-only)
CREATE TABLE IF NOT EXISTS audit_log (
  log_id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id       TEXT,
  tool_name      TEXT,
  input_hash     TEXT,
  output_hash    TEXT,
  lead_id        UUID REFERENCES leads(lead_id),
  coordinator_id UUID REFERENCES coordinators(coordinator_id),
  status         TEXT CHECK (status IN ('success','failed','rolled_back')),
  created_at     TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_audit_log_lead ON audit_log(lead_id);

-- feedback
CREATE TABLE IF NOT EXISTS feedback (
  feedback_id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id        UUID REFERENCES leads(lead_id),
  coordinator_id UUID REFERENCES coordinators(coordinator_id),
  rating         TEXT CHECK (rating IN ('up','down')),
  comment        TEXT,
  target_type    TEXT,
  target_id      UUID,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- auto-update trigger
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_leads_upd BEFORE UPDATE ON leads FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_vendors_upd BEFORE UPDATE ON vendors FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_agent_states_upd BEFORE UPDATE ON agent_states FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- RLS
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE coordinators ENABLE ROW LEVEL SECURITY;

CREATE POLICY "auth_read_leads" ON leads FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "auth_read_proposals" ON proposals FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "auth_all_vendors" ON vendors FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "auth_all_approvals" ON approvals FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "audit_insert" ON audit_log FOR INSERT WITH CHECK (auth.role() IN ('authenticated','service_role'));
CREATE POLICY "audit_select" ON audit_log FOR SELECT USING (auth.role() = 'authenticated');

-- Sample vendors
INSERT INTO vendors (name,category,style_tags,budget_min,budget_max,location,phone,email,rating) VALUES
('Royal Moments Photography','photography',ARRAY['luxury','traditional'],50000,150000,'Mumbai','+919876543210','royal@example.com',4.8),
('Boho Clicks Studio','photography',ARRAY['boho','destination'],30000,80000,'Goa','+919876543211','boho@example.com',4.6),
('Grand Feast Catering','catering',ARRAY['luxury','traditional'],80000,300000,'Mumbai','+919876543212','feast@example.com',4.9),
('Garden Bites','catering',ARRAY['boho','outdoor'],40000,120000,'Pune','+919876543213','garden@example.com',4.4),
('Petal Paradise Decor','decoration',ARRAY['luxury','floral'],60000,200000,'Mumbai','+919876543214','petal@example.com',4.7),
('Rustic Charm Events','decoration',ARRAY['boho','rustic'],25000,90000,'Goa','+919876543215','rustic@example.com',4.5),
('Star Beats DJ','music',ARRAY['luxury','traditional','boho'],20000,60000,'Mumbai','+919876543216','starbeats@example.com',4.3),
('Strings & Beats Band','music',ARRAY['luxury','destination'],40000,120000,'Delhi','+919876543217','strings@example.com',4.8),
('Bridal Glow Makeup','makeup',ARRAY['luxury','traditional'],15000,45000,'Mumbai','+919876543218','glow@example.com',4.9),
('Natural Beauty Studio','makeup',ARRAY['boho','natural'],8000,25000,'Pune','+919876543219','natural@example.com',4.6);
