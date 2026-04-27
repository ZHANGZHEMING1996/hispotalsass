#!/usr/bin/env bash
# =================================================================
# 启动 FastAPI 后端
#   - 自动建 venv
#   - 安装依赖
#   - 复制 .env.example -> .env （第一次）
#   - 跑 uvicorn (热重载)
# 用法：bash scripts/run_backend.sh
# =================================================================
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"

cd "$BACKEND_DIR"

# ---------- 选 Python 解释器（要 >= 3.10）----------
pick_python() {
  for c in python3.12 python3.11 python3.10 python3; do
    if command -v "$c" >/dev/null 2>&1; then
      ver="$($c -c 'import sys; print("%d.%d"%sys.version_info[:2])')"
      major="${ver%%.*}"; minor="${ver##*.}"
      if [[ "$major" -ge 3 && "$minor" -ge 10 ]]; then
        echo "$c"; return 0
      fi
    fi
  done
  return 1
}

PY="$(pick_python || true)"
if [[ -z "$PY" ]]; then
  echo "❌ 未找到 Python >= 3.10。请先安装："
  echo "   brew install python@3.11"
  echo "   然后重试： bash scripts/run_backend.sh"
  exit 1
fi
echo "==> 使用 $PY ($($PY --version))"

# 1. venv（若已有但 Python 版本对不上则重建）
if [[ -d ".venv" ]]; then
  cur="$(.venv/bin/python -c 'import sys; print("%d.%d"%sys.version_info[:2])' 2>/dev/null || echo 0.0)"
  cur_minor="${cur##*.}"
  if [[ "$cur_minor" -lt 10 ]]; then
    echo "==> 旧 .venv 用的是 Python $cur，重建..."
    rm -rf .venv
  fi
fi

if [[ ! -d ".venv" ]]; then
  echo "==> 创建虚拟环境 .venv"
  "$PY" -m venv .venv
fi
# shellcheck disable=SC1091
source .venv/bin/activate

# 2. 依赖
echo "==> 检查依赖 ..."
if ! python -c "import fastapi, uvicorn, sqlalchemy, psycopg, pydantic_settings" >/dev/null 2>&1; then
  echo "==> 安装依赖 ..."
  pip install --disable-pip-version-check -r requirements.txt
else
  echo "==> 依赖已就绪，跳过安装"
fi

# 3. .env
if [[ ! -f ".env" ]]; then
  echo "==> 复制 .env.example -> .env"
  cp .env.example .env
fi

# 4. 启动
echo "==> 启动 FastAPI ..."
if [[ "${UVICORN_RELOAD:-1}" == "1" ]]; then
  echo "==> 开启热重载模式"
  if uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload; then
    exit 0
  fi
  echo "==> 热重载启动失败，回退到普通模式"
fi

exec uvicorn app.main:app --host 0.0.0.0 --port 8000
