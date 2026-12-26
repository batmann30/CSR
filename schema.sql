-- ============================================================================
-- CSR CONNECT: DATABASE SCHEMA (POSTGRESQL)
-- Compliant with Section 135 and Schedule VII of the Indian Companies Act, 2013
-- ============================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ----------------------------------------------------------------------------
-- ENUM TYPES
-- ----------------------------------------------------------------------------
CREATE TYPE user_role AS ENUM ('admin', 'corporate', 'ngo');
CREATE TYPE organization_type AS ENUM ('corporate', 'ngo');
CREATE TYPE verification_status AS ENUM ('pending', 'verified', 'rejected');
CREATE TYPE project_status AS ENUM ('draft', 'pending_approval', 'active', 'funded', 'completed', 'flagged');
CREATE TYPE pledge_status AS ENUM ('pledged', 'accepted', 'rejected', 'disbursed', 'completed');
CREATE TYPE milestone_status AS ENUM ('pending', 'in_progress', 'completed', 'verified');
CREATE TYPE document_type AS ENUM (
    'csr_1_certificate', 
    'darpan_id_proof', 
    'section_80g', 
    'section_12a', 
    'pan_card', 
    'mou_agreement', 
    'fund_utilization_receipt', 
    'impact_photo', 
    'audit_report'
);

-- ----------------------------------------------------------------------------
-- 1. CATEGORIES (India CSR Schedule VII Aligned)
-- ----------------------------------------------------------------------------
CREATE TABLE categories (
    id VARCHAR(50) PRIMARY KEY,
    schedule_item VARCHAR(20) NOT NULL, -- e.g. 'Item (i)', 'Item (ii)'
    name VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    icon VARCHAR(50) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 2. ORGANIZATIONS
-- ----------------------------------------------------------------------------
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    type organization_type NOT NULL,
    registration_number VARCHAR(100),       -- CIN for corporates, Trust/Society/Sec 8 for NGOs
    darpan_id VARCHAR(50),                 -- NITI Aayog NGO-Darpan ID
    csr_1_number VARCHAR(50),              -- MCA Form CSR-1 Registration Number
    pan_number VARCHAR(20),                -- Income Tax PAN
    section_80g_number VARCHAR(50),        -- 80G Tax Exemption Certificate Ref
    section_12a_number VARCHAR(50),        -- 12A Certificate Ref
    verification_status verification_status DEFAULT 'pending',
    rejection_reason TEXT,
    website VARCHAR(255),
    logo_url TEXT,
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(100) NOT NULL,           -- e.g. Maharashtra, Karnataka, Delhi
    pincode VARCHAR(10),
    contact_email VARCHAR(255) NOT NULL,
    contact_phone VARCHAR(20),
    annual_csr_budget NUMERIC(15, 2) DEFAULT 0, -- For Corporates (in INR)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_orgs_type ON organizations(type);
CREATE INDEX idx_orgs_verification ON organizations(verification_status);
CREATE INDEX idx_orgs_state ON organizations(state);

-- ----------------------------------------------------------------------------
-- 3. USERS
-- ----------------------------------------------------------------------------
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    role user_role NOT NULL,
    organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
    designation VARCHAR(100),
    phone VARCHAR(20),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_org ON users(organization_id);

-- ----------------------------------------------------------------------------
-- 4. PROJECTS / INITIATIVES
-- ----------------------------------------------------------------------------
CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ngo_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    summary VARCHAR(500) NOT NULL,
    description TEXT NOT NULL,
    category_id VARCHAR(50) NOT NULL REFERENCES categories(id),
    target_budget NUMERIC(15, 2) NOT NULL,    -- In INR
    raised_amount NUMERIC(15, 2) DEFAULT 0,   -- Cumulative accepted/disbursed in INR
    currency VARCHAR(10) DEFAULT 'INR',
    state VARCHAR(100) NOT NULL,              -- State of implementation
    district VARCHAR(100),
    expected_beneficiaries INTEGER NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status project_status DEFAULT 'pending_approval',
    is_featured BOOLEAN DEFAULT FALSE,
    cover_image TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_projects_ngo ON projects(ngo_id);
CREATE INDEX idx_projects_category ON projects(category_id);
CREATE INDEX idx_projects_status ON projects(status);
CREATE INDEX idx_projects_state ON projects(state);
CREATE INDEX idx_projects_budget ON projects(target_budget);

-- ----------------------------------------------------------------------------
-- 5. PLEDGES / CSR FUNDING
-- ----------------------------------------------------------------------------
CREATE TABLE pledges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    corporate_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    pledged_by_user_id UUID NOT NULL REFERENCES users(id),
    amount NUMERIC(15, 2) NOT NULL,           -- Amount in INR
    currency VARCHAR(10) DEFAULT 'INR',
    status pledge_status DEFAULT 'pledged',
    corporate_notes TEXT,
    ngo_notes TEXT,
    csr_cycle VARCHAR(20),                   -- e.g. 'FY 2025-26'
    agreement_reference VARCHAR(100),
    disbursed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_pledges_project ON pledges(project_id);
CREATE INDEX idx_pledges_corp ON pledges(corporate_id);
CREATE INDEX idx_pledges_status ON pledges(status);

-- ----------------------------------------------------------------------------
-- 6. MILESTONES
-- ----------------------------------------------------------------------------
CREATE TABLE milestones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    target_date DATE NOT NULL,
    completion_date DATE,
    weight_percentage NUMERIC(5, 2) NOT NULL, -- e.g. 25.00%
    funds_allocated NUMERIC(15, 2) DEFAULT 0,
    status milestone_status DEFAULT 'pending',
    proof_description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_milestones_project ON milestones(project_id);
CREATE INDEX idx_milestones_status ON milestones(status);

-- ----------------------------------------------------------------------------
-- 7. IMPACT REPORTS
-- ----------------------------------------------------------------------------
CREATE TABLE impact_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    reporting_period VARCHAR(100) NOT NULL,   -- e.g. 'Q2 FY 2025-26'
    beneficiaries_reached INTEGER NOT NULL,
    funds_utilized NUMERIC(15, 2) NOT NULL,
    narrative_summary TEXT NOT NULL,
    metrics_data JSONB DEFAULT '{}'::jsonb,   -- Key-value outcome metrics
    media_urls TEXT[] DEFAULT ARRAY[]::TEXT[],
    verified_by_admin BOOLEAN DEFAULT FALSE,
    submitted_by_user_id UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_impact_project ON impact_reports(project_id);

-- ----------------------------------------------------------------------------
-- 8. DOCUMENTS (Verification, Compliance & Receipts)
-- ----------------------------------------------------------------------------
CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    milestone_id UUID REFERENCES milestones(id) ON DELETE CASCADE,
    impact_report_id UUID REFERENCES impact_reports(id) ON DELETE CASCADE,
    document_type document_type NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_url TEXT NOT NULL,
    file_size_bytes BIGINT,
    verification_status verification_status DEFAULT 'pending',
    rejection_reason TEXT,
    uploaded_by_user_id UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_documents_org ON documents(organization_id);
CREATE INDEX idx_documents_project ON documents(project_id);
CREATE INDEX idx_documents_type ON documents(document_type);

-- ----------------------------------------------------------------------------
-- SCHEDULE VII INITIAL SEED DATA
-- ----------------------------------------------------------------------------
INSERT INTO categories (id, schedule_item, name, description, icon) VALUES
('hunger-health', 'Item (i)', 'Eradicating Hunger, Poverty & Healthcare', 'Promoting preventive healthcare, malnutrition eradication, sanitation, and provision of safe drinking water.', 'HeartPulse'),
('education-skills', 'Item (ii)', 'Promoting Education & Livelihood Skills', 'Primary/secondary education, special education, employment enhancing vocational skills, and youth employability.', 'GraduationCap'),
('gender-equality', 'Item (iii)', 'Gender Equality & Women Empowerment', 'Setting up shelters and hostels for women and orphans; day care centres and facilities for senior citizens.', 'Users'),
('environmental-sustainability', 'Item (iv)', 'Environmental Sustainability & Ecology', 'Conservation of natural resources, soil/water rejuvenation, agroforestry, renewable energy, and animal welfare.', 'Leaf'),
('heritage-art', 'Item (v)', 'Protection of National Heritage & Culture', 'Restoration of historical sites and traditional arts/handicrafts, promoting cultural artisans and libraries.', 'Landmark'),
('armed-forces-veterans', 'Item (vi)', 'Armed Forces Veterans & War Widows', 'Measures and rehabilitation for the benefit of armed forces veterans, war widows and their dependants.', 'ShieldCheck'),
('rural-sports', 'Item (vii)', 'Sports Promotion & Athlete Training', 'Training to promote rural sports, nationally recognized sports, paralympic sports, and Olympic training.', 'Trophy'),
('technology-incubators', 'Item (ix)', 'Technology Incubators & Research Funds', 'Contributions to academic incubators approved by central govt, DST, ICMR, CSIR, and IIT research labs.', 'Cpu'),
('rural-development', 'Item (x)', 'Rural Development Projects', 'Holistic rural infrastructure, agricultural water security, community development, and solar electrification.', 'Building2'),
('slum-development', 'Item (xi)', 'Slum Area Development', 'Urban improvement, housing, sanitation, and livelihood upliftment in notified slum areas.', 'Home'),
('disaster-management', 'Item (xii)', 'Disaster Management & Relief', 'Preparedness, rapid disaster relief, rehabilitation, and long-term climate reconstruction activities.', 'CloudRain');
