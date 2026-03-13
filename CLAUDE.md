# CLAUDE.md - 茅塞顿开 (Maosai Tutor) 项目指南

> 本文件为 Claude AI 助手提供项目上下文，每次会话开始时自动加载。

## 项目简介

**茅塞顿开 (Maosai Tutor)** 是一个高中数学智能家教原型系统，采用"左侧 AI 对话 + 右侧交互式可视化"的双屏协同模式。

### 核心理念
- **程序级可交互可视化**：通过动态参数调整，让学生直观理解抽象数学概念
- **RAG 增强对话**：基于本地知识库的精准问答
- **配置驱动架构**：通过 JSONC 配置文件管理知识树，无需修改代码

### 核心架构

```
┌─────────────────────────────────────────────────────────┐
│                    Browser (前端)                        │
│  ┌──────────────────┐         ┌────────────────────┐   │
│  │  Chat Interface  │ ◄─────► │  Plotly.js Views   │   │
│  │  (app.js)        │         │  (动态渲染引擎)     │   │
│  └──────────────────┘         └────────────────────┘   │
└─────────────────────────────────────────────────────────┘
                         ▲
                         │ HTTP/JSON
                         ▼
┌─────────────────────────────────────────────────────────┐
│              FastAPI Backend (Python)                    │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │ Knowledge    │  │ RAG Service  │  │ AI Service   │  │
│  │ Loader       │  │ (ChromaDB)   │  │ (智谱GLM-4)  │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────────┘
                         ▲
                         │
                         ▼
┌─────────────────────────────────────────────────────────┐
│                   Data Layer                             │
│  • aha_knowledge_catalog.jsonc (知识树配置)              │
│  • 数学rag/*.md (Markdown 知识库)                        │
│  • data/rag_index.json (向量索引)                        │
└─────────────────────────────────────────────────────────┘
```

## 技术栈与版本要求

### 后端
- **Python**: 3.10+ (当前使用 3.13.5)
- **FastAPI**: >=0.110
- **Uvicorn**: >=0.27
- **Pydantic**: >=2.6
- **ChromaDB**: >=0.4.22 (向量数据库)
- **Sentence Transformers**: >=2.2.2 (文本嵌入)
- **MinerU (magic-pdf)**: >=0.7.0 (OCR 识别服务)

### 前端
- **Vanilla JavaScript**: ES6+
- **Plotly.js**: 通过 CDN 加载
- **MathJax**: 3.x (LaTeX 渲染)
- **Lucide Icons**: 通过 CDN 加载

### AI 服务
- **智谱 AI (GLM-4)**: API 密钥已硬编码在 `app/services/ai_service.py`

## 本地开发启动步骤

### 1. 环境准备
```bash
# 确保 Python 3.10+ 已安装
python --version

# 创建虚拟环境（推荐）
python -m venv .venv

# 激活虚拟环境
# macOS/Linux:
source .venv/bin/activate
# Windows:
.venv\Scripts\activate
```

### 2. 安装依赖
```bash
pip install -r requirements.txt
```

### 3. 启动开发服务器
```bash
# 方式 1: 使用启动脚本（推荐）
python run.py

# 方式 2: 直接使用 uvicorn
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### 4. 访问应用
打开浏览器访问: http://127.0.0.1:8000

### 5. 验证服务状态
```bash
# 检查 RAG 服务状态
curl http://127.0.0.1:8000/rag/status

# 检查知识树
curl http://127.0.0.1:8000/knowledge/tree

# 检查快捷操作
curl http://127.0.0.1:8000/knowledge/quick_actions
```

## 常用命令

### 开发
```bash
# 启动开发服务器（热重载）
python run.py

# 或使用 uvicorn 直接启动
uvicorn app.main:app --reload
```

### 测试
```bash
# 测试 AI API 连接
python test_api.py

# 测试练习题生成
python test_practice_gen.py

# 调试知识目录
python debug_catalog.py
```

### 数据管理
```bash
# 更新知识目录
python update_catalog.py

# 更新可视化目录
python update_catalog_viz.py

# 检查项目结构
python check_tree.py
```

### 诊断工具
```bash
# JSON 诊断
python diag_json.py

# 可视化诊断
python diag_viz.py
```

## 代码规范和命名约定

### Python 后端
- **文件命名**: `snake_case.py`
- **类命名**: `PascalCase` (如 `AIService`, `KnowledgeLoader`)
- **函数/变量**: `snake_case` (如 `get_rag_service`, `current_view_state`)
- **常量**: `UPPER_SNAKE_CASE` (如 `API_KEY`, `MODEL_NAME`)
- **私有方法**: `_leading_underscore` (如 `_build_system_prompt`)

### JavaScript 前端
- **文件命名**: `camelCase.js` (如 `app.js`)
- **函数命名**: `camelCase` (如 `renderView`, `switchToModule`)
- **常量/配置**: `PascalCase` (如 `AppState`, `ModuleConfig`)
- **DOM 选择器**: `$` 函数简写 (如 `$('elementId')`)

### 数据模型
- **Pydantic Models**: 使用 `PascalCase` (如 `ViewSpec`, `ChatRequest`)
- **JSON 字段**: 使用 `snake_case` (如 `view_id`, `default_params`)

### 特殊约定
1. **ViewSpec 协议**: 后端通过 `ViewSpec` 对象控制前端渲染
   - `view_id`: 视图类型标识符
   - `params`: 初始化参数字典
   - `highlights`: 需要高亮的元素 ID 列表

2. **AI 代码生成规范**:
   - 使用 ` ```plotly ` 代码块标记
   - 必须创建名为 `fig` 的 Plotly Figure 对象
   - 不需要调用 `fig.show()`

3. **知识点 ID 规范**: `{subject}.{chapter}.{section}.{point}`
   - 例如: `math.C01.S01.P03` (数学-第1章-第1节-第3点)

## 重要目录说明

### `/app` - 应用核心
```
app/
├── main.py              # FastAPI 主入口，定义所有路由
├── models.py            # Pydantic 数据模型定义
├── routers/             # 路由模块
│   ├── chat.py         # 聊天对话路由（规则引擎 + AI 回退）
│   └── math.py         # 数学练习题路由
├── services/            # 业务逻辑服务
│   ├── knowledge_loader.py  # 知识树加载器（解析 JSONC）
│   ├── rag_service.py       # RAG 检索服务（ChromaDB）
│   ├── ai_service.py        # AI 对话服务（智谱 GLM-4）
│   └── ocr_service.py       # OCR 识别服务（PaddleOCR）
├── static/              # 前端静态资源
│   ├── app.js          # 前端核心逻辑（12945 行）
│   └── app.css         # Liquid Glass 样式
├── templates/           # Jinja2 模板
│   └── index.html      # 单页应用入口
└── data/                # 应用数据
    └── math_questions.json  # 数学题库
```

### `/data` - 持久化数据
```
data/
└── rag_index.json      # RAG 向量索引（734KB）
```

### `/数学rag` - 知识库文档
包含 Markdown 格式的数学知识文档，用于 RAG 检索：
- 三角函数.md
- 函数p1.md ~ p5.md
- 不等式.md
- 二次函数.md
- 等

### 配置文件（根目录）
- `aha_knowledge_catalog.jsonc`: **核心配置**，定义知识树结构
- `aha_view_registry.jsonc`: 视图注册表
- `aha_jsonc_integration_patch.jsonc`: 集成补丁

## 核心工作流程

### 1. 知识加载流程
```
启动 → knowledge_loader.py 读取 aha_knowledge_catalog.jsonc
     → 解析 JSONC（去除注释）
     → 构建层级树：Subject → Chapter → Section → Node
     → 缓存到内存
```

### 2. RAG 检索流程
```
用户提问 → rag_service.py 使用 Sentence Transformers 生成查询向量
         → ChromaDB 检索相似文档（top_k=3）
         → 返回相关知识片段
         → ai_service.py 将知识片段注入 AI 提示词
         → 智谱 GLM-4 生成回答
```

### 3. 视图渲染流程
```
后端返回 ViewSpec → 前端 app.js 接收
                  → renderView(viewSpec) 分发
                  → 根据 view_id 调用对应渲染函数
                  → 初始化 Plotly 图表 + 控制器
                  → 绑定参数变化事件
```

### 4. 对话处理流程
```
用户消息 → chat.py 规则引擎匹配关键词
         → 匹配成功：返回预设 ViewSpec
         → 匹配失败：调用 ai_service.py
                   → RAG 检索相关知识
                   → 调用智谱 GLM-4 API
                   → 解析响应（提取 Plotly 代码）
                   → 返回 ChatResponse + ViewSpec
```

## 常见问题和注意事项

### 1. 启动问题

**Q: MinerU API key not configured**
```bash
# 解决方案：启动服务器后，通过 Web 界面配置 API Key
# 1. 访问 http://127.0.0.1:8000
# 2. 点击左下角 Settings 图标
# 3. 输入 MinerU API Key 并保存
# 或通过 API 配置：
curl -X POST http://127.0.0.1:8000/api/settings/mineru/api-key \
  -H "Content-Type: application/json" \
  -d '{"api_key": "your-api-key-here"}'
```

**Q: ChromaDB 初始化失败**
```bash
# 检查 data/rag_index.json 是否存在
ls -lh data/rag_index.json

# 如果不存在，需要重新构建索引
python -c "from app.services.rag_service import get_rag_service; get_rag_service()"
```

### 2. AI 服务问题

**Q: 智谱 API 调用失败**
- 检查 `app/services/ai_service.py` 中的 `API_KEY` 是否有效
- 检查网络连接是否正常
- 查看 API 配额是否用尽

**Q: AI 生成的可视化代码无法执行**
- 确保代码块使用 ` ```plotly ` 标记
- 检查代码中是否创建了 `fig` 对象
- 查看浏览器控制台的 JavaScript 错误

### 3. 知识库问题

**Q: 知识点无法显示**
- 检查 `aha_knowledge_catalog.jsonc` 格式是否正确
- 确保 `view_id` 在前端 `app.js` 中有对应的渲染函数
- 重启服务器重新加载配置

**Q: RAG 检索结果不准确**
- 检查 `数学rag/` 目录下的 Markdown 文档质量
- 调整 `rag_service.py` 中的 `top_k` 参数
- 考虑重新构建向量索引

### 4. 前端问题

**Q: Plotly 图表不显示**
- 检查浏览器控制台是否有 JavaScript 错误
- 确认 Plotly.js CDN 是否加载成功
- 检查 `view_id` 是否正确

**Q: MathJax 公式不渲染**
- 确认 MathJax CDN 是否加载
- 检查公式语法是否正确（使用 `$...$` 或 `$$...$$`）
- 手动触发 MathJax 重新渲染：`MathJax.typesetPromise()`

### 5. 性能问题

**Q: 首次启动很慢**
- ChromaDB 索引加载需要时间
- 正常现象，后续启动会快很多

**Q: AI 响应慢**
- 智谱 API 调用有网络延迟
- RAG 检索需要时间
- 考虑添加加载动画提升用户体验

**Q: OCR 识别慢**
- MinerU 是云端 API 服务，受网络影响
- 识别复杂文档需要更多时间
- 建议优化图片大小（限制在 10MB 以内)

### 6. 开发注意事项

**⚠️ 修改配置后需要重启**
- 修改 `aha_knowledge_catalog.jsonc` 后需要重启服务器
- 修改 Python 代码后，`--reload` 模式会自动重启
- 修改前端 JS/CSS 只需刷新浏览器

**⚠️ JSONC 格式要求**
- 支持 `//` 单行注释和 `/* */` 多行注释
- 最后一个元素后不能有逗号（标准 JSON 规则）
- 使用 `knowledge_loader.py` 的 `strip_jsonc_comments` 函数解析

**⚠️ 数据持久化**
- 错题本存储在浏览器 `localStorage`
- 清除浏览器数据会丢失错题记录
- 考虑后续迁移到后端数据库

**⚠️ API 密钥安全**
- 当前 API 密钥硬编码在代码中（仅原型阶段）
- MinerU API Key 存储在内存中，重启后需重新配置
- 生产环境应使用环境变量或密钥管理服务
- 不要将包含密钥的代码提交到公开仓库

## 扩展开发指南

### 添加新的知识点
1. 编辑 `aha_knowledge_catalog.jsonc`
2. 添加新的知识点对象（包含 `id`, `title`, `details`, `viz` 等字段）
3. 如需新视图，在 `app.js` 中添加对应的渲染函数
4. 重启服务器

### 添加新的可视化视图
1. 在 `app.js` 中定义新的渲染函数（如 `initMyNewLab`）
2. 在 `renderView` 函数中添加分发逻辑
3. 在 `aha_knowledge_catalog.jsonc` 中引用新的 `view_id`

### 添加新的 AI 规则
1. 编辑 `app/routers/chat.py` 中的 `rule_based_tutor` 函数
2. 添加关键词匹配逻辑
3. 返回对应的 `ChatResponse` 和 `ViewSpec`

### 扩展 RAG 知识库
1. 在 `数学rag/` 目录下添加新的 Markdown 文档
2. 重启服务器，`rag_service.py` 会自动加载新文档
3. 或手动调用 `rag_service.py` 重建索引

## 项目状态

### 已实现功能
- ✅ 知识树加载与展示
- ✅ RAG 增强对话（306 篇文档，17 个主题）
- ✅ 智谱 GLM-4 AI 对话
- ✅ 8+ 个交互式数学实验室
- ✅ 练习题系统（题库 + AI 生题）
- ✅ 错题本（localStorage）
- ✅ Liquid Glass UI 设计
- ✅ MinerU OCR 图片识别（需配置 API Key）
- ✅ API Key 配置界面

### 待开发功能
- [ ] 用户系统与多端同步
- [ ] 更多学科支持（物理、化学）
- [ ] MinerU API Key 持久化存储
- [ ] 个性化推题算法
- [ ] WebGL 3D 可视化
- [ ] PWA 离线支持
- [ ] 多人协作白板

## 相关文档

- [README.md](README.md) - 项目介绍和快速开始
- [MIGRATION_GUIDE.md](MIGRATION_GUIDE.md) - PaddleOCR 到 MinerU 迁移指南
- [项目说明.md](项目说明.md) - 详细技术文档
- [design_report.md](design_report.md) - 设计报告
- [walkthrough.md](walkthrough.md) - 功能演示

---

**最后更新**: 2026-03-12
**项目版本**: 0.5.0
**维护者**: Jance
