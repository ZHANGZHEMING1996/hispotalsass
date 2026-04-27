-- =====================================================
-- 种子数据：方便启动后立即看到效果
-- 范围：江苏省（南京/苏州）+ 浙江省（杭州）少量样例
-- =====================================================

-- 行政区划
INSERT INTO regions (province, city, code) VALUES
    ('江苏省', '南京市', '320100'),
    ('江苏省', '苏州市', '320500'),
    ('浙江省', '杭州市', '330100')
ON CONFLICT (province, city) DO NOTHING;

-- 科室
INSERT INTO departments (name, category, description) VALUES
    ('心内科',   '内科', '心脏内科疾病诊疗'),
    ('心外科',   '外科', '心脏外科手术'),
    ('肿瘤科',   '内科', '恶性肿瘤综合诊疗'),
    ('神经内科', '内科', '脑血管/神经系统疾病'),
    ('骨科',     '外科', '骨与关节疾病'),
    ('妇产科',   '妇产', '妇科疾病与产科'),
    ('儿科',     '儿科', '儿童常见病与重症')
ON CONFLICT (name) DO NOTHING;

-- 医院
INSERT INTO hospitals (name, province, city, address, level, type, is_public, tags, rating) VALUES
    ('江苏省人民医院',          '江苏省', '南京市', '南京市鼓楼区广州路300号', '三甲', '综合医院', TRUE,  ARRAY['心血管强','综合实力强'], 4.7),
    ('南京鼓楼医院',            '江苏省', '南京市', '南京市鼓楼区中山路321号', '三甲', '综合医院', TRUE,  ARRAY['心胸外科强','骨科强'],   4.6),
    ('苏州大学附属第一医院',    '江苏省', '苏州市', '苏州市姑苏区平海路899号', '三甲', '综合医院', TRUE,  ARRAY['血液病强'],              4.5),
    ('浙江大学医学院附属第一医院','浙江省', '杭州市', '杭州市上城区庆春路79号', '三甲', '综合医院', TRUE,  ARRAY['肝胆外科强','感染病强'], 4.8)
ON CONFLICT (name, city) DO NOTHING;

-- 医院-科室关联（用名字 join，避免硬编码 id）
INSERT INTO hospital_departments (hospital_id, department_id, is_key)
SELECT h.id, d.id, TRUE
FROM hospitals h, departments d
WHERE (h.name = '江苏省人民医院'        AND d.name IN ('心内科','心外科','肿瘤科'))
   OR (h.name = '南京鼓楼医院'           AND d.name IN ('心外科','骨科','神经内科'))
   OR (h.name = '苏州大学附属第一医院'   AND d.name IN ('肿瘤科','心内科'))
   OR (h.name = '浙江大学医学院附属第一医院' AND d.name IN ('肿瘤科','心内科','神经内科'))
ON CONFLICT (hospital_id, department_id) DO NOTHING;

-- 医生
INSERT INTO doctors (name, hospital_id, department_id, title, gender, specialties, specialty_tags, experience_years, is_verified, rating)
SELECT '张主任', h.id, d.id, '主任医师', '男',
       '冠心病介入治疗、心律失常',
       ARRAY['冠心病','心律失常','介入治疗'],
       25, TRUE, 4.8
FROM hospitals h JOIN departments d ON d.name = '心内科'
WHERE h.name = '江苏省人民医院'
ON CONFLICT DO NOTHING;

INSERT INTO doctors (name, hospital_id, department_id, title, gender, specialties, specialty_tags, experience_years, is_verified, rating)
SELECT '李主任', h.id, d.id, '主任医师', '男',
       '冠脉搭桥、瓣膜手术',
       ARRAY['冠脉搭桥','瓣膜手术'],
       30, TRUE, 4.9
FROM hospitals h JOIN departments d ON d.name = '心外科'
WHERE h.name = '南京鼓楼医院'
ON CONFLICT DO NOTHING;

INSERT INTO doctors (name, hospital_id, department_id, title, gender, specialties, specialty_tags, experience_years, is_verified, rating)
SELECT '王教授', h.id, d.id, '主任医师', '女',
       '肺癌靶向治疗、免疫治疗',
       ARRAY['肺癌','靶向治疗','免疫治疗'],
       22, TRUE, 4.9
FROM hospitals h JOIN departments d ON d.name = '肿瘤科'
WHERE h.name = '浙江大学医学院附属第一医院'
ON CONFLICT DO NOTHING;

INSERT INTO doctors (name, hospital_id, department_id, title, gender, specialties, specialty_tags, experience_years, is_verified, rating)
SELECT '陈医生', h.id, d.id, '副主任医师', '女',
       '乳腺癌综合治疗',
       ARRAY['乳腺癌','化疗'],
       15, TRUE, 4.6
FROM hospitals h JOIN departments d ON d.name = '肿瘤科'
WHERE h.name = '苏州大学附属第一医院'
ON CONFLICT DO NOTHING;
