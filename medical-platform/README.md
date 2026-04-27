# 全国医疗信息聚合平台 — MVP

医院 / 医生 / 科室 多维聚合 + 搜索 + 规则版 AI 推荐 的 SaaS 平台，全栈骨架：
**FastAPI + PostgreSQL** 后端 + **React 18 + Vite + Ant Design** 前端 + **JWT** 鉴权 + 角色守卫。

```
medical-platform/
├── backend/                FastAPI (Python)
│   ├── app/
│   │   ├── core/           config / database / security(JWT+bcrypt)
│   │   ├── models/         5 张 ORM
│   │   ├── schemas/        Pydantic
│   │   ├── api/
│   │   │   ├── deps.py     get_current_user / require_admin
│   │   │   └── v1/         auth / hospitals / doctors / departments / regions / recommend
│   │   └── main.py
│   └── requirements.txt
├── frontend/               React 18 + Vite + TS + AntD
│   ├── src/
│   │   ├── api/            axios 拦截器（自动带 token、401 跳登录）
│   │   ├── auth/           AuthContext / ProtectedRoute
│   │   ├── components/     AppLayout（顶部导航+用户菜单）
│   │   ├── pages/          Login / Home / HospitalDetail / AdminHospitals
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── package.json
├── db/
│   ├── migrations/001_init_schema.sql
│   ├── seeds/001_seed_data.sql       医院/医生 示例
│   └── seeds/002_default_users.sql   admin@local.com / user@local.com
└── scripts/
    ├── setup_db.sh         brew + 建库 + migrate + seed
    ├── run_backend.sh      venv + uvicorn
    ├── run_frontend.sh     npm install + vite dev
    └── reset_db.sh         drop & recreate
```

---

## 一、本地启动（3 个终端）

```bash
# 终端 0: 一次性初始化数据库（含默认用户）
cd ~/Documents/Claude/Projects/hispotalsass/medical-platform
bash scripts/setup_db.sh

# 终端 1: 后端 API → http://localhost:8000
bash scripts/run_backend.sh

# 终端 2: 前端 Web → http://localhost:5173
bash scripts/run_frontend.sh
```

打开浏览器访问 **http://localhost:5173**，进入登录页。

## 二、默认账号

| 邮箱 | 密码 | 角色 | 能做什么 |
|---|---|---|---|
| `admin@local.com` | `admin123` | **admin** | 查询 + 医院维护（增 / 删 / 改） |
| `user@local.com`  | `user123`  | free       | 仅查询医院 / 医生 |

> ⚠️ 上线前请改 `db/seeds/002_default_users.sql` 里的密码哈希，或者直接 `UPDATE users SET password_hash=...`。

生成新哈希：

```bash
python3 -c "import bcrypt; print(bcrypt.hashpw(b'你的密码', bcrypt.gensalt()).decode())"
```

## 三、页面与权限

| 路径 | 谁能进 | 说明 |
|---|---|---|
| `/login` | 公开 | 登录页（默认账号已写在登录页底部提示） |
| `/` | 任何已登录用户 | **首页查询**：省份/城市/等级/科室/关键词筛选医院 |
| `/hospitals/:id` | 任何已登录用户 | 医院详情 + 在职医生列表 |
| `/admin/hospitals` | **仅 admin** | 医院维护（CRUD 表格 + 新增/编辑弹窗） |

非 admin 用户菜单里看不到 "医院维护"；硬访问 URL 也会被 `ProtectedRoute requireAdmin` 拦回首页。
后端的 `POST/PUT/DELETE /hospitals` 也强制 `require_admin`，前端绕过也调不通。

## 四、API 速览

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| POST | `/api/v1/auth/register` | 公开 | 注册（默认 free）|
| POST | `/api/v1/auth/login` | 公开 | 登录，拿 JWT |
| GET  | `/api/v1/auth/me` | Bearer | 当前用户 |
| GET  | `/api/v1/regions/provinces` `?province=` | 公开 | 省/市字典 |
| GET  | `/api/v1/departments` | 公开 | 科室字典 |
| GET  | `/api/v1/hospitals` `?province=&city=&level=&department=&keyword=` | 公开 | 列表 + 分页 |
| GET  | `/api/v1/hospitals/{id}` | 公开 | 详情 |
| POST/PUT/DELETE | `/api/v1/hospitals[/...]` | **admin** | 维护 |
| GET  | `/api/v1/doctors` `?hospital_id=&department=&province=&min_experience=` | 公开 | 医生筛选 |
| GET  | `/api/v1/recommend/doctors?disease=肺癌&province=浙江省` | 公开 | 规则版推荐 |

Swagger UI: **http://localhost:8000/docs** （右上角 Authorize 把登录拿到的 token 粘进去就能调写接口）

## 五、数据库连接信息

| 项 | 值 |
|---|---|
| Host / IP | `127.0.0.1` |
| Port | `5432` |
| Database | `medical_platform` |
| User | `medical` |
| Password | `medical_dev_pwd` |

GUI 工具直接填，或用：

```
postgresql://medical:medical_dev_pwd@127.0.0.1:5432/medical_platform
```

## 六、技术要点

**鉴权流程**：邮箱+密码 → `/auth/login` → 返回 JWT → 前端存 `localStorage.medical_token` → axios 拦截器每次自动带上 → 后端 `oauth2_scheme` 解析 → `get_current_user` 注入 → `require_admin` 守门。

**密码安全**：`bcrypt` 12 轮，永远不存明文；JWT 用 HS256，密钥 `JWT_SECRET` 在 `backend/.env`，**生产必须换成 32+ 位随机串**。

**CORS**：开发期允许 `http://localhost:5173`，正式部署改 `app/main.py` 白名单。

## 七、后续路线

1. 注册页（前端调 `/auth/register`，目前后端已就绪）
2. 医生维护（管理员）：现在只做了医院 CRUD，医生 CRUD 同样模式照抄
3. 接 Elasticsearch（医院/医生全文检索），搜索体验从 SQL ILIKE → 真搜索
4. 接 Redis（限流 / 缓存热点搜索）
5. 把规则版推荐换成 RAG（医疗知识库 + 向量库）
6. 订阅付费（`POST /subscriptions`）+ Stripe / 微信支付
