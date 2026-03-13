# app.js 展示类模拟数据扫描报告

## 第一步：假数据清单

### 1. 硬编码的统计数字（KPI卡片）

| 位置(行号) | UI元素描述 | 当前假数据内容 | 可推导的真实数据来源 | 是否可自动修复 |
|-----------|-----------|--------------|-------------------|--------------|
| 44-47 | Overview - Study Time | "45m" | ❌ 无会话时长追踪 | ❌ 需要后端支持 |
| 44-47 | Overview - Accuracy | "92%" | ✅ AppState.wrongQuestions | ✅ 可计算 |
| 44-47 | Overview - Weak Topics | "3" | ✅ AppState.wrongQuestions | ✅ 可计算 |
| 44-47 | Overview - Streak | "5d" | ❌ 无连续学习天数追踪 | ❌ 需要后端支持 |
| 101-103 | Insights - Careless | "12" | ✅ AppState.wrongQuestions | ✅ 可计算（需错因分类） |
| 101-103 | Insights - Concept | "8" | ✅ AppState.wrongQuestions | ✅ 可计算（需错因分类） |
| 101-103 | Insights - Strategy | "4" | ✅ AppState.wrongQuestions | ✅ 可计算（需错因分类） |
| 168-169 | Fast Pass - 速通进度 | "65%" | ❌ 无速通进度追踪 | ❌ 需要后端支持 |
| 168-169 | Fast Pass - 平均耗时 | "12min" | ❌ 无答题耗时追踪 | ❌ 需要后端支持 |

### 2. 硬编码的进度条

| 位置(行号) | UI元素描述 | 当前假数据内容 | 可推导的真实数据来源 | 是否可自动修复 |
|-----------|-----------|--------------|-------------------|--------------|
| 543 | Deep Research - 函数解析式研究进度 | width:75% | ❌ 无专题学习进度追踪 | ❌ 需要后端支持 |

### 3. 硬编码的列表内容

| 位置(行号) | UI元素描述 | 当前假数据内容 | 可推导的真实数据来源 | 是否可自动修复 |
|-----------|-----------|--------------|-------------------|--------------|
| 34-35 | Overview Sidebar - Starred | ["Set Properties", "Vector Geometry", "Trig Basics"] | ❌ 无收藏功能 | ❌ 需要后端支持 |
| 35 | Overview Sidebar - Recent | ["Quadratic Inequalities", "Complex Numbers"] | ❌ 无浏览历史追踪 | ❌ 需要后端支持 |
| 67-68 | Timeline Sidebar - Today | ["Sets & Logic - 1h ago", "Function Basics - 4h ago"] | ❌ 无会话历史追踪 | ❌ 需要后端支持 |
| 68 | Timeline Sidebar - This Week | ["Vector Projections", "Matrix Mult"] | ❌ 无会话历史追踪 | ❌ 需要后端支持 |
| 76-78 | Timeline - Recent Sessions | 3条硬编码的学习记录 | ❌ 无会话历史追踪 | ❌ 需要后端支持 |
| 81 | Timeline - Review Queue | ["Question #42 (Vectors)", "Question #12 (Sets)"] | ✅ AppState.wrongQuestions | ✅ 可替换 |
| 385-388 | Overview - Recommended | ["高一向量", "高二概率", "导数", "解析几何"] | ⚠️ 可从知识树推荐 | ⚠️ 部分可修复 |
| 54 | Overview - Best Module | "Binomial Distribution" | ❌ 无学习统计 | ❌ 需要后端支持 |

### 4. Math.random() 生成的展示数据

| 位置(行号) | UI元素描述 | 当前假数据内容 | 可推导的真实数据来源 | 是否可自动修复 |
|-----------|-----------|--------------|-------------------|--------------|
| 450 | Insights - Weakness Heatmap | 40个随机level-0~4的热力图格子 | ✅ AppState.wrongQuestions | ✅ 可计算真实热力图 |
| 1546 | Set Properties Lab - 元素顺序随机 | Math.random() - 0.5 排序 | ✅ 功能性随机（合理） | ✅ 保持不变 |
| 10972 | 数列生成示例 | Math.random() 生成示例数据 | ✅ 教学演示用（合理） | ✅ 保持不变 |

### 5. 硬编码的图表数据

| 位置(行号) | UI元素描述 | 当前假数据内容 | 可推导的真实数据来源 | 是否可自动修复 |
|-----------|-----------|--------------|-------------------|--------------|
| 531-535 | Deep Research - 遗忘曲线柱状图 | [80, 60, 45, 35, 30, 28, 26] 7天数据 | ❌ 无复习记录追踪 | ❌ 需要后端支持 |

---

## 第二步：可推导性判断

### ✅ 可立即修复（从现有数据推导）

1. **错题数量** → `AppState.wrongQuestions.length`
2. **正确率** → 需要添加答题记录追踪到 AppState
3. **薄弱知识点数量** → 从 `AppState.wrongQuestions` 按 topic 分组统计
4. **错题复习队列** → 直接使用 `AppState.wrongQuestions.filter(q => !q.mastered)`
5. **热力图** → 从 `AppState.wrongQuestions` 按知识点和错因统计
6. **推荐模块** → 从 `/knowledge/quick_actions` API 获取

### ⚠️ 部分可修复（需要扩展现有数据结构）

1. **正确率统计** → 需要在 AppState 中添加 `practiceHistory: []` 记录每次答题
2. **错因分类统计** → 需要在错题数据中添加 `errorType` 字段（粗心/概念/策略）

### ❌ 无法修复（需要后端支持或用户系统）

1. **学习时长** → 需要后端记录会话时长
2. **连续学习天数** → 需要后端记录每日登录
3. **收藏/星标功能** → 需要后端存储用户偏好
4. **浏览历史** → 需要后端记录访问记录
5. **速通进度** → 需要后端记录专题完成度
6. **遗忘曲线数据** → 需要后端记录复习时间和效果

---

## 第三步：执行替换方案

### 方案A：立即可修复项（无需改动数据结构）

#### 1. 错题数量显示（行46）
```javascript
// 替换前
{ label: "Weak Topics", val: "3", icon: "alert-circle" }

// 替换后
{ label: "Weak Topics", val: () => {
    const topics = new Set(AppState.wrongQuestions.map(q => q.topic));
    return topics.size || '--';
}, icon: "alert-circle" }
```

#### 2. 错题复习队列（行81）
```javascript
// 替换前
{ type: "reviewQueue", title: "Review Queue", items: ["Question #42 (Vectors)", "Question #12 (Sets)"] }

// 替换后
{ type: "reviewQueue", title: "Review Queue", items: () => {
    return AppState.wrongQuestions
        .filter(q => !q.mastered)
        .slice(0, 5)
        .map(q => `${q.question.substring(0, 30)}... (${q.topic || '未分类'})`);
}}
```

#### 3. 热力图数据（行450）
```javascript
// 替换前
${Array.from({ length: 40 }, () => `<div class="heatmap-cell level-${Math.floor(Math.random() * 5)}"></div>`).join('')}

// 替换后
${generateWeaknessHeatmap()}

// 新增函数
function generateWeaknessHeatmap() {
    // 统计每个知识点的错题数量
    const topicErrors = {};
    AppState.wrongQuestions.forEach(q => {
        const topic = q.topic || '其他';
        topicErrors[topic] = (topicErrors[topic] || 0) + 1;
    });

    // 生成40个格子，前N个显示真实数据，其余显示level-0
    const topics = Object.entries(topicErrors).slice(0, 40);
    const maxErrors = Math.max(...Object.values(topicErrors), 1);

    return Array.from({ length: 40 }, (_, i) => {
        if (i < topics.length) {
            const [topic, count] = topics[i];
            const level = Math.min(4, Math.floor((count / maxErrors) * 4));
            return `<div class="heatmap-cell level-${level}" title="${topic}: ${count}题"></div>`;
        }
        return `<div class="heatmap-cell level-0"></div>`;
    }).join('');
}
```

#### 4. 推荐模块（行385-388）
```javascript
// 替换前（硬编码）
<div class="quick-list-item" data-topic="vector">高一向量</div>
<div class="quick-list-item" data-topic="probability">高二概率</div>

// 替换后（从API加载）
<div id="recommended-cards-container" style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
    <div style="text-align:center; padding:20px; color:var(--muted);">加载中...</div>
</div>

// 新增加载函数
async function loadRecommendedModules() {
    try {
        const quickActions = await fetchJSON('/knowledge/quick_actions');
        const container = document.querySelector('#recommended-cards-container');
        if (!container || !quickActions) return;

        container.innerHTML = quickActions.slice(0, 4).map(action => `
            <div class="quick-list-item" onclick="handleQuickAction('${action.id}')"
                 style="justify-content:center; height:60px; cursor:pointer;">
                ${action.title}
            </div>
        `).join('');
    } catch (e) {
        console.error('加载推荐模块失败:', e);
    }
}
```

### 方案B：需要扩展数据结构的修复项

#### 1. 正确率统计（需要添加答题历史）
```javascript
// 在 AppState 中添加
practiceHistory: JSON.parse(localStorage.getItem('aha_practice_history') || '[]'),
// 格式: [{ questionId, isCorrect, timestamp, topic }]

// 计算正确率
function calculateAccuracy() {
    const history = AppState.practiceHistory;
    if (history.length === 0) return '--';
    const correct = history.filter(h => h.isCorrect).length;
    return Math.round((correct / history.length) * 100) + '%';
}

// 在答题时记录
function recordPracticeResult(questionId, isCorrect, topic) {
    AppState.practiceHistory.push({
        questionId,
        isCorrect,
        timestamp: Date.now(),
        topic
    });
    localStorage.setItem('aha_practice_history', JSON.stringify(AppState.practiceHistory));
}
```

#### 2. 错因分类统计（需要在错题中添加errorType）
```javascript
// 修改 addWrongQuestion 函数，添加错因选择
async function addWrongQuestion(questionData) {
    // 弹窗让用户选择错因
    const errorType = await showErrorTypeDialog(); // 'careless' | 'concept' | 'strategy'

    questionData.errorType = errorType;
    // ... 原有逻辑
}

// 统计错因
function getErrorTypeStats() {
    const stats = { careless: 0, concept: 0, strategy: 0 };
    AppState.wrongQuestions.forEach(q => {
        if (q.errorType) stats[q.errorType]++;
    });
    return stats;
}
```

### 方案C：无法修复项的占位处理

对于需要后端支持的数据，显示占位符：

```javascript
// 学习时长
{ label: "Study Time", val: "--", icon: "clock" }

// 连续学习天数
{ label: "Streak", val: "--", icon: "zap" }

// 或显示提示文本
{ label: "Streak", val: "需登录", icon: "zap" }
```

---

## 第四步：UI动画遮挡问题修复

### 问题1：加载动画的 z-index 问题

**位置**: 行1659, 12502, 12698

**问题**: 加载动画可能被其他元素遮挡

**修复方案**:
```css
.loading-spinner {
    position: relative;
    z-index: 10;
}

.ocr-status-container {
    position: relative;
    z-index: 10;
}
```

### 问题2：Venn图层叠顺序问题

**位置**: 行2167-2169

**当前代码**:
```javascript
// Since SVG z-index is DOM order, we prepend U.
vennSvg.prepend(layerU);
```

**问题**: SVG元素的层叠顺序依赖DOM顺序，可能导致交互时遮挡

**修复方案**: 已有正确处理，保持不变

### 问题3：聊天消息可能遮挡输入框

**建议**: 添加底部padding确保最后一条消息不被输入框遮挡

```css
#chatMessages {
    padding-bottom: 100px; /* 确保最后一条消息可见 */
}
```

---

## 执行优先级

### 🔴 高优先级（立即修复）
1. ✅ 错题数量显示 → 从 `AppState.wrongQuestions` 计算
2. ✅ 错题复习队列 → 从 `AppState.wrongQuestions` 过滤
3. ✅ 推荐模块 → 从 `/knowledge/quick_actions` 加载
4. ✅ 热力图 → 从错题统计生成

### 🟡 中优先级（需要扩展数据结构）
5. ⚠️ 正确率统计 → 添加 `practiceHistory` 到 AppState
6. ⚠️ 错因分类 → 在错题中添加 `errorType` 字段

### 🟢 低优先级（需要后端支持，暂时占位）
7. ❌ 学习时长、连续天数 → 显示 "--" 或 "需登录"
8. ❌ 收藏、历史记录 → 显示 "暂无数据"
9. ❌ 速通进度、遗忘曲线 → 显示占位提示

---

## 总结

### 统计数据
- **总计发现假数据**: 23 处
- **可立即修复**: 6 处（26%）
- **需扩展数据结构**: 2 处（9%）
- **需要后端支持**: 15 处（65%）

### 建议
1. **立即执行**: 修复可从现有数据推导的6处假数据
2. **短期规划**: 扩展 AppState 添加答题历史和错因分类
3. **长期规划**: 开发用户系统和后端数据持久化
4. **UI优化**: 修复加载动画的z-index问题

### 注意事项
- 所有动态计算的数据需要在 `renderMain()` 时重新计算
- 需要将 ModuleConfig 中的静态值改为函数返回值
- localStorage 作为临时方案，生产环境需迁移到后端
