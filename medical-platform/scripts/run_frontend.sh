#!/usr/bin/env bash
# 启动前端 (Vite + React + AntD)
#   用法：bash scripts/run_frontend.sh
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
FRONT_DIR="$ROOT_DIR/frontend"

cd "$FRONT_DIR"

if ! command -v node >/dev/null 2>&1; then
  echo "❌ 未检测到 Node.js。先安装："
  echo "   brew install node    # 或者 https://nodejs.org/"
  exit 1
fi

NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if [[ "$NODE_MAJOR" -lt 18 ]]; then
  echo "❌ Node.js 需要 >= 18，当前为 $(node --version)"
  echo "   brew install node@20 && brew link --overwrite --force node@20"
  exit 1
fi
echo "==> Node $(node --version)"

# 用 vite 是否存在判断装没装好（光看 node_modules 目录会被半成品骗）
if [[ ! -x "node_modules/.bin/vite" ]]; then
  echo "==> 检测到依赖缺失（vite 不存在），重新安装..."
  rm -rf node_modules package-lock.json
  npm install --no-audit --no-fund
fi

echo "==> 启动 Vite 开发服务器（端口 5173）..."
exec npm run dev
