#!/bin/bash

echo "=== 茅塞顿开前端诊断工具 ==="
echo ""

# 1. 检查服务器状态
echo "1. 检查服务器状态..."
curl -s http://127.0.0.1:8000/rag/status && echo " ✓ RAG服务正常" || echo " ✗ RAG服务异常"

# 2. 检查知识树API
echo ""
echo "2. 检查知识树API..."
TREE_COUNT=$(curl -s http://127.0.0.1:8000/knowledge/tree | jq 'keys | length' 2>/dev/null)
if [ ! -z "$TREE_COUNT" ]; then
    echo " ✓ 知识树API正常 ($TREE_COUNT 个学科)"
else
    echo " ✗ 知识树API异常"
fi

# 3. 检查Quick Actions
echo ""
echo "3. 检查Quick Actions..."
ACTIONS_COUNT=$(curl -s http://127.0.0.1:8000/knowledge/quick_actions | jq 'length' 2>/dev/null)
if [ ! -z "$ACTIONS_COUNT" ]; then
    echo " ✓ Quick Actions正常 ($ACTIONS_COUNT 个操作)"
else
    echo " ✗ Quick Actions异常"
fi

# 4. 检查静态文件
echo ""
echo "4. 检查静态文件..."
curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8000/static/app.js | grep -q 200 && echo " ✓ app.js 加载正常" || echo " ✗ app.js 加载失败"
curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8000/static/viz-utils.js | grep -q 200 && echo " ✓ viz-utils.js 加载正常" || echo " ✗ viz-utils.js 加载失败"
curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8000/static/app.css | grep -q 200 && echo " ✓ app.css 加载正常" || echo " ✗ app.css 加载失败"

echo ""
echo "=== 诊断完成 ==="
echo ""
echo "如果所有检查都通过，问题可能在浏览器端。"
echo "请打开浏览器开发者工具 (F12 或 Cmd+Option+I) 查看："
echo "  1. Console 标签 - 查看JavaScript错误"
echo "  2. Network 标签 - 查看资源加载情况"
echo ""
echo "测试页面："
echo "  - 主应用: http://127.0.0.1:8000"
echo "  - 简单测试: file://$(pwd)/test_simple.html"
echo "  - 调试页面: file://$(pwd)/debug_frontend.html"
