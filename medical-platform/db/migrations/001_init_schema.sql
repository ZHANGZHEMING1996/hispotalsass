-- =====================================================
-- 全国医疗信息聚合平台 - 初始化 Schema
-- Version: 0.1.0 (MVP)
-- DB: PostgreSQL 14+
-- =====================================================

-- 扩展（用于全文检索/中文模糊匹配，可选但推荐）
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- =====================================================
-- 1. 行政区划（省/市），方便筛选下拉与一致性
-- =====================================================
CREATE TABLE IF NOT EXISTS regions (
    id           SERIAL PRIMARY KEY,
    province     VARCHAR(50)  NOT NULL,
    city         VARCHAR(50)  NOT NULL,
    code         VARCHAR(20)  UNIQUE,            -- 行政区划代码，如 320100
    UNIQUE (province, city)
);

CREATE INDEX IF NOT EXISTS idx_regions_province ON regions(province);

-- =====================================================
-- 2. 科室字典
-- =====================================================
CREATE TABLE IF NOT EXISTS departments (
    id           SERIAL PRIMARY KEY,
    name         VARCHAR(100) NOT NULL UNIQUE,   -- 心内科 / 肿瘤科 ...
    category     VARCHAR(50),                    -- 内科/外科/妇产...
    description  TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_departments_name_trgm
    ON departments USING gin (name gin_trgm_ops);

-- =====================================================
-- 3. 医院主表
-- =====================================================
CREATE TABLE IF NOT EXISTS hospitals (
    id           SERIAL PRIMARY KEY,
    name         VARCHAR(255) NOT NULL,
    province     VARCHAR(50)  NOT NULL,
    city         VARCHAR(50)  NOT NULL,
    address      VARCHAR(255),
    level        VARCHAR(20),                    -- 三甲 / 三乙 / 二甲 ...
    type         VARCHAR(50),                    -- 综合医院 / 专科 / 中医
    is_public    BOOLEAN DEFAULT TRUE,           -- 公立/私立
    phone        VARCHAR(50),
    website      VARCHAR(255),
    description  TEXT,
    tags         TEXT[],                         -- 优势标签：{"肿瘤强","心外科强"}
    rating       NUMERIC(3,2),                   -- 0.00 - 5.00
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (name, city)
);

CREATE INDEX IF NOT EXISTS idx_hospitals_province_city ON hospitals(province, city);
CREATE INDEX IF NOT EXISTS idx_hospitals_level         ON hospitals(level);
CREATE INDEX IF NOT EXISTS idx_hospitals_name_trgm     ON hospitals USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_hospitals_tags          ON hospitals USING gin (tags);

-- =====================================================
-- 4. 医院 - 科室 多对多
-- =====================================================
CREATE TABLE IF NOT EXISTS hospital_departments (
    id            SERIAL PRIMARY KEY,
    hospital_id   INT NOT NULL REFERENCES hospitals(id)   ON DELETE CASCADE,
    department_id INT NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    is_key        BOOLEAN DEFAULT FALSE,          -- 是否重点学科
    UNIQUE (hospital_id, department_id)
);

CREATE INDEX IF NOT EXISTS idx_hd_hospital   ON hospital_departments(hospital_id);
CREATE INDEX IF NOT EXISTS idx_hd_department ON hospital_departments(department_id);

-- =====================================================
-- 5. 医生表
-- =====================================================
CREATE TABLE IF NOT EXISTS doctors (
    id               SERIAL PRIMARY KEY,
    name             VARCHAR(100) NOT NULL,
    hospital_id      INT NOT NULL REFERENCES hospitals(id)   ON DELETE CASCADE,
    department_id    INT          REFERENCES departments(id) ON DELETE SET NULL,
    title            VARCHAR(50),                 -- 主任医师 / 副主任医师 / 主治
    gender           VARCHAR(10),
    specialties      TEXT,                        -- 擅长领域（自由文本）
    specialty_tags   TEXT[],                      -- 结构化标签 {"肺癌","靶向治疗"}
    experience_years INT,
    bio              TEXT,
    avatar_url       VARCHAR(255),
    rating           NUMERIC(3,2),
    is_verified      BOOLEAN DEFAULT FALSE,       -- 是否已核验
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_doctors_hospital      ON doctors(hospital_id);
CREATE INDEX IF NOT EXISTS idx_doctors_department    ON doctors(department_id);
CREATE INDEX IF NOT EXISTS idx_doctors_title         ON doctors(title);
CREATE INDEX IF NOT EXISTS idx_doctors_name_trgm     ON doctors USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_doctors_specialty_tags ON doctors USING gin (specialty_tags);

-- =====================================================
-- 6. 用户与订阅
-- =====================================================
CREATE TABLE IF NOT EXISTS users (
    id              SERIAL PRIMARY KEY,
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   TEXT         NOT NULL,
    full_name       VARCHAR(100),
    role            VARCHAR(20)  NOT NULL DEFAULT 'free',  -- free / paid / admin
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    last_login_at   TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

CREATE TABLE IF NOT EXISTS subscriptions (
    id          SERIAL PRIMARY KEY,
    user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan        VARCHAR(50) NOT NULL,    -- free / pro_monthly / pro_yearly / enterprise
    status      VARCHAR(20) NOT NULL DEFAULT 'active', -- active / canceled / expired
    start_date  TIMESTAMPTZ NOT NULL DEFAULT now(),
    end_date    TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user   ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);

-- =====================================================
-- 7. 搜索/调用日志（计费 + 行为分析）
-- =====================================================
CREATE TABLE IF NOT EXISTS search_logs (
    id          BIGSERIAL PRIMARY KEY,
    user_id     INT REFERENCES users(id) ON DELETE SET NULL,
    keyword     TEXT,
    filters     JSONB,                   -- {"province":"江苏","level":"三甲"}
    result_count INT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_search_logs_user    ON search_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_search_logs_created ON search_logs(created_at);

-- =====================================================
-- 8. updated_at 自动更新触发器
-- =====================================================
CREATE OR REPLACE FUNCTION trg_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS hospitals_updated_at ON hospitals;
CREATE TRIGGER hospitals_updated_at
    BEFORE UPDATE ON hospitals
    FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();

DROP TRIGGER IF EXISTS doctors_updated_at ON doctors;
CREATE TRIGGER doctors_updated_at
    BEFORE UPDATE ON doctors
    FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();
