#!/usr/bin/env bash
# 把数据库 drop 掉重建，方便开发期反复重置。
# 用法：bash scripts/reset_db.sh
set -euo pipefail

DB_NAME="${DB_NAME:-medical_platform}"
DB_USER="${DB_USER:-medical}"
SUPERUSER="$(whoami)"

read -rp "⚠️  将删除并重建数据库 ${DB_NAME}，确认？(y/N) " ans
[[ "$ans" == "y" || "$ans" == "Y" ]] || { echo "已取消"; exit 0; }

psql -d postgres -U "$SUPERUSER" -c "DROP DATABASE IF EXISTS ${DB_NAME};"
psql -d postgres -U "$SUPERUSER" -c "CREATE DATABASE ${DB_NAME} OWNER ${DB_USER} ENCODING 'UTF8';"

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
bash "$ROOT_DIR/scripts/setup_db.sh"
