-- =====================================================
-- 默认用户（首次启动可直接登录）
--   admin@local.com / admin123   -> 角色: admin
--   user@local.com  / user123    -> 角色: free
--
-- ⚠️ 上线前请改密码或删除！
--   修改：UPDATE users SET password_hash='<新hash>' WHERE email=...;
--   生成新 hash：python -c "import bcrypt; print(bcrypt.hashpw(b'你的密码', bcrypt.gensalt()).decode())"
-- =====================================================

INSERT INTO users (email, password_hash, full_name, role)
VALUES
  ('admin@local.com',
   '$2b$12$mqPHgsqvIknqpSmeWiMTruE89Veo7ZKgWy9p72SvMtGyMp23KxCky',
   '管理员',
   'admin'),
  ('user@local.com',
   '$2b$12$Qd0c6AYoC5bXoIQD/r36e.ctqkLA4UNuDmQ/qId3sloZrSqhP4dHO',
   '普通用户',
   'free')
ON CONFLICT (email) DO NOTHING;
