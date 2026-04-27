#!/usr/bin/env bash
# =================================================================
# 一键初始化本地 PostgreSQL（Homebrew 安装版）
#   - 检查 / 安装 PostgreSQL
#   - 创建数据库 + 业务用户
#   - 跑 schema 迁移
#   - 跑 seed 种子数据
# 用法：bash scripts/setup_db.sh
# =================================================================
set -euo pipefail

PG_VERSION="${PG_VERSION:-16}"
DB_NAME="${DB_NAME:-medical_platform}"
DB_USER="${DB_USER:-medical}"
DB_PASS="${DB_PASS:-medical_dev_pwd}"

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
MIG_DIR="$ROOT_DIR/db/migrations"
SEED_DIR="$ROOT_DIR/db/seeds"

echo "==> 项目根目录：$ROOT_DIR"

# ---------- 1. 安装 PostgreSQL ----------
if ! command -v brew >/dev/null 2>&1; then
  echo "❌ 未检测到 Homebrew。先安装：https://brew.sh/"
  exit 1
fi

if ! brew list "postgresql@${PG_VERSION}" >/dev/null 2>&1; then
  echo "==> 安装 postgresql@${PG_VERSION} ..."
  brew install "postgresql@${PG_VERSION}"
else
  echo "==> postgresql@${PG_VERSION} 已安装"
fi

# 让 psql / pg_ctl 等命令可用
PG_PREFIX="$(brew --prefix postgresql@${PG_VERSION})"
export PATH="$PG_PREFIX/bin:$PATH"

# ---------- 2. 启动服务 ----------
echo "==> 启动 PostgreSQL 服务 ..."
brew services start "postgresql@${PG_VERSION}" >/dev/null

# 等待 ready
for i in {1..15}; do
  if pg_isready -q; then break; fi
  sleep 1
done
pg_isready || { echo "❌ Postgres 未就绪"; exit 1; }
echo "==> Postgres 已就绪"

# ---------- 3. 创建用户 + 数据库 ----------
# Homebrew 装的 postgres 默认超级用户是当前 mac 用户名
SUPERUSER="$(whoami)"

echo "==> 创建用户 $DB_USER（如已存在会跳过） ..."
psql -d postgres -U "$SUPERUSER" -tAc \
  "SELECT 1 FROM pg_roles WHERE rolname='${DB_USER}'" | grep -q 1 \
  || psql -d postgres -U "$SUPERUSER" \
        -c "CREATE ROLE ${DB_USER} WITH LOGIN PASSWORD '${DB_PASS}';"

echo "==> 创建数据库 $DB_NAME ..."
psql -d postgres -U "$SUPERUSER" -tAc \
  "SELECT 1 FROM pg_database WHERE datname='${DB_NAME}'" | grep -q 1 \
  || psql -d postgres -U "$SUPERUSER" \
        -c "CREATE DATABASE ${DB_NAME} OWNER ${DB_USER} ENCODING 'UTF8';"

psql -d postgres -U "$SUPERUSER" \
  -c "GRANT ALL PRIVILEGES ON DATABASE ${DB_NAME} TO ${DB_USER};"

# ---------- 4. 跑 migrations ----------
echo "==> 执行 schema 迁移 ..."
for f in "$MIG_DIR"/*.sql; do
  echo "   - $f"
  PGPASSWORD="$DB_PASS" psql -h localhost -U "$DB_USER" -d "$DB_NAME" -v ON_ERROR_STOP=1 -f "$f"
done

# ---------- 5. 跑 seeds ----------
echo "==> 写入种子数据 ..."
for f in "$SEED_DIR"/*.sql; do
  echo "   - $f"
  PGPASSWORD="$DB_PASS" psql -h localhost -U "$DB_USER" -d "$DB_NAME" -v ON_ERROR_STOP=1 -f "$f"
done

# ---------- 6. 完成 ----------
cat <<EOF

✅ 初始化完成！

  数据库连接串（DATABASE_URL）：
    postgresql+psycopg://${DB_USER}:${DB_PASS}@localhost:5432/${DB_NAME}

  快速验证：
    PGPASSWORD=${DB_PASS} psql -h localhost -U ${DB_USER} -d ${DB_NAME} -c "select count(*) from hospitals;"

  下一步：启动后端
    cd backend && bash ../scripts/run_backend.sh
EOF
