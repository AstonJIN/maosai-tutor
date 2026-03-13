# MinerU Migration Guide

## 迁移概述

本项目已从 PaddleOCR 迁移到 MinerU OCR 服务。以下是迁移的详细信息和使用指南。

## 主要变更

### 1. 依赖变更

**移除的依赖：**
- `paddleocr>=2.7.0`
- `paddlepaddle>=2.6.0`

**新增的依赖：**
- `magic-pdf[full]>=0.7.0` (MinerU)

### 2. 代码变更

**移除的文件：**
- `app/services/ocr_service.py` (PaddleOCR 实现)

**新增的文件：**
- `app/services/mineru_service.py` (MinerU 实现)
- `app/routers/settings.py` (API Key 配置接口)

**修改的文件：**
- `app/routers/math.py` - 更新为使用 MinerU 服务
- `app/main.py` - 添加 settings 路由
- `app/static/app.js` - 添加设置模块和 API Key 配置界面
- `app/templates/index.html` - 添加设置按钮

## 安装步骤

### 1. 卸载旧依赖

```bash
pip uninstall paddleocr paddlepaddle -y
```

### 2. 安装新依赖

```bash
pip install -r requirements.txt
```

### 3. 配置 MinerU API Key

启动服务器后，通过以下方式配置 API Key：

#### 方式 1: 通过 Web 界面（推荐）

1. 启动服务器：`python run.py`
2. 访问 http://127.0.0.1:8000
3. 点击左下角的 **Settings** 图标
4. 在 "MinerU OCR Configuration" 部分输入你的 API Key
5. 点击 "Save API Key"

#### 方式 2: 通过 API

```bash
curl -X POST http://127.0.0.1:8000/api/settings/mineru/api-key \
  -H "Content-Type: application/json" \
  -d '{"api_key": "your-api-key-here"}'
```

## API 端点

### 设置相关

- `POST /api/settings/mineru/api-key` - 设置 API Key
- `GET /api/settings/mineru/status` - 检查配置状态
- `DELETE /api/settings/mineru/api-key` - 清除 API Key

### OCR 功能

- `POST /api/ocr/solve` - 上传图片进行 OCR 识别和 AI 解答（需要先配置 API Key）

## 功能对比

| 功能 | PaddleOCR | MinerU |
|------|-----------|--------|
| 本地运行 | ✅ | ❌ (需要 API) |
| 启动速度 | 慢（需要加载模型） | 快 |
| 识别准确度 | 中等 | 高 |
| 支持格式 | 图片 | 图片、PDF |
| 数学公式识别 | 一般 | 优秀 |
| 配置要求 | 无需配置 | 需要 API Key |

## 获取 MinerU API Key

1. 访问 [MinerU 官网](https://mineru.ai)
2. 注册账号
3. 在控制台获取 API Key

## 故障排查

### 问题 1: "MinerU API key not configured"

**解决方案：** 按照上述步骤配置 API Key

### 问题 2: OCR 识别失败

**可能原因：**
- API Key 无效或过期
- 网络连接问题
- 图片格式不支持

**解决方案：**
1. 检查 API Key 是否正确
2. 确认网络连接正常
3. 尝试使用标准图片格式（JPG、PNG）

### 问题 3: 导入错误 "No module named 'magic_pdf'"

**解决方案：**
```bash
pip install magic-pdf[full]>=0.7.0
```

## 回滚到 PaddleOCR（如需要）

如果需要回滚到 PaddleOCR：

1. 恢复 `requirements.txt`：
```txt
paddleocr>=2.7.0
paddlepaddle>=2.6.0
```

2. 恢复 `app/services/ocr_service.py`（从 git 历史）

3. 修改 `app/routers/math.py`：
```python
from app.services.ocr_service import get_ocr_service
```

4. 重新安装依赖：
```bash
pip install -r requirements.txt
```

## 注意事项

1. **API Key 安全**：当前 API Key 存储在内存中，重启服务器后需要重新配置
2. **生产环境**：建议使用环境变量或密钥管理服务存储 API Key
3. **费用**：MinerU 可能按使用量收费，请查看官方定价

## 更新日志

- **2026-03-12**: 完成从 PaddleOCR 到 MinerU 的迁移
  - 移除 PaddleOCR 相关代码
  - 实现 MinerU 服务
  - 添加 API Key 配置界面
  - 更新文档

---

**维护者**: Jance
**最后更新**: 2026-03-12
