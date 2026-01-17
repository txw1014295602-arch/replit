# ShortsAI 项目配置与实现手册

## 1. 项目逻辑架构
项目采用前后端分离架构：
- **前端**: React + Vite + Framer Motion，负责视频展示、热点浏览和配置管理。
- **后端**: Node.js + Express + Drizzle ORM，处理 AI 脚本生成、素材爬取、视频合成及系统配置。
- **AI 引擎**: 通过 OpenAI 接口（支持阿里云 DashScope 兼容模式）生成文案、视觉素材和视频片段。

## 2. 核心功能实现
1.  **实时热点视频**:
    - 通过 `server/replit_integrations/hotspot_crawler.ts` 定时/手动爬取微博等平台热搜。
    - 将热点内容作为 Prompt 输入 AI 引擎生成脚本。
2.  **IP 切片功能**:
    - 支持上传/指定源视频 URL，后端利用 ffmpeg 或 AI 视觉识别进行内容切片（当前版本为逻辑预留）。
3.  **视频修正**:
    - 前端提供对话框输入修正要求，通过 `/api/projects/:id/refine` 接口重新触发 AI 生成流程。

## 3. 配置手册
### 环境变量配置 (Secrets)
在 Replit 的 Secrets 面板配置以下项：
- `DATABASE_URL`: PostgreSQL 数据库连接字符串。
- `AI_INTEGRATIONS_OPENAI_API_KEY`: 您的 API 密钥（如 DashScope 密钥）。
- `AI_INTEGRATIONS_OPENAI_BASE_URL`: API 基础地址（如 `https://dashscope.aliyuncs.com/compatible-mode/v1`）。

### 数据库初始化
运行以下命令同步表结构：
```bash
npm run db:push --force
```

## 4. 运行说明
1.  确保 Secrets 已配置。
2.  点击 **Run** 按钮启动项目。
3.  访问主页开始创建视频。
