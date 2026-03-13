# MinerU OCR 配置指南

## 快速开始

### 1. 获取 MinerU API Key

访问 [MinerU 官网](https://mineru.ai) 注册并获取 API Key。

### 2. 配置 API Key

启动服务器后，有两种方式配置：

#### 方式 1: Web 界面（推荐）

1. 启动服务器：
```bash
python run.py
```

2. 访问 http://127.0.0.1:8000

3. 点击左下角的 **Settings** 图标（齿轮图标）

4. 在 "MinerU OCR Configuration" 部分：
   - 输入你的 API Key
   - 点击 "Save API Key"
   - 看到绿色的 "MinerU is configured" 提示即表示成功

#### 方式 2: API 调用

```bash
curl -X POST http://127.0.0.1:8000/api/settings/mineru/api-key \
  -H "Content-Type: application/json" \
  -d '{"api_key": "your-mineru-api-key-here"}'
```

### 3. 使用 OCR 功能

配置完成后，你可以：

1. 点击聊天界面的 **相机图标**
2. 上传数学题目图片（支持 JPG、PNG，最大 10MB）
3. 系统会自动识别题目并生成 AI 解答

## API 端点

### 配置管理

- `POST /api/settings/mineru/api-key` - 设置 API Key
- `GET /api/settings/mineru/status` - 检查配置状态
- `DELETE /api/settings/mineru/api-key` - 清除 API Key

### OCR 功能

- `POST /api/ocr/solve` - 上传图片进行识别和解答

## 常见问题

### Q: 如何检查 API Key 是否配置成功？

访问状态端点：
```bash
curl http://127.0.0.1:8000/api/settings/mineru/status
```

返回示例：
```json
{
  "success": true,
  "message": "MinerU is configured",
  "is_configured": true
}
```

### Q: API Key 会保存到哪里？

当前版本中，API Key 存储在内存中，重启服务器后需要重新配置。

### Q: 识别失败怎么办？

可能的原因：
1. API Key 未配置或无效
2. 网络连接问题
3. 图片格式不支持
4. API 配额用尽

解决方案：
1. 检查 API Key 配置状态
2. 确认网络连接正常
3. 使用标准图片格式（JPG、PNG）
4. 查看 MinerU 账户配额

### Q: 支持哪些图片格式？

- JPG/JPEG
- PNG
- 最大文件大小：10MB

### Q: 识别速度慢怎么办？

MinerU 是云端服务，识别速度受以下因素影响：
- 网络延迟
- 图片大小和复杂度
- API 服务器负载

建议：
- 优化图片大小（压缩到 2-3MB）
- 裁剪掉无关区域
- 确保图片清晰度

## 安全提示

⚠️ **重要**：
- 不要在公开代码中硬编码 API Key
- 不要分享你的 API Key
- 定期更换 API Key
- 生产环境建议使用环境变量或密钥管理服务

## 技术细节

### MinerU 服务类

位置：`app/services/mineru_service.py`

主要方法：
- `set_api_key(api_key)` - 设置 API Key
- `get_api_key()` - 获取当前 API Key
- `is_configured()` - 检查是否已配置
- `process_image(image_path)` - 处理图片并返回识别结果

### 前端集成

位置：`app/static/app.js`

相关函数：
- `initMinerUSettings()` - 初始化设置界面
- `initOCR()` - 初始化 OCR 上传功能

## 从 PaddleOCR 迁移

如果你是从旧版本升级，请参考 [MIGRATION_GUIDE.md](MIGRATION_GUIDE.md)。

---

**最后更新**: 2026-03-12
**维护者**: Jance
