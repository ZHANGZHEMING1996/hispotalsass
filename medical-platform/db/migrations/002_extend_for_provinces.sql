-- =====================================================
-- 002. 省级元数据表 + hospitals 扩列
-- 配合「全国地图」首页与「省份三甲医院」详情页所需的字段
-- =====================================================

-- ---------- 1. 省级元数据 ----------
-- 用 name(全称) 做主键：北京市 / 广西壮族自治区 / 香港特别行政区 ...
-- 这与 ECharts/datav GeoJSON feature.name 一一对应
CREATE TABLE IF NOT EXISTS provinces (
    name              VARCHAR(60)  PRIMARY KEY,
    short_name        VARCHAR(20)  NOT NULL UNIQUE,         -- 简称：北京 / 广西 / 香港
    kind              VARCHAR(20)  NOT NULL,                -- province / municipality / autonomous / sar
    blurb             TEXT,                                 -- 省级简介
    top_doctors       INTEGER      NOT NULL DEFAULT 0,      -- 高级职称医生数
    key_departments   INTEGER      NOT NULL DEFAULT 0,      -- 重点学科数
    sort_order        INTEGER      NOT NULL DEFAULT 0,      -- 排序（地图列表用）
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CHECK (kind IN ('province', 'municipality', 'autonomous', 'sar'))
);

CREATE INDEX IF NOT EXISTS idx_provinces_kind       ON provinces(kind);
CREATE INDEX IF NOT EXISTS idx_provinces_sort_order ON provinces(sort_order);

-- ---------- 2. 医院扩列：床位 / 建院年份 ----------
ALTER TABLE hospitals
    ADD COLUMN IF NOT EXISTS beds      INTEGER,
    ADD COLUMN IF NOT EXISTS founded   INTEGER;

COMMENT ON COLUMN hospitals.beds    IS '床位数';
COMMENT ON COLUMN hospitals.founded IS '建院年份';

-- ---------- 3. 触发器：updated_at 自动维护 ----------
DROP TRIGGER IF EXISTS provinces_updated_at ON provinces;
CREATE TRIGGER provinces_updated_at
    BEFORE UPDATE ON provinces
    FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();

-- ---------- 4. 外键约束：hospitals.province → provinces.name ----------
-- 老数据可能没有完全匹配的省全称，先以 NOT VALID 加约束，迁移期不阻塞，
-- 后续逐条修复后再 VALIDATE CONSTRAINT。
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
          FROM pg_constraint
         WHERE conname = 'hospitals_province_fkey'
    ) THEN
        ALTER TABLE hospitals
          ADD CONSTRAINT hospitals_province_fkey
          FOREIGN KEY (province) REFERENCES provinces(name)
          ON UPDATE CASCADE
          ON DELETE RESTRICT
          NOT VALID;
    END IF;
END$$;

-- ---------- 5. 视图：每省 三甲数量 / 总医院数 / 平均评分（汇总） ----------
-- Map 首页热力着色直接 SELECT * FROM v_province_stats 一次性拿全
CREATE OR REPLACE VIEW v_province_stats AS
SELECT
    p.name,
    p.short_name,
    p.kind,
    p.blurb,
    p.top_doctors,
    p.key_departments,
    p.sort_order,
    COALESCE(SUM(CASE WHEN h.level = '三甲' THEN 1 ELSE 0 END), 0)::INT AS tier3_count,
    COALESCE(COUNT(h.id), 0)::INT                                       AS hospital_count,
    ROUND(AVG(h.rating)::NUMERIC, 2)                                    AS avg_rating
FROM provinces p
LEFT JOIN hospitals h ON h.province = p.name
GROUP BY p.name, p.short_name, p.kind, p.blurb,
         p.top_doctors, p.key_departments, p.sort_order;
