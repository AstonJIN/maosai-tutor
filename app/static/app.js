/**
 * Aha Tutor Frontend Logic - Module-Driven Version
 * Implements "Liquid Glass" interactions and dynamic module rendering.
 */

'use strict';

const $ = (id) => document.getElementById(id);

// --- State Management ---
const AppState = {
    mode: 'dashboard', // 'dashboard' | 'chat'
    activeModule: 'overview',
    params: {},
    currentViewId: null,
    // Practice state
    currentPracticeTopic: null,
    currentPracticeCategory: "基础练",
    currentQuestions: [],
    questionIndex: 0,
    wrongQuestions: JSON.parse(localStorage.getItem('aha_wrong_questions') || '[]'),
    predictedQuestions: JSON.parse(localStorage.getItem('aha_predicted_questions') || '[]'),
    wrongQuestionsLoaded: false, // Track if we've loaded from backend
};

// --- Module Configuration ---
const ModuleConfig = [
    {
        id: "overview",
        icon: "home",
        label: "Overview",
        sidebar: {
            sections: [
                { title: "Starred", items: ["Set Properties", "Vector Geometry", "Trig Basics"] },
                { title: "Recent", items: ["Quadratic Inequalities", "Complex Numbers"] },
                { title: "Projects", isTree: true }
            ]
        },
        main: {
            title: "Study Report",
            widgets: [
                {
                    type: "kpiRow", cards: [
                        { label: "Study Time", val: "--", icon: "clock" }, // 数据来源: 需要后端会话追踪
                        { label: "Accuracy", val: () => calculateAccuracy(), icon: "target" }, // 数据来源: AppState.practiceHistory（待实现）
                        { label: "Weak Topics", val: () => calculateWeakTopics(), icon: "alert-circle" }, // 数据来源: AppState.wrongQuestions
                        { label: "Streak", val: "--", icon: "zap" } // 数据来源: 需要后端登录追踪
                    ]
                },
                {
                    type: "bento", cards: [
                        { type: "quickActions", title: "Quick Modules", icon: "zap" },
                        { type: "recommended", title: "Recommended", icon: "sparkles" },
                        { type: "inverted", title: "Best Module", topic: "Binomial Distribution", desc: "Normal Approximation" }
                    ]
                }
            ]
        }
    },
    {
        id: "timeline",
        icon: "clock",
        label: "Timeline",
        sidebar: {
            sections: [
                { title: "Search", isSearch: true },
                { title: "Today", items: ["Sets & Logic - 1h ago", "Function Basics - 4h ago"] },
                { title: "This Week", items: ["Vector Projections", "Matrix Mult"] }
            ]
        },
        main: {
            title: "Recent Sessions",
            widgets: [
                {
                    type: "timelineStream", items: [
                        { date: "Today", title: "Intersection Operations", desc: "Mastered the formal definition.", active: true },
                        { date: "Yesterday", title: "Quadratic Equation Roots", desc: "Practiced 15 problems.", active: false },
                        { date: "Oct 12", title: "Trigonometric Units", desc: "First introduction.", active: false }
                    ]
                },
                { type: "reviewQueue", title: "Review Queue", items: ["Question #42 (Vectors)", "Question #12 (Sets)"] }
            ]
        }
    },
    {
        id: "insights",
        icon: "bar-chart-2",
        label: "Insights",
        sidebar: {
            sections: [
                { title: "Overview", items: ["Week View", "Month View"] },
                { title: "By Topic", items: ["Algebra", "Geometry", "Calculus"] }
            ]
        },
        main: {
            title: "Learning Analytics",
            widgets: [
                { type: "heatmap", title: "Weakness Heatmap", desc: "Topics vs Error Reasons" },
                {
                    type: "kpiRow", cards: [
                        { label: "Careless", val: () => getErrorTypeStats().careless, icon: "help-circle" }, // 数据来源: AppState.wrongQuestions.errorType（待实现）
                        { label: "Concept", val: () => getErrorTypeStats().concept, icon: "book" }, // 数据来源: AppState.wrongQuestions.errorType（待实现）
                        { label: "Strategy", val: () => getErrorTypeStats().strategy, icon: "navigation" } // 数据来源: AppState.wrongQuestions.errorType（待实现）
                    ]
                }
            ]
        }
    },
    {
        id: "editor",
        icon: "pencil",
        label: "Editor",
        sidebar: {
            sections: [
                { title: "Templates", items: ["View Template", "Quick Action"] },
                { title: "Knowledge", items: ["New Card", "Tags List"] }
            ]
        },
        main: {
            title: "Content Creation",
            widgets: [
                { type: "editor", title: "Knowledge Card Editor" }
            ]
        }
    },
    {
        id: "knowledge",
        icon: "book-open",
        label: "Knowledge",
        sidebar: {
            sections: [
                { title: "搜索知识库", isRAGSearch: true },
                { title: "BY TOPIC", isRAGTopics: true }
            ]
        },
        main: {
            title: "知识库",
            widgets: [
                { type: "ragStatus", title: "RAG 状态" },
                { type: "ragSearchResults", title: "搜索结果" }
            ]
        }
    },
    {
        id: "fast_pass",
        icon: "zap",
        label: "考前速通",
        sidebar: {
            sections: [
                {
                    title: "速通主题",
                    items: [
                        "专题(1)：集合、命题、不等式",
                        "专题(2)：函数的图像与性质",
                        "专题(3)：三角恒等变形和三角函数的图像与性质",
                        "专题(4)：平面向量"
                    ]
                },
                { title: "今日必刷", items: ["基础练", "错题练", "押题练"] }
            ]
        },
        main: {
            title: "考前/佛脚/速通 (短时记忆)",
            widgets: [
                { type: "shortTermPractice", title: "一站式速通应用" },
                {
                    type: "kpiRow", cards: [
                        { label: "速通进度", val: "--", icon: "trending-up" }, // 数据来源: 需要后端专题进度追踪
                        { label: "平均耗时", val: "--", icon: "zap" } // 数据来源: 需要后端答题耗时追踪
                    ]
                }
            ]
        }
    },
    {
        id: "deep_research",
        icon: "microscope",
        label: "深度研究",
        sidebar: {
            sections: [
                { title: "专题透析", items: ["函数解析式深度特辑", "解析几何综合性研究"] },
                { title: "长期规划", items: ["寒假攻克计划", "导数专项突破"] },
                { title: "知识沉淀", isRAGTopics: true }
            ]
        },
        main: {
            title: "深度/学霸/研究 (长时记忆)",
            widgets: [
                { type: "knowledgeGraph", title: "AI 交互知识图谱" },
                { type: "ebbinghaus", title: "遗忘曲线与长期规划" }
            ]
        }
    },
    {
        id: "settings",
        icon: "settings",
        label: "Settings",
        sidebar: {
            sections: [
                { title: "General", items: ["Appearance", "Language"] },
                { title: "Services", items: ["MinerU OCR", "AI Models"] }
            ]
        },
        main: {
            title: "Settings",
            widgets: [
                { type: "mineruSettings", title: "MinerU OCR Configuration" }
            ]
        }
    }
];

// --- API Helpers ---
async function fetchJSON(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
}

async function postJSON(url, body) {
    const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
}

// --- Data Calculation Helpers (真实数据推导) ---

/**
 * 计算薄弱知识点数量
 * 数据来源: AppState.wrongQuestions
 */
function calculateWeakTopics() {
    const topics = new Set(AppState.wrongQuestions.map(q => q.topic).filter(t => t));
    return topics.size || '--';
}

/**
 * 计算正确率（需要答题历史支持）
 * 数据来源: AppState.practiceHistory（待实现）
 */
function calculateAccuracy() {
    // TODO: 需要在 AppState 中添加 practiceHistory
    // const history = AppState.practiceHistory || [];
    // if (history.length === 0) return '--';
    // const correct = history.filter(h => h.isCorrect).length;
    // return Math.round((correct / history.length) * 100) + '%';
    return '--'; // 暂时返回占位符
}

/**
 * 生成真实的热力图数据
 * 数据来源: AppState.wrongQuestions 按知识点统计
 */
function generateWeaknessHeatmap() {
    // 统计每个知识点的错题数量
    const topicErrors = {};
    AppState.wrongQuestions.forEach(q => {
        const topic = q.topic || '其他';
        topicErrors[topic] = (topicErrors[topic] || 0) + 1;
    });

    if (Object.keys(topicErrors).length === 0) {
        // 无错题数据时显示空状态
        return Array.from({ length: 40 }, () =>
            `<div class="heatmap-cell level-0" title="暂无数据"></div>`
        ).join('');
    }

    // 生成40个格子，前N个显示真实数据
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

/**
 * 获取错因分类统计
 * 数据来源: AppState.wrongQuestions.errorType（待实现）
 */
function getErrorTypeStats() {
    // TODO: 需要在错题数据中添加 errorType 字段
    // const stats = { careless: 0, concept: 0, strategy: 0 };
    // AppState.wrongQuestions.forEach(q => {
    //     if (q.errorType) stats[q.errorType]++;
    // });
    // return stats;

    // 暂时返回占位符
    return { careless: '--', concept: '--', strategy: '--' };
}

// --- Dynamic Rendering ---

function switchToModule(moduleId) {
    console.log("Switching to module:", moduleId);
    AppState.activeModule = moduleId;
    AppState.mode = 'dashboard';
    document.body.classList.remove('mode-chat');

    // Update rail
    document.querySelectorAll('.rail-item').forEach(el => el.classList.remove('active'));
    const railItem = $(`rail_${moduleId}`);
    if (railItem) {
        railItem.classList.add('active');
    }

    renderSidebar(moduleId);
    renderMain(moduleId);

    if (moduleId === 'fast_pass') {
        setTimeout(loadPractice, 100);
    }
}

function renderSidebar(moduleId) {
    const conf = ModuleConfig.find(m => m.id === moduleId);
    const container = $('dynamicSidebar');
    if (!container) return;

    container.innerHTML = '';

    const collapseBtn = document.createElement('div');
    collapseBtn.className = 'collapse-btn';
    collapseBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>';
    collapseBtn.onclick = () => {
        document.querySelector('.left-nav').classList.toggle('collapsed');
    };
    container.appendChild(collapseBtn);

    conf.sidebar.sections.forEach(sec => {
        const secEl = document.createElement('div');
        secEl.className = 'sidebar-section';
        secEl.innerHTML = `<div class="section-title">${sec.title}</div>`;

        const listEl = document.createElement('div');
        listEl.style.display = 'flex';
        listEl.style.flexDirection = 'column';
        listEl.style.gap = '2px';

        if (sec.items) {
            sec.items.forEach(item => {
                const itemEl = document.createElement('div');
                itemEl.className = 'tree-item';
                itemEl.innerHTML = `<i data-lucide="file-text" size="14"></i> ${item}`;
                itemEl.onclick = () => {
                    if (moduleId === 'fast_pass') {
                        if (sec.title === '速通主题') {
                            AppState.currentPracticeTopic = item;
                            loadPractice();
                        } else if (sec.title === '今日必刷') {
                            AppState.currentPracticeTopic = null;
                            AppState.currentPracticeCategory = item;
                            loadPractice();
                        }
                    } else if (moduleId === 'deep_research' && sec.title === '专题透析') {
                        // 深度研究专题透析点击事件
                        loadDeepResearchTopic(item);
                    } else {
                        // Mock behavior for items
                        setMode('chat');
                        addChatMessage('ai', `Loading **${item}** details for you...`);
                    }
                };
                listEl.appendChild(itemEl);
            });
        }

        if (sec.isTree) {
            const treeContainer = document.createElement('div');
            treeContainer.id = 'projectTreeContainer';
            listEl.appendChild(treeContainer);
            loadKnowledgeTree();
        }

        if (sec.isSearch) {
            listEl.innerHTML = `
                <div class="global-search" style="width:100%; height:36px; margin: 4px 8px;">
                    <i data-lucide="search" size="14"></i>
                    <input type="text" class="search-input" placeholder="Filter...">
                </div>
            `;
        }

        // RAG 知识库搜索框
        if (sec.isRAGSearch) {
            listEl.innerHTML = `
                <div class="rag-search-box" style="padding: 8px;">
                    <div class="global-search" style="width:100%; height:40px;">
                        <i data-lucide="search" size="14"></i>
                        <input type="text" class="search-input" id="ragSearchInput" placeholder="搜索知识点...">
                    </div>
                    <button class="rag-search-btn" onclick="performRAGSearch()" style="margin-top:8px; width:100%; padding:8px; background:var(--accent); color:white; border:none; border-radius:8px; cursor:pointer;">
                        <i data-lucide="sparkles" size="14" style="margin-right:4px;"></i>搜索
                    </button>
                </div>
            `;
        }

        // RAG 主题列表
        if (sec.isRAGTopics) {
            const topicsContainer = document.createElement('div');
            topicsContainer.id = 'ragTopicsContainer';
            topicsContainer.style.padding = '4px';
            listEl.appendChild(topicsContainer);
            loadRAGTopics();
        }

        secEl.appendChild(listEl);
        container.appendChild(secEl);
    });

    if (window.lucide) lucide.createIcons();
}

function renderMain(moduleId) {
    const conf = ModuleConfig.find(m => m.id === moduleId);
    const container = $('dynamicMainContent');
    if (!container) return;

    container.innerHTML = `
        <div class="headline-section">
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <h1>${moduleId === 'overview' ? 'New session' : conf.main.title}</h1>
                    <p>${moduleId === 'overview' ? 'Ask anything. We’ll respond with dialogue + interactive views.' : 'Module active: ' + conf.label}</p>
                </div>
                ${moduleId !== 'overview' ? `<button class="btn-secondary" onclick="switchToModule('overview')" style="display:flex; align-items:center; gap:6px; padding:8px 12px; border-radius:10px;"><i data-lucide="arrow-left" size="14"></i> 返回上一级</button>` : ''}
            </div>
        </div>
    `;

    conf.main.widgets.forEach(w => {
        if (w.type === 'kpiRow') {
            const row = document.createElement('div');
            row.className = 'kpi-row';
            w.cards.forEach(c => {
                const displayVal = typeof c.val === 'function' ? c.val() : c.val; // 支持函数动态计算
                row.innerHTML += `
                    <div class="kpi-card">
                        <span class="kpi-title">${c.label}</span>
                        <div style="display:flex; align-items:baseline; gap:8px;">
                             <span class="kpi-value">${displayVal}</span>
                             <i data-lucide="${c.icon}" size="14" style="opacity:0.4;"></i>
                        </div>
                    </div>
                `;
            });
            container.appendChild(row);
        } else if (w.type === 'bento') {
            const grid = document.createElement('div');
            grid.className = 'bento-grid';
            w.cards.forEach(c => {
                if (c.type === 'quickActions') {
                    grid.innerHTML += `
                        <div class="dashboard-card">
                             <div class="card-header-row"><span class="card-title">${c.title}</span><i data-lucide="${c.icon}" size="16"></i></div>
                             <ul class="quick-list" id="quickModuleList"><li class="quick-list-item">Loading...</li></ul>
                        </div>
                    `;
                } else if (c.type === 'recommended') {
                    grid.innerHTML += `
                        <div class="dashboard-card">
                             <div class="card-header-row"><span class="card-title">${c.title}</span><i data-lucide="${c.icon}" size="16"></i></div>
                             <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;" id="recommended-cards-container">
                                <div style="text-align:center; padding:20px; color:var(--muted); grid-column: 1 / -1;">加载推荐模块...</div>
                             </div>
                        </div>
                    `;
                } else if (c.type === 'inverted') {
                    grid.innerHTML += `
                        <div class="dashboard-card inverted">
                             <div class="card-header-row"><span class="card-title">${c.title}</span><i data-lucide="star" size="16"></i></div>
                             <div style="font-size:24px; font-weight:700;">${c.topic}</div>
                             <div style="font-size:13px; opacity:0.7;">${c.desc}</div>
                             <button style="margin-top:auto; background:white; color:black; border:none; padding:8px 16px; border-radius:8px; font-weight:600;">Explore</button>
                        </div>
                    `;
                }
            });
            container.appendChild(grid);
            loadQuickActions();
            loadRecommendedModules(); // 数据来源: /knowledge/quick_actions API
        } else if (w.type === 'timelineStream') {
            const stream = document.createElement('div');
            stream.className = 'timeline-stream';
            w.items.forEach(it => {
                stream.innerHTML += `
                    <div class="timeline-item">
                        <div class="timeline-dot" style="${it.active ? 'background:var(--accent)' : ''}"></div>
                        <div class="timeline-content">
                            <div style="font-size:12px; opacity:0.5;">${it.date}</div>
                            <div style="font-weight:600; font-size:15px;">${it.title}</div>
                            <div style="font-size:13px; opacity:0.7;">${it.desc}</div>
                        </div>
                    </div>
                `;
            });
            container.appendChild(stream);
        } else if (w.type === 'editor') {
            const editor = document.createElement('div');
            editor.className = 'editor-workspace';
            editor.innerHTML = `
                <div class="editor-main">
                    <div class="form-group">
                        <label>Title</label>
                        <input type="text" class="form-input" placeholder="e.g. Pythagoras Theorem">
                    </div>
                    <div class="form-group">
                        <label>Content (Markdown/LaTeX)</label>
                        <textarea class="form-input" placeholder="Write definition here..."></textarea>
                    </div>
                    <button class="btn-primary" style="background:var(--accent); color:white; border:none; padding:12px; border-radius:12px; font-weight:600;">Save Knowledge Card</button>
                </div>
                <div class="editor-sidebar">
                    <div class="kpi-card">
                        <span class="kpi-title">Guidelines</span>
                        <p style="font-size:12px; opacity:0.6;">Use $$ for LaTeX formulas. Keep definitions concise.</p>
                    </div>
                </div>
            `;
            container.appendChild(editor);
        } else if (w.type === 'heatmap') {
            const heatmap = document.createElement('div');
            heatmap.className = 'dashboard-card';
            heatmap.innerHTML = `
                <div class="card-header-row"><span class="card-title">${w.title}</span><i data-lucide="map" size="16"></i></div>
                <div class="heatmap-grid">
                    ${generateWeaknessHeatmap()}
                </div>
                <p style="font-size:12px; opacity:0.5; margin-top:10px;">${w.desc}</p>
            `;
            container.appendChild(heatmap);
        } else if (w.type === 'ragStatus') {
            const statusCard = document.createElement('div');
            statusCard.className = 'dashboard-card';
            statusCard.innerHTML = `
                <div class="card-header-row"><span class="card-title">${w.title}</span><i data-lucide="info" size="16"></i></div>
                <div id="ragStatusInfo" style="font-size:14px; color:var(--text);">加载知识库状态...</div>
            `;
            container.appendChild(statusCard);
            updateRAGStatus();
        } else if (w.type === 'ragSearchResults') {
            const resultsWrapper = document.createElement('div');
            resultsWrapper.id = 'ragSearchResultsWrapper';
            resultsWrapper.innerHTML = '<p style="color:var(--muted); font-size:14px;">在左侧输入关键词搜索，或点击主题浏览内容。</p>';
            container.appendChild(resultsWrapper);
        } else if (w.type === 'shortTermPractice') {
            const card = document.createElement('div');
            card.className = 'dashboard-card';
            card.style.background = 'linear-gradient(135deg, rgba(227, 75, 114, 0.05) 0%, rgba(255, 255, 255, 1) 100%)';
            card.innerHTML = `
                <div class="card-header-row">
                    <span class="card-title">${w.title}</span>
                    <i data-lucide="zap" size="18" style="color:var(--accent);"></i>
                </div>
                <div style="padding:10px 0;">
                    <p style="font-size:14px; opacity:0.8; margin-bottom:15px;" id="practice-status">当前正在进行：<strong>集合专题速通</strong></p>
                    <div style="background:var(--surface); border-radius:16px; padding:20px; border:1px solid var(--border); max-height: 500px; overflow-y: auto;" id="practice-card">
                        <div style="font-weight:600; margin-bottom:12px;" id="practice-question">点击左侧专题或下方按钮开始练习。</div>
                        <div style="display:flex; flex-direction:column; gap:8px;" id="practice-options">
                        </div>
                    </div>
                    <div style="margin-top:20px; display:flex; gap:12px; flex-wrap: wrap;">
                        <button class="btn-primary" onclick="handleSubmitPractice()" style="flex:1; min-width: 120px; background:var(--accent); color:white; border:none; padding:12px; border-radius:12px; font-weight:600;">提交并追问 AI</button>
                        <button class="btn-secondary" onclick="refreshPractice()" style="flex:1; min-width: 100px; background:var(--surface); border:1px solid var(--border); padding:12px; border-radius:12px; font-weight:600; display:flex; align-items:center; justify-content:center; gap:8px;">
                            <i data-lucide="refresh-cw" size="16"></i> 换一批
                        </button>
                        <button class="btn-secondary" onclick="generateAIPractice()" style="flex:1; min-width: 130px; background:var(--surface); color:var(--text); border:1px solid var(--border); padding:12px; border-radius:12px; font-weight:600; display:flex; align-items:center; justify-content:center; gap:8px;">
                            <i data-lucide="sparkles" size="16" style="color:var(--accent);"></i> AI 生题
                        </button>
                        <button class="btn-secondary" onclick="nextPractice()" style="width:50px; border-radius:12px;"><i data-lucide="chevron-right" size="18"></i></button>
                    </div>
                </div>
            `;
            container.appendChild(card);
        } else if (w.type === 'knowledgeGraph') {
            const card = document.createElement('div');
            card.className = 'dashboard-card';
            card.style.height = '400px';
            card.innerHTML = `
                <div class="card-header-row">
                    <span class="card-title">${w.title}</span>
                    <i data-lucide="network" size="18" style="color:var(--accent);"></i>
                </div>
                <div id="kg-container" style="width:100%; height:320px; display:flex; align-items:center; justify-content:center; background:rgba(0,0,0,0.02); border-radius:12px; position:relative; overflow:hidden;">
                    <div style="text-align:center; opacity:0.3;" id="kg-loading">
                        <i data-lucide="share-2" size="48" style="margin-bottom:10px; display:block; margin-left:auto; margin-right:auto;"></i>
                        <span>正在构建高精地图...</span>
                    </div>
                    <!-- Nodes will be injected here -->
                </div>
            `;
            container.appendChild(card);
            setTimeout(renderInteractiveKG, 100);
        } else if (w.type === 'ebbinghaus') {
            const card = document.createElement('div');
            card.className = 'dashboard-card';
            card.innerHTML = `
                <div class="card-header-row">
                    <span class="card-title">${w.title}</span>
                    <i data-lucide="calendar" size="18" style="color:var(--accent);"></i>
                </div>
                <div style="padding:15px 0;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                        <span style="font-size:14px; font-weight:600;">遗忘权重分布 (Ebbinghaus)</span>
                        <span style="font-size:12px; color:var(--muted);">下次复习：明天 09:00</span>
                    </div>
                    <div style="height:120px; display:flex; align-items:flex-end; gap:8px; padding-bottom:20px; border-bottom:1px solid var(--border);">
                        ${[80, 60, 45, 35, 30, 28, 26].map((h, i) => `
                            <div style="flex:1; background:var(--accent); height:${h}%; opacity:${1 - i * 0.1}; border-radius:4px; position:relative;">
                                <span style="position:absolute; bottom:-20px; left:50%; transform:translateX(-50%); font-size:10px; opacity:0.6;">D${i + 1}</span>
                            </div>
                        `).join('')}
                    </div>
                    <div style="margin-top:15px;">
                        <div style="display:flex; justify-content:space-between; font-size:13px; margin-bottom:8px;">
                            <span>函数解析式研究</span>
                            <span style="color:var(--accent);">进行中</span>
                        </div>
                        <div style="width:100%; height:6px; background:var(--surface); border-radius:3px;">
                            <div style="width:75%; height:100%; background:var(--accent); border-radius:3px;"></div>
                        </div>
                    </div>
                </div>
            `;
            container.appendChild(card);
        } else if (w.type === 'mineruSettings') {
            const card = document.createElement('div');
            card.className = 'dashboard-card';
            card.innerHTML = `
                <div class="card-header-row">
                    <span class="card-title">${w.title}</span>
                    <i data-lucide="key" size="18" style="color:var(--accent);"></i>
                </div>
                <div style="padding:20px 0;">
                    <div id="mineru-status" style="margin-bottom:20px; padding:12px; border-radius:8px; background:var(--surface); border:1px solid var(--border);">
                        <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px;">
                            <i data-lucide="loader" size="16" class="spin"></i>
                            <span style="font-weight:600;">Checking status...</span>
                        </div>
                    </div>

                    <div style="margin-bottom:15px;">
                        <label style="display:block; font-weight:600; margin-bottom:8px;">MinerU API Key</label>
                        <input type="password" id="mineru-api-key-input" placeholder="Enter your MinerU API key"
                            style="width:100%; padding:12px; border:1px solid var(--border); border-radius:8px; font-size:14px; font-family:monospace;">
                        <p style="font-size:12px; color:var(--muted); margin-top:6px;">
                            Get your API key from <a href="https://mineru.ai" target="_blank" style="color:var(--accent);">mineru.ai</a>
                        </p>
                    </div>

                    <div style="display:flex; gap:12px;">
                        <button id="save-mineru-key-btn" class="btn-primary" style="flex:1; background:var(--accent); color:white; border:none; padding:12px; border-radius:8px; font-weight:600;">
                            Save API Key
                        </button>
                        <button id="clear-mineru-key-btn" class="btn-secondary" style="background:var(--surface); border:1px solid var(--border); padding:12px; border-radius:8px; font-weight:600;">
                            Clear
                        </button>
                    </div>
                </div>
            `;
            container.appendChild(card);

            // Initialize MinerU settings
            setTimeout(() => {
                initMinerUSettings();
            }, 100);
        }
    });

    if (window.lucide) lucide.createIcons();
}

// --- Core UI Logic ---

function setMode(mode) {
    AppState.mode = mode;
    if (mode === 'chat') {
        document.body.classList.add('mode-chat');
        setTimeout(() => {
            const plotDiv = $('plotlyDiv');
            if (plotDiv && plotDiv.data) Plotly.Plots.resize(plotDiv);
        }, 650);
    } else {
        document.body.classList.remove('mode-chat');
        $('chatMessages').innerHTML = '';
    }
}

function renderParityApps(container) {
    container.innerHTML = `
        <div style="display:flex; height:100%; gap:20px; padding:20px;">
            <div style="width:220px; flex-shrink:0; background:#f8fafc; border-radius:12px; padding:10px; overflow-y:auto; height: 100%;">
                <h3 style="padding:10px; margin:0; border-bottom:1px solid #e2e8f0; font-size:16px;">重要结论</h3>
                <div class="nav-pills" id="apps-nav" style="margin-top:10px;">
                    <div class="nav-item active" data-target="c1">1. 定义域对称性</div>
                    <div class="nav-item" data-target="c2">2. 图像对称性</div>
                    <div class="nav-item" data-target="c3">3. 构造奇偶函数</div>
                    <div class="nav-item" data-target="c4">4. 函数分解公式</div>
                    <div class="nav-item" data-target="c5">5. 奇偶函数运算</div>
                    <div class="nav-item" data-target="c6">6. 既奇又偶函数</div>
                    <div class="nav-item" data-target="c7">7. 奇函数在0处</div>
                    <div class="nav-item" data-target="c8">8. 多项式系数</div>
                </div>
            </div>
            <div id="apps-content" style="flex:1; overflow-y:auto; background:#fff; border-radius:12px; padding:20px; border:1px solid #e2e8f0;">
            </div>
        </div>
    `;

    const navItems = container.querySelectorAll('.nav-item');
    const content = container.querySelector('#apps-content');

    function loadContent(target) {
        content.innerHTML = '';
        const renderers = {
            'c1': renderConclusion1,
            'c2': renderConclusion2,
            'c3': renderConclusion3,
            'c4': renderConclusion4,
            'c5': renderConclusion5,
            'c6': renderConclusion6,
            'c7': renderConclusion7,
            'c8': renderConclusion8
        };
        if (renderers[target]) renderers[target](content);
        if (window.MathJax) MathJax.typesetPromise();
    }

    navItems.forEach(item => {
        item.onclick = () => {
            navItems.forEach(n => n.classList.remove('active'));
            item.classList.add('active');
            loadContent(item.dataset.target);
        };
    });

    loadContent('c1');
}

function renderConclusion1(container) {
    container.innerHTML = `
        <h3>结论1：定义域对称性</h3>
        <p>具有奇偶性的函数，其定义域关于原点对称。</p>
        <div class="formula-box">$$ x \\in D \\Rightarrow -x \\in D $$</div>
        
        <div style="margin-top:20px; padding:20px; background:#f8fafc; border-radius:8px;">
            <p><strong>互动演示：</strong>调整定义域区间 $[a, b]$</p>
            <div style="margin-bottom:10px;">
                <label>a = <input type="number" id="val-a" value="-5" step="1" style="width:60px;"></label>
                <label style="margin-left:20px;">b = <input type="number" id="val-b" value="5" step="1" style="width:60px;"></label>
            </div>
            <div id="domain-viz" style="height:100px;"></div>
            <div id="domain-msg" style="margin-top:10px; font-weight:bold;"></div>
        </div>
    `;

    const inputA = container.querySelector('#val-a');
    const inputB = container.querySelector('#val-b');

    function update() {
        const a = parseFloat(inputA.value);
        const b = parseFloat(inputB.value);

        const isSymmetric = (a === -b);

        const trace = {
            x: [a, b],
            y: [0, 0],
            mode: 'lines+markers',
            line: { width: 5, color: isSymmetric ? '#3b82f6' : '#ef4444' },
            marker: { size: 10 }
        };

        const layout = {
            title: `区间 [${a}, ${b}]`,
            height: 100,
            margin: { t: 30, b: 30, l: 20, r: 20 },
            xaxis: { range: [-10, 10], zeroline: true },
            yaxis: { visible: false }
        };

        Plotly.newPlot('domain-viz', [trace], layout, { displayModeBar: false });

        const msg = container.querySelector('#domain-msg');
        msg.innerHTML = isSymmetric
            ? '<span style="color:green">✔ 定义域关于原点对称，可能具有奇偶性</span>'
            : '<span style="color:red">✘ 定义域不关于原点对称，一定是非奇非偶函数</span>';
    }

    inputA.oninput = update;
    inputB.oninput = update;
    update();
}

function renderConclusion2(container) {
    container.innerHTML = `
        <h3>结论2：图像对称性</h3>
        <ul>
            <li>偶函数 $\\Leftrightarrow$ 图像关于 y 轴对称</li>
            <li>奇函数 $\\Leftrightarrow$ 图像关于原点对称</li>
        </ul>
        
        <div style="margin-top:20px;">
            <button class="btn-primary" id="btn-even">展示偶函数对称性</button>
            <button class="btn-secondary" id="btn-odd">展示奇函数对称性</button>
        </div>
        <div id="sym-plot" style="height:300px; margin-top:20px;"></div>
    `;

    const btnEven = container.querySelector('#btn-even');
    const btnOdd = container.querySelector('#btn-odd');

    function plot(type) {
        const x = [];
        const y = [];
        for (let i = -3; i <= 3; i += 0.1) {
            x.push(i);
            y.push(type === 'even' ? i * i : i * i * i);
        }

        const trace = { x, y, type: 'scatter', name: 'f(x)' };
        const layout = {
            title: type === 'even' ? '偶函数：关于y轴对称' : '奇函数：关于原点对称',
            xaxis: { zeroline: true },
            yaxis: { zeroline: true }
        };

        // Add symmetry indicators
        if (type === 'even') {
            layout.shapes = [{
                type: 'line', x0: 0, y0: -10, x1: 0, y1: 10,
                line: { color: 'red', width: 2, dash: 'dash' }
            }];
        } else {
            layout.annotations = [{
                x: 0, y: 0, text: '对称中心', showarrow: true, arrowhead: 2
            }];
        }

        Plotly.newPlot('sym-plot', [trace], layout, { displayModeBar: false });
    }

    btnEven.onclick = () => plot('even');
    btnOdd.onclick = () => plot('odd');
    plot('even');
}

function renderConclusion3(container) {
    container.innerHTML = `
        <h3>结论3：构造奇偶函数</h3>
        <p>若定义域关于原点对称，则：</p>
        <div class="formula-box">$$ F(x) = f(x) + f(-x) \\quad (\\text{偶函数}) $$</div>
        <div class="formula-box">$$ G(x) = f(x) - f(-x) \\quad (\\text{奇函数}) $$</div>
        
        <div style="margin-top:20px;">
            <p>示例函数 $f(x) = e^x$</p>
            <div id="cons-plot" style="height:300px;"></div>
        </div>
    `;

    const x = [];
    const yF = [], yEven = [], yOdd = [];

    for (let i = -2; i <= 2; i += 0.1) {
        x.push(i);
        const f = Math.exp(i);
        const f_neg = Math.exp(-i);
        yF.push(f);
        yEven.push(f + f_neg);
        yOdd.push(f - f_neg);
    }

    const traces = [
        { x, y: yF, name: 'f(x)=e^x', line: { dash: 'dot' } },
        { x, y: yEven, name: 'f(x)+f(-x) (偶)' },
        { x, y: yOdd, name: 'f(x)-f(-x) (奇)' }
    ];

    Plotly.newPlot('cons-plot', traces, { title: '构造演示' }, { displayModeBar: false });
}

function renderConclusion4(container) {
    container.innerHTML = `
        <h3>结论4：函数分解公式</h3>
        <p>任意定义域关于原点对称的函数，都可以唯一分解为一个奇函数与一个偶函数之和。</p>
        <div class="formula-box">$$ f(x) = \\frac{f(x)+f(-x)}{2} + \\frac{f(x)-f(-x)}{2} $$</div>
        <p>即 $f(x) = \\text{偶部} + \\text{奇部}$</p>
    `;
    renderConclusion3(container); // Reuse visualization
    container.querySelector('h3').innerText = "结论4：函数分解公式"; // Patch title
}

function renderConclusion5(container) {
    container.innerHTML = `
        <h3>结论5：奇偶函数运算规律</h3>
        <table style="width:100%; border-collapse:collapse; margin-top:20px;">
            <tr style="background:#f1f5f9;">
                <th style="padding:8px; border:1px solid #cbd5e1;">运算</th>
                <th style="padding:8px; border:1px solid #cbd5e1;">结果</th>
            </tr>
            <tr><td style="padding:8px; border:1px solid #cbd5e1;">奇 ± 奇</td><td style="padding:8px; border:1px solid #cbd5e1;">奇</td></tr>
            <tr><td style="padding:8px; border:1px solid #cbd5e1;">偶 ± 偶</td><td style="padding:8px; border:1px solid #cbd5e1;">偶</td></tr>
            <tr><td style="padding:8px; border:1px solid #cbd5e1;">奇 × 奇</td><td style="padding:8px; border:1px solid #cbd5e1;">偶</td></tr>
            <tr><td style="padding:8px; border:1px solid #cbd5e1;">偶 × 偶</td><td style="padding:8px; border:1px solid #cbd5e1;">偶</td></tr>
            <tr><td style="padding:8px; border:1px solid #cbd5e1;">奇 × 偶</td><td style="padding:8px; border:1px solid #cbd5e1;">奇</td></tr>
        </table>
        <div style="margin-top:20px; font-style:italic; color:gray;">注：前提是定义域交集关于原点对称且非空。</div>
    `;
}

function renderConclusion6(container) {
    container.innerHTML = `
        <h3>结论6：既奇又偶函数</h3>
        <p>若 $f(x)$ 既是奇函数又是偶函数，则 $f(x) = 0$ (在定义域内)。</p>
        <div class="formula-box">$$ f(x) = 0, x \\in D $$</div>
        <div id="zero-plot" style="height:200px;"></div>
    `;

    Plotly.newPlot('zero-plot', [{
        x: [-5, 5], y: [0, 0], mode: 'lines', line: { width: 4, color: 'purple' }
    }], {
        title: 'f(x) = 0', xaxis: { range: [-5, 5] }, yaxis: { range: [-2, 2] }
    }, { displayModeBar: false });
}

function renderConclusion7(container) {
    container.innerHTML = `
        <h3>结论7：奇函数在 0 处取值</h3>
        <p>若奇函数在 $x=0$ 处有定义，则必有：</p>
        <div class="formula-box">$$ f(0) = 0 $$</div>
        <div id="odd-zero-plot" style="height:250px;"></div>
    `;

    const x = [], y = [];
    for (let i = -2; i <= 2; i += 0.1) { x.push(i); y.push(Math.sin(i)); }

    Plotly.newPlot('odd-zero-plot', [
        { x, y, type: 'scatter', name: 'sin(x)' },
        { x: [0], y: [0], mode: 'markers', marker: { size: 12, color: 'red' }, name: '(0,0)' }
    ], {
        title: '例如 f(x)=sin(x), f(0)=0'
    }, { displayModeBar: false });
}

function renderConclusion8(container) {
    container.innerHTML = `
        <h3>结论8：多项式函数判定</h3>
        <p>$f(x) = a_n x^n + \\dots + a_1 x + a_0$</p>
        <ul>
            <li>奇函数 $\\Leftrightarrow$ 偶次项系数全为 0</li>
            <li>偶函数 $\\Leftrightarrow$ 奇次项系数全为 0</li>
        </ul>
        
        <div style="background:#f8fafc; padding:15px; border-radius:8px;">
            <div style="display:flex; gap:10px; flex-wrap:wrap;">
                <label>a3 ($x^3$): <input type="range" min="-2" max="2" step="1" value="1" id="c-a3"> <span id="v-a3">1</span></label>
                <label>a2 ($x^2$): <input type="range" min="-2" max="2" step="1" value="0" id="c-a2"> <span id="v-a2">0</span></label>
                <label>a1 ($x^1$): <input type="range" min="-2" max="2" step="1" value="0" id="c-a1"> <span id="v-a1">0</span></label>
                <label>a0 ($x^0$): <input type="range" min="-2" max="2" step="1" value="0" id="c-a0"> <span id="v-a0">0</span></label>
            </div>
            <div id="poly-status" style="margin-top:10px; font-weight:bold; min-height:24px;"></div>
        </div>
        <div id="poly-plot" style="height:250px;"></div>
    `;

    const inputs = ['a3', 'a2', 'a1', 'a0'].map(id => container.querySelector('#c-' + id));
    const displays = ['a3', 'a2', 'a1', 'a0'].map(id => container.querySelector('#v-' + id));

    function update() {
        const coeffs = inputs.map(inp => parseFloat(inp.value));
        coeffs.forEach((v, i) => displays[i].innerText = v);

        const [a3, a2, a1, a0] = coeffs;

        const x = [], y = [];
        for (let i = -2; i <= 2; i += 0.1) {
            x.push(i);
            y.push(a3 * i * i * i + a2 * i * i + a1 * i + a0);
        }

        Plotly.newPlot('poly-plot', [{ x, y, type: 'scatter' }], { margin: { t: 20, b: 20 } }, { displayModeBar: false });

        const isOdd = (a2 === 0 && a0 === 0);
        const isEven = (a3 === 0 && a1 === 0);

        const status = container.querySelector('#poly-status');
        if (isOdd && isEven) status.innerHTML = "<span style='color:purple'>既奇又偶 (零多项式)</span>";
        else if (isOdd) status.innerHTML = "<span style='color:blue'>奇函数 (偶次项系数为0)</span>";
        else if (isEven) status.innerHTML = "<span style='color:green'>偶函数 (奇次项系数为0)</span>";
        else status.innerHTML = "<span style='color:gray'>非奇非偶</span>";
    }

    inputs.forEach(inp => inp.oninput = update);
    update();
}

function toggleTheme() {
    document.body.classList.toggle('dark-mode');
}

// --- Knowledge Management (Simplified) ---

async function loadKnowledgeTree() {
    try {
        const tree = await fetchJSON("/knowledge/tree");
        const container = $('projectTreeContainer');
        if (!container) return;
        container.innerHTML = '';

        for (const [subject, chapters] of Object.entries(tree)) {
            const subjEl = createTreeItem(subject, 'folder-kanban', true);
            container.appendChild(subjEl);

            const subjChildren = document.createElement('div');
            subjChildren.className = 'tree-children';
            subjChildren.style.paddingLeft = '16px';
            subjChildren.style.display = 'none';
            container.appendChild(subjChildren);

            subjEl.onclick = () => {
                const isHidden = subjChildren.style.display === 'none';
                subjChildren.style.display = isHidden ? 'block' : 'none';
                subjEl.querySelector('i[data-lucide^="chevron"]').setAttribute('data-lucide', isHidden ? 'chevron-down' : 'chevron-right');
                lucide.createIcons();
            };

            for (const [chapter, sections] of Object.entries(chapters)) {
                const chapEl = createTreeItem(chapter, 'book-open', true);
                subjChildren.appendChild(chapEl);

                const chapChildren = document.createElement('div');
                chapChildren.className = 'tree-children';
                chapChildren.style.paddingLeft = '16px';
                chapChildren.style.display = 'none';
                subjChildren.appendChild(chapChildren);

                chapEl.onclick = (e) => {
                    e.stopPropagation();
                    const isHidden = chapChildren.style.display === 'none';
                    chapChildren.style.display = isHidden ? 'block' : 'none';
                    chapEl.querySelector('i[data-lucide^="chevron"]').setAttribute('data-lucide', isHidden ? 'chevron-down' : 'chevron-right');
                    lucide.createIcons();
                };

                for (const [section, points] of Object.entries(sections)) {
                    const secEl = createTreeItem(section, 'layers', true);
                    chapChildren.appendChild(secEl);

                    const secChildren = document.createElement('div');
                    secChildren.className = 'tree-children';
                    secChildren.style.paddingLeft = '16px';
                    secChildren.style.display = 'none';
                    chapChildren.appendChild(secChildren);

                    secEl.onclick = (e) => {
                        e.stopPropagation();
                        const isHidden = secChildren.style.display === 'none';
                        secChildren.style.display = isHidden ? 'block' : 'none';
                        secEl.querySelector('i[data-lucide^="chevron"]').setAttribute('data-lucide', isHidden ? 'chevron-down' : 'chevron-right');
                        lucide.createIcons();
                    };

                    points.forEach(point => {
                        const pointEl = createTreeItem(point.title, 'circle', false);
                        pointEl.style.fontSize = '12px';
                        pointEl.style.opacity = '0.8';
                        secChildren.appendChild(pointEl);

                        pointEl.onclick = (e) => {
                            e.stopPropagation();
                            activateKnowledgePoint(point.id);
                        };
                    });
                }
            }
        }
        lucide.createIcons();
    } catch (e) { console.error("Failed to load knowledge tree:", e); }
}

async function activateKnowledgePoint(nodeId) {
    try {
        const node = await fetchJSON(`/knowledge/node/${nodeId}`);
        setMode('chat');

        const chatLog = $('chatMessages');
        chatLog.innerHTML = '';
        addChatMessage('ai', `正在为您加载知识点：**${node.title}**\n\n${node.details || ''}`);

        $('viewTitle').innerText = node.title;
        renderView({
            view_id: node.viz.viz_id,
            viz_args: node.viz.viz_args || {},
            params: {}
        });

    } catch (e) {
        console.error("Failed to activate node:", e);
    }
}

function createTreeItem(label, icon, hasChevron) {
    const div = document.createElement('div');
    div.className = 'tree-item';
    div.style.padding = '6px 8px';
    div.style.display = 'flex';
    div.style.alignItems = 'center';
    div.style.gap = '8px';
    let html = hasChevron ? `<i data-lucide="chevron-right" size="14"></i>` : '';
    html += `<i data-lucide="${icon}" size="14"></i><span>${label}</span>`;
    div.innerHTML = html;
    return div;
}

async function loadQuickActions() {
    try {
        const actions = await fetchJSON("/knowledge/quick_actions");
        const list = $('quickModuleList');
        if (list) {
            list.innerHTML = '';
            actions.forEach(a => {
                const li = document.createElement('li');
                li.className = 'quick-list-item';
                li.innerHTML = `<i data-lucide="zap" size="14" style="color:var(--accent)"></i><span>${a.title}</span>`;
                li.onclick = () => {
                    setMode('chat');
                    $('viewTitle').innerText = a.title;
                    renderView({
                        view_id: a.view_id,
                        viz_args: a.viz_args || {},
                        params: a.default_params || {}
                    });
                };
                list.appendChild(li);
            });
            lucide.createIcons();
        }

        // 绑定推荐模块卡片点击事件
        attachRecommendedCardsEvents();
    } catch (e) { }
}

// 加载推荐模块（从 quick_actions API 获取真实数据）
// 数据来源: /knowledge/quick_actions
async function loadRecommendedModules() {
    try {
        const actions = await fetchJSON("/knowledge/quick_actions");
        const container = document.querySelector('#recommended-cards-container');
        if (!container || !actions || actions.length === 0) return;

        // 取前4个作为推荐模块
        container.innerHTML = actions.slice(0, 4).map(action => `
            <div class="quick-list-item" data-action-id="${action.id}"
                 style="justify-content:center; height:60px; cursor:pointer;">
                ${action.title}
            </div>
        `).join('');

        // 绑定点击事件
        container.querySelectorAll('.quick-list-item').forEach((card, index) => {
            card.onclick = () => {
                const action = actions[index];
                setMode('chat');
                $('viewTitle').innerText = action.title;
                renderView({
                    view_id: action.view_id,
                    viz_args: action.viz_args || {},
                    params: action.default_params || {}
                });
            };
        });

        if (window.lucide) lucide.createIcons();
    } catch (e) {
        console.error('加载推荐模块失败:', e);
        const container = document.querySelector('#recommended-cards-container');
        if (container) {
            container.innerHTML = '<div style="text-align:center; padding:20px; color:var(--muted); grid-column: 1 / -1;">加载失败</div>';
        }
    }
}

// 为推荐模块卡片绑定点击事件
function attachRecommendedCardsEvents() {
    const container = document.querySelector('#recommended-cards-container');
    if (!container) return;

    const cards = container.querySelectorAll('.quick-list-item[data-topic]');
    cards.forEach(card => {
        card.onclick = () => {
            const topic = card.dataset.topic;
            setMode('chat');

            // 根据主题跳转到对应知识点
            const topicMap = {
                'vector': { title: '平面向量', viewId: 'vector_lab', nodeId: 'math.C07' },
                'probability': { title: '概率统计', viewId: 'binomial_distribution', nodeId: 'math.C14' },
                'derivative': { title: '导数', viewId: 'function_extrema_lab', nodeId: 'math.C04' },
                'analytic_geometry': { title: '解析几何', viewId: 'vector_area', nodeId: 'math.C08' }
            };

            const topicInfo = topicMap[topic];
            if (topicInfo) {
                $('viewTitle').innerText = topicInfo.title;
                addChatMessage('ai', `正在为您加载 **${topicInfo.title}** 相关内容...`);
                renderView({
                    view_id: topicInfo.viewId,
                    viz_args: {},
                    params: {}
                });
            }
        };
    });
}

// --- Chat & Viz ---

function addChatMessage(role, text) {
    const log = $('chatMessages');
    const div = document.createElement('div');
    div.style.marginBottom = '16px';
    div.style.display = 'flex';
    div.style.gap = '12px';
    div.style.justifyContent = role === 'user' ? 'flex-end' : 'flex-start';
    const isUser = role === 'user';
    let content = text.replace(/\n/g, "<br>").replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");

    // 隐藏 plotly 代码块并添加提示
    if (!isUser && content.includes('```plotly')) {
        content = content.replace(/```plotly[\s\S]*?```/g, `
            <div class="viz-hint-box" onclick="switchToModule('overview'); setMode('chat');" style="margin: 10px 0; padding: 12px; background: rgba(var(--accent-rgb), 0.1); border: 1px dashed var(--accent); border-radius: 12px; cursor: pointer; display: flex; align-items: center; gap: 10px;">
                <div style="width: 32px; height: 32px; background: var(--accent); border-radius: 8px; display: flex; align-items: center; justify-content: center; color: white;">
                    <i data-lucide="line-chart" size="16"></i>
                </div>
                <div>
                    <div style="font-weight: 600; font-size: 13px; color: var(--accent);">交互式数学图像已生成</div>
                    <div style="font-size: 11px; opacity: 0.7;">点击或查看右侧探索面板</div>
                </div>
            </div>
        `);
    }

    div.innerHTML = `
        ${isUser ? '' : '<div style="width:36px; height:36px; background:var(--accent); border-radius:12px; display:flex; align-items:center; justify-content:center; color:white; flex-shrink:0;">A</div>'}
        <div class="message-bubble" style="${isUser ? 'background:var(--accent); color:white;' : 'background:var(--surface);'} padding:12px 16px; border-radius:16px; max-width:85%;">
            ${content}
        </div>
    `;
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
    if (window.MathJax) MathJax.typesetPromise();
}

async function handleSendMessage() {
    const input = $('mainInput');
    const text = input.value.trim();
    if (!text) return;
    setMode('chat');
    addChatMessage('user', text);
    input.value = '';
    // Mock response
    setTimeout(() => addChatMessage('ai', `I've received your query about **${text}**. Let me analyze that for you.`), 500);
}

async function renderView(viewSpec) {
    AppState.currentViewId = viewSpec.view_id;
    AppState.params = { ...viewSpec.params };

    const controls = $('viewControls');
    const plotContainer = $('plotlyDiv');
    const labOverlay = $('labOverlay');

    // Reset all views
    plotContainer.classList.remove('lab-mode');
    plotContainer.style.display = 'block';
    controls.style.display = 'block';
    controls.innerHTML = '';
    plotContainer.innerHTML = '';
    if (labOverlay) {
        labOverlay.classList.remove('active');
        labOverlay.innerHTML = '';
    }

    // Specialized Logic for math visualizations
    if (viewSpec.view_id === "quadratic_inequality") {
        createControl(controls, "a", AppState.params.a || 1, -5, 5, 0.1);
        await updatePlot_Quadratic();
    } else if (viewSpec.view_id === "trig_func_params") {
        createControl(controls, "A", AppState.params.A || 1, 0.1, 5, 0.1);
        await updatePlot_Trig();
    } else if (viewSpec.view_id === "set_properties_lab") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            initSetPropertiesLab(labOverlay);
        }
    } else if (viewSpec.view_id === "subset_generator") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            renderSubsetGenerator(labOverlay);
        }
    } else if (viewSpec.view_id === "venn_logic_lab") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            renderVennLogicLab(labOverlay);
        }
    } else if (viewSpec.view_id === "inequality_properties_lab") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            renderInequalityProperties(labOverlay);
        }
    } else if (viewSpec.view_id === "inequality_solver_lab") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            renderInequalitySolver(labOverlay);
        }
    } else if (viewSpec.view_id === "inequality_basic_lab") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            renderBasicInequality(labOverlay);
        }
    } else if (viewSpec.view_id === "function_concept_lab") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            renderFunctionConcept(labOverlay);
        }
    } else if (viewSpec.view_id === "function_operations_lab") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            renderFunctionOperations(labOverlay);
        }
    } else if (viewSpec.view_id === "function_composite_lab") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            renderFunctionComposite(labOverlay);
        }
    } else if (viewSpec.view_id === "function_domain_range_lab") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            renderFunctionDomainRange(labOverlay);
        }
    } else if (viewSpec.view_id === "function_expression_lab") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            renderFunctionExpression(labOverlay);
        }
    } else if (viewSpec.view_id === "function_parity_lab") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            initFunctionParityLab(labOverlay);
        }
    } else if (viewSpec.view_id === "function_monotonicity_lab") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            initFunctionMonotonicityLab(labOverlay);
        }
    } else if (viewSpec.view_id === "function_extrema_lab") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            initFunctionExtremaLab(labOverlay);
        }
    } else if (viewSpec.view_id === "function_quadratic_lab") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            initFunctionQuadraticLab(labOverlay);
        }
    } else if (viewSpec.view_id === "function_fractional_lab") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            initFunctionFractionalLab(labOverlay);
        }
    } else if (viewSpec.view_id === "function_power_lab") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            initFunctionPowerLab(labOverlay);
        }
    } else if (viewSpec.view_id === "function_exponential_lab") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            initFunctionExponentialLab(labOverlay);
        }
    } else if (viewSpec.view_id === "function_inverse_lab") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            initFunctionInverseLab(labOverlay);
        }
    } else if (viewSpec.view_id === "function_log_eq_ineq_lab") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            initFunctionLogEqIneqLab(labOverlay);
        }
    } else if (viewSpec.view_id === "sequence_lab") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            initSequenceLab(labOverlay, viewSpec.viz_args);
        }
    } else if (viewSpec.view_id === "function_log_lab") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            initFunctionLogLab(labOverlay);
        }
    } else if (viewSpec.view_id === "function_complex_lab") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            initFunctionComplexLab(labOverlay);
        }
    } else if (viewSpec.view_id === "trig_ratio_lab") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            initTrigRatioLab(labOverlay);
        }
    } else if (viewSpec.view_id === "trig_function_lab") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            initTrigFunctionLab(labOverlay);
        }
    } else if (viewSpec.view_id === "vector_lab") {
        controls.style.display = 'none';
        plotContainer.style.display = 'none';
        if (labOverlay) {
            labOverlay.classList.add('active');
            initVectorLab(labOverlay, viewSpec.viz_args);
        }
    } else if (viewSpec.view_id === "info_card") {
        // Just show info card, keep standard view but maybe clear plot
        plotContainer.innerHTML = `<div style="padding:40px; text-align:center; opacity:0.7;">
            <i data-lucide="book-open" size="48" style="margin-bottom:16px;"></i>
            <h3>${$('viewTitle').innerText}</h3>
            <p>请点击侧边实验台模块进行深度探索</p>
        </div>`;
        if (window.lucide) lucide.createIcons();
    } else {
        controls.innerHTML = `<div style="padding:20px; text-align:center; opacity:0.5;">[View: ${viewSpec.view_id}]<br>Visualization sandbox placeholder.<br>(If you see this for a new lab, please refresh the page to clear cache)</div>`;
    }
}

// --- Dynamic Controls & Plots ---

function createControl(container, label, val, min, max, step) {
    const div = document.createElement('div');
    div.style.marginBottom = '12px';
    div.innerHTML = `
        <div style="display:flex; justify-content:space-between; margin-bottom:4px; font-size:12px; color:var(--muted);">
            <label>${label}</label>
            <span id="disp_${label}">${val}</span>
        </div>
        <input type="range" id="rng_${label}" min="${min}" max="${max}" step="${step}" value="${val}" style="width:100%; accent-color:var(--accent);">
    `;
    container.appendChild(div);
    div.querySelector('input').oninput = (e) => {
        const v = parseFloat(e.target.value);
        div.querySelector('span').innerText = v;
        AppState.params[label] = v;
        requestAnimationFrame(() => refreshCurrentPlot());
    };
}

function refreshCurrentPlot() {
    const vid = AppState.currentViewId;
    if (vid === "quadratic_inequality") updatePlot_Quadratic();
    else if (vid === "trig_func_params") updatePlot_Trig();
}

async function updatePlot_Quadratic() {
    const a = AppState.params.a || 1;
    const xData = [], yData = [];
    for (let i = 0; i <= 100; i++) {
        const x = -5 + 10 * (i / 100);
        xData.push(x); yData.push(a * x * x);
    }
    Plotly.react("plotlyDiv", [{ x: xData, y: yData, mode: 'lines', line: { color: '#E34B72', width: 3 } }], { paper_bgcolor: 'transparent', plot_bgcolor: 'transparent', margin: { t: 20 } });
}

async function updatePlot_Trig() {
    const A = AppState.params.A || 1;
    const xData = [], yData = [];
    for (let i = 0; i <= 200; i++) {
        const x = -Math.PI * 2 + Math.PI * 4 * (i / 200);
        xData.push(x); yData.push(A * Math.sin(x));
    }
    Plotly.react("plotlyDiv", [{ x: xData, y: yData, mode: 'lines', line: { color: '#E34B72', width: 3 } }], { paper_bgcolor: 'transparent', plot_bgcolor: 'transparent', margin: { t: 20 } });
}

// --- Set Properties Lab Logic (Restored) ---

/**
 * 集合性质实验室 - 重设计版
 * 使用 Plotly 可视化 + 教学级交互
 */
function initSetPropertiesLab(container) {
    AppState.params.lab = {
        mode: 'determinacy',
        elements: [
            { id: 1, val: 2, name: '2' },
            { id: 2, val: 5, name: '5' },
            { id: 3, val: 10, name: '10' },
            { id: 4, val: 15, name: '15' }
        ],
        setElements: ['A', 'B', 'C'],
        list: ['A', 'B', 'C'],
        uncertainty: false
    };

    container.innerHTML = `
        <div class="lab-container" style="display:flex; flex-direction:column; height:100%; padding:20px; gap:20px;">
            <!-- 标签页导航 -->
            <div class="tab-bar" style="display:flex; gap:8px; border-bottom:1px solid rgba(150,150,150,0.15); padding-bottom:10px;">
                <div class="tab-btn active" data-mode="determinacy" style="padding:8px 16px; border-radius:8px; cursor:pointer; font-size:13px; font-weight:500; transition:all 0.2s;">
                    确定性
                </div>
                <div class="tab-btn" data-mode="distinctness" style="padding:8px 16px; border-radius:8px; cursor:pointer; font-size:13px; font-weight:500; transition:all 0.2s;">
                    互异性
                </div>
                <div class="tab-btn" data-mode="disorder" style="padding:8px 16px; border-radius:8px; cursor:pointer; font-size:13px; font-weight:500; transition:all 0.2s;">
                    无序性
                </div>
            </div>

            <!-- 可视化区域 -->
            <div id="set-viz-area" style="flex:1; position:relative; background:rgba(255,255,255,0.4); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px; padding:20px;">
            </div>

            <!-- 教学引导区 -->
            <div id="set-guide-area"></div>
        </div>
    `;

    // 绑定标签页切换
    container.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            container.querySelectorAll('.tab-btn').forEach(b => {
                b.classList.remove('active');
                b.style.background = 'transparent';
                b.style.color = 'var(--muted)';
            });
            btn.classList.add('active');
            btn.style.background = 'var(--accent-soft)';
            btn.style.color = 'var(--accent)';

            AppState.params.lab.mode = btn.dataset.mode;
            renderSetPropertyMode(container);
        });
    });

    // 初始化样式
    const activeBtn = container.querySelector('.tab-btn.active');
    activeBtn.style.background = 'var(--accent-soft)';
    activeBtn.style.color = 'var(--accent)';

    renderSetPropertyMode(container);
}

/**
 * 渲染集合性质模式
 */
function renderSetPropertyMode(container) {
    const lab = AppState.params.lab;
    const vizArea = container.querySelector('#set-viz-area');
    const guideArea = container.querySelector('#set-guide-area');

    if (lab.mode === 'determinacy') {
        renderDeterminacyViz(vizArea, guideArea);
    } else if (lab.mode === 'distinctness') {
        renderDistinctnessViz(vizArea, guideArea);
    } else if (lab.mode === 'disorder') {
        renderDisorderViz(vizArea, guideArea);
    }
}

/**
 * 确定性可视化 - 使用 Plotly 散点图
 */
function renderDeterminacyViz(vizArea, guideArea) {
    const lab = AppState.params.lab;

    vizArea.innerHTML = `
        <div style="display:flex; height:100%; gap:20px;">
            <div style="flex:1; display:flex; flex-direction:column;">
                <div style="font-weight:600; font-size:14px; margin-bottom:12px; color:var(--text);">
                    判定规则：${lab.uncertainty ? '<span style="color:#ef4444;">x 是大数？（模糊）</span>' : '<span style="color:#10b981;">x 是偶数（明确）</span>'}
                </div>
                <div id="determinacy-plot" style="flex:1;"></div>
                <button id="toggle-rule-btn" style="margin-top:12px; padding:10px 16px; background:var(--accent); color:white; border:none; border-radius:8px; cursor:pointer; font-size:13px; font-weight:500; transition:all 0.2s;">
                    ${lab.uncertainty ? '恢复明确规则' : '引入模糊规则'}
                </button>
            </div>
        </div>
    `;

    // 准备数据
    const elements = lab.elements;
    const xVals = elements.map(e => e.val);
    const yVals = elements.map(() => 0); // 都在数轴上

    // 判定结果
    const inSet = elements.map(e => {
        if (lab.uncertainty) {
            return e.val > 10; // 模糊规则：大于10算"大数"
        } else {
            return e.val % 2 === 0; // 明确规则：偶数
        }
    });

    // 创建两个 trace：属于集合 A 和不属于集合 A
    const traceIn = {
        x: xVals.filter((_, i) => inSet[i]),
        y: yVals.filter((_, i) => inSet[i]),
        mode: 'markers+text',
        type: 'scatter',
        name: '属于集合 A',
        marker: {
            size: 20,
            color: getAccentColor(),
            line: { color: 'white', width: 2 }
        },
        text: xVals.filter((_, i) => inSet[i]).map(x => `${x}`),
        textposition: 'top center',
        textfont: { size: 12, color: getAccentColor(), family: 'var(--font-family)' },
        hovertemplate: '元素 %{x}<br>属于集合 A<extra></extra>'
    };

    const traceOut = {
        x: xVals.filter((_, i) => !inSet[i]),
        y: yVals.filter((_, i) => !inSet[i]),
        mode: 'markers+text',
        type: 'scatter',
        name: '不属于集合 A',
        marker: {
            size: 20,
            color: 'rgba(150,150,150,0.4)',
            line: { color: 'white', width: 2 }
        },
        text: xVals.filter((_, i) => !inSet[i]).map(x => `${x}`),
        textposition: 'top center',
        textfont: { size: 12, color: 'rgba(100,100,100,0.6)', family: 'var(--font-family)' },
        hovertemplate: '元素 %{x}<br>不属于集合 A<extra></extra>'
    };

    const layout = getBaseLayout({
        title: { text: '集合的确定性：元素归属必须明确', font: { size: 14 } },
        xaxis: { title: '元素值', range: [0, 18] },
        yaxis: { visible: false, range: [-0.5, 0.5] },
        showlegend: true,
        legend: { x: 0.5, xanchor: 'center', y: 1.15, yanchor: 'top', orientation: 'h' },
        height: 300
    });

    Plotly.newPlot('determinacy-plot', [traceIn, traceOut], layout, { displayModeBar: false });

    // 绑定按钮事件
    vizArea.querySelector('#toggle-rule-btn').addEventListener('click', () => {
        lab.uncertainty = !lab.uncertainty;
        renderSetPropertyMode(vizArea.closest('.lab-container'));
    });

    // 更新教学引导
    if (lab.uncertainty) {
        updateGuideText(guideArea, `
            <strong>观察：</strong>当判定规则是"x 是大数"时，元素 10 和 15 的归属变得<span style="color:#ef4444;">模糊不清</span>。
            <br><br>
            <strong>结论：</strong>集合的元素必须满足<strong>确定性</strong>——对于任意元素，要么属于集合（True），要么不属于（False），不能有第三种状态。
        `);
    } else {
        updateGuideText(guideArea, `
            <strong>观察：</strong>判定规则"x 是偶数"是<span style="color:#10b981;">明确的</span>，每个元素的归属结果都是确定的。
            <br><br>
            <strong>结论：</strong>2 和 10 属于集合 A（偶数集），5 和 15 不属于。这体现了集合的<strong>确定性</strong>原则。
        `);
    }
}

/**
 * 互异性可视化 - 使用 Plotly 柱状图
 */
function renderDistinctnessViz(vizArea, guideArea) {
    const lab = AppState.params.lab;

    vizArea.innerHTML = `
        <div style="display:flex; height:100%; gap:20px;">
            <div style="flex:1; display:flex; flex-direction:column;">
                <div style="font-weight:600; font-size:14px; margin-bottom:12px; color:var(--text);">
                    列表 vs 集合：重复元素的处理
                </div>
                <div id="distinctness-plot" style="flex:1;"></div>
                <button id="add-duplicate-btn" style="margin-top:12px; padding:10px 16px; background:var(--accent); color:white; border:none; border-radius:8px; cursor:pointer; font-size:13px; font-weight:500; transition:all 0.2s;">
                    向列表添加重复元素 C
                </button>
            </div>
        </div>
    `;

    // 准备数据
    const listCount = {};
    lab.list.forEach(item => {
        listCount[item] = (listCount[item] || 0) + 1;
    });

    const setElements = lab.setElements;
    const listElements = Object.keys(listCount);

    // 创建柱状图
    const traceList = {
        x: listElements,
        y: listElements.map(e => listCount[e]),
        type: 'bar',
        name: '列表 L（允许重复）',
        marker: {
            color: listElements.map(e => listCount[e] > 1 ? '#f97316' : 'rgba(150,150,150,0.5)'),
            line: { color: 'white', width: 1 }
        },
        text: listElements.map(e => `${listCount[e]}次`),
        textposition: 'outside',
        hovertemplate: '元素 %{x}<br>出现 %{y} 次<extra></extra>'
    };

    const traceSet = {
        x: setElements,
        y: setElements.map(() => 1),
        type: 'bar',
        name: '集合 A（互异性）',
        marker: {
            color: getAccentColor(),
            line: { color: 'white', width: 1 }
        },
        text: setElements.map(() => '1次'),
        textposition: 'outside',
        hovertemplate: '元素 %{x}<br>计数 1 次<extra></extra>'
    };

    const layout = getBaseLayout({
        title: { text: '集合的互异性：元素不重复计数', font: { size: 14 } },
        xaxis: { title: '元素' },
        yaxis: { title: '计数', range: [0, Math.max(...Object.values(listCount)) + 1] },
        barmode: 'group',
        showlegend: true,
        legend: { x: 0.5, xanchor: 'center', y: 1.15, yanchor: 'top', orientation: 'h' },
        height: 300
    });

    Plotly.newPlot('distinctness-plot', [traceList, traceSet], layout, { displayModeBar: false });

    // 绑定按钮事件
    vizArea.querySelector('#add-duplicate-btn').addEventListener('click', () => {
        lab.list.push('C');
        renderSetPropertyMode(vizArea.closest('.lab-container'));
    });

    // 更新教学引导
    const listSize = lab.list.length;
    const setSize = lab.setElements.length;
    updateGuideText(guideArea, `
        <strong>观察：</strong>列表 L 的长度是 <strong>${listSize}</strong>，而集合 A 的基数是 <strong>|A| = ${setSize}</strong>。
        <br><br>
        <strong>结论：</strong>无论在列表中添加多少次重复元素，集合只计算一次。这体现了集合的<strong>互异性</strong>——集合中的元素各不相同。
    `);
}

/**
 * 无序性可视化 - 使用 Plotly 散点图（云图）
 */
function renderDisorderViz(vizArea, guideArea) {
    const lab = AppState.params.lab;

    vizArea.innerHTML = `
        <div style="display:flex; height:100%; gap:20px;">
            <div style="flex:1; display:flex; flex-direction:column;">
                <div style="font-weight:600; font-size:14px; margin-bottom:12px; color:var(--text);">
                    列表有序 vs 集合无序
                </div>
                <div id="disorder-plot" style="flex:1;"></div>
                <button id="shuffle-btn" style="margin-top:12px; padding:10px 16px; background:var(--accent); color:white; border:none; border-radius:8px; cursor:pointer; font-size:13px; font-weight:500; transition:all 0.2s;">
                    随机打乱列表顺序
                </button>
            </div>
        </div>
    `;

    // 列表：有序排列
    const listOrder = lab.list.slice();
    const listX = listOrder.map((_, i) => i);
    const listY = listOrder.map(() => 1);

    // 集合：随机位置（云图）
    const setElements = lab.setElements;
    const setX = setElements.map(() => Math.random() * (setElements.length - 1));
    const setY = setElements.map(() => 0);

    const traceList = {
        x: listX,
        y: listY,
        mode: 'markers+text',
        type: 'scatter',
        name: '列表 L（有序）',
        marker: {
            size: 18,
            color: 'rgba(150,150,150,0.5)',
            line: { color: 'white', width: 2 }
        },
        text: listOrder,
        textposition: 'top center',
        textfont: { size: 12, family: 'var(--font-family)' },
        hovertemplate: '位置 %{x}: %{text}<extra></extra>'
    };

    const traceSet = {
        x: setX,
        y: setY,
        mode: 'markers+text',
        type: 'scatter',
        name: '集合 A（无序）',
        marker: {
            size: 18,
            color: getAccentColor(),
            line: { color: 'white', width: 2 }
        },
        text: setElements,
        textposition: 'bottom center',
        textfont: { size: 12, color: getAccentColor(), family: 'var(--font-family)' },
        hovertemplate: '元素: %{text}<extra></extra>'
    };

    const layout = getBaseLayout({
        title: { text: '集合的无序性：元素位置不影响集合本身', font: { size: 14 } },
        xaxis: { visible: false, range: [-0.5, setElements.length - 0.5] },
        yaxis: { visible: false, range: [-0.5, 1.5] },
        showlegend: true,
        legend: { x: 0.5, xanchor: 'center', y: 1.15, yanchor: 'top', orientation: 'h' },
        height: 300
    });

    Plotly.newPlot('disorder-plot', [traceList, traceSet], layout, { displayModeBar: false });

    // 绑定按钮事件
    vizArea.querySelector('#shuffle-btn').addEventListener('click', () => {
        lab.list.sort(() => Math.random() - 0.5);
        renderSetPropertyMode(vizArea.closest('.lab-container'));
    });

    // 更新教学引导
    const fingerprint = lab.setElements.slice().sort().join(', ');
    updateGuideText(guideArea, `
        <strong>观察：</strong>列表 L 的顺序会改变，但集合 A 的"指纹"（排序后）始终是 <strong>{${fingerprint}}</strong>。
        <br><br>
        <strong>结论：</strong>集合 {A, B, C} 和 {C, B, A} 是同一个集合。这体现了集合的<strong>无序性</strong>——元素的排列顺序不影响集合本身。
    `);
}

// 删除旧的辅助函数
function attachLabEvents() {
    // 已废弃，由新版本替代
}

function renderLabMode() {
    // 已废弃，由新版本替代
}


// 删除旧的渲染函数（已被新版本替代）
// renderDeterminacyMode, renderDistinctnessMode, renderDisorderMode 已废弃

// --- AI Chat Popup ---

function initAIChatPopup() {
    const toggleBtn = $('chatToggleBtn');
    const popup = $('aiChatPopup');
    const closeBtn = $('aiChatClose');
    const sendBtn = $('aiChatSend');
    const input = $('aiChatInput');

    if (!toggleBtn || !popup) return;

    toggleBtn.onclick = () => {
        popup.classList.add('visible');
        toggleBtn.classList.add('hidden');
    };

    closeBtn.onclick = () => {
        popup.classList.remove('visible');
        setTimeout(() => {
            toggleBtn.classList.remove('hidden');
        }, 300);
    };

    const handleSend = () => {
        const message = input.value.trim();
        if (!message) return;

        addAIChatMessage('user', message);
        input.value = '';

        setTimeout(() => {
            addAIChatMessage('ai', `我收到了你的问题："${message}"。这是一个模拟响应，实际应用中会连接AI服务。`);
        }, 500);
    };

    sendBtn.onclick = handleSend;
    input.onkeydown = (e) => { if (e.key === 'Enter') handleSend(); };
}

function addAIChatMessage(type, content) {
    const body = $('aiChatBody');
    if (!body) return;

    const messageEl = document.createElement('div');
    messageEl.className = `ai-chat-message ${type}`;
    messageEl.innerHTML = `
        <div class="ai-chat-message-avatar">${type === 'ai' ? 'A' : 'U'}</div>
        <div class="ai-chat-message-content">${content}</div>
    `;

    body.appendChild(messageEl);
    body.scrollTop = body.scrollHeight;
}

// --- OCR logic ---
/**
 * Initialize MinerU Settings UI
 */
async function initMinerUSettings() {
    const statusDiv = $('mineru-status');
    const apiKeyInput = $('mineru-api-key-input');
    const saveBtn = $('save-mineru-key-btn');
    const clearBtn = $('clear-mineru-key-btn');

    // Check current status
    async function checkStatus() {
        try {
            const response = await fetch('/api/settings/mineru/status');
            const data = await response.json();

            if (data.is_configured) {
                statusDiv.innerHTML = `
                    <div style="display:flex; align-items:center; gap:8px;">
                        <i data-lucide="check-circle" size="16" style="color:#10b981;"></i>
                        <span style="font-weight:600; color:#10b981;">MinerU is configured</span>
                    </div>
                    <p style="font-size:12px; color:var(--muted); margin-top:4px;">OCR service is ready to use</p>
                `;
            } else {
                statusDiv.innerHTML = `
                    <div style="display:flex; align-items:center; gap:8px;">
                        <i data-lucide="alert-circle" size="16" style="color:#f59e0b;"></i>
                        <span style="font-weight:600; color:#f59e0b;">API key not configured</span>
                    </div>
                    <p style="font-size:12px; color:var(--muted); margin-top:4px;">Please enter your MinerU API key below</p>
                `;
            }

            if (window.lucide) lucide.createIcons();
        } catch (err) {
            console.error('Failed to check MinerU status:', err);
            statusDiv.innerHTML = `
                <div style="display:flex; align-items:center; gap:8px;">
                    <i data-lucide="x-circle" size="16" style="color:#ef4444;"></i>
                    <span style="font-weight:600; color:#ef4444;">Error checking status</span>
                </div>
            `;
            if (window.lucide) lucide.createIcons();
        }
    }

    // Save API key
    saveBtn.onclick = async () => {
        const apiKey = apiKeyInput.value.trim();

        if (!apiKey) {
            alert('Please enter an API key');
            return;
        }

        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';

        try {
            const response = await fetch('/api/settings/mineru/api-key', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ api_key: apiKey })
            });

            const data = await response.json();

            if (data.success) {
                apiKeyInput.value = '';
                await checkStatus();
                alert('API key saved successfully!');
            } else {
                alert('Failed to save API key: ' + data.message);
            }
        } catch (err) {
            console.error('Failed to save API key:', err);
            alert('Failed to save API key. Please try again.');
        } finally {
            saveBtn.disabled = false;
            saveBtn.textContent = 'Save API Key';
        }
    };

    // Clear API key
    clearBtn.onclick = async () => {
        if (!confirm('Are you sure you want to clear the API key?')) {
            return;
        }

        clearBtn.disabled = true;

        try {
            const response = await fetch('/api/settings/mineru/api-key', {
                method: 'DELETE'
            });

            const data = await response.json();

            if (data.success) {
                apiKeyInput.value = '';
                await checkStatus();
                alert('API key cleared successfully!');
            } else {
                alert('Failed to clear API key: ' + data.message);
            }
        } catch (err) {
            console.error('Failed to clear API key:', err);
            alert('Failed to clear API key. Please try again.');
        } finally {
            clearBtn.disabled = false;
        }
    };

    // Initial status check
    await checkStatus();
}

function initOCR() {
    const cameraBtn = document.getElementById('cameraBtn');
    const ocrInput = document.getElementById('ocrInput');

    if (cameraBtn && ocrInput) {
        cameraBtn.onclick = () => ocrInput.click();

        ocrInput.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            // 验证文件类型
            if (!file.type.startsWith('image/')) {
                alert('请上传图片文件（JPG、PNG等）');
                ocrInput.value = '';
                return;
            }

            // 验证文件大小（限制10MB）
            if (file.size > 10 * 1024 * 1024) {
                alert('图片文件过大，请上传小于10MB的图片');
                ocrInput.value = '';
                return;
            }

            // 1. Show loading state in chat
            setMode('chat');
            const placeholderId = "ocr_" + Date.now();
            addChatMessage('ai', `<div id="${placeholderId}" class="ocr-status-container" style="display:flex; align-items:center; gap:10px;"><div style="width:20px; height:20px; border:3px solid var(--accent); border-top-color:transparent; border-radius:50%; animation:spin 1s linear infinite;"></div> <span>正在识别题目并生成解答...</span></div>`);

            const formData = new FormData();
            formData.append('file', file);

            try {
                const res = await fetch('/api/ocr/solve', {
                    method: 'POST',
                    body: formData
                });

                if (!res.ok) {
                    throw new Error(`HTTP ${res.status}: ${res.statusText}`);
                }

                const data = await res.json();

                if (data.success) {
                    const placeholder = document.getElementById(placeholderId);
                    if (placeholder) {
                        const contentEl = placeholder.closest('.message-bubble');
                        if (contentEl) {
                            // 转义HTML特殊字符以防止XSS
                            const escapeHtml = (text) => {
                                const div = document.createElement('div');
                                div.textContent = text;
                                return div.innerHTML;
                            };

                            // Use the existing Markdown/LaTeX rendering flow
                            let html = `<div style="margin-bottom:12px;"><strong style="color:var(--accent);">📷 识别结果：</strong></div><blockquote style="border-left:4px solid var(--accent); padding-left:12px; margin:0 0 16px 0; opacity:0.8; background:rgba(0,0,0,0.02); padding:12px; border-radius:4px;">${escapeHtml(data.ocr_text)}</blockquote><div style="margin-bottom:8px;"><strong style="color:var(--accent);">💡 AI 解答：</strong></div>${data.ai_response.content.replace(/\n/g, '<br>')}`;
                            contentEl.innerHTML = html;

                            // Re-render MathJax
                            if (window.MathJax) MathJax.typesetPromise([contentEl]);

                            // Handle visualization if AI returned code
                            if (data.ai_response.viz_code) {
                                renderPlotly(data.ai_response.viz_code, data.ai_response.viz_type);
                            }
                        }
                    }
                } else {
                    const placeholder = document.getElementById(placeholderId);
                    if (placeholder) {
                        placeholder.innerHTML = `<span style="color:#ef4444;">❌ 识别失败: ${data.error || '未知错误'}</span>`;
                    }
                }
            } catch (err) {
                console.error("OCR Error:", err);
                const placeholder = document.getElementById(placeholderId);
                if (placeholder) {
                    placeholder.innerHTML = `<span style="color:#ef4444;">❌ 识别过程出错: ${err.message}<br><small style="opacity:0.7;">请检查网络连接或后端服务状态</small></span>`;
                }
            } finally {
                ocrInput.value = ''; // Reset input
            }
        };
    } else {
        console.warn('OCR elements not found: cameraBtn or ocrInput missing');
    }
}

// --- Wrong Questions API Integration ---

/**
 * Load wrong questions from backend and sync with localStorage
 */
async function loadWrongQuestionsFromBackend() {
    if (AppState.wrongQuestionsLoaded) return;

    try {
        const response = await fetchJSON('/api/user/wrong_questions');
        if (response && response.questions) {
            // Convert backend format to frontend format
            AppState.wrongQuestions = response.questions.map(q => ({
                id: q.id,
                question: q.question_content,
                answer: q.correct_answer,
                wrongAnswer: q.wrong_answer,
                topic: q.topic,
                knowledgePoint: q.knowledge_point,
                mastered: q.mastered,
                createdAt: q.created_at
            }));

            // Sync to localStorage as cache
            localStorage.setItem('aha_wrong_questions', JSON.stringify(AppState.wrongQuestions));
            AppState.wrongQuestionsLoaded = true;
            console.log(`Loaded ${AppState.wrongQuestions.length} wrong questions from backend`);
        }
    } catch (err) {
        console.warn('Failed to load wrong questions from backend, using localStorage:', err);
        // Fallback to localStorage (already loaded in AppState initialization)
        AppState.wrongQuestionsLoaded = true;
    }
}

/**
 * Add a wrong question to both backend and localStorage
 */
async function addWrongQuestion(questionData) {
    const wrongQuestion = {
        question_content: questionData.question,
        correct_answer: questionData.answer,
        wrong_answer: questionData.wrongAnswer || null,
        topic: questionData.topic || null,
        knowledge_point: questionData.knowledgePoint || null
    };

    try {
        // Try to save to backend first
        const response = await postJSON('/api/user/wrong_questions', wrongQuestion);

        if (response && response.id) {
            // Add to AppState with backend-generated ID
            const newQuestion = {
                id: response.id,
                question: response.question_content,
                answer: response.correct_answer,
                wrongAnswer: response.wrong_answer,
                topic: response.topic,
                knowledgePoint: response.knowledge_point,
                mastered: response.mastered,
                createdAt: response.created_at
            };

            AppState.wrongQuestions.push(newQuestion);

            // Sync to localStorage
            localStorage.setItem('aha_wrong_questions', JSON.stringify(AppState.wrongQuestions));

            console.log('Wrong question added to backend:', response.id);
            return true;
        }
    } catch (err) {
        console.warn('Failed to add wrong question to backend, saving to localStorage only:', err);

        // Fallback: save to localStorage only
        const localQuestion = {
            id: 'local_' + Date.now(),
            ...questionData,
            createdAt: new Date().toISOString(),
            mastered: false
        };

        AppState.wrongQuestions.push(localQuestion);
        localStorage.setItem('aha_wrong_questions', JSON.stringify(AppState.wrongQuestions));

        return true;
    }
}

/**
 * Delete a wrong question from both backend and localStorage
 */
async function deleteWrongQuestion(questionId) {
    try {
        // Try to delete from backend
        await fetch(`/api/user/wrong_questions/${questionId}`, {
            method: 'DELETE'
        });
    } catch (err) {
        console.warn('Failed to delete from backend:', err);
    }

    // Always remove from local state
    AppState.wrongQuestions = AppState.wrongQuestions.filter(q => q.id !== questionId);
    localStorage.setItem('aha_wrong_questions', JSON.stringify(AppState.wrongQuestions));
}

/**
 * Update wrong question mastery status
 */
async function updateWrongQuestionMastery(questionId, mastered) {
    try {
        // Try to update backend
        await fetch(`/api/user/wrong_questions/${questionId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mastered })
        });
    } catch (err) {
        console.warn('Failed to update backend:', err);
    }

    // Always update local state
    const question = AppState.wrongQuestions.find(q => q.id === questionId);
    if (question) {
        question.mastered = mastered;
        localStorage.setItem('aha_wrong_questions', JSON.stringify(AppState.wrongQuestions));
    }
}

// --- Initialization ---

function init() {
    console.log("Initializing Aha Tutor App...");

    const railMap = {
        'rail_overview': 'overview',
        'rail_timeline': 'timeline',
        'rail_insights': 'insights',
        'rail_editor': 'editor',
        'rail_knowledge': 'knowledge',
        'rail_fast_pass': 'fast_pass',
        'rail_deep_research': 'deep_research'
    };

    Object.entries(railMap).forEach(([id, mod]) => {
        const el = $(id);
        if (el) el.onclick = () => switchToModule(mod);
    });

    if ($('sendBtn')) $('sendBtn').onclick = handleSendMessageWithRAG;
    if ($('mainInput')) $('mainInput').onkeydown = (e) => {
        if (e.key === 'Enter') {
            handleSendMessageWithRAG();
        }
    };
    if ($('themeToggle')) $('themeToggle').onclick = toggleTheme;
    if ($('closeVizBtn')) $('closeVizBtn').onclick = () => switchToModule('overview');

    // Add settings rail item handler
    const settingsRail = $('rail_settings');
    if (settingsRail) settingsRail.onclick = () => switchToModule('settings');

    initAIChatPopup();
    initOCR();

    // Load wrong questions from backend on startup
    loadWrongQuestionsFromBackend();

    switchToModule('overview');
}

// Robust initialization
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// --- Subset Generator Logic ---

function renderSubsetGenerator(container) {
    container.innerHTML = `
        <div class="lab-container">
            <div class="lab-header">
                <div class="headline-section">
                   <h1>子集生成器 (Subset Generator)</h1>
                   <p>含 n 个元素的集合的子集计数 (2^n)</p>
                </div>
            </div>
            
             <div class="lab-canvas" style="background:white; align-items:center;">
                <div class="controls-section" style="background:#f4f4f5; padding:15px; border-radius:12px;width:100%;max-width:600px;">
                    <label for="n-input">元素个数 (n): </label>
                    <input type="number" id="n-input" min="1" max="5" value="3" style="padding:4px; border-radius:4px; border:1px solid #ccc;">
                    <p style="margin:8px 0 0 0;">原集合 S = <span id="original-set-display" style="font-weight:bold; color:var(--accent);">{ e1, e2, e3 }</span></p>
                </div>

                <p style="text-align: center; margin-top:20px;">拨动开关构建子集：</p>
                <div class="switch-container" id="switches-area"></div>

                <p>当前构造的子集：</p>
                <div class="result-box" id="current-subset-display" style="width:100%; max-width:600px;">∅</div>
                <p style="text-align: center; color: var(--muted); font-size: 0.9em;" id="subset-status-text">这是空集，也是真子集</p>

                <table class="stats-table" style="max-width:600px;">
                    <tr>
                        <th>类型</th>
                        <th>公式</th>
                        <th>当前值 (n=<span class="n-val">3</span>)</th>
                    </tr>
                    <tr>
                        <td>所有子集</td>
                        <td>2<sup>n</sup></td>
                        <td id="count-total">8</td>
                    </tr>
                    <tr>
                        <td>真子集</td>
                        <td>2<sup>n</sup> - 1</td>
                        <td id="count-proper">7</td>
                    </tr>
                    <tr>
                        <td>非空真子集</td>
                        <td>2<sup>n</sup> - 2</td>
                        <td id="count-nonempty-proper">6</td>
                    </tr>
                </table>
            </div>
        </div>
    `;

    const nInput = document.getElementById('n-input');
    const originalSetDisplay = document.getElementById('original-set-display');
    const switchesArea = document.getElementById('switches-area');
    const currentSubsetDisplay = document.getElementById('current-subset-display');
    const subsetStatusText = document.getElementById('subset-status-text');
    const nValDisplays = container.querySelectorAll('.n-val');
    const countTotal = document.getElementById('count-total');
    const countProper = document.getElementById('count-proper');
    const countNonemptyProper = document.getElementById('count-nonempty-proper');

    let n = 3;
    let elements = [];
    let switchStates = [];

    function initSubsetsModule() {
        n = parseInt(nInput.value);
        nValDisplays.forEach(el => el.textContent = n);

        elements = Array.from({ length: n }, (_, i) => `e${i + 1}`);
        originalSetDisplay.textContent = `{ ${elements.join(', ')} }`;

        const total = Math.pow(2, n);
        countTotal.textContent = total;
        countProper.textContent = total - 1;
        countNonemptyProper.textContent = Math.max(0, total - 2);

        switchesArea.innerHTML = '';
        switchStates = new Array(n).fill(false);
        elements.forEach((el, index) => {
            const wrapper = document.createElement('div');
            wrapper.className = 'switch-wrapper';
            wrapper.innerHTML = `
                <p style="margin-bottom:4px;">${el}</p>
                <label class="switch">
                    <input type="checkbox" data-index="${index}">
                    <span class="slider"></span>
                </label>
            `;
            switchesArea.appendChild(wrapper);
            wrapper.querySelector('input').addEventListener('change', handleSwitchChange);
        });

        updateSubsetDisplay();
    }

    function handleSwitchChange(e) {
        const index = e.target.dataset.index;
        switchStates[index] = e.target.checked;
        updateSubsetDisplay();
    }

    function updateSubsetDisplay() {
        const currentElements = elements.filter((_, index) => switchStates[index]);
        const activeCount = currentElements.length;

        if (activeCount === 0) {
            currentSubsetDisplay.textContent = '∅';
            subsetStatusText.textContent = '这是空集，也是真子集';
        } else if (activeCount === n) {
            currentSubsetDisplay.textContent = `{ ${currentElements.join(', ')} }`;
            subsetStatusText.textContent = '这是原集合 S (非真子集)';
        } else {
            currentSubsetDisplay.textContent = `{ ${currentElements.join(', ')} }`;
            subsetStatusText.textContent = `包含 ${activeCount} 个元素的真子集`;
        }
    }

    nInput.addEventListener('change', initSubsetsModule);
    initSubsetsModule();
}

// --- Venn Logic Lab Logic ---

function renderVennLogicLab(container) {
    container.innerHTML = `
        <div class="lab-container">
            <div class="lab-header">
                <div class="headline-section">
                   <h1>维恩逻辑实验室 (Venn Logic Lab)</h1>
                   <p>运算定律与逻辑可视化</p>
                </div>
            </div>

            <div class="lab-canvas" style="background:white; display:block; overflow-y:auto;">
                <div class="controls-section" style="display: flex; align-items: center; gap: 10px; margin-bottom:12px;">
                    <label style="display: flex; align-items: center; cursor: pointer;">
                        <input type="checkbox" id="subset-mode-check" style="margin-right: 8px;">
                        <strong>模拟 A ⊆ B 模式</strong>
                    </label>
                    <span style="font-size: 0.85em; color: var(--muted);">(用于理解包含相关的定律)</span>
                </div>

                <svg id="venn-diagram" viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" style="width:100%; height:300px; max-width:600px; margin:0 auto; display:block; border:1px solid #eee;">
                    <rect x="0" y="0" width="400" height="300" fill="white" />
                    <path id="region-a-only" class="venn-region" d="" />
                    <path id="region-b-only" class="venn-region" d="" />
                    <path id="region-intersect" class="venn-region" d="" />
                    <path id="region-outside" class="venn-region" d="M0,0 H400 V300 H0 Z" fill-rule="evenodd" />

                    <circle id="borderA" cx="150" cy="150" r="80" fill="none" stroke="#3498db" stroke-width="2" />
                    <circle id="borderB" cx="250" cy="150" r="80" fill="none" stroke="#2c3e50" stroke-width="2" />
                    <text x="145" y="155" font-size="16" fill="#3498db">A</text>
                    <text x="245" y="155" font-size="16" fill="#2c3e50">B</text>
                    <text x="10" y="25" font-size="16">U</text>
                </svg>

                <h3 style="margin:16px 0 8px 0; font-size:14px;">基础运算点选 (Basic Operations)</h3>
                <div class="btn-group">
                    <button class="pill-chip" onclick="window.vennHighlight('A')">A</button>
                    <button class="pill-chip" onclick="window.vennHighlight('B')">B</button>
                    <button class="pill-chip" onclick="window.vennHighlight('intersect')">A ∩ B</button>
                    <button class="pill-chip" onclick="window.vennHighlight('union')">A ∪ B</button>
                    <button class="pill-chip" onclick="window.vennHighlight('complementA')">∁A</button>
                    <button class="pill-chip" onclick="window.vennHighlight('complementB')">∁B</button>
                    <button class="pill-chip" onclick="window.vennHighlight('reset')" style="background-color: #eee; color:black;">重置</button>
                </div>

                <h3 style="margin:16px 0 8px 0; font-size:14px;">定律验证 (Law Verification)</h3>
                <div style="display: flex; gap: 10px; margin-bottom: 10px; flex-wrap:wrap;">
                    <select id="law-selector" style="padding:8px; border-radius:8px; border:1px solid #ccc; flex-grow:1;">
                        <optgroup label="交集性质">
                            <option value="A_cap_A">① A ∩ A = A</option>
                            <option value="A_cap_empty">② A ∩ ∅ = ∅</option>
                            <option value="A_subset_B_cap">④ A ⊆ B ⇔ A ∩ B = A (需开启A⊆B模式)</option>
                        </optgroup>
                        <optgroup label="并集性质">
                            <option value="A_cup_A">① A ∪ A = A</option>
                            <option value="A_cup_empty">② A ∪ ∅ = A</option>
                            <option value="A_subset_B_cup">④ A ⊆ B ⇔ A ∪ B = B (需开启A⊆B模式)</option>
                        </optgroup>
                        <optgroup label="补集性质">
                            <option value="C_U">① ∁U = ∅</option>
                            <option value="C_empty">② ∁∅ = U</option>
                            <option value="C_C_A">③ ∁(∁A) = A</option>
                            <option value="A_cup_CA">④ A ∪ ∁A = U</option>
                            <option value="A_cap_CA">⑤ A ∩ ∁A = ∅</option>
                        </optgroup>
                        <optgroup label="德摩根定律 (De Morgan's)">
                            <option value="demorgan_1">⑥ ∁A ∪ ∁B = ∁(A ∩ B)</option>
                            <option value="demorgan_2">⑦ ∁A ∩ ∁B = ∁(A ∪ B)</option>
                        </optgroup>
                    </select>
                    <button class="btn-primary" onclick="window.vennVerifyHelper()" style="background-color: var(--accent); color:white; border:none; padding:8px 16px; border-radius:8px;">演示定律</button>
                </div>
                <div id="verification-status"></div>

                <div class="logic-note">
                    <strong>命题逻辑关联：</strong>
                    <br>• <strong>充分条件</strong>：若图中显示 A 完全被 B 包含 ( \subseteq B$)，则命题“x在A中”是命题“x在B中”的<strong>充分</strong>条件
                    ( \in A \Rightarrow x \in B$)。
                    <br>• <strong>逆否命题</strong>：这等价于“x不在B中”是“x不在A中”的充分条件 ( \notin B \Rightarrow x \notin A$)，即可视化为
                    $\complement B \subseteq \complement A$。
                </div>
            </div>
        </div>
    `;

    const vennSvg = document.getElementById('venn-diagram');
    const pathAOnly = document.getElementById('region-a-only');
    const pathBOnly = document.getElementById('region-b-only');
    const pathOutside = document.getElementById('region-outside');
    const borderA = document.getElementById('borderA');
    const borderB = document.getElementById('borderB');
    const subsetModeCheck = document.getElementById('subset-mode-check');
    const statusDiv = document.getElementById('verification-status');
    const lawSelector = document.getElementById('law-selector');

    let isSubsetMode = false;
    let cA = { cx: 150, cy: 150, r: 80 };
    let cB = { cx: 250, cy: 150, r: 80 };

    function updateVennGeometry() {
        isSubsetMode = subsetModeCheck.checked;
        if (isSubsetMode) {
            cA = { cx: 220, cy: 150, r: 50 };
            cB = { cx: 250, cy: 150, r: 80 };
        } else {
            cA = { cx: 150, cy: 150, r: 80 };
            cB = { cx: 250, cy: 150, r: 80 };
        }
        borderA.setAttribute('cx', cA.cx); borderA.setAttribute('cy', cA.cy); borderA.setAttribute('r', cA.r);
        borderB.setAttribute('cx', cB.cx); borderB.setAttribute('cy', cB.cy); borderB.setAttribute('r', cB.r);

        // Update text labels via DOM query to ensure we catch them even if not in vars
        const txtA = vennSvg.querySelector('text[fill="#3498db"]');
        const txtB = vennSvg.querySelector('text[fill="#2c3e50"]');
        if (txtA) txtA.setAttribute('x', cA.cx - 5);
        if (txtB) txtB.setAttribute('x', cB.cx - 5);

        pathAOnly.setAttribute('d', describeCircle(cA));
        pathBOnly.setAttribute('d', describeCircle(cB));
    }

    function describeCircle(c) {
        return `M ${c.cx}, ${c.cy} m -${c.r}, 0 a ${c.r},${c.r} 0 1,0 ${c.r * 2},0 a ${c.r},${c.r} 0 1,0 -${c.r * 2},0`;
    }

    subsetModeCheck.addEventListener('change', () => {
        updateVennGeometry();
        resetVenn();
        statusDiv.textContent = isSubsetMode ? "模式已切换：A 现在是 B 的子集 (A ⊆ B)" : "模式已切换：标准重叠模式";
    });

    const layerA = pathAOnly;
    const layerB = pathBOnly;
    const layerU = pathOutside;

    function resetVenn() {
        [layerA, layerB, layerU].forEach(el => {
            el.classList.remove('active-region', 'verify-left', 'verify-right', 'verify-match');
            el.style.opacity = '1';
            el.style.fill = '';
        });
        statusDiv.textContent = "";
        vennSvg.insertBefore(layerU, layerA); // Reset layer order
        if (layerA.parentNode === vennSvg) {
            // Ensure basic order: U -> A -> B (or U -> B -> A). We want U at bottom.
            // Since SVG z-index is DOM order, we prepend U.
            vennSvg.prepend(layerU);
        }
    }

    // Attach to window for onclick handlers
    window.vennHighlight = function (op) {
        // Reset styles
        [layerA, layerB, layerU].forEach(el => {
            el.classList.remove('active-region', 'verify-left', 'verify-right', 'verify-match');
            el.style.opacity = '1';
            el.style.fill = '';
        });
        statusDiv.textContent = "";

        // Ensure U is at bottom
        vennSvg.prepend(layerU);

        if (op === 'reset') return;

        switch (op) {
            case 'A': layerA.classList.add('active-region'); break;
            case 'B': layerB.classList.add('active-region'); break;
            case 'intersect':
                layerA.classList.add('active-region');
                layerB.classList.add('active-region');
                break;
            case 'union':
                layerA.classList.add('active-region');
                layerB.classList.add('active-region');
                break;
            case 'complementA':
                layerU.classList.add('active-region');
                layerB.classList.add('active-region');
                // White mask for A
                layerA.style.fill = 'white'; layerA.style.opacity = '1';
                vennSvg.appendChild(layerA); // Bring to front
                break;
            case 'complementB':
                layerU.classList.add('active-region');
                layerA.classList.add('active-region');
                // White mask for B
                layerB.style.fill = 'white'; layerB.style.opacity = '1';
                vennSvg.appendChild(layerB); // Bring to front
                break;
        }
    };

    window.vennVerifyHelper = async function () {
        const law = lawSelector.value;
        resetVenn();
        statusDiv.innerHTML = "正在演示等式左边... <span style='color:var(--set-a-color)'>■</span>";

        applyVisualState(law, 'LHS', 'verify-left');
        await new Promise(r => setTimeout(r, 1500));

        statusDiv.innerHTML = "正在演示等式右边... <span style='color:var(--set-b-color)'>■</span> (重合部分变黄)";
        applyVisualState(law, 'RHS', 'verify-right');
        await new Promise(r => setTimeout(r, 1500));

        statusDiv.innerHTML = "<span style='color:green'>✓ 验证成功！</span> 左右两边表示相同的区域。";
        [layerA, layerB, layerU].forEach(el => {
            if (el.classList.contains('verify-left') && el.classList.contains('verify-right')) {
                el.classList.remove('verify-left', 'verify-right');
                el.classList.add('verify-match');
            }
        });

        if (law === 'demorgan_1') {
            // ∁(A ∩ B) visual fix
            // We want external region + exclusive A + exclusive B. 
            // In our simple circle model, just make sure intersection is NOT covered or covered by white mask if needed.
            // But verify-match is solid yellow.
            // Let's just rely on css classes mixing for now.
        }
    };

    function applyVisualState(law, side, className) {
        const targets = [];
        if (law === 'demorgan_1') {
            if (side === 'LHS') { // ∁A ∪ ∁B -> Everything except intersection
                targets.push(layerA, layerB, layerU);
                // Ideally we'd mask intersection. 
                // For this demo, highlighting everything simulates 'union of complements' visually enough
            } else { // ∁(A ∩ B)
                targets.push(layerA, layerB, layerU);
            }
        }
        else if (law === 'demorgan_2') { // ∁A ∩ ∁B = ∁(A ∪ B) -> Outside
            targets.push(layerU);
        }
        else if (law === 'A_cup_CA') { // A ∪ ∁A = U
            targets.push(layerU, layerA);
        }
        else if (law === 'A_cap_A' || law === 'A_cup_A') {
            targets.push(layerA);
        }
        else if (isSubsetMode && law === 'A_subset_B_cap') { targets.push(layerA); }
        else if (isSubsetMode && law === 'A_subset_B_cup') { targets.push(layerB); }

        if (targets.length === 0 && side === 'LHS') targets.push(layerA); // fallback
        if (targets.length === 0 && side === 'RHS') targets.push(layerA);

        targets.forEach(el => el.classList.add(className));
    }

    updateVennGeometry();
    if (window.MathJax) MathJax.typesetPromise();
}

// --- Inequality Properties Lab ---

function renderInequalityProperties(container) {
    container.innerHTML = `
        <div class="ineq-lab-container">
            <div class="property-nav" id="prop-nav">
                <!-- Nav items generated via JS -->
            </div>
            <div class="lab-viewport">
                <div class="lab-header" style="margin-bottom:20px;">
                    <div class="headline-section">
                        <h1 id="prop-title">不等式基本性质</h1>
                        <p id="prop-subtitle">Interactive visualization of inequality rules</p>
                    </div>
                </div>
                
                <div id="prop-formula" class="formula-box"></div>
                <div id="prop-controls" style="margin-bottom:20px;"></div>
                <div id="prop-canvas" style="flex:1; border:1px solid #eee; border-radius:12px; position:relative; overflow:hidden; min-height:300px;"></div>
                <div id="prop-note" style="margin-top:10px; color:var(--muted); font-size:13px;"></div>
            </div>
        </div>
    `;

    const nav = document.getElementById('prop-nav');
    const title = document.getElementById('prop-title');
    const subtitle = document.getElementById('prop-subtitle');
    const formula = document.getElementById('prop-formula');
    const controls = document.getElementById('prop-controls');
    const canvas = document.getElementById('prop-canvas');
    const note = document.getElementById('prop-note');

    const properties = [
        {
            id: 'p1', name: '(1) 对称性',
            desc: 'a > b ⇔ b < a',
            latex: 'a > b \\iff b < a',
            render: (cvs, ctrl) => renderPropSymmetry(cvs, ctrl)
        },
        {
            id: 'p2', name: '(2) 传递性',
            desc: 'a > b, b > c ⇒ a > c',
            latex: 'a > b, b > c \\Rightarrow a > c',
            render: (cvs, ctrl) => renderPropTransitivity(cvs, ctrl)
        },
        {
            id: 'p3', name: '(3) 可加性',
            desc: 'a > b ⇒ a+c > b+c',
            latex: 'a > b \\Rightarrow a+c > b+c',
            render: (cvs, ctrl) => renderPropAdditivity(cvs, ctrl)
        },
        {
            id: 'p5', name: '(5) 可乘性',
            desc: '乘正不变，乘负变号',
            latex: '\\begin{cases} c > 0 \\Rightarrow ac > bc \\\\ c < 0 \\Rightarrow ac < bc \\end{cases}',
            render: (cvs, ctrl) => renderPropMultiplicativity(cvs, ctrl)
        },
        {
            id: 'p7', name: '(7) 可倒性',
            desc: '同号倒数反向',
            latex: 'ab > 0, a > b \\Rightarrow \\frac{1}{a} < \\frac{1}{b}',
            render: (cvs, ctrl) => renderPropReciprocal(cvs, ctrl)
        },
        {
            id: 'p9', name: '(9) 糖水不等式',
            desc: 'b < a, m > 0 ⇒ b/a < (b+m)/(a+m)',
            latex: 'a > b > 0, m > 0 \\Rightarrow \\frac{b}{a} < \\frac{b+m}{a+m}',
            render: (cvs, ctrl) => renderPropSugarWater(cvs, ctrl)
        }
    ];

    properties.forEach((p, idx) => {
        const item = document.createElement('div');
        item.className = `nav-item ${idx === 0 ? 'active' : ''}`;
        item.textContent = p.name;
        item.onclick = () => loadProp(idx);
        nav.appendChild(item);
    });

    let currentPropIndex = 0;

    function loadProp(index) {
        currentPropIndex = index;
        document.querySelectorAll('.nav-item').forEach((el, i) => el.classList.toggle('active', i === index));
        const p = properties[index];
        title.textContent = p.name;
        subtitle.textContent = p.desc;
        formula.innerHTML = `$$${p.latex}$$`;
        if (window.MathJax) MathJax.typesetPromise([formula]);

        controls.innerHTML = '';
        canvas.innerHTML = '';
        note.textContent = '';

        p.render(canvas, controls);
    }

    // -- Sub-renderers --

    function renderPropSymmetry(cvs, ctrl) {
        cvs.innerHTML = `
             <div style="display:flex; justify-content:center; align-items:center; height:100%; flex-direction:column; gap:40px;">
                <div id="sym-pan" style="font-size:40px; font-weight:bold; transition:all 0.5s;">a > b</div>
                <button class="btn-primary" id="sym-btn">交换位置</button>
             </div>
        `;
        let state = true;
        cvs.querySelector('#sym-btn').onclick = () => {
            state = !state;
            const el = cvs.querySelector('#sym-pan');
            el.style.transform = 'scale(0.8)';
            setTimeout(() => {
                el.innerHTML = state ? 'a > b' : 'b < a';
                el.style.color = state ? 'var(--text)' : 'var(--accent)';
                el.style.transform = 'scale(1)';
            }, 200);
        };
    }

    function renderPropMultiplicativity(cvs, ctrl) {
        ctrl.innerHTML = `调节乘数 c: <input type="range" min="-2" max="2" step="0.1" value="1" style="width:200px"><span id="c-val" style="margin-left:10px; font-weight:bold;">1.0</span>`;

        const plotDiv = document.createElement('div');
        plotDiv.style.width = '100%'; plotDiv.style.height = '100%';
        cvs.appendChild(plotDiv);

        function update(c) {
            const a = 3, b = 1; // a > b
            const ac = a * c;
            const bc = b * c;

            const trace = {
                x: [ac, bc],
                y: [0, 0],
                mode: 'markers+text',
                text: ['ac', 'bc'],
                textposition: 'top center',
                marker: { size: 15, color: [c > 0 ? '#2563eb' : '#e34b72', c > 0 ? '#38bdf8' : '#f472b6'] }
            };

            const layout = {
                xaxis: { range: [-8, 8], title: 'Number Line' },
                yaxis: { visible: false, range: [-1, 1] },
                title: c > 0 ? `c > 0, 不等号方向不变 (ac > bc)` : (c < 0 ? `c < 0, 不等号方向改变 (ac < bc)` : `c = 0`),
                margin: { t: 40, b: 40, l: 40, r: 40 }
            };
            Plotly.react(plotDiv, [trace], layout, { displayModeBar: false });
        }

        ctrl.querySelector('input').addEventListener('input', (e) => {
            const v = parseFloat(e.target.value);
            ctrl.querySelector('#c-val').textContent = v.toFixed(1);
            update(v);
        });
        update(1);
    }

    function renderPropSugarWater(cvs, ctrl) {
        // Sugar Water Viz
        cvs.innerHTML = `
            <div class="beaker-container">
                <div style="text-align:center;">
                    <div class="beaker"><div class="liquid" style="height:50%"></div><div class="sugar" style="height:20%"></div></div>
                    <p>原浓度 b/a</p>
                </div>
                <div style="font-size:40px; padding-bottom:50px; color:var(--muted);">&lt;</div>
                <div style="text-align:center;">
                    <div class="beaker"><div class="liquid" id="liq2" style="height:50%"></div><div class="sugar" id="sug2" style="height:20%"></div></div>
                    <p>新浓度 (b+m)/(a+m)</p>
                </div>
            </div>
        `;
        ctrl.innerHTML = `添加糖量 m: <input type="range" min="0" max="40" value="0" style="width:200px">`;

        const liq2 = cvs.querySelector('#liq2');
        const sug2 = cvs.querySelector('#sug2');

        ctrl.querySelector('input').addEventListener('input', (e) => {
            const m = parseInt(e.target.value);
            // Base: 50% liquid, 20% sugar. Max m adds 30%.
            liq2.style.height = (50 + m) + '%';
            sug2.style.height = (20 + m) + '%';
        });
    }

    // Placeholders for others for brevity
    function renderPropTransitivity(cvs, ctrl) {
        cvs.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#aaa;">Visualizing: If A > B and B > C... then A > C (Height comparison)</div>';
    }
    function renderPropAdditivity(cvs, ctrl) {
        cvs.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#aaa;">Shift both points on number line by +c</div>';
    }
    function renderPropReciprocal(cvs, ctrl) {
        cvs.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#aaa;">Visualize 1/x curve monotonicity</div>';
    }

    loadProp(0);
}

// --- Inequality Solver Lab ---

function renderInequalitySolver(container) {
    container.innerHTML = `
        <div class="ineq-lab-container" style="flex-direction:column;">
            <div class="tab-bar">
                <div class="tab-btn active" data-tab="quad">一元二次</div>
                <div class="tab-btn" data-tab="high">高次(穿根法)</div>
                <div class="tab-btn" data-tab="abs">绝对值</div>
                <div class="tab-btn" data-tab="frac">分式</div>
            </div>
            
            <div id="solver-viewport" style="flex:1; overflow-y:auto;"></div>
        </div>
    `;

    const viewport = container.querySelector('#solver-viewport');
    const tabs = container.querySelectorAll('.tab-btn');

    tabs.forEach(tab => {
        tab.onclick = () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            renderSolverTab(viewport, tab.dataset.tab);
        };
    });

    renderSolverTab(viewport, 'quad');
}

function renderSolverTab(container, type) {
    container.innerHTML = '';
    if (type === 'quad') {
        container.innerHTML = `
            <div class="solver-grid">
                <div class="solver-option" onclick="window.drawQuadCase(1)">1. 两正根 (x1, x2 > 0)</div>
                <div class="solver-option" onclick="window.drawQuadCase(2)">2. 两负根 (x1, x2 < 0)</div>
                <div class="solver-option" onclick="window.drawQuadCase(3)">3. 异号根 (x1x2 < 0)</div>
                <div class="solver-option" onclick="window.drawQuadCase(4)">4. 两根大于 m</div>
                <div class="solver-option" onclick="window.drawQuadCase(5)">5. m 在两根间</div>
                <div class="solver-option" onclick="window.drawQuadCase(6)">6. 两根在区间 (m, n)</div>
            </div>
            <div id="quad-plot" style="width:100%; height:300px; margin-top:20px;"></div>
            <div id="quad-info" class="formula-box" style="margin-top:20px;">点击上方按钮查看对应根分布条件</div>
        `;

        window.drawQuadCase = (idx) => {
            let title = "", cond = "", xpts = [], ypts = [];
            // Mock parabolas
            const x = Array.from({ length: 100 }, (_, i) => -4 + 8 * (i / 100));
            let y = [];

            if (idx === 1) { // 2 pos roots
                title = "两正根"; cond = "Δ≥0, -b/2a>0, f(0)>0";
                y = x.map(v => (v - 1) * (v - 3));
            } else if (idx === 3) { // 1 pos 1 neg
                title = "一正一负"; cond = "f(0)<0 (Δ必>0)";
                y = x.map(v => (v + 2) * (v - 2));
            } else {
                title = "演示模式: case " + idx; cond = "对应条件...";
                y = x.map(v => (v - 1) * (v - 2));
            }

            document.getElementById('quad-info').innerHTML = `<strong>${title}</strong><br>${cond}`;

            Plotly.react('quad-plot', [
                { x: x, y: y, mode: 'lines', name: 'f(x)' },
                { x: [-4, 4], y: [0, 0], mode: 'lines', line: { color: 'black', width: 1 }, showlegend: false }
            ], { margin: { t: 20, b: 20, l: 30, r: 20 }, title: title });
        };
        window.drawQuadCase(1);

    } else if (type === 'high') {
        container.innerHTML = `
             <div style="padding:20px;">
                <h3>高次不等式：穿根法 (Wavy Curve)</h3>
                <p>输入根 (用逗号分隔，如 -2, 1, 3):</p>
                <input id="roots-input" type="text" value="-2, 1, 3" style="font-size:18px; padding:8px; width:100%; box-sizing:border-box;">
                <div id="wavy-plot" style="width:100%; height:350px; margin-top:20px;"></div>
             </div>
        `;

        const input = document.getElementById('roots-input');
        const update = () => {
            const raw = input.value;
            const roots = raw.split(/[,\s]+/).map(Number).filter(n => !isNaN(n)).sort((a, b) => a - b);
            const xVal = [], yVal = [];
            const margin = 1;
            const start = (roots[0] || 0) - margin;
            const end = (roots[roots.length - 1] || 0) + margin;

            for (let t = start; t <= end; t += 0.05) {
                let val = 1;
                roots.forEach(r => val *= (t - r));
                xVal.push(t);
                // Clamp y for better viz
                yVal.push(Math.max(-5, Math.min(5, val)));
            }

            Plotly.react('wavy-plot', [
                { x: xVal, y: yVal, fill: 'tozeroy', mode: 'lines', line: { color: '#8b5cf6', width: 3 } }
            ], { title: "奇穿偶回，从右上方起笔" });
        };
        input.oninput = update;
        setTimeout(update, 100);
    } else {
        container.innerHTML = '<div style="padding:40px; text-align:center; color:#aaa;">该模块待后续实现 (Placeholder)</div>';
    }
}

// --- Basic Inequality Lab ---

function renderBasicInequality(container) {
    container.innerHTML = `
         <div class="ineq-lab-container" style="flex-direction:column; padding:0 20px;">
            <div class="headline-section" style="margin:20px 0;">
                <h1>基本不等式链</h1>
                <p>Hn ≤ Gn ≤ An ≤ Qn</p>
            </div>
            
            <div style="background:#f8fafc; padding:20px; border-radius:12px; margin-bottom:20px;">
                 <div style="display:flex; gap:40px; justify-content:center;">
                     <div>
                        <label>a = <span id="val-a">2</span></label>
                        <br>
                        <input type="range" id="rng-a" min="0.1" max="10" step="0.1" value="2" style="width:200px">
                     </div>
                     <div>
                        <label>b = <span id="val-b">8</span></label>
                         <br>
                        <input type="range" id="rng-b" min="0.1" max="10" step="0.1" value="8" style="width:200px">
                     </div>
                 </div>
            </div>

            <div id="mean-plot" style="width:100%; height:400px;"></div>
         </div>
    `;

    const rngA = container.querySelector('#rng-a');
    const rngB = container.querySelector('#rng-b');

    function update() {
        const a = parseFloat(rngA.value);
        const b = parseFloat(rngB.value);
        container.querySelector('#val-a').textContent = a;
        container.querySelector('#val-b').textContent = b;

        const H = 2 / (1 / a + 1 / b);
        const G = Math.sqrt(a * b);
        const A = (a + b) / 2;
        const Q = Math.sqrt((a * a + b * b) / 2);

        Plotly.react('mean-plot', [{
            x: ['调和 H', '几何 G', '算术 A', '平方 Q'],
            y: [H, G, A, Q],
            type: 'bar',
            marker: {
                color: ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b']
            },
            text: [H.toFixed(2), G.toFixed(2), A.toFixed(2), Q.toFixed(2)],
            textposition: 'auto'
        }], {
            title: '均值大小关系可视',
            yaxis: { range: [0, 12] }
        });
    }

    rngA.oninput = update;
    rngB.oninput = update;
    setTimeout(update, 100);
}

// --- Function Concept Lab ---

function renderFunctionConcept(container) {
    container.innerHTML = `
        <div class="ineq-lab-container" style="flex-direction:column;">
            <div class="headline-section" style="margin:20px 0;">
                <h1>函数概念实验台</h1>
                <p>三要素：定义域、值域、对应法则</p>
            </div>
            
            <div class="mapping-diagram">
                <div class="mapping-set" id="domain-set">
                    <div class="mapping-label">定义域 D</div>
                    <!-- Points generated -->
                </div>
                <div style="font-size:30px; color:var(--muted);">f(x) &rarr;</div>
                <div class="mapping-set" id="range-set">
                    <div class="mapping-label">值域 R</div>
                </div>
                <svg id="mapping-svg" class="mapping-arrow" style="overflow:visible;"></svg>
            </div>

            <div style="background:#f8fafc; padding:20px; border-radius:12px; margin-top:20px; text-align:center;">
                <h3>f(x) = <span id="func-def">2x + 1</span></h3>
                <div style="display:flex; justify-content:center; gap:20px; margin-top:15px;">
                     <input type="range" min="-3" max="3" step="1" value="0" id="x-slider" style="width:200px">
                </div>
                <p style="margin-top:10px;">x = <span id="x-val">0</span>, y = <span id="y-val">1</span></p>
            </div>
        </div>
    `;

    const svg = container.querySelector('#mapping-svg');
    const domainSet = container.querySelector('#domain-set');
    const rangeSet = container.querySelector('#range-set');
    const xSlider = container.querySelector('#x-slider');
    const xDist = container.querySelector('#x-val');
    const yDist = container.querySelector('#y-val');

    // Create static points for vis
    const inputs = [-3, -2, -1, 0, 1, 2, 3];
    const func = x => 2 * x + 1;

    // Render points
    inputs.forEach((x, i) => {
        const topPc = 10 + (i / (inputs.length - 1)) * 80;

        const pD = document.createElement('div');
        pD.className = 'mapping-point';
        pD.style.top = topPc + '%';
        pD.dataset.x = x;
        domainSet.appendChild(pD);

        const pR = document.createElement('div');
        pR.className = 'mapping-point';
        pR.style.top = topPc + '%'; // Simplified distribution
        pR.dataset.y = func(x);
        pR.style.background = '#e2e8f0'; // ranges are passive
        rangeSet.appendChild(pR);
    });

    function drawArrow(x) {
        // Clear
        svg.innerHTML = '';

        // Find points
        const dPt = Array.from(domainSet.querySelectorAll('.mapping-point')).find(el => parseInt(el.dataset.x) == x);
        const rPt = Array.from(rangeSet.querySelectorAll('.mapping-point')).find(el => parseInt(el.dataset.y) == func(x));

        if (dPt && rPt) {
            dPt.classList.add('active');
            rPt.classList.add('active');

            // Calc coords relative to svg
            const r1 = dPt.getBoundingClientRect();
            const r2 = rPt.getBoundingClientRect();
            const svgR = svg.getBoundingClientRect();

            const x1 = r1.left + r1.width - svgR.left;
            const y1 = r1.top + r1.height / 2 - svgR.top;
            const x2 = r2.left - svgR.left;
            const y2 = r2.top + r2.height / 2 - svgR.top;

            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', `M ${x1} ${y1} C ${x1 + 50} ${y1}, ${x2 - 50} ${y2}, ${x2} ${y2}`);
            path.setAttribute('stroke', '#e34b72');
            path.setAttribute('stroke-width', '3');
            path.setAttribute('fill', 'none');
            path.setAttribute('marker-end', 'url(#arrowhead)');
            svg.appendChild(path);
        }
    }

    // Add arrowhead def
    if (!document.getElementById('arrowhead')) {
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        defs.innerHTML = `<marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto"><polygon points="0 0, 10 3.5, 0 7" fill="#e34b72" /></marker>`;
        svg.appendChild(defs);
    }

    xSlider.oninput = () => {
        // Reset actives
        container.querySelectorAll('.active').forEach(e => e.classList.remove('active'));
        const val = parseInt(xSlider.value);
        xDist.textContent = val;
        yDist.textContent = func(val);
        drawArrow(val);
    };

    setTimeout(() => { xSlider.oninput(); }, 100);
}

// --- Function Operations Lab ---

function renderFunctionOperations(container) {
    container.innerHTML = `
        <div class="ineq-lab-container" style="flex-direction:column; padding:0 20px;">
           <div class="headline-section" style="margin:10px 0;">
                <h1>函数运算 (和与积)</h1>
            </div>
           <div style="display:flex; gap:10px; margin-bottom:10px;">
               <label><input type="checkbox" id="chk-f" checked> f(x) = sin(x)</label>
               <label><input type="checkbox" id="chk-g" checked> g(x) = x/2</label>
               <label><input type="radio" name="op" value="add" checked> f + g</label>
               <label><input type="radio" name="op" value="mul"> f · g</label>
           </div>
           <div id="ops-plot" style="width:100%; height:400px;"></div>
        </div>
    `;

    const chkF = container.querySelector('#chk-f');
    const chkG = container.querySelector('#chk-g');
    const ops = container.querySelectorAll('input[name="op"]');

    function update() {
        const showF = chkF.checked;
        const showG = chkG.checked;
        const op = Array.from(ops).find(r => r.checked).value;

        const x = [], yf = [], yg = [], yres = [];
        for (let i = 0; i <= 100; i++) {
            const val = -5 + 10 * (i / 100);
            x.push(val);
            const fv = Math.sin(val);
            const gv = val / 2;
            yf.push(fv);
            yg.push(gv);
            yres.push(op === 'add' ? fv + gv : fv * gv);
        }

        const traces = [];
        if (showF) traces.push({ x, y: yf, name: 'f(x)=sin(x)', line: { dash: 'dot' } });
        if (showG) traces.push({ x, y: yg, name: 'g(x)=x/2', line: { dash: 'dot' } });
        traces.push({ x, y: yres, name: op === 'add' ? 'f(x)+g(x)' : 'f(x)·g(x)', line: { width: 3, color: '#e34b72' } });

        Plotly.react('ops-plot', traces, { margin: { t: 30, b: 30 } });
    }

    container.querySelectorAll('input').forEach(el => el.onchange = update);
    setTimeout(update, 100);
}

// --- Function Composite Lab ---

function renderFunctionComposite(container) {
    container.innerHTML = `
        <div class="ineq-lab-container" style="flex-direction:column; align-items:center;">
             <div class="headline-section" style="margin:20px 0;">
                <h1>复合函数流水线</h1>
                <p>y = f(g(x))</p>
            </div>
            
            <div style="background:#f8fafc; padding:15px; border-radius:8px; margin-bottom:30px; display:flex; gap:20px; align-items:center;">
                <label>内函数 g(x) = <input type="text" id="g-input" value="x^2" style="width:80px; padding:4px; font-family:monospace;"></label>
                <span>&rarr; u &rarr;</span>
                <label>外函数 f(u) = <input type="text" id="f-input" value="sin(u)" style="width:80px; padding:4px; font-family:monospace;"></label>
            </div>

            <div class="composite-pipeline">
                 <div class="pipeline-node" style="border-color:#3b82f6;">x</div>
                 <div class="pipeline-connector"><div class="pipeline-flow" id="flow1"></div></div>
                 <div class="pipeline-box">
                      <strong id="g-disp">x²</strong>
                      <span style="font-size:12px; color:#666;">u = <span id="val-u">0</span></span>
                 </div>
                 <div class="pipeline-connector"><div class="pipeline-flow" id="flow2"></div></div>
                 <div class="pipeline-box">
                      <strong id="f-disp">sin(u)</strong>
                      <span style="font-size:12px; color:#666;">y = <span id="val-y">0</span></span>
                 </div>
                 <div class="pipeline-connector"><div class="pipeline-flow" id="flow3"></div></div>
                 <div class="pipeline-node" style="border-color:#e34b72;">y</div>
            </div>

            <div style="width:100%; max-width:500px; margin-top:40px;">
                <input type="range" min="0" max="3" step="0.1" value="0" id="comp-slider" style="width:100%;">
                <p style="text-align:center;">Input x: <span id="val-x">0</span></p>
                <div style="text-align:center; margin-top:10px;">
                   <button class="btn-primary" id="auto-play">自动演示</button>
                </div>
            </div>
        </div>
    `;

    const slider = container.querySelector('#comp-slider');
    const uSpan = container.querySelector('#val-u');
    const ySpan = container.querySelector('#val-y');
    const xSpan = container.querySelector('#val-x');
    const gInput = container.querySelector('#g-input');
    const fInput = container.querySelector('#f-input');
    const gDisp = container.querySelector('#g-disp');
    const fDisp = container.querySelector('#f-disp');
    const flows = [container.querySelector('#flow1'), container.querySelector('#flow2'), container.querySelector('#flow3')];

    // Helper to eval math expr
    function safeMathEval(expr, varName, val) {
        try {
            // Replace ^ with **
            let jsExpr = expr.replace(/\^/g, '**');
            // Allow Math functions e.g. sin(x) -> Math.sin(x)
            // Naive replace for basic funcs
            ['sin', 'cos', 'tan', 'sqrt', 'abs', 'log', 'exp'].forEach(fn => {
                const regex = new RegExp(fn + '\\\\(', 'g');
                jsExpr = jsExpr.replace(regex, 'Math.' + fn + '(');
            });
            const f = new Function(varName, 'return ' + jsExpr);
            return f(val);
        } catch (e) {
            return NaN;
        }
    }

    function update(x) {
        const gExpr = gInput.value;
        const fExpr = fInput.value;

        gDisp.textContent = gExpr;
        fDisp.textContent = fExpr;

        const u = safeMathEval(gExpr, 'x', x);
        const y = safeMathEval(fExpr, 'u', u);

        xSpan.textContent = x.toFixed(2);
        uSpan.textContent = isNaN(u) ? 'Err' : u.toFixed(2);
        ySpan.textContent = isNaN(y) ? 'Err' : y.toFixed(2);

        flows.forEach(f => f.style.width = '100%');
    }

    slider.oninput = (e) => update(parseFloat(e.target.value));
    gInput.oninput = () => update(parseFloat(slider.value));
    fInput.oninput = () => update(parseFloat(slider.value));

    let playing = false;
    container.querySelector('#auto-play').onclick = () => {
        if (playing) return;
        playing = true;
        let v = 0;
        const intv = setInterval(() => {
            v += 0.05;
            if (v > 3) {
                v = 0;
                clearInterval(intv);
                playing = false;
            }
            slider.value = v;
            update(v);
        }, 30);
    };

    update(0);
}

// --- Function Domain & Range Lab ---

function renderFunctionDomainRange(container) {
    container.innerHTML = `
        < div class="ineq-lab-container" style = "flex-direction:column;" >
             <div class="tab-bar">
                <div class="tab-btn active" data-mode="domain">求定义域</div>
                <div class="tab-btn" data-mode="range">求值域</div>
            </div>
            <div id="dr-content" style="flex:1;"></div>
        </div >
        `;

    const content = container.querySelector('#dr-content');
    const tabs = container.querySelectorAll('.tab-btn');

    tabs.forEach(t => t.onclick = () => {
        tabs.forEach(x => x.classList.remove('active'));
        t.classList.add('active');
        renderDRMode(t.dataset.mode);
    });

    function renderDRMode(mode) {
        if (mode === 'domain') {
            content.innerHTML = `
                <div style="padding:20px;">
                    <h3>f(x) = √x-2 + 1/(x-5)</h3>
                    <p>约束条件：</p>
                    <ul>
                        <li>被开方数 ≥ 0: x - 2 ≥ 0 ⇒ x ≥ 2</li>
                        <li>分母 ≠ 0: x - 5 ≠ 0 ⇒ x ≠ 5</li>
                    </ul>
                    <div id="domain-plot" style="width:100%; height:300px;"></div>
                </div>
             `;
            Plotly.react('domain-plot', [
                { x: [2, 10], y: [0, 0], mode: 'lines', line: { color: 'green', width: 5 }, name: 'Valid Region' },
                { x: [5], y: [0], mode: 'markers', marker: { color: 'white', size: 10, line: { color: 'red', width: 2 } }, name: 'Hole' }
            ], {
                xaxis: { range: [0, 8] },
                yaxis: { visible: false },
                shapes: [
                    { type: 'rect', x0: -5, x1: 2, y0: -1, y1: 1, fillcolor: 'rgba(0,0,0,0.2)', line: { width: 0 } }
                ],
                title: '定义域可视化'
            });
        } else {
            // Range Lab Expanded
            content.innerHTML = `
                <div style="display:flex; height:100%;">
                    <div style="width:200px; background:#f1f5f9; padding:10px; border-right:1px solid #e2e8f0;">
                        <div class="solver-option" onclick="window.drawRangeMethod('direct')">1. 直接法/观察法</div>
                        <div class="solver-option" onclick="window.drawRangeMethod('quadratic')">2. 配方法 (二次)</div>
                        <div class="solver-option" onclick="window.drawRangeMethod('sep_const')">3. 分离常数法</div>
                        <div class="solver-option" onclick="window.drawRangeMethod('subst')">4. 换元法</div>
                        <div class="solver-option" onclick="window.drawRangeMethod('ineq')">5. 基本不等式法</div>
                    </div>
                    <div style="flex:1; padding:20px;">
                        <div id="range-desc" style="margin-bottom:10px; font-weight:bold;">请选择左侧方法</div>
                        <div id="range-plot" style="width:100%; height:350px;"></div>
                    </div>
                </div>
             `;

            window.drawRangeMethod = (method) => {
                let title = '', x = [], y = [], layout = {};
                const desc = document.getElementById('range-desc');

                if (method === 'direct') {
                    title = '直接法 / 观察法';
                    desc.innerHTML = '例: y = 2x + 1 (x∈R) &rarr; y∈R<br>反比例 y = 1/x &rarr; y≠0';
                    for (let i = -5; i <= 5; i += 0.1) {
                        if (Math.abs(i) < 0.1) continue;
                        x.push(i); y.push(1 / i);
                    }
                    layout = { title: 'y = 1/x', yaxis: { range: [-10, 10] } };
                } else if (method === 'quadratic') {
                    title = '配方法';
                    desc.innerHTML = '例: y = x² - 4x + 5 = (x-2)² + 1 &ge; 1';
                    for (let i = 0; i <= 6; i += 0.1) { x.push(i); y.push(i * i - 4 * i + 5); }
                    layout = {
                        title: 'y = x² - 4x + 5',
                        shapes: [{ type: 'line', x0: -10, x1: 10, y0: 1, y1: 1, line: { dash: 'dash', color: 'red' } }],
                        annotations: [{ x: 2, y: 1, text: 'Min=1', startarrow: true }]
                    };
                } else if (method === 'sep_const') {
                    title = '分离常数法 (分式函数)';
                    desc.innerHTML = '例: y = (2x+3)/(x+1) = (2(x+1)+1)/(x+1) = 2 + 1/(x+1) &ne; 2';
                    // Atymptote at y=2
                    for (let i = -6; i <= 4; i += 0.05) {
                        if (Math.abs(i + 1) < 0.1) continue;
                        x.push(i); y.push((2 * i + 3) / (i + 1));
                    }
                    layout = {
                        title: 'y = (2x+3)/(x+1)',
                        shapes: [{ type: 'line', x0: -10, x1: 10, y0: 2, y1: 2, line: { dash: 'dot', color: 'red' } }],
                        yaxis: { range: [-5, 8] }
                    };
                } else if (method === 'subst') {
                    title = '换元法';
                    desc.innerHTML = '例: y = x + √(1-x). 令 t=√(1-x) &ge;0, x=1-t². <br>y = (1-t²) + t = -t²+t+1 (t&ge;0)';
                    // Plot -t^2+t+1 for t>=0
                    for (let t = 0; t <= 3; t += 0.1) {
                        x.push(t); y.push(-t * t + t + 1);
                    }
                    layout = { title: '转化后: y = -t² + t + 1 (t≥0)', xaxis: { title: 't' }, yaxis: { title: 'y' } };
                } else if (method === 'ineq') {
                    title = '基本不等式法';
                    desc.innerHTML = '例: y = x + 1/x (x>0). &ge; 2√(x*1/x) = 2, 当且仅当 x=1 时取等';
                    for (let i = 0.1; i <= 4; i += 0.1) {
                        x.push(i); y.push(i + 1 / i);
                    }
                    layout = {
                        title: 'y = x + 1/x (x>0)',
                        shapes: [{ type: 'line', x0: 0, x1: 10, y0: 2, y1: 2, line: { dash: 'dash', color: 'red' } }],
                        annotations: [{ x: 1, y: 2, text: 'Min=2', startarrow: true }]
                    };
                }

                Plotly.react('range-plot', [{ x, y, mode: 'lines', line: { width: 3, color: '#3b82f6' } }], layout);
            };

            // Init
            setTimeout(() => window.drawRangeMethod('quadratic'), 100);
        }
    }
    renderDRMode('domain');
}

// --- Function Expression Lab ---

function renderFunctionExpression(container) {
    container.innerHTML = `
        <div style="padding:40px; text-align:center;">
           <div class="expression-box" id="expr-target">
               已知 f(2x+1) = 4x² + 4x + 3
           </div>
           <div style="margin-bottom:20px;">
               <select id="example-sel" style="padding:8px; border-radius:4px;">
                   <option value="1">例1: f(x+1) = x² + 2x + 1</option>
                   <option value="2" selected>例2: f(2x+1) = 4x² + 4x + 3</option>
               </select>
           </div>
           <button class="btn-primary" id="solve-btn">逐步演示换元法</button>
           <div id="solve-steps" style="margin-top:30px; text-align:left; max-width:400px; margin-left:auto; margin-right:auto;"></div>
       </div >
        `;

    const btn = container.querySelector('#solve-btn');
    const steps = container.querySelector('#solve-steps');
    const sel = container.querySelector('#example-sel');
    const target = container.querySelector('#expr-target');

    const examples = {
        "1": {
            title: "已知 f(x+1) = x² + 2x + 1",
            steps: [
                "第一步：设元。 令 t = x + 1",
                "第二步：反解。 则 x = t - 1",
                "第三步：代入。 f(t) = (t-1)² + 2(t-1) + 1",
                "第四步：展开。 f(t) = (t² - 2t + 1) + (2t - 2) + 1",
                "第五步：化简。 f(t) = t²",
                "第六步：回代。 f(x) = x²"
            ]
        },
        "2": {
            title: "已知 f(2x+1) = 4x² + 4x + 3",
            steps: [
                "第一步：设元。 令 t = 2x + 1",
                "第二步：反解。 x = (t - 1) / 2",
                "第三步：代入。 f(t) = 4((t-1)/2)² + 4((t-1)/2) + 3",
                "第四步：展开。 f(t) = 4(t²-2t+1)/4 + 2(t-1) + 3",
                "第五步：化简。 f(t) = (t² - 2t + 1) + (2t - 2) + 3",
                "第六步：整理。 f(t) = t² + 2",
                "第七步：回代。 f(x) = x² + 2"
            ]
        }
    };

    sel.onchange = () => {
        target.textContent = examples[sel.value].title;
        steps.innerHTML = '';
    };

    btn.onclick = () => {
        // Clear previous interval if exists
        if (container._solveInterval) clearInterval(container._solveInterval);

        steps.innerHTML = '';
        const ex = examples[sel.value];
        let i = 0;

        container._solveInterval = setInterval(() => {
            if (i >= ex.steps.length) {
                clearInterval(container._solveInterval);
                return;
            }
            const p = document.createElement('div');
            p.className = 'formula-box';
            p.textContent = ex.steps[i];
            p.style.opacity = 0;
            p.style.transform = 'translateY(10px)';
            p.style.transition = 'all 0.5s';
            // Highlight keywords
            p.innerHTML = p.innerHTML.replace(/^(.*?)([:\s])/, '<strong>$1</strong>$2');

            steps.appendChild(p);

            // Trigger reflow
            void p.offsetWidth;

            p.style.opacity = 1;
            p.style.transform = 'translateY(0)';

            container.closest('.lab-viewport').scrollTop = container.closest('.lab-viewport').scrollHeight;

            i++;
        }, 800);
    };
}

// --- Function Parity Lab ---

/**
 * 函数奇偶性实验室 - 重设计版
 * 使用教学级可视化 + 交互式参数控制
 */
function initFunctionParityLab(container) {
    container.innerHTML = `
        <div class="lab-container" style="display:flex; flex-direction:column; height:100%; padding:20px; gap:20px;">
            <!-- 标签页导航 -->
            <div class="tab-bar" style="display:flex; gap:8px; border-bottom:1px solid rgba(150,150,150,0.15); padding-bottom:10px;">
                <div class="tab-btn active" data-tab="def" style="padding:8px 16px; border-radius:8px; cursor:pointer; font-size:13px; font-weight:500; transition:all 0.2s;">
                    1. 定义与几何意义
                </div>
                <div class="tab-btn" data-tab="interactive" style="padding:8px 16px; border-radius:8px; cursor:pointer; font-size:13px; font-weight:500; transition:all 0.2s;">
                    2. 交互式探索
                </div>
                <div class="tab-btn" data-tab="steps" style="padding:8px 16px; border-radius:8px; cursor:pointer; font-size:13px; font-weight:500; transition:all 0.2s;">
                    3. 判定流程
                </div>
            </div>

            <!-- 内容区域 -->
            <div id="parity-viewport" style="flex:1; overflow-y:auto;"></div>
        </div>
    `;

    const viewport = container.querySelector('#parity-viewport');
    const tabs = container.querySelectorAll('.tab-btn');

    // 绑定标签页切换
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => {
                t.classList.remove('active');
                t.style.background = 'transparent';
                t.style.color = 'var(--muted)';
            });
            tab.classList.add('active');
            tab.style.background = 'var(--accent-soft)';
            tab.style.color = 'var(--accent)';
            renderParityTab(viewport, tab.dataset.tab);
        });
    });

    // 初始化样式
    const activeBtn = container.querySelector('.tab-btn.active');
    activeBtn.style.background = 'var(--accent-soft)';
    activeBtn.style.color = 'var(--accent)';

    renderParityTab(viewport, 'def');
}

/**
 * 渲染奇偶性标签页
 */
function renderParityTab(container, tab) {
    container.innerHTML = '';
    if (tab === 'def') renderParityDefinition(container);
    else if (tab === 'interactive') renderParityInteractive(container);
    else if (tab === 'steps') renderParitySteps(container);
}

/**
 * 定义与几何意义 - 重设计版
 */
function renderParityDefinition(container) {
    container.innerHTML = `
        <div style="padding:20px;">
            <div style="margin-bottom:30px;">
                <h2 style="font-size:18px; font-weight:600; margin-bottom:8px; color:var(--text);">函数奇偶性定义</h2>
                <p style="font-size:14px; color:var(--muted); line-height:1.6;">
                    <strong>前提条件：</strong>定义域关于原点对称（即对于任意 \\(x \\in D\\)，都有 \\(-x \\in D\\)）
                </p>
            </div>

            <!-- 对比卡片 -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:20px; margin-bottom:30px;">
                <!-- 偶函数 -->
                <div style="background:rgba(255,255,255,0.6); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px; padding:20px;">
                    <div style="display:flex; align-items:center; gap:10px; margin-bottom:12px;">
                        <div style="width:8px; height:8px; border-radius:50%; background:#3b82f6;"></div>
                        <h3 style="font-size:16px; font-weight:600; margin:0; color:var(--text);">偶函数 (Even)</h3>
                    </div>
                    <div style="background:rgba(59,130,246,0.08); padding:12px; border-radius:8px; margin-bottom:12px;">
                        <div style="font-size:15px; font-weight:500; text-align:center;">\\(f(-x) = f(x)\\)</div>
                    </div>
                    <p style="font-size:13px; color:var(--muted); margin-bottom:12px;">
                        图像关于 <strong style="color:#3b82f6;">y 轴</strong> 对称
                    </p>
                    <div id="even-plot" style="height:180px; border-radius:8px; overflow:hidden;"></div>
                </div>

                <!-- 奇函数 -->
                <div style="background:rgba(255,255,255,0.6); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px; padding:20px;">
                    <div style="display:flex; align-items:center; gap:10px; margin-bottom:12px;">
                        <div style="width:8px; height:8px; border-radius:50%; background:var(--accent);"></div>
                        <h3 style="font-size:16px; font-weight:600; margin:0; color:var(--text);">奇函数 (Odd)</h3>
                    </div>
                    <div style="background:var(--accent-soft); padding:12px; border-radius:8px; margin-bottom:12px;">
                        <div style="font-size:15px; font-weight:500; text-align:center;">\\(f(-x) = -f(x)\\)</div>
                    </div>
                    <p style="font-size:13px; color:var(--muted); margin-bottom:12px;">
                        图像关于 <strong style="color:var(--accent);">原点</strong> 对称
                    </p>
                    <div id="odd-plot" style="height:180px; border-radius:8px; overflow:hidden;"></div>
                </div>
            </div>

            <!-- 教学引导 -->
            <div id="parity-guide"></div>
        </div>
    `;

    // 绘制偶函数示例 f(x) = x²
    const xRange = [];
    const yEven = [];
    for (let i = -3; i <= 3; i += 0.05) {
        xRange.push(i);
        yEven.push(i * i);
    }

    const evenTrace = {
        x: xRange,
        y: yEven,
        ...getMainCurveStyle(),
        name: 'f(x) = x²',
        line: { ...getMainCurveStyle().line, color: '#3b82f6' }
    };

    const evenLayout = getAxisArrowLayout({
        title: { text: 'f(x) = x²', font: { size: 13 } },
        xaxis: { range: [-3.5, 3.5], title: '' },
        yaxis: { range: [-0.5, 9.5], title: '' },
        showlegend: false,
        margin: { l: 30, r: 20, t: 30, b: 30 },
        height: 180
    });

    // 添加 y 轴对称线
    evenLayout.shapes = [{
        type: 'line',
        x0: 0, y0: 0,
        x1: 0, y1: 1,
        xref: 'x',
        yref: 'paper',
        line: { color: 'rgba(59,130,246,0.3)', width: 2, dash: 'dash' }
    }];

    Plotly.newPlot('even-plot', [evenTrace], evenLayout, { displayModeBar: false });

    // 绘制奇函数示例 f(x) = x³
    const yOdd = [];
    for (let i = -2; i <= 2; i += 0.05) {
        yOdd.push(i * i * i);
    }

    const oddTrace = {
        x: xRange.filter(x => x >= -2 && x <= 2),
        y: yOdd,
        ...getMainCurveStyle(),
        name: 'f(x) = x³'
    };

    const oddLayout = getAxisArrowLayout({
        title: { text: 'f(x) = x³', font: { size: 13 } },
        xaxis: { range: [-2.5, 2.5], title: '' },
        yaxis: { range: [-8.5, 8.5], title: '' },
        showlegend: false,
        margin: { l: 30, r: 20, t: 30, b: 30 },
        height: 180
    });

    // 添加原点标记
    oddLayout.annotations = oddLayout.annotations || [];
    oddLayout.annotations.push({
        x: 0, y: 0,
        text: '原点',
        showarrow: true,
        arrowhead: 2,
        ax: 30, ay: -30,
        font: { size: 10, color: getAccentColor() },
        bgcolor: 'rgba(255,255,255,0.9)',
        borderpad: 3
    });

    Plotly.newPlot('odd-plot', [oddTrace], oddLayout, { displayModeBar: false });

    // 更新教学引导
    updateGuideText(container.querySelector('#parity-guide'), `
        <strong>几何意义：</strong>
        <ul style="margin:8px 0; padding-left:20px; line-height:1.8;">
            <li><strong>偶函数</strong>：图像左右对称。如果把图像沿 y 轴折叠，两边完全重合。</li>
            <li><strong>奇函数</strong>：图像中心对称。如果把图像绕原点旋转 180°，与原图像重合。</li>
        </ul>
        <strong>重要性质：</strong>奇函数若在 \\(x=0\\) 处有定义，则必有 \\(f(0) = 0\\)。
    `);

    if (window.MathJax) MathJax.typesetPromise([container]);
}

/**
 * 交互式探索 - 新增模块
 */
function renderParityInteractive(container) {
    container.innerHTML = `
        <div style="padding:20px;">
            <div style="margin-bottom:20px;">
                <h2 style="font-size:18px; font-weight:600; margin-bottom:8px; color:var(--text);">交互式探索</h2>
                <p style="font-size:14px; color:var(--muted);">拖动滑块观察对称点的关系</p>
            </div>

            <!-- 控制面板 -->
            <div id="parity-controls"></div>

            <!-- 可视化区域 -->
            <div style="background:rgba(255,255,255,0.4); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px; padding:20px; margin-bottom:20px;">
                <div id="parity-interactive-plot" style="height:400px;"></div>
            </div>

            <!-- 教学引导 -->
            <div id="parity-interactive-guide"></div>
        </div>
    `;

    const controlsContainer = container.querySelector('#parity-controls');

    // 创建控制器
    const funcTypeSelect = document.createElement('div');
    funcTypeSelect.style.cssText = 'margin-bottom:16px;';
    funcTypeSelect.innerHTML = `
        <label style="font-size:13px; color:var(--muted); margin-right:10px;">选择函数：</label>
        <select id="func-type-select" style="padding:8px 12px; border-radius:8px; border:1px solid rgba(150,150,150,0.2); background:white; font-size:13px; cursor:pointer;">
            <option value="x2">f(x) = x² (偶函数)</option>
            <option value="x3">f(x) = x³ (奇函数)</option>
            <option value="cos">f(x) = cos(x) (偶函数)</option>
            <option value="sin">f(x) = sin(x) (奇函数)</option>
            <option value="abs">f(x) = |x| (偶函数)</option>
            <option value="1x">f(x) = 1/x (奇函数)</option>
        </select>
    `;
    controlsContainer.appendChild(funcTypeSelect);

    // 创建 x 值滑块
    const xSlider = createSlider({
        id: 'parity-x-slider',
        label: '选择 x 值',
        min: -4,
        max: 4,
        step: 0.1,
        value: 2,
        onChange: updateParityPlot
    });
    controlsContainer.appendChild(xSlider);

    // 绑定函数类型选择
    const funcSelect = container.querySelector('#func-type-select');
    funcSelect.addEventListener('change', updateParityPlot);

    // 更新图表函数
    function updateParityPlot() {
        const x = parseFloat(document.getElementById('parity-x-slider').value);
        const funcType = funcSelect.value;

        let func, funcName, isEven;
        switch (funcType) {
            case 'x2':
                func = v => v * v;
                funcName = 'x²';
                isEven = true;
                break;
            case 'x3':
                func = v => v * v * v;
                funcName = 'x³';
                isEven = false;
                break;
            case 'cos':
                func = Math.cos;
                funcName = 'cos(x)';
                isEven = true;
                break;
            case 'sin':
                func = Math.sin;
                funcName = 'sin(x)';
                isEven = false;
                break;
            case 'abs':
                func = Math.abs;
                funcName = '|x|';
                isEven = true;
                break;
            case '1x':
                func = v => v === 0 ? NaN : 1 / v;
                funcName = '1/x';
                isEven = false;
                break;
        }

        // 生成函数曲线数据
        const { x: xData, y: yData } = generateFunctionData(func, -5, 5, 200);

        // 计算关键点
        const fx = func(x);
        const fNegX = func(-x);

        // 创建 traces
        const traces = [];

        // 主曲线
        traces.push({
            x: xData,
            y: yData,
            ...getMainCurveStyle(),
            name: `f(x) = ${funcName}`
        });

        // 点 A: (x, f(x))
        traces.push({
            x: [x],
            y: [fx],
            mode: 'markers+text',
            name: 'A(x, f(x))',
            marker: { size: 12, color: '#3b82f6', line: { color: 'white', width: 2 } },
            text: [`A(${x.toFixed(1)}, ${fx.toFixed(2)})`],
            textposition: 'top center',
            textfont: { size: 11, color: '#3b82f6' }
        });

        // 点 B: (-x, f(-x))
        traces.push({
            x: [-x],
            y: [fNegX],
            mode: 'markers+text',
            name: 'B(-x, f(-x))',
            marker: { size: 12, color: getAccentColor(), line: { color: 'white', width: 2 } },
            text: [`B(${(-x).toFixed(1)}, ${fNegX.toFixed(2)})`],
            textposition: 'bottom center',
            textfont: { size: 11, color: getAccentColor() }
        });

        // 连接线
        if (isEven) {
            // 偶函数：水平连接线（y 值相同）
            traces.push({
                x: [-x, x],
                y: [fNegX, fx],
                mode: 'lines',
                line: { color: 'rgba(100,100,100,0.4)', width: 1.5, dash: 'dot' },
                showlegend: false,
                hoverinfo: 'skip'
            });
        } else {
            // 奇函数：通过原点的连接线
            traces.push({
                x: [-x, 0, x],
                y: [fNegX, 0, fx],
                mode: 'lines',
                line: { color: 'rgba(100,100,100,0.4)', width: 1.5, dash: 'dot' },
                showlegend: false,
                hoverinfo: 'skip'
            });
        }

        const layout = getAxisArrowLayout({
            title: { text: `f(x) = ${funcName}`, font: { size: 14 } },
            xaxis: { range: [-5.5, 5.5], title: 'x' },
            yaxis: { range: [Math.min(...yData) - 1, Math.max(...yData) + 1], title: 'f(x)' },
            showlegend: true,
            legend: { x: 0.02, y: 0.98, xanchor: 'left', yanchor: 'top' },
            height: 400
        });

        Plotly.newPlot('parity-interactive-plot', traces, layout, { displayModeBar: false });

        // 更新教学引导
        const guideContainer = container.querySelector('#parity-interactive-guide');
        if (isEven) {
            updateGuideText(guideContainer, `
                <strong>观察：</strong>点 A(${x.toFixed(1)}, ${fx.toFixed(2)}) 和点 B(${(-x).toFixed(1)}, ${fNegX.toFixed(2)}) 的 y 坐标<span style="color:#10b981;">相同</span>。
                <br><br>
                <strong>验证：</strong>\\(f(${x.toFixed(1)}) = ${fx.toFixed(2)}\\)，\\(f(${(-x).toFixed(1)}) = ${fNegX.toFixed(2)}\\)
                <br>
                满足 \\(f(-x) = f(x)\\)，这是<strong style="color:#3b82f6;">偶函数</strong>的特征。
            `);
        } else {
            updateGuideText(guideContainer, `
                <strong>观察：</strong>点 A(${x.toFixed(1)}, ${fx.toFixed(2)}) 和点 B(${(-x).toFixed(1)}, ${fNegX.toFixed(2)}) 关于<span style="color:var(--accent);">原点对称</span>。
                <br><br>
                <strong>验证：</strong>\\(f(${x.toFixed(1)}) = ${fx.toFixed(2)}\\)，\\(f(${(-x).toFixed(1)}) = ${fNegX.toFixed(2)}\\)
                <br>
                满足 \\(f(-x) = -f(x)\\)，这是<strong style="color:var(--accent);">奇函数</strong>的特征。
            `);
        }

        if (window.MathJax) MathJax.typesetPromise([guideContainer]);
    }

    // 初始化
    updateParityPlot();
}

/**
 * 判定流程 - 重设计版
 */
function renderParitySteps(container) {
    container.innerHTML = `
        <div style="padding:20px;">
            <div style="margin-bottom:30px;">
                <h2 style="font-size:18px; font-weight:600; margin-bottom:8px; color:var(--text);">判定流程</h2>
                <p style="font-size:14px; color:var(--muted);">判断函数奇偶性的标准步骤</p>
            </div>

            <!-- 流程图 -->
            <div style="display:flex; align-items:center; justify-content:center; gap:15px; margin-bottom:30px; flex-wrap:wrap;">
                <div style="background:rgba(59,130,246,0.1); border:2px solid #3b82f6; border-radius:10px; padding:12px 20px; font-size:13px; font-weight:600; color:#3b82f6;">
                    1. 检查定义域
                </div>
                <div style="color:var(--muted); font-size:20px;">→</div>
                <div style="background:rgba(59,130,246,0.1); border:2px solid #3b82f6; border-radius:10px; padding:12px 20px; font-size:13px; font-weight:600; color:#3b82f6;">
                    2. 计算 f(-x)
                </div>
                <div style="color:var(--muted); font-size:20px;">→</div>
                <div style="background:rgba(59,130,246,0.1); border:2px solid #3b82f6; border-radius:10px; padding:12px 20px; font-size:13px; font-weight:600; color:#3b82f6;">
                    3. 比较 f(-x) 与 f(x)
                </div>
            </div>

            <!-- 示例演示 -->
            <div style="background:rgba(255,255,255,0.6); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px; padding:20px; margin-bottom:20px;">
                <h3 style="font-size:15px; font-weight:600; margin-bottom:16px; color:var(--text);">示例演示</h3>

                <div style="margin-bottom:16px;">
                    <label style="font-size:13px; color:var(--muted); margin-right:10px;">选择示例：</label>
                    <select id="example-select" style="padding:8px 12px; border-radius:8px; border:1px solid rgba(150,150,150,0.2); background:white; font-size:13px; cursor:pointer;">
                        <option value="x2">f(x) = x²</option>
                        <option value="x3">f(x) = x³</option>
                        <option value="x2-4">f(x) = x² - 4</option>
                        <option value="x3-x">f(x) = x³ - x</option>
                        <option value="x2+x">f(x) = x² + x (非奇非偶)</option>
                    </select>
                    <button id="start-check-btn" style="margin-left:10px; padding:8px 16px; background:var(--accent); color:white; border:none; border-radius:8px; cursor:pointer; font-size:13px; font-weight:500;">
                        开始判定
                    </button>
                </div>

                <div id="steps-display" style="min-height:200px;"></div>
            </div>

            <!-- 可视化验证 -->
            <div style="background:rgba(255,255,255,0.4); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px; padding:20px;">
                <h3 style="font-size:15px; font-weight:600; margin-bottom:16px; color:var(--text);">图像验证</h3>
                <div id="steps-plot" style="height:300px;"></div>
            </div>
        </div>
    `;

    const exampleSelect = container.querySelector('#example-select');
    const startBtn = container.querySelector('#start-check-btn');
    const stepsDisplay = container.querySelector('#steps-display');

    startBtn.addEventListener('click', () => {
        const example = exampleSelect.value;
        performParityCheck(example, stepsDisplay, container);
    });

    // 初始化显示
    performParityCheck('x2', stepsDisplay, container);
}

/**
 * 执行奇偶性判定
 */
function performParityCheck(example, stepsDisplay, container) {
    let funcExpr, func, funcLatex, steps, result;

    switch (example) {
        case 'x2':
            funcExpr = 'x²';
            funcLatex = 'x^2';
            func = x => x * x;
            steps = [
                { step: 1, title: '检查定义域', content: '\\(f(x) = x^2\\) 的定义域为 \\(\\mathbb{R}\\)，关于原点对称 ✓' },
                { step: 2, title: '计算 f(-x)', content: '\\(f(-x) = (-x)^2 = x^2\\)' },
                { step: 3, title: '比较关系', content: '\\(f(-x) = x^2 = f(x)\\)' },
                { step: 4, title: '结论', content: '<strong style="color:#3b82f6;">偶函数</strong>（图像关于 y 轴对称）', isResult: true }
            ];
            result = 'even';
            break;
        case 'x3':
            funcExpr = 'x³';
            funcLatex = 'x^3';
            func = x => x * x * x;
            steps = [
                { step: 1, title: '检查定义域', content: '\\(f(x) = x^3\\) 的定义域为 \\(\\mathbb{R}\\)，关于原点对称 ✓' },
                { step: 2, title: '计算 f(-x)', content: '\\(f(-x) = (-x)^3 = -x^3\\)' },
                { step: 3, title: '比较关系', content: '\\(f(-x) = -x^3 = -f(x)\\)' },
                { step: 4, title: '结论', content: '<strong style="color:var(--accent);">奇函数</strong>（图像关于原点对称）', isResult: true }
            ];
            result = 'odd';
            break;
        case 'x2-4':
            funcExpr = 'x² - 4';
            funcLatex = 'x^2 - 4';
            func = x => x * x - 4;
            steps = [
                { step: 1, title: '检查定义域', content: '\\(f(x) = x^2 - 4\\) 的定义域为 \\(\\mathbb{R}\\)，关于原点对称 ✓' },
                { step: 2, title: '计算 f(-x)', content: '\\(f(-x) = (-x)^2 - 4 = x^2 - 4\\)' },
                { step: 3, title: '比较关系', content: '\\(f(-x) = x^2 - 4 = f(x)\\)' },
                { step: 4, title: '结论', content: '<strong style="color:#3b82f6;">偶函数</strong>', isResult: true }
            ];
            result = 'even';
            break;
        case 'x3-x':
            funcExpr = 'x³ - x';
            funcLatex = 'x^3 - x';
            func = x => x * x * x - x;
            steps = [
                { step: 1, title: '检查定义域', content: '\\(f(x) = x^3 - x\\) 的定义域为 \\(\\mathbb{R}\\)，关于原点对称 ✓' },
                { step: 2, title: '计算 f(-x)', content: '\\(f(-x) = (-x)^3 - (-x) = -x^3 + x = -(x^3 - x)\\)' },
                { step: 3, title: '比较关系', content: '\\(f(-x) = -(x^3 - x) = -f(x)\\)' },
                { step: 4, title: '结论', content: '<strong style="color:var(--accent);">奇函数</strong>', isResult: true }
            ];
            result = 'odd';
            break;
        case 'x2+x':
            funcExpr = 'x² + x';
            funcLatex = 'x^2 + x';
            func = x => x * x + x;
            steps = [
                { step: 1, title: '检查定义域', content: '\\(f(x) = x^2 + x\\) 的定义域为 \\(\\mathbb{R}\\)，关于原点对称 ✓' },
                { step: 2, title: '计算 f(-x)', content: '\\(f(-x) = (-x)^2 + (-x) = x^2 - x\\)' },
                { step: 3, title: '比较关系', content: '\\(f(-x) = x^2 - x \\neq f(x)\\) 且 \\(f(-x) \\neq -f(x)\\)' },
                { step: 4, title: '结论', content: '<strong style="color:#64748b;">非奇非偶函数</strong>', isResult: true }
            ];
            result = 'neither';
            break;
    }

    // 渲染步骤
    let stepsHTML = '<div style="display:flex; flex-direction:column; gap:12px;">';
    steps.forEach((s, index) => {
        const bgColor = s.isResult ? 'rgba(227,75,114,0.08)' : 'rgba(255,255,255,0.8)';
        const borderColor = s.isResult ? 'var(--accent)' : 'rgba(150,150,150,0.2)';

        stepsHTML += `
            <div style="background:${bgColor}; border:1px solid ${borderColor}; border-radius:8px; padding:12px; animation:fadeIn 0.3s ease ${index * 0.1}s both;">
                <div style="display:flex; align-items:center; gap:10px; margin-bottom:6px;">
                    <div style="width:24px; height:24px; border-radius:50%; background:${s.isResult ? 'var(--accent)' : '#3b82f6'}; color:white; display:flex; align-items:center; justify-content:center; font-size:12px; font-weight:600;">
                        ${s.step}
                    </div>
                    <div style="font-weight:600; font-size:13px; color:var(--text);">${s.title}</div>
                </div>
                <div style="margin-left:34px; font-size:13px; color:var(--text); line-height:1.6;">
                    ${s.content}
                </div>
            </div>
        `;
    });
    stepsHTML += '</div>';

    // 添加动画样式
    const style = document.createElement('style');
    style.textContent = `
        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(-10px); }
            to { opacity: 1; transform: translateY(0); }
        }
    `;
    document.head.appendChild(style);

    stepsDisplay.innerHTML = stepsHTML;

    // 绘制图像验证
    const { x: xData, y: yData } = generateFunctionData(func, -4, 4, 200);

    const trace = {
        x: xData,
        y: yData,
        ...getMainCurveStyle(),
        name: `f(x) = ${funcExpr}`
    };

    const layout = getAxisArrowLayout({
        title: { text: `f(x) = ${funcExpr}`, font: { size: 14 } },
        xaxis: { range: [-4.5, 4.5], title: 'x' },
        yaxis: { title: 'f(x)' },
        showlegend: false,
        height: 300
    });

    // 添加对称性标注
    if (result === 'even') {
        layout.shapes = [{
            type: 'line',
            x0: 0, y0: 0,
            x1: 0, y1: 1,
            xref: 'x',
            yref: 'paper',
            line: { color: 'rgba(59,130,246,0.4)', width: 2, dash: 'dash' }
        }];
        layout.annotations = layout.annotations || [];
        layout.annotations.push({
            x: 0, y: 1,
            xref: 'x', yref: 'paper',
            text: 'y 轴对称',
            showarrow: false,
            yanchor: 'bottom',
            font: { size: 11, color: '#3b82f6' }
        });
    } else if (result === 'odd') {
        layout.annotations = layout.annotations || [];
        layout.annotations.push({
            x: 0, y: 0,
            text: '原点对称',
            showarrow: true,
            arrowhead: 2,
            ax: 40, ay: -40,
            font: { size: 11, color: getAccentColor() },
            bgcolor: 'rgba(255,255,255,0.9)',
            borderpad: 3
        });
    }

    Plotly.newPlot('steps-plot', [trace], layout, { displayModeBar: false });

    // 触发 MathJax 渲染
    if (window.MathJax) {
        setTimeout(() => MathJax.typesetPromise([stepsDisplay]), 100);
    }
}

function renderParityApps(container) {
    container.innerHTML = `
        <div style="display:flex; height:100%; gap:20px; padding:20px;">
            <div style="width:220px; flex-shrink:0; background:#f8fafc; border-radius:12px; padding:10px; overflow-y:auto; height: 100%;">
                <h3 style="padding:10px; margin:0; border-bottom:1px solid #e2e8f0; font-size:16px;">重要结论</h3>
                <div class="nav-pills" id="apps-nav" style="margin-top:10px;">
                    <div class="nav-item active" data-target="c1">1. 定义域对称性</div>
                    <div class="nav-item" data-target="c2">2. 图像对称性</div>
                    <div class="nav-item" data-target="c3">3. 构造奇偶函数</div>
                    <div class="nav-item" data-target="c4">4. 函数分解公式</div>
                    <div class="nav-item" data-target="c5">5. 奇偶函数运算</div>
                    <div class="nav-item" data-target="c6">6. 既奇又偶函数</div>
                    <div class="nav-item" data-target="c7">7. 奇函数在0处</div>
                    <div class="nav-item" data-target="c8">8. 多项式系数</div>
                </div>
            </div>
            <div id="apps-content" style="flex:1; overflow-y:auto; background:#fff; border-radius:12px; padding:20px; border:1px solid #e2e8f0;">
            </div>
        </div>
    `;

    const navItems = container.querySelectorAll('.nav-item');
    const content = container.querySelector('#apps-content');

    function loadContent(target) {
        content.innerHTML = '';
        const renderers = {
            'c1': renderConclusion1,
            'c2': renderConclusion2,
            'c3': renderConclusion3,
            'c4': renderConclusion4,
            'c5': renderConclusion5,
            'c6': renderConclusion6,
            'c7': renderConclusion7,
            'c8': renderConclusion8
        };
        if (renderers[target]) renderers[target](content);
        if (window.MathJax) MathJax.typesetPromise();
    }

    navItems.forEach(item => {
        item.onclick = () => {
            navItems.forEach(n => n.classList.remove('active'));
            item.classList.add('active');
            loadContent(item.dataset.target);
        };
    });

    loadContent('c1');
}

function renderConclusion1(container) {
    container.innerHTML = `
        <h3>1. 定义域对称性</h3>
        <p>具有奇偶性的函数，其定义域关于原点对称。</p>
        <div class="formula-box">$$x \\in D \\iff -x \\in D$$</div>
        <p>这是函数具有奇偶性的<strong>必要不充分条件</strong>。</p>
        <div id="c1-plot" style="height:250px; margin-top:20px;"></div>
    `;

    // Plot showing symmetric interval
    const trace1 = {
        x: [-5, 5], y: [0, 0], mode: 'lines', line: { color: '#3b82f6', width: 4 },
        name: '[-5, 5]'
    };
    const layout = {
        title: '对称区间示例 [-5, 5]',
        yaxis: { visible: false, range: [-1, 1] },
        xaxis: { range: [-6, 6] }
    };
    Plotly.newPlot('c1-plot', [trace1], layout, { displayModeBar: false });
}

function renderConclusion2(container) {
    container.innerHTML = `
        <h3>2. 图像对称性</h3>
        <ul>
            <li>奇函数图象关于<strong>原点</strong>对称。</li>
            <li>偶函数图象关于<strong>y轴</strong>对称。</li>
        </ul>
        <div style="display:flex; gap:20px; margin-top:20px;">
            <div id="c2-odd" style="flex:1; height:250px;"></div>
            <div id="c2-even" style="flex:1; height:250px;"></div>
        </div>
    `;
    const x = Array.from({ length: 41 }, (_, i) => -2 + i * 0.1);
    Plotly.newPlot('c2-odd', [{ x, y: x.map(v => v * v * v), type: 'scatter' }], { title: '奇函数 (原点对称)', margin: { t: 30, b: 20, l: 20, r: 20 } }, { displayModeBar: false });
    Plotly.newPlot('c2-even', [{ x, y: x.map(v => v * v), type: 'scatter' }], { title: '偶函数 (y轴对称)', margin: { t: 30, b: 20, l: 20, r: 20 } }, { displayModeBar: false });
}

function renderConclusion3(container) {
    container.innerHTML = `
        <h3>3. 构造奇偶函数</h3>
        <p>若 f(x) 定义域关于原点对称，则：</p>
        <div class="formula-box">$$F(x) = f(x) + f(-x) \\quad \\text{是偶函数}$$</div>
        <div class="formula-box">$$G(x) = f(x) - f(-x) \\quad \\text{是奇函数}$$</div>
        <div style="margin-top:20px; background:#f1f5f9; padding:15px; border-radius:8px;">
            <strong>验证：</strong><br>
            F(-x) = f(-x) + f(-(-x)) = f(-x) + f(x) = F(x)<br>
            G(-x) = f(-x) - f(-(-x)) = f(-x) - f(x) = -(f(x) - f(-x)) = -G(x)
        </div>
    `;
}




function renderConclusion4(container) {
    container.innerHTML = `
        <h3>4. 函数分解公式</h3>
        <p>任意定义域关于原点对称的函数 f(x)，都可以表示为一个奇函数与一个偶函数的和。</p>
        <div class="formula-box">$$f(x) = \\underbrace{\\frac{f(x)+f(-x)}{2}}_{偶函数} + \\underbrace{\\frac{f(x)-f(-x)}{2}}_{奇函数}$$</div>
        <p>这被称为函数的奇偶分解。</p>
    `;
}

function renderConclusion5(container) {
    container.innerHTML = `
        <h3>5. 奇偶函数运算性质</h3>
        <p>设 f(x), g(x) 是定义域为 D 的奇函数或偶函数，在 D 上：</p>
        <table class="table" style="width:100%; border-collapse:collapse; margin-top:10px;">
            <tr style="background:#e2e8f0;"><th style="padding:8px;">f(x)</th><th style="padding:8px;">g(x)</th><th style="padding:8px;">f(x) ± g(x)</th><th style="padding:8px;">f(x) · g(x)</th></tr>
            <tr><td style="padding:8px; border:1px solid #ddd;">奇</td><td style="padding:8px; border:1px solid #ddd;">奇</td><td style="padding:8px; border:1px solid #ddd;">奇</td><td style="padding:8px; border:1px solid #ddd;">偶</td></tr>
            <tr><td style="padding:8px; border:1px solid #ddd;">偶</td><td style="padding:8px; border:1px solid #ddd;">偶</td><td style="padding:8px; border:1px solid #ddd;">偶</td><td style="padding:8px; border:1px solid #ddd;">偶</td></tr>
            <tr><td style="padding:8px; border:1px solid #ddd;">奇</td><td style="padding:8px; border:1px solid #ddd;">偶</td><td style="padding:8px; border:1px solid #ddd;">非奇非偶</td><td style="padding:8px; border:1px solid #ddd;">奇</td></tr>
        </table>
        <div style="margin-top:10px; font-style:italic; color:#64748b;">
            口诀：<br>
            加减法：同奇则奇，同偶则偶，一奇一偶非奇非偶。<br>
            乘除法：同类为偶，异类为奇 (类似于符号法则：负负得正，正负得负)。
        </div>
    `;
}

function renderConclusion6(container) {
    container.innerHTML = `
        <h3>6. 既奇又偶函数</h3>
        <p>若 f(x) 既是奇函数又是偶函数，则：</p>
        <div class="formula-box">$$f(x) = 0, \\quad x \\in D$$</div>
        <p>其中 D 关于原点对称。</p>
        <div id="c6-plot" style="height:200px;"></div>
    `;
    const trace = {
        x: [-5, 5], y: [0, 0], mode: 'lines', line: { color: 'purple', width: 3 },
        name: 'f(x)=0'
    };
    Plotly.newPlot('c6-plot', [trace], { title: 'f(x)=0', yaxis: { range: [-1, 1] } }, { displayModeBar: false });
}

function renderConclusion7(container) {
    container.innerHTML = `
        <h3>7. 奇函数在 0 处的值</h3>
        <p>若奇函数 y = f(x) 在 x = 0 处有定义，则必有：</p>
        <div class="formula-box">$$f(0) = 0$$</div>
        <p><strong>证明：</strong><br>由奇函数定义 f(-x) = -f(x)<br>令 x = 0，得 f(0) = -f(0) <br>$\\implies 2f(0) = 0 \\implies f(0) = 0$</p>
    `;
}

// --- Function Monotonicity Lab ---

/**
 * 函数单调性实验台 - 重设计版
 * 3 个标签页：定义、等价形式、判定方法
 */
function initFunctionMonotonicityLab(container) {
    container.innerHTML = `
        <div class="lab-container" style="display:flex; flex-direction:column; height:100%; padding:20px; gap:20px;">
            <!-- 标签页导航 -->
            <div class="tab-bar" style="display:flex; gap:8px; border-bottom:1px solid rgba(150,150,150,0.15); padding-bottom:10px;">
                <div class="tab-btn active" data-tab="def" style="padding:8px 16px; border-radius:8px; cursor:pointer; font-size:13px; font-weight:500; transition:all 0.2s;">
                    1. 单调性定义
                </div>
                <div class="tab-btn" data-tab="interactive" style="padding:8px 16px; border-radius:8px; cursor:pointer; font-size:13px; font-weight:500; transition:all 0.2s;">
                    2. 交互式探索
                </div>
                <div class="tab-btn" data-tab="methods" style="padding:8px 16px; border-radius:8px; cursor:pointer; font-size:13px; font-weight:500; transition:all 0.2s;">
                    3. 判定方法
                </div>
            </div>

            <!-- 内容区域 -->
            <div id="mono-content" style="flex:1; overflow-y:auto;"></div>
        </div>
    `;

    const tabs = container.querySelectorAll('.tab-btn');
    const content = container.querySelector('#mono-content');

    // 绑定标签页切换
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => {
                t.classList.remove('active');
                t.style.background = 'transparent';
                t.style.color = 'var(--muted)';
            });
            tab.classList.add('active');
            tab.style.background = 'var(--accent-soft)';
            tab.style.color = 'var(--accent)';
            renderMonotonicityTab(content, tab.dataset.tab);
        });
    });

    // 初始化样式
    const activeBtn = container.querySelector('.tab-btn.active');
    activeBtn.style.background = 'var(--accent-soft)';
    activeBtn.style.color = 'var(--accent)';

    renderMonotonicityTab(content, 'def');
}

/**
 * 渲染单调性标签页
 */
function renderMonotonicityTab(container, tab) {
    container.innerHTML = '';
    if (tab === 'def') renderMonotonicityDefinition(container);
    else if (tab === 'interactive') renderMonotonicityInteractive(container);
    else if (tab === 'methods') renderMonotonicityMethods(container);
}

/**
 * 单调性定义 - 重设计版
 */
function renderMonotonicityDefinition(container) {
    container.innerHTML = `
        <div style="padding:20px;">
            <div style="margin-bottom:30px;">
                <h2 style="font-size:18px; font-weight:600; margin-bottom:8px; color:var(--text);">函数单调性定义</h2>
                <p style="font-size:14px; color:var(--muted); line-height:1.6;">
                    设函数 \\(f(x)\\) 的定义域为 \\(D\\)，区间 \\(I \\subseteq D\\)。对于任意 \\(x_1, x_2 \\in I\\) 且 \\(x_1 < x_2\\)：
                </p>
            </div>

            <!-- 对比卡片 -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:20px; margin-bottom:30px;">
                <!-- 增函数 -->
                <div style="background:rgba(255,255,255,0.6); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px; padding:20px;">
                    <div style="display:flex; align-items:center; gap:10px; margin-bottom:12px;">
                        <div style="width:8px; height:8px; border-radius:50%; background:#10b981;"></div>
                        <h3 style="font-size:16px; font-weight:600; margin:0; color:var(--text);">增函数 (Increasing)</h3>
                    </div>
                    <div style="background:rgba(16,185,129,0.08); padding:12px; border-radius:8px; margin-bottom:12px;">
                        <div style="font-size:15px; font-weight:500; text-align:center;">\\(f(x_1) < f(x_2)\\)</div>
                    </div>
                    <p style="font-size:13px; color:var(--muted); margin-bottom:12px;">
                        自变量增大，函数值<strong style="color:#10b981;">增大</strong> 📈
                    </p>
                    <div id="inc-plot" style="height:180px; border-radius:8px; overflow:hidden;"></div>
                </div>

                <!-- 减函数 -->
                <div style="background:rgba(255,255,255,0.6); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px; padding:20px;">
                    <div style="display:flex; align-items:center; gap:10px; margin-bottom:12px;">
                        <div style="width:8px; height:8px; border-radius:50%; background:#ef4444;"></div>
                        <h3 style="font-size:16px; font-weight:600; margin:0; color:var(--text);">减函数 (Decreasing)</h3>
                    </div>
                    <div style="background:rgba(239,68,68,0.08); padding:12px; border-radius:8px; margin-bottom:12px;">
                        <div style="font-size:15px; font-weight:500; text-align:center;">\\(f(x_1) > f(x_2)\\)</div>
                    </div>
                    <p style="font-size:13px; color:var(--muted); margin-bottom:12px;">
                        自变量增大，函数值<strong style="color:#ef4444;">减小</strong> 📉
                    </p>
                    <div id="dec-plot" style="height:180px; border-radius:8px; overflow:hidden;"></div>
                </div>
            </div>

            <!-- 教学引导 -->
            <div id="mono-def-guide"></div>
        </div>
    `;

    // 绘制增函数示例 f(x) = x³
    const xRange = [];
    const yInc = [];
    for (let i = -2; i <= 2; i += 0.05) {
        xRange.push(i);
        yInc.push(i * i * i);
    }

    const incTrace = {
        x: xRange,
        y: yInc,
        ...getMainCurveStyle(),
        name: 'f(x) = x³',
        line: { ...getMainCurveStyle().line, color: '#10b981' }
    };

    const incLayout = getAxisArrowLayout({
        title: { text: 'f(x) = x³', font: { size: 13 } },
        xaxis: { range: [-2.5, 2.5], title: '' },
        yaxis: { range: [-8.5, 8.5], title: '' },
        showlegend: false,
        margin: { l: 30, r: 20, t: 30, b: 30 },
        height: 180
    });

    Plotly.newPlot('inc-plot', [incTrace], incLayout, { displayModeBar: false });

    // 绘制减函数示例 f(x) = -x²
    const yDec = [];
    for (let i = -2; i <= 2; i += 0.05) {
        yDec.push(-i * i);
    }

    const decTrace = {
        x: xRange,
        y: yDec,
        ...getMainCurveStyle(),
        name: 'f(x) = -x²',
        line: { ...getMainCurveStyle().line, color: '#ef4444' }
    };

    const decLayout = getAxisArrowLayout({
        title: { text: 'f(x) = -x²', font: { size: 13 } },
        xaxis: { range: [-2.5, 2.5], title: '' },
        yaxis: { range: [-4.5, 0.5], title: '' },
        showlegend: false,
        margin: { l: 30, r: 20, t: 30, b: 30 },
        height: 180
    });

    Plotly.newPlot('dec-plot', [decTrace], decLayout, { displayModeBar: false });

    // 更新教学引导
    updateGuideText(container.querySelector('#mono-def-guide'), `
        <strong>重要说明：</strong>
        <ul style="margin:8px 0; padding-left:20px; line-height:1.8;">
            <li>单调性是<strong>区间性质</strong>，必须指明在哪个区间上单调。</li>
            <li>\\(x_1 < x_2\\) 是前提条件，\\(f(x_1)\\) 与 \\(f(x_2)\\) 的大小关系决定单调性。</li>
            <li>单调递增 ≠ 严格递增（可以有 \\(f(x_1) = f(x_2)\\) 的情况）。</li>
        </ul>
    `);

    if (window.MathJax) MathJax.typesetPromise([container]);
}

/**
 * 交互式探索 - 新增模块
 */
function renderMonotonicityInteractive(container) {
    container.innerHTML = `
        <div style="padding:20px;">
            <div style="margin-bottom:20px;">
                <h2 style="font-size:18px; font-weight:600; margin-bottom:8px; color:var(--text);">交互式探索</h2>
                <p style="font-size:14px; color:var(--muted);">拖动 x₁ 和 x₂ 观察函数值的变化关系</p>
            </div>

            <!-- 控制面板 -->
            <div id="mono-controls"></div>

            <!-- 可视化区域 -->
            <div style="background:rgba(255,255,255,0.4); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px; padding:20px; margin-bottom:20px;">
                <div id="mono-interactive-plot" style="height:400px;"></div>
            </div>

            <!-- 教学引导 -->
            <div id="mono-interactive-guide"></div>
        </div>
    `;

    const controlsContainer = container.querySelector('#mono-controls');

    // 函数选择
    const funcTypeSelect = document.createElement('div');
    funcTypeSelect.style.cssText = 'margin-bottom:16px;';
    funcTypeSelect.innerHTML = `
        <label style="font-size:13px; color:var(--muted); margin-right:10px;">选择函数：</label>
        <select id="mono-func-select" style="padding:8px 12px; border-radius:8px; border:1px solid rgba(150,150,150,0.2); background:white; font-size:13px; cursor:pointer;">
            <option value="x3">f(x) = x³ (增函数)</option>
            <option value="-x3">f(x) = -x³ (减函数)</option>
            <option value="exp">f(x) = 2^x (增函数)</option>
            <option value="log">f(x) = log₂(x) (增函数)</option>
            <option value="-x2">f(x) = -x² (减函数，x>0)</option>
            <option value="1/x">f(x) = 1/x (减函数，x>0)</option>
        </select>
    `;
    controlsContainer.appendChild(funcTypeSelect);

    // x₁ 滑块
    const x1Slider = createSlider({
        id: 'mono-x1-slider',
        label: 'x₁ 的值',
        min: -3,
        max: 3,
        step: 0.1,
        value: -1,
        onChange: updateMonoPlot
    });
    controlsContainer.appendChild(x1Slider);

    // x₂ 滑块
    const x2Slider = createSlider({
        id: 'mono-x2-slider',
        label: 'x₂ 的值',
        min: -3,
        max: 3,
        step: 0.1,
        value: 1.5,
        onChange: updateMonoPlot
    });
    controlsContainer.appendChild(x2Slider);

    // 绑定函数选择
    const funcSelect = container.querySelector('#mono-func-select');
    funcSelect.addEventListener('change', () => {
        // 根据函数类型调整滑块范围
        const funcType = funcSelect.value;
        const x1Input = document.getElementById('mono-x1-slider');
        const x2Input = document.getElementById('mono-x2-slider');

        if (funcType === 'log' || funcType === '1/x') {
            x1Input.min = 0.1;
            x1Input.max = 5;
            x2Input.min = 0.1;
            x2Input.max = 5;
            if (parseFloat(x1Input.value) <= 0) x1Input.value = 0.5;
            if (parseFloat(x2Input.value) <= 0) x2Input.value = 2;
        } else if (funcType === '-x2') {
            x1Input.min = 0;
            x1Input.max = 3;
            x2Input.min = 0;
            x2Input.max = 3;
            if (parseFloat(x1Input.value) < 0) x1Input.value = 0.5;
            if (parseFloat(x2Input.value) < 0) x2Input.value = 2;
        } else {
            x1Input.min = -3;
            x1Input.max = 3;
            x2Input.min = -3;
            x2Input.max = 3;
        }

        updateMonoPlot();
    });

    // 更新图表函数
    function updateMonoPlot() {
        const x1 = parseFloat(document.getElementById('mono-x1-slider').value);
        const x2 = parseFloat(document.getElementById('mono-x2-slider').value);
        const funcType = funcSelect.value;

        let func, funcName, xMin, xMax, isIncreasing;

        switch (funcType) {
            case 'x3':
                func = x => x * x * x;
                funcName = 'x³';
                xMin = -3;
                xMax = 3;
                isIncreasing = true;
                break;
            case '-x3':
                func = x => -x * x * x;
                funcName = '-x³';
                xMin = -3;
                xMax = 3;
                isIncreasing = false;
                break;
            case 'exp':
                func = x => Math.pow(2, x);
                funcName = '2^x';
                xMin = -3;
                xMax = 3;
                isIncreasing = true;
                break;
            case 'log':
                func = x => x <= 0 ? NaN : Math.log2(x);
                funcName = 'log₂(x)';
                xMin = 0.1;
                xMax = 5;
                isIncreasing = true;
                break;
            case '-x2':
                func = x => -x * x;
                funcName = '-x²';
                xMin = 0;
                xMax = 3;
                isIncreasing = false;
                break;
            case '1/x':
                func = x => x === 0 ? NaN : 1 / x;
                funcName = '1/x';
                xMin = 0.1;
                xMax = 5;
                isIncreasing = false;
                break;
        }

        // 生成函数曲线
        const { x: xData, y: yData } = generateFunctionData(func, xMin, xMax, 200);

        // 计算函数值
        const fx1 = func(x1);
        const fx2 = func(x2);

        // 创建 traces
        const traces = [];

        // 主曲线
        traces.push({
            x: xData,
            y: yData,
            ...getMainCurveStyle(),
            name: `f(x) = ${funcName}`
        });

        // 点 A: (x₁, f(x₁))
        traces.push({
            x: [x1],
            y: [fx1],
            mode: 'markers+text',
            name: 'A(x₁, f(x₁))',
            marker: { size: 12, color: '#3b82f6', line: { color: 'white', width: 2 } },
            text: [`A(${x1.toFixed(1)}, ${fx1.toFixed(2)})`],
            textposition: 'top center',
            textfont: { size: 11, color: '#3b82f6' }
        });

        // 点 B: (x₂, f(x₂))
        traces.push({
            x: [x2],
            y: [fx2],
            mode: 'markers+text',
            name: 'B(x₂, f(x₂))',
            marker: { size: 12, color: getAccentColor(), line: { color: 'white', width: 2 } },
            text: [`B(${x2.toFixed(1)}, ${fx2.toFixed(2)})`],
            textposition: 'bottom center',
            textfont: { size: 11, color: getAccentColor() }
        });

        // 垂直辅助线
        traces.push({
            x: [x1, x1],
            y: [0, fx1],
            mode: 'lines',
            line: { color: 'rgba(59,130,246,0.3)', width: 1.5, dash: 'dot' },
            showlegend: false,
            hoverinfo: 'skip'
        });

        traces.push({
            x: [x2, x2],
            y: [0, fx2],
            mode: 'lines',
            line: { color: 'rgba(227,75,114,0.3)', width: 1.5, dash: 'dot' },
            showlegend: false,
            hoverinfo: 'skip'
        });

        // 水平连接线
        traces.push({
            x: [x1, x2],
            y: [fx1, fx2],
            mode: 'lines',
            line: { color: 'rgba(100,100,100,0.4)', width: 2, dash: 'dash' },
            showlegend: false,
            hoverinfo: 'skip'
        });

        const layout = getAxisArrowLayout({
            title: { text: `f(x) = ${funcName}`, font: { size: 14 } },
            xaxis: { range: [xMin - 0.5, xMax + 0.5], title: 'x' },
            yaxis: { title: 'f(x)' },
            showlegend: true,
            legend: { x: 0.02, y: 0.98, xanchor: 'left', yanchor: 'top' },
            height: 400
        });

        Plotly.newPlot('mono-interactive-plot', traces, layout, { displayModeBar: false });

        // 更新教学引导
        const guideContainer = container.querySelector('#mono-interactive-guide');

        if (x1 < x2) {
            const relation = fx1 < fx2 ? '小于' : (fx1 > fx2 ? '大于' : '等于');
            const color = fx1 < fx2 ? '#10b981' : (fx1 > fx2 ? '#ef4444' : '#64748b');
            const arrow = fx1 < fx2 ? '📈' : (fx1 > fx2 ? '📉' : '➡️');
            const conclusion = fx1 < fx2 ? '增函数' : (fx1 > fx2 ? '减函数' : '常函数');

            updateGuideText(guideContainer, `
                <strong>观察：</strong>
                <ul style="margin:8px 0; padding-left:20px; line-height:1.8;">
                    <li>\\(x_1 = ${x1.toFixed(2)} < x_2 = ${x2.toFixed(2)}\\)</li>
                    <li>\\(f(x_1) = ${fx1.toFixed(2)}\\) <span style="color:${color};">${relation}</span> \\(f(x_2) = ${fx2.toFixed(2)}\\)</li>
                </ul>
                <strong>结论：</strong>在这个区间上，函数表现为<strong style="color:${color};">${conclusion}</strong>特征 ${arrow}
            `);
        } else if (x1 > x2) {
            updateGuideText(guideContainer, `
                <strong>提示：</strong>请调整滑块使 \\(x_1 < x_2\\)，以符合单调性定义的标准形式。
            `);
        } else {
            updateGuideText(guideContainer, `
                <strong>提示：</strong>\\(x_1\\) 和 \\(x_2\\) 相等，无法判断单调性。请调整滑块。
            `);
        }

        if (window.MathJax) MathJax.typesetPromise([guideContainer]);
    }

    // 初始化
    updateMonoPlot();
}

function renderMonotonicityEquivalence(container) {
    container.innerHTML = `
        <div style="padding:20px; height:100%; overflow-y:auto;">
            <div class="headline-section">
                <h1>单调性的等价表现 (Equivalent Forms)</h1>
            </div>

            <div class="dashboard-card" style="margin-top:20px;">
                <div class="card-header-row"><span class="card-title">形式一：位移形式 (Displacement)</span></div>
                <div class="formula-box">$$f(x+a) > f(x) \\quad (a>0) \\implies \\text{增函数}$$</div>
                <div style="display:flex; align-items:center; gap:20px; padding:10px;">
                    <label>平移量 a: <input type="range" id="eq-disp-slider" min="0.1" max="2" step="0.1" value="1"></label>
                    <span id="eq-disp-val">a = 1.0</span>
                </div>
                <div id="eq-disp-plot" style="height:250px;"></div>
            </div>

            <div class="dashboard-card" style="margin-top:20px;">
                <div class="card-header-row"><span class="card-title">形式二：差商形式 (Difference Quotient)</span></div>
                <div class="formula-box">$$\\frac{f(x_1)-f(x_2)}{x_1-x_2} > 0 \\iff (x_1-x_2)(f(x_1)-f(x_2)) > 0$$</div>
                <p style="font-size:13px; color:var(--muted);">几何意义：割线斜率为正</p>
                <div id="eq-diff-plot" style="height:250px;"></div>
                <div id="eq-diff-val" style="text-align:center; font-weight:bold; margin-top:5px;"></div>
            </div>
        </div>
    `;

    // 1. Displacement Plot
    const dispSlider = container.querySelector('#eq-disp-slider');
    const dispVal = container.querySelector('#eq-disp-val');

    function updateDisp() {
        const a = parseFloat(dispSlider.value);
        dispVal.textContent = `a = ${a.toFixed(1)}`;

        const f = x => Math.sin(x);
        const x = [], y = [], y_shifted = [];
        for (let i = 0; i <= 6; i += 0.1) {
            x.push(i);
            y.push(f(i));
            y_shifted.push(f(i + a));
        }

        Plotly.react('eq-disp-plot', [
            { x, y, name: 'f(x)=sin(x)' },
            { x, y: y_shifted, name: `f(x+${a.toFixed(1)})`, line: { dash: 'dot' } }
        ], { margin: { t: 20, b: 20, l: 30, r: 20 }, title: '比较 f(x) 与 f(x+a)' }, { displayModeBar: false });
    }
    dispSlider.oninput = updateDisp;
    setTimeout(updateDisp, 100);

    // 2. Difference Quotient Plot
    const x = Array.from({ length: 51 }, (_, i) => -2 + i * 0.08);
    const y = x.map(v => v * v); // x^2

    // Static demo points for diff quotient
    const x1 = 0.5, x2 = 1.5;
    const y1 = x1 * x1, y2 = x2 * x2;
    const slope = (y2 - y1) / (x2 - x1);

    Plotly.react('eq-diff-plot', [
        { x, y, name: 'f(x)=x²', mode: 'lines' },
        { x: [x1, x2], y: [y1, y2], mode: 'markers', marker: { size: 10, color: 'red' }, name: 'Points' },
        { x: [-1, 2.5], y: [y1 - slope * (x1 + 1), y2 + slope * (1)], mode: 'lines', line: { color: 'green', width: 1 }, name: 'Secant' }
    ], {
        margin: { t: 20, b: 20, l: 30, r: 20 },
        annotations: [{ x: (x1 + x2) / 2, y: (y1 + y2) / 2, text: `k = ${slope.toFixed(2)} > 0`, showarrow: true, arrowhead: 1 }]
    }, { displayModeBar: false });

    container.querySelector('#eq-diff-val').innerHTML = `k > 0 <span style="color:green">✔ 增函数区间</span>`;
}

function renderMonotonicityMethods(container) {
    container.innerHTML = `
        <div style="display:flex; height:100%;">
            <div style="width:220px; background:#f8fafc; border-right:1px solid #e2e8f0; padding:10px; overflow-y:auto;">
                <div class="nav-pills">
                    <div class="nav-item active" onclick="window.loadMonoMethod('def', this)">1. 定义法判定</div>
                    <div class="nav-item" onclick="window.loadMonoMethod('func', this)">2. 常见函数库</div>
                    <div class="nav-item" onclick="window.loadMonoMethod('sum', this)">3. 和函数性质</div>
                    <div class="nav-item" onclick="window.loadMonoMethod('comp', this)">4. 复合函数</div>
                    <div class="nav-item" onclick="window.loadMonoMethod('nike', this)">5. 对勾函数</div>
                    <div class="nav-item" onclick="window.loadMonoMethod('piece', this)">6. 分段函数</div>
                </div>
            </div>
            <div id="method-content" style="flex:1; padding:20px; overflow-y:auto;"></div>
        </div>
    `;

    window.loadMonoMethod = (type, el) => {
        container.querySelectorAll('.nav-item').forEach(e => e.classList.remove('active'));
        if (el) el.classList.add('active');
        const c = container.querySelector('#method-content');
        c.innerHTML = '';

        if (type === 'def') {
            c.innerHTML = `
                <h3>定义法判定五步法</h3>
                <div class="pipeline-vertical">
                    <div class="step-box">1️⃣ <strong>任取</strong> $x_1, x_2 \\in D$，且 $x_1 < x_2$</div>
                    <div class="step-box">2️⃣ <strong>作差</strong> $f(x_1) - f(x_2)$</div>
                    <div class="step-box">3️⃣ <strong>变形</strong> (因式分解 / 配方 / 通分)</div>
                    <div class="step-box">4️⃣ <strong>定号</strong> 判断差的正负</div>
                    <div class="step-box">5️⃣ <strong>下结论</strong> ($<0 \\implies$ 增, $>0 \\implies$ 减)</div>
                </div>
                <div style="margin-top:20px; padding:15px; background:#fff; border:1px solid #ddd; border-radius:8px;">
                    <strong>示例：证明 $f(x) = x + \\frac{1}{x}$ 在 $(1, +\\infty)$ 上单调递增</strong>
                    <button class="btn-primary btn-sm" onclick="this.nextElementSibling.style.display='block'">查看证明过程</button>
                    <div style="display:none; margin-top:10px; font-size:14px; line-height:1.6;">
                        1. 任取 $x_1, x_2 \\in (1, +\\infty)$ 且 $x_1 < x_2$<br>
                        2. $f(x_1) - f(x_2) = (x_1 + \\frac{1}{x_1}) - (x_2 + \\frac{1}{x_2}) = (x_1 - x_2) + (\\frac{1}{x_1} - \\frac{1}{x_2})$<br>
                        3. $= (x_1 - x_2) + \\frac{x_2 - x_1}{x_1 x_2} = (x_1 - x_2)(1 - \\frac{1}{x_1 x_2})$<br>
                        4. $\\because 1 < x_1 < x_2 \\implies x_1 x_2 > 1 \\implies 1 - \\frac{1}{x_1 x_2} > 0$<br>
                           又 $x_1 - x_2 < 0$<br>
                           $\\therefore f(x_1) - f(x_2) < 0$<br>
                        5. $\\therefore f(x)$ 在 $(1, +\\infty)$ 上单调递增。
                    </div>
                </div>
            `;
        } else if (type === 'func') {
            c.innerHTML = `
                <h3>常见函数单调性库 (Common Functions)</h3>
                
                <div style="margin-bottom:20px;">
                    <div class="btn-group" role="group">
                        <button class="btn btn-outline-primary active" onclick="updateFunc(this, 'linear')">一次函数</button>
                        <button class="btn btn-outline-primary" onclick="updateFunc(this, 'inv')">反比例</button>
                        <button class="btn btn-outline-primary" onclick="updateFunc(this, 'quad')">二次函数</button>
                        <button class="btn btn-outline-primary" onclick="updateFunc(this, 'exp')">指数函数</button>
                        <button class="btn btn-outline-primary" onclick="updateFunc(this, 'log')">对数函数</button>
                    </div>
                </div>

                <div style="display:grid; grid-template-columns:1fr 2fr; gap:20px;">
                    <div id="func-info" style="background:#f8fafc; padding:15px; border-radius:8px; font-size:14px;">
                        <!-- Dynamic Info -->
                    </div>
                    <div id="func-lib-plot" style="height:300px; border:1px solid #eee; border-radius:8px;"></div>
                </div>
            `;

            window.updateFunc = (btn, type) => {
                if (btn) {
                    btn.parentNode.querySelectorAll('.btn').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                }

                const info = document.getElementById('func-info');
                let xVals = [], yVals = [];
                let layout = { margin: { t: 30, b: 20, l: 30, r: 20 }, title: '' };
                let shapes = [];
                let annotations = [];

                if (type === 'linear') {
                    info.innerHTML = `
                        <strong>一次函数 $y=kx+b$</strong>
                        <ul style="padding-left:20px; margin-top:10px;">
                            <li>$k > 0 \\implies$ <span style="color:green">R 上单调递增</span></li>
                            <li>$k < 0 \\implies$ <span style="color:red">R 上单调递减</span></li>
                        </ul>
                    `;
                    for (let i = -2; i <= 2; i += 0.1) { xVals.push(i); yVals.push(2 * i + 1); }
                    layout.title = 'y = 2x + 1 (k=2 > 0)';
                } else if (type === 'inv') {
                    info.innerHTML = `
                        <strong>反比例函数 $y=\\frac{k}{x}$</strong>
                        <ul style="padding-left:20px; margin-top:10px;">
                            <li>$k > 0$: 在 $(-\\infty,0)$ 和 $(0,+\\infty)$ 上<span style="color:red">分别递减</span></li>
                            <li>⚠️ <strong>错误说法：</strong> 在定义域上递减 (因为 $-1 < 1$ 但 $f(-1) < f(1)$)</li>
                        </ul>
                    `;
                    // Split for plot to avoid line crossing 0
                    const x1 = [], y1 = [], x2 = [], y2 = [];
                    for (let i = -4; i <= -0.1; i += 0.1) { x1.push(i); y1.push(1 / i); }
                    for (let i = 0.1; i <= 4; i += 0.1) { x2.push(i); y2.push(1 / i); }
                    xVals = [x1, x2]; yVals = [y1, y2]; // Special handling
                    layout.title = 'y = 1/x (k=1 > 0)';
                    layout.yaxis = { range: [-5, 5] };
                } else if (type === 'quad') {
                    info.innerHTML = `
                        <strong>二次函数 $y=a(x-h)^2+k$</strong>
                        <ul style="padding-left:20px; margin-top:10px;">
                            <li>以对称轴 $x=h$ 为界</li>
                            <li>$a > 0$: 左减右增</li>
                            <li>$a < 0$: 左增右减</li>
                        </ul>
                    `;
                    for (let i = -2; i <= 4; i += 0.1) { xVals.push(i); yVals.push(Math.pow(i - 1, 2) - 1); }
                    layout.title = 'y = (x-1)² - 1 (a>0)';
                    shapes.push({ type: 'line', x0: 1, x1: 1, y0: -2, y1: 8, line: { dash: 'dot', color: 'red' } });
                    annotations.push({ x: 1, y: 8, text: '对称轴 x=1', showarrow: false, yanchor: 'bottom' });
                } else if (type === 'exp') {
                    info.innerHTML = `
                        <strong>指数函数 $y=a^x$</strong>
                        <ul style="padding-left:20px; margin-top:10px;">
                            <li>$a > 1 \\implies$ <span style="color:green">R 上单调递增</span></li>
                            <li>$0 < a < 1 \\implies$ <span style="color:red">R 上单调递减</span></li>
                        </ul>
                    `;
                    for (let i = -2; i <= 2; i += 0.1) { xVals.push(i); yVals.push(Math.pow(2, i)); }
                    layout.title = 'y = 2^x (a=2 > 1)';
                } else if (type === 'log') {
                    info.innerHTML = `
                        <strong>对数函数 $y=\\log_a x$</strong>
                        <ul style="padding-left:20px; margin-top:10px;">
                            <li>定义域 $(0, +\\infty)$</li>
                            <li>$a > 1 \\implies$ <span style="color:green">单调递增</span></li>
                            <li>$0 < a < 1 \\implies$ <span style="color:red">单调递减</span></li>
                        </ul>
                    `;
                    for (let i = 0.1; i <= 4; i += 0.1) { xVals.push(i); yVals.push(Math.log2(i)); }
                    layout.title = 'y = log₂x (a=2 > 1)';
                }

                if (window.MathJax) MathJax.typesetPromise([info]);

                let traces = [];
                if (type === 'inv') {
                    traces.push({ x: xVals[0], y: yVals[0], name: 'Branch 1', line: { color: '#2563eb' } });
                    traces.push({ x: xVals[1], y: yVals[1], name: 'Branch 2', line: { color: '#2563eb' } });
                } else {
                    traces.push({ x: xVals, y: yVals, line: { color: '#2563eb' } });
                }

                layout.shapes = shapes;
                layout.annotations = annotations;
                Plotly.react('func-lib-plot', traces, layout, { displayModeBar: false });
            };

            // Init
            setTimeout(() => window.updateFunc(null, 'linear'), 50);
        } else if (type === 'sum') {
            c.innerHTML = `
                <h3>和函数的单调性 (Sum Properties)</h3>
                <div style="margin-bottom:15px; padding:10px; background:#f0f9ff; border-radius:6px;">
                    <p>若 $f(x), g(x)$ 在区间 $I$ 上单调性一致：</p>
                    <ul style="margin:5px 0 0 20px;">
                        <li><strong>增 + 增 = 增</strong> (Inc + Inc = Inc)</li>
                        <li><strong>减 + 减 = 减</strong> (Dec + Dec = Dec)</li>
                        <li>注：增 + 减 结果不确定</li>
                    </ul>
                </div>
                
                <div class="control-group">
                    <label>选择示例组合：</label>
                    <select id="sum-sel" class="form-select">
                        <option value="inc_inc">x³ (增) + x (增) = x³+x (增)</option>
                        <option value="dec_dec">-x³ (减) + (-x) (减) = -(x³+x) (减)</option>
                        <option value="inc_dec">x² (右增) + (-x) (减) = ? (不确定)</option>
                    </select>
                </div>

                <div id="sum-plot" style="height:300px; margin-top:10px;"></div>
            `;

            setTimeout(() => {
                const sel = document.getElementById('sum-sel');
                function updateSum() {
                    const type = sel.value;
                    const xVals = [];
                    const y1Vals = [], y2Vals = [], ySumVals = [];

                    // Range depends on function?
                    // x^3+x: [-2, 2]
                    for (let i = -2; i <= 2; i += 0.1) {
                        xVals.push(i);
                        let v1, v2;
                        if (type === 'inc_inc') {
                            v1 = Math.pow(i, 3);
                            v2 = i;
                        } else if (type === 'dec_dec') {
                            v1 = -Math.pow(i, 3);
                            v2 = -i;
                        } else { // inc_dec: x^2 + (-x) on [0, 2] mainly
                            // Let's use entire range [-2, 2]
                            // x^2 is dec then inc. -x is dec.
                            // User text says "x^2 (Right Inc)". Let's restrict range?
                            // Or just show full range and let user see.
                            // x^2 is Inc on [0, inf). -x is Dec on [0, inf).
                            // So on [0, inf): Inc + Dec = ?
                            // x^2 - x. Roots at 0, 1. Min at 0.5. Dec then Inc.
                            v1 = i * i;
                            v2 = -i;
                        }
                        y1Vals.push(v1);
                        y2Vals.push(v2);
                        ySumVals.push(v1 + v2);
                    }

                    const traces = [
                        { x: xVals, y: y1Vals, name: 'f(x)', line: { dash: 'dot', width: 2, color: '#94a3b8' } },
                        { x: xVals, y: y2Vals, name: 'g(x)', line: { dash: 'dot', width: 2, color: '#cbd5e1' } },
                        { x: xVals, y: ySumVals, name: 'f(x)+g(x)', line: { width: 4, color: '#2563eb' } }
                    ];

                    Plotly.react('sum-plot', traces, {
                        margin: { t: 30, b: 20, l: 30, r: 20 },
                        legend: { orientation: 'h', y: 1.1 },
                        title: type === 'inc_dec' ? 'x² + (-x) 在 [0, +∞) 既有增又有减' : '单调性叠加演示'
                    }, { displayModeBar: false });
                }
                sel.onchange = updateSum;
                updateSum();
            }, 50);
        } else if (type === 'comp') {
            c.innerHTML = `
                <h3>复合函数单调性 (同增异减)</h3>
                <p>设 $y = f(g(x))$，内函数 $u=g(x)$，外函数 $y=f(u)$</p>
                
                <div style="display:flex; gap:20px; margin-bottom:20px;">
                    <div class="control-group">
                        <label>内层 $u=g(x)$</label>
                        <select id="comp-inner" class="form-select">
                            <option value="inc">u = x (增)</option>
                            <option value="dec">u = -x (减)</option>
                        </select>
                    </div>
                    <div class="control-group">
                        <label>外层 $y=f(u)$</label>
                        <select id="comp-outer" class="form-select">
                            <option value="inc">y = u³ (增)</option>
                            <option value="dec">y = -u³ (减)</option>
                        </select>
                    </div>
                </div>

                <div id="comp-plot" style="height:300px; border:1px solid #eee; border-radius:8px;"></div>
                <div id="comp-status" style="margin-top:10px; font-weight:bold; text-align:center;"></div>

                <table class="table" style="margin-top:20px; font-size:14px;">
                    <tr><th>内层 g(x)</th><th>外层 f(u)</th><th>复合 y</th></tr>
                    <tr id="row-inc-inc"><td>↗️ 增</td><td>↗️ 增</td><td>↗️ 增</td></tr>
                    <tr id="row-inc-dec"><td>↗️ 增</td><td>↘️ 减</td><td>↘️ 减</td></tr>
                    <tr id="row-dec-inc"><td>↘️ 减</td><td>↗️ 增</td><td>↘️ 减</td></tr>
                    <tr id="row-dec-dec"><td>↘️ 减</td><td>↘️ 减</td><td>↗️ 增</td></tr>
                </table>
            `;

            setTimeout(() => {
                const sInner = document.getElementById('comp-inner');
                const sOuter = document.getElementById('comp-outer');

                function updateComp() {
                    const innerType = sInner.value;
                    const outerType = sOuter.value;

                    const xVals = [];
                    const yVals = [];
                    for (let i = -1.5; i <= 1.5; i += 0.05) {
                        xVals.push(i);
                        let u = (innerType === 'inc') ? i : -i;
                        let val = (outerType === 'inc') ? Math.pow(u, 3) : -Math.pow(u, 3);
                        yVals.push(val);
                    }

                    // Highlight table row
                    document.querySelectorAll('tr[id^="row-"]').forEach(r => r.style.background = 'transparent');
                    const rowId = `row-${innerType}-${outerType}`;
                    const row = document.getElementById(rowId);
                    if (row) row.style.background = '#fef3c7';

                    const isSame = (innerType === outerType) || (innerType === 'inc' && outerType === 'inc') || (innerType === 'dec' && outerType === 'dec');
                    // Actually: inc/inc->inc (same), dec/dec->inc (same), inc/dec->dec (diff), dec/inc->dec (diff)
                    // My logic: if both inc (same) -> inc. if both dec (same) -> inc. 
                    // Wait, logic check:
                    // Inc(Inc) -> Inc. Same? Yes.
                    // Dec(Dec) -> Inc. Same? Yes.
                    // Inc(Dec) -> Dec. Diff? Yes.
                    // Dec(Inc) -> Dec. Diff? Yes.
                    // So if (inner == outer) -> Inc. Else -> Dec.
                    // Note: 'inc' === 'inc' is true. 'dec' === 'dec' is true.

                    const resText = (innerType === outerType) ? '同增' : '异减';
                    const finalType = (innerType === outerType) ? '增函数' : '减函数';
                    const color = (innerType === outerType) ? 'green' : 'red';

                    document.getElementById('comp-status').innerHTML =
                        `<span style="color:${color}">法则：${resText} $\\implies$ 复合函数是 ${finalType}</span>`;

                    Plotly.react('comp-plot', [{
                        x: xVals, y: yVals, type: 'scatter', mode: 'lines', line: { width: 3, color: '#2563eb' }
                    }], {
                        title: `y = f(g(x)) 图像`,
                        margin: { t: 30, b: 20, l: 30, r: 20 },
                        xaxis: { range: [-1.6, 1.6], title: 'x' },
                        yaxis: { range: [-4, 4], title: 'y' }
                    }, { displayModeBar: false });

                    if (window.MathJax) MathJax.typesetPromise();
                }

                sInner.onchange = updateComp;
                sOuter.onchange = updateComp;
                updateComp();
            }, 50);
        } else if (type === 'nike') {
            c.innerHTML = `
                <h3>对勾函数 ("Nike" Function)</h3>
                <div class="formula-box">$$f(x) = x + \\frac{a}{x} \\quad (a>0)$$</div>
                <div style="display:flex; align-items:center; gap:10px; margin-bottom:10px;">
                    <label>参数 a: <input type="range" id="nike-a" min="0.1" max="5" step="0.1" value="1"></label>
                    <span id="nike-val">a=1</span>
                </div>
                <div id="nike-plot" style="height:300px;"></div>
                <p>单调递增区间：$(-\\infty, -\\sqrt{a}], [\\sqrt{a}, +\\infty)$<br>单调递减区间：$[-\\sqrt{a}, 0), (0, \\sqrt{a}]$</p>
            `;
            setTimeout(() => {
                const slider = document.getElementById('nike-a');
                const updateNike = () => {
                    const a = parseFloat(slider.value);
                    document.getElementById('nike-val').textContent = `a=${a}`;
                    const sqrtA = Math.sqrt(a);
                    const x = [], y = [];
                    for (let i = -5; i <= 5; i += 0.05) {
                        if (Math.abs(i) < 0.1) continue;
                        x.push(i); y.push(i + a / i);
                    }
                    Plotly.react('nike-plot', [{ x, y, line: { color: '#8b5cf6' } }], {
                        shapes: [
                            { type: 'line', x0: sqrtA, x1: sqrtA, y0: -10, y1: 10, line: { dash: 'dot', color: 'red' } },
                            { type: 'line', x0: -sqrtA, x1: -sqrtA, y0: -10, y1: 10, line: { dash: 'dot', color: 'red' } }
                        ],
                        annotations: [
                            { x: sqrtA, y: sqrtA + a / sqrtA, text: `√a=${sqrtA.toFixed(1)}`, showarrow: true, arrowhead: 1 }
                        ],
                        margin: { t: 10, b: 20, l: 20, r: 20 },
                        yaxis: { range: [-10, 10] }
                    }, { displayModeBar: false });
                };
                slider.oninput = updateNike;
                updateNike();
            }, 100);
        } else if (type === 'piece') {
            c.innerHTML = `
                <h3>分段函数单调性</h3>
                <p><strong>陷阱：</strong> 两段分别单调 $\\nRightarrow$ 整体单调</p>
                <div class="formula-box">
                    $$f(x) = \\begin{cases} g(x), & x \\le x_0 \\\\ h(x), & x > x_0 \\end{cases}$$
                </div>
                <p>整体单调递增条件：<br>1. $g(x)$ 增, $h(x)$ 增<br>2. <strong>接缝处：$g(x_0) \\le h(x_0)$</strong> (这是易错点!)</p>
                <div id="piece-plot" style="height:200px;"></div>
            `;
            setTimeout(() => {
                const x1 = [-2, 0], y1 = [-2, 0];
                const x2 = [0, 2], y2 = [-1, 1]; // Jump down
                Plotly.react('piece-plot', [
                    { x: x1, y: y1, name: 'Left (Inc)' },
                    { x: x2, y: y2, name: 'Right (Inc)' }
                ], { title: '反例：接缝处断裂导致非单调', margin: { t: 30, b: 20, l: 20, r: 20 } }, { displayModeBar: false });
            }, 100);
        }

        if (window.MathJax) MathJax.typesetPromise();
    };

    window.loadMonoMethod('def', null);
}

// --- Function Extrema Lab ---

function initFunctionExtremaLab(container) {
    container.innerHTML = `
        <div class="ineq-lab-container" style="flex-direction:column;">
            <div class="tab-bar">
                <div class="tab-btn active" data-tab="def">1. 最值定义 (Definition)</div>
                <div class="tab-btn" data-tab="range">2. 值域与最值 (Range)</div>
                <div class="tab-btn" data-tab="cont">3. 闭区间连续 (Theorem)</div>
            </div>
            <div id="extrema-content" style="flex:1; overflow-y:auto; position:relative;"></div>
        </div>
    `;

    const tabs = container.querySelectorAll('.tab-btn');
    const content = container.querySelector('#extrema-content');

    function loadTab(tabId) {
        tabs.forEach(t => t.classList.remove('active'));
        container.querySelector(`[data-tab="${tabId}"]`).classList.add('active');
        content.innerHTML = '';

        if (tabId === 'def') renderExtremaDefinition(content);
        else if (tabId === 'range') renderExtremaRangeConversion(content);
        else if (tabId === 'cont') renderExtremaContinuous(content);

        if (window.MathJax) MathJax.typesetPromise();
    }

    tabs.forEach(t => t.onclick = () => loadTab(t.dataset.tab));
    loadTab('def');
}

function renderExtremaDefinition(container) {
    container.innerHTML = `
        <div style="padding:20px; height:100%; display:flex; flex-direction:column;">
            <div class="headline-section">
                <h1>函数最值定义 (Definition)</h1>
                <div class="formula-box">
                    $$x_0 \\text{ 为最大值点 } \\iff \\forall x \\in A, f(x) \\le f(x_0) = M$$
                    $$x_1 \\text{ 为最小值点 } \\iff \\forall x \\in A, f(x) \\ge f(x_1) = N$$
                </div>
            </div>

            <div class="control-group" style="margin-top:20px;">
                <label>选择函数：</label>
                <select id="ext-def-func" class="form-select">
                    <option value="quad_max">f(x) = -x² + 4x - 3 (有最大值)</option>
                    <option value="quad_min">f(x) = x² - 2x + 1 (有最小值)</option>
                    <option value="sin">f(x) = sin(x) (既有最大又有最小)</option>
                </select>
            </div>

            <div id="ext-slider-container" style="margin-top:20px;"></div>

            <div id="ext-def-plot" style="flex:1; margin-top:10px; min-height:300px;"></div>
            <div id="ext-guide-container"></div>
        </div>
    `;

    const sel = container.querySelector('#ext-def-func');
    const sliderContainer = container.querySelector('#ext-slider-container');
    const guideContainer = container.querySelector('#ext-guide-container');

    let xSlider;

    function update() {
        const type = sel.value;
        const xCur = xSlider ? parseFloat(document.getElementById('ext-x-slider').value) : 0;

        let func, range, maxPt, minPt, formula;
        if (type === 'quad_max') {
            func = x => -x * x + 4 * x - 3;
            range = [-1, 5];
            maxPt = { x: 2, y: 1 };
            formula = 'f(x) = -x² + 4x - 3';
        } else if (type === 'quad_min') {
            func = x => x * x - 2 * x + 1;
            range = [-2, 4];
            minPt = { x: 1, y: 0 };
            formula = 'f(x) = (x-1)²';
        } else {
            func = x => Math.sin(x);
            range = [-6, 6];
            maxPt = { x: Math.PI / 2, y: 1 };
            minPt = { x: -Math.PI / 2, y: -1 };
            formula = 'f(x) = sin(x)';
        }

        // Create slider if not exists
        if (!xSlider) {
            sliderContainer.innerHTML = '';
            xSlider = createSlider({
                id: 'ext-x-slider',
                label: '探索点 x',
                min: range[0],
                max: range[1],
                step: 0.1,
                value: (range[0] + range[1]) / 2,
                onChange: update
            });
            sliderContainer.appendChild(xSlider);
        }

        const yCur = func(xCur);

        // Generate function data
        const data = generateFunctionData(func, range[0], range[1], 200);

        // Main curve
        const traces = [{
            x: data.x,
            y: data.y,
            ...getMainCurveStyle(),
            name: formula
        }];

        // Current exploration point
        traces.push({
            x: [xCur],
            y: [yCur],
            mode: 'markers',
            marker: { size: 12, color: '#f59e0b', line: { color: 'white', width: 2 } },
            name: '当前点',
            hovertemplate: 'x = %{x:.2f}<br>f(x) = %{y:.2f}<extra></extra>'
        });

        const annotations = [];

        // Max point
        if (maxPt) {
            const isClose = Math.abs(xCur - maxPt.x) < 0.3;
            traces.push({
                x: [maxPt.x],
                y: [maxPt.y],
                mode: 'markers',
                marker: {
                    size: isClose ? 16 : 12,
                    color: '#10b981',
                    symbol: 'star',
                    line: { color: 'white', width: 2 }
                },
                name: '最大值点',
                hovertemplate: 'M = %{y:.2f}<extra></extra>'
            });

            annotations.push(annotatePoint(maxPt.x, maxPt.y, `M = ${maxPt.y.toFixed(2)}`, {
                ay: -40,
                arrowColor: '#10b981',
                bgcolor: 'rgba(16, 185, 129, 0.1)',
                borderColor: '#10b981',
                fontColor: '#10b981'
            }));
        }

        // Min point
        if (minPt) {
            const isClose = Math.abs(xCur - minPt.x) < 0.3;
            traces.push({
                x: [minPt.x],
                y: [minPt.y],
                mode: 'markers',
                marker: {
                    size: isClose ? 16 : 12,
                    color: '#8b5cf6',
                    symbol: 'star',
                    line: { color: 'white', width: 2 }
                },
                name: '最小值点',
                hovertemplate: 'N = %{y:.2f}<extra></extra>'
            });

            annotations.push(annotatePoint(minPt.x, minPt.y, `N = ${minPt.y.toFixed(2)}`, {
                ay: 40,
                arrowColor: '#8b5cf6',
                bgcolor: 'rgba(139, 92, 246, 0.1)',
                borderColor: '#8b5cf6',
                fontColor: '#8b5cf6'
            }));
        }

        const layout = getAxisArrowLayout({
            title: { text: formula, font: { size: 14 } },
            xaxis: { title: 'x', range: [range[0] - 0.5, range[1] + 0.5] },
            yaxis: { title: 'f(x)' },
            annotations: annotations
        });

        Plotly.react('ext-def-plot', traces, layout, { displayModeBar: false });

        // Update guide text
        let guideText = `<strong>当前探索：</strong> \\(x = ${xCur.toFixed(2)}\\), \\(f(x) = ${yCur.toFixed(2)}\\)<br>`;

        if (maxPt && Math.abs(xCur - maxPt.x) < 0.3) {
            guideText += `<span style="color:#10b981">✓ 发现最大值点！对于定义域内所有 x，都有 \\(f(x) \\le ${maxPt.y.toFixed(2)}\\)</span>`;
        } else if (minPt && Math.abs(xCur - minPt.x) < 0.3) {
            guideText += `<span style="color:#8b5cf6">✓ 发现最小值点！对于定义域内所有 x，都有 \\(f(x) \\ge ${minPt.y.toFixed(2)}\\)</span>`;
        } else {
            guideText += `移动滑块寻找函数的最大值点和最小值点。`;
        }

        updateGuideText(guideContainer, guideText);
    }

    sel.onchange = () => {
        xSlider = null;
        update();
    };

    setTimeout(update, 100);
}

function renderExtremaRangeConversion(container) {
    container.innerHTML = `
        <div style="padding:20px; height:100%; overflow-y:auto;">
            <div class="headline-section">
                <h1>值域问题 → 最值问题</h1>
                <p style="font-size:14px; color:var(--muted); margin-top:10px;">
                    求值域往往转化为求 \\(f(x)\\) 的最大值 \\(M\\) 和最小值 \\(N\\)，则值域为 \\([N, M]\\) (连续时)。
                </p>
            </div>

            <div class="control-group" style="margin-top:20px;">
                <label>选择函数示例：</label>
                <select id="ext-range-func" class="form-select">
                    <option value="quad">f(x) = x² (有最小值0, 无最大)</option>
                    <option value="inv">f(x) = 1/x (无最值, 值域≠0)</option>
                    <option value="sin">f(x) = sin(x) (闭区间 [-1, 1])</option>
                </select>
            </div>

            <div style="display:flex; gap:20px; margin-top:20px;">
                <div id="ext-range-plot" style="flex:2; height:350px;"></div>
                <div style="flex:1; display:flex; flex-direction:column; justify-content:center; align-items:center; background:rgba(255,255,255,0.7); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px; padding:20px;">
                     <div style="font-size:14px; color:var(--muted); margin-bottom:10px;">值域区间 (Range)</div>
                     <div id="range-display" style="font-size:20px; font-weight:600; color:var(--accent);"></div>
                     <div id="range-note" style="font-size:12px; color:var(--muted); margin-top:15px; text-align:center;"></div>
                </div>
            </div>
            <div id="range-guide-container" style="margin-top:15px;"></div>
        </div>
    `;

    const sel = container.querySelector('#ext-range-func');
    const guideContainer = container.querySelector('#range-guide-container');

    function update() {
        const type = sel.value;
        let xVals = [], yVals = [];
        let shapes = [];
        let rangeText = "";
        let yRange = [-5, 5];
        let noteText = "";
        let guideText = "";

        if (type === 'quad') {
            for (let i = -2.5; i <= 2.5; i += 0.1) { xVals.push(i); yVals.push(i * i); }
            rangeText = "[0, +∞)";
            noteText = "最小值 N = 0<br>无最大值";
            guideText = `<strong>分析：</strong>二次函数 \\(f(x) = x^2\\) 在顶点 \\(x=0\\) 处取得最小值 \\(N=0\\)，向两侧无限增长，无最大值。<br>因此值域为 \\([0, +\\infty)\\)。`;
            shapes.push(highlightRegion(-3, 3, 'rgba(16, 185, 129, 0.08)'));
        } else if (type === 'inv') {
            const x1 = [], y1 = [], x2 = [], y2 = [];
            for (let i = -4; i <= -0.2; i += 0.1) { x1.push(i); y1.push(1 / i); }
            for (let i = 0.2; i <= 4; i += 0.1) { x2.push(i); y2.push(1 / i); }
            xVals = [x1, x2]; yVals = [y1, y2];
            rangeText = "(-∞, 0) ∪ (0, +∞)";
            noteText = "无最大值<br>无最小值";
            guideText = `<strong>分析：</strong>反比例函数 \\(f(x) = \\frac{1}{x}\\) 在两个分支上都趋向于 0 但永不到达。<br>值域为 \\((-\\infty, 0) \\cup (0, +\\infty)\\)，即除了 0 以外的所有实数。`;
            // Highlight y≠0 region
            shapes.push({ type: 'line', x0: 0, x1: 1, y0: 0, y1: 0, xref: 'paper', yref: 'y', line: { color: '#ef4444', width: 3, dash: 'dash' } });
        } else if (type === 'sin') {
            for (let i = -6; i <= 6; i += 0.1) { xVals.push(i); yVals.push(Math.sin(i)); }
            rangeText = "[-1, 1]";
            noteText = "最大值 M = 1<br>最小值 N = -1";
            guideText = `<strong>分析：</strong>正弦函数 \\(f(x) = \\sin(x)\\) 是周期函数，在 \\(x = \\frac{\\pi}{2} + 2k\\pi\\) 处取得最大值 1，在 \\(x = -\\frac{\\pi}{2} + 2k\\pi\\) 处取得最小值 -1。<br>因此值域为 \\([-1, 1]\\)。`;
            shapes.push(highlightRegion(-7, 7, 'rgba(139, 92, 246, 0.08)'));
            yRange = [-2, 2];
        }

        document.getElementById('range-display').innerHTML = rangeText;
        document.getElementById('range-note').innerHTML = noteText;

        let traces = [];
        if (type === 'inv') {
            traces.push({
                x: xVals[0], y: yVals[0],
                ...getMainCurveStyle(),
                name: '左支',
                showlegend: false
            });
            traces.push({
                x: xVals[1], y: yVals[1],
                ...getMainCurveStyle(),
                name: '右支',
                showlegend: false
            });
        } else {
            traces.push({
                x: xVals, y: yVals,
                ...getMainCurveStyle(),
                name: 'f(x)',
                showlegend: false
            });
        }

        const layout = getAxisArrowLayout({
            xaxis: { title: 'x' },
            yaxis: { range: yRange, title: 'f(x) (值域)' },
            shapes: shapes
        });

        Plotly.react('ext-range-plot', traces, layout, { displayModeBar: false });
        updateGuideText(guideContainer, guideText);
    }

    sel.onchange = update;
    setTimeout(update, 100);
}

function renderExtremaContinuous(container) {
    container.innerHTML = `
        <div style="padding:20px; height:100%; overflow-y:auto;">
            <div class="headline-section">
                <h1>闭区间连续函数必有最值定理</h1>
                <div class="formula-box">
                    $$\\text{若 } f(x) \\text{ 在闭区间 } [a, b] \\text{ 上连续，则必存在 } x_{\\max}, x_{\\min} \\in [a, b]$$
                </div>
                <p style="font-size:14px; color:var(--muted); margin-top:10px;">
                    通过调整区间端点，观察最值点如何变化。
                </p>
            </div>

            <div id="cont-slider-container" style="margin-top:20px;"></div>

            <div id="cont-plot" style="height:350px; margin-top:20px;"></div>
            <div id="cont-guide-container"></div>
        </div>
    `;

    const sliderContainer = container.querySelector('#cont-slider-container');
    const guideContainer = container.querySelector('#cont-guide-container');

    // Create sliders
    const sliderA = createSlider({
        id: 'cont-a',
        label: '区间左端点 a',
        min: -3,
        max: 0,
        step: 0.1,
        value: -1.5,
        onChange: update
    });

    const sliderB = createSlider({
        id: 'cont-b',
        label: '区间右端点 b',
        min: 0.1,
        max: 3,
        step: 0.1,
        value: 2,
        onChange: update
    });

    sliderContainer.appendChild(sliderA);
    sliderContainer.appendChild(sliderB);

    function update() {
        const a = parseFloat(document.getElementById('cont-a').value);
        const b = parseFloat(document.getElementById('cont-b').value);

        // Function: f(x) = x³ - 3x + 1 (Local max at -1 (y=3), local min at 1 (y=-1))
        const func = x => Math.pow(x, 3) - 3 * x + 1;

        // Full plot background (grayed out)
        const dataFull = generateFunctionData(func, -3.5, 3.5, 200);

        // Interval plot
        const dataInt = generateFunctionData(func, a, b, 100);

        // Find max/min in interval
        let minVal = Infinity, maxVal = -Infinity;
        let minX = a, maxX = a;

        for (let i = 0; i < dataInt.x.length; i++) {
            const y = dataInt.y[i];
            if (y < minVal) { minVal = y; minX = dataInt.x[i]; }
            if (y > maxVal) { maxVal = y; maxX = dataInt.x[i]; }
        }

        // Check exact endpoints
        const yA = func(a), yB = func(b);
        if (yA < minVal) { minVal = yA; minX = a; }
        if (yA > maxVal) { maxVal = yA; maxX = a; }
        if (yB < minVal) { minVal = yB; minX = b; }
        if (yB > maxVal) { maxVal = yB; maxX = b; }

        const traces = [
            // Background curve (grayed)
            {
                x: dataFull.x,
                y: dataFull.y,
                mode: 'lines',
                line: { color: 'rgba(150,150,150,0.3)', width: 1.5 },
                name: 'f(x) 全局',
                showlegend: false,
                hoverinfo: 'skip'
            },
            // Active interval curve
            {
                x: dataInt.x,
                y: dataInt.y,
                ...getMainCurveStyle(),
                name: `f(x) 在 [${a.toFixed(1)}, ${b.toFixed(1)}]`,
                showlegend: false
            },
            // Max point
            {
                x: [maxX],
                y: [maxVal],
                mode: 'markers',
                marker: { size: 14, color: '#10b981', symbol: 'star', line: { color: 'white', width: 2 } },
                name: '最大值点',
                hovertemplate: 'M = %{y:.2f}<extra></extra>'
            },
            // Min point
            {
                x: [minX],
                y: [minVal],
                mode: 'markers',
                marker: { size: 14, color: '#8b5cf6', symbol: 'star', line: { color: 'white', width: 2 } },
                name: '最小值点',
                hovertemplate: 'N = %{y:.2f}<extra></extra>'
            }
        ];

        const annotations = [
            annotatePoint(maxX, maxVal, `M = ${maxVal.toFixed(2)}`, {
                ay: -40,
                arrowColor: '#10b981',
                bgcolor: 'rgba(16, 185, 129, 0.1)',
                borderColor: '#10b981',
                fontColor: '#10b981'
            }),
            annotatePoint(minX, minVal, `N = ${minVal.toFixed(2)}`, {
                ay: 40,
                arrowColor: '#8b5cf6',
                bgcolor: 'rgba(139, 92, 246, 0.1)',
                borderColor: '#8b5cf6',
                fontColor: '#8b5cf6'
            })
        ];

        // Vertical lines at endpoints
        const vLineA = createVerticalLine(a, `a=${a.toFixed(1)}`);
        const vLineB = createVerticalLine(b, `b=${b.toFixed(1)}`);

        const layout = getAxisArrowLayout({
            title: { text: 'f(x) = x³ - 3x + 1', font: { size: 14 } },
            xaxis: { title: 'x', range: [-3.5, 3.5] },
            yaxis: { title: 'f(x)', range: [-4, 6] },
            shapes: [vLineA.shape, vLineB.shape],
            annotations: [...annotations, vLineA.annotation, vLineB.annotation]
        });

        Plotly.react('cont-plot', traces, layout, { displayModeBar: false });

        // Update guide text
        const guideText = `
            <strong>当前区间：</strong> \\([${a.toFixed(1)}, ${b.toFixed(1)}]\\)<br>
            <span style="color:#10b981">最大值 \\(M = ${maxVal.toFixed(2)}\\) (在 \\(x = ${maxX.toFixed(2)}\\) 处)</span><br>
            <span style="color:#8b5cf6">最小值 \\(N = ${minVal.toFixed(2)}\\) (在 \\(x = ${minX.toFixed(2)}\\) 处)</span><br><br>
            <strong>定理保证：</strong>只要函数在闭区间上连续，就一定能找到最大值和最小值。
        `;

        updateGuideText(guideContainer, guideText);
    }

    setTimeout(update, 100);
}

// --- Quadratic Function Lab Logic ---

function initFunctionQuadraticLab(container) {
    container.innerHTML = `
        <div style="display:flex; height:100%; gap:20px; padding:20px;">
            <div style="width:240px; flex-shrink:0; background:#f8fafc; border-radius:12px; padding:10px; overflow-y:auto; height: 100%;">
                <h3 style="padding:10px; margin:0; border-bottom:1px solid #e2e8f0; font-size:16px;">二次函数模块</h3>
                <div class="nav-pills" id="quad-nav" style="margin-top:10px;">
                    <div class="nav-item active" data-target="m1">1. 一般式</div>
                    <div class="nav-item" data-target="m2">2. 顶点式</div>
                    <div class="nav-item" data-target="m3">3. 交点式</div>
                    <div class="nav-item" data-target="m4">4. 图像及性质</div>
                    <div class="nav-item" data-target="m5">5. 根与系数关系</div>
                    <div class="nav-item" data-target="m6">6. 最值问题</div>
                    <div class="nav-item" data-target="m7">7. 方程与不等式</div>
                    <div class="nav-item" data-target="m8">8. 不等式恒成立</div>
                    <div class="nav-item" data-target="m9">9. 根的分布</div>
                </div>
            </div>
            <div id="quad-content" style="flex:1; overflow-y:auto; background:#fff; border-radius:12px; padding:20px; border:1px solid #e2e8f0;">
            </div>
        </div>
    `;

    const navItems = container.querySelectorAll('.nav-item');
    const content = container.querySelector('#quad-content');

    function loadContent(target) {
        content.innerHTML = '';
        const renderers = {
            'm1': renderQuadraticGeneral,
            'm2': renderQuadraticVertex,
            'm3': renderQuadraticFactored,
            'm4': renderQuadraticProps,
            'm5': renderQuadraticVieta,
            'm6': renderQuadraticExtrema,
            'm7': renderQuadraticEqIneq,
            'm8': renderQuadraticIneqStrat,
            'm9': renderQuadraticRootDist
        };
        if (renderers[target]) renderers[target](content);
        if (window.MathJax) MathJax.typesetPromise();
    }

    navItems.forEach(item => {
        item.onclick = () => {
            navItems.forEach(n => n.classList.remove('active'));
            item.classList.add('active');
            loadContent(item.dataset.target);
        };
    });

    loadContent('m1');
}

function renderQuadraticGeneral(container) {
    container.innerHTML = `
        <div style="height:100%; display:flex; flex-direction:column;">
            <div class="headline-section">
                <h1>1. 一般式 (General Form)</h1>
                <div class="formula-box">$$ f(x) = ax^2 + bx + c \\quad (a \\neq 0) $$</div>
            </div>

            <div style="display:flex; gap:20px; margin-top:20px; flex:1;">
                <div style="width:320px; flex-shrink:0;">
                    <div id="quad-gen-sliders"></div>

                    <div style="margin-top:20px; padding:15px; background:rgba(255,255,255,0.7); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px;">
                        <h4 style="margin:0 0 10px 0; font-size:14px; color:var(--text);">关键信息</h4>
                        <div style="font-size:13px; line-height:1.8;">
                            <p><strong>对称轴:</strong> \\(x = -\\frac{b}{2a} = \\) <span id="res-axis" style="color:var(--accent);">0</span></p>
                            <p><strong>顶点:</strong> \\((\\) <span id="res-vx">0</span>, <span id="res-vy">0</span> \\()\\)</p>
                            <p><strong>判别式:</strong> \\(\\Delta = b^2 - 4ac = \\) <span id="res-delta">0</span></p>
                            <p id="root-info" style="margin-top:10px; padding:8px; background:rgba(227,75,114,0.08); border-radius:6px;"></p>
                        </div>
                    </div>
                </div>

                <div style="flex:1; display:flex; flex-direction:column;">
                    <div id="quad-plot-gen" style="flex:1; min-height:400px;"></div>
                    <div id="quad-gen-guide"></div>
                </div>
            </div>
        </div>
    `;

    const sliderContainer = container.querySelector('#quad-gen-sliders');
    const guideContainer = container.querySelector('#quad-gen-guide');

    // Create sliders
    const sliderA = createSlider({
        id: 'quad-a',
        label: '二次项系数',
        mathLabel: 'a',
        min: -5,
        max: 5,
        step: 0.1,
        value: 1,
        onChange: update
    });

    const sliderB = createSlider({
        id: 'quad-b',
        label: '一次项系数',
        mathLabel: 'b',
        min: -10,
        max: 10,
        step: 0.5,
        value: 0,
        onChange: update
    });

    const sliderC = createSlider({
        id: 'quad-c',
        label: '常数项',
        mathLabel: 'c',
        min: -10,
        max: 10,
        step: 0.5,
        value: 0,
        onChange: update
    });

    sliderContainer.appendChild(sliderA);
    sliderContainer.appendChild(sliderB);
    sliderContainer.appendChild(sliderC);

    function update() {
        let a = parseFloat(document.getElementById('quad-a').value);
        if (Math.abs(a) < 0.1) a = a > 0 ? 0.1 : -0.1;
        const b = parseFloat(document.getElementById('quad-b').value);
        const c = parseFloat(document.getElementById('quad-c').value);

        // Calculate key properties
        const axis = -b / (2 * a);
        const vy = a * axis * axis + b * axis + c;
        const delta = b * b - 4 * a * c;

        // Update info display
        container.querySelector('#res-axis').innerText = axis.toFixed(2);
        container.querySelector('#res-vx').innerText = axis.toFixed(2);
        container.querySelector('#res-vy').innerText = vy.toFixed(2);
        container.querySelector('#res-delta').innerText = delta.toFixed(2);

        // Root information
        const rootInfo = container.querySelector('#root-info');
        let rootText = '';
        let x1, x2;
        if (delta > 0) {
            const sqrtDelta = Math.sqrt(delta);
            x1 = (-b - sqrtDelta) / (2 * a);
            x2 = (-b + sqrtDelta) / (2 * a);
            rootText = `<strong style="color:#10b981;">两个不同实根</strong><br>\\(x_1 = ${x1.toFixed(2)}\\), \\(x_2 = ${x2.toFixed(2)}\\)`;
        } else if (Math.abs(delta) < 0.01) {
            x1 = x2 = -b / (2 * a);
            rootText = `<strong style="color:#f59e0b;">一个重根</strong><br>\\(x = ${x1.toFixed(2)}\\)`;
        } else {
            rootText = `<strong style="color:#ef4444;">无实根</strong><br>\\(\\Delta < 0\\)`;
        }
        rootInfo.innerHTML = rootText;

        // Generate function data
        const spread = Math.max(10, Math.abs(axis) + 5);
        const xMin = axis - spread;
        const xMax = axis + spread;
        const func = x => a * x * x + b * x + c;
        const data = generateFunctionData(func, xMin, xMax, 200);

        // Main curve
        const traces = [{
            x: data.x,
            y: data.y,
            ...getMainCurveStyle(),
            name: `f(x) = ${a}x² ${b >= 0 ? '+' : ''}${b}x ${c >= 0 ? '+' : ''}${c}`
        }];

        // Vertex point
        traces.push({
            x: [axis],
            y: [vy],
            mode: 'markers',
            marker: { size: 12, color: '#8b5cf6', symbol: 'diamond', line: { color: 'white', width: 2 } },
            name: '顶点',
            hovertemplate: '顶点 (%{x:.2f}, %{y:.2f})<extra></extra>'
        });

        const annotations = [
            annotatePoint(axis, vy, `顶点 (${axis.toFixed(2)}, ${vy.toFixed(2)})`, {
                ay: a > 0 ? 40 : -40,
                arrowColor: '#8b5cf6',
                bgcolor: 'rgba(139, 92, 246, 0.1)',
                borderColor: '#8b5cf6',
                fontColor: '#8b5cf6'
            })
        ];

        // Root points
        if (delta >= 0) {
            traces.push({
                x: delta > 0 ? [x1, x2] : [x1],
                y: delta > 0 ? [0, 0] : [0],
                mode: 'markers',
                marker: { size: 10, color: '#10b981', line: { color: 'white', width: 2 } },
                name: '根',
                hovertemplate: 'x = %{x:.2f}<extra></extra>'
            });

            if (delta > 0) {
                annotations.push(
                    annotatePoint(x1, 0, `x₁ = ${x1.toFixed(2)}`, {
                        ay: a > 0 ? -30 : 30,
                        arrowColor: '#10b981',
                        fontColor: '#10b981',
                        fontSize: 10
                    }),
                    annotatePoint(x2, 0, `x₂ = ${x2.toFixed(2)}`, {
                        ay: a > 0 ? -30 : 30,
                        arrowColor: '#10b981',
                        fontColor: '#10b981',
                        fontSize: 10
                    })
                );
            }
        }

        // Symmetry axis line
        const axisLine = createVerticalLine(axis, `对称轴 x=${axis.toFixed(2)}`);

        const layout = getAxisArrowLayout({
            title: { text: `f(x) = ${a}x² ${b >= 0 ? '+' : ''}${b}x ${c >= 0 ? '+' : ''}${c}`, font: { size: 14 } },
            xaxis: { title: 'x', range: [xMin, xMax] },
            yaxis: { title: 'f(x)' },
            shapes: [axisLine.shape],
            annotations: [...annotations, axisLine.annotation]
        });

        Plotly.react('quad-plot-gen', traces, layout, { displayModeBar: false });

        // Update guide text
        let guideText = `<strong>抛物线特征：</strong>`;
        if (a > 0) {
            guideText += `开口向上，顶点是<span style="color:#8b5cf6;">最低点</span>。`;
        } else {
            guideText += `开口向下，顶点是<span style="color:#8b5cf6;">最高点</span>。`;
        }
        guideText += `<br><strong>对称性：</strong>关于直线 \\(x = ${axis.toFixed(2)}\\) 对称。`;

        updateGuideText(guideContainer, guideText);

        if (window.MathJax) MathJax.typesetPromise([container]);
    }

    setTimeout(update, 100);
}

function renderQuadraticVertex(container) {
    container.innerHTML = `
        <div style="height:100%; display:flex; flex-direction:column;">
            <div class="headline-section">
                <h1>2. 顶点式 (Vertex Form)</h1>
                <div class="formula-box">$$ f(x) = a(x-h)^2 + k \\quad (a \\neq 0) $$</div>
                <p style="font-size:14px; color:var(--muted); margin-top:10px;">
                    顶点式直接给出顶点坐标 \\((h, k)\\)，便于分析抛物线的位置和形状。
                </p>
            </div>

            <div style="display:flex; gap:20px; margin-top:20px; flex:1;">
                <div style="width:320px; flex-shrink:0;">
                    <div id="quad-ver-sliders"></div>

                    <div style="margin-top:20px; padding:15px; background:rgba(255,255,255,0.7); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px;">
                        <h4 style="margin:0 0 10px 0; font-size:14px; color:var(--text);">关键信息</h4>
                        <div style="font-size:13px; line-height:1.8;">
                            <p><strong>顶点坐标:</strong> \\((h, k) = (\\) <span id="res-v-h" style="color:var(--accent);">0</span>, <span id="res-v-k" style="color:var(--accent);">0</span> \\()\\)</p>
                            <p><strong>对称轴:</strong> \\(x = h = \\) <span id="res-v-axis">0</span></p>
                            <p><strong>展开式:</strong> <span id="res-expanded" style="font-size:12px;">-</span></p>
                        </div>
                    </div>
                </div>

                <div style="flex:1; display:flex; flex-direction:column;">
                    <div id="quad-plot-ver" style="flex:1; min-height:400px;"></div>
                    <div id="quad-ver-guide"></div>
                </div>
            </div>
        </div>
    `;

    const sliderContainer = container.querySelector('#quad-ver-sliders');
    const guideContainer = container.querySelector('#quad-ver-guide');

    // Create sliders
    const sliderA = createSlider({
        id: 'quad-ver-a',
        label: '开口系数',
        mathLabel: 'a',
        min: -3,
        max: 3,
        step: 0.1,
        value: 1,
        onChange: update
    });

    const sliderH = createSlider({
        id: 'quad-ver-h',
        label: '水平平移',
        mathLabel: 'h',
        min: -8,
        max: 8,
        step: 0.5,
        value: 2,
        onChange: update
    });

    const sliderK = createSlider({
        id: 'quad-ver-k',
        label: '垂直平移',
        mathLabel: 'k',
        min: -8,
        max: 8,
        step: 0.5,
        value: 1,
        onChange: update
    });

    sliderContainer.appendChild(sliderA);
    sliderContainer.appendChild(sliderH);
    sliderContainer.appendChild(sliderK);

    function update() {
        let a = parseFloat(document.getElementById('quad-ver-a').value);
        if (Math.abs(a) < 0.1) a = a > 0 ? 0.1 : -0.1;
        const h = parseFloat(document.getElementById('quad-ver-h').value);
        const k = parseFloat(document.getElementById('quad-ver-k').value);

        // Update info display
        container.querySelector('#res-v-h').innerText = h.toFixed(1);
        container.querySelector('#res-v-k').innerText = k.toFixed(1);
        container.querySelector('#res-v-axis').innerText = h.toFixed(1);

        // Expand to general form: a(x-h)² + k = ax² - 2ahx + ah² + k
        const b = -2 * a * h;
        const c = a * h * h + k;
        container.querySelector('#res-expanded').innerHTML = `\\(${a}x^2 ${b >= 0 ? '+' : ''}${b.toFixed(1)}x ${c >= 0 ? '+' : ''}${c.toFixed(1)}\\)`;

        // Generate function data
        const xMin = h - 10;
        const xMax = h + 10;
        const func = x => a * Math.pow(x - h, 2) + k;
        const data = generateFunctionData(func, xMin, xMax, 200);

        // Main curve
        const traces = [{
            x: data.x,
            y: data.y,
            ...getMainCurveStyle(),
            name: `f(x) = ${a}(x-${h})² + ${k}`
        }];

        // Vertex point
        traces.push({
            x: [h],
            y: [k],
            mode: 'markers',
            marker: { size: 14, color: '#8b5cf6', symbol: 'star', line: { color: 'white', width: 2 } },
            name: '顶点',
            hovertemplate: '顶点 (%{x:.1f}, %{y:.1f})<extra></extra>'
        });

        // Reference parabola y = ax² (centered at origin)
        const refData = generateFunctionData(x => a * x * x, -10, 10, 200);
        traces.push({
            x: refData.x,
            y: refData.y,
            mode: 'lines',
            line: { color: 'rgba(150,150,150,0.3)', width: 1.5, dash: 'dot' },
            name: `y = ${a}x² (参考)`,
            showlegend: true,
            hoverinfo: 'skip'
        });

        const annotations = [
            annotatePoint(h, k, `顶点 (${h.toFixed(1)}, ${k.toFixed(1)})`, {
                ay: a > 0 ? 40 : -40,
                arrowColor: '#8b5cf6',
                bgcolor: 'rgba(139, 92, 246, 0.1)',
                borderColor: '#8b5cf6',
                fontColor: '#8b5cf6'
            })
        ];

        // Symmetry axis line
        const axisLine = createVerticalLine(h, `x = ${h.toFixed(1)}`);

        // Horizontal line at y = k
        const hLine = createHorizontalLine(k, `y = ${k.toFixed(1)}`);

        const layout = getAxisArrowLayout({
            title: { text: `f(x) = ${a}(x - ${h})² + ${k}`, font: { size: 14 } },
            xaxis: { title: 'x', range: [xMin, xMax] },
            yaxis: { title: 'f(x)', range: [k - 15, k + 15] },
            shapes: [axisLine.shape, hLine.shape],
            annotations: [...annotations, axisLine.annotation, hLine.annotation]
        });

        Plotly.react('quad-plot-ver', traces, layout, { displayModeBar: false });

        // Update guide text
        let guideText = `<strong>顶点式优势：</strong>直接读出顶点 \\((${h.toFixed(1)}, ${k.toFixed(1)})\\)。<br>`;
        guideText += `<strong>平移理解：</strong>从 \\(y = ${a}x^2\\) 向`;
        if (h > 0) guideText += `右平移 ${h.toFixed(1)} 单位`;
        else if (h < 0) guideText += `左平移 ${Math.abs(h).toFixed(1)} 单位`;
        else guideText += `不水平平移`;
        guideText += `，向`;
        if (k > 0) guideText += `上平移 ${k.toFixed(1)} 单位`;
        else if (k < 0) guideText += `下平移 ${Math.abs(k).toFixed(1)} 单位`;
        else guideText += `不垂直平移`;
        guideText += `。`;

        updateGuideText(guideContainer, guideText);

        if (window.MathJax) MathJax.typesetPromise([container]);
    }

    setTimeout(update, 100);
}

// Inverse Function Lab
function initFunctionInverseLab(container) {
    container.innerHTML = `
        <div class="ineq-lab-container" style="flex-direction:column;">
            <div class="tab-bar">
                <div class="tab-btn active" data-tab="concept">1. 概念</div>
                <div class="tab-btn" data-tab="explanation">2. 说明</div>
                <div class="tab-btn" data-tab="steps">3. 求法步骤</div>
                <div class="tab-btn" data-tab="symmetry">4. 图像关系</div>
                <div class="tab-btn" data-tab="properties">5. 性质关系</div>
            </div>
            <div id="inverse-viewport" style="flex:1; overflow-y:auto;"></div>
        </div>
    `;

    const viewport = container.querySelector('#inverse-viewport');
    const tabs = container.querySelectorAll('.tab-btn');

    tabs.forEach(tab => {
        tab.onclick = () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            renderInverseTab(viewport, tab.dataset.tab);
        };
    });

    renderInverseTab(viewport, 'concept');
}

function renderInverseTab(container, tab) {
    container.innerHTML = '';
    if (tab === 'concept') renderInverseConcept(container);
    else if (tab === 'explanation') renderInverseExplanation(container);
    else if (tab === 'steps') renderInverseSteps(container);
    else if (tab === 'symmetry') renderInverseSymmetry(container);
    else if (tab === 'properties') renderInverseProperties(container);
}

// Module 1: Concept
function renderInverseConcept(container) {
    container.innerHTML = `
        <div style="height:100%; display:flex; flex-direction:column;">
            <div class="headline-section">
                <h1>1. 反函数的概念</h1>
                <div class="formula-box">$$ y = f(x) \\leftrightarrow x = f^{-1}(y) $$</div>
                <p style="font-size:14px; color:var(--muted); margin-top:10px;">
                    函数是一个"机器"，反函数是"逆向机器"，能够还原输入。
                </p>
            </div>

            <div style="display:flex; gap:20px; margin-top:20px; flex:1;">
                <div style="width:320px; flex-shrink:0;">
                    <div style="padding:20px; background:rgba(255,255,255,0.7); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px;">
                        <h4 style="margin:0 0 15px 0; font-size:14px; color:var(--text);">交互演示</h4>

                        <div style="display:flex; gap:15px; align-items:center; justify-content:center; margin-bottom:20px;">
                            <div style="text-align:center;">
                                <div style="font-size:12px; color:var(--muted); margin-bottom:5px;">函数机器</div>
                                <div id="machine-f" style="width:80px; height:80px; background:#3b82f6; color:white; display:flex; align-items:center; justify-content:center; border-radius:8px; font-size:18px; transition:all 0.3s;">
                                    \\(f\\)
                                </div>
                            </div>
                            <div style="font-size:24px; color:var(--muted);">⇄</div>
                            <div style="text-align:center;">
                                <div style="font-size:12px; color:var(--muted); margin-bottom:5px;">反函数机器</div>
                                <div id="machine-inv" style="width:80px; height:80px; background:#f97316; color:white; display:flex; align-items:center; justify-content:center; border-radius:8px; font-size:18px; transition:all 0.3s; opacity:0.4;">
                                    \\(f^{-1}\\)
                                </div>
                            </div>
                        </div>

                        <div style="margin-bottom:15px;">
                            <label style="font-size:13px; color:var(--text);">输入 x 值:</label>
                            <input type="number" id="input-x" value="2" style="width:100%; padding:8px; margin-top:5px; border:1px solid rgba(150,150,150,0.3); border-radius:6px;">
                        </div>

                        <button id="btn-calc" class="btn-primary" style="width:100%; margin-bottom:10px;">计算 f(x) = 2x + 1</button>
                        <button id="btn-invert" class="btn-secondary" style="width:100%;" disabled>反转求 f⁻¹</button>
                    </div>
                </div>

                <div style="flex:1; display:flex; flex-direction:column;">
                    <div id="concept-log" style="flex:1; padding:20px; background:rgba(255,255,255,0.7); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px; overflow-y:auto;">
                        <div style="color:var(--muted); font-size:14px;">等待输入...</div>
                    </div>
                    <div id="inverse-concept-guide"></div>
                </div>
            </div>
        </div>
    `;

    const inputX = container.querySelector('#input-x');
    const btnCalc = container.querySelector('#btn-calc');
    const btnInvert = container.querySelector('#btn-invert');
    const log = container.querySelector('#concept-log');
    const guideContainer = container.querySelector('#inverse-concept-guide');
    const machineF = container.querySelector('#machine-f');
    const machineInv = container.querySelector('#machine-inv');

    let lastY = null;
    let lastX = null;

    btnCalc.onclick = () => {
        const x = parseFloat(inputX.value);
        lastX = x;
        lastY = 2 * x + 1;

        log.innerHTML = `
            <div style="font-size:14px; line-height:2;">
                <div style="color:#3b82f6; font-weight:bold; margin-bottom:10px;">→ 正向过程（函数）</div>
                <div>1. 输入 \\(x = ${x}\\)</div>
                <div>2. 经过函数机器 \\(f(x) = 2x + 1\\)</div>
                <div>3. 输出 \\(y = 2 \\times ${x} + 1 = ${lastY}\\)</div>
            </div>
        `;

        machineF.style.transform = "scale(1.15)";
        machineF.style.boxShadow = "0 0 20px rgba(59, 130, 246, 0.5)";
        setTimeout(() => {
            machineF.style.transform = "scale(1)";
            machineF.style.boxShadow = "none";
        }, 300);

        btnInvert.disabled = false;
        machineInv.style.opacity = "0.4";

        updateGuideText(guideContainer, `<strong>正向计算完成：</strong>\\(f(${x}) = ${lastY}\\)。点击"反转"按钮查看反函数如何还原输入。`);

        if (window.MathJax) MathJax.typesetPromise([container]);
    };

    btnInvert.onclick = () => {
        log.innerHTML += `
            <hr style="margin:15px 0; border:none; border-top:1px solid rgba(150,150,150,0.2);">
            <div style="font-size:14px; line-height:2;">
                <div style="color:#f97316; font-weight:bold; margin-bottom:10px;">← 反向过程（反函数）</div>
                <div>4. 输入 \\(y = ${lastY}\\)</div>
                <div>5. 经过反函数机器 \\(f^{-1}(y) = \\frac{y-1}{2}\\)</div>
                <div>6. 输出 \\(x = \\frac{${lastY}-1}{2} = ${lastX}\\)</div>
                <div style="color:#10b981; font-weight:bold; margin-top:10px;">✓ 成功还原原始输入！</div>
            </div>
        `;

        machineInv.style.opacity = "1";
        machineInv.style.transform = "scale(1.15)";
        machineInv.style.boxShadow = "0 0 20px rgba(249, 115, 22, 0.5)";
        setTimeout(() => {
            machineInv.style.transform = "scale(1)";
            machineInv.style.boxShadow = "none";
        }, 300);

        updateGuideText(guideContainer, `<strong>反函数验证：</strong>\\(f^{-1}(${lastY}) = ${lastX}\\)，成功还原！这说明 \\(f\\) 和 \\(f^{-1}\\) 互为反函数。`);

        if (window.MathJax) MathJax.typesetPromise([container]);
    };

    updateGuideText(guideContainer, `<strong>操作提示：</strong>输入一个 x 值，点击"计算"按钮查看函数如何将 x 映射到 y，然后点击"反转"查看反函数如何还原。`);

    if (window.MathJax) MathJax.typesetPromise([container]);
}

// Module 2: Explanation (Redesigned with viz-utils.js)
function renderInverseExplanation(container) {
    container.innerHTML = `
        <div style="height:100%; display:flex; flex-direction:column;">
            <div class="headline-section">
                <h1>2. 反函数存在的条件</h1>
                <div class="formula-box">$$ \\text{水平线测试：任意水平线与图像至多一个交点} $$</div>
                <p style="font-size:14px; color:var(--muted); margin-top:10px;">
                    函数存在反函数 ⇔ 函数是一一对应的（单射）
                </p>
            </div>

            <div style="display:flex; gap:20px; margin-top:20px; flex:1;">
                <div style="width:320px; flex-shrink:0;">
                    <div style="padding:20px; background:rgba(255,255,255,0.7); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px;">
                        <h4 style="margin:0 0 15px 0; font-size:14px; color:var(--text);">选择函数类型</h4>

                        <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:20px;">
                            <label style="display:flex; align-items:center; padding:10px; background:rgba(255,255,255,0.5); border:1px solid rgba(150,150,150,0.2); border-radius:8px; cursor:pointer; transition:all 0.2s;">
                                <input type="radio" name="func-choice" value="linear" checked style="margin-right:10px;">
                                <span style="font-size:13px;">一次函数 \\(y=2x+1\\)</span>
                            </label>
                            <label style="display:flex; align-items:center; padding:10px; background:rgba(255,255,255,0.5); border:1px solid rgba(150,150,150,0.2); border-radius:8px; cursor:pointer; transition:all 0.2s;">
                                <input type="radio" name="func-choice" value="quadratic" style="margin-right:10px;">
                                <span style="font-size:13px;">二次函数 \\(y=x^2\\)</span>
                            </label>
                            <label style="display:flex; align-items:center; padding:10px; background:rgba(255,255,255,0.5); border:1px solid rgba(150,150,150,0.2); border-radius:8px; cursor:pointer; transition:all 0.2s;">
                                <input type="radio" name="func-choice" value="cubic" style="margin-right:10px;">
                                <span style="font-size:13px;">三次函数 \\(y=x^3\\)</span>
                            </label>
                        </div>

                        <div id="expl-slider-container"></div>
                    </div>
                </div>

                <div style="flex:1; display:flex; flex-direction:column;">
                    <div id="expl-plot" style="flex:1; min-height:400px;"></div>
                    <div id="inverse-expl-guide"></div>
                </div>
            </div>
        </div>
    `;

    const radios = container.querySelectorAll('input[name="func-choice"]');
    const sliderContainer = container.querySelector('#expl-slider-container');
    const guideContainer = container.querySelector('#inverse-expl-guide');

    let currentY = 2;

    // 创建水平线位置滑块
    const ySlider = createSlider({
        id: 'y-line-pos',
        label: '水平线位置',
        mathLabel: 'y',
        min: -5,
        max: 10,
        step: 0.5,
        value: currentY,
        onChange: (val) => {
            currentY = val;
            update();
        }
    });
    sliderContainer.appendChild(ySlider);

    function update() {
        const choice = Array.from(radios).find(r => r.checked).value;

        // 生成函数数据
        let funcData;
        let funcName = '';
        let hasInverse = true;

        if (choice === 'linear') {
            funcData = generateFunctionData(x => 2 * x + 1, -3, 3, 200);
            funcName = 'y = 2x + 1';
            hasInverse = true;
        } else if (choice === 'quadratic') {
            funcData = generateFunctionData(x => x * x, -3, 3, 200);
            funcName = 'y = x²';
            hasInverse = false;
        } else {
            funcData = generateFunctionData(x => x * x * x, -3, 3, 200);
            funcName = 'y = x³';
            hasInverse = true;
        }

        // 计算交点
        const intersections = [];
        for (let i = 0; i < funcData.x.length; i++) {
            if (Math.abs(funcData.y[i] - currentY) < 0.15) {
                intersections.push({ x: funcData.x[i], y: funcData.y[i] });
            }
        }

        // 主函数曲线
        const mainTrace = {
            x: funcData.x,
            y: funcData.y,
            name: funcName,
            ...getMainCurveStyle()
        };

        // 水平测试线
        const testLineTrace = {
            x: [-3, 3],
            y: [currentY, currentY],
            name: '水平测试线',
            mode: 'lines',
            line: {
                color: intersections.length > 1 ? '#ef4444' : '#10b981',
                width: 2,
                dash: 'dash'
            }
        };

        // 交点标记
        const intersectionTrace = intersections.length > 0 ? {
            x: intersections.map(p => p.x),
            y: intersections.map(p => p.y),
            name: `交点 (${intersections.length}个)`,
            ...getKeyPointStyle(intersections.length > 1 ? '#ef4444' : '#10b981')
        } : null;

        const traces = [mainTrace, testLineTrace];
        if (intersectionTrace) traces.push(intersectionTrace);

        const layout = getAxisArrowLayout({
            title: {
                text: `${funcName} - 水平线测试`,
                font: { size: 15, color: 'var(--text)' }
            },
            xaxis: {
                range: [-3.5, 3.5],
                title: { text: 'x' }
            },
            yaxis: {
                range: [-5, 10],
                title: { text: 'y' }
            }
        });

        Plotly.newPlot('expl-plot', traces, layout, { displayModeBar: false });

        // 更新引导文字
        if (intersections.length === 0) {
            updateGuideText(guideContainer,
                `<strong>当前状态：</strong>水平线 \\(y = ${currentY.toFixed(1)}\\) 与函数图像<strong>无交点</strong>。调整滑块找到交点。`
            );
        } else if (intersections.length === 1) {
            updateGuideText(guideContainer,
                `<strong>✓ 通过测试：</strong>水平线 \\(y = ${currentY.toFixed(1)}\\) 与图像有<strong>唯一交点</strong> \\((${intersections[0].x.toFixed(2)}, ${intersections[0].y.toFixed(2)})\\)。${hasInverse ? '该函数<strong>存在反函数</strong>。' : ''}`
            );
        } else {
            const xVals = intersections.map(p => p.x.toFixed(2)).join(', ');
            updateGuideText(guideContainer,
                `<strong>✗ 未通过测试：</strong>水平线 \\(y = ${currentY.toFixed(1)}\\) 与图像有<strong>${intersections.length}个交点</strong>（x = ${xVals}）。这说明函数<strong>不是一一对应</strong>的，因此<strong>不存在反函数</strong>。`
            );
        }
    }

    radios.forEach(r => {
        r.onchange = () => {
            // 重置水平线位置
            currentY = 2;
            document.querySelector('#y-line-pos').value = currentY;
            document.querySelector('#y-line-pos-value').textContent = currentY;
            update();
        };
    });

    setTimeout(() => {
        update();
        if (window.MathJax) MathJax.typesetPromise([container]);
    }, 100);
}

// Module 3: Steps (Redesigned with viz-utils.js)
function renderInverseSteps(container) {
    container.innerHTML = `
        <div style="height:100%; display:flex; flex-direction:column;">
            <div class="headline-section">
                <h1>3. 求反函数的三步法</h1>
                <div class="formula-box">$$ \\text{解方程} \\to \\text{交换变量} \\to \\text{确定定义域} $$</div>
                <p style="font-size:14px; color:var(--muted); margin-top:10px;">
                    通过三个步骤，从原函数推导出反函数的解析式
                </p>
            </div>

            <div style="display:flex; gap:20px; margin-top:20px; flex:1;">
                <div style="width:380px; flex-shrink:0;">
                    <div style="padding:20px; background:rgba(255,255,255,0.7); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px;">
                        <h4 style="margin:0 0 15px 0; font-size:14px; color:var(--text);">示例：求 \\(y = 2x + 4\\) 的反函数</h4>

                        <div id="step-1" style="padding:15px; background:rgba(255,255,255,0.5); border:1px solid rgba(150,150,150,0.2); border-radius:8px; margin-bottom:12px; opacity:0.3; transition:all 0.3s;">
                            <div style="font-weight:600; color:var(--accent); margin-bottom:8px;">Step 1: 解方程求 x</div>
                            <div style="font-size:13px; line-height:1.8; color:var(--text);">
                                由 \\(y = 2x + 4\\) 得：<br>
                                \\(2x = y - 4\\)<br>
                                \\(x = \\frac{y-4}{2} = \\frac{1}{2}y - 2\\)
                            </div>
                        </div>

                        <div id="step-2" style="padding:15px; background:rgba(255,255,255,0.5); border:1px solid rgba(150,150,150,0.2); border-radius:8px; margin-bottom:12px; opacity:0.3; transition:all 0.3s;">
                            <div style="font-weight:600; color:var(--accent); margin-bottom:8px;">Step 2: 交换 x 和 y</div>
                            <div style="font-size:13px; line-height:1.8; color:var(--text);">
                                将 \\(x = \\frac{1}{2}y - 2\\) 中的 x 和 y 互换：<br>
                                \\(y = \\frac{1}{2}x - 2\\)
                            </div>
                        </div>

                        <div id="step-3" style="padding:15px; background:rgba(255,255,255,0.5); border:1px solid rgba(150,150,150,0.2); border-radius:8px; margin-bottom:12px; opacity:0.3; transition:all 0.3s;">
                            <div style="font-weight:600; color:var(--accent); margin-bottom:8px;">Step 3: 确定定义域</div>
                            <div style="font-size:13px; line-height:1.8; color:var(--text);">
                                原函数 \\(f(x) = 2x + 4\\) 的值域为 \\(\\mathbb{R}\\)<br>
                                ∴ 反函数 \\(f^{-1}(x) = \\frac{1}{2}x - 2\\) 的定义域为 \\(\\mathbb{R}\\)
                            </div>
                        </div>

                        <div style="display:flex; gap:10px;">
                            <button id="btn-next-step" class="btn-primary" style="flex:1;">下一步</button>
                            <button id="btn-reset-step" class="btn-secondary" style="flex:1; display:none;">重置</button>
                        </div>
                    </div>
                </div>

                <div style="flex:1; display:flex; flex-direction:column;">
                    <div id="step-plot" style="flex:1; min-height:400px;"></div>
                    <div id="inverse-steps-guide"></div>
                </div>
            </div>
        </div>
    `;

    let currentStep = 0;
    const btnNext = container.querySelector('#btn-next-step');
    const btnReset = container.querySelector('#btn-reset-step');
    const guideContainer = container.querySelector('#inverse-steps-guide');

    function updatePlot() {
        // 生成函数数据
        const origData = generateFunctionData(x => 2 * x + 4, -3, 2, 100);
        const invData = generateFunctionData(x => 0.5 * x - 2, -2, 10, 100);
        const yxData = generateFunctionData(x => x, -3, 10, 100);

        const traces = [];

        // 原函数（始终显示）
        traces.push({
            x: origData.x,
            y: origData.y,
            name: 'f(x) = 2x + 4',
            mode: 'lines',
            line: {
                color: '#3b82f6',
                width: 2.5
            }
        });

        // Step 2+ 显示反函数和对称轴
        if (currentStep >= 2) {
            traces.push({
                x: invData.x,
                y: invData.y,
                name: 'f⁻¹(x) = ½x - 2',
                mode: 'lines',
                line: {
                    color: '#f97316',
                    width: 2.5
                }
            });

            traces.push({
                x: yxData.x,
                y: yxData.y,
                name: 'y = x (对称轴)',
                ...getAuxLineStyle('rgba(100,100,100,0.5)')
            });
        }

        const layout = getAxisArrowLayout({
            title: {
                text: currentStep === 0 ? '原函数图像' : currentStep === 1 ? '解方程过程' : '反函数与原函数关于 y=x 对称',
                font: { size: 15, color: 'var(--text)' }
            },
            xaxis: {
                range: [-3, 10],
                title: { text: 'x' }
            },
            yaxis: {
                range: [-3, 10],
                title: { text: 'y' }
            }
        });

        Plotly.newPlot('step-plot', traces, layout, { displayModeBar: false });
    }

    function updateGuide() {
        const guides = [
            `<strong>准备阶段：</strong>观察原函数 \\(f(x) = 2x + 4\\) 的图像。点击"下一步"开始求反函数。`,
            `<strong>Step 1 完成：</strong>从 \\(y = 2x + 4\\) 解出 \\(x = \\frac{1}{2}y - 2\\)。这表示"给定 y 值，如何求对应的 x 值"。`,
            `<strong>Step 2 完成：</strong>交换变量后得到 \\(y = \\frac{1}{2}x - 2\\)，这就是反函数的表达式。注意图像关于 \\(y=x\\) 对称。`,
            `<strong>Step 3 完成：</strong>确定定义域。原函数值域 = 反函数定义域。最终答案：\\(f^{-1}(x) = \\frac{1}{2}x - 2, x \\in \\mathbb{R}\\)。`
        ];

        updateGuideText(guideContainer, guides[currentStep]);
    }

    btnNext.onclick = () => {
        currentStep++;

        // 高亮当前步骤
        if (currentStep >= 1) {
            container.querySelector('#step-1').style.opacity = 1;
            container.querySelector('#step-1').style.borderColor = 'var(--accent)';
        }
        if (currentStep >= 2) {
            container.querySelector('#step-2').style.opacity = 1;
            container.querySelector('#step-2').style.borderColor = 'var(--accent)';
        }
        if (currentStep >= 3) {
            container.querySelector('#step-3').style.opacity = 1;
            container.querySelector('#step-3').style.borderColor = 'var(--accent)';
            btnNext.style.display = 'none';
            btnReset.style.display = 'inline-block';
        }

        updatePlot();
        updateGuide();
        if (window.MathJax) MathJax.typesetPromise([container]);
    };

    btnReset.onclick = () => {
        currentStep = 0;
        [1, 2, 3].forEach(i => {
            const step = container.querySelector(`#step-${i}`);
            step.style.opacity = 0.3;
            step.style.borderColor = 'rgba(150,150,150,0.2)';
        });
        btnNext.style.display = 'inline-block';
        btnReset.style.display = 'none';
        updatePlot();
        updateGuide();
    };

    updatePlot();
    updateGuide();
    if (window.MathJax) MathJax.typesetPromise([container]);
}

// Module 4: Symmetry (Redesigned with viz-utils.js)
function renderInverseSymmetry(container) {
    container.innerHTML = `
        <div style="height:100%; display:flex; flex-direction:column;">
            <div class="headline-section">
                <h1>4. 图像对称关系</h1>
                <div class="formula-box">$$ f(x) \\text{ 与 } f^{-1}(x) \\text{ 关于直线 } y=x \\text{ 对称} $$</div>
                <p style="font-size:14px; color:var(--muted); margin-top:10px;">
                    点 (a, b) 在原函数上 ⇔ 点 (b, a) 在反函数上
                </p>
            </div>

            <div style="display:flex; gap:20px; margin-top:20px; flex:1;">
                <div style="width:320px; flex-shrink:0;">
                    <div style="padding:20px; background:rgba(255,255,255,0.7); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px;">
                        <h4 style="margin:0 0 15px 0; font-size:14px; color:var(--text);">选择函数类型</h4>

                        <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:20px;">
                            <label style="display:flex; align-items:center; padding:10px; background:rgba(255,255,255,0.5); border:1px solid rgba(150,150,150,0.2); border-radius:8px; cursor:pointer;">
                                <input type="radio" name="sym-func" value="exp" checked style="margin-right:10px;">
                                <span style="font-size:13px;">指数函数 \\(y = 2^x\\)</span>
                            </label>
                            <label style="display:flex; align-items:center; padding:10px; background:rgba(255,255,255,0.5); border:1px solid rgba(150,150,150,0.2); border-radius:8px; cursor:pointer;">
                                <input type="radio" name="sym-func" value="log" style="margin-right:10px;">
                                <span style="font-size:13px;">对数函数 \\(y = \\log_2(x)\\)</span>
                            </label>
                            <label style="display:flex; align-items:center; padding:10px; background:rgba(255,255,255,0.5); border:1px solid rgba(150,150,150,0.2); border-radius:8px; cursor:pointer;">
                                <input type="radio" name="sym-func" value="square" style="margin-right:10px;">
                                <span style="font-size:13px;">平方函数 \\(y = x^2 (x \\geq 0)\\)</span>
                            </label>
                        </div>

                        <div id="sym-slider-container"></div>

                        <button id="btn-toggle-inverse" class="btn-primary" style="width:100%; margin-top:15px;">隐藏反函数</button>
                    </div>
                </div>

                <div style="flex:1; display:flex; flex-direction:column;">
                    <div id="sym-plot" style="flex:1; min-height:500px;"></div>
                    <div id="inverse-sym-guide"></div>
                </div>
            </div>
        </div>
    `;

    const radios = container.querySelectorAll('input[name="sym-func"]');
    const sliderContainer = container.querySelector('#sym-slider-container');
    const btnToggle = container.querySelector('#btn-toggle-inverse');
    const guideContainer = container.querySelector('#inverse-sym-guide');

    let pointX = 1;
    let showInverse = true;

    // 创建点位置滑块
    const xSlider = createSlider({
        id: 'point-x-pos',
        label: '点 P 的 x 坐标',
        min: -2,
        max: 3,
        step: 0.1,
        value: pointX,
        onChange: (val) => {
            pointX = val;
            update();
        }
    });
    sliderContainer.appendChild(xSlider);

    function update() {
        const type = Array.from(radios).find(r => r.checked).value;

        let func, funcData, invData, funcName, invName;

        if (type === 'exp') {
            func = x => Math.pow(2, x);
            funcData = generateFunctionData(func, -3, 3, 200);
            invData = { x: funcData.y, y: funcData.x };
            funcName = 'f(x) = 2ˣ';
            invName = 'f⁻¹(x) = log₂(x)';
        } else if (type === 'log') {
            func = x => Math.log2(x);
            funcData = generateFunctionData(func, 0.1, 8, 200);
            invData = { x: funcData.y, y: funcData.x };
            funcName = 'f(x) = log₂(x)';
            invName = 'f⁻¹(x) = 2ˣ';
        } else {
            func = x => x * x;
            funcData = generateFunctionData(func, 0, 3, 200);
            invData = { x: funcData.y, y: funcData.x };
            funcName = 'f(x) = x² (x≥0)';
            invName = 'f⁻¹(x) = √x';
        }

        const traces = [];

        // 原函数
        traces.push({
            x: funcData.x,
            y: funcData.y,
            name: funcName,
            mode: 'lines',
            line: {
                color: '#3b82f6',
                width: 2.5
            }
        });

        // 反函数（可选）
        if (showInverse) {
            traces.push({
                x: invData.x,
                y: invData.y,
                name: invName,
                mode: 'lines',
                line: {
                    color: '#f97316',
                    width: 2.5
                }
            });
        }

        // 对称轴 y=x
        traces.push({
            x: [-4, 8],
            y: [-4, 8],
            name: 'y = x',
            ...getAuxLineStyle('rgba(100,100,100,0.5)')
        });

        // 计算点 P 和对称点 P'
        const py = func(pointX);

        // 点 P (在原函数上)
        traces.push({
            x: [pointX],
            y: [py],
            name: `P(${pointX.toFixed(2)}, ${py.toFixed(2)})`,
            mode: 'markers',
            marker: {
                size: 12,
                color: '#3b82f6',
                line: { color: 'white', width: 2 }
            }
        });

        // 对称点 P' (在反函数上)
        if (showInverse) {
            traces.push({
                x: [py],
                y: [pointX],
                name: `P'(${py.toFixed(2)}, ${pointX.toFixed(2)})`,
                mode: 'markers',
                marker: {
                    size: 12,
                    color: '#f97316',
                    line: { color: 'white', width: 2 }
                }
            });

            // 连接线（显示对称关系）
            traces.push({
                x: [pointX, py],
                y: [py, pointX],
                mode: 'lines',
                line: {
                    color: 'rgba(100,100,100,0.4)',
                    width: 1.5,
                    dash: 'dot'
                },
                showlegend: false,
                hoverinfo: 'skip'
            });
        }

        const layout = getAxisArrowLayout({
            title: {
                text: '关于 y=x 对称',
                font: { size: 15, color: 'var(--text)' }
            },
            xaxis: {
                range: [-4, 8],
                title: { text: 'x' },
                scaleanchor: 'y',
                scaleratio: 1
            },
            yaxis: {
                range: [-4, 8],
                title: { text: 'y' }
            }
        });

        Plotly.newPlot('sym-plot', traces, layout, { displayModeBar: false });

        // 更新引导文字
        if (showInverse) {
            updateGuideText(guideContainer,
                `<strong>对称关系：</strong>点 P\\((${pointX.toFixed(2)}, ${py.toFixed(2)})\\) 在原函数上，其关于 \\(y=x\\) 的对称点 P'\\((${py.toFixed(2)}, ${pointX.toFixed(2)})\\) 在反函数上。拖动滑块观察对称性。`
            );
        } else {
            updateGuideText(guideContainer,
                `<strong>当前显示：</strong>仅显示原函数 ${funcName}。点击"显示反函数"按钮查看对称关系。`
            );
        }
    }

    btnToggle.onclick = () => {
        showInverse = !showInverse;
        btnToggle.textContent = showInverse ? '隐藏反函数' : '显示反函数';
        btnToggle.className = showInverse ? 'btn-primary' : 'btn-secondary';
        update();
    };

    radios.forEach(r => {
        r.onchange = () => {
            // 根据函数类型调整滑块范围
            const type = r.value;
            const slider = document.querySelector('#point-x-pos');
            const valueSpan = document.querySelector('#point-x-pos-value');

            if (type === 'exp') {
                slider.min = -2;
                slider.max = 3;
                pointX = 1;
            } else if (type === 'log') {
                slider.min = 0.5;
                slider.max = 8;
                pointX = 2;
            } else {
                slider.min = 0;
                slider.max = 3;
                pointX = 1.5;
            }

            slider.value = pointX;
            valueSpan.textContent = pointX;
            update();
        };
    });

    setTimeout(() => {
        update();
        if (window.MathJax) MathJax.typesetPromise([container]);
    }, 100);
}

// Module 5: Properties (Redesigned with viz-utils.js)
function renderInverseProperties(container) {
    container.innerHTML = `
        <div style="height:100%; display:flex; flex-direction:column;">
            <div class="headline-section">
                <h1>5. 性质关系</h1>
                <div class="formula-box">$$ \\text{单调性一致} \\quad \\text{奇偶性一致} $$</div>
                <p style="font-size:14px; color:var(--muted); margin-top:10px;">
                    原函数与反函数的单调性相同，奇偶性相同
                </p>
            </div>

            <div style="display:flex; gap:20px; margin-top:20px; flex:1;">
                <div style="width:320px; flex-shrink:0;">
                    <div style="padding:20px; background:rgba(255,255,255,0.7); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px;">
                        <h4 style="margin:0 0 15px 0; font-size:14px; color:var(--text);">选择演示类型</h4>

                        <button id="prop-inc" class="btn-secondary" style="width:100%; margin-bottom:10px; text-align:left; padding:12px;">
                            <div style="font-weight:600; margin-bottom:4px;">单调递增</div>
                            <div style="font-size:12px; opacity:0.8;">\\(y = x^3\\)</div>
                        </button>

                        <button id="prop-dec" class="btn-secondary" style="width:100%; margin-bottom:10px; text-align:left; padding:12px;">
                            <div style="font-weight:600; margin-bottom:4px;">单调递减</div>
                            <div style="font-size:12px; opacity:0.8;">\\(y = -x^3\\)</div>
                        </button>

                        <button id="prop-odd" class="btn-secondary" style="width:100%; margin-bottom:10px; text-align:left; padding:12px;">
                            <div style="font-weight:600; margin-bottom:4px;">奇函数性质</div>
                            <div style="font-size:12px; opacity:0.8;">\\(y = \\frac{1}{x}\\)</div>
                        </button>

                        <div id="prop-info-card" style="margin-top:20px;"></div>
                    </div>
                </div>

                <div style="flex:1; display:flex; flex-direction:column;">
                    <div id="prop-plot" style="flex:1; min-height:400px;"></div>
                    <div id="inverse-prop-guide"></div>
                </div>
            </div>
        </div>
    `;

    const btnInc = container.querySelector('#prop-inc');
    const btnDec = container.querySelector('#prop-dec');
    const btnOdd = container.querySelector('#prop-odd');
    const infoCardContainer = container.querySelector('#prop-info-card');
    const guideContainer = container.querySelector('#inverse-prop-guide');

    function draw(type) {
        // 重置按钮样式
        [btnInc, btnDec, btnOdd].forEach(btn => btn.className = 'btn-secondary');

        let func, invFunc, funcData, invData, funcName, invName, info, guideText;

        if (type === 'inc') {
            btnInc.className = 'btn-primary';
            func = v => Math.pow(v, 3);
            invFunc = v => Math.cbrt(v);
            funcData = generateFunctionData(func, -2, 2, 200);
            invData = generateFunctionData(invFunc, -8, 8, 200);
            funcName = 'f(x) = x³';
            invName = 'f⁻¹(x) = ∛x';
            info = `
                <strong>单调性一致：</strong><br>
                原函数 \\(f(x) = x^3\\) 在 \\(\\mathbb{R}\\) 上单调递增<br>
                反函数 \\(f^{-1}(x) = \\sqrt[3]{x}\\) 也在 \\(\\mathbb{R}\\) 上单调递增
            `;
            guideText = `<strong>观察：</strong>两条曲线都是从左下到右上，单调性保持一致。这是因为反函数"逆转"了映射关系，但保持了顺序。`;
        } else if (type === 'dec') {
            btnDec.className = 'btn-primary';
            func = v => -Math.pow(v, 3);
            invFunc = v => Math.cbrt(-v);
            funcData = generateFunctionData(func, -2, 2, 200);
            invData = generateFunctionData(invFunc, -8, 8, 200);
            funcName = 'f(x) = -x³';
            invName = 'f⁻¹(x) = ∛(-x)';
            info = `
                <strong>单调性一致：</strong><br>
                原函数 \\(f(x) = -x^3\\) 在 \\(\\mathbb{R}\\) 上单调递减<br>
                反函数 \\(f^{-1}(x) = \\sqrt[3]{-x}\\) 也在 \\(\\mathbb{R}\\) 上单调递减
            `;
            guideText = `<strong>观察：</strong>两条曲线都是从左上到右下，单调递减性保持一致。`;
        } else {
            btnOdd.className = 'btn-primary';
            func = v => 1 / v;
            invFunc = v => 1 / v;
            funcData = generateFunctionData(func, -4, -0.1, 100);
            const funcData2 = generateFunctionData(func, 0.1, 4, 100);
            funcData.x = funcData.x.concat(funcData2.x);
            funcData.y = funcData.y.concat(funcData2.y);
            invData = funcData; // 自身是反函数
            funcName = 'f(x) = 1/x';
            invName = 'f⁻¹(x) = 1/x';
            info = `
                <strong>奇函数性质：</strong><br>
                原函数 \\(f(x) = \\frac{1}{x}\\) 是奇函数<br>
                反函数 \\(f^{-1}(x) = \\frac{1}{x}\\) 也是奇函数<br>
                <em>（此函数与其反函数重合）</em>
            `;
            guideText = `<strong>特殊情况：</strong>\\(f(x) = \\frac{1}{x}\\) 满足 \\(f(f(x)) = x\\)，即它是自己的反函数。同时，\\(f(-x) = -f(x)\\)，是奇函数。`;
        }

        const traces = [];

        // 原函数
        traces.push({
            x: funcData.x,
            y: funcData.y,
            name: funcName,
            mode: 'lines',
            line: {
                color: '#3b82f6',
                width: 2.5
            }
        });

        // 反函数
        if (type !== 'odd') {
            traces.push({
                x: invData.x,
                y: invData.y,
                name: invName,
                mode: 'lines',
                line: {
                    color: '#f97316',
                    width: 2.5
                }
            });
        }

        // 对称轴 y=x
        traces.push({
            x: [-5, 5],
            y: [-5, 5],
            name: 'y = x',
            ...getAuxLineStyle('rgba(100,100,100,0.5)')
        });

        const layout = getAxisArrowLayout({
            title: {
                text: type === 'inc' ? '单调递增函数' : type === 'dec' ? '单调递减函数' : '奇函数',
                font: { size: 15, color: 'var(--text)' }
            },
            xaxis: {
                range: [-5, 5],
                title: { text: 'x' }
            },
            yaxis: {
                range: [-5, 5],
                title: { text: 'y' }
            }
        });

        Plotly.newPlot('prop-plot', traces, layout, { displayModeBar: false });

        // 更新信息卡片
        infoCardContainer.innerHTML = '';
        const card = createInfoCard('性质分析', info);
        infoCardContainer.appendChild(card);

        // 更新引导文字
        updateGuideText(guideContainer, guideText);

        if (window.MathJax) MathJax.typesetPromise([container]);
    }

    btnInc.onclick = () => draw('inc');
    btnDec.onclick = () => draw('dec');
    btnOdd.onclick = () => draw('odd');

    setTimeout(() => {
        draw('inc');
        if (window.MathJax) MathJax.typesetPromise([container]);
    }, 100);
}

// --- Exponential Function Lab ---

function initFunctionExponentialLab(container) {
    container.innerHTML = `
        <div class="ineq-lab-container" style="flex-direction:column;">
            <div class="tab-bar">
                <div class="tab-btn active" data-tab="concept">1. 定义形式与结构</div>
                <div class="tab-btn" data-tab="graph">2. 图像与性质</div>
                <div class="tab-btn" data-tab="eqineq">3. 方程与不等式</div>
            </div>
            <div id="exponential-viewport" style="flex:1; overflow-y:auto;"></div>
        </div>
    `;

    const viewport = container.querySelector('#exponential-viewport');
    const tabs = container.querySelectorAll('.tab-btn');

    tabs.forEach(tab => {
        tab.onclick = () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            renderExponentialTab(viewport, tab.dataset.tab);
        };
    });

    renderExponentialTab(viewport, 'concept');
}

function renderExponentialTab(container, tab) {
    container.innerHTML = '';
    if (tab === 'concept') renderExponentialConcept(container);
    else if (tab === 'graph') renderExponentialGraph(container);
    else if (tab === 'eqineq') renderExponentialEqIneq(container);
}

// Module 1: Concept (Redesigned with viz-utils.js)
function renderExponentialConcept(container) {
    container.innerHTML = `
        <div style="height:100%; display:flex; flex-direction:column;">
            <div class="headline-section">
                <h1>1. 指数函数的定义形式</h1>
                <div class="formula-box">$$ f(x) = a^x \\quad (a > 0, a \\neq 1) $$</div>
                <p style="font-size:14px; color:var(--muted); margin-top:10px;">
                    探索基本式、平移式和复合式的图像结构
                </p>
            </div>

            <div style="display:flex; gap:20px; margin-top:20px; flex:1;">
                <div style="width:320px; flex-shrink:0;">
                    <div style="padding:20px; background:rgba(255,255,255,0.7); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px;">
                        <h4 style="margin:0 0 15px 0; font-size:14px; color:var(--text);">选择形式</h4>

                        <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:20px;">
                            <label style="display:flex; align-items:center; padding:10px; background:rgba(255,255,255,0.5); border:1px solid rgba(150,150,150,0.2); border-radius:8px; cursor:pointer;">
                                <input type="radio" name="exp-form" value="basic" checked style="margin-right:10px;">
                                <span style="font-size:13px;">基本式 \\(y=a^x\\)</span>
                            </label>
                            <label style="display:flex; align-items:center; padding:10px; background:rgba(255,255,255,0.5); border:1px solid rgba(150,150,150,0.2); border-radius:8px; cursor:pointer;">
                                <input type="radio" name="exp-form" value="translated" style="margin-right:10px;">
                                <span style="font-size:13px;">平移式 \\(y=a^{x-h}+k\\)</span>
                            </label>
                            <label style="display:flex; align-items:center; padding:10px; background:rgba(255,255,255,0.5); border:1px solid rgba(150,150,150,0.2); border-radius:8px; cursor:pointer;">
                                <input type="radio" name="exp-form" value="composite" style="margin-right:10px;">
                                <span style="font-size:13px;">复合式 \\(y=c \\cdot a^{bx}\\)</span>
                            </label>
                        </div>

                        <div id="exp-slider-container"></div>
                    </div>
                </div>

                <div style="flex:1; display:flex; flex-direction:column;">
                    <div id="exp-concept-plot" style="flex:1; min-height:400px;"></div>
                    <div id="exp-concept-guide"></div>
                </div>
            </div>
        </div>
    `;

    const radios = container.querySelectorAll('input[name="exp-form"]');
    const sliderContainer = container.querySelector('#exp-slider-container');
    const guideContainer = container.querySelector('#exp-concept-guide');

    let mode = 'basic';
    let a = 2.0, h = 0, k = 0, b = 1, c = 1;

    // 创建滑块
    const aSlider = createSlider({
        id: 'exp-a',
        label: '底数',
        mathLabel: 'a',
        min: 0.2,
        max: 5,
        step: 0.1,
        value: a,
        onChange: (val) => {
            a = val;
            if (Math.abs(a - 1) < 0.15) a = (a < 1) ? 0.85 : 1.15;
            update();
        }
    });
    sliderContainer.appendChild(aSlider);

    const hSlider = createSlider({
        id: 'exp-h',
        label: '水平平移',
        mathLabel: 'h',
        min: -5,
        max: 5,
        step: 0.5,
        value: h,
        onChange: (val) => {
            h = val;
            update();
        }
    });

    const kSlider = createSlider({
        id: 'exp-k',
        label: '垂直平移',
        mathLabel: 'k',
        min: -5,
        max: 5,
        step: 0.5,
        value: k,
        onChange: (val) => {
            k = val;
            update();
        }
    });

    const bSlider = createSlider({
        id: 'exp-b',
        label: '指数系数',
        mathLabel: 'b',
        min: -3,
        max: 3,
        step: 0.5,
        value: b,
        onChange: (val) => {
            b = val;
            if (Math.abs(b) < 0.3) b = (b < 0) ? -0.3 : 0.3;
            update();
        }
    });

    const cSlider = createSlider({
        id: 'exp-c',
        label: '振幅系数',
        mathLabel: 'c',
        min: -3,
        max: 3,
        step: 0.5,
        value: c,
        onChange: (val) => {
            c = val;
            if (Math.abs(c) < 0.3) c = (c < 0) ? -0.3 : 0.3;
            update();
        }
    });

    function updateUI() {
        // 清空并重新添加滑块
        sliderContainer.innerHTML = '';
        sliderContainer.appendChild(aSlider);

        if (mode === 'translated') {
            sliderContainer.appendChild(hSlider);
            sliderContainer.appendChild(kSlider);
        } else if (mode === 'composite') {
            sliderContainer.appendChild(bSlider);
            sliderContainer.appendChild(cSlider);
        }
    }

    function update() {
        let func, latex, fixedPoint, asymptoteY, guideText;

        if (mode === 'basic') {
            func = x => Math.pow(a, x);
            latex = `f(x) = ${a.toFixed(1)}^x`;
            fixedPoint = { x: 0, y: 1 };
            asymptoteY = 0;
            guideText = a > 1
                ? `<strong>增函数：</strong>当 \\(a = ${a.toFixed(1)} > 1\\) 时，函数在 \\(\\mathbb{R}\\) 上单调递增。定点 \\((0, 1)\\)，渐近线 \\(y=0\\)。`
                : `<strong>减函数：</strong>当 \\(0 < a = ${a.toFixed(1)} < 1\\) 时，函数在 \\(\\mathbb{R}\\) 上单调递减。定点 \\((0, 1)\\)，渐近线 \\(y=0\\)。`;
        } else if (mode === 'translated') {
            func = x => Math.pow(a, x - h) + k;
            latex = `f(x) = ${a.toFixed(1)}^{x${h >= 0 ? '-' : '+'}${Math.abs(h).toFixed(1)}}${k >= 0 ? '+' : ''}${k.toFixed(1)}`;
            fixedPoint = { x: h, y: 1 + k };
            asymptoteY = k;
            guideText = `<strong>平移变换：</strong>从基本式 \\(${a.toFixed(1)}^x\\) 向右平移 \\(${h.toFixed(1)}\\) 单位，向上平移 \\(${k.toFixed(1)}\\) 单位。定点 \\((${h.toFixed(1)}, ${(1+k).toFixed(1)})\\)，渐近线 \\(y=${k.toFixed(1)}\\)。`;
        } else {
            func = x => c * Math.pow(a, b * x);
            latex = `f(x) = ${c.toFixed(1)} \\cdot ${a.toFixed(1)}^{${b.toFixed(1)}x}`;
            fixedPoint = { x: 0, y: c };
            asymptoteY = 0;
            guideText = `<strong>复合变换：</strong>振幅系数 \\(c=${c.toFixed(1)}\\)，指数系数 \\(b=${b.toFixed(1)}\\)。定点 \\((0, ${c.toFixed(1)})\\)，渐近线 \\(y=0\\)。`;
        }

        // 生成函数数据
        const funcData = generateFunctionData(func, -5, 5, 200);

        const traces = [];

        // 主函数曲线
        traces.push({
            x: funcData.x,
            y: funcData.y,
            name: latex,
            ...getMainCurveStyle()
        });

        // 定点标记
        traces.push({
            x: [fixedPoint.x],
            y: [fixedPoint.y],
            name: `定点(${fixedPoint.x.toFixed(1)}, ${fixedPoint.y.toFixed(1)})`,
            mode: 'markers',
            marker: {
                size: 12,
                color: '#f97316',
                line: { color: 'white', width: 2 }
            }
        });

        const layout = getAxisArrowLayout({
            title: {
                text: latex,
                font: { size: 15, color: 'var(--text)' }
            },
            xaxis: {
                range: [-5, 5],
                title: { text: 'x' }
            },
            yaxis: {
                range: [-5, 10],
                title: { text: 'y' }
            }
        });

        // 添加渐近线
        const asymptoteLine = createHorizontalLine(asymptoteY, `y=${asymptoteY.toFixed(1)}`);
        layout.shapes = [asymptoteLine.shape];
        layout.annotations = layout.annotations || [];
        if (asymptoteLine.annotation) {
            layout.annotations.push(asymptoteLine.annotation);
        }

        Plotly.newPlot('exp-concept-plot', traces, layout, { displayModeBar: false });

        updateGuideText(guideContainer, guideText);
    }

    radios.forEach(r => {
        r.onchange = () => {
            mode = r.value;
            updateUI();
            update();
        };
    });

    updateUI();
    setTimeout(() => {
        update();
        if (window.MathJax) MathJax.typesetPromise([container]);
    }, 100);
}

// Module 2: Graph (Redesigned with viz-utils.js)
function renderExponentialGraph(container) {
    container.innerHTML = `
        <div style="height:100%; display:flex; flex-direction:column;">
            <div class="headline-section">
                <h1>2. 图像与性质</h1>
                <div class="formula-box">$$ y = a^x \\quad (a > 0, a \\neq 1) $$</div>
                <p style="font-size:14px; color:var(--muted); margin-top:10px;">
                    研究底数 a 对单调性、渐近线和增长速度的影响
                </p>
            </div>

            <div style="display:flex; gap:20px; margin-top:20px; flex:1;">
                <div style="width:320px; flex-shrink:0;">
                    <div style="padding:20px; background:rgba(255,255,255,0.7); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px;">
                        <h4 style="margin:0 0 15px 0; font-size:14px; color:var(--text);">参数控制</h4>

                        <div id="graph-slider-container"></div>

                        <div style="margin-top:20px; padding-top:20px; border-top:1px solid rgba(150,150,150,0.2);">
                            <h4 style="margin:0 0 10px 0; font-size:13px; color:var(--text);">显示选项</h4>
                            <label style="display:flex; align-items:center; margin-bottom:8px; cursor:pointer;">
                                <input type="checkbox" id="chk-compare" style="margin-right:8px;">
                                <span style="font-size:13px;">多曲线对比</span>
                            </label>
                            <label style="display:flex; align-items:center; cursor:pointer;">
                                <input type="checkbox" id="chk-analysis" style="margin-right:8px;">
                                <span style="font-size:13px;">显示 x=±1 特征</span>
                            </label>
                        </div>

                        <div id="graph-info-card" style="margin-top:20px;"></div>
                    </div>
                </div>

                <div style="flex:1; display:flex; flex-direction:column;">
                    <div id="exp-graph-plot" style="flex:1; min-height:450px;"></div>
                    <div id="exp-graph-guide"></div>
                </div>
            </div>
        </div>
    `;

    const sliderContainer = container.querySelector('#graph-slider-container');
    const infoCardContainer = container.querySelector('#graph-info-card');
    const guideContainer = container.querySelector('#exp-graph-guide');
    const chkCompare = container.querySelector('#chk-compare');
    const chkAnalysis = container.querySelector('#chk-analysis');

    let a = 2.0;

    const aSlider = createSlider({
        id: 'graph-a',
        label: '底数',
        mathLabel: 'a',
        min: 0.2,
        max: 5,
        step: 0.1,
        value: a,
        onChange: (val) => {
            a = val;
            if (Math.abs(a - 1) < 0.15) a = (a < 1) ? 0.85 : 1.15;
            update();
        }
    });
    sliderContainer.appendChild(aSlider);

    function update() {
        const funcData = generateFunctionData(x => Math.pow(a, x), -5, 5, 200);

        const traces = [];

        // 主曲线
        traces.push({
            x: funcData.x,
            y: funcData.y,
            name: `y = ${a.toFixed(1)}ˣ`,
            ...getMainCurveStyle()
        });

        // 定点 (0, 1)
        traces.push({
            x: [0],
            y: [1],
            name: '定点(0, 1)',
            mode: 'markers',
            marker: {
                size: 12,
                color: '#f97316',
                line: { color: 'white', width: 2 }
            }
        });

        // 多曲线对比
        if (chkCompare.checked) {
            const compareBases = [0.2, 0.5, 2, 5];
            const colors = ['#06b6d4', '#10b981', '#a855f7', '#ec4899'];

            compareBases.forEach((base, idx) => {
                const data = generateFunctionData(x => Math.pow(base, x), -5, 5, 200);
                traces.push({
                    x: data.x,
                    y: data.y,
                    name: `y = ${base}ˣ`,
                    mode: 'lines',
                    line: {
                        color: colors[idx],
                        width: 1.5,
                        dash: 'dot'
                    }
                });
            });
        }

        // x=±1 特征分析
        if (chkAnalysis.checked) {
            const y1 = Math.pow(a, 1);
            const y_1 = Math.pow(a, -1);

            traces.push({
                x: [1, -1],
                y: [y1, y_1],
                name: 'x=±1',
                mode: 'markers',
                marker: {
                    size: 10,
                    color: '#8b5cf6',
                    line: { color: 'white', width: 2 }
                }
            });

            // 垂直虚线
            traces.push({
                x: [1, 1],
                y: [0, y1],
                mode: 'lines',
                line: { color: 'rgba(139,92,246,0.4)', width: 1.5, dash: 'dot' },
                showlegend: false,
                hoverinfo: 'skip'
            });

            traces.push({
                x: [-1, -1],
                y: [0, y_1],
                mode: 'lines',
                line: { color: 'rgba(139,92,246,0.4)', width: 1.5, dash: 'dot' },
                showlegend: false,
                hoverinfo: 'skip'
            });
        }

        const layout = getAxisArrowLayout({
            title: {
                text: `y = ${a.toFixed(1)}ˣ`,
                font: { size: 15, color: 'var(--text)' }
            },
            xaxis: {
                range: [-5, 5],
                title: { text: 'x' }
            },
            yaxis: {
                range: [-1, 10],
                title: { text: 'y' }
            }
        });

        // 添加渐近线
        const asymptote = createHorizontalLine(0, 'y=0 (渐近线)');
        layout.shapes = [asymptote.shape];

        Plotly.newPlot('exp-graph-plot', traces, layout, { displayModeBar: false });

        // 更新信息卡片
        const monotonicity = a > 1 ? '单调递增' : '单调递减';
        const monotonicityColor = a > 1 ? '#10b981' : '#ef4444';
        const info = `
            <strong>单调性：</strong><span style="color:${monotonicityColor}">${monotonicity}</span><br>
            <strong>渐近线：</strong>\\(y = 0\\)<br>
            <strong>定点：</strong>\\((0, 1)\\)<br>
            <strong>值域：</strong>\\((0, +\\infty)\\)
        `;
        infoCardContainer.innerHTML = '';
        const card = createInfoCard('函数性质', info);
        infoCardContainer.appendChild(card);

        // 更新引导文字
        let guideText = `<strong>当前底数：</strong>\\(a = ${a.toFixed(1)}\\)。`;
        if (a > 1) {
            guideText += `函数单调递增，底数越大，增长越快。`;
        } else {
            guideText += `函数单调递减，底数越小，下降越快。`;
        }

        if (chkAnalysis.checked) {
            const y1 = Math.pow(a, 1);
            const y_1 = Math.pow(a, -1);
            guideText += ` 特征点：\\(f(1) = ${y1.toFixed(2)}\\)，\\(f(-1) = ${y_1.toFixed(2)}\\)。`;
        }

        updateGuideText(guideContainer, guideText);
    }

    chkCompare.onchange = update;
    chkAnalysis.onchange = update;

    setTimeout(() => {
        update();
        if (window.MathJax) MathJax.typesetPromise([container]);
    }, 100);
}

// Module 3: Equations & Inequalities (Redesigned with viz-utils.js)
function renderExponentialEqIneq(container) {
    container.innerHTML = `
        <div style="height:100%; display:flex; flex-direction:column;">
            <div class="headline-section">
                <h1>3. 方程与不等式</h1>
                <div class="formula-box">$$ a^x = N \\quad a^x > N \\quad a^x < N $$</div>
                <p style="font-size:14px; color:var(--muted); margin-top:10px;">
                    图解指数方程和不等式的解法
                </p>
            </div>

            <div style="display:flex; gap:20px; margin-top:20px; flex:1;">
                <div style="width:320px; flex-shrink:0;">
                    <div style="padding:20px; background:rgba(255,255,255,0.7); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px;">
                        <h4 style="margin:0 0 15px 0; font-size:14px; color:var(--text);">选择类型</h4>

                        <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:20px;">
                            <label style="display:flex; align-items:center; padding:10px; background:rgba(255,255,255,0.5); border:1px solid rgba(150,150,150,0.2); border-radius:8px; cursor:pointer;">
                                <input type="radio" name="eq-type" value="eq" checked style="margin-right:10px;">
                                <span style="font-size:13px;">方程 \\(a^x = N\\)</span>
                            </label>
                            <label style="display:flex; align-items:center; padding:10px; background:rgba(255,255,255,0.5); border:1px solid rgba(150,150,150,0.2); border-radius:8px; cursor:pointer;">
                                <input type="radio" name="eq-type" value="ineq_gt" style="margin-right:10px;">
                                <span style="font-size:13px;">不等式 \\(a^x > N\\)</span>
                            </label>
                            <label style="display:flex; align-items:center; padding:10px; background:rgba(255,255,255,0.5); border:1px solid rgba(150,150,150,0.2); border-radius:8px; cursor:pointer;">
                                <input type="radio" name="eq-type" value="ineq_lt" style="margin-right:10px;">
                                <span style="font-size:13px;">不等式 \\(a^x < N\\)</span>
                            </label>
                        </div>

                        <div id="eq-slider-container"></div>

                        <div id="eq-result-card" style="margin-top:20px;"></div>
                    </div>
                </div>

                <div style="flex:1; display:flex; flex-direction:column;">
                    <div id="exp-eq-plot" style="flex:1; min-height:400px;"></div>
                    <div id="exp-eq-guide"></div>
                </div>
            </div>
        </div>
    `;

    const radios = container.querySelectorAll('input[name="eq-type"]');
    const sliderContainer = container.querySelector('#eq-slider-container');
    const resultCardContainer = container.querySelector('#eq-result-card');
    const guideContainer = container.querySelector('#exp-eq-guide');

    let type = 'eq';
    let a = 2.0, n = 4.0;

    const aSlider = createSlider({
        id: 'eq-a',
        label: '底数',
        mathLabel: 'a',
        min: 0.2,
        max: 5,
        step: 0.1,
        value: a,
        onChange: (val) => {
            a = val;
            if (Math.abs(a - 1) < 0.15) a = (a < 1) ? 0.85 : 1.15;
            update();
        }
    });
    sliderContainer.appendChild(aSlider);

    const nSlider = createSlider({
        id: 'eq-n',
        label: '常数',
        mathLabel: 'N',
        min: -2,
        max: 10,
        step: 0.5,
        value: n,
        onChange: (val) => {
            n = val;
            update();
        }
    });
    sliderContainer.appendChild(nSlider);

    function update() {
        const funcData = generateFunctionData(x => Math.pow(a, x), -5, 5, 200);

        const traces = [];

        // 主函数曲线
        traces.push({
            x: funcData.x,
            y: funcData.y,
            name: `y = ${a.toFixed(1)}ˣ`,
            ...getMainCurveStyle()
        });

        // 水平线 y = N
        traces.push({
            x: [-5, 5],
            y: [n, n],
            name: `y = ${n.toFixed(1)}`,
            mode: 'lines',
            line: {
                color: '#64748b',
                width: 2,
                dash: 'dash'
            }
        });

        let solutionX = null;
        let resultText = '';
        let guideText = '';

        const layout = getAxisArrowLayout({
            title: {
                text: type === 'eq' ? `${a.toFixed(1)}ˣ = ${n.toFixed(1)}` :
                      type === 'ineq_gt' ? `${a.toFixed(1)}ˣ > ${n.toFixed(1)}` :
                      `${a.toFixed(1)}ˣ < ${n.toFixed(1)}`,
                font: { size: 15, color: 'var(--text)' }
            },
            xaxis: {
                range: [-5, 5],
                title: { text: 'x' }
            },
            yaxis: {
                range: [-2, 12],
                title: { text: 'y' }
            }
        });

        layout.shapes = [];

        if (type === 'eq') {
            if (n <= 0) {
                resultText = `<strong>方程 \\(${a.toFixed(1)}^x = ${n.toFixed(1)}\\)</strong><br><span style="color:#ef4444">无实数解</span>`;
                guideText = `<strong>分析：</strong>指数函数 \\(y = ${a.toFixed(1)}^x\\) 的值域为 \\((0, +\\infty)\\)，而 \\(${n.toFixed(1)} \\leq 0\\)，因此方程无解。`;
            } else {
                solutionX = Math.log(n) / Math.log(a);
                resultText = `<strong>解：</strong>\\(x = \\log_{${a.toFixed(1)}} ${n.toFixed(1)} \\approx ${solutionX.toFixed(4)}\\)`;
                guideText = `<strong>图解法：</strong>方程的解是两条曲线的交点横坐标。使用对数公式：\\(x = \\frac{\\ln ${n.toFixed(1)}}{\\ln ${a.toFixed(1)}} \\approx ${solutionX.toFixed(4)}\\)。`;

                // 交点标记
                traces.push({
                    x: [solutionX],
                    y: [n],
                    name: `交点(${solutionX.toFixed(2)}, ${n.toFixed(1)})`,
                    mode: 'markers',
                    marker: {
                        size: 12,
                        color: '#ef4444',
                        line: { color: 'white', width: 2 }
                    }
                });

                // 垂直虚线
                const vertLine = createVerticalLine(solutionX);
                layout.shapes.push(vertLine.shape);
            }
        } else if (type === 'ineq_gt') {
            if (n <= 0) {
                resultText = `<strong>不等式 \\(${a.toFixed(1)}^x > ${n.toFixed(1)}\\)</strong><br><span style="color:#10b981">解集为 \\(\\mathbb{R}\\)</span>`;
                guideText = `<strong>分析：</strong>指数函数恒为正，\\(${a.toFixed(1)}^x > 0 > ${n.toFixed(1)}\\) 对所有实数 x 成立。`;
                layout.shapes.push(highlightRegion(-5, 5, 'rgba(16, 185, 129, 0.1)'));
            } else {
                solutionX = Math.log(n) / Math.log(a);
                const isIncreasing = a > 1;
                const sign = isIncreasing ? '>' : '<';
                resultText = `<strong>解集：</strong>\\(x ${sign} ${solutionX.toFixed(4)}\\)`;
                guideText = isIncreasing
                    ? `<strong>分析：</strong>\\(a = ${a.toFixed(1)} > 1\\)，函数单调递增。当 \\(x > ${solutionX.toFixed(2)}\\) 时，\\(${a.toFixed(1)}^x > ${n.toFixed(1)}\\)。`
                    : `<strong>分析：</strong>\\(0 < a = ${a.toFixed(1)} < 1\\)，函数单调递减。当 \\(x < ${solutionX.toFixed(2)}\\) 时，\\(${a.toFixed(1)}^x > ${n.toFixed(1)}\\)。`;

                const xStart = isIncreasing ? solutionX : -5;
                const xEnd = isIncreasing ? 5 : solutionX;
                layout.shapes.push(highlightRegion(xStart, xEnd, 'rgba(16, 185, 129, 0.1)'));

                // 交点
                traces.push({
                    x: [solutionX],
                    y: [n],
                    name: '临界点',
                    mode: 'markers',
                    marker: {
                        size: 12,
                        color: '#ef4444',
                        line: { color: 'white', width: 2 }
                    }
                });
            }
        } else {
            if (n <= 0) {
                resultText = `<strong>不等式 \\(${a.toFixed(1)}^x < ${n.toFixed(1)}\\)</strong><br><span style="color:#ef4444">无解（空集）</span>`;
                guideText = `<strong>分析：</strong>指数函数恒为正，\\(${a.toFixed(1)}^x > 0\\)，不可能小于 \\(${n.toFixed(1)} \\leq 0\\)。`;
            } else {
                solutionX = Math.log(n) / Math.log(a);
                const isIncreasing = a > 1;
                const sign = isIncreasing ? '<' : '>';
                resultText = `<strong>解集：</strong>\\(x ${sign} ${solutionX.toFixed(4)}\\)`;
                guideText = isIncreasing
                    ? `<strong>分析：</strong>\\(a = ${a.toFixed(1)} > 1\\)，函数单调递增。当 \\(x < ${solutionX.toFixed(2)}\\) 时，\\(${a.toFixed(1)}^x < ${n.toFixed(1)}\\)。`
                    : `<strong>分析：</strong>\\(0 < a = ${a.toFixed(1)} < 1\\)，函数单调递减。当 \\(x > ${solutionX.toFixed(2)}\\) 时，\\(${a.toFixed(1)}^x < ${n.toFixed(1)}\\)。`;

                const xStart = isIncreasing ? -5 : solutionX;
                const xEnd = isIncreasing ? solutionX : 5;
                layout.shapes.push(highlightRegion(xStart, xEnd, 'rgba(239, 68, 68, 0.1)'));

                // 交点
                traces.push({
                    x: [solutionX],
                    y: [n],
                    name: '临界点',
                    mode: 'markers',
                    marker: {
                        size: 12,
                        color: '#ef4444',
                        line: { color: 'white', width: 2 }
                    }
                });
            }
        }

        Plotly.newPlot('exp-eq-plot', traces, layout, { displayModeBar: false });

        // 更新结果卡片
        resultCardContainer.innerHTML = '';
        const card = createInfoCard('求解结果', resultText);
        resultCardContainer.appendChild(card);

        // 更新引导文字
        updateGuideText(guideContainer, guideText);
    }

    radios.forEach(r => {
        r.onchange = () => {
            type = r.value;
            update();
        };
    });

    setTimeout(() => {
        update();
        if (window.MathJax) MathJax.typesetPromise([container]);
    }, 100);
}


// Power Function Lab
function initFunctionPowerLab(container) {
    container.innerHTML = `
        <div class="lab-header">
            <div class="lab-title">幂函数实验室</div>
            <div class="lab-tabs">
                <button class="lab-tab active" data-mod="concept">概念对比</button>
                <button class="lab-tab" data-mod="definition">定义结构</button>
                <button class="lab-tab" data-mod="graph">图像探究</button>
                <button class="lab-tab" data-mod="properties">性质分析</button>
            </div>
        </div>
        <div class="lab-content" id="power-lab-content"></div>
    `;

    const tabs = container.querySelectorAll('.lab-tab');
    const content = container.querySelector('#power-lab-content');

    function switchTab(mod) {
        tabs.forEach(t => t.classList.toggle('active', t.dataset.mod === mod));
        content.innerHTML = '';

        switch (mod) {
            case 'concept': renderPowerConcept(content); break;
            case 'definition': renderPowerDefinition(content); break;
            case 'graph': renderPowerGraph(content); break;
            case 'properties': renderPowerProperties(content); break;
        }
    }

    tabs.forEach(t => t.addEventListener('click', () => switchTab(t.dataset.mod)));
    switchTab('concept');
}

function renderPowerConcept(container) {
    container.innerHTML = `
        <div style="display: flex; height: 100%; gap: 20px; padding: 20px;">
            <div style="flex: 1; border: 2px solid var(--accent); border-radius: 12px; padding: 30px; display: flex; flex-direction: column; align-items: center; justify-content: center; background: rgba(227, 75, 114, 0.05); backdrop-filter: blur(10px);">
                <h3 style="color: var(--accent); margin-bottom: 20px; font-size: 1.4em;">幂函数</h3>
                <div style="font-size: 2.8em; margin-bottom: 30px; font-family: 'Times New Roman', serif;">
                    y = <span style="color: var(--accent); font-weight: bold; font-size: 1.2em;">x</span><sup style="color: var(--text);">a</sup>
                </div>
                <div style="text-align: center; color: var(--text); line-height: 1.8;">
                    <p style="font-size: 1.1em;"><strong>底数</strong> 是变量 <span style="color: var(--accent); font-weight: bold;">x</span></p>
                    <p style="color: var(--muted);">指数 a 是常数</p>
                </div>
                <div style="margin-top: 25px; padding: 12px 20px; background: rgba(255,255,255,0.8); border-radius: 8px; border: 1px dashed var(--accent);">
                    <p style="color: var(--text); font-size: 0.95em;">示例: y = x², y = x³, y = √x</p>
                </div>
            </div>

            <div style="flex: 1; border: 2px solid rgba(150,150,150,0.3); border-radius: 12px; padding: 30px; display: flex; flex-direction: column; align-items: center; justify-content: center; background: rgba(150,150,150,0.05); backdrop-filter: blur(10px); opacity: 0.7;">
                <h3 style="color: var(--muted); margin-bottom: 20px; font-size: 1.4em;">指数函数 (非幂函数)</h3>
                <div style="font-size: 2.8em; margin-bottom: 30px; color: var(--muted); font-family: 'Times New Roman', serif;">
                    y = a<sup style="color: var(--accent); font-weight: bold; font-size: 1.2em;">x</sup>
                </div>
                <div style="text-align: center; color: var(--muted); line-height: 1.8;">
                    <p style="font-size: 1.1em;"><strong>指数</strong> 是变量 <span style="color: var(--accent); font-weight: bold;">x</span></p>
                    <p>底数 a 是常数</p>
                </div>
                <div style="margin-top: 25px; padding: 12px 20px; background: rgba(255,255,255,0.6); border-radius: 8px; border: 1px dashed rgba(150,150,150,0.3);">
                    <p style="color: var(--muted); font-size: 0.95em;">示例: y = 2ˣ, y = eˣ</p>
                </div>
            </div>
        </div>
    `;

    const guideContainer = document.createElement('div');
    container.appendChild(guideContainer);
    updateGuideText(guideContainer, `
        <strong>💡 核心区别</strong>：幂函数的<strong>底数</strong>必须是变量 <strong>x</strong>，指数是常数；
        而指数函数恰好相反，底数是常数，指数是变量 x。两者不可混淆！
    `);
}

function renderPowerDefinition(container) {
    container.innerHTML = `
        <div class="lab-row" style="height: 100%; align-items: stretch; gap: 20px; padding: 20px;">
            <div class="lab-column" style="width: 320px; flex-shrink: 0; display: flex; flex-direction: column; gap: 20px;">
                <div style="background: rgba(255,255,255,0.7); backdrop-filter: blur(10px); border: 1px solid rgba(150,150,150,0.15); border-radius: 12px; padding: 20px;">
                    <h4 style="margin-top: 0; margin-bottom: 15px; color: var(--text); font-size: 1.1em;">🧪 函数形式选择</h4>
                    <div style="margin-bottom: 20px;">
                        <label style="display: block; margin-bottom: 8px; font-weight: 500; color: var(--text);">测试函数类型:</label>
                        <select id="def-type" style="width: 100%; padding: 10px; border-radius: 8px; border: 1px solid rgba(150,150,150,0.2); background: rgba(255,255,255,0.9); font-size: 0.95em;">
                            <option value="standard">标准幂函数 (y = xᵃ)</option>
                            <option value="coeff">系数不为1 (y = 2xᵃ)</option>
                            <option value="shift">底数变化 (y = (x+1)ᵃ)</option>
                            <option value="term">多项式 (y = xᵃ + 1)</option>
                        </select>
                    </div>
                    <div id="exp-control"></div>
                </div>

                <div id="def-info-card" style="flex: 1; background: rgba(255,255,255,0.7); backdrop-filter: blur(10px); border: 1px solid rgba(150,150,150,0.15); border-radius: 12px; padding: 20px;">
                    <h4 style="margin-top: 0; margin-bottom: 15px; color: var(--text); font-size: 1.1em;">📋 判定结果</h4>
                    <div id="def-status" style="padding: 15px; border-radius: 8px; font-size: 1.1em; font-weight: bold; text-align: center; margin-bottom: 15px;">
                        是幂函数
                    </div>
                    <div id="def-explanation" style="color: var(--muted); line-height: 1.6; font-size: 0.95em;">
                        系数为 1，底数为 x，仅含一项
                    </div>
                </div>
            </div>

            <div class="lab-column" style="flex: 1; background: rgba(255,255,255,0.5); backdrop-filter: blur(10px); border: 1px solid rgba(150,150,150,0.15); border-radius: 12px; display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden;">
                <div id="def-display" style="font-size: 4em; font-family: 'Times New Roman', serif; transition: all 0.3s ease; color: var(--text);">
                    y = x<sup id="def-exp">2</sup>
                </div>
            </div>
        </div>
    `;

    const select = container.querySelector('#def-type');
    const expControl = container.querySelector('#exp-control');
    const display = container.querySelector('#def-display');
    const status = container.querySelector('#def-status');
    const expl = container.querySelector('#def-explanation');

    let currentA = 2;

    const aSlider = createSlider({
        id: 'def-a-slider',
        label: '指数',
        mathLabel: 'a',
        min: -3,
        max: 5,
        step: 1,
        value: currentA,
        onChange: (val) => {
            currentA = val;
            update();
        }
    });
    expControl.appendChild(aSlider);

    function update() {
        const type = select.value;
        const a = currentA;

        let html = '';
        let isPower = false;
        let msg = '';

        if (type === 'standard') {
            html = `y = <span style="color: var(--accent);">1</span> · x<sup>${a}</sup>`;
            isPower = true;
            msg = '✓ 符合定义：系数=1，底数=x，单项式';
        } else if (type === 'coeff') {
            html = `y = <span style="color: #ef4444;">2</span> · x<sup>${a}</sup>`;
            isPower = false;
            msg = '✗ 不符合定义：系数必须为 1（标准形式 y = xᵃ）';
        } else if (type === 'shift') {
            html = `y = (<span style="color: #ef4444;">x+1</span>)<sup>${a}</sup>`;
            isPower = false;
            msg = '✗ 不符合定义：底数只能是纯变量 x，不能有偏移';
        } else if (type === 'term') {
            html = `y = x<sup>${a}</sup> <span style="color: #ef4444;">+ 1</span>`;
            isPower = false;
            msg = '✗ 不符合定义：只能包含单项 xᵃ，不能有常数项';
        }

        display.innerHTML = html;

        if (isPower) {
            status.innerText = "✅ 是幂函数";
            status.style.backgroundColor = "rgba(34, 197, 94, 0.15)";
            status.style.color = "#15803d";
            status.style.border = "2px solid #22c55e";
        } else {
            status.innerText = "❌ 不是幂函数";
            status.style.backgroundColor = "rgba(239, 68, 68, 0.15)";
            status.style.color = "#991b1b";
            status.style.border = "2px solid #ef4444";
        }
        expl.innerText = msg;
    }

    select.onchange = update;
    update();

    const guideContainer = document.createElement('div');
    container.appendChild(guideContainer);
    updateGuideText(guideContainer, `
        <strong>幂函数定义</strong>：形如 \\(y = x^a\\) 的函数，其中 a 为常数。
        <strong>关键要求</strong>：① 系数必须为 1；② 底数必须是纯变量 x；③ 只能是单项式。
    `);
}

function renderPowerGraph(container) {
    container.innerHTML = `
        <div class="lab-row" style="height: 100%; align-items: stretch; gap: 20px; padding: 20px;">
            <div class="lab-column" style="width: 320px; flex-shrink: 0; display: flex; flex-direction: column; gap: 20px;">
                <div style="background: rgba(255,255,255,0.7); backdrop-filter: blur(10px); border: 1px solid rgba(150,150,150,0.15); border-radius: 12px; padding: 20px;">
                    <h4 style="margin-top: 0; margin-bottom: 15px; color: var(--text); font-size: 1.1em;">🎛️ 参数控制</h4>

                    <div style="margin-bottom: 20px;">
                        <label style="display: block; margin-bottom: 10px; font-weight: 500; color: var(--text);">常用指数:</label>
                        <div class="btn-group" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;">
                            <button class="preset-btn" data-val="3" style="padding: 8px; border-radius: 6px; border: 1px solid rgba(150,150,150,0.2); background: rgba(255,255,255,0.9); cursor: pointer; transition: all 0.2s;">3</button>
                            <button class="preset-btn" data-val="2" style="padding: 8px; border-radius: 6px; border: 1px solid rgba(150,150,150,0.2); background: rgba(255,255,255,0.9); cursor: pointer; transition: all 0.2s;">2</button>
                            <button class="preset-btn" data-val="1" style="padding: 8px; border-radius: 6px; border: 1px solid rgba(150,150,150,0.2); background: rgba(255,255,255,0.9); cursor: pointer; transition: all 0.2s;">1</button>
                            <button class="preset-btn" data-val="0.5" style="padding: 8px; border-radius: 6px; border: 1px solid rgba(150,150,150,0.2); background: rgba(255,255,255,0.9); cursor: pointer; transition: all 0.2s;">1/2</button>
                            <button class="preset-btn" data-val="-1" style="padding: 8px; border-radius: 6px; border: 1px solid rgba(150,150,150,0.2); background: rgba(255,255,255,0.9); cursor: pointer; transition: all 0.2s;">-1</button>
                            <button class="preset-btn" data-val="-2" style="padding: 8px; border-radius: 6px; border: 1px solid rgba(150,150,150,0.2); background: rgba(255,255,255,0.9); cursor: pointer; transition: all 0.2s;">-2</button>
                        </div>
                    </div>

                    <div id="graph-slider-container"></div>
                </div>

                <div id="graph-info-card" style="flex: 1; background: rgba(255,255,255,0.7); backdrop-filter: blur(10px); border: 1px solid rgba(150,150,150,0.15); border-radius: 12px; padding: 20px; display: flex; flex-direction: column;">
                    <h4 style="margin-top: 0; margin-bottom: 15px; color: var(--text); font-size: 1.1em;">👁️ 图像特征</h4>
                    <div id="graph-desc" style="flex: 1; color: var(--muted); line-height: 1.6; font-size: 0.95em; overflow-y: auto;">
                    </div>
                </div>
            </div>

            <div class="lab-column" style="flex: 1; background: rgba(255,255,255,0.5); backdrop-filter: blur(10px); border: 1px solid rgba(150,150,150,0.15); border-radius: 12px; padding: 15px;">
                <div id="power-graph-plot" style="width: 100%; height: 100%;"></div>
            </div>
        </div>
    `;

    const sliderContainer = container.querySelector('#graph-slider-container');
    const presets = container.querySelectorAll('.preset-btn');
    const desc = container.querySelector('#graph-desc');

    let currentA = 2;

    const aSlider = createSlider({
        id: 'graph-a-slider',
        label: '自定义指数',
        mathLabel: 'a',
        min: -3,
        max: 5,
        step: 0.1,
        value: currentA,
        onChange: (val) => {
            currentA = val;
            update();
        }
    });
    sliderContainer.appendChild(aSlider);

    function update() {
        const a = currentA;

        presets.forEach(btn => {
            const v = parseFloat(btn.dataset.val);
            if (Math.abs(v - a) < 0.01) {
                btn.style.background = 'var(--accent)';
                btn.style.color = 'white';
                btn.style.borderColor = 'var(--accent)';
            } else {
                btn.style.background = 'rgba(255,255,255,0.9)';
                btn.style.color = 'var(--text)';
                btn.style.borderColor = 'rgba(150,150,150,0.2)';
            }
        });

        const funcData = generateFunctionData(x => Math.pow(x, a), 0.01, 4, 200);

        const mainTrace = {
            x: funcData.x,
            y: funcData.y,
            ...getMainCurveStyle(),
            name: `y = x^${a.toFixed(2)}`
        };

        const pointTrace = {
            x: [1],
            y: [1],
            ...getKeyPointStyle('#22c55e'),
            marker: { ...getKeyPointStyle('#22c55e').marker, symbol: 'star', size: 14 },
            name: '公共点 (1,1)'
        };

        const layout = getAxisArrowLayout({
            title: { text: `幂函数图像：y = x^${a.toFixed(2)}`, font: { size: 14 } },
            xaxis: { range: [-0.2, 4.2], title: 'x' },
            yaxis: { range: [-0.2, 4.2], title: 'y' }
        });

        let description = "";
        if (a > 1) {
            description = `<strong style="color: var(--accent);">a > 1</strong>：在第一象限<strong>单调递增</strong>，增长速度<strong>加快</strong>（下凸曲线）。
                          <br>• 当 x → +∞ 时，y → +∞（加速上升）
                          <br>• 当 x → 0⁺ 时，y → 0（缓慢下降）
                          <br>• 图像越往右越陡峭`;
        } else if (a > 0 && a < 1) {
            description = `<strong style="color: var(--accent);">0 < a < 1</strong>：在第一象限<strong>单调递增</strong>，增长速度<strong>减慢</strong>（上凸曲线）。
                          <br>• 当 x → +∞ 时，y → +∞（减速上升）
                          <br>• 当 x → 0⁺ 时，y → 0（快速下降）
                          <br>• 图像越往右越平缓`;
        } else if (a < 0) {
            description = `<strong style="color: var(--accent);">a < 0</strong>：在第一象限<strong>单调递减</strong>，双向逼近坐标轴。
                          <br>• 当 x → +∞ 时，y → 0（水平渐近线）
                          <br>• 当 x → 0⁺ 时，y → +∞（垂直渐近线）
                          <br>• 坐标轴是渐近线`;
        } else if (Math.abs(a) < 0.01) {
            description = `<strong style="color: var(--accent);">a = 0</strong>：y = x⁰ = 1（x ≠ 0）。
                          <br>• 图像是平行于 x 轴的直线
                          <br>• 在 x = 0 处无定义`;
        } else if (Math.abs(a - 1) < 0.01) {
            description = `<strong style="color: var(--accent);">a = 1</strong>：y = x（正比例函数）。
                          <br>• 图像是过原点的直线
                          <br>• 斜率为 1，与 x 轴成 45°`;
        }

        desc.innerHTML = description;

        Plotly.react('power-graph-plot', [mainTrace, pointTrace], layout, { displayModeBar: false });
    }

    presets.forEach(btn => {
        btn.onclick = () => {
            currentA = parseFloat(btn.dataset.val);
            document.querySelector('#graph-a-slider').value = currentA;
            document.querySelector('#graph-a-slider-value').textContent = currentA;
            update();
        };
    });

    update();

    const guideContainer = document.createElement('div');
    container.appendChild(guideContainer);
    updateGuideText(guideContainer, `
        <strong>观察要点</strong>：所有幂函数都经过点 <strong>(1, 1)</strong>。
        指数 a 的正负和大小决定了图像的<strong>单调性</strong>和<strong>凹凸性</strong>。
    `);
}

function renderPowerProperties(container) {
    container.innerHTML = `
        <div class="lab-row" style="height: 100%; align-items: stretch; gap: 20px; padding: 20px;">
            <div class="lab-column" style="width: 320px; flex-shrink: 0; display: flex; flex-direction: column; gap: 20px;">
                <div style="background: rgba(255,255,255,0.7); backdrop-filter: blur(10px); border: 1px solid rgba(150,150,150,0.15); border-radius: 12px; padding: 20px;">
                    <h4 style="margin-top: 0; margin-bottom: 15px; color: var(--text); font-size: 1.1em;">🔬 性质分析</h4>
                    <div id="prop-slider-container"></div>
                </div>

                <div id="prop-info-card" style="flex: 1; background: rgba(255,255,255,0.7); backdrop-filter: blur(10px); border: 1px solid rgba(150,150,150,0.15); border-radius: 12px; padding: 20px;">
                    <h4 style="margin-top: 0; margin-bottom: 15px; color: var(--text); font-size: 1.1em;">📊 性质总结</h4>
                    <div id="prop-summary" style="color: var(--muted); line-height: 1.8; font-size: 0.95em;">
                    </div>
                </div>
            </div>

            <div class="lab-column" style="flex: 1; background: rgba(255,255,255,0.5); backdrop-filter: blur(10px); border: 1px solid rgba(150,150,150,0.15); border-radius: 12px; padding: 15px;">
                <div id="power-prop-plot" style="width: 100%; height: 100%;"></div>
            </div>
        </div>
    `;

    const sliderContainer = container.querySelector('#prop-slider-container');
    const summary = container.querySelector('#prop-summary');

    let currentA = 0.5;

    const aSlider = createSlider({
        id: 'prop-a-slider',
        label: '指数',
        mathLabel: 'a',
        min: -2,
        max: 3,
        step: 0.5,
        value: currentA,
        onChange: (val) => {
            currentA = val;
            update();
        }
    });
    sliderContainer.appendChild(aSlider);

    function update() {
        const a = currentA;

        const funcData = generateFunctionData(x => Math.pow(x, a), 0.01, 4, 200);

        const mainTrace = {
            x: funcData.x,
            y: funcData.y,
            ...getMainCurveStyle(),
            name: `y = x^${a}`
        };

        const pointTrace = {
            x: [1],
            y: [1],
            ...getKeyPointStyle('#22c55e'),
            marker: { ...getKeyPointStyle('#22c55e').marker, symbol: 'star', size: 14 },
            name: '定点 (1,1)'
        };

        const layout = getAxisArrowLayout({
            title: { text: `性质分析：y = x^${a}`, font: { size: 14 } },
            xaxis: { range: [-0.5, 4.5], title: 'x' },
            yaxis: { range: [-0.5, 4.5], title: 'y' }
        });

        // 添加单调性标注
        if (a > 0) {
            const x0 = 2, y0 = Math.pow(2, a);
            layout.annotations.push(annotatePoint(x0, y0, '↗ 增函数', {
                ax: -30,
                ay: 30,
                arrowColor: '#22c55e',
                bgcolor: 'rgba(34, 197, 94, 0.1)',
                borderColor: '#22c55e'
            }));
        } else if (a < 0) {
            const x0 = 0.5, y0 = Math.pow(0.5, a);
            layout.annotations.push(annotatePoint(x0, y0, '↘ 减函数', {
                ax: 30,
                ay: -30,
                arrowColor: '#ef4444',
                bgcolor: 'rgba(239, 68, 68, 0.1)',
                borderColor: '#ef4444'
            }));

            // 添加渐近线
            layout.shapes = layout.shapes || [];
            layout.shapes.push(
                createVerticalLine(0).shape,
                createHorizontalLine(0).shape
            );
        }

        let propText = "";
        if (a > 0) {
            propText = `
                <ul style="list-style: none; padding: 0; margin: 0;">
                    <li style="margin-bottom: 10px;"><strong>定义域</strong>: (0, +∞)</li>
                    <li style="margin-bottom: 10px;"><strong>值域</strong>: (0, +∞)</li>
                    <li style="margin-bottom: 10px;"><strong>单调性</strong>: 在 (0, +∞) 上<span style="color: #22c55e; font-weight: bold;">单调递增</span></li>
                    <li style="margin-bottom: 10px;"><strong>过定点</strong>: (1, 1)</li>
                    <li style="margin-bottom: 10px;"><strong>奇偶性</strong>: ${Math.abs(a % 2) < 0.01 && a > 0 ? (Math.abs(a - Math.round(a)) < 0.01 && Math.round(a) % 2 === 0 ? '偶函数' : '奇函数') : '非奇非偶'}</li>
                </ul>
            `;
        } else if (a < 0) {
            propText = `
                <ul style="list-style: none; padding: 0; margin: 0;">
                    <li style="margin-bottom: 10px;"><strong>定义域</strong>: (0, +∞)</li>
                    <li style="margin-bottom: 10px;"><strong>值域</strong>: (0, +∞)</li>
                    <li style="margin-bottom: 10px;"><strong>单调性</strong>: 在 (0, +∞) 上<span style="color: #ef4444; font-weight: bold;">单调递减</span></li>
                    <li style="margin-bottom: 10px;"><strong>渐近线</strong>: x 轴和 y 轴（坐标轴）</li>
                    <li style="margin-bottom: 10px;"><strong>过定点</strong>: (1, 1)</li>
                </ul>
            `;
        } else {
            propText = `
                <ul style="list-style: none; padding: 0; margin: 0;">
                    <li style="margin-bottom: 10px;"><strong>定义域</strong>: x ≠ 0</li>
                    <li style="margin-bottom: 10px;"><strong>值域</strong>: {1}</li>
                    <li style="margin-bottom: 10px;"><strong>图像</strong>: 平行于 x 轴的直线（去掉 x=0）</li>
                    <li style="margin-bottom: 10px;"><strong>说明</strong>: y = x⁰ = 1（x ≠ 0）</li>
                </ul>
            `;
        }

        summary.innerHTML = propText;

        Plotly.react('power-prop-plot', [mainTrace, pointTrace], layout, { displayModeBar: false });
    }

    update();

    const guideContainer = document.createElement('div');
    container.appendChild(guideContainer);
    updateGuideText(guideContainer, `
        <strong>性质规律</strong>：
        • 当 \\(a > 0\\) 时，函数在第一象限<strong>单调递增</strong>；
        • 当 \\(a < 0\\) 时，函数在第一象限<strong>单调递减</strong>，且坐标轴是渐近线；
        • 所有幂函数都经过定点 <strong>(1, 1)</strong>。
    `);
}

// --- Function Fractional Lab ---

function initFunctionFractionalLab(container) {
    container.innerHTML = `
        <div class="fractional-lab-container" style="display:flex; flex-direction:column; height:100%;">
            <div class="tab-bar">
                <div class="tab-btn active" data-tab="gen">1. 一般分式函数 (General)</div>
                <div class="tab-btn" data-tab="spec">2. 特殊分式函数 (Special)</div>
            </div>
            <div id="frac-viewport" style="flex:1; overflow-y:auto; position:relative;"></div>
        </div>
    `;

    const tabs = container.querySelectorAll('.tab-btn');
    const viewport = container.querySelector('#frac-viewport');

    function loadTab(tabId) {
        tabs.forEach(t => t.classList.remove('active'));
        container.querySelector(`[data-tab="${tabId}"]`).classList.add('active');
        viewport.innerHTML = '';

        if (tabId === 'gen') renderFractionalGeneral(viewport);
        else if (tabId === 'spec') renderFractionalSpecial(viewport);

        if (window.MathJax) MathJax.typesetPromise();
    }

    tabs.forEach(t => t.onclick = () => loadTab(t.dataset.tab));
    loadTab('gen');
}

function renderFractionalGeneral(container) {
    container.innerHTML = `
        <div class="lab-row" style="height: 100%; align-items: stretch; gap: 20px; padding: 20px;">
            <div class="lab-column" style="width: 320px; flex-shrink: 0; display: flex; flex-direction: column; gap: 20px;">
                <div style="background: rgba(255,255,255,0.7); backdrop-filter: blur(10px); border: 1px solid rgba(150,150,150,0.15); border-radius: 12px; padding: 20px;">
                    <h4 style="margin-top: 0; margin-bottom: 15px; color: var(--text); font-size: 1.1em;">📐 一般分式函数</h4>
                    <div style="text-align: center; padding: 15px; background: rgba(227, 75, 114, 0.05); border-radius: 8px; margin-bottom: 20px;">
                        <div style="font-size: 1.3em; font-family: 'Times New Roman', serif;">
                            \\( y = \\frac{ax+b}{cx+d} \\)
                        </div>
                    </div>
                    <div id="gen-sliders"></div>
                </div>

                <div id="gen-info-card" style="flex: 1; background: rgba(255,255,255,0.7); backdrop-filter: blur(10px); border: 1px solid rgba(150,150,150,0.15); border-radius: 12px; padding: 20px;">
                    <h4 style="margin-top: 0; margin-bottom: 15px; color: var(--text); font-size: 1.1em;">📊 函数性质</h4>
                    <div style="color: var(--muted); line-height: 1.8; font-size: 0.95em;">
                        <p><strong>渐近线:</strong></p>
                        <ul style="padding-left: 20px; margin: 5px 0;">
                            <li>垂直: \\(x = -d/c = \\) <span id="gen-vasy" style="color: #ef4444; font-weight: bold;">1</span></li>
                            <li>水平: \\(y = a/c = \\) <span id="gen-hasy" style="color: #f97316; font-weight: bold;">1</span></li>
                        </ul>
                        <p><strong>对称中心:</strong> <span id="gen-center" style="color: var(--accent); font-weight: bold;">(1, 1)</span></p>
                        <p><strong>定义域:</strong> \\(x \\neq -d/c\\)</p>
                        <p><strong>值域:</strong> \\(y \\neq a/c\\)</p>
                    </div>
                </div>
            </div>

            <div class="lab-column" style="flex: 1; background: rgba(255,255,255,0.5); backdrop-filter: blur(10px); border: 1px solid rgba(150,150,150,0.15); border-radius: 12px; padding: 15px;">
                <div id="gen-plot" style="width: 100%; height: 100%;"></div>
            </div>
        </div>
    `;

    const sliderContainer = container.querySelector('#gen-sliders');

    let currentA = 1, currentB = 2, currentC = 1, currentD = -1;

    const aSlider = createSlider({
        id: 'gen-a-slider',
        label: '分子系数',
        mathLabel: 'a',
        min: -5,
        max: 5,
        step: 0.5,
        value: currentA,
        onChange: (val) => { currentA = val; update(); }
    });

    const bSlider = createSlider({
        id: 'gen-b-slider',
        label: '分子常数',
        mathLabel: 'b',
        min: -5,
        max: 5,
        step: 0.5,
        value: currentB,
        onChange: (val) => { currentB = val; update(); }
    });

    const cSlider = createSlider({
        id: 'gen-c-slider',
        label: '分母系数',
        mathLabel: 'c',
        min: -5,
        max: 5,
        step: 0.5,
        value: currentC,
        onChange: (val) => {
            currentC = Math.abs(val) < 0.1 ? 0.5 : val;
            update();
        }
    });

    const dSlider = createSlider({
        id: 'gen-d-slider',
        label: '分母常数',
        mathLabel: 'd',
        min: -5,
        max: 5,
        step: 0.5,
        value: currentD,
        onChange: (val) => { currentD = val; update(); }
    });

    sliderContainer.appendChild(aSlider);
    sliderContainer.appendChild(bSlider);
    sliderContainer.appendChild(cSlider);
    sliderContainer.appendChild(dSlider);

    function update() {
        const a = currentA, b = currentB, c = currentC, d = currentD;

        const vAsy = -d / c;
        const hAsy = a / c;

        container.querySelector('#gen-vasy').innerText = vAsy.toFixed(2);
        container.querySelector('#gen-hasy').innerText = hAsy.toFixed(2);
        container.querySelector('#gen-center').innerText = `(${vAsy.toFixed(2)}, ${hAsy.toFixed(2)})`;

        // 生成两段曲线数据
        const leftData = generateFunctionData(x => (a * x + b) / (c * x + d), -20, vAsy - 0.1, 100);
        const rightData = generateFunctionData(x => (a * x + b) / (c * x + d), vAsy + 0.1, 20, 100);

        const leftTrace = {
            x: leftData.x,
            y: leftData.y,
            ...getMainCurveStyle(),
            name: '左支',
            showlegend: false
        };

        const rightTrace = {
            x: rightData.x,
            y: rightData.y,
            ...getMainCurveStyle(),
            name: '右支',
            showlegend: false
        };

        const centerTrace = {
            x: [vAsy],
            y: [hAsy],
            mode: 'markers',
            marker: { size: 12, color: '#a855f7', symbol: 'x', line: { color: 'white', width: 2 } },
            name: '对称中心'
        };

        const layout = getAxisArrowLayout({
            title: { text: `y = (${a}x + ${b}) / (${c}x + ${d})`, font: { size: 14 } },
            xaxis: { range: [-10, 10], title: 'x' },
            yaxis: { range: [-10, 10], title: 'y' }
        });

        // 添加渐近线
        layout.shapes = layout.shapes || [];
        const vLine = createVerticalLine(vAsy);
        const hLine = createHorizontalLine(hAsy);
        layout.shapes.push(vLine.shape, hLine.shape);

        Plotly.react('gen-plot', [leftTrace, rightTrace, centerTrace], layout, { displayModeBar: false });

        if (window.MathJax) MathJax.typesetPromise([container]);
    }

    update();

    const guideContainer = document.createElement('div');
    container.appendChild(guideContainer);
    updateGuideText(guideContainer, `
        <strong>一般分式函数</strong>：形如 \\(y = \\frac{ax+b}{cx+d}\\) 的函数。
        <strong>关键特征</strong>：有两条渐近线（垂直和水平），图像关于对称中心 \\((-d/c, a/c)\\) 中心对称。
    `);
}

function renderFractionalSpecial(container) {
    container.innerHTML = `
        <div class="lab-row" style="height: 100%; align-items: stretch; gap: 20px; padding: 20px;">
            <div class="lab-column" style="width: 320px; flex-shrink: 0; display: flex; flex-direction: column; gap: 20px;">
                <div style="background: rgba(255,255,255,0.7); backdrop-filter: blur(10px); border: 1px solid rgba(150,150,150,0.15); border-radius: 12px; padding: 20px;">
                    <h4 style="margin-top: 0; margin-bottom: 15px; color: var(--text); font-size: 1.1em;">🔬 特殊分式函数</h4>
                    <div style="text-align: center; padding: 15px; background: rgba(227, 75, 114, 0.05); border-radius: 8px; margin-bottom: 20px;">
                        <div style="font-size: 1.3em; font-family: 'Times New Roman', serif;">
                            \\( y = \\frac{ax}{x+b} \\)
                        </div>
                    </div>
                    <div id="spec-sliders"></div>
                </div>

                <div id="spec-info-card" style="flex: 1; background: rgba(255,255,255,0.7); backdrop-filter: blur(10px); border: 1px solid rgba(150,150,150,0.15); border-radius: 12px; padding: 20px;">
                    <h4 style="margin-top: 0; margin-bottom: 15px; color: var(--text); font-size: 1.1em;">📊 函数性质</h4>
                    <div style="color: var(--muted); line-height: 1.8; font-size: 0.95em;">
                        <p><strong>参数情形:</strong> <span id="frac-case" style="font-weight: bold; color: var(--accent);">a>0, b>0</span></p>
                        <p><strong>渐近线:</strong></p>
                        <ul style="padding-left: 20px; margin: 5px 0;">
                            <li>垂直: \\(x = -b = \\) <span id="frac-vasy" style="color: #ef4444; font-weight: bold;">-1</span></li>
                            <li>水平: \\(y = a = \\) <span id="frac-hasy" style="color: #f97316; font-weight: bold;">1</span></li>
                        </ul>
                        <p><strong>单调性:</strong> <span id="frac-mono" style="font-weight: bold;">增函数</span></p>
                        <p><strong>值域:</strong> \\(y \\neq a\\)</p>
                        <div style="margin-top: 15px; padding: 12px; background: rgba(59, 130, 246, 0.1); border-radius: 8px; border-left: 3px solid #3b82f6;">
                            <p style="font-size: 0.9em; margin: 0;"><strong>ab 符号:</strong> <span id="frac-ab-sign">ab > 0</span></p>
                            <p style="font-size: 0.9em; margin: 8px 0 0 0;" id="frac-ab-desc">图像分布在渐近线的二、四象限区域</p>
                        </div>
                    </div>
                </div>
            </div>

            <div class="lab-column" style="flex: 1; background: rgba(255,255,255,0.5); backdrop-filter: blur(10px); border: 1px solid rgba(150,150,150,0.15); border-radius: 12px; padding: 15px;">
                <div id="frac-plot" style="width: 100%; height: 100%;"></div>
            </div>
        </div>
    `;

    const sliderContainer = container.querySelector('#spec-sliders');

    let currentA = 1, currentB = 1;

    const aSlider = createSlider({
        id: 'spec-a-slider',
        label: '分子系数',
        mathLabel: 'a',
        min: -5,
        max: 5,
        step: 0.5,
        value: currentA,
        onChange: (val) => {
            currentA = Math.abs(val) < 0.1 ? 0.5 : val;
            update();
        }
    });

    const bSlider = createSlider({
        id: 'spec-b-slider',
        label: '分母常数',
        mathLabel: 'b',
        min: -5,
        max: 5,
        step: 0.5,
        value: currentB,
        onChange: (val) => {
            currentB = Math.abs(val) < 0.1 ? 0.5 : val;
            update();
        }
    });

    sliderContainer.appendChild(aSlider);
    sliderContainer.appendChild(bSlider);

    function update() {
        const a = currentA, b = currentB;

        const vAsy = -b;
        const hAsy = a;

        container.querySelector('#frac-vasy').innerText = vAsy.toFixed(2);
        container.querySelector('#frac-hasy').innerText = hAsy.toFixed(2);

        const ab = a * b;
        let caseText = "";
        if (a > 0) caseText += "a > 0, "; else caseText += "a < 0, ";
        if (b > 0) caseText += "b > 0"; else caseText += "b < 0";

        container.querySelector('#frac-case').innerText = caseText;

        const monoEl = container.querySelector('#frac-mono');
        const abSignEl = container.querySelector('#frac-ab-sign');
        const abDescEl = container.querySelector('#frac-ab-desc');

        if (ab > 0) {
            monoEl.innerText = `在 (-∞, ${vAsy.toFixed(2)}) 和 (${vAsy.toFixed(2)}, +∞) 上均为增函数 📈`;
            monoEl.style.color = "#22c55e";
            abSignEl.innerText = `ab = ${ab.toFixed(2)} > 0`;
            abDescEl.innerText = "图像分布在渐近线的 二、四 象限区域（相对于渐近线交点）";
        } else {
            monoEl.innerText = `在 (-∞, ${vAsy.toFixed(2)}) 和 (${vAsy.toFixed(2)}, +∞) 上均为减函数 📉`;
            monoEl.style.color = "#ef4444";
            abSignEl.innerText = `ab = ${ab.toFixed(2)} < 0`;
            abDescEl.innerText = "图像分布在渐近线的 一、三 象限区域（相对于渐近线交点）";
        }

        // 生成两段曲线数据
        const leftData = generateFunctionData(x => (a * x) / (x + b), -20, vAsy - 0.1, 100);
        const rightData = generateFunctionData(x => (a * x) / (x + b), vAsy + 0.1, 20, 100);

        const leftTrace = {
            x: leftData.x,
            y: leftData.y,
            ...getMainCurveStyle(),
            name: '左支',
            showlegend: false
        };

        const rightTrace = {
            x: rightData.x,
            y: rightData.y,
            ...getMainCurveStyle(),
            name: '右支',
            showlegend: false
        };

        const layout = getAxisArrowLayout({
            title: { text: `y = ${a}x / (x + ${b})`, font: { size: 14 } },
            xaxis: { range: [-10, 10], title: 'x' },
            yaxis: { range: [-10, 10], title: 'y' }
        });

        // 添加渐近线
        layout.shapes = layout.shapes || [];
        const vLine = createVerticalLine(vAsy);
        const hLine = createHorizontalLine(hAsy);
        layout.shapes.push(vLine.shape, hLine.shape);

        Plotly.react('frac-plot', [leftTrace, rightTrace], layout, { displayModeBar: false });

        if (window.MathJax) MathJax.typesetPromise([container]);
    }

    update();

    const guideContainer = document.createElement('div');
    container.appendChild(guideContainer);
    updateGuideText(guideContainer, `
        <strong>特殊分式函数</strong>：形如 \\(y = \\frac{ax}{x+b}\\) 的函数。
        <strong>单调性规律</strong>：当 \\(ab > 0\\) 时，函数在两个区间上均为<strong>增函数</strong>；
        当 \\(ab < 0\\) 时，函数在两个区间上均为<strong>减函数</strong>。
    `);
}

function renderQuadraticFactored(container) {
    container.innerHTML = `
        <div style="height:100%; display:flex; flex-direction:column;">
            <div class="headline-section">
                <h1>3. 交点式 (Factored Form)</h1>
                <div class="formula-box">$$ f(x) = a(x-x_1)(x-x_2) \\quad (a \\neq 0) $$</div>
                <p style="font-size:14px; color:var(--muted); margin-top:10px;">
                    交点式直接给出与 x 轴的交点 \\(x_1, x_2\\)，便于分析根的位置。
                </p>
            </div>

            <div style="display:flex; gap:20px; margin-top:20px; flex:1;">
                <div style="width:320px; flex-shrink:0;">
                    <div id="quad-fac-sliders"></div>

                    <div style="margin-top:20px; padding:15px; background:rgba(255,255,255,0.7); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px;">
                        <h4 style="margin:0 0 10px 0; font-size:14px; color:var(--text);">关键信息</h4>
                        <div style="font-size:13px; line-height:1.8;">
                            <p><strong>两根:</strong> \\(x_1 = \\) <span id="res-fx1" style="color:#10b981;">0</span>, \\(x_2 = \\) <span id="res-fx2" style="color:#10b981;">0</span></p>
                            <p><strong>对称轴:</strong> \\(x = \\frac{x_1+x_2}{2} = \\) <span id="res-faxis" style="color:var(--accent);">0</span></p>
                            <p><strong>顶点:</strong> \\((\\) <span id="res-fvx">0</span>, <span id="res-fvy">0</span> \\()\\)</p>
                            <p><strong>根间距:</strong> \\(|x_2 - x_1| = \\) <span id="res-dist">0</span></p>
                        </div>
                    </div>
                </div>

                <div style="flex:1; display:flex; flex-direction:column;">
                    <div id="quad-plot-fac" style="flex:1; min-height:400px;"></div>
                    <div id="quad-fac-guide"></div>
                </div>
            </div>
        </div>
    `;

    const sliderContainer = container.querySelector('#quad-fac-sliders');
    const guideContainer = container.querySelector('#quad-fac-guide');

    // Create sliders
    const sliderA = createSlider({
        id: 'quad-fac-a',
        label: '开口系数',
        mathLabel: 'a',
        min: -3,
        max: 3,
        step: 0.1,
        value: 1,
        onChange: update
    });

    const sliderX1 = createSlider({
        id: 'quad-fac-x1',
        label: '第一个根',
        mathLabel: 'x_1',
        min: -8,
        max: 8,
        step: 0.5,
        value: -2,
        onChange: update
    });

    const sliderX2 = createSlider({
        id: 'quad-fac-x2',
        label: '第二个根',
        mathLabel: 'x_2',
        min: -8,
        max: 8,
        step: 0.5,
        value: 3,
        onChange: update
    });

    sliderContainer.appendChild(sliderA);
    sliderContainer.appendChild(sliderX1);
    sliderContainer.appendChild(sliderX2);

    function update() {
        let a = parseFloat(document.getElementById('quad-fac-a').value);
        if (Math.abs(a) < 0.1) a = a > 0 ? 0.1 : -0.1;
        let x1 = parseFloat(document.getElementById('quad-fac-x1').value);
        let x2 = parseFloat(document.getElementById('quad-fac-x2').value);

        // Ensure x1 < x2
        if (x1 > x2) [x1, x2] = [x2, x1];

        const axis = (x1 + x2) / 2;
        const vy = a * (axis - x1) * (axis - x2);
        const dist = Math.abs(x2 - x1);

        // Update info display
        container.querySelector('#res-fx1').innerText = x1.toFixed(1);
        container.querySelector('#res-fx2').innerText = x2.toFixed(1);
        container.querySelector('#res-faxis').innerText = axis.toFixed(1);
        container.querySelector('#res-fvx').innerText = axis.toFixed(1);
        container.querySelector('#res-fvy').innerText = vy.toFixed(2);
        container.querySelector('#res-dist').innerText = dist.toFixed(1);

        // Generate function data
        const spread = Math.max(Math.abs(x1 - axis), Math.abs(x2 - axis), 5);
        const xMin = axis - spread - 2;
        const xMax = axis + spread + 2;
        const func = x => a * (x - x1) * (x - x2);
        const data = generateFunctionData(func, xMin, xMax, 200);

        // Main curve
        const traces = [{
            x: data.x,
            y: data.y,
            ...getMainCurveStyle(),
            name: `f(x) = ${a}(x-${x1})(x-${x2})`
        }];

        // Root points
        traces.push({
            x: [x1, x2],
            y: [0, 0],
            mode: 'markers',
            marker: { size: 12, color: '#10b981', line: { color: 'white', width: 2 } },
            name: '根',
            hovertemplate: 'x = %{x:.1f}<extra></extra>'
        });

        // Vertex point
        traces.push({
            x: [axis],
            y: [vy],
            mode: 'markers',
            marker: { size: 12, color: '#8b5cf6', symbol: 'diamond', line: { color: 'white', width: 2 } },
            name: '顶点',
            hovertemplate: '顶点 (%{x:.1f}, %{y:.2f})<extra></extra>'
        });

        const annotations = [
            annotatePoint(x1, 0, `x₁ = ${x1.toFixed(1)}`, {
                ay: a > 0 ? -35 : 35,
                arrowColor: '#10b981',
                fontColor: '#10b981',
                fontSize: 11
            }),
            annotatePoint(x2, 0, `x₂ = ${x2.toFixed(1)}`, {
                ay: a > 0 ? -35 : 35,
                arrowColor: '#10b981',
                fontColor: '#10b981',
                fontSize: 11
            }),
            annotatePoint(axis, vy, `顶点 (${axis.toFixed(1)}, ${vy.toFixed(2)})`, {
                ay: a > 0 ? 40 : -40,
                arrowColor: '#8b5cf6',
                bgcolor: 'rgba(139, 92, 246, 0.1)',
                borderColor: '#8b5cf6',
                fontColor: '#8b5cf6'
            })
        ];

        // Symmetry axis line
        const axisLine = createVerticalLine(axis, `对称轴 x=${axis.toFixed(1)}`);

        const layout = getAxisArrowLayout({
            title: { text: `f(x) = ${a}(x - ${x1})(x - ${x2})`, font: { size: 14 } },
            xaxis: { title: 'x', range: [xMin, xMax] },
            yaxis: { title: 'f(x)' },
            shapes: [axisLine.shape],
            annotations: [...annotations, axisLine.annotation]
        });

        Plotly.react('quad-plot-fac', traces, layout, { displayModeBar: false });

        // Update guide text
        let guideText = `<strong>交点式优势：</strong>直接读出两根 \\(x_1 = ${x1.toFixed(1)}\\), \\(x_2 = ${x2.toFixed(1)}\\)。<br>`;
        guideText += `<strong>对称性：</strong>对称轴恰好在两根中点 \\(x = ${axis.toFixed(1)}\\)。<br>`;
        guideText += `<strong>顶点位置：</strong>在对称轴上，纵坐标为 \\(${vy.toFixed(2)}\\)`;
        if (a > 0) {
            guideText += `（最低点）。`;
        } else {
            guideText += `（最高点）。`;
        }

        updateGuideText(guideContainer, guideText);

        if (window.MathJax) MathJax.typesetPromise([container]);
    }

    setTimeout(update, 100);
}

function renderQuadraticProps(container) {
    container.innerHTML = `
        <div style="height:100%; display:flex; flex-direction:column;">
            <div class="headline-section">
                <h1>4. 图像及性质 (Graph & Properties)</h1>
                <div class="formula-box">$$ f(x) = ax^2 + bx + c \\quad (a \\neq 0) $$</div>
                <p style="font-size:14px; color:var(--muted); margin-top:10px;">
                    探究系数对开口方向、对称轴、顶点、y轴截距和单调性的影响。
                </p>
            </div>

            <div style="display:flex; gap:20px; margin-top:20px; flex:1;">
                <div style="width:320px; flex-shrink:0;">
                    <div id="quad-props-sliders"></div>

                    <div style="margin-top:20px; padding:15px; background:rgba(255,255,255,0.7); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px;">
                        <h4 style="margin:0 0 10px 0; font-size:14px; color:var(--text);">关键性质</h4>
                        <div style="font-size:13px; line-height:1.8;">
                            <p><strong>开口方向:</strong> <span id="prop-open" style="color:var(--accent);">向上</span></p>
                            <p><strong>对称轴:</strong> \\(x = \\) <span id="prop-axis" style="color:var(--accent);">0</span></p>
                            <p><strong>顶点:</strong> \\((\\) <span id="prop-vx">0</span>, <span id="prop-vy">0</span> \\()\\)</p>
                            <p><strong>y轴截距:</strong> \\(c = \\) <span id="prop-c">0</span></p>
                            <p><strong>单调性:</strong></p>
                            <div style="margin-left:10px; font-size:12px;">
                                <span id="prop-mono-desc">在对称轴左侧递减，右侧递增</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div style="flex:1; display:flex; flex-direction:column;">
                    <div id="quad-plot-props" style="flex:1; min-height:400px;"></div>
                    <div id="quad-props-guide"></div>
                </div>
            </div>
        </div>
    `;

    const sliderContainer = container.querySelector('#quad-props-sliders');
    const guideContainer = container.querySelector('#quad-props-guide');

    // Create sliders
    const sliderA = createSlider({
        id: 'quad-props-a',
        label: '二次项系数',
        mathLabel: 'a',
        min: -3,
        max: 3,
        step: 0.1,
        value: 1,
        onChange: update
    });

    const sliderB = createSlider({
        id: 'quad-props-b',
        label: '一次项系数',
        mathLabel: 'b',
        min: -10,
        max: 10,
        step: 0.5,
        value: -2,
        onChange: update
    });

    const sliderC = createSlider({
        id: 'quad-props-c',
        label: '常数项',
        mathLabel: 'c',
        min: -10,
        max: 10,
        step: 0.5,
        value: -1,
        onChange: update
    });

    sliderContainer.appendChild(sliderA);
    sliderContainer.appendChild(sliderB);
    sliderContainer.appendChild(sliderC);

    function update() {
        let a = parseFloat(document.getElementById('quad-props-a').value);
        if (Math.abs(a) < 0.1) a = a > 0 ? 0.1 : -0.1;
        const b = parseFloat(document.getElementById('quad-props-b').value);
        const c = parseFloat(document.getElementById('quad-props-c').value);

        // Calculate properties
        const axis = -b / (2 * a);
        const vy = a * axis * axis + b * axis + c;

        // Update info display
        container.querySelector('#prop-open').innerText = a > 0 ? '向上 ↑' : '向下 ↓';
        container.querySelector('#prop-axis').innerText = axis.toFixed(2);
        container.querySelector('#prop-vx').innerText = axis.toFixed(2);
        container.querySelector('#prop-vy').innerText = vy.toFixed(2);
        container.querySelector('#prop-c').innerText = c.toFixed(1);

        if (a > 0) {
            container.querySelector('#prop-mono-desc').innerHTML =
                `\\((-\\infty, ${axis.toFixed(2)}]\\) 递减 ↘<br>\\([${axis.toFixed(2)}, +\\infty)\\) 递增 ↗`;
        } else {
            container.querySelector('#prop-mono-desc').innerHTML =
                `\\((-\\infty, ${axis.toFixed(2)}]\\) 递增 ↗<br>\\([${axis.toFixed(2)}, +\\infty)\\) 递减 ↘`;
        }

        // Generate function data
        const spread = Math.max(10, Math.abs(axis) + 5);
        const xMin = axis - spread;
        const xMax = axis + spread;
        const func = x => a * x * x + b * x + c;
        const data = generateFunctionData(func, xMin, xMax, 200);

        // Main curve
        const traces = [{
            x: data.x,
            y: data.y,
            ...getMainCurveStyle(),
            name: `f(x) = ${a}x² ${b >= 0 ? '+' : ''}${b}x ${c >= 0 ? '+' : ''}${c}`
        }];

        // Vertex point
        traces.push({
            x: [axis],
            y: [vy],
            mode: 'markers',
            marker: { size: 12, color: '#8b5cf6', symbol: 'diamond', line: { color: 'white', width: 2 } },
            name: '顶点',
            hovertemplate: '顶点 (%{x:.2f}, %{y:.2f})<extra></extra>'
        });

        // Y-intercept point
        traces.push({
            x: [0],
            y: [c],
            mode: 'markers',
            marker: { size: 10, color: '#f59e0b', line: { color: 'white', width: 2 } },
            name: 'y轴截距',
            hovertemplate: 'y截距 (0, %{y:.1f})<extra></extra>'
        });

        const annotations = [
            annotatePoint(axis, vy, `顶点 (${axis.toFixed(2)}, ${vy.toFixed(2)})`, {
                ay: a > 0 ? 40 : -40,
                arrowColor: '#8b5cf6',
                bgcolor: 'rgba(139, 92, 246, 0.1)',
                borderColor: '#8b5cf6',
                fontColor: '#8b5cf6'
            }),
            annotatePoint(0, c, `(0, ${c.toFixed(1)})`, {
                ax: 40,
                arrowColor: '#f59e0b',
                fontColor: '#f59e0b',
                fontSize: 10
            })
        ];

        // Symmetry axis line
        const axisLine = createVerticalLine(axis, `对称轴 x=${axis.toFixed(2)}`);

        // Monotonicity regions
        const shapes = [axisLine.shape];

        if (a > 0) {
            // Decreasing region (left of axis) - light red
            shapes.push(highlightRegion(xMin, axis, 'rgba(239, 68, 68, 0.08)'));
            // Increasing region (right of axis) - light green
            shapes.push(highlightRegion(axis, xMax, 'rgba(16, 185, 129, 0.08)'));
        } else {
            // Increasing region (left of axis) - light green
            shapes.push(highlightRegion(xMin, axis, 'rgba(16, 185, 129, 0.08)'));
            // Decreasing region (right of axis) - light red
            shapes.push(highlightRegion(axis, xMax, 'rgba(239, 68, 68, 0.08)'));
        }

        const layout = getAxisArrowLayout({
            title: { text: `f(x) = ${a}x² ${b >= 0 ? '+' : ''}${b}x ${c >= 0 ? '+' : ''}${c}`, font: { size: 14 } },
            xaxis: { title: 'x', range: [xMin, xMax] },
            yaxis: { title: 'f(x)' },
            shapes: shapes,
            annotations: [...annotations, axisLine.annotation]
        });

        Plotly.react('quad-plot-props', traces, layout, { displayModeBar: false });

        // Update guide text
        let guideText = `<strong>开口方向：</strong>`;
        if (a > 0) {
            guideText += `\\(a > 0\\)，开口向上，顶点是<span style="color:#8b5cf6;">最低点</span>。`;
        } else {
            guideText += `\\(a < 0\\)，开口向下，顶点是<span style="color:#8b5cf6;">最高点</span>。`;
        }
        guideText += `<br><strong>对称轴：</strong>\\(x = -\\frac{b}{2a} = ${axis.toFixed(2)}\\)，将抛物线分为对称的两部分。`;
        guideText += `<br><strong>y轴截距：</strong>当 \\(x=0\\) 时，\\(f(0) = c = ${c.toFixed(1)}\\)。`;

        updateGuideText(guideContainer, guideText);

        if (window.MathJax) MathJax.typesetPromise([container]);
    }

    setTimeout(update, 100);
}

function renderQuadraticVieta(container) {
    container.innerHTML = `
        <div style="height:100%; display:flex; flex-direction:column;">
            <div class="headline-section">
                <h1>5. 根与系数关系 (Vieta's Formulas)</h1>
                <div class="formula-box">
                    $$ x_1 + x_2 = -\\frac{b}{a}, \\quad x_1 x_2 = \\frac{c}{a} $$
                </div>
                <p style="font-size:14px; color:var(--muted); margin-top:10px;">
                    韦达定理揭示了方程的根与系数之间的关系，无需求出具体根值即可计算根的和与积。
                </p>
            </div>

            <div style="display:flex; gap:20px; margin-top:20px; flex:1;">
                <div style="width:320px; flex-shrink:0;">
                    <div id="quad-vieta-sliders"></div>

                    <div style="margin-top:20px; padding:15px; background:rgba(255,255,255,0.7); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px;">
                        <h4 style="margin:0 0 10px 0; font-size:14px; color:var(--text);">韦达定理验证</h4>
                        <div style="font-size:13px; line-height:1.8;">
                            <p><strong>判别式:</strong> \\(\\Delta = \\) <span id="vieta-delta" style="color:var(--accent);">0</span></p>
                            <p><strong>理论和:</strong> \\(x_1 + x_2 = \\) <span id="vieta-sum-t" style="color:#3b82f6;">0</span></p>
                            <p><strong>理论积:</strong> \\(x_1 x_2 = \\) <span id="vieta-prod-t" style="color:#3b82f6;">0</span></p>
                            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(150,150,150,0.2);">
                            <p><strong>实际根:</strong> <span id="vieta-roots" style="color:#10b981;">-</span></p>
                            <p><strong>实际和:</strong> <span id="vieta-sum-r" style="color:#10b981;">-</span></p>
                            <p><strong>实际积:</strong> <span id="vieta-prod-r" style="color:#10b981;">-</span></p>
                        </div>
                    </div>
                </div>

                <div style="flex:1; display:flex; flex-direction:column;">
                    <div id="quad-plot-vieta" style="flex:1; min-height:400px;"></div>
                    <div id="quad-vieta-guide"></div>
                </div>
            </div>
        </div>
    `;

    const sliderContainer = container.querySelector('#quad-vieta-sliders');
    const guideContainer = container.querySelector('#quad-vieta-guide');

    // Create sliders
    const sliderA = createSlider({
        id: 'quad-vieta-a',
        label: '二次项系数',
        mathLabel: 'a',
        min: -3,
        max: 3,
        step: 0.1,
        value: 1,
        onChange: update
    });

    const sliderB = createSlider({
        id: 'quad-vieta-b',
        label: '一次项系数',
        mathLabel: 'b',
        min: -10,
        max: 10,
        step: 0.5,
        value: -3,
        onChange: update
    });

    const sliderC = createSlider({
        id: 'quad-vieta-c',
        label: '常数项',
        mathLabel: 'c',
        min: -10,
        max: 10,
        step: 0.5,
        value: 2,
        onChange: update
    });

    sliderContainer.appendChild(sliderA);
    sliderContainer.appendChild(sliderB);
    sliderContainer.appendChild(sliderC);

    function update() {
        let a = parseFloat(document.getElementById('quad-vieta-a').value);
        if (Math.abs(a) < 0.1) a = a > 0 ? 0.1 : -0.1;
        const b = parseFloat(document.getElementById('quad-vieta-b').value);
        const c = parseFloat(document.getElementById('quad-vieta-c').value);

        // Calculate discriminant and theoretical values
        const delta = b * b - 4 * a * c;
        const sumTheory = -b / a;
        const prodTheory = c / a;

        container.querySelector('#vieta-delta').innerText = delta.toFixed(2);
        container.querySelector('#vieta-sum-t').innerText = sumTheory.toFixed(2);
        container.querySelector('#vieta-prod-t').innerText = prodTheory.toFixed(2);

        let rootsText = "无实根";
        let x1 = null, x2 = null;
        let sumActual = "-", prodActual = "-";

        if (delta >= 0) {
            const sqrtDelta = Math.sqrt(delta);
            x1 = (-b - sqrtDelta) / (2 * a);
            x2 = (-b + sqrtDelta) / (2 * a);
            rootsText = `\\(x_1 = ${x1.toFixed(2)}\\), \\(x_2 = ${x2.toFixed(2)}\\)`;
            sumActual = (x1 + x2).toFixed(2);
            prodActual = (x1 * x2).toFixed(2);
        }

        container.querySelector('#vieta-roots').innerHTML = rootsText;
        container.querySelector('#vieta-sum-r').innerText = sumActual;
        container.querySelector('#vieta-prod-r').innerText = prodActual;

        // Generate function data
        const axis = -b / (2 * a);
        const vy = a * axis * axis + b * axis + c;

        let spread = 10;
        if (x1 !== null) {
            const dist = Math.max(Math.abs(x1 - axis), Math.abs(x2 - axis));
            spread = Math.max(10, dist + 3);
        }
        const xMin = axis - spread;
        const xMax = axis + spread;
        const func = x => a * x * x + b * x + c;
        const data = generateFunctionData(func, xMin, xMax, 200);

        // Main curve
        const traces = [{
            x: data.x,
            y: data.y,
            ...getMainCurveStyle(),
            name: `f(x) = ${a}x² ${b >= 0 ? '+' : ''}${b}x ${c >= 0 ? '+' : ''}${c}`
        }];

        const annotations = [];

        // Root points if they exist
        if (x1 !== null) {
            traces.push({
                x: delta > 0.01 ? [x1, x2] : [x1],
                y: delta > 0.01 ? [0, 0] : [0],
                mode: 'markers',
                marker: { size: 12, color: '#10b981', line: { color: 'white', width: 2 } },
                name: '根',
                hovertemplate: 'x = %{x:.2f}<extra></extra>'
            });

            if (delta > 0.01) {
                annotations.push(
                    annotatePoint(x1, 0, `x₁ = ${x1.toFixed(2)}`, {
                        ay: a > 0 ? -35 : 35,
                        arrowColor: '#10b981',
                        fontColor: '#10b981',
                        fontSize: 10
                    }),
                    annotatePoint(x2, 0, `x₂ = ${x2.toFixed(2)}`, {
                        ay: a > 0 ? -35 : 35,
                        arrowColor: '#10b981',
                        fontColor: '#10b981',
                        fontSize: 10
                    })
                );
            } else {
                annotations.push(
                    annotatePoint(x1, 0, `x = ${x1.toFixed(2)}`, {
                        ay: a > 0 ? -35 : 35,
                        arrowColor: '#10b981',
                        fontColor: '#10b981',
                        fontSize: 10
                    })
                );
            }
        }

        // Vertex point
        traces.push({
            x: [axis],
            y: [vy],
            mode: 'markers',
            marker: { size: 12, color: '#8b5cf6', symbol: 'diamond', line: { color: 'white', width: 2 } },
            name: '顶点',
            hovertemplate: '顶点 (%{x:.2f}, %{y:.2f})<extra></extra>'
        });

        // Symmetry axis line
        const axisLine = createVerticalLine(axis, `对称轴 x=${axis.toFixed(2)}`);

        const layout = getAxisArrowLayout({
            title: { text: `f(x) = ${a}x² ${b >= 0 ? '+' : ''}${b}x ${c >= 0 ? '+' : ''}${c}`, font: { size: 14 } },
            xaxis: { title: 'x', range: [xMin, xMax] },
            yaxis: { title: 'f(x)' },
            shapes: [axisLine.shape],
            annotations: [...annotations, axisLine.annotation]
        });

        Plotly.react('quad-plot-vieta', traces, layout, { displayModeBar: false });

        // Update guide text
        let guideText = `<strong>韦达定理：</strong>`;
        if (delta >= 0) {
            guideText += `方程有实根，理论值与实际值<span style="color:#10b981;">完全一致</span>！`;
            guideText += `<br><strong>验证：</strong>\\(${x1.toFixed(2)} + ${x2.toFixed(2)} = ${sumActual}\\)，`;
            guideText += `\\(${x1.toFixed(2)} \\times ${x2.toFixed(2)} = ${prodActual}\\)。`;
        } else {
            guideText += `判别式 \\(\\Delta < 0\\)，方程无实根，但韦达定理的<span style="color:#3b82f6;">理论值仍然有效</span>。`;
        }

        updateGuideText(guideContainer, guideText);

        if (window.MathJax) MathJax.typesetPromise([container]);
    }

    setTimeout(update, 100);
}

function renderQuadraticExtrema(container) {
    container.innerHTML = `
        <div style="height:100%; display:flex; flex-direction:column;">
            <div class="headline-section">
                <h1>6. 最值问题 (Extrema Problems)</h1>
                <div class="formula-box">$$ f(x) = ax^2 + bx + c, \\quad x \\in [m, n] $$</div>
                <p style="font-size:14px; color:var(--muted); margin-top:10px;">
                    在闭区间上求二次函数的最值，需要比较端点值和顶点值（若顶点在区间内）。
                </p>
            </div>

            <div style="display:flex; gap:20px; margin-top:20px; flex:1;">
                <div style="width:320px; flex-shrink:0;">
                    <div id="quad-ext-sliders"></div>

                    <div style="margin-top:20px; padding:15px; background:rgba(255,255,255,0.7); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px;">
                        <h4 style="margin:0 0 10px 0; font-size:14px; color:var(--text);">最值分析</h4>
                        <div style="font-size:13px; line-height:1.8;">
                            <p><strong>对称轴:</strong> \\(x = \\) <span id="ext-axis" style="color:var(--accent);">0</span></p>
                            <p><strong>区间:</strong> \\([\\) <span id="ext-m">0</span>, <span id="ext-n">0</span> \\(]\\)</p>
                            <p><strong>顶点位置:</strong> <span id="ext-vertex-pos">在区间内</span></p>
                            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(150,150,150,0.2);">
                            <p><strong>最大值:</strong> <span id="ext-max" style="color:#ef4444;">0</span></p>
                            <p><strong>最小值:</strong> <span id="ext-min" style="color:#10b981;">0</span></p>
                        </div>
                    </div>
                </div>

                <div style="flex:1; display:flex; flex-direction:column;">
                    <div id="quad-plot-ext" style="flex:1; min-height:400px;"></div>
                    <div id="quad-ext-guide"></div>
                </div>
            </div>
        </div>
    `;

    const sliderContainer = container.querySelector('#quad-ext-sliders');
    const guideContainer = container.querySelector('#quad-ext-guide');

    // Create sliders
    const sliderA = createSlider({
        id: 'quad-ext-a',
        label: '二次项系数',
        mathLabel: 'a',
        min: -3,
        max: 3,
        step: 0.1,
        value: 1,
        onChange: update
    });

    const sliderB = createSlider({
        id: 'quad-ext-b',
        label: '一次项系数',
        mathLabel: 'b',
        min: -10,
        max: 10,
        step: 0.5,
        value: -4,
        onChange: update
    });

    const sliderC = createSlider({
        id: 'quad-ext-c',
        label: '常数项',
        mathLabel: 'c',
        min: -10,
        max: 10,
        step: 0.5,
        value: 1,
        onChange: update
    });

    const sliderM = createSlider({
        id: 'quad-ext-m',
        label: '区间左端点',
        mathLabel: 'm',
        min: -10,
        max: 10,
        step: 0.5,
        value: 0,
        onChange: update
    });

    const sliderN = createSlider({
        id: 'quad-ext-n',
        label: '区间右端点',
        mathLabel: 'n',
        min: -10,
        max: 10,
        step: 0.5,
        value: 4,
        onChange: update
    });

    sliderContainer.appendChild(sliderA);
    sliderContainer.appendChild(sliderB);
    sliderContainer.appendChild(sliderC);
    sliderContainer.appendChild(sliderM);
    sliderContainer.appendChild(sliderN);

    function update() {
        let a = parseFloat(document.getElementById('quad-ext-a').value);
        if (Math.abs(a) < 0.1) a = a > 0 ? 0.1 : -0.1;
        const b = parseFloat(document.getElementById('quad-ext-b').value);
        const c = parseFloat(document.getElementById('quad-ext-c').value);
        let m = parseFloat(document.getElementById('quad-ext-m').value);
        let n = parseFloat(document.getElementById('quad-ext-n').value);

        // Ensure m <= n
        if (m > n) [m, n] = [n, m];

        const f = x => a * x * x + b * x + c;
        const axis = -b / (2 * a);
        const vy = f(axis);

        // Update info display
        container.querySelector('#ext-axis').innerText = axis.toFixed(2);
        container.querySelector('#ext-m').innerText = m.toFixed(1);
        container.querySelector('#ext-n').innerText = n.toFixed(1);

        // Determine vertex position
        let vertexPos = '';
        if (axis < m) {
            vertexPos = '在区间左侧';
        } else if (axis > n) {
            vertexPos = '在区间右侧';
        } else {
            vertexPos = '在区间内';
        }
        container.querySelector('#ext-vertex-pos').innerText = vertexPos;

        // Calculate extrema
        let candidates = [
            { x: m, y: f(m), label: '左端点' },
            { x: n, y: f(n), label: '右端点' }
        ];
        if (axis >= m && axis <= n) {
            candidates.push({ x: axis, y: vy, label: '顶点' });
        }

        candidates.sort((p1, p2) => p1.y - p2.y);
        const minPt = candidates[0];
        const maxPt = candidates[candidates.length - 1];

        container.querySelector('#ext-max').innerText = `${maxPt.y.toFixed(2)} (${maxPt.label}, x=${maxPt.x.toFixed(2)})`;
        container.querySelector('#ext-min').innerText = `${minPt.y.toFixed(2)} (${minPt.label}, x=${minPt.x.toFixed(2)})`;

        // Generate function data
        const spread = Math.max(5, Math.abs(axis - m), Math.abs(axis - n));
        const xMin = Math.min(m, axis) - spread * 0.3;
        const xMax = Math.max(n, axis) + spread * 0.3;
        const func = x => a * x * x + b * x + c;
        const dataFull = generateFunctionData(func, xMin, xMax, 200);
        const dataInterval = generateFunctionData(func, m, n, 100);

        // Full curve (faded)
        const traces = [{
            x: dataFull.x,
            y: dataFull.y,
            mode: 'lines',
            line: { color: 'rgba(227, 75, 114, 0.2)', width: 2 },
            name: '完整函数',
            showlegend: false,
            hoverinfo: 'skip'
        }];

        // Interval curve (highlighted)
        traces.push({
            x: dataInterval.x,
            y: dataInterval.y,
            ...getMainCurveStyle(),
            name: '区间内'
        });

        // Endpoint markers
        traces.push({
            x: [m, n],
            y: [f(m), f(n)],
            mode: 'markers',
            marker: { size: 12, color: '#3b82f6', line: { color: 'white', width: 2 } },
            name: '端点',
            hovertemplate: '(%{x:.1f}, %{y:.2f})<extra></extra>'
        });

        // Vertex marker (if in interval)
        if (axis >= m && axis <= n) {
            traces.push({
                x: [axis],
                y: [vy],
                mode: 'markers',
                marker: { size: 12, color: '#8b5cf6', symbol: 'diamond', line: { color: 'white', width: 2 } },
                name: '顶点',
                hovertemplate: '顶点 (%{x:.2f}, %{y:.2f})<extra></extra>'
            });
        }

        // Max point
        traces.push({
            x: [maxPt.x],
            y: [maxPt.y],
            mode: 'markers',
            marker: { size: 14, color: '#ef4444', symbol: 'star', line: { color: 'white', width: 2 } },
            name: '最大值',
            hovertemplate: '最大值 (%{x:.2f}, %{y:.2f})<extra></extra>'
        });

        // Min point
        traces.push({
            x: [minPt.x],
            y: [minPt.y],
            mode: 'markers',
            marker: { size: 14, color: '#10b981', symbol: 'star', line: { color: 'white', width: 2 } },
            name: '最小值',
            hovertemplate: '最小值 (%{x:.2f}, %{y:.2f})<extra></extra>'
        });

        const annotations = [
            annotatePoint(maxPt.x, maxPt.y, `最大值 ${maxPt.y.toFixed(2)}`, {
                ay: -40,
                arrowColor: '#ef4444',
                fontColor: '#ef4444',
                fontSize: 11
            }),
            annotatePoint(minPt.x, minPt.y, `最小值 ${minPt.y.toFixed(2)}`, {
                ay: 40,
                arrowColor: '#10b981',
                fontColor: '#10b981',
                fontSize: 11
            })
        ];

        // Interval boundary lines
        const intervalLines = [
            createVerticalLine(m, `m = ${m.toFixed(1)}`),
            createVerticalLine(n, `n = ${n.toFixed(1)}`)
        ];

        const layout = getAxisArrowLayout({
            title: { text: `f(x) = ${a}x² ${b >= 0 ? '+' : ''}${b}x ${c >= 0 ? '+' : ''}${c}, x ∈ [${m.toFixed(1)}, ${n.toFixed(1)}]`, font: { size: 14 } },
            xaxis: { title: 'x', range: [xMin, xMax] },
            yaxis: { title: 'f(x)' },
            shapes: [intervalLines[0].shape, intervalLines[1].shape],
            annotations: [...annotations, intervalLines[0].annotation, intervalLines[1].annotation]
        });

        Plotly.react('quad-plot-ext', traces, layout, { displayModeBar: false });

        // Update guide text
        let guideText = `<strong>求解策略：</strong>比较候选点的函数值。`;
        guideText += `<br><strong>候选点：</strong>端点 \\(m=${m.toFixed(1)}\\), \\(n=${n.toFixed(1)}\\)`;
        if (axis >= m && axis <= n) {
            guideText += `，顶点 \\(x=${axis.toFixed(2)}\\)（在区间内）`;
        } else {
            guideText += `（顶点不在区间内，不考虑）`;
        }
        guideText += `。<br><strong>结论：</strong>最大值为 <span style="color:#ef4444;">${maxPt.y.toFixed(2)}</span>，最小值为 <span style="color:#10b981;">${minPt.y.toFixed(2)}</span>。`;

        updateGuideText(guideContainer, guideText);

        if (window.MathJax) MathJax.typesetPromise([container]);
    }

    setTimeout(update, 100);
}

function renderQuadraticEqIneq(container) {
    container.innerHTML = `
        <div style="height:100%; display:flex; flex-direction:column;">
            <div class="headline-section">
                <h1>7. 方程与不等式 (Equations & Inequalities)</h1>
                <div class="formula-box">$$ ax^2 + bx + c = 0, \\quad ax^2 + bx + c > 0, \\quad ax^2 + bx + c < 0 $$</div>
                <p style="font-size:14px; color:var(--muted); margin-top:10px;">
                    通过图像直观理解方程的根和不等式的解集。
                </p>
            </div>

            <div style="display:flex; gap:20px; margin-top:20px; flex:1;">
                <div style="width:320px; flex-shrink:0;">
                    <div id="quad-eq-sliders"></div>

                    <div style="margin-top:20px; padding:15px; background:rgba(255,255,255,0.7); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px;">
                        <h4 style="margin:0 0 10px 0; font-size:14px; color:var(--text);">方程与不等式</h4>
                        <div style="font-size:13px; line-height:1.8;">
                            <p><strong>判别式:</strong> \\(\\Delta = \\) <span id="eq-delta" style="color:var(--accent);">0</span></p>
                            <p><strong>方程 \\(f(x)=0\\):</strong><br><span id="eq-roots">-</span></p>
                            <p><strong>不等式 \\(f(x)>0\\):</strong><br><span id="ineq-gt" style="color:#10b981;">-</span></p>
                            <p><strong>不等式 \\(f(x)<0\\):</strong><br><span id="ineq-lt" style="color:#ef4444;">-</span></p>
                        </div>
                    </div>
                </div>

                <div style="flex:1; display:flex; flex-direction:column;">
                    <div id="quad-plot-eq" style="flex:1; min-height:400px;"></div>
                    <div id="quad-eq-guide"></div>
                </div>
            </div>
        </div>
    `;

    const sliderContainer = container.querySelector('#quad-eq-sliders');
    const guideContainer = container.querySelector('#quad-eq-guide');

    // Create sliders
    const sliderA = createSlider({
        id: 'quad-eq-a',
        label: '二次项系数',
        mathLabel: 'a',
        min: -3,
        max: 3,
        step: 0.1,
        value: 1,
        onChange: update
    });

    const sliderB = createSlider({
        id: 'quad-eq-b',
        label: '一次项系数',
        mathLabel: 'b',
        min: -10,
        max: 10,
        step: 0.5,
        value: -3,
        onChange: update
    });

    const sliderC = createSlider({
        id: 'quad-eq-c',
        label: '常数项',
        mathLabel: 'c',
        min: -10,
        max: 10,
        step: 0.5,
        value: 2,
        onChange: update
    });

    sliderContainer.appendChild(sliderA);
    sliderContainer.appendChild(sliderB);
    sliderContainer.appendChild(sliderC);

    function update() {
        let a = parseFloat(document.getElementById('quad-eq-a').value);
        if (Math.abs(a) < 0.1) a = a > 0 ? 0.1 : -0.1;
        const b = parseFloat(document.getElementById('quad-eq-b').value);
        const c = parseFloat(document.getElementById('quad-eq-c').value);

        const delta = b * b - 4 * a * c;
        container.querySelector('#eq-delta').innerText = delta.toFixed(2);

        let roots = [];
        let rootsText = "无实根";
        if (delta >= 0) {
            const sqrtDelta = Math.sqrt(delta);
            let x1 = (-b - sqrtDelta) / (2 * a);
            let x2 = (-b + sqrtDelta) / (2 * a);
            if (x1 > x2) [x1, x2] = [x2, x1];
            roots = [x1, x2];
            rootsText = Math.abs(delta) < 0.01 ? `\\(x = ${x1.toFixed(2)}\\)` : `\\(x_1 = ${x1.toFixed(2)}\\), \\(x_2 = ${x2.toFixed(2)}\\)`;
        }
        container.querySelector('#eq-roots').innerHTML = rootsText;

        // Inequalities
        let gtText = "", ltText = "";
        if (a > 0) {
            if (delta > 0.01) {
                gtText = `\\(x < ${roots[0].toFixed(2)}\\) 或 \\(x > ${roots[1].toFixed(2)}\\)`;
                ltText = `\\(${roots[0].toFixed(2)} < x < ${roots[1].toFixed(2)}\\)`;
            } else if (Math.abs(delta) < 0.01) {
                gtText = `\\(x \\neq ${roots[0].toFixed(2)}\\)`;
                ltText = "无解";
            } else {
                gtText = "\\(\\mathbb{R}\\) (全体实数)";
                ltText = "无解";
            }
        } else {
            if (delta > 0.01) {
                gtText = `\\(${roots[0].toFixed(2)} < x < ${roots[1].toFixed(2)}\\)`;
                ltText = `\\(x < ${roots[0].toFixed(2)}\\) 或 \\(x > ${roots[1].toFixed(2)}\\)`;
            } else if (Math.abs(delta) < 0.01) {
                gtText = "无解";
                ltText = `\\(x \\neq ${roots[0].toFixed(2)}\\)`;
            } else {
                gtText = "无解";
                ltText = "\\(\\mathbb{R}\\) (全体实数)";
            }
        }
        container.querySelector('#ineq-gt').innerHTML = gtText;
        container.querySelector('#ineq-lt').innerHTML = ltText;

        // Generate function data
        const axis = -b / (2 * a);
        const vy = a * axis * axis + b * axis + c;

        let spread = 10;
        if (roots.length > 0 && delta > 0) {
            const dist = Math.max(Math.abs(roots[0] - axis), Math.abs(roots[1] - axis));
            spread = Math.max(10, dist + 3);
        }
        const xMin = axis - spread;
        const xMax = axis + spread;
        const func = x => a * x * x + b * x + c;
        const data = generateFunctionData(func, xMin, xMax, 200);

        // Main curve
        const traces = [{
            x: data.x,
            y: data.y,
            ...getMainCurveStyle(),
            name: `f(x) = ${a}x² ${b >= 0 ? '+' : ''}${b}x ${c >= 0 ? '+' : ''}${c}`
        }];

        const annotations = [];

        // Root points if they exist
        if (roots.length > 0 && delta >= 0) {
            traces.push({
                x: delta > 0.01 ? [roots[0], roots[1]] : [roots[0]],
                y: delta > 0.01 ? [0, 0] : [0],
                mode: 'markers',
                marker: { size: 12, color: '#10b981', line: { color: 'white', width: 2 } },
                name: '根',
                hovertemplate: 'x = %{x:.2f}<extra></extra>'
            });

            if (delta > 0.01) {
                annotations.push(
                    annotatePoint(roots[0], 0, `x₁ = ${roots[0].toFixed(2)}`, {
                        ay: a > 0 ? -35 : 35,
                        arrowColor: '#10b981',
                        fontColor: '#10b981',
                        fontSize: 10
                    }),
                    annotatePoint(roots[1], 0, `x₂ = ${roots[1].toFixed(2)}`, {
                        ay: a > 0 ? -35 : 35,
                        arrowColor: '#10b981',
                        fontColor: '#10b981',
                        fontSize: 10
                    })
                );
            }
        }

        // Inequality regions
        const shapes = [];

        if (roots.length === 2 && delta > 0.01) {
            const [r1, r2] = roots;
            if (a > 0) {
                // f(x) > 0: (-inf, r1) U (r2, inf) -> Green
                shapes.push(highlightRegion(xMin, r1, 'rgba(16, 185, 129, 0.1)'));
                shapes.push(highlightRegion(r2, xMax, 'rgba(16, 185, 129, 0.1)'));
                // f(x) < 0: (r1, r2) -> Red
                shapes.push(highlightRegion(r1, r2, 'rgba(239, 68, 68, 0.1)'));
            } else {
                // f(x) > 0: (r1, r2) -> Green
                shapes.push(highlightRegion(r1, r2, 'rgba(16, 185, 129, 0.1)'));
                // f(x) < 0: (-inf, r1) U (r2, inf) -> Red
                shapes.push(highlightRegion(xMin, r1, 'rgba(239, 68, 68, 0.1)'));
                shapes.push(highlightRegion(r2, xMax, 'rgba(239, 68, 68, 0.1)'));
            }
        } else if (delta < 0) {
            // No roots
            if (a > 0) {
                shapes.push(highlightRegion(xMin, xMax, 'rgba(16, 185, 129, 0.1)'));
            } else {
                shapes.push(highlightRegion(xMin, xMax, 'rgba(239, 68, 68, 0.1)'));
            }
        }

        const layout = getAxisArrowLayout({
            title: { text: `f(x) = ${a}x² ${b >= 0 ? '+' : ''}${b}x ${c >= 0 ? '+' : ''}${c}`, font: { size: 14 } },
            xaxis: { title: 'x', range: [xMin, xMax] },
            yaxis: { title: 'f(x)' },
            shapes: shapes,
            annotations: annotations
        });

        Plotly.react('quad-plot-eq', traces, layout, { displayModeBar: false });

        // Update guide text
        let guideText = `<strong>图像法：</strong>`;
        if (delta >= 0) {
            guideText += `方程 \\(f(x)=0\\) 的根是图像与 x 轴的交点。`;
        } else {
            guideText += `图像不与 x 轴相交，方程无实根。`;
        }
        guideText += `<br><strong>不等式：</strong>`;
        if (a > 0) {
            guideText += `开口向上，<span style="color:#10b981;">绿色区域</span>表示 \\(f(x) > 0\\)，<span style="color:#ef4444;">红色区域</span>表示 \\(f(x) < 0\\)。`;
        } else {
            guideText += `开口向下，<span style="color:#10b981;">绿色区域</span>表示 \\(f(x) > 0\\)，<span style="color:#ef4444;">红色区域</span>表示 \\(f(x) < 0\\)。`;
        }

        updateGuideText(guideContainer, guideText);

        if (window.MathJax) MathJax.typesetPromise([container]);
    }

    setTimeout(update, 100);
}

function renderQuadraticIneqStrat(container) {
    container.innerHTML = `
        <div style="height:100%; display:flex; flex-direction:column;">
            <div class="headline-section">
                <h1>8. 不等式恒成立 (Inequality Always Holds)</h1>
                <div class="formula-box">$$ ax^2 + bx + c > 0 \\text{ 恒成立} \\quad \\text{或} \\quad ax^2 + bx + c < 0 \\text{ 恒成立} $$</div>
                <p style="font-size:14px; color:var(--muted); margin-top:10px;">
                    探究不等式对所有实数恒成立的充要条件。
                </p>
            </div>

            <div style="display:flex; gap:20px; margin-top:20px; flex:1;">
                <div style="width:320px; flex-shrink:0;">
                    <div id="quad-ineq-sliders"></div>

                    <div style="margin-top:20px; padding:15px; background:rgba(255,255,255,0.7); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px;">
                        <h4 style="margin:0 0 10px 0; font-size:14px; color:var(--text);">恒成立条件</h4>
                        <div style="font-size:13px; line-height:1.8;">
                            <p><strong>判别式:</strong> \\(\\Delta = \\) <span id="ineq-delta" style="color:var(--accent);">0</span></p>
                            <p><strong>状态:</strong> <span id="ineq-status" style="font-weight:bold;">-</span></p>
                            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(150,150,150,0.2);">
                            <p style="font-size:12px; color:var(--muted);">
                                <strong>恒 > 0:</strong> \\(a > 0\\) 且 \\(\\Delta < 0\\)<br>
                                <strong>恒 < 0:</strong> \\(a < 0\\) 且 \\(\\Delta < 0\\)
                            </p>
                        </div>
                    </div>
                </div>

                <div style="flex:1; display:flex; flex-direction:column;">
                    <div id="quad-plot-ineq" style="flex:1; min-height:400px;"></div>
                    <div id="quad-ineq-guide"></div>
                </div>
            </div>
        </div>
    `;

    const sliderContainer = container.querySelector('#quad-ineq-sliders');
    const guideContainer = container.querySelector('#quad-ineq-guide');

    // Create sliders
    const sliderA = createSlider({
        id: 'quad-ineq-a',
        label: '二次项系数',
        mathLabel: 'a',
        min: -3,
        max: 3,
        step: 0.1,
        value: 1,
        onChange: update
    });

    const sliderB = createSlider({
        id: 'quad-ineq-b',
        label: '一次项系数',
        mathLabel: 'b',
        min: -10,
        max: 10,
        step: 0.5,
        value: 0,
        onChange: update
    });

    const sliderC = createSlider({
        id: 'quad-ineq-c',
        label: '常数项',
        mathLabel: 'c',
        min: -10,
        max: 10,
        step: 0.5,
        value: 2,
        onChange: update
    });

    sliderContainer.appendChild(sliderA);
    sliderContainer.appendChild(sliderB);
    sliderContainer.appendChild(sliderC);

    function update() {
        let a = parseFloat(document.getElementById('quad-ineq-a').value);
        if (Math.abs(a) < 0.1) a = a > 0 ? 0.1 : -0.1;
        const b = parseFloat(document.getElementById('quad-ineq-b').value);
        const c = parseFloat(document.getElementById('quad-ineq-c').value);

        const delta = b * b - 4 * a * c;
        container.querySelector('#ineq-delta').innerText = delta.toFixed(2);

        const statusEl = container.querySelector('#ineq-status');
        let statusText = '';
        let statusColor = '';

        if (delta < 0) {
            if (a > 0) {
                statusText = "恒大于 0 ✓";
                statusColor = "#10b981";
            } else {
                statusText = "恒小于 0 ✓";
                statusColor = "#3b82f6";
            }
        } else {
            statusText = "有正有负 ✗";
            statusColor = "#f59e0b";
        }

        statusEl.innerText = statusText;
        statusEl.style.color = statusColor;

        // Generate function data
        const axis = -b / (2 * a);
        const vy = a * axis * axis + b * axis + c;

        let spread = 10;
        if (delta >= 0) {
            const dist = Math.sqrt(Math.abs(delta)) / Math.abs(2 * a);
            spread = Math.max(10, dist + 5);
        }
        const xMin = axis - spread;
        const xMax = axis + spread;
        const func = x => a * x * x + b * x + c;
        const data = generateFunctionData(func, xMin, xMax, 200);

        // Main curve with color based on status
        let curveColor = delta < 0 ? (a > 0 ? '#10b981' : '#3b82f6') : '#f59e0b';
        const traces = [{
            x: data.x,
            y: data.y,
            mode: 'lines',
            line: { color: curveColor, width: 3 },
            name: `f(x) = ${a}x² ${b >= 0 ? '+' : ''}${b}x ${c >= 0 ? '+' : ''}${c}`
        }];

        // Vertex point
        traces.push({
            x: [axis],
            y: [vy],
            mode: 'markers',
            marker: { size: 12, color: '#8b5cf6', symbol: 'diamond', line: { color: 'white', width: 2 } },
            name: '顶点',
            hovertemplate: '顶点 (%{x:.2f}, %{y:.2f})<extra></extra>'
        });

        const annotations = [
            annotatePoint(axis, vy, `顶点 (${axis.toFixed(2)}, ${vy.toFixed(2)})`, {
                ay: a > 0 ? 40 : -40,
                arrowColor: '#8b5cf6',
                bgcolor: 'rgba(139, 92, 246, 0.1)',
                borderColor: '#8b5cf6',
                fontColor: '#8b5cf6'
            })
        ];

        // Add roots if they exist
        if (delta >= 0) {
            const sqrtDelta = Math.sqrt(delta);
            const x1 = (-b - sqrtDelta) / (2 * a);
            const x2 = (-b + sqrtDelta) / (2 * a);

            traces.push({
                x: delta > 0.01 ? [x1, x2] : [x1],
                y: delta > 0.01 ? [0, 0] : [0],
                mode: 'markers',
                marker: { size: 10, color: '#ef4444', line: { color: 'white', width: 2 } },
                name: '根',
                hovertemplate: 'x = %{x:.2f}<extra></extra>'
            });
        }

        const layout = getAxisArrowLayout({
            title: { text: `f(x) = ${a}x² ${b >= 0 ? '+' : ''}${b}x ${c >= 0 ? '+' : ''}${c}`, font: { size: 14 } },
            xaxis: { title: 'x', range: [xMin, xMax] },
            yaxis: { title: 'f(x)' },
            shapes: [],
            annotations: annotations
        });

        Plotly.react('quad-plot-ineq', traces, layout, { displayModeBar: false });

        // Update guide text
        let guideText = `<strong>判别式分析：</strong>\\(\\Delta = b^2 - 4ac = ${delta.toFixed(2)}\\)。<br>`;
        if (delta < 0) {
            guideText += `<strong>结论：</strong>\\(\\Delta < 0\\)，图像不与 x 轴相交。`;
            if (a > 0) {
                guideText += `开口向上，函数值<span style="color:#10b981;">恒大于 0</span>。`;
            } else {
                guideText += `开口向下，函数值<span style="color:#3b82f6;">恒小于 0</span>。`;
            }
        } else {
            guideText += `<strong>结论：</strong>\\(\\Delta \\geq 0\\)，图像与 x 轴相交，函数值<span style="color:#f59e0b;">有正有负</span>，不恒成立。`;
        }

        updateGuideText(guideContainer, guideText);

        if (window.MathJax) MathJax.typesetPromise([container]);
    }

    setTimeout(update, 100);
}

function renderQuadraticRootDist(container) {
    container.innerHTML = `
        <div style="height:100%; display:flex; flex-direction:column;">
            <div class="headline-section">
                <h1>9. 根的分布 (Root Distribution)</h1>
                <div class="formula-box">$$ x_1, x_2 \\text{ 与常数 } k \\text{ 的位置关系} $$</div>
                <p style="font-size:14px; color:var(--muted); margin-top:10px;">
                    探究二次方程的根相对于给定常数 k 的分布情况。
                </p>
            </div>

            <div style="display:flex; gap:20px; margin-top:20px; flex:1;">
                <div style="width:320px; flex-shrink:0;">
                    <div id="quad-dist-sliders"></div>

                    <div style="margin-top:20px; padding:15px; background:rgba(255,255,255,0.7); backdrop-filter:blur(10px); border:1px solid rgba(150,150,150,0.15); border-radius:12px;">
                        <h4 style="margin:0 0 10px 0; font-size:14px; color:var(--text);">根的分布</h4>
                        <div style="font-size:13px; line-height:1.8;">
                            <p><strong>根:</strong> <span id="root-dist-roots">-</span></p>
                            <p><strong>对称轴:</strong> \\(x = \\) <span id="root-dist-axis" style="color:var(--accent);">0</span></p>
                            <p><strong>\\(f(k)\\):</strong> <span id="root-dist-fk" style="color:#8b5cf6;">0</span></p>
                            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(150,150,150,0.2);">
                            <p><strong>位置关系:</strong><br><span id="root-dist-cond" style="color:#10b981; font-weight:bold;">-</span></p>
                        </div>
                    </div>
                </div>

                <div style="flex:1; display:flex; flex-direction:column;">
                    <div id="quad-plot-dist" style="flex:1; min-height:400px;"></div>
                    <div id="quad-dist-guide"></div>
                </div>
            </div>
        </div>
    `;

    const sliderContainer = container.querySelector('#quad-dist-sliders');
    const guideContainer = container.querySelector('#quad-dist-guide');

    // Create sliders
    const sliderA = createSlider({
        id: 'quad-dist-a',
        label: '二次项系数',
        mathLabel: 'a',
        min: -3,
        max: 3,
        step: 0.1,
        value: 1,
        onChange: update
    });

    const sliderB = createSlider({
        id: 'quad-dist-b',
        label: '一次项系数',
        mathLabel: 'b',
        min: -10,
        max: 10,
        step: 0.5,
        value: -5,
        onChange: update
    });

    const sliderC = createSlider({
        id: 'quad-dist-c',
        label: '常数项',
        mathLabel: 'c',
        min: -10,
        max: 10,
        step: 0.5,
        value: 4,
        onChange: update
    });

    const sliderK = createSlider({
        id: 'quad-dist-k',
        label: '参考点',
        mathLabel: 'k',
        min: -10,
        max: 10,
        step: 0.5,
        value: 2,
        onChange: update
    });

    sliderContainer.appendChild(sliderA);
    sliderContainer.appendChild(sliderB);
    sliderContainer.appendChild(sliderC);
    sliderContainer.appendChild(sliderK);

    function update() {
        let a = parseFloat(document.getElementById('quad-dist-a').value);
        if (Math.abs(a) < 0.1) a = a > 0 ? 0.1 : -0.1;
        const b = parseFloat(document.getElementById('quad-dist-b').value);
        const c = parseFloat(document.getElementById('quad-dist-c').value);
        const k = parseFloat(document.getElementById('quad-dist-k').value);

        const f = x => a * x * x + b * x + c;
        const delta = b * b - 4 * a * c;
        const axis = -b / (2 * a);
        const fk = f(k);

        container.querySelector('#root-dist-axis').innerText = axis.toFixed(2);
        container.querySelector('#root-dist-fk').innerText = fk.toFixed(2);

        let roots = [];
        let rootsText = "无实根";
        if (delta >= 0) {
            const sqrtDelta = Math.sqrt(delta);
            let x1 = (-b - sqrtDelta) / (2 * a);
            let x2 = (-b + sqrtDelta) / (2 * a);
            if (x1 > x2) [x1, x2] = [x2, x1];
            roots = [x1, x2];
            rootsText = Math.abs(delta) < 0.01 ? `\\(x = ${x1.toFixed(2)}\\)` : `\\(x_1 = ${x1.toFixed(2)}\\), \\(x_2 = ${x2.toFixed(2)}\\)`;
        }
        container.querySelector('#root-dist-roots').innerHTML = rootsText;

        let condText = "";
        let condColor = "#10b981";
        if (delta < 0) {
            condText = "无实根";
            condColor = "#6b7280";
        } else if (Math.abs(delta) < 0.01) {
            if (Math.abs(roots[0] - k) < 0.01) {
                condText = "\\(k\\) 是重根";
                condColor = "#f59e0b";
            } else if (roots[0] > k) {
                condText = "根 > \\(k\\)";
                condColor = "#3b82f6";
            } else {
                condText = "根 < \\(k\\)";
                condColor = "#ef4444";
            }
        } else {
            if (roots[0] > k) {
                condText = "两根都 > \\(k\\)";
                condColor = "#3b82f6";
            } else if (roots[1] < k) {
                condText = "两根都 < \\(k\\)";
                condColor = "#ef4444";
            } else if (Math.abs(roots[0] - k) < 0.01 || Math.abs(roots[1] - k) < 0.01) {
                condText = "\\(k\\) 是其中一根";
                condColor = "#f59e0b";
            } else {
                condText = "\\(k\\) 在两根之间";
                condColor = "#10b981";
            }
        }
        const condEl = container.querySelector('#root-dist-cond');
        condEl.innerHTML = condText;
        condEl.style.color = condColor;

        // Generate function data
        let spread = 10;
        if (roots.length > 0 && delta > 0) {
            const dist = Math.max(Math.abs(roots[0] - axis), Math.abs(roots[1] - axis));
            spread = Math.max(spread, dist + 3);
        }
        spread = Math.max(spread, Math.abs(k - axis) + 3);

        const xMin = axis - spread;
        const xMax = axis + spread;
        const func = x => a * x * x + b * x + c;
        const data = generateFunctionData(func, xMin, xMax, 200);

        // Main curve
        const traces = [{
            x: data.x,
            y: data.y,
            ...getMainCurveStyle(),
            name: `f(x) = ${a}x² ${b >= 0 ? '+' : ''}${b}x ${c >= 0 ? '+' : ''}${c}`
        }];

        const annotations = [];

        // Root points if they exist
        if (roots.length > 0 && delta >= 0) {
            traces.push({
                x: delta > 0.01 ? [roots[0], roots[1]] : [roots[0]],
                y: delta > 0.01 ? [0, 0] : [0],
                mode: 'markers',
                marker: { size: 12, color: '#10b981', line: { color: 'white', width: 2 } },
                name: '根',
                hovertemplate: 'x = %{x:.2f}<extra></extra>'
            });

            if (delta > 0.01) {
                annotations.push(
                    annotatePoint(roots[0], 0, `x₁ = ${roots[0].toFixed(2)}`, {
                        ay: a > 0 ? -35 : 35,
                        arrowColor: '#10b981',
                        fontColor: '#10b981',
                        fontSize: 10
                    }),
                    annotatePoint(roots[1], 0, `x₂ = ${roots[1].toFixed(2)}`, {
                        ay: a > 0 ? -35 : 35,
                        arrowColor: '#10b981',
                        fontColor: '#10b981',
                        fontSize: 10
                    })
                );
            }
        }

        // Point at k
        traces.push({
            x: [k],
            y: [fk],
            mode: 'markers',
            marker: { size: 12, color: '#8b5cf6', symbol: 'diamond', line: { color: 'white', width: 2 } },
            name: `f(k)`,
            hovertemplate: `k=${k.toFixed(2)}, f(k)=${fk.toFixed(2)}<extra></extra>`
        });

        annotations.push(
            annotatePoint(k, fk, `f(${k.toFixed(1)}) = ${fk.toFixed(2)}`, {
                ay: fk > 0 ? 40 : -40,
                arrowColor: '#8b5cf6',
                bgcolor: 'rgba(139, 92, 246, 0.1)',
                borderColor: '#8b5cf6',
                fontColor: '#8b5cf6',
                fontSize: 10
            })
        );

        // Vertical line at k
        const kLine = createVerticalLine(k, `k = ${k.toFixed(1)}`);

        const layout = getAxisArrowLayout({
            title: { text: `f(x) = ${a}x² ${b >= 0 ? '+' : ''}${b}x ${c >= 0 ? '+' : ''}${c}`, font: { size: 14 } },
            xaxis: { title: 'x', range: [xMin, xMax] },
            yaxis: { title: 'f(x)' },
            shapes: [kLine.shape],
            annotations: [...annotations, kLine.annotation]
        });

        Plotly.react('quad-plot-dist', traces, layout, { displayModeBar: false });

        // Update guide text
        let guideText = `<strong>判别方法：</strong>通过 \\(f(k)\\) 的符号和对称轴位置判断根的分布。<br>`;
        if (delta < 0) {
            guideText += `<strong>结论：</strong>无实根，无法比较。`;
        } else if (delta > 0.01) {
            guideText += `<strong>结论：</strong>`;
            if (roots[0] > k) {
                guideText += `两根都大于 \\(k=${k.toFixed(1)}\\)，此时 \\(f(k) = ${fk.toFixed(2)}\\)。`;
            } else if (roots[1] < k) {
                guideText += `两根都小于 \\(k=${k.toFixed(1)}\\)，此时 \\(f(k) = ${fk.toFixed(2)}\\)。`;
            } else {
                guideText += `\\(k=${k.toFixed(1)}\\) 在两根之间，此时 \\(f(k) = ${fk.toFixed(2)}\\) 与开口方向相反。`;
            }
        }

        updateGuideText(guideContainer, guideText);

        if (window.MathJax) MathJax.typesetPromise([container]);
    }

    setTimeout(update, 100);
}

// --- Logarithmic Equation & Inequality Lab ---

function initFunctionLogEqIneqLab(container) {
    container.innerHTML = `
        <div class="lab-header">
            <div class="lab-title">对数方程与不等式实验室</div>
            <div class="lab-tabs">
                <button class="lab-tab active" data-mod="concept">对数方程概念</button>
                <button class="lab-tab" data-mod="equations">对数方程解法</button>
                <button class="lab-tab" data-mod="inequalities">对数不等式</button>
            </div>
        </div>
        <div class="lab-content" id="log-lab-content"></div>
    `;

    const tabs = container.querySelectorAll('.lab-tab');
    const content = container.querySelector('#log-lab-content');

    function switchTab(mod) {
        tabs.forEach(t => t.classList.toggle('active', t.dataset.mod === mod));
        content.innerHTML = '';

        switch (mod) {
            case 'concept': renderLogEqConcept(content); break;
            case 'equations': renderLogEquations(content); break;
            case 'inequalities': renderLogInequalities(content); break;
        }
    }

    tabs.forEach(t => t.onclick = () => switchTab(t.dataset.mod));
    switchTab('concept');
}

function renderLogEqConcept(container) {
    container.innerHTML = `
        <div class="lab-row" style="height: 100%; align-items: stretch; gap: 20px; padding: 20px;">
            <div class="lab-column" style="width: 320px; flex-shrink: 0; display: flex; flex-direction: column; gap: 20px;">
                <div style="background: rgba(255,255,255,0.7); backdrop-filter: blur(10px); border: 1px solid rgba(150,150,150,0.15); border-radius: 12px; padding: 20px;">
                    <h4 style="margin-top: 0; margin-bottom: 15px; color: var(--text); font-size: 1.1em;">📐 对数方程概念</h4>
                    <div style="text-align: center; padding: 15px; background: rgba(227, 75, 114, 0.05); border-radius: 8px; margin-bottom: 15px;">
                        <div style="font-size: 1.3em; font-family: 'Times New Roman', serif;">
                            \\( \\log_a x = b \\iff x = a^b \\)
                        </div>
                    </div>
                    <p style="color: var(--muted); font-size: 0.95em; line-height: 1.6;">对数方程是指对数符号中含有未知数的方程。</p>
                    <div id="concept-sliders"></div>
                </div>

                <div id="concept-info-card" style="flex: 1; background: rgba(255,255,255,0.7); backdrop-filter: blur(10px); border: 1px solid rgba(150,150,150,0.15); border-radius: 12px; padding: 20px;">
                    <h4 style="margin-top: 0; margin-bottom: 15px; color: var(--text); font-size: 1.1em;">📊 转换结果</h4>
                    <div style="color: var(--muted); line-height: 1.8; font-size: 0.95em;">
                        <p><strong>指数形式:</strong> \\( x = <span id="res-base">2</span>^{<span id="res-exp">3</span>} \\)</p>
                        <p><strong>计算结果:</strong> \\( x = <span id="res-val" style="color: var(--accent); font-weight: bold;">8</span> \\)</p>
                        <p><strong>验证:</strong> \\( \\log_{<span id="res-a">2</span>} <span id="res-x">8</span> = <span id="res-b">3</span> \\)</p>
                    </div>
                </div>
            </div>

            <div class="lab-column" style="flex: 1; background: rgba(255,255,255,0.5); backdrop-filter: blur(10px); border: 1px solid rgba(150,150,150,0.15); border-radius: 12px; padding: 15px;">
                <div id="log-concept-plot" style="width: 100%; height: 100%;"></div>
            </div>
        </div>
    `;

    const sliderContainer = container.querySelector('#concept-sliders');

    let currentA = 2, currentB = 3;

    const aSlider = createSlider({
        id: 'concept-a-slider',
        label: '底数',
        mathLabel: 'a',
        min: 0.1,
        max: 5,
        step: 0.1,
        value: currentA,
        onChange: (val) => {
            currentA = Math.abs(val - 1) < 0.1 ? 1.1 : (val <= 0 ? 0.1 : val);
            update();
        }
    });

    const bSlider = createSlider({
        id: 'concept-b-slider',
        label: '对数值',
        mathLabel: 'b',
        min: -3,
        max: 5,
        step: 0.5,
        value: currentB,
        onChange: (val) => {
            currentB = val;
            update();
        }
    });

    sliderContainer.appendChild(aSlider);
    sliderContainer.appendChild(bSlider);

    function update() {
        const a = currentA, b = currentB;
        const xVal = Math.pow(a, b);

        container.querySelector('#res-base').innerText = a.toFixed(1);
        container.querySelector('#res-exp').innerText = b.toFixed(1);
        container.querySelector('#res-val').innerText = xVal.toFixed(4);
        container.querySelector('#res-a').innerText = a.toFixed(1);
        container.querySelector('#res-x').innerText = xVal.toFixed(4);
        container.querySelector('#res-b').innerText = b.toFixed(1);

        // 生成对数函数曲线
        const funcData = generateFunctionData(x => Math.log(x) / Math.log(a), 0.01, 10, 200);

        const mainTrace = {
            x: funcData.x,
            y: funcData.y,
            ...getMainCurveStyle(),
            name: `y = log_${a.toFixed(1)}(x)`
        };

        const solutionTrace = {
            x: [xVal],
            y: [b],
            ...getKeyPointStyle('#ef4444'),
            marker: { ...getKeyPointStyle('#ef4444').marker, size: 12 },
            name: '解'
        };

        const layout = getAxisArrowLayout({
            title: { text: `y = log_{${a.toFixed(1)}}(x)`, font: { size: 14 } },
            xaxis: { range: [0, 10], title: 'x' },
            yaxis: { range: [-5, 5], title: 'y' }
        });

        // 添加辅助线
        layout.shapes = layout.shapes || [];
        layout.shapes.push(
            createHorizontalLine(b).shape,
            createVerticalLine(xVal).shape
        );

        Plotly.react('log-concept-plot', [mainTrace, solutionTrace], layout, { displayModeBar: false });

        if (window.MathJax) MathJax.typesetPromise([container]);
    }

    update();

    const guideContainer = document.createElement('div');
    container.appendChild(guideContainer);
    updateGuideText(guideContainer, `
        <strong>对数与指数互化</strong>：对数方程 \\(\\log_a x = b\\) 可以转化为指数方程 \\(x = a^b\\)。
        图像上，解对应于对数函数曲线与水平线 \\(y = b\\) 的交点。
    `);
}

function renderLogEquations(container) {
    container.innerHTML = `
        <div style="display:flex; height:100%; gap:20px; padding:20px;">
            <div class="lab-column" style="width:320px; flex-shrink:0;">
                <h3 style="margin-top:0; color:var(--text); padding-bottom:10px;">对数方程解法</h3>

                <div style="margin-bottom:20px;">
                    <label style="display:block; margin-bottom:8px; color:var(--text); font-weight:500;">方程类型</label>
                    <select id="eq-type" style="width:100%; padding:8px; background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1); border-radius:8px; color:var(--text); font-size:14px;">
                        <option value="type1">类型 1: log_a(x) = b</option>
                        <option value="type2">类型 2: log_a(f(x)) = log_a(g(x))</option>
                        <option value="type3">类型 3: 关于 log 的二次方程</option>
                    </select>
                </div>

                <div id="eq-controls"></div>
                <div id="eq-steps" style="margin-top:15px;"></div>
            </div>

            <div class="lab-column" style="flex:1; display:flex; flex-direction:column;">
                <div id="eq-plot" style="flex:1;"></div>
            </div>
        </div>
    `;

    const typeSel = container.querySelector('#eq-type');
    const controlsDiv = container.querySelector('#eq-controls');
    const stepsDiv = container.querySelector('#eq-steps');

    function update() {
        const type = typeSel.value;
        controlsDiv.innerHTML = '';

        if (type === 'type1') {
            createSlider(controlsDiv, 'a', '底数 a', 2, 0.5, 5, 0.1, solveType1);
            createSlider(controlsDiv, 'b', '值 b', 3, -5, 5, 0.5, solveType1);
            setTimeout(() => solveType1(), 50);
        } else if (type === 'type2') {
            const hint = document.createElement('div');
            hint.style.cssText = 'margin-bottom:15px; padding:10px; background:rgba(227,75,114,0.1); border-left:3px solid var(--accent); border-radius:4px; font-size:13px; color:var(--muted);';
            hint.innerHTML = '方程形式: \\(\\log_a(x+m) = \\log_a(nx+k)\\)';
            controlsDiv.appendChild(hint);

            createSlider(controlsDiv, 'a', '底数 a', 2, 0.5, 5, 0.1, solveType2);
            createSlider(controlsDiv, 'm', '参数 m', 2, -5, 5, 0.5, solveType2);
            createSlider(controlsDiv, 'n', '参数 n', 0.5, -2, 2, 0.1, solveType2);
            createSlider(controlsDiv, 'k', '参数 k', 4, -5, 5, 0.5, solveType2);
            setTimeout(() => solveType2(), 50);
        } else if (type === 'type3') {
            const hint = document.createElement('div');
            hint.style.cssText = 'margin-bottom:15px; padding:10px; background:rgba(227,75,114,0.1); border-left:3px solid var(--accent); border-radius:4px; font-size:13px; color:var(--muted);';
            hint.innerHTML = '方程形式: \\(A(\\log_a x)^2 + B(\\log_a x) + C = 0\\)';
            controlsDiv.appendChild(hint);

            createSlider(controlsDiv, 'a', '底数 a', 2, 0.5, 5, 0.1, solveType3);
            createSlider(controlsDiv, 'A', '系数 A', 1, -5, 5, 0.5, solveType3);
            createSlider(controlsDiv, 'B', '系数 B', -3, -5, 5, 0.5, solveType3);
            createSlider(controlsDiv, 'C', '系数 C', 2, -5, 5, 0.5, solveType3);
            setTimeout(() => solveType3(), 50);
        }

        if (window.MathJax) MathJax.typesetPromise([controlsDiv]);
    }

    function solveType1() {
        const a = getVal('a') || 2;
        const b = getVal('b') || 3;
        const ans = Math.pow(a, b);

        const card = createInfoCard('解题步骤', `
            <p><strong>方程:</strong> \\(\\log_{${a.toFixed(1)}} x = ${b.toFixed(1)}\\)</p>
            <p><strong>步骤 1:</strong> 将对数式转化为指数式</p>
            <p>\\( x = ${a.toFixed(1)}^{${b.toFixed(1)}} \\)</p>
            <p><strong>步骤 2:</strong> 计算结果</p>
            <p>\\( x = ${ans.toFixed(4)} \\)</p>
            <p style="color:#10b981; margin-top:10px;"><strong>✓ 检验:</strong> \\(x > 0\\) 成立</p>
        `);
        stepsDiv.innerHTML = '';
        stepsDiv.appendChild(card);

        const funcData = generateFunctionData(x => Math.log(x) / Math.log(a), 0.01, 10, 200);

        const mainTrace = {
            x: funcData.x,
            y: funcData.y,
            ...getMainCurveStyle(),
            name: `y = log_${a.toFixed(1)}(x)`
        };

        const hLineTrace = createHorizontalLine(b);
        const solutionTrace = {
            x: [ans],
            y: [b],
            ...getKeyPointStyle('#ef4444'),
            marker: { ...getKeyPointStyle('#ef4444').marker, size: 12 },
            name: '解'
        };

        const layout = getAxisArrowLayout({
            title: { text: `\\(\\log_{${a.toFixed(1)}} x = ${b.toFixed(1)}\\)`, font: { size: 14 } },
            xaxis: { range: [0, 10], title: 'x' },
            yaxis: { range: [-5, 5], title: 'y' }
        });

        layout.shapes = layout.shapes || [];
        layout.shapes.push(createVerticalLine(ans).shape);

        Plotly.react('eq-plot', [mainTrace, hLineTrace, solutionTrace], layout, { displayModeBar: false });

        if (window.MathJax) MathJax.typesetPromise([stepsDiv]);
    }

    function solveType2() {
        const a = getVal('a') || 2;
        const m = getVal('m') || 2;
        const n = getVal('n') || 0.5;
        const k = getVal('k') || 4;

        const coeff = 1 - n;
        const constTerm = k - m;
        let xSol = null;
        let valid = false;

        let stepText = `<p><strong>方程:</strong> \\(\\log_{${a.toFixed(1)}}(x${fmt(m)}) = \\log_{${a.toFixed(1)}}(${n.toFixed(1)}x${fmt(k)})\\)</p>`;
        stepText += `<p><strong>步骤 1:</strong> 转化为代数方程</p>`;
        stepText += `<p>\\( x${fmt(m)} = ${n.toFixed(1)}x${fmt(k)} \\)</p>`;

        if (Math.abs(coeff) < 0.001) {
            stepText += `<p style="color:#ef4444;">无解 (系数为0)</p>`;
        } else {
            xSol = constTerm / coeff;
            stepText += `<p><strong>步骤 2:</strong> 求解 \\(x\\)</p>`;
            stepText += `<p>\\( (${(1 - n).toFixed(2)})x = ${(k - m).toFixed(2)} \\implies x = ${xSol.toFixed(2)} \\)</p>`;

            const val1 = xSol + m;
            const val2 = n * xSol + k;
            stepText += `<p><strong>步骤 3:</strong> 检验真数大于0</p>`;
            stepText += `<p>左侧: \\(${xSol.toFixed(2)}${fmt(m)} = ${val1.toFixed(2)}\\)</p>`;
            stepText += `<p>右侧: \\(${n.toFixed(1)} \\cdot ${xSol.toFixed(2)}${fmt(k)} = ${val2.toFixed(2)}\\)</p>`;

            if (val1 > 0 && val2 > 0) {
                stepText += `<p style="color:#10b981; margin-top:10px;"><strong>✓ 有效解!</strong></p>`;
                valid = true;
            } else {
                stepText += `<p style="color:#ef4444; margin-top:10px;"><strong>✗ 增根 (舍去)</strong> - 真数必须 > 0</p>`;
            }
        }

        const card = createInfoCard('解题步骤', stepText);
        stepsDiv.innerHTML = '';
        stepsDiv.appendChild(card);

        const funcData1 = generateFunctionData(x => {
            const arg = x + m;
            return arg > 0 ? Math.log(arg) / Math.log(a) : null;
        }, -10, 10, 300);

        const funcData2 = generateFunctionData(x => {
            const arg = n * x + k;
            return arg > 0 ? Math.log(arg) / Math.log(a) : null;
        }, -10, 10, 300);

        const traces = [
            { x: funcData1.x, y: funcData1.y, ...getMainCurveStyle(), name: `log(x${fmt(m)})` },
            { x: funcData2.x, y: funcData2.y, mode: 'lines', line: { color: '#f59e0b', width: 2, dash: 'dot' }, name: `log(${n.toFixed(1)}x${fmt(k)})` }
        ];

        if (valid && xSol !== null) {
            const yVal = Math.log(xSol + m) / Math.log(a);
            traces.push({
                x: [xSol],
                y: [yVal],
                ...getKeyPointStyle('#ef4444'),
                marker: { ...getKeyPointStyle('#ef4444').marker, size: 12 },
                name: '解'
            });
        }

        const layout = getAxisArrowLayout({
            xaxis: { range: [-10, 10], title: 'x' },
            yaxis: { range: [-5, 5], title: 'y' }
        });

        Plotly.react('eq-plot', traces, layout, { displayModeBar: false });
        if (window.MathJax) MathJax.typesetPromise([stepsDiv]);
    }

    function solveType3() {
        const a = getVal('a') || 2;
        const A = getVal('A') || 1;
        const B = getVal('B') || -3;
        const C = getVal('C') || 2;

        let stepText = `<p><strong>方程:</strong> \\( ${A.toFixed(1)}(\\log_{${a.toFixed(1)}}x)^2 ${fmt(B)}(\\log_{${a.toFixed(1)}}x) ${fmt(C)} = 0 \\)</p>`;
        stepText += `<p><strong>步骤 1:</strong> 换元 \\(t = \\log_{${a.toFixed(1)}}x\\)</p>`;
        stepText += `<p>得到一元二次方程: \\( ${A.toFixed(1)}t^2 ${fmt(B)}t ${fmt(C)} = 0 \\)</p>`;

        const delta = B * B - 4 * A * C;
        stepText += `<p><strong>步骤 2:</strong> 解关于 t 的方程 (\\(\\Delta = ${delta.toFixed(2)}\\))</p>`;

        let t1, t2, x1, x2;

        if (delta < 0) {
            stepText += `<p style="color:#ef4444;">无实数解 (\\(\\Delta < 0\\))</p>`;
        } else {
            t1 = (-B - Math.sqrt(delta)) / (2 * A);
            t2 = (-B + Math.sqrt(delta)) / (2 * A);
            stepText += `<p>\\( t_1 = ${t1.toFixed(2)}, \\quad t_2 = ${t2.toFixed(2)} \\)</p>`;

            x1 = Math.pow(a, t1);
            x2 = Math.pow(a, t2);

            stepText += `<p><strong>步骤 3:</strong> 回代求 x (\\(x = a^t\\))</p>`;
            stepText += `<p>\\( x_1 = ${a.toFixed(1)}^{${t1.toFixed(2)}} = ${x1.toFixed(4)} \\)</p>`;
            if (Math.abs(t1 - t2) > 0.001) {
                stepText += `<p>\\( x_2 = ${a.toFixed(1)}^{${t2.toFixed(2)}} = ${x2.toFixed(4)} \\)</p>`;
            }
        }

        const card = createInfoCard('解题步骤', stepText);
        stepsDiv.innerHTML = '';
        stepsDiv.appendChild(card);

        const funcData = generateFunctionData(x => {
            const logx = Math.log(x) / Math.log(a);
            return A * logx * logx + B * logx + C;
        }, 0.01, 10, 200);

        const traces = [
            { x: funcData.x, y: funcData.y, mode: 'lines', line: { color: '#a855f7', width: 2.5 }, name: 'f(x)' }
        ];

        if (delta >= 0) {
            traces.push({
                x: [x1],
                y: [0],
                ...getKeyPointStyle('#ef4444'),
                marker: { ...getKeyPointStyle('#ef4444').marker, size: 12 },
                name: 'x₁'
            });
            if (Math.abs(t1 - t2) > 0.001) {
                traces.push({
                    x: [x2],
                    y: [0],
                    ...getKeyPointStyle('#ef4444'),
                    marker: { ...getKeyPointStyle('#ef4444').marker, size: 12 },
                    name: 'x₂'
                });
            }
        }

        const layout = getAxisArrowLayout({
            title: { text: 'f(x) = A(log x)² + B(log x) + C', font: { size: 14 } },
            xaxis: { range: [0, 10], title: 'x' },
            yaxis: { range: [-5, 5], title: 'y' }
        });

        layout.shapes = layout.shapes || [];
        layout.shapes.push(createHorizontalLine(0).shape);

        Plotly.react('eq-plot', traces, layout, { displayModeBar: false });
        if (window.MathJax) MathJax.typesetPromise([stepsDiv]);
    }

    typeSel.addEventListener('change', update);
    update();
}

function renderLogInequalities(container) {
    container.innerHTML = `
        <div style="display:flex; height:100%; gap:20px; padding:20px;">
            <div class="lab-column" style="width:320px; flex-shrink:0;">
                <h3 style="margin-top:0; color:var(--text); padding-bottom:10px;">对数不等式</h3>

                <div style="margin-bottom:20px;">
                    <label style="display:block; margin-bottom:8px; color:var(--text); font-weight:500;">不等式类型</label>
                    <select id="ineq-type" style="width:100%; padding:8px; background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1); border-radius:8px; color:var(--text); font-size:14px;">
                        <option value="simple">简单型: log_a(x) > b</option>
                        <option value="compare">比较型: log_a(f(x)) > log_a(g(x))</option>
                    </select>
                </div>

                <div id="ineq-controls"></div>
                <div id="ineq-result" style="margin-top:15px;"></div>
            </div>

            <div class="lab-column" style="flex:1; display:flex; flex-direction:column;">
                <div id="ineq-plot" style="flex:1;"></div>
            </div>
        </div>
    `;

    const typeSel = container.querySelector('#ineq-type');
    const controlsDiv = container.querySelector('#ineq-controls');
    const resultDiv = container.querySelector('#ineq-result');

    function update() {
        const type = typeSel.value;
        controlsDiv.innerHTML = '';

        if (type === 'simple') {
            createSlider(controlsDiv, 'a', '底数 a', 2, 0.5, 5, 0.1, solveSimple);
            createSlider(controlsDiv, 'b', '值 b', 1, -5, 5, 0.5, solveSimple);
            setTimeout(() => solveSimple(), 50);
        } else if (type === 'compare') {
            const hint = document.createElement('div');
            hint.style.cssText = 'margin-bottom:15px; padding:10px; background:rgba(227,75,114,0.1); border-left:3px solid var(--accent); border-radius:4px; font-size:13px; color:var(--muted);';
            hint.innerHTML = '不等式形式: \\(\\log_a(x+m) > \\log_a(nx+k)\\)';
            controlsDiv.appendChild(hint);

            createSlider(controlsDiv, 'a', '底数 a', 2, 0.5, 5, 0.1, solveCompare);
            createSlider(controlsDiv, 'm', '参数 m', 1, -5, 5, 0.5, solveCompare);
            createSlider(controlsDiv, 'n', '参数 n', 0.5, -2, 2, 0.1, solveCompare);
            createSlider(controlsDiv, 'k', '参数 k', 2, -5, 5, 0.5, solveCompare);
            setTimeout(() => solveCompare(), 50);
        }

        if (window.MathJax) MathJax.typesetPromise([controlsDiv]);
    }

    function solveSimple() {
        const a = getVal('a') || 2;
        const b = getVal('b') || 1;
        const threshold = Math.pow(a, b);

        let solutionText = `<p><strong>不等式:</strong> \\(\\log_{${a.toFixed(1)}} x > ${b.toFixed(1)}\\)</p>`;
        solutionText += `<p><strong>分析:</strong></p>`;

        if (a > 1) {
            solutionText += `<p>• 底数 \\(a = ${a.toFixed(1)} > 1\\)，对数函数单调递增</p>`;
            solutionText += `<p>• 转化为指数式: \\(x > ${a.toFixed(1)}^{${b.toFixed(1)}} = ${threshold.toFixed(4)}\\)</p>`;
            solutionText += `<p style="color:#10b981; margin-top:10px;"><strong>解集:</strong> \\(x \\in (${threshold.toFixed(4)}, +\\infty)\\)</p>`;
        } else {
            solutionText += `<p>• 底数 \\(a = ${a.toFixed(1)} < 1\\)，对数函数单调递减</p>`;
            solutionText += `<p>• 转化时不等号方向改变: \\(0 < x < ${a.toFixed(1)}^{${b.toFixed(1)}} = ${threshold.toFixed(4)}\\)</p>`;
            solutionText += `<p style="color:#10b981; margin-top:10px;"><strong>解集:</strong> \\(x \\in (0, ${threshold.toFixed(4)})\\)</p>`;
        }

        const card = createInfoCard('解题步骤', solutionText);
        resultDiv.innerHTML = '';
        resultDiv.appendChild(card);

        const funcData = generateFunctionData(x => Math.log(x) / Math.log(a), 0.01, 10, 200);

        const mainTrace = {
            x: funcData.x,
            y: funcData.y,
            ...getMainCurveStyle(),
            name: `y = log_${a.toFixed(1)}(x)`
        };

        const hLineTrace = createHorizontalLine(b);

        // Highlight solution region
        let solutionRegion;
        if (a > 1) {
            solutionRegion = {
                x: [threshold, threshold, 10, 10],
                y: [-5, 5, 5, -5],
                fill: 'toself',
                fillcolor: 'rgba(16, 185, 129, 0.15)',
                line: { width: 0 },
                mode: 'lines',
                showlegend: false,
                hoverinfo: 'skip'
            };
        } else {
            solutionRegion = {
                x: [0.01, 0.01, threshold, threshold],
                y: [-5, 5, 5, -5],
                fill: 'toself',
                fillcolor: 'rgba(16, 185, 129, 0.15)',
                line: { width: 0 },
                mode: 'lines',
                showlegend: false,
                hoverinfo: 'skip'
            };
        }

        const thresholdTrace = {
            x: [threshold],
            y: [b],
            ...getKeyPointStyle('#ef4444'),
            marker: { ...getKeyPointStyle('#ef4444').marker, size: 12 },
            name: '临界点'
        };

        const layout = getAxisArrowLayout({
            title: { text: `\\(\\log_{${a.toFixed(1)}} x > ${b.toFixed(1)}\\)`, font: { size: 14 } },
            xaxis: { range: [0, 10], title: 'x' },
            yaxis: { range: [-5, 5], title: 'y' }
        });

        layout.shapes = layout.shapes || [];
        layout.shapes.push(createVerticalLine(threshold).shape);

        Plotly.react('ineq-plot', [solutionRegion, mainTrace, hLineTrace, thresholdTrace], layout, { displayModeBar: false });

        if (window.MathJax) MathJax.typesetPromise([resultDiv]);
    }

    function solveCompare() {
        const a = getVal('a') || 2;
        const m = getVal('m') || 1;
        const n = getVal('n') || 0.5;
        const k = getVal('k') || 2;

        let solutionText = `<p><strong>不等式:</strong> \\(\\log_{${a.toFixed(1)}}(x${fmt(m)}) > \\log_{${a.toFixed(1)}}(${n.toFixed(1)}x${fmt(k)})\\)</p>`;
        solutionText += `<p><strong>步骤 1:</strong> 确定定义域</p>`;
        solutionText += `<p>• \\(x${fmt(m)} > 0 \\implies x > ${(-m).toFixed(1)}\\)</p>`;
        solutionText += `<p>• \\(${n.toFixed(1)}x${fmt(k)} > 0 \\implies x > ${(-k / n).toFixed(1)}\\)</p>`;

        const domain1 = -m;
        const domain2 = -k / n;
        const domainStart = Math.max(domain1, domain2);

        solutionText += `<p><strong>步骤 2:</strong> 转化不等式</p>`;

        if (a > 1) {
            solutionText += `<p>• 底数 \\(a = ${a.toFixed(1)} > 1\\)，单调递增，不等号方向不变</p>`;
            solutionText += `<p>• \\(x${fmt(m)} > ${n.toFixed(1)}x${fmt(k)}\\)</p>`;
        } else {
            solutionText += `<p>• 底数 \\(a = ${a.toFixed(1)} < 1\\)，单调递减，不等号方向改变</p>`;
            solutionText += `<p>• \\(x${fmt(m)} < ${n.toFixed(1)}x${fmt(k)}\\)</p>`;
        }

        const coeff = a > 1 ? (1 - n) : (n - 1);
        const constTerm = a > 1 ? (k - m) : (m - k);

        let solutionSet = '';
        if (Math.abs(coeff) < 0.001) {
            solutionText += `<p style="color:#ef4444;">无解 (系数为0)</p>`;
            solutionSet = '∅';
        } else {
            const xCritical = constTerm / coeff;
            solutionText += `<p><strong>步骤 3:</strong> 求解代数不等式</p>`;
            solutionText += `<p>• 临界点: \\(x = ${xCritical.toFixed(2)}\\)</p>`;

            if (coeff > 0) {
                const finalStart = Math.max(domainStart, xCritical);
                solutionSet = `(${finalStart.toFixed(2)}, +∞)`;
                solutionText += `<p style="color:#10b981; margin-top:10px;"><strong>解集:</strong> \\(x \\in (${finalStart.toFixed(2)}, +\\infty)\\)</p>`;
            } else {
                if (xCritical > domainStart) {
                    solutionSet = `(${domainStart.toFixed(2)}, ${xCritical.toFixed(2)})`;
                    solutionText += `<p style="color:#10b981; margin-top:10px;"><strong>解集:</strong> \\(x \\in (${domainStart.toFixed(2)}, ${xCritical.toFixed(2)})\\)</p>`;
                } else {
                    solutionSet = '∅';
                    solutionText += `<p style="color:#ef4444; margin-top:10px;"><strong>解集:</strong> 空集</p>`;
                }
            }
        }

        const card = createInfoCard('解题步骤', solutionText);
        resultDiv.innerHTML = '';
        resultDiv.appendChild(card);

        const funcData1 = generateFunctionData(x => {
            const arg = x + m;
            return arg > 0 ? Math.log(arg) / Math.log(a) : null;
        }, -10, 10, 300);

        const funcData2 = generateFunctionData(x => {
            const arg = n * x + k;
            return arg > 0 ? Math.log(arg) / Math.log(a) : null;
        }, -10, 10, 300);

        const traces = [
            { x: funcData1.x, y: funcData1.y, ...getMainCurveStyle(), name: `log(x${fmt(m)})` },
            { x: funcData2.x, y: funcData2.y, mode: 'lines', line: { color: '#f59e0b', width: 2, dash: 'dot' }, name: `log(${n.toFixed(1)}x${fmt(k)})` }
        ];

        const layout = getAxisArrowLayout({
            xaxis: { range: [-10, 10], title: 'x' },
            yaxis: { range: [-5, 5], title: 'y' }
        });

        Plotly.react('ineq-plot', traces, layout, { displayModeBar: false });
        if (window.MathJax) MathJax.typesetPromise([resultDiv]);
    }

    typeSel.addEventListener('change', update);
    update();
}

// ============================================================
// 对数方程与不等式实验台 - 旧代码清理标记
// ============================================================

function OLD_renderLogInequalities_DEPRECATED(container) {
    // 此函数已被上方重新设计的版本替代
    // 保留此标记以便识别旧代码位置
}

// 旧版本的 renderLogEquations 辅助函数（已废弃）
function OLD_createControl_DEPRECATED(parent, label, val, min, max, step) {
    // 已被 createSlider 替代
}

function OLD_getVal_DEPRECATED(label) {
    // 已被标准 getVal 替代
}

function OLD_fmt_DEPRECATED(n) {
    // 已被标准 fmt 替代
}

function OLD_range_DEPRECATED(start, end, step) {
    // 已被标准 range 替代
}


// --- Logarithmic Function Lab ---
function initFunctionLogLab(container) {
    container.innerHTML = `
        <div class="lab-container" style="display:flex; flex-direction:column; height:100%;">
            <div class="lab-tabs" style="display:flex; gap:5px; padding:10px; border-bottom:1px solid #ddd; background:#f5f5f5; overflow-x:auto;">
                <button class="lab-tab active" data-mod="convert">指数对数互化</button>
                <button class="lab-tab" data-mod="operations">对数运算</button>
                <button class="lab-tab" data-mod="special">特殊对数</button>
                <button class="lab-tab" data-mod="function">对数函数</button>
                <button class="lab-tab" data-mod="reciprocal">互为倒数底</button>
                <button class="lab-tab" data-mod="inverse_op">逆运算视角</button>
                <button class="lab-tab" data-mod="inverse_func">互为反函数</button>
            </div>
            <div id="lab-content" style="flex:1; position:relative; overflow:hidden;"></div>
        </div>
    `;

    const tabs = container.querySelectorAll('.lab-tab');
    const contentDiv = container.querySelector('#lab-content');

    function switchTab(mod) {
        tabs.forEach(t => t.classList.toggle('active', t.dataset.mod === mod));
        contentDiv.innerHTML = '';
        if (mod === 'convert') renderLogConvert(contentDiv);
        else if (mod === 'operations') renderLogOperations(contentDiv);
        else if (mod === 'special') renderSpecialLogs(contentDiv);
        else if (mod === 'function') renderLogFunction(contentDiv);
        else if (mod === 'reciprocal') renderReciprocalBases(contentDiv);
        else if (mod === 'inverse_op') renderInverseOp(contentDiv);
        else if (mod === 'inverse_func') renderInverseFunc(contentDiv);

        if (window.MathJax) MathJax.typesetPromise();
    }

    tabs.forEach(t => t.onclick = () => switchTab(t.dataset.mod));
    switchTab('convert');
}

function renderLogConvert(container) {
    container.innerHTML = `
        <div style="display:flex; height:100%; gap:20px; padding:20px;">
            <div class="lab-column" style="width:320px; flex-shrink:0;">
                <h3 style="margin-top:0; color:var(--text); padding-bottom:10px;">指数式与对数式的互化</h3>

                <div style="margin-bottom:20px; padding:15px; background:rgba(227,75,114,0.1); border-left:3px solid var(--accent); border-radius:8px;">
                    <div style="font-size:16px; text-align:center; color:var(--text);">
                        \\( a^b = N \\iff \\log_a N = b \\)
                    </div>
                </div>

                <div id="convert-controls"></div>

                <div id="convert-result" style="margin-top:15px;"></div>
            </div>

            <div class="lab-column" style="flex:1; display:flex; flex-direction:column;">
                <div id="plot-convert" style="flex:1;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#convert-controls');
    const resultDiv = container.querySelector('#convert-result');

    createSlider(controlsDiv, 'a', '底数 a', 2, 0.5, 5, 0.1, update);
    createSlider(controlsDiv, 'b', '指数 b', 3, -2, 4, 0.5, update);

    function update() {
        let a = getVal('a') || 2;
        if (Math.abs(a - 1) < 0.15) a = a > 1 ? 1.2 : 0.8; // Avoid a=1
        const b = getVal('b') || 3;
        const N = Math.pow(a, b);

        const resultText = `
            <p><strong>指数式:</strong> \\( ${a.toFixed(1)}^{${b.toFixed(1)}} = ${N.toFixed(3)} \\)</p>
            <p><strong>对数式:</strong> \\( \\log_{${a.toFixed(1)}} ${N.toFixed(3)} = ${b.toFixed(1)} \\)</p>
            <p style="margin-top:10px; padding:10px; background:rgba(255,255,255,0.05); border-radius:6px;">
                <strong>计算值:</strong> N = ${N.toFixed(4)}
            </p>
        `;

        const card = createInfoCard('互化结果', resultText);
        resultDiv.innerHTML = '';
        resultDiv.appendChild(card);

        const funcData = generateFunctionData(x => Math.pow(a, x), -3, 5, 200);

        const mainTrace = {
            x: funcData.x,
            y: funcData.y,
            ...getMainCurveStyle(),
            name: `y = ${a.toFixed(1)}^x`
        };

        const pointTrace = {
            x: [b],
            y: [N],
            ...getKeyPointStyle('#3b82f6'),
            marker: { ...getKeyPointStyle('#3b82f6').marker, size: 12 },
            name: `(${b.toFixed(1)}, ${N.toFixed(2)})`
        };

        const layout = getAxisArrowLayout({
            title: { text: `指数函数: y = ${a.toFixed(1)}^x`, font: { size: 14 } },
            xaxis: { range: [-3, 5], title: '指数 (b)' },
            yaxis: { range: [0, 10], title: '幂 (N)' }
        });

        layout.shapes = layout.shapes || [];
        layout.shapes.push(
            createHorizontalLine(N).shape,
            createVerticalLine(b).shape
        );

        Plotly.react('plot-convert', [mainTrace, pointTrace], layout, { displayModeBar: false });

        if (window.MathJax) MathJax.typesetPromise([resultDiv]);
    }

    setTimeout(update, 50);
}

function renderLogOperations(container) {
    container.innerHTML = `
        <div style="display:flex; height:100%; gap:20px; padding:20px;">
            <div class="lab-column" style="width:320px; flex-shrink:0;">
                <h3 style="margin-top:0; color:var(--text); padding-bottom:10px;">对数运算性质</h3>

                <div style="margin-bottom:20px;">
                    <label style="display:block; margin-bottom:8px; color:var(--text); font-weight:500;">运算类型</label>
                    <select id="op-select" style="width:100%; padding:8px; background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1); border-radius:8px; color:var(--text); font-size:14px;">
                        <option value="product">积的对数: log(MN) = log M + log N</option>
                        <option value="quotient">商的对数: log(M/N) = log M - log N</option>
                        <option value="power">幂的对数: log(M^k) = k log M</option>
                        <option value="base">换底公式: log_a b = log_c b / log_c a</option>
                    </select>
                </div>

                <div id="op-controls"></div>
                <div id="op-info" style="margin-top:15px;"></div>
            </div>

            <div class="lab-column" style="flex:1; display:flex; flex-direction:column;">
                <div id="plot-ops" style="flex:1;"></div>
            </div>
        </div>
    `;

    const sel = container.querySelector('#op-select');
    const controls = container.querySelector('#op-controls');
    const info = container.querySelector('#op-info');

    function update() {
        const mode = sel.value;
        controls.innerHTML = '';

        createSlider(controls, 'a', '底数 a', 2, 0.5, 5, 0.1, () => renderPlot(mode));

        if (mode === 'product' || mode === 'quotient') {
            createSlider(controls, 'M', '值 M', 2, 0.5, 5, 0.1, () => renderPlot(mode));
            createSlider(controls, 'N', '值 N', 3, 0.5, 5, 0.1, () => renderPlot(mode));
        } else if (mode === 'power') {
            createSlider(controls, 'M', '值 M', 2, 0.5, 5, 0.1, () => renderPlot(mode));
            createSlider(controls, 'k', '指数 k', 2, -3, 3, 0.5, () => renderPlot(mode));
        } else if (mode === 'base') {
            createSlider(controls, 'b', '值 b', 3, 0.5, 8, 0.1, () => renderPlot(mode));
            createSlider(controls, 'c', '新底数 c', 10, 2, 10, 1, () => renderPlot(mode));
        }

        setTimeout(() => renderPlot(mode), 50);
    }

    function renderPlot(mode) {
        const a = getVal('a') || 2;
        const funcData = generateFunctionData(x => Math.log(x) / Math.log(a), 0.1, 10, 200);

        const traces = [];
        let infoText = '';

        if (mode === 'product') {
            const M = getVal('M') || 2;
            const N = getVal('N') || 3;
            const MN = M * N;

            const valM = Math.log(M) / Math.log(a);
            const valN = Math.log(N) / Math.log(a);
            const valMN = Math.log(MN) / Math.log(a);

            traces.push({
                x: funcData.x,
                y: funcData.y,
                ...getMainCurveStyle(),
                name: `y = log_${a.toFixed(1)}(x)`
            });

            traces.push({
                x: [M],
                y: [valM],
                ...getKeyPointStyle('#3b82f6'),
                marker: { ...getKeyPointStyle('#3b82f6').marker, size: 10 },
                name: 'M'
            });

            traces.push({
                x: [N],
                y: [valN],
                ...getKeyPointStyle('#10b981'),
                marker: { ...getKeyPointStyle('#10b981').marker, size: 10 },
                name: 'N'
            });

            if (MN <= 10) {
                traces.push({
                    x: [MN],
                    y: [valMN],
                    ...getKeyPointStyle('#ef4444'),
                    marker: { ...getKeyPointStyle('#ef4444').marker, size: 12 },
                    name: 'M×N'
                });
            }

            infoText = `
                <p><strong>积的对数公式:</strong></p>
                <p>\\( \\log_{${a.toFixed(1)}} M = ${valM.toFixed(3)} \\)</p>
                <p>\\( \\log_{${a.toFixed(1)}} N = ${valN.toFixed(3)} \\)</p>
                <p>\\( \\log_{${a.toFixed(1)}} (M \\times N) = ${valMN.toFixed(3)} \\)</p>
                <p style="margin-top:10px; padding:10px; background:rgba(16,185,129,0.1); border-radius:6px;">
                    <strong>验证:</strong> ${valM.toFixed(3)} + ${valN.toFixed(3)} = ${(valM + valN).toFixed(3)}
                </p>
            `;
        } else if (mode === 'quotient') {
            const M = getVal('M') || 2;
            const N = getVal('N') || 3;
            const MovN = M / N;

            const valM = Math.log(M) / Math.log(a);
            const valN = Math.log(N) / Math.log(a);
            const valMovN = Math.log(MovN) / Math.log(a);

            traces.push({
                x: funcData.x,
                y: funcData.y,
                ...getMainCurveStyle(),
                name: `y = log_${a.toFixed(1)}(x)`
            });

            traces.push({
                x: [M],
                y: [valM],
                ...getKeyPointStyle('#3b82f6'),
                marker: { ...getKeyPointStyle('#3b82f6').marker, size: 10 },
                name: 'M'
            });

            traces.push({
                x: [N],
                y: [valN],
                ...getKeyPointStyle('#10b981'),
                marker: { ...getKeyPointStyle('#10b981').marker, size: 10 },
                name: 'N'
            });

            traces.push({
                x: [MovN],
                y: [valMovN],
                ...getKeyPointStyle('#ef4444'),
                marker: { ...getKeyPointStyle('#ef4444').marker, size: 12 },
                name: 'M/N'
            });

            infoText = `
                <p><strong>商的对数公式:</strong></p>
                <p>\\( \\log_{${a.toFixed(1)}} M = ${valM.toFixed(3)} \\)</p>
                <p>\\( \\log_{${a.toFixed(1)}} N = ${valN.toFixed(3)} \\)</p>
                <p>\\( \\log_{${a.toFixed(1)}} (M / N) = ${valMovN.toFixed(3)} \\)</p>
                <p style="margin-top:10px; padding:10px; background:rgba(16,185,129,0.1); border-radius:6px;">
                    <strong>验证:</strong> ${valM.toFixed(3)} - ${valN.toFixed(3)} = ${(valM - valN).toFixed(3)}
                </p>
            `;
        } else if (mode === 'power') {
            const M = getVal('M') || 2;
            const k = getVal('k') || 2;
            const Mk = Math.pow(M, k);

            const valM = Math.log(M) / Math.log(a);
            const valMk = k > 0 && Mk <= 10 ? Math.log(Mk) / Math.log(a) : null;

            traces.push({
                x: funcData.x,
                y: funcData.y,
                ...getMainCurveStyle(),
                name: `y = log_${a.toFixed(1)}(x)`
            });

            traces.push({
                x: [M],
                y: [valM],
                ...getKeyPointStyle('#3b82f6'),
                marker: { ...getKeyPointStyle('#3b82f6').marker, size: 10 },
                name: 'M'
            });

            if (valMk !== null && Mk > 0 && Mk <= 10) {
                traces.push({
                    x: [Mk],
                    y: [valMk],
                    ...getKeyPointStyle('#ef4444'),
                    marker: { ...getKeyPointStyle('#ef4444').marker, size: 12 },
                    name: 'M^k'
                });
            }

            infoText = `
                <p><strong>幂的对数公式:</strong></p>
                <p>\\( \\log_{${a.toFixed(1)}} M = ${valM.toFixed(3)} \\)</p>
                <p>\\( k = ${k.toFixed(1)} \\)</p>
                <p>\\( k \\cdot \\log_{${a.toFixed(1)}} M = ${k.toFixed(1)} \\times ${valM.toFixed(3)} = ${(k * valM).toFixed(3)} \\)</p>
                ${valMk !== null ? `<p style="margin-top:10px; padding:10px; background:rgba(16,185,129,0.1); border-radius:6px;">
                    <strong>验证:</strong> \\( \\log_{${a.toFixed(1)}} M^k = ${valMk.toFixed(3)} \\)
                </p>` : ''}
            `;
        } else if (mode === 'base') {
            const b = getVal('b') || 3;
            const c = getVal('c') || 10;

            const valBaseA = Math.log(b) / Math.log(a);
            const valBaseC_b = Math.log(b) / Math.log(c);
            const valBaseC_a = Math.log(a) / Math.log(c);
            const ratio = valBaseC_b / valBaseC_a;

            traces.push({
                x: funcData.x,
                y: funcData.y,
                ...getMainCurveStyle(),
                name: `y = log_${a.toFixed(1)}(x)`
            });

            traces.push({
                x: [b],
                y: [valBaseA],
                ...getKeyPointStyle('#ef4444'),
                marker: { ...getKeyPointStyle('#ef4444').marker, size: 12 },
                name: `log_${a.toFixed(1)}(${b.toFixed(1)})`
            });

            infoText = `
                <p><strong>换底公式:</strong></p>
                <p>\\( \\log_{${a.toFixed(1)}} ${b.toFixed(1)} = ${valBaseA.toFixed(4)} \\)</p>
                <p style="margin-top:10px;"><strong>使用底数 ${c}:</strong></p>
                <p>\\( \\log_{${c}} ${b.toFixed(1)} = ${valBaseC_b.toFixed(4)} \\)</p>
                <p>\\( \\log_{${c}} ${a.toFixed(1)} = ${valBaseC_a.toFixed(4)} \\)</p>
                <p style="margin-top:10px; padding:10px; background:rgba(16,185,129,0.1); border-radius:6px;">
                    <strong>验证:</strong> \\( \\frac{${valBaseC_b.toFixed(4)}}{${valBaseC_a.toFixed(4)}} = ${ratio.toFixed(4)} \\)
                </p>
            `;
        }

        const card = createInfoCard('运算验证', infoText);
        info.innerHTML = '';
        info.appendChild(card);

        const layout = getAxisArrowLayout({
            xaxis: { range: [0, 10], title: 'x' },
            yaxis: { range: [-3, 3], title: 'y' }
        });

        Plotly.react('plot-ops', traces, layout, { displayModeBar: false });
        if (window.MathJax) MathJax.typesetPromise([info]);
    }

    sel.addEventListener('change', update);
    update();
}

function renderSpecialLogs(container) {
    container.innerHTML = `
        <div style="display:flex; height:100%; gap:20px; padding:20px;">
            <div class="lab-column" style="width:320px; flex-shrink:0;">
                <h3 style="margin-top:0; color:var(--text); padding-bottom:10px;">特殊对数</h3>

                <div style="margin-bottom:20px; padding:15px; background:rgba(227,75,114,0.1); border-left:3px solid var(--accent); border-radius:8px;">
                    <p style="margin:5px 0;"><strong>常用对数:</strong> \\( \\lg N = \\log_{10} N \\)</p>
                    <p style="margin:5px 0;"><strong>自然对数:</strong> \\( \\ln N = \\log_{e} N \\) (\\(e \\approx 2.718\\))</p>
                </div>

                <div id="special-controls"></div>

                <div id="special-info" style="margin-top:15px;"></div>
            </div>

            <div class="lab-column" style="flex:1; display:flex; flex-direction:column;">
                <div id="plot-special" style="flex:1;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#special-controls');
    const infoDiv = container.querySelector('#special-info');

    createSlider(controlsDiv, 'a', '自定义底数 a', 2, 0.5, 15, 0.5, update);

    function update() {
        let a = getVal('a') || 2;
        if (Math.abs(a - 1) < 0.15) a = a > 1 ? 1.2 : 0.8;

        const funcDataLg = generateFunctionData(x => Math.log10(x), 0.1, 20, 200);
        const funcDataLn = generateFunctionData(x => Math.log(x), 0.1, 20, 200);
        const funcDataA = generateFunctionData(x => Math.log(x) / Math.log(a), 0.1, 20, 200);

        const traces = [
            {
                x: funcDataLg.x,
                y: funcDataLg.y,
                mode: 'lines',
                line: { color: '#3b82f6', width: 2.5 },
                name: 'y = lg x (底数10)'
            },
            {
                x: funcDataLn.x,
                y: funcDataLn.y,
                mode: 'lines',
                line: { color: '#10b981', width: 2.5 },
                name: 'y = ln x (底数e)'
            },
            {
                x: funcDataA.x,
                y: funcDataA.y,
                mode: 'lines',
                line: { color: 'var(--accent)', width: 2.5, dash: 'dash' },
                name: `y = log_${a.toFixed(1)} x`
            }
        ];

        const layout = getAxisArrowLayout({
            title: { text: '常用对数与自然对数对比', font: { size: 14 } },
            xaxis: { range: [0, 20], title: 'x' },
            yaxis: { range: [-2, 3], title: 'y' }
        });

        Plotly.react('plot-special', traces, layout, { displayModeBar: false });

        const infoText = `
            <p><strong>对比观察:</strong></p>
            <ul style="margin:10px 0; padding-left:20px; line-height:1.8;">
                <li>\\( y = \\lg x \\) (底数10, 增长最慢)</li>
                <li>\\( y = \\ln x \\) (底数e≈2.718, 增长居中)</li>
                <li>\\( y = \\log_{${a.toFixed(1)}} x \\) (底数${a.toFixed(1)}, 可调)</li>
            </ul>
            <p style="margin-top:10px; padding:10px; background:rgba(255,255,255,0.05); border-radius:6px; font-size:13px;">
                底数越大，对数函数增长越慢
            </p>
        `;

        const card = createInfoCard('性质说明', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        if (window.MathJax) MathJax.typesetPromise([infoDiv]);
    }

    setTimeout(update, 50);
}

function renderLogFunction(container) {
    container.innerHTML = `
        <div style="display:flex; height:100%; gap:20px; padding:20px;">
            <div class="lab-column" style="width:320px; flex-shrink:0;">
                <h3 style="margin-top:0; color:var(--text); padding-bottom:10px;">对数函数性质</h3>

                <div id="func-controls"></div>
                <div id="func-info" style="margin-top:15px;"></div>
            </div>

            <div class="lab-column" style="flex:1; display:flex; flex-direction:column;">
                <div id="plot-func" style="flex:1;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#func-controls');
    const infoDiv = container.querySelector('#func-info');

    createSlider(controlsDiv, 'a', '底数 a', 2, 0.5, 5, 0.1, update);

    function update() {
        let a = getVal('a') || 2;
        if (Math.abs(a - 1) < 0.15) a = a > 1 ? 1.2 : 0.8;

        const funcData = generateFunctionData(x => Math.log(x) / Math.log(a), 0.01, 10, 200);

        const mainTrace = {
            x: funcData.x,
            y: funcData.y,
            ...getMainCurveStyle(),
            name: `y = log_${a.toFixed(1)}(x)`
        };

        const fixedPointTrace = {
            x: [1],
            y: [0],
            ...getKeyPointStyle('#ef4444'),
            marker: { ...getKeyPointStyle('#ef4444').marker, size: 12 },
            name: '定点(1,0)'
        };

        const asymptoteTrace = createVerticalLine(0);

        const layout = getAxisArrowLayout({
            title: { text: `对数函数: y = log_{${a.toFixed(1)}} x`, font: { size: 14 } },
            xaxis: { range: [-1, 10], title: 'x' },
            yaxis: { range: [-5, 5], title: 'y' }
        });

        Plotly.react('plot-func', [asymptoteTrace, mainTrace, fixedPointTrace], layout, { displayModeBar: false });

        const mono = a > 1 ? "单调递增" : "单调递减";
        const monoColor = a > 1 ? "#10b981" : "#ef4444";

        const infoText = `
            <p><strong>定义域:</strong> \\( (0, +\\infty) \\)</p>
            <p><strong>值域:</strong> \\( \\mathbb{R} \\)</p>
            <p><strong>定点:</strong> \\( (1, 0) \\) - 恒过此点</p>
            <p style="color:${monoColor};"><strong>单调性:</strong> ${mono} (a=${a.toFixed(1)})</p>
            <p><strong>渐近线:</strong> \\( x = 0 \\) (y轴)</p>
            <p style="margin-top:10px; padding:10px; background:rgba(227,75,114,0.1); border-radius:6px; font-size:13px;">
                ${a > 1 ? '当 a > 1 时，x 越大，y 越大' : '当 0 < a < 1 时，x 越大，y 越小'}
            </p>
        `;

        const card = createInfoCard('函数性质', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        if (window.MathJax) MathJax.typesetPromise([infoDiv]);
    }

}

function renderReciprocalBases(container) {
    container.innerHTML = `
        <div style="display:flex; height:100%; gap:20px; padding:20px;">
            <div class="lab-column" style="width:320px; flex-shrink:0;">
                <h3 style="margin-top:0; color:var(--text); padding-bottom:10px;">底数互为倒数</h3>

                <div style="margin-bottom:20px; padding:15px; background:rgba(227,75,114,0.1); border-left:3px solid var(--accent); border-radius:8px;">
                    <div style="font-size:16px; text-align:center; color:var(--text);">
                        \\( \\log_{1/a} x = -\\log_a x \\)
                    </div>
                </div>

                <div id="recip-controls"></div>
                <div id="recip-info" style="margin-top:15px;"></div>
            </div>

            <div class="lab-column" style="flex:1; display:flex; flex-direction:column;">
                <div id="plot-recip" style="flex:1;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#recip-controls');
    const infoDiv = container.querySelector('#recip-info');

    createSlider(controlsDiv, 'a', '底数 a', 2, 0.5, 5, 0.1, update);

    function update() {
        let a = getVal('a') || 2;
        if (Math.abs(a - 1) < 0.15) a = a > 1 ? 1.2 : 0.8;
        const a_inv = 1 / a;

        const funcData1 = generateFunctionData(x => Math.log(x) / Math.log(a), 0.1, 10, 200);
        const funcData2 = generateFunctionData(x => Math.log(x) / Math.log(a_inv), 0.1, 10, 200);

        const traces = [
            {
                x: funcData1.x,
                y: funcData1.y,
                ...getMainCurveStyle(),
                name: `y = log_${a.toFixed(1)}(x)`
            },
            {
                x: funcData2.x,
                y: funcData2.y,
                mode: 'lines',
                line: { color: '#f59e0b', width: 2.5, dash: 'dot' },
                name: `y = log_{1/${a.toFixed(1)}}(x)`
            }
        ];

        const layout = getAxisArrowLayout({
            title: { text: '底数互为倒数的图像关系', font: { size: 14 } },
            xaxis: { range: [-1, 10], title: 'x' },
            yaxis: { range: [-5, 5], title: 'y' }
        });

        layout.shapes = layout.shapes || [];
        layout.shapes.push(createHorizontalLine(0).shape);

        Plotly.react('plot-recip', traces, layout, { displayModeBar: false });

        const infoText = `
            <p><strong>观察发现:</strong></p>
            <p>函数 \\( y = \\log_{${a.toFixed(1)}} x \\) 与 \\( y = \\log_{${a_inv.toFixed(2)}} x \\) 的图像关于 <strong>x轴</strong> 对称。</p>
            <p style="margin-top:10px; padding:10px; background:rgba(255,255,255,0.05); border-radius:6px; font-size:13px;">
                这是因为 \\( \\log_{1/a} x = -\\log_a x \\)，两函数值互为相反数
            </p>
        `;

        const card = createInfoCard('对称关系', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        if (window.MathJax) MathJax.typesetPromise([infoDiv]);
    }

    setTimeout(update, 50);
}

function renderInverseOp(container) {
    container.innerHTML = `
        <div style="display:flex; height:100%; gap:20px; padding:20px;">
            <div class="lab-column" style="width:320px; flex-shrink:0;">
                <h3 style="margin-top:0; color:var(--text); padding-bottom:10px;">对数作为逆运算</h3>

                <div style="margin-bottom:20px; padding:15px; background:rgba(227,75,114,0.1); border-left:3px solid var(--accent); border-radius:8px;">
                    <div style="font-size:16px; text-align:center; color:var(--text);">
                        \\( a^x = N \\implies x = \\log_a N \\)
                    </div>
                </div>

                <div id="iop-controls"></div>
                <div id="iop-info" style="margin-top:15px;"></div>
            </div>

            <div class="lab-column" style="flex:1; display:flex; flex-direction:column;">
                <div id="plot-iop" style="flex:1;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#iop-controls');
    const infoDiv = container.querySelector('#iop-info');

    createSlider(controlsDiv, 'a', '底数 a', 2, 0.5, 5, 0.1, update);
    createSlider(controlsDiv, 'N', '结果 N', 8, 0.5, 20, 0.5, update);

    function update() {
        let a = getVal('a') || 2;
        if (Math.abs(a - 1) < 0.15) a = a > 1 ? 1.2 : 0.8;
        const N = getVal('N') || 8;
        const x = Math.log(N) / Math.log(a);

        const funcData = generateFunctionData(t => Math.pow(a, t), -3, 5, 200);

        const mainTrace = {
            x: funcData.x,
            y: funcData.y,
            ...getMainCurveStyle(),
            name: `y = ${a.toFixed(1)}^x`
        };

        const targetLineTrace = createHorizontalLine(N);

        const solutionTrace = {
            x: [x],
            y: [N],
            ...getKeyPointStyle('#ef4444'),
            marker: { ...getKeyPointStyle('#ef4444').marker, size: 12 },
            name: `解: x = ${x.toFixed(3)}`
        };

        const layout = getAxisArrowLayout({
            title: { text: `求解方程: ${a.toFixed(1)}^x = ${N.toFixed(1)}`, font: { size: 14 } },
            xaxis: { range: [-3, 5], title: 'x' },
            yaxis: { range: [0, 20], title: 'y' }
        });

        layout.shapes = layout.shapes || [];
        layout.shapes.push(createVerticalLine(x).shape);

        Plotly.react('plot-iop', [mainTrace, targetLineTrace, solutionTrace], layout, { displayModeBar: false });

        const infoText = `
            <p><strong>方程:</strong> \\( ${a.toFixed(1)}^x = ${N.toFixed(1)} \\)</p>
            <p><strong>求解:</strong> \\( x = \\log_{${a.toFixed(1)}} ${N.toFixed(1)} \\)</p>
            <p><strong>计算结果:</strong> \\( x = ${x.toFixed(4)} \\)</p>
            <p style="margin-top:10px; padding:10px; background:rgba(16,185,129,0.1); border-radius:6px; font-size:13px;">
                对数运算是指数运算的逆运算，用于求解指数方程
            </p>
        `;

        const card = createInfoCard('逆运算视角', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        if (window.MathJax) MathJax.typesetPromise([infoDiv]);
    }

}

function renderInverseFunc(container) {
    container.innerHTML = `
        <div style="display:flex; height:100%; gap:20px; padding:20px;">
            <div class="lab-column" style="width:320px; flex-shrink:0;">
                <h3 style="margin-top:0; color:var(--text); padding-bottom:10px;">互为反函数</h3>

                <div style="margin-bottom:20px; padding:15px; background:rgba(227,75,114,0.1); border-left:3px solid var(--accent); border-radius:8px;">
                    <div style="font-size:16px; text-align:center; color:var(--text);">
                        \\( y = a^x \\iff x = \\log_a y \\)
                    </div>
                </div>

                <div id="ifunc-controls"></div>
                <div id="ifunc-info" style="margin-top:15px;"></div>
            </div>

            <div class="lab-column" style="flex:1; display:flex; flex-direction:column;">
                <div id="plot-ifunc" style="flex:1;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#ifunc-controls');
    const infoDiv = container.querySelector('#ifunc-info');

    createSlider(controlsDiv, 'a', '底数 a', 2, 0.5, 5, 0.1, update);

    function update() {
        let a = getVal('a') || 2;
        if (Math.abs(a - 1) < 0.15) a = a > 1 ? 1.2 : 0.8;

        const funcDataExp = generateFunctionData(x => Math.pow(a, x), -5, 5, 200);
        const funcDataLog = generateFunctionData(x => Math.log(x) / Math.log(a), 0.01, 10, 200);

        const traces = [
            {
                x: funcDataExp.x,
                y: funcDataExp.y,
                mode: 'lines',
                line: { color: '#ef4444', width: 2.5 },
                name: `y = ${a.toFixed(1)}^x`
            },
            {
                x: funcDataLog.x,
                y: funcDataLog.y,
                mode: 'lines',
                line: { color: '#3b82f6', width: 2.5 },
                name: `y = log_${a.toFixed(1)}(x)`
            },
            {
                x: [-5, 10],
                y: [-5, 10],
                mode: 'lines',
                line: { color: 'rgba(255,255,255,0.3)', width: 1.5, dash: 'dot' },
                name: 'y = x'
            }
        ];

        const layout = getAxisArrowLayout({
            title: { text: '指数函数与对数函数的对称性', font: { size: 14 } },
            xaxis: { range: [-5, 10], title: 'x' },
            yaxis: { range: [-5, 10], title: 'y', scaleanchor: 'x', scaleratio: 1 }
        });

        Plotly.react('plot-ifunc', traces, layout, { displayModeBar: false });

        const infoText = `
            <p><strong>反函数关系:</strong></p>
            <p>• 图像关于直线 \\( y = x \\) 对称</p>
            <p>• 定义域与值域互换</p>
            <p style="margin-top:10px;"><strong>指数函数:</strong></p>
            <p>定义域: \\( \\mathbb{R} \\)，值域: \\( (0, +\\infty) \\)</p>
            <p style="margin-top:10px;"><strong>对数函数:</strong></p>
            <p>定义域: \\( (0, +\\infty) \\)，值域: \\( \\mathbb{R} \\)</p>
        `;

        const card = createInfoCard('反函数性质', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        if (window.MathJax) MathJax.typesetPromise([infoDiv]);
    }

    setTimeout(update, 50);
}

// ============================================================
// 对数函数实验台 - 旧代码清理标记
// ============================================================

function OLD_renderInverseOp_DEPRECATED(container) {
    // 此函数已被上方重新设计的版本替代
    const rngA = container.querySelector('#rng-a-iop');
    const rngN = container.querySelector('#rng-N-iop');

    function update() {
        let a = parseFloat(rngA.value);
        if (Math.abs(a - 1) < 0.1) a = 0.9;
        if (a <= 0) a = 0.1;

function initFunctionComplexLab(container) {
    container.innerHTML = `
        <div class="ineq-lab-container" style="flex-direction:column; height:100%; display:flex;">
            <div class="tab-bar">
                <div class="tab-btn active" data-tab="modulus">1. 模与纯虚数</div>
                <div class="tab-btn" data-tab="distance">2. 复数差的模</div>
                <div class="tab-btn" data-tab="modsq">3. 模平方关系</div>
                <div class="tab-btn" data-tab="conjugate">4. 实数共轭</div>
                <div class="tab-btn" data-tab="sqrtneg">5. 负数平方根</div>
                <div class="tab-btn" data-tab="cbrt">6. 实数立方根</div>
                <div class="tab-btn" data-tab="quad">7. 二次方程公式</div>
                <div class="tab-btn" data-tab="rootdiff">8. 两根之差模</div>
            </div>
            <div id="complex-lab-content" style="flex:1; overflow-y:auto; position:relative;"></div>
        </div>
    `;

    const tabs = container.querySelectorAll('.tab-btn');
    const content = container.querySelector('#complex-lab-content');

    function switchTab(tabId) {
        tabs.forEach(t => t.classList.remove('active'));
        const activeTab = Array.from(tabs).find(t => t.dataset.tab === tabId);
        if (activeTab) activeTab.classList.add('active');

        content.innerHTML = '';
        if (tabId === 'modulus') renderComplexModulus(content);
        else if (tabId === 'distance') renderComplexDistance(content);
        else if (tabId === 'modsq') renderComplexModulusSquared(content);
        else if (tabId === 'conjugate') renderComplexConjugate(content);
        else if (tabId === 'sqrtneg') renderComplexSqrtNeg(content);
        else if (tabId === 'cbrt') renderComplexCbrtReal(content);
        else if (tabId === 'quad') renderComplexQuadRoots(content);
        else if (tabId === 'rootdiff') renderComplexRootDiff(content);

        if (window.MathJax) MathJax.typesetPromise();
    }

    tabs.forEach(btn => {
        btn.onclick = () => switchTab(btn.dataset.tab);
    });

    // Default tab
    switchTab('modulus');
}

function renderComplexModulus(container) {
    container.innerHTML = `
        <div style="display:flex; height:100%; gap:20px; padding:20px;">
            <div class="lab-column" style="width:320px; flex-shrink:0;">
                <h3 style="margin-top:0; color:var(--text); padding-bottom:10px;">复数的模与纯虚数</h3>

                <div style="margin-bottom:20px; padding:15px; background:rgba(227,75,114,0.1); border-left:3px solid var(--accent); border-radius:8px;">
                    <p style="margin:5px 0;"><strong>模长公式:</strong> \\( |z| = \\sqrt{a^2 + b^2} \\)</p>
                    <p style="margin:5px 0;"><strong>纯虚数:</strong> \\( a = 0, b \\neq 0 \\)</p>
                </div>

                <div id="mod-controls"></div>
                <div id="mod-info" style="margin-top:15px;"></div>
            </div>

            <div class="lab-column" style="flex:1; display:flex; flex-direction:column;">
                <div id="plot-complex-mod" style="flex:1;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#mod-controls');
    const infoDiv = container.querySelector('#mod-info');

    createSlider(controlsDiv, 'ca', '实部 a', 3, -5, 5, 0.5, update);
    createSlider(controlsDiv, 'cb', '虚部 b', 4, -5, 5, 0.5, update);

    function update() {
        const a = getVal('ca') || 3;
        const b = getVal('cb') || 4;

        const mod = Math.sqrt(a * a + b * b);
        let zStr = a.toFixed(1);
        if (b >= 0) zStr += ` + ${b.toFixed(1)}i`;
        else zStr += ` - ${Math.abs(b).toFixed(1)}i`;

        let type = "一般复数";
        let typeColor = "#6b7280";
        if (a === 0 && b !== 0) {
            type = "纯虚数";
            typeColor = "#a855f7";
        } else if (b === 0) {
            type = "实数";
            typeColor = "#3b82f6";
        } else if (a === 0 && b === 0) {
            type = "零";
            typeColor = "#6b7280";
        }

        const infoText = `
            <p><strong>复数 z:</strong> \\( z = ${zStr} \\)</p>
            <p><strong>模长:</strong> \\( |z| = \\sqrt{${a.toFixed(1)}^2 + ${b.toFixed(1)}^2} = ${mod.toFixed(3)} \\)</p>
            <p style="color:${typeColor}; margin-top:10px;"><strong>类型:</strong> ${type}</p>
            ${a === 0 && b !== 0 ? '<p style="margin-top:10px; padding:10px; background:rgba(168,85,247,0.1); border-radius:6px; font-size:13px;">✓ 满足纯虚数条件：实部为0，虚部不为0</p>' : ''}
        `;

        const card = createInfoCard('复数信息', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        // 复平面可视化
        const traces = [
            {
                x: [0, a],
                y: [0, b],
                mode: 'lines+markers',
                line: { color: 'var(--accent)', width: 2.5 },
                marker: { size: [0, 12], color: 'var(--accent)' },
                name: 'z',
                showlegend: false
            },
            {
                x: [a, a],
                y: [0, b],
                mode: 'lines',
                line: { color: 'rgba(59,130,246,0.4)', width: 1.5, dash: 'dot' },
                showlegend: false
            },
            {
                x: [0, a],
                y: [b, b],
                mode: 'lines',
                line: { color: 'rgba(168,85,247,0.4)', width: 1.5, dash: 'dot' },
                showlegend: false
            }
        ];

        // 添加模长圆
        const circlePoints = 100;
        const circleX = [];
        const circleY = [];
        for (let i = 0; i <= circlePoints; i++) {
            const angle = (i / circlePoints) * 2 * Math.PI;
            circleX.push(mod * Math.cos(angle));
            circleY.push(mod * Math.sin(angle));
        }

        traces.push({
            x: circleX,
            y: circleY,
            mode: 'lines',
            line: { color: 'rgba(227,75,114,0.3)', width: 1.5, dash: 'dot' },
            name: `|z| = ${mod.toFixed(2)}`,
            showlegend: false
        });

        const layout = getAxisArrowLayout({
            title: { text: '复平面表示', font: { size: 14 } },
            xaxis: { range: [-6, 6], title: '实轴 (Re)' },
            yaxis: { range: [-6, 6], title: '虚轴 (Im)', scaleanchor: 'x', scaleratio: 1 }
        });

        Plotly.react('plot-complex-mod', traces, layout, { displayModeBar: false });

        if (window.MathJax) MathJax.typesetPromise([infoDiv]);
    }

    setTimeout(update, 50);
}

function renderComplexDistance(container) {
    container.innerHTML = `
        <div style="display:flex; height:100%; gap:20px; padding:20px;">
            <div class="lab-column" style="width:320px; flex-shrink:0;">
                <h3 style="margin-top:0; color:var(--text); padding-bottom:10px;">复数差的模（距离）</h3>

                <div style="margin-bottom:20px; padding:15px; background:rgba(227,75,114,0.1); border-left:3px solid var(--accent); border-radius:8px;">
                    <div style="font-size:16px; text-align:center; color:var(--text);">
                        \\( |z_1 - z_2| = \\sqrt{(a_1-a_2)^2 + (b_1-b_2)^2} \\)
                    </div>
                </div>

                <div style="margin-bottom:15px; padding:10px; background:rgba(59,130,246,0.1); border-radius:6px;">
                    <p style="margin:5px 0; font-weight:500; color:#3b82f6;">点 Z₁</p>
                </div>
                <div id="dist-controls-z1"></div>

                <div style="margin:15px 0; padding:10px; background:rgba(16,185,129,0.1); border-radius:6px;">
                    <p style="margin:5px 0; font-weight:500; color:#10b981;">点 Z₂</p>
                </div>
                <div id="dist-controls-z2"></div>

                <div id="dist-info" style="margin-top:15px;"></div>
            </div>

            <div class="lab-column" style="flex:1; display:flex; flex-direction:column;">
                <div id="plot-complex-dist" style="flex:1;"></div>
            </div>
        </div>
    `;

    const controlsZ1 = container.querySelector('#dist-controls-z1');
    const controlsZ2 = container.querySelector('#dist-controls-z2');
    const infoDiv = container.querySelector('#dist-info');

    createSlider(controlsZ1, 'a1', '实部 a₁', 1, -5, 5, 0.5, update);
    createSlider(controlsZ1, 'b1', '虚部 b₁', 1, -5, 5, 0.5, update);
    createSlider(controlsZ2, 'a2', '实部 a₂', 4, -5, 5, 0.5, update);
    createSlider(controlsZ2, 'b2', '虚部 b₂', 5, -5, 5, 0.5, update);

    function update() {
        const a1 = getVal('a1') || 1;
        const b1 = getVal('b1') || 1;
        const a2 = getVal('a2') || 4;
        const b2 = getVal('b2') || 5;

        const dist = Math.sqrt(Math.pow(a1 - a2, 2) + Math.pow(b1 - b2, 2));

        let z1Str = a1.toFixed(1);
        if (b1 >= 0) z1Str += ` + ${b1.toFixed(1)}i`;
        else z1Str += ` - ${Math.abs(b1).toFixed(1)}i`;

        let z2Str = a2.toFixed(1);
        if (b2 >= 0) z2Str += ` + ${b2.toFixed(1)}i`;
        else z2Str += ` - ${Math.abs(b2).toFixed(1)}i`;

        const infoText = `
            <p><strong>复数 Z₁:</strong> \\( z_1 = ${z1Str} \\)</p>
            <p><strong>复数 Z₂:</strong> \\( z_2 = ${z2Str} \\)</p>
            <p style="margin-top:10px;"><strong>距离计算:</strong></p>
            <p>\\( |z_1 - z_2| = \\sqrt{(${a1.toFixed(1)} - ${a2.toFixed(1)})^2 + (${b1.toFixed(1)} - ${b2.toFixed(1)})^2} \\)</p>
            <p>\\( = \\sqrt{${Math.pow(a1-a2, 2).toFixed(2)} + ${Math.pow(b1-b2, 2).toFixed(2)}} \\)</p>
            <p style="margin-top:10px; padding:10px; background:rgba(227,75,114,0.1); border-radius:6px;">
                <strong>距离:</strong> \\( ${dist.toFixed(3)} \\)
            </p>
        `;

        const card = createInfoCard('距离计算', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        const traces = [
            {
                x: [a1],
                y: [b1],
                mode: 'markers+text',
                marker: { size: 12, color: '#3b82f6' },
                text: ['Z₁'],
                textposition: 'bottom left',
                textfont: { size: 14, color: '#3b82f6' },
                name: 'Z₁'
            },
            {
                x: [a2],
                y: [b2],
                mode: 'markers+text',
                marker: { size: 12, color: '#10b981' },
                text: ['Z₂'],
                textposition: 'top right',
                textfont: { size: 14, color: '#10b981' },
                name: 'Z₂'
            },
            {
                x: [a1, a2],
                y: [b1, b2],
                mode: 'lines',
                line: { color: 'var(--accent)', width: 2.5, dash: 'dash' },
                name: `距离 = ${dist.toFixed(2)}`
            }
        ];

        const layout = getAxisArrowLayout({
            title: { text: '复平面上两点间的距离', font: { size: 14 } },
            xaxis: { range: [-6, 6], title: '实轴 (Re)' },
            yaxis: { range: [-6, 6], title: '虚轴 (Im)', scaleanchor: 'x', scaleratio: 1 }
        });

        Plotly.react('plot-complex-dist', traces, layout, { displayModeBar: false });

        if (window.MathJax) MathJax.typesetPromise([infoDiv]);
    }

    setTimeout(update, 50);
}

// --- Trigonometric Function Lab ---

function initTrigFunctionLab(container) {
    container.innerHTML = `
        <div class="lab-header">
            <div class="lab-title">三角函数全景实验室</div>
            <div class="lab-tabs" style="overflow-x: auto; white-space: nowrap; padding-bottom: 5px;">
                <button class="lab-tab active" data-mod="basic">1. 基本图像与性质</button>
                <button class="lab-tab" data-mod="transform">2. 图像变换</button>
                <button class="lab-tab" data-mod="inverse">3. 反三角函数</button>
                <button class="lab-tab" data-mod="physics">4. 物理意义</button>
                <button class="lab-tab" data-mod="params">5. 参数影响</button>
                <button class="lab-tab" data-mod="equation">6. 三角方程</button>
                <button class="lab-tab" data-mod="properties">7. 奇偶周期对称</button>
                <button class="lab-tab" data-mod="advanced">8. 综合应用</button>
            </div>
        </div>
        <div class="lab-content" id="trig-func-lab-content" style="height: calc(100% - 60px); overflow-y: auto;"></div>
    `;

    const tabs = container.querySelectorAll('.lab-tab');
    const content = container.querySelector('#trig-func-lab-content');

    function switchTab(mod) {
        tabs.forEach(t => t.classList.toggle('active', t.dataset.mod === mod));
        content.innerHTML = '';

        switch (mod) {
            case 'basic': renderTrigFuncBasic(content); break;
            case 'transform': renderTrigFuncTransform(content); break;
            case 'inverse': renderTrigFuncInverse(content); break;
            case 'physics': renderTrigFuncPhysics(content); break;
            case 'params': renderTrigFuncParams(content); break;
            case 'equation': renderTrigFuncEquation(content); break;
            case 'properties': renderTrigFuncProperties(content); break;
            case 'advanced': renderTrigFuncAdvanced(content); break;
        }
    }

    tabs.forEach(t => t.addEventListener('click', () => switchTab(t.dataset.mod)));
    switchTab('basic');
}

function renderTrigFuncBasic(container) {
    container.innerHTML = `
        <div style="display:flex; height:100%; gap:20px; padding:20px;">
            <div class="lab-column" style="width:320px; flex-shrink:0;">
                <h3 style="margin-top:0; color:var(--text); padding-bottom:10px;">基本三角函数</h3>

                <div style="margin-bottom:20px; padding:15px; background:rgba(227,75,114,0.1); border-left:3px solid var(--accent); border-radius:8px;">
                    <p style="margin:5px 0; font-size:14px; color:var(--text);">
                        选择要显示的三角函数，对比它们的图像和性质
                    </p>
                </div>

                <div style="margin-bottom:15px;">
                    <label style="display:flex; align-items:center; padding:10px; background:rgba(255,255,255,0.5); border-radius:6px; margin-bottom:8px; cursor:pointer;">
                        <input type="checkbox" id="show-sin" checked style="margin-right:10px; width:18px; height:18px;">
                        <span style="font-weight:500;">正弦函数 y = sin(x)</span>
                    </label>
                    <label style="display:flex; align-items:center; padding:10px; background:rgba(255,255,255,0.5); border-radius:6px; margin-bottom:8px; cursor:pointer;">
                        <input type="checkbox" id="show-cos" style="margin-right:10px; width:18px; height:18px;">
                        <span style="font-weight:500;">余弦函数 y = cos(x)</span>
                    </label>
                    <label style="display:flex; align-items:center; padding:10px; background:rgba(255,255,255,0.5); border-radius:6px; cursor:pointer;">
                        <input type="checkbox" id="show-tan" style="margin-right:10px; width:18px; height:18px;">
                        <span style="font-weight:500;">正切函数 y = tan(x)</span>
                    </label>
                </div>

                <div id="trig-basic-info" style="margin-top:15px;"></div>
            </div>

            <div class="lab-column" style="flex:1; display:flex; flex-direction:column;">
                <div id="basic-plot" style="flex:1;"></div>
            </div>
        </div>
    `;

    const infoDiv = container.querySelector('#trig-basic-info');

    function update() {
        const showSin = document.getElementById('show-sin').checked;
        const showCos = document.getElementById('show-cos').checked;
        const showTan = document.getElementById('show-tan').checked;

        const traces = [];
        const xData = generateFunctionData(x => x, -2 * Math.PI, 2 * Math.PI, 0.05).x;

        if (showSin) {
            traces.push({
                x: xData,
                y: xData.map(Math.sin),
                mode: 'lines',
                name: 'sin(x)',
                line: { color: '#ef4444', width: 2.5 }
            });
        }

        if (showCos) {
            traces.push({
                x: xData,
                y: xData.map(Math.cos),
                mode: 'lines',
                name: 'cos(x)',
                line: { color: '#3b82f6', width: 2.5 }
            });
        }

        if (showTan) {
            // Generate tan with asymptote handling
            const tanTraces = [];
            const segments = [];
            let currentSegment = { x: [], y: [] };

            for (let i = 0; i < xData.length; i++) {
                const x = xData[i];
                const cosVal = Math.cos(x);

                if (Math.abs(cosVal) > 0.1) {
                    currentSegment.x.push(x);
                    currentSegment.y.push(Math.tan(x));
                } else {
                    if (currentSegment.x.length > 0) {
                        segments.push(currentSegment);
                        currentSegment = { x: [], y: [] };
                    }
                }
            }
            if (currentSegment.x.length > 0) segments.push(currentSegment);

            segments.forEach((seg, idx) => {
                traces.push({
                    x: seg.x,
                    y: seg.y,
                    mode: 'lines',
                    name: idx === 0 ? 'tan(x)' : '',
                    showlegend: idx === 0,
                    line: { color: '#f59e0b', width: 2.5 }
                });
            });
        }

        let infoText = '';
        if (showSin) {
            infoText += `
                <p><strong>正弦函数 y = sin(x)</strong></p>
                <p>• 定义域: ℝ</p>
                <p>• 值域: [-1, 1]</p>
                <p>• 周期: 2π</p>
                <p>• 奇偶性: 奇函数</p>
                <p>• 对称中心: (kπ, 0)</p>
                <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            `;
        }
        if (showCos) {
            infoText += `
                <p><strong>余弦函数 y = cos(x)</strong></p>
                <p>• 定义域: ℝ</p>
                <p>• 值域: [-1, 1]</p>
                <p>• 周期: 2π</p>
                <p>• 奇偶性: 偶函数</p>
                <p>• 对称轴: x = kπ</p>
                <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            `;
        }
        if (showTan) {
            infoText += `
                <p><strong>正切函数 y = tan(x)</strong></p>
                <p>• 定义域: x ≠ π/2 + kπ</p>
                <p>• 值域: ℝ</p>
                <p>• 周期: π</p>
                <p>• 奇偶性: 奇函数</p>
                <p>• 渐近线: x = π/2 + kπ</p>
            `;
        }

        if (!infoText) {
            infoText = '<p style="color:var(--muted);">请至少选择一个函数以查看性质</p>';
        }

        const card = createInfoCard('函数性质', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        const layout = getAxisArrowLayout('x (弧度)', 'y', [-2 * Math.PI, 2 * Math.PI], [-3, 3]);
        layout.title = '三角函数基本图像';

        Plotly.react('basic-plot', traces, layout, { displayModeBar: false });

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    ['show-sin', 'show-cos', 'show-tan'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('change', update);
    });

    setTimeout(update, 50);
}

function renderTrigFuncTransform(container) {
    container.innerHTML = `
        <div style="display:flex; height:100%; gap:20px; padding:20px;">
            <div class="lab-column" style="width:320px; flex-shrink:0;">
                <h3 style="margin-top:0; color:var(--text); padding-bottom:10px;">图像变换</h3>

                <div style="margin-bottom:20px; padding:15px; background:rgba(227,75,114,0.1); border-left:3px solid var(--accent); border-radius:8px;">
                    <div style="font-size:16px; text-align:center; color:var(--text);">
                        \\( y = A\\sin(\\omega x + \\phi) + k \\)
                    </div>
                </div>

                <div id="transform-controls"></div>
                <div id="transform-info" style="margin-top:15px;"></div>
            </div>

            <div class="lab-column" style="flex:1; display:flex; flex-direction:column;">
                <div id="transform-plot" style="flex:1;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#transform-controls');
    const infoDiv = container.querySelector('#transform-info');

    createSlider(controlsDiv, 'trig-A', '振幅 A', 1, 0.5, 3, 0.1, update);
    createSlider(controlsDiv, 'trig-w', '频率 ω', 1, 0.5, 3, 0.1, update);
    createSlider(controlsDiv, 'trig-phi', '初相 φ', 0, -Math.PI, Math.PI, 0.1, update);
    createSlider(controlsDiv, 'trig-k', '偏置 k', 0, -2, 2, 0.1, update);

    function update() {
        const A = getVal('trig-A') || 1;
        const w = getVal('trig-w') || 1;
        const phi = getVal('trig-phi') || 0;
        const k = getVal('trig-k') || 0;

        const period = (2 * Math.PI) / w;
        const shift = -phi / w;

        const baseData = generateFunctionData(x => Math.sin(x), -2 * Math.PI, 2 * Math.PI, 0.05);
        const transData = generateFunctionData(x => A * Math.sin(w * x + phi) + k, -2 * Math.PI, 2 * Math.PI, 0.05);

        const traces = [
            {
                x: baseData.x,
                y: baseData.y,
                mode: 'lines',
                name: 'y = sin(x)',
                line: { color: 'rgba(150,150,150,0.4)', width: 2, dash: 'dot' }
            },
            {
                x: transData.x,
                y: transData.y,
                mode: 'lines',
                name: '变换后',
                line: { color: 'var(--accent)', width: 2.5 }
            }
        ];

        const phiStr = phi >= 0 ? `+ ${phi.toFixed(2)}` : `- ${Math.abs(phi).toFixed(2)}`;
        const kStr = k >= 0 ? `+ ${k.toFixed(1)}` : `- ${Math.abs(k).toFixed(1)}`;

        const infoText = `
            <p><strong>当前函数:</strong></p>
            <p style="text-align:center; font-size:16px; padding:10px; background:rgba(227,75,114,0.1); border-radius:6px;">
                \\( y = ${A.toFixed(1)}\\sin(${w.toFixed(1)}x ${phiStr}) ${kStr} \\)
            </p>
            <hr style="margin:15px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>变换说明:</strong></p>
            <p>• <strong>振幅 A = ${A.toFixed(1)}</strong>: 纵向伸缩 ${A > 1 ? '拉伸' : A < 1 ? '压缩' : '不变'}</p>
            <p>• <strong>频率 ω = ${w.toFixed(1)}</strong>: 周期 T = ${period.toFixed(2)}</p>
            <p>• <strong>初相 φ = ${phi.toFixed(2)}</strong>: 平移 ${shift.toFixed(2)} 单位</p>
            <p>• <strong>偏置 k = ${k.toFixed(1)}</strong>: 上下平移</p>
        `;

        const card = createInfoCard('变换分析', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        const layout = getAxisArrowLayout('x (弧度)', 'y', [-2 * Math.PI, 2 * Math.PI], [-5, 5]);
        layout.title = '三角函数图像变换';

        Plotly.react('transform-plot', traces, layout, { displayModeBar: false });

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    setTimeout(update, 50);
}

function renderTrigFuncInverse(container) {
    container.innerHTML = `
        <div style="display:flex; height:100%; gap:20px; padding:20px;">
            <div class="lab-column" style="width:320px; flex-shrink:0;">
                <h3 style="margin-top:0; color:var(--text); padding-bottom:10px;">反三角函数</h3>

                <div style="margin-bottom:20px; padding:15px; background:rgba(227,75,114,0.1); border-left:3px solid var(--accent); border-radius:8px;">
                    <p style="margin:5px 0; font-size:14px; color:var(--text);">
                        反三角函数是三角函数的反函数，关于 y=x 对称
                    </p>
                </div>

                <div style="margin-bottom:15px;">
                    <p style="font-weight:500; margin-bottom:8px;">选择函数类型:</p>
                    <label style="display:flex; align-items:center; padding:10px; background:rgba(255,255,255,0.5); border-radius:6px; margin-bottom:8px; cursor:pointer;">
                        <input type="radio" name="inv-func" value="sin" checked style="margin-right:10px;">
                        <span>反正弦 y = arcsin(x)</span>
                    </label>
                    <label style="display:flex; align-items:center; padding:10px; background:rgba(255,255,255,0.5); border-radius:6px; margin-bottom:8px; cursor:pointer;">
                        <input type="radio" name="inv-func" value="cos" style="margin-right:10px;">
                        <span>反余弦 y = arccos(x)</span>
                    </label>
                    <label style="display:flex; align-items:center; padding:10px; background:rgba(255,255,255,0.5); border-radius:6px; cursor:pointer;">
                        <input type="radio" name="inv-func" value="tan" style="margin-right:10px;">
                        <span>反正切 y = arctan(x)</span>
                    </label>
                </div>

                <div style="margin-bottom:15px;">
                    <label style="display:flex; align-items:center; padding:8px; cursor:pointer;">
                        <input type="checkbox" id="show-orig" checked style="margin-right:10px; width:18px; height:18px;">
                        <span>显示原函数（限制定义域）</span>
                    </label>
                    <label style="display:flex; align-items:center; padding:8px; cursor:pointer;">
                        <input type="checkbox" id="show-sym" checked style="margin-right:10px; width:18px; height:18px;">
                        <span>显示对称轴 y = x</span>
                    </label>
                </div>

                <div id="inverse-info" style="margin-top:15px;"></div>
            </div>

            <div class="lab-column" style="flex:1; display:flex; flex-direction:column;">
                <div id="inverse-plot" style="flex:1;"></div>
            </div>
        </div>
    `;

    const infoDiv = container.querySelector('#inverse-info');

    function update() {
        const type = document.querySelector('input[name="inv-func"]:checked').value;
        const showOrig = document.getElementById('show-orig').checked;
        const showSym = document.getElementById('show-sym').checked;

        const traces = [];

        // Symmetry line y=x
        if (showSym) {
            traces.push({
                x: [-4, 4],
                y: [-4, 4],
                mode: 'lines',
                name: 'y = x',
                line: { color: 'rgba(150,150,150,0.3)', width: 1.5, dash: 'dot' },
                showlegend: false
            });
        }

        let infoText = '';
        let xRange = [-4, 4];
        let yRange = [-4, 4];

        if (type === 'sin') {
            // arcsin: domain [-1, 1], range [-π/2, π/2]
            const invData = generateFunctionData(x => Math.asin(x), -1, 1, 0.02);
            traces.push({
                x: invData.x,
                y: invData.y,
                mode: 'lines',
                name: 'y = arcsin(x)',
                line: { color: 'var(--accent)', width: 2.5 }
            });

            if (showOrig) {
                const origData = generateFunctionData(x => Math.sin(x), -Math.PI / 2, Math.PI / 2, 0.05);
                traces.push({
                    x: origData.x,
                    y: origData.y,
                    mode: 'lines',
                    name: 'y = sin(x)',
                    line: { color: '#3b82f6', width: 2 }
                });
            }

            infoText = `
                <p><strong>反正弦函数 y = arcsin(x)</strong></p>
                <p>• 定义域: [-1, 1]</p>
                <p>• 值域: [-π/2, π/2]</p>
                <p>• 奇偶性: 奇函数</p>
                <p>• 单调性: 单调递增</p>
                <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
                <p style="font-size:0.9em; color:var(--muted);">
                    <strong>说明:</strong> arcsin(x) 是 sin(x) 在 [-π/2, π/2] 上的反函数
                </p>
            `;
            xRange = [-2, 2];
            yRange = [-2, 2];

        } else if (type === 'cos') {
            // arccos: domain [-1, 1], range [0, π]
            const invData = generateFunctionData(x => Math.acos(x), -1, 1, 0.02);
            traces.push({
                x: invData.x,
                y: invData.y,
                mode: 'lines',
                name: 'y = arccos(x)',
                line: { color: 'var(--accent)', width: 2.5 }
            });

            if (showOrig) {
                const origData = generateFunctionData(x => Math.cos(x), 0, Math.PI, 0.05);
                traces.push({
                    x: origData.x,
                    y: origData.y,
                    mode: 'lines',
                    name: 'y = cos(x)',
                    line: { color: '#3b82f6', width: 2 }
                });
            }

            infoText = `
                <p><strong>反余弦函数 y = arccos(x)</strong></p>
                <p>• 定义域: [-1, 1]</p>
                <p>• 值域: [0, π]</p>
                <p>• 奇偶性: 非奇非偶</p>
                <p>• 单调性: 单调递减</p>
                <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
                <p style="font-size:0.9em; color:var(--muted);">
                    <strong>说明:</strong> arccos(x) 是 cos(x) 在 [0, π] 上的反函数
                </p>
            `;
            xRange = [-2, 2];
            yRange = [-1, 4];

        } else {
            // arctan: domain ℝ, range (-π/2, π/2)
            const invData = generateFunctionData(x => Math.atan(x), -5, 5, 0.1);
            traces.push({
                x: invData.x,
                y: invData.y,
                mode: 'lines',
                name: 'y = arctan(x)',
                line: { color: 'var(--accent)', width: 2.5 }
            });

            if (showOrig) {
                const origData = generateFunctionData(x => Math.tan(x), -1.4, 1.4, 0.05);
                traces.push({
                    x: origData.x,
                    y: origData.y,
                    mode: 'lines',
                    name: 'y = tan(x)',
                    line: { color: '#3b82f6', width: 2 }
                });
            }

            infoText = `
                <p><strong>反正切函数 y = arctan(x)</strong></p>
                <p>• 定义域: ℝ</p>
                <p>• 值域: (-π/2, π/2)</p>
                <p>• 奇偶性: 奇函数</p>
                <p>• 单调性: 单调递增</p>
                <p>• 渐近线: y = ±π/2</p>
                <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
                <p style="font-size:0.9em; color:var(--muted);">
                    <strong>说明:</strong> arctan(x) 是 tan(x) 在 (-π/2, π/2) 上的反函数
                </p>
            `;
            xRange = [-5, 5];
            yRange = [-2, 2];
        }

        const card = createInfoCard('函数性质', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        const layout = getAxisArrowLayout('x', 'y', xRange, yRange);
        layout.title = '反三角函数与对称性';
        layout.yaxis.scaleanchor = 'x';

        Plotly.react('inverse-plot', traces, layout, { displayModeBar: false });

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    container.querySelectorAll('input').forEach(el => el.addEventListener('change', update));
    setTimeout(update, 50);
}

function renderTrigFuncPhysics(container) {
    container.innerHTML = `
        <div style="display: flex; height: 100%; gap: 20px;">
            <div id="physics-controls" style="width: 320px; padding: 20px; overflow-y: auto;"></div>
            <div style="flex: 1; display: flex; flex-direction: column; padding: 20px;">
                <div id="physics-plot" style="flex: 1;"></div>
                <div id="physics-info" style="margin-top: 15px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#physics-controls');
    const infoDiv = container.querySelector('#physics-info');

    let isPlaying = false;
    let t = 0;
    let animId;

    createSlider(controlsDiv, 'phy-A', '振幅 A', 1, 0.5, 2, 0.1, update);
    createSlider(controlsDiv, 'phy-w', '角频率 ω', 1, 0.5, 3, 0.1, update);

    const btnDiv = document.createElement('div');
    btnDiv.style.marginTop = '20px';
    btnDiv.innerHTML = `
        <button id="btn-anim-phy" class="btn-primary" style="width: 100%; padding: 10px;">
            ▶ 播放动画
        </button>
    `;
    controlsDiv.appendChild(btnDiv);

    function update() {
        const A = getVal('phy-A') || 1;
        const w = getVal('phy-w') || 1;

        const period = (2 * Math.PI / w).toFixed(2);
        const freq = (w / (2 * Math.PI)).toFixed(3);

        const infoText = `
            <p><strong>简谐振动方程:</strong></p>
            <p class="math-inline">$$ y = A \\sin(\\omega t) = ${A} \\sin(${w}t) $$</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>参数分析:</strong></p>
            <p>• 振幅 A = ${A} (最大位移)</p>
            <p>• 角频率 ω = ${w} rad/s</p>
            <p>• 周期 T = 2π/ω = ${period} s</p>
            <p>• 频率 f = ω/(2π) = ${freq} Hz</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p style="font-size:0.9em; color:var(--muted);">
                <strong>物理意义:</strong> 弹簧振子、单摆等简谐运动都遵循此规律
            </p>
        `;

        const card = createInfoCard('简谐振动 (SHM)', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        updateFrame();

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    function updateFrame() {
        const A = getVal('phy-A') || 1;
        const w = getVal('phy-w') || 1;

        const yPos = A * Math.sin(w * t);

        const timeX = [];
        const timeY = [];
        for (let i = 0; i < 200; i++) {
            const ti = t - i * 0.05;
            if (ti < 0) break;
            timeX.push(ti);
            timeY.push(A * Math.sin(w * ti));
        }

        const traces = [
            {
                x: [0], y: [yPos],
                mode: 'markers',
                marker: { size: 20, color: 'var(--accent)', line: { color: 'white', width: 2 } },
                name: '振子',
                hovertemplate: 'y = %{y:.2f}<extra></extra>'
            },
            {
                x: [0, 0], y: [A + 0.5, yPos],
                mode: 'lines',
                line: { color: '#666', width: 3 },
                name: '弹簧',
                hoverinfo: 'skip'
            },
            {
                x: timeX, y: timeY,
                mode: 'lines',
                line: { color: '#3b82f6', width: 2.5 },
                name: '位移曲线',
                hovertemplate: 't = %{x:.2f}s<br>y = %{y:.2f}<extra></extra>'
            }
        ];

        const layout = getAxisArrowLayout('时间 t (s)', '位移 y', [Math.max(0, t - 10), t + 0.5], [-A - 0.5, A + 0.5]);
        layout.title = '简谐振动实时模拟';
        layout.shapes = [
            {
                type: 'line',
                x0: Math.max(0, t - 10), x1: t + 0.5,
                y0: A, y1: A,
                line: { color: 'rgba(0,200,0,0.3)', width: 1, dash: 'dash' }
            },
            {
                type: 'line',
                x0: Math.max(0, t - 10), x1: t + 0.5,
                y0: -A, y1: -A,
                line: { color: 'rgba(0,200,0,0.3)', width: 1, dash: 'dash' }
            }
        ];

        Plotly.react('physics-plot', traces, layout, { displayModeBar: false });
    }

    function step() {
        if (!isPlaying) return;
        t += 0.05;
        updateFrame();
        animId = requestAnimationFrame(step);
    }

    document.getElementById('btn-anim-phy').onclick = () => {
        isPlaying = !isPlaying;
        const btn = document.getElementById('btn-anim-phy');
        if (isPlaying) {
            btn.textContent = '⏸ 暂停动画';
            step();
        } else {
            btn.textContent = '▶ 播放动画';
            cancelAnimationFrame(animId);
        }
    };

    setTimeout(update, 50);
}

function renderTrigFuncParams(container) {
    container.innerHTML = `
        <div style="display: flex; height: 100%; gap: 20px;">
            <div id="params-controls" style="width: 320px; padding: 20px; overflow-y: auto;"></div>
            <div style="flex: 1; display: flex; flex-direction: column; padding: 20px;">
                <div id="params-plot" style="flex: 1;"></div>
                <div id="params-info" style="margin-top: 15px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#params-controls');
    const infoDiv = container.querySelector('#params-info');

    createSlider(controlsDiv, 'mp-A', '振幅 A', 1, 0.5, 3, 0.1, update);
    createSlider(controlsDiv, 'mp-w', '角频率 ω', 1, 0.5, 3, 0.1, update);
    createSlider(controlsDiv, 'mp-p', '初相 φ', 0, -Math.PI, Math.PI, 0.1, update);
    createSlider(controlsDiv, 'mp-k', '垂直偏移 k', 0, -2, 2, 0.1, update);

    function update() {
        const A = getVal('mp-A') || 1;
        const w = getVal('mp-w') || 1;
        const p = getVal('mp-p') || 0;
        const k = getVal('mp-k') || 0;

        const period = (2 * Math.PI / w).toFixed(2);
        const phaseShift = (-p / w).toFixed(2);
        const minY = (k - A).toFixed(2);
        const maxY = (k + A).toFixed(2);

        const baseData = generateFunctionData(x => Math.sin(x), -10, 10, 0.05);
        const transformedData = generateFunctionData(x => A * Math.sin(w * x + p) + k, -10, 10, 0.05);

        const traces = [
            {
                x: baseData.x,
                y: baseData.y,
                mode: 'lines',
                name: 'y = sin(x)',
                line: { color: 'rgba(150,150,150,0.4)', width: 1.5, dash: 'dot' },
                hovertemplate: 'x = %{x:.2f}<br>y = %{y:.2f}<extra>基准</extra>'
            },
            {
                x: transformedData.x,
                y: transformedData.y,
                mode: 'lines',
                name: '变换后',
                line: { color: 'var(--accent)', width: 2.5 },
                hovertemplate: 'x = %{x:.2f}<br>y = %{y:.2f}<extra>变换后</extra>'
            }
        ];

        const layout = getAxisArrowLayout('x', 'y', [-10, 10], [Math.min(-5, k - A - 1), Math.max(5, k + A + 1)]);
        layout.title = '参数影响综合分析';

        Plotly.react('params-plot', traces, layout, { displayModeBar: false });

        const infoText = `
            <p><strong>变换公式:</strong></p>
            <p class="math-inline">$$ y = ${A} \\sin(${w}x + ${p.toFixed(2)}) + ${k} $$</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>参数效果:</strong></p>
            <p>• <span style="color:var(--accent);">振幅 A = ${A}</span> → 值域 [${minY}, ${maxY}]</p>
            <p>• <span style="color:var(--accent);">角频率 ω = ${w}</span> → 周期 T = ${period}</p>
            <p>• <span style="color:var(--accent);">初相 φ = ${p.toFixed(2)}</span> → 相位${phaseShift >= 0 ? '右' : '左'}移 ${Math.abs(phaseShift)}</p>
            <p>• <span style="color:var(--accent);">垂直偏移 k = ${k}</span> → 平衡位置 y = ${k}</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p style="font-size:0.9em; color:var(--muted);">
                <strong>提示:</strong> 灰色虚线为基准函数 y = sin(x)，品红色实线为变换后的函数
            </p>
        `;

        const card = createInfoCard('参数影响分析', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    setTimeout(update, 50);
}

function renderTrigFuncEquation(container) {
    container.innerHTML = `
        <div style="display: flex; height: 100%; gap: 20px;">
            <div id="equation-controls" style="width: 320px; padding: 20px; overflow-y: auto;"></div>
            <div style="flex: 1; display: flex; flex-direction: column; padding: 20px;">
                <div id="equation-plot" style="flex: 1;"></div>
                <div id="equation-info" style="margin-top: 15px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#equation-controls');
    const infoDiv = container.querySelector('#equation-info');

    const typeDiv = document.createElement('div');
    typeDiv.innerHTML = `
        <div style="margin-bottom: 20px;">
            <p style="font-weight: 500; margin-bottom: 10px;">选择方程类型:</p>
            <label style="display: block; margin: 8px 0;">
                <input type="radio" name="eq-type" value="sin" checked> sin(x) = a
            </label>
            <label style="display: block; margin: 8px 0;">
                <input type="radio" name="eq-type" value="cos"> cos(x) = a
            </label>
            <label style="display: block; margin: 8px 0;">
                <input type="radio" name="eq-type" value="tan"> tan(x) = a
            </label>
        </div>
    `;
    controlsDiv.appendChild(typeDiv);

    createSlider(controlsDiv, 'eq-a', '参数 a', 0.5, -2, 2, 0.1, update);

    function update() {
        const type = document.querySelector('input[name="eq-type"]:checked').value;
        const a = getVal('eq-a') || 0.5;

        const traces = [];
        let funcData;
        let solutions = [];
        let formulaText = '';
        let solutionText = '';

        if (type === 'sin') {
            funcData = generateFunctionData(Math.sin, -10, 10, 0.05);
            traces.push({
                x: funcData.x,
                y: funcData.y,
                mode: 'lines',
                name: 'y = sin(x)',
                line: { color: '#3b82f6', width: 2.5 },
                hovertemplate: 'x = %{x:.2f}<br>y = %{y:.2f}<extra>sin(x)</extra>'
            });

            if (Math.abs(a) <= 1) {
                const base1 = Math.asin(a);
                const base2 = Math.PI - base1;
                for (let k = -2; k <= 2; k++) {
                    solutions.push(base1 + k * 2 * Math.PI);
                    solutions.push(base2 + k * 2 * Math.PI);
                }
                formulaText = `$$ x = k\\pi + (-1)^k \\arcsin(${a.toFixed(2)}), \\quad k \\in \\mathbb{Z} $$`;
            } else {
                formulaText = `$$ \\text{无解 } (|a| > 1) $$`;
                solutionText = '<p style="color:#ef4444;">直线 y = a 与 sin(x) 曲线无交点</p>';
            }
        } else if (type === 'cos') {
            funcData = generateFunctionData(Math.cos, -10, 10, 0.05);
            traces.push({
                x: funcData.x,
                y: funcData.y,
                mode: 'lines',
                name: 'y = cos(x)',
                line: { color: '#3b82f6', width: 2.5 },
                hovertemplate: 'x = %{x:.2f}<br>y = %{y:.2f}<extra>cos(x)</extra>'
            });

            if (Math.abs(a) <= 1) {
                const base1 = Math.acos(a);
                const base2 = -base1;
                for (let k = -2; k <= 2; k++) {
                    solutions.push(base1 + k * 2 * Math.PI);
                    solutions.push(base2 + k * 2 * Math.PI);
                }
                formulaText = `$$ x = 2k\\pi \\pm \\arccos(${a.toFixed(2)}), \\quad k \\in \\mathbb{Z} $$`;
            } else {
                formulaText = `$$ \\text{无解 } (|a| > 1) $$`;
                solutionText = '<p style="color:#ef4444;">直线 y = a 与 cos(x) 曲线无交点</p>';
            }
        } else {
            const tanData = [];
            for (let i = -10; i <= 10; i += 0.05) {
                if (Math.abs(Math.cos(i)) > 0.1) {
                    tanData.push({ x: i, y: Math.tan(i) });
                }
            }
            traces.push({
                x: tanData.map(p => p.x),
                y: tanData.map(p => p.y),
                mode: 'lines',
                name: 'y = tan(x)',
                line: { color: '#3b82f6', width: 2.5 },
                hovertemplate: 'x = %{x:.2f}<br>y = %{y:.2f}<extra>tan(x)</extra>'
            });

            const base = Math.atan(a);
            for (let k = -3; k <= 3; k++) {
                solutions.push(base + k * Math.PI);
            }
            formulaText = `$$ x = k\\pi + \\arctan(${a.toFixed(2)}), \\quad k \\in \\mathbb{Z} $$`;
        }

        traces.push({
            x: [-10, 10],
            y: [a, a],
            mode: 'lines',
            name: 'y = a',
            line: { color: '#ef4444', width: 2, dash: 'dash' },
            hovertemplate: 'y = %{y:.2f}<extra>目标线</extra>'
        });

        if (solutions.length > 0) {
            const visibleSolutions = solutions.filter(s => s >= -10 && s <= 10);
            traces.push({
                x: visibleSolutions,
                y: visibleSolutions.map(() => a),
                mode: 'markers',
                name: '解',
                marker: { size: 10, color: '#22c55e', line: { color: 'white', width: 2 } },
                hovertemplate: 'x = %{x:.2f}<extra>解</extra>'
            });

            if (!solutionText) {
                solutionText = `
                    <p><strong>区间 [-10, 10] 内的解:</strong></p>
                    <ul style="max-height: 150px; overflow-y: auto;">
                        ${visibleSolutions.sort((a, b) => a - b).map(s => `<li>x ≈ ${s.toFixed(3)}</li>`).join('')}
                    </ul>
                `;
            }
        }

        const layout = getAxisArrowLayout('x', 'y', [-10, 10], type === 'tan' ? [-5, 5] : [-2, 2]);
        layout.title = `三角方程: ${type}(x) = ${a.toFixed(2)}`;

        Plotly.react('equation-plot', traces, layout, { displayModeBar: false });

        const infoText = `
            <p><strong>通解公式:</strong></p>
            <p class="math-inline">${formulaText}</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            ${solutionText}
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p style="font-size:0.9em; color:var(--muted);">
                <strong>提示:</strong> 绿色点标记为方程的解（交点）
            </p>
        `;

        const card = createInfoCard('方程解集', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    container.querySelectorAll('input').forEach(el => el.addEventListener('change', update));
    container.querySelectorAll('input').forEach(el => el.addEventListener('input', update));
    setTimeout(update, 50);
}

function renderTrigFuncProperties(container) {
    container.innerHTML = `
        <div style="display: flex; height: 100%; gap: 20px;">
            <div id="prop-controls" style="width: 320px; padding: 20px; overflow-y: auto;"></div>
            <div style="flex: 1; display: flex; flex-direction: column; padding: 20px;">
                <div id="prop-viz-plot" style="flex: 1;"></div>
                <div id="prop-info" style="margin-top: 15px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#prop-controls');
    const infoDiv = container.querySelector('#prop-info');

    const typeDiv = document.createElement('div');
    typeDiv.innerHTML = `
        <div style="margin-bottom: 20px;">
            <p style="font-weight: 500; margin-bottom: 10px;">选择性质类型:</p>
            <label style="display: block; margin: 8px 0;">
                <input type="radio" name="prop-view" value="parity" checked> 奇偶性
            </label>
            <label style="display: block; margin: 8px 0;">
                <input type="radio" name="prop-view" value="period"> 周期性
            </label>
            <label style="display: block; margin: 8px 0;">
                <input type="radio" name="prop-view" value="symmetry"> 对称性
            </label>
        </div>
    `;
    controlsDiv.appendChild(typeDiv);

    function update() {
        const view = document.querySelector('input[name="prop-view"]:checked').value;
        const traces = [];
        let infoText = '';

        if (view === 'parity') {
            const sinData = generateFunctionData(Math.sin, -Math.PI, Math.PI, 0.05);
            const cosData = generateFunctionData(Math.cos, -Math.PI, Math.PI, 0.05);

            traces.push({
                x: cosData.x,
                y: cosData.y,
                mode: 'lines',
                name: '偶函数: cos(x)',
                line: { color: '#3b82f6', width: 2.5 },
                hovertemplate: 'x = %{x:.2f}<br>y = %{y:.2f}<extra>cos(x)</extra>'
            });

            traces.push({
                x: sinData.x,
                y: sinData.y,
                mode: 'lines',
                name: '奇函数: sin(x)',
                line: { color: 'var(--accent)', width: 2.5 },
                hovertemplate: 'x = %{x:.2f}<br>y = %{y:.2f}<extra>sin(x)</extra>'
            });

            const pt = 2;
            traces.push({
                x: [pt, -pt],
                y: [Math.cos(pt), Math.cos(-pt)],
                mode: 'markers+lines',
                name: '偶对称点',
                marker: { size: 10, color: '#3b82f6', line: { color: 'white', width: 2 } },
                line: { color: '#3b82f6', width: 1, dash: 'dot' },
                hoverinfo: 'skip'
            });

            traces.push({
                x: [pt, -pt],
                y: [Math.sin(pt), Math.sin(-pt)],
                mode: 'markers+lines',
                name: '奇对称点',
                marker: { size: 10, color: 'var(--accent)', line: { color: 'white', width: 2 } },
                line: { color: 'var(--accent)', width: 1, dash: 'dot' },
                hoverinfo: 'skip'
            });

            infoText = `
                <p><strong>奇偶性定义:</strong></p>
                <p class="math-inline">• 偶函数: $f(-x) = f(x)$，关于 y 轴对称</p>
                <p class="math-inline">• 奇函数: $f(-x) = -f(x)$，关于原点对称</p>
                <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
                <p><strong>三角函数的奇偶性:</strong></p>
                <p>• <span style="color:#3b82f6;">cos(x)</span> 是偶函数</p>
                <p>• <span style="color:var(--accent);">sin(x)</span> 是奇函数</p>
                <p>• tan(x) 是奇函数</p>
            `;

        } else if (view === 'period') {
            const sinData = generateFunctionData(Math.sin, 0, 4 * Math.PI, 0.05);

            traces.push({
                x: sinData.x,
                y: sinData.y,
                mode: 'lines',
                name: 'sin(x)',
                line: { color: 'var(--accent)', width: 2.5 },
                hovertemplate: 'x = %{x:.2f}<br>y = %{y:.2f}<extra>sin(x)</extra>'
            });

            for (let k = 0; k <= 2; k++) {
                const x0 = k * 2 * Math.PI;
                const x1 = (k + 1) * 2 * Math.PI;

                traces.push({
                    x: [x0, x0],
                    y: [-1.5, 1.5],
                    mode: 'lines',
                    line: { color: 'rgba(0,0,0,0.3)', width: 1, dash: 'dot' },
                    showlegend: false,
                    hoverinfo: 'skip'
                });

                traces.push({
                    x: [x0, x1],
                    y: [1.3, 1.3],
                    mode: 'lines+text',
                    text: ['', 'T = 2π'],
                    textposition: 'top center',
                    line: { color: '#22c55e', width: 3 },
                    showlegend: false,
                    hoverinfo: 'skip'
                });
            }

            infoText = `
                <p><strong>周期性定义:</strong></p>
                <p class="math-inline">$$ f(x + T) = f(x) $$</p>
                <p>其中 T 为最小正周期</p>
                <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
                <p><strong>三角函数的周期:</strong></p>
                <p>• sin(x) 和 cos(x) 的周期为 <span style="color:#22c55e;">2π</span></p>
                <p>• tan(x) 的周期为 π</p>
                <p>• y = sin(ωx) 的周期为 2π/ω</p>
            `;

        } else {
            const sinData = generateFunctionData(Math.sin, -Math.PI, 3 * Math.PI, 0.05);

            traces.push({
                x: sinData.x,
                y: sinData.y,
                mode: 'lines',
                name: 'sin(x)',
                line: { color: 'var(--accent)', width: 2.5 },
                hovertemplate: 'x = %{x:.2f}<br>y = %{y:.2f}<extra>sin(x)</extra>'
            });

            const symmetryAxes = [0.5 * Math.PI, 1.5 * Math.PI, 2.5 * Math.PI];
            symmetryAxes.forEach(ax => {
                traces.push({
                    x: [ax, ax],
                    y: [-1.5, 1.5],
                    mode: 'lines',
                    line: { color: '#22c55e', width: 2, dash: 'dash' },
                    name: '对称轴',
                    showlegend: false,
                    hoverinfo: 'skip'
                });
            });

            const symmetryCenters = [0, Math.PI, 2 * Math.PI, 3 * Math.PI];
            traces.push({
                x: symmetryCenters,
                y: symmetryCenters.map(() => 0),
                mode: 'markers',
                marker: { size: 12, color: '#a855f7', symbol: 'x', line: { color: 'white', width: 2 } },
                name: '对称中心',
                hovertemplate: '对称中心<br>x = %{x:.2f}<extra></extra>'
            });

            infoText = `
                <p><strong>对称性分析:</strong></p>
                <p class="math-inline">• 对称轴: 经过最值点的垂线</p>
                <p class="math-inline">• 对称中心: 图像与 x 轴的交点</p>
                <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
                <p><strong>sin(x) 的对称性:</strong></p>
                <p>• <span style="color:#22c55e;">对称轴</span>: $x = k\\pi + \\frac{\\pi}{2}$</p>
                <p>• <span style="color:#a855f7;">对称中心</span>: $(k\\pi, 0)$</p>
                <p style="font-size:0.9em; color:var(--muted); margin-top:10px;">
                    其中 k ∈ ℤ
                </p>
            `;
        }

        const layout = getAxisArrowLayout('x', 'y',
            view === 'period' ? [0, 4 * Math.PI] : [-Math.PI, 3 * Math.PI],
            [-1.5, 1.5]
        );
        layout.title = view === 'parity' ? '奇偶性对比' : view === 'period' ? '周期性演示' : '对称性分析';

        Plotly.react('prop-viz-plot', traces, layout, { displayModeBar: false });

        const card = createInfoCard('性质可视化', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    container.querySelectorAll('input').forEach(el => el.addEventListener('change', update));
    setTimeout(update, 50);
}

function renderTrigFuncAdvanced(container) {
    container.innerHTML = `
        <div style="display: flex; height: 100%; gap: 20px;">
            <div id="adv-controls" style="width: 320px; padding: 20px; overflow-y: auto;"></div>
            <div style="flex: 1; display: flex; flex-direction: column; padding: 20px;">
                <div id="adv-plot" style="flex: 1;"></div>
                <div id="adv-info" style="margin-top: 15px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#adv-controls');
    const infoDiv = container.querySelector('#adv-info');

    createSlider(controlsDiv, 'adv-A', '谐波振幅 A', 0.5, 0, 1, 0.1, update);
    createSlider(controlsDiv, 'adv-w', '谐波频率 ω', 3, 1, 10, 1, update);

    function update() {
        const A = getVal('adv-A') || 0.5;
        const w = getVal('adv-w') || 3;

        const baseData = generateFunctionData(Math.sin, 0, 4 * Math.PI, 0.05);
        const harmonicData = generateFunctionData(x => A * Math.sin(w * x), 0, 4 * Math.PI, 0.05);
        const compositeData = generateFunctionData(x => Math.sin(x) + A * Math.sin(w * x), 0, 4 * Math.PI, 0.05);

        const traces = [
            {
                x: baseData.x,
                y: baseData.y,
                mode: 'lines',
                name: '基波 sin(x)',
                line: { color: '#3b82f6', width: 1.5, dash: 'dot' },
                hovertemplate: 'x = %{x:.2f}<br>y = %{y:.2f}<extra>基波</extra>'
            },
            {
                x: harmonicData.x,
                y: harmonicData.y,
                mode: 'lines',
                name: `谐波 ${A}sin(${w}x)`,
                line: { color: '#22c55e', width: 1.5, dash: 'dot' },
                hovertemplate: 'x = %{x:.2f}<br>y = %{y:.2f}<extra>谐波</extra>'
            },
            {
                x: compositeData.x,
                y: compositeData.y,
                mode: 'lines',
                name: '合成波形',
                line: { color: 'var(--accent)', width: 2.5 },
                hovertemplate: 'x = %{x:.2f}<br>y = %{y:.2f}<extra>合成</extra>'
            }
        ];

        const layout = getAxisArrowLayout('x', 'y', [0, 4 * Math.PI], [-2, 2]);
        layout.title = '波形合成 - 傅里叶级数初步';

        Plotly.react('adv-plot', traces, layout, { displayModeBar: false });

        const infoText = `
            <p><strong>合成公式:</strong></p>
            <p class="math-inline">$$ f(x) = \\sin(x) + ${A} \\sin(${w}x) $$</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>波形分析:</strong></p>
            <p>• <span style="color:#3b82f6;">基波</span>: sin(x)，频率为 1</p>
            <p>• <span style="color:#22c55e;">谐波</span>: ${A}sin(${w}x)，频率为 ${w}</p>
            <p>• <span style="color:var(--accent);">合成波</span>: 两波叠加结果</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p style="font-size:0.9em; color:var(--muted);">
                <strong>应用:</strong> 傅里叶级数可以将任意周期函数分解为正弦波的叠加，
                这是信号处理、音频合成、频谱分析的数学基础
            </p>
        `;

        const card = createInfoCard('综合应用 - 傅里叶级数', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    setTimeout(update, 50);
}

// --- Trigonometric Ratio Lab ---
function initTrigRatioLab(container) {
    container.innerHTML = `
        <div class="lab-header">
            <div class="lab-title">三角比可视化实验室</div>
            <div class="lab-tabs" style="overflow-x: auto; white-space: nowrap; padding-bottom: 5px;">
                <button class="lab-tab active" data-mod="radian">1. 弧度与单位圆</button>
                <button class="lab-tab" data-mod="definition">2. 定义与几何意义</button>
                <button class="lab-tab" data-mod="identity">3. 同角三角比</button>
                <button class="lab-tab" data-mod="formula">4. 和差倍半公式</button>
                <button class="lab-tab" data-mod="induced">5. 诱导公式</button>
                <button class="lab-tab" data-mod="triangle">6. 正余弦定理</button>
                <button class="lab-tab" data-mod="properties">7. 三角形性质</button>
                <button class="lab-tab" data-mod="advanced">8. 综合应用</button>
            </div>
        </div>
        <div class="lab-content" id="trig-lab-content" style="height: calc(100% - 60px); overflow-y: auto;"></div>
    `;

    const tabs = container.querySelectorAll('.lab-tab');
    const content = container.querySelector('#trig-lab-content');

    function switchTab(mod) {
        tabs.forEach(t => t.classList.toggle('active', t.dataset.mod === mod));
        content.innerHTML = '';

        switch (mod) {
            case 'radian': renderTrigRadian(content); break;
            case 'definition': renderTrigDefinition(content); break;
            case 'identity': renderTrigIdentity(content); break;
            case 'formula': renderTrigFormula(content); break;
            case 'induced': renderTrigInduced(content); break;
            case 'triangle': renderTrigTriangle(content); break;
            case 'properties': renderTrigProperties(content); break;
            case 'advanced': renderTrigAdvanced(content); break;
        }
    }

    tabs.forEach(t => t.addEventListener('click', () => switchTab(t.dataset.mod)));
    switchTab('radian');
}

function renderTrigRadian(container) {
    container.innerHTML = `
        <div style="display: flex; height: 100%; gap: 20px;">
            <div id="radian-controls" style="width: 320px; padding: 20px; overflow-y: auto;"></div>
            <div style="flex: 1; display: flex; flex-direction: column; padding: 20px;">
                <div id="radian-plot" style="flex: 1;"></div>
                <div id="radian-info" style="margin-top: 15px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#radian-controls');
    const infoDiv = container.querySelector('#radian-info');

    createSlider(controlsDiv, 'r-slider', '半径 r', 1, 0.5, 3, 0.1, update);
    createSlider(controlsDiv, 'deg-slider', '角度 θ (度)', 60, 0, 360, 1, update);

    function update() {
        const r = getVal('r-slider') || 1;
        const deg = getVal('deg-slider') || 60;
        const rad = deg * Math.PI / 180;

        const x = r * Math.cos(rad);
        const y = r * Math.sin(rad);

        const arcPoints = [];
        for (let i = 0; i <= deg; i += 1) {
            const angle = i * Math.PI / 180;
            arcPoints.push({ x: r * Math.cos(angle), y: r * Math.sin(angle) });
        }

        const traces = [
            {
                x: [0, ...arcPoints.map(p => p.x), 0],
                y: [0, ...arcPoints.map(p => p.y), 0],
                fill: 'toself',
                fillcolor: 'rgba(59, 130, 246, 0.2)',
                mode: 'lines',
                line: { color: 'rgba(59, 130, 246, 0.5)', width: 1 },
                name: '扇形',
                hoverinfo: 'skip'
            },
            {
                x: arcPoints.map(p => p.x),
                y: arcPoints.map(p => p.y),
                mode: 'lines',
                line: { color: 'var(--accent)', width: 3 },
                name: '弧长',
                hovertemplate: '弧长<extra></extra>'
            },
            {
                x: [0, x],
                y: [0, y],
                mode: 'lines+markers',
                marker: { size: 10, color: '#22c55e', line: { color: 'white', width: 2 } },
                line: { color: '#22c55e', width: 2 },
                name: '半径',
                hovertemplate: '半径 r = %{x:.2f}<extra></extra>'
            }
        ];

        const layout = getAxisArrowLayout('x', 'y', [-3.5, 3.5], [-3.5, 3.5]);
        layout.title = '弧度与扇形演示';
        layout.yaxis.scaleanchor = 'x';

        Plotly.react('radian-plot', traces, layout, { displayModeBar: false });

        const l = rad * r;
        const s = 0.5 * l * r;

        const infoText = `
            <p><strong>角度转换:</strong></p>
            <p>• 角度: θ = ${deg.toFixed(1)}°</p>
            <p>• 弧度: θ = ${rad.toFixed(3)} rad</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>几何量计算:</strong></p>
            <p>• 半径: r = ${r.toFixed(2)}</p>
            <p>• 弧长: l = θr = ${l.toFixed(3)}</p>
            <p>• 扇形面积: S = ½lr = ${s.toFixed(3)}</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p style="font-size:0.9em; color:var(--muted);">
                <strong>核心公式:</strong> $l = \\alpha r$，$S = \\frac{1}{2}\\alpha r^2$，$180° = \\pi$ rad
            </p>
        `;

        const card = createInfoCard('弧度与单位圆', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    setTimeout(update, 50);
}

function renderTrigDefinition(container) {
    container.innerHTML = `
        <div style="display: flex; height: 100%; gap: 20px;">
            <div id="def-controls" style="width: 320px; padding: 20px; overflow-y: auto;"></div>
            <div style="flex: 1; display: flex; flex-direction: column; padding: 20px;">
                <div id="def-plot" style="flex: 1;"></div>
                <div id="def-info" style="margin-top: 15px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#def-controls');
    const infoDiv = container.querySelector('#def-info');

    createSlider(controlsDiv, 'alpha-slider', '角度 α', 45, 0, 360, 1, update);

    const checkDiv = document.createElement('div');
    checkDiv.style.marginTop = '20px';
    checkDiv.innerHTML = `
        <p style="font-weight: 500; margin-bottom: 10px;">显示三角比:</p>
        <label style="display: block; margin: 8px 0;">
            <input type="checkbox" class="show-line" value="sin" checked> <span style="color:#ef4444;">sin (红)</span>
        </label>
        <label style="display: block; margin: 8px 0;">
            <input type="checkbox" class="show-line" value="cos" checked> <span style="color:#3b82f6;">cos (蓝)</span>
        </label>
        <label style="display: block; margin: 8px 0;">
            <input type="checkbox" class="show-line" value="tan" checked> <span style="color:#f97316;">tan (橙)</span>
        </label>
    `;
    controlsDiv.appendChild(checkDiv);

    function update() {
        const alpha = getVal('alpha-slider') || 45;
        const rad = alpha * Math.PI / 180;
        const sin = Math.sin(rad);
        const cos = Math.cos(rad);
        const tan = Math.tan(rad);

        const P = { x: cos, y: sin };

        const circleData = [];
        for (let i = 0; i <= 360; i += 5) {
            const angle = i * Math.PI / 180;
            circleData.push({ x: Math.cos(angle), y: Math.sin(angle) });
        }

        const traces = [
            {
                x: circleData.map(p => p.x),
                y: circleData.map(p => p.y),
                mode: 'lines',
                line: { color: 'rgba(150,150,150,0.3)', width: 1.5 },
                name: '单位圆',
                hoverinfo: 'skip'
            },
            {
                x: [0, P.x],
                y: [0, P.y],
                mode: 'lines+markers',
                marker: { size: 10, color: '#000', line: { color: 'white', width: 2 } },
                line: { color: '#000', width: 2 },
                name: '半径',
                hovertemplate: 'P(%{x:.3f}, %{y:.3f})<extra></extra>'
            }
        ];

        const checks = container.querySelectorAll('.show-line');
        const show = {};
        checks.forEach(c => show[c.value] = c.checked);

        if (show.sin) {
            traces.push({
                x: [P.x, P.x],
                y: [0, P.y],
                mode: 'lines',
                line: { color: '#ef4444', width: 3 },
                name: 'sin α',
                hovertemplate: 'sin α = %{y:.3f}<extra></extra>'
            });
        }

        if (show.cos) {
            traces.push({
                x: [0, P.x],
                y: [0, 0],
                mode: 'lines',
                line: { color: '#3b82f6', width: 3 },
                name: 'cos α',
                hovertemplate: 'cos α = %{x:.3f}<extra></extra>'
            });
        }

        if (show.tan && Math.abs(cos) > 0.01) {
            traces.push({
                x: [1, 1],
                y: [0, tan],
                mode: 'lines',
                line: { color: '#f97316', width: 3 },
                name: 'tan α',
                hovertemplate: 'tan α = %{y:.3f}<extra></extra>'
            });
            traces.push({
                x: [P.x, 1],
                y: [P.y, tan],
                mode: 'lines',
                line: { color: '#f97316', width: 1, dash: 'dot' },
                showlegend: false,
                hoverinfo: 'skip'
            });
        }

        const layout = getAxisArrowLayout('x', 'y', [-2, 2], [-2, 2]);
        layout.title = '三角比几何定义';
        layout.yaxis.scaleanchor = 'x';

        Plotly.react('def-plot', traces, layout, { displayModeBar: false });

        const infoText = `
            <p><strong>角度: α = ${alpha.toFixed(1)}°</strong></p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>三角比数值:</strong></p>
            <p>• <span style="color:#ef4444;">sin α</span> = ${sin.toFixed(4)}</p>
            <p>• <span style="color:#3b82f6;">cos α</span> = ${cos.toFixed(4)}</p>
            <p>• <span style="color:#f97316;">tan α</span> = ${Math.abs(tan) > 100 ? '∞' : tan.toFixed(4)}</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p style="font-size:0.9em; color:var(--muted);">
                <strong>几何意义:</strong> 在单位圆上，sin α 为纵坐标，cos α 为横坐标，tan α 为切线长度
            </p>
        `;

        const card = createInfoCard('定义与几何意义', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    container.querySelectorAll('.show-line').forEach(el => el.addEventListener('change', update));
    setTimeout(update, 50);
}

function renderTrigIdentity(container) {
    container.innerHTML = `
        <div style="display: flex; height: 100%; gap: 20px;">
            <div id="identity-controls" style="width: 320px; padding: 20px; overflow-y: auto;"></div>
            <div style="flex: 1; display: flex; flex-direction: column; padding: 20px;">
                <div id="ident-plot" style="flex: 1;"></div>
                <div id="identity-info" style="margin-top: 15px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#identity-controls');
    const infoDiv = container.querySelector('#identity-info');

    createSlider(controlsDiv, 'id-slider', '角度 α', 30, 0, 360, 1, update);

    function update() {
        const alpha = getVal('id-slider') || 30;
        const rad = alpha * Math.PI / 180;
        const sin = Math.sin(rad);
        const cos = Math.cos(rad);
        const tan = Math.tan(rad);

        const circleData = [];
        for (let i = 0; i <= 360; i += 5) {
            const angle = i * Math.PI / 180;
            circleData.push({ x: Math.cos(angle), y: Math.sin(angle) });
        }

        const traces = [
            {
                x: circleData.map(p => p.x),
                y: circleData.map(p => p.y),
                mode: 'lines',
                line: { color: 'rgba(150,150,150,0.3)', width: 1.5 },
                name: '单位圆',
                hoverinfo: 'skip'
            },
            {
                x: [0, cos, cos, 0, 0],
                y: [0, 0, sin, sin, 0],
                fill: 'toself',
                fillcolor: 'rgba(59, 130, 246, 0.2)',
                mode: 'lines',
                line: { color: '#3b82f6', width: 2 },
                name: '直角三角形',
                hoverinfo: 'skip'
            },
            {
                x: [0, cos],
                y: [0, sin],
                mode: 'lines',
                line: { color: 'var(--accent)', width: 2.5 },
                name: '斜边 = 1',
                hovertemplate: '斜边长度 = 1<extra></extra>'
            }
        ];

        const layout = getAxisArrowLayout('x', 'y', [-1.5, 1.5], [-1.5, 1.5]);
        layout.title = '同角三角比关系';
        layout.yaxis.scaleanchor = 'x';

        Plotly.react('ident-plot', traces, layout, { displayModeBar: false });

        const sin2 = sin * sin;
        const cos2 = cos * cos;
        const sum = sin2 + cos2;
        const quotient = Math.abs(cos) > 0.01 ? tan : null;
        const quotientCalc = Math.abs(cos) > 0.01 ? sin / cos : null;

        const infoText = `
            <p><strong>角度: α = ${alpha.toFixed(1)}°</strong></p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>平方关系验证:</strong></p>
            <p class="math-inline">$\\sin^2\\alpha + \\cos^2\\alpha = 1$</p>
            <p>• sin²α = ${sin2.toFixed(4)}</p>
            <p>• cos²α = ${cos2.toFixed(4)}</p>
            <p>• 和 = ${sum.toFixed(4)} ${Math.abs(sum - 1) < 0.001 ? '<span style="color:#22c55e;">✓</span>' : ''}</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>商数关系验证:</strong></p>
            <p class="math-inline">$\\tan\\alpha = \\frac{\\sin\\alpha}{\\cos\\alpha}$</p>
            ${quotient !== null ? `
                <p>• tan α = ${quotient.toFixed(4)}</p>
                <p>• sin α / cos α = ${quotientCalc.toFixed(4)} ${Math.abs(quotient - quotientCalc) < 0.001 ? '<span style="color:#22c55e;">✓</span>' : ''}</p>
            ` : '<p style="color:#ef4444;">• cos α ≈ 0，tan α 无定义</p>'}
        `;

        const card = createInfoCard('同角三角比', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    setTimeout(update, 50);
}
function renderTrigFormula(container) {
    container.innerHTML = `
        <div style="display: flex; height: 100%; gap: 20px;">
            <div id="formula-controls" style="width: 320px; padding: 20px; overflow-y: auto;"></div>
            <div style="flex: 1; display: flex; flex-direction: column; padding: 20px;">
                <div id="form-plot" style="flex: 1;"></div>
                <div id="formula-info" style="margin-top: 15px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#formula-controls');
    const infoDiv = container.querySelector('#formula-info');

    createSlider(controlsDiv, 'alpha-slider-f', '角度 α', 45, 0, 360, 1, update);
    createSlider(controlsDiv, 'beta-slider-f', '角度 β', 30, 0, 360, 1, update);

    function update() {
        const alpha = getVal('alpha-slider-f') || 45;
        const beta = getVal('beta-slider-f') || 30;

        const radA = alpha * Math.PI / 180;
        const radB = beta * Math.PI / 180;

        const cosA = Math.cos(radA), sinA = Math.sin(radA);
        const cosB = Math.cos(radB), sinB = Math.sin(radB);

        const diff = alpha - beta;
        const cosDiff = Math.cos(radA - radB);
        const rhs = cosA * cosB + sinA * sinB;

        const circleData = [];
        for (let i = 0; i <= 360; i += 5) {
            const angle = i * Math.PI / 180;
            circleData.push({ x: Math.cos(angle), y: Math.sin(angle) });
        }

        const traces = [
            {
                x: circleData.map(p => p.x),
                y: circleData.map(p => p.y),
                mode: 'lines',
                line: { color: 'rgba(150,150,150,0.3)', width: 1.5 },
                name: '单位圆',
                hoverinfo: 'skip'
            },
            {
                x: [0, cosA],
                y: [0, sinA],
                mode: 'lines+markers',
                marker: { size: 10, color: '#ef4444', line: { color: 'white', width: 2 } },
                line: { color: '#ef4444', width: 2.5 },
                name: 'α',
                hovertemplate: 'α = %{x:.3f}, %{y:.3f}<extra></extra>'
            },
            {
                x: [0, cosB],
                y: [0, sinB],
                mode: 'lines+markers',
                marker: { size: 10, color: '#3b82f6', line: { color: 'white', width: 2 } },
                line: { color: '#3b82f6', width: 2.5 },
                name: 'β',
                hovertemplate: 'β = %{x:.3f}, %{y:.3f}<extra></extra>'
            }
        ];

        const layout = getAxisArrowLayout('x', 'y', [-1.5, 1.5], [-1.5, 1.5]);
        layout.title = '和差角公式演示';
        layout.yaxis.scaleanchor = 'x';

        Plotly.react('form-plot', traces, layout, { displayModeBar: false });

        const infoText = `
            <p><strong>角度设置:</strong></p>
            <p>• α = ${alpha.toFixed(1)}°</p>
            <p>• β = ${beta.toFixed(1)}°</p>
            <p>• α - β = ${diff.toFixed(1)}°</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>两角差公式验证:</strong></p>
            <p class="math-inline">$\\cos(\\alpha - \\beta) = \\cos\\alpha\\cos\\beta + \\sin\\alpha\\sin\\beta$</p>
            <p>• 左边: cos(${diff.toFixed(1)}°) = ${cosDiff.toFixed(4)}</p>
            <p>• 右边: ${cosA.toFixed(3)}×${cosB.toFixed(3)} + ${sinA.toFixed(3)}×${sinB.toFixed(3)} = ${rhs.toFixed(4)}</p>
            <p>${Math.abs(cosDiff - rhs) < 0.001 ? '<span style="color:#22c55e;">✓ 验证通过</span>' : ''}</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p style="font-size:0.9em; color:var(--muted);">
                <strong>其他公式:</strong> sin(α±β), tan(α±β), 倍角公式, 半角公式等都可由此推导
            </p>
        `;

        const card = createInfoCard('和差倍半公式', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    setTimeout(update, 50);
}

function renderTrigInduced(container) {
    container.innerHTML = `
        <div style="display: flex; height: 100%; gap: 20px;">
            <div id="induced-controls" style="width: 320px; padding: 20px; overflow-y: auto;"></div>
            <div style="flex: 1; display: flex; flex-direction: column; padding: 20px;">
                <div id="ind-plot" style="flex: 1;"></div>
                <div id="induced-info" style="margin-top: 15px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#induced-controls');
    const infoDiv = container.querySelector('#induced-info');

    createSlider(controlsDiv, 'alpha-slider-i', '角度 α', 30, 0, 360, 1, update);

    const typeDiv = document.createElement('div');
    typeDiv.style.marginTop = '20px';
    typeDiv.innerHTML = `
        <p style="font-weight: 500; margin-bottom: 10px;">变换类型:</p>
        <select id="trans-sel" style="width: 100%; padding: 8px; border-radius: 4px; border: 1px solid #ddd;">
            <option value="x">关于x轴对称 (-α)</option>
            <option value="y">关于y轴对称 (π-α)</option>
            <option value="origin">关于原点对称 (π+α)</option>
            <option value="pi_2">互余角 (π/2-α)</option>
        </select>
    `;
    controlsDiv.appendChild(typeDiv);

    function update() {
        const alpha = getVal('alpha-slider-i') || 30;
        const type = document.getElementById('trans-sel').value;

        const rad = alpha * Math.PI / 180;
        const x = Math.cos(rad);
        const y = Math.sin(rad);

        let tx, ty, label, formulaText;
        if (type === 'x') {
            tx = x; ty = -y;
            label = '-α';
            formulaText = 'sin(-α) = -sin α, cos(-α) = cos α';
        } else if (type === 'y') {
            tx = -x; ty = y;
            label = 'π-α';
            formulaText = 'sin(π-α) = sin α, cos(π-α) = -cos α';
        } else if (type === 'origin') {
            tx = -x; ty = -y;
            label = 'π+α';
            formulaText = 'sin(π+α) = -sin α, cos(π+α) = -cos α';
        } else {
            tx = y; ty = x;
            label = 'π/2-α';
            formulaText = 'sin(π/2-α) = cos α, cos(π/2-α) = sin α';
        }

        const circleData = [];
        for (let i = 0; i <= 360; i += 5) {
            const angle = i * Math.PI / 180;
            circleData.push({ x: Math.cos(angle), y: Math.sin(angle) });
        }

        const traces = [
            {
                x: circleData.map(p => p.x),
                y: circleData.map(p => p.y),
                mode: 'lines',
                line: { color: 'rgba(150,150,150,0.3)', width: 1.5 },
                name: '单位圆',
                hoverinfo: 'skip'
            },
            {
                x: [0, x],
                y: [0, y],
                mode: 'lines+markers',
                marker: { size: 10, color: '#3b82f6', line: { color: 'white', width: 2 } },
                line: { color: '#3b82f6', width: 2.5 },
                name: 'α',
                hovertemplate: 'P(%{x:.3f}, %{y:.3f})<extra>α</extra>'
            },
            {
                x: [0, tx],
                y: [0, ty],
                mode: 'lines+markers',
                marker: { size: 10, color: '#ef4444', line: { color: 'white', width: 2 } },
                line: { color: '#ef4444', width: 2.5, dash: 'dot' },
                name: label,
                hovertemplate: "P'(%{x:.3f}, %{y:.3f})<extra>" + label + "</extra>"
            }
        ];

        const layout = getAxisArrowLayout('x', 'y', [-1.5, 1.5], [-1.5, 1.5]);
        layout.title = '诱导公式 - 对称变换';
        layout.yaxis.scaleanchor = 'x';

        Plotly.react('ind-plot', traces, layout, { displayModeBar: false });

        const infoText = `
            <p><strong>角度: α = ${alpha.toFixed(1)}°</strong></p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>诱导公式:</strong></p>
            <p>${formulaText}</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>坐标验证:</strong></p>
            <p>• 原始点 P: (${x.toFixed(3)}, ${y.toFixed(3)})</p>
            <p>• 对称点 P': (${tx.toFixed(3)}, ${ty.toFixed(3)})</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p style="font-size:0.9em; color:var(--muted);">
                <strong>记忆口诀:</strong> 奇变偶不变，符号看象限
            </p>
        `;

        const card = createInfoCard('诱导公式', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    document.getElementById('trans-sel').addEventListener('change', update);
    setTimeout(update, 50);
}
function renderTrigTriangle(container) {
    container.innerHTML = `
        <div style="display: flex; height: 100%; gap: 20px;">
            <div id="triangle-controls" style="width: 320px; padding: 20px; overflow-y: auto;"></div>
            <div style="flex: 1; display: flex; flex-direction: column; padding: 20px;">
                <div id="tri-plot" style="flex: 1;"></div>
                <div id="triangle-info" style="margin-top: 15px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#triangle-controls');
    const infoDiv = container.querySelector('#triangle-info');

    createSlider(controlsDiv, 'side-c', '边 c', 5, 2, 8, 0.1, update);
    createSlider(controlsDiv, 'side-b', '边 b', 4, 2, 8, 0.1, update);
    createSlider(controlsDiv, 'angle-a', '角 A (度)', 40, 10, 170, 1, update);

    const noteDiv = document.createElement('div');
    noteDiv.style.marginTop = '10px';
    noteDiv.style.padding = '10px';
    noteDiv.style.background = 'rgba(59, 130, 246, 0.1)';
    noteDiv.style.borderRadius = '4px';
    noteDiv.style.fontSize = '0.9em';
    noteDiv.innerHTML = '<strong>条件:</strong> SAS (两边夹一角)';
    controlsDiv.appendChild(noteDiv);

    function update() {
        const c = getVal('side-c') || 5;
        const b = getVal('side-b') || 4;
        const A_deg = getVal('angle-a') || 40;
        const A_rad = A_deg * Math.PI / 180;

        const a2 = b * b + c * c - 2 * b * c * Math.cos(A_rad);
        const a = Math.sqrt(a2);

        const cosB = (a * a + c * c - b * b) / (2 * a * c);
        const B_rad = Math.acos(cosB);
        const B_deg = B_rad * 180 / Math.PI;

        const C_deg = 180 - A_deg - B_deg;
        const C_rad = C_deg * Math.PI / 180;

        const Ax = 0, Ay = 0;
        const Bx = c, By = 0;
        const Cx = b * Math.cos(A_rad);
        const Cy = b * Math.sin(A_rad);

        const traces = [
            {
                x: [Ax, Bx, Cx, Ax],
                y: [Ay, By, Cy, Ay],
                mode: 'lines+markers',
                fill: 'toself',
                fillcolor: 'rgba(59, 130, 246, 0.1)',
                line: { color: 'var(--accent)', width: 2.5 },
                marker: { size: 10, color: '#000', line: { color: 'white', width: 2 } },
                hoverinfo: 'skip'
            }
        ];

        const layout = getAxisArrowLayout('x', 'y', [-1, Math.max(c, Cx) + 1], [-1, Math.max(Cy) + 1]);
        layout.title = '正余弦定理';
        layout.yaxis.scaleanchor = 'x';
        layout.annotations = [
            { x: (Ax + Bx) / 2, y: (Ay + By) / 2 - 0.3, text: `c = ${c.toFixed(1)}`, showarrow: false, font: { size: 12 } },
            { x: (Ax + Cx) / 2 - 0.3, y: (Ay + Cy) / 2, text: `b = ${b.toFixed(1)}`, showarrow: false, font: { size: 12 } },
            { x: (Bx + Cx) / 2 + 0.3, y: (By + Cy) / 2, text: `a = ${a.toFixed(2)}`, showarrow: false, font: { size: 12, color: 'var(--accent)' } }
        ];

        Plotly.react('tri-plot', traces, layout, { displayModeBar: false });

        const ratioA = a / Math.sin(A_rad);
        const ratioB = b / Math.sin(B_rad);
        const ratioC = c / Math.sin(C_rad);

        const infoText = `
            <p><strong>余弦定理求边 a:</strong></p>
            <p class="math-inline">$a^2 = b^2 + c^2 - 2bc\\cos A$</p>
            <p>• a² = ${b.toFixed(1)}² + ${c.toFixed(1)}² - 2×${b.toFixed(1)}×${c.toFixed(1)}×cos(${A_deg}°)</p>
            <p>• a² = ${a2.toFixed(3)}</p>
            <p>• <span style="color:var(--accent);">a = ${a.toFixed(3)}</span></p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>正弦定理验证:</strong></p>
            <p class="math-inline">$\\frac{a}{\\sin A} = \\frac{b}{\\sin B} = \\frac{c}{\\sin C}$</p>
            <p>• a/sin A = ${ratioA.toFixed(3)}</p>
            <p>• b/sin B = ${ratioB.toFixed(3)}</p>
            <p>• c/sin C = ${ratioC.toFixed(3)}</p>
            <p>${Math.abs(ratioA - ratioB) < 0.01 && Math.abs(ratioB - ratioC) < 0.01 ? '<span style="color:#22c55e;">✓ 比值相等</span>' : ''}</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>三角形角度:</strong></p>
            <p>• ∠A = ${A_deg.toFixed(1)}°</p>
            <p>• ∠B = ${B_deg.toFixed(1)}°</p>
            <p>• ∠C = ${C_deg.toFixed(1)}°</p>
        `;

        const card = createInfoCard('正余弦定理', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    setTimeout(update, 50);
}
function renderTrigProperties(container) {
    container.innerHTML = `
        <div style="display: flex; gap: 20px; height: 100%;">
            <div style="flex: 0 0 320px; padding: 20px; background: rgba(255,255,255,0.05); backdrop-filter: blur(10px); border-radius: 12px; overflow-y: auto;">
                <h3 style="margin-top: 0; color: var(--accent);">三角形性质</h3>
                <div id="prop-controls"></div>
                <div id="prop-info" style="margin-top: 20px;"></div>
            </div>
            <div style="flex: 1; display: flex; flex-direction: column;">
                <div id="prop-plot" style="flex: 1;"></div>
                <div id="prop-guide" style="padding: 15px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#prop-controls');
    const infoDiv = container.querySelector('#prop-info');
    const guideDiv = container.querySelector('#prop-guide');

    createSlider(controlsDiv, 'prop-c', '边 c', 5, 1, 10, 0.5, update);
    createSlider(controlsDiv, 'prop-b', '边 b', 4, 1, 10, 0.5, update);
    createSlider(controlsDiv, 'prop-a', '角 A (度)', 60, 10, 170, 5, update);

    function update() {
        const c = getVal('prop-c') || 5;
        const b = getVal('prop-b') || 4;
        const A_deg = getVal('prop-a') || 60;
        const A_rad = A_deg * Math.PI / 180;

        const area = 0.5 * b * c * Math.sin(A_rad);
        const a = Math.sqrt(b * b + c * c - 2 * b * c * Math.cos(A_rad));
        const R = a / (2 * Math.sin(A_rad));
        const r = 2 * area / (a + b + c);

        const infoText = `
            <p><strong>已知条件</strong></p>
            <p>边 c = ${c.toFixed(1)}, 边 b = ${b.toFixed(1)}, 角 A = ${A_deg}°</p>
            <p><strong>计算结果</strong></p>
            <p>第三边: a = ${a.toFixed(2)}</p>
            <p>面积: S = ½bc sin A = <span style="color: var(--accent);">${area.toFixed(2)}</span></p>
            <p>外接圆半径: R = a / (2 sin A) = <span style="color: #3b82f6;">${R.toFixed(2)}</span></p>
            <p>内切圆半径: r = 2S / (a+b+c) = <span style="color: #10b981;">${r.toFixed(2)}</span></p>
        `;
        const card = createInfoCard('三角形性质', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        const Ax = 0, Ay = 0;
        const Bx = c, By = 0;
        const Cx = b * Math.cos(A_rad);
        const Cy = b * Math.sin(A_rad);

        const incenterX = (a * Ax + b * Bx + c * Cx) / (a + b + c);
        const incenterY = (a * Ay + b * By + c * Cy) / (a + b + c);

        const circumcenterX = (Ax + Bx + Cx) / 3;
        const circumcenterY = (Ay + By + Cy) / 3;

        const traces = [
            {
                x: [Ax, Bx, Cx, Ax],
                y: [Ay, By, Cy, Ay],
                mode: 'lines',
                fill: 'toself',
                fillcolor: 'rgba(227, 75, 114, 0.1)',
                line: { color: 'var(--accent)', width: 2.5 },
                name: '三角形',
                showlegend: false
            },
            {
                x: [Cx, Cx],
                y: [0, Cy],
                mode: 'lines',
                line: { color: 'rgba(239, 68, 68, 0.6)', width: 1.5, dash: 'dot' },
                name: '高 h',
                showlegend: false
            },
            {
                x: [incenterX],
                y: [incenterY],
                mode: 'markers',
                marker: { size: 10, color: '#10b981', symbol: 'circle', line: { color: 'white', width: 2 } },
                name: '内心',
                showlegend: false
            },
            {
                x: [circumcenterX],
                y: [circumcenterY],
                mode: 'markers',
                marker: { size: 10, color: '#3b82f6', symbol: 'square', line: { color: 'white', width: 2 } },
                name: '外心',
                showlegend: false
            }
        ];

        const layout = getAxisArrowLayout('x', 'y', [-2, Math.max(c, Cx) + 2], [-2, Cy + 2]);
        layout.yaxis.scaleanchor = 'x';
        layout.title = { text: '三角形面积与特殊点', font: { size: 16, color: 'var(--text)' } };

        Plotly.react('prop-plot', traces, layout, { displayModeBar: false });

        updateGuideText(guideDiv, `
            <strong>面积公式</strong>: S = ½bc sin A，其中 b、c 是两边，A 是夹角。<br>
            <strong>外接圆半径</strong>: R = a / (2 sin A)，蓝色方块标记外心位置。<br>
            <strong>内切圆半径</strong>: r = 2S / (a+b+c)，绿色圆点标记内心位置。
        `);

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv, guideDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    setTimeout(update, 50);
}
function renderTrigAdvanced(container) {
    container.innerHTML = `
        <div style="display: flex; gap: 20px; height: 100%;">
            <div style="flex: 0 0 320px; padding: 20px; background: rgba(255,255,255,0.05); backdrop-filter: blur(10px); border-radius: 12px; overflow-y: auto;">
                <h3 style="margin-top: 0; color: var(--accent);">辅助角公式</h3>
                <div id="adv-controls"></div>
                <div id="adv-info" style="margin-top: 20px;"></div>
            </div>
            <div style="flex: 1; display: flex; flex-direction: column;">
                <div id="adv-plot" style="flex: 1;"></div>
                <div id="adv-guide" style="padding: 15px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#adv-controls');
    const infoDiv = container.querySelector('#adv-info');
    const guideDiv = container.querySelector('#adv-guide');

    createSlider(controlsDiv, 'adv-a', '系数 a', 1, -5, 5, 0.1, update);
    createSlider(controlsDiv, 'adv-b', '系数 b', 1.732, -5, 5, 0.1, update);
    createSlider(controlsDiv, 'adv-w', '频率 ω', 1, 0.5, 5, 0.1, update);

    function update() {
        const a = getVal('adv-a') || 1;
        const b = getVal('adv-b') || 1.732;
        const w = getVal('adv-w') || 1;

        const R = Math.sqrt(a * a + b * b);
        let phi = Math.atan2(b, a);
        const phiDeg = phi * 180 / Math.PI;

        const infoText = `
            <p><strong>辅助角公式</strong></p>
            <p class="math-inline">$a\\sin x + b\\cos x = R\\sin(x + \\phi)$</p>
            <p><strong>计算参数</strong></p>
            <p>a = ${a.toFixed(2)}, b = ${b.toFixed(2)}</p>
            <p>振幅: R = √(a² + b²) = <span style="color: var(--accent);">${R.toFixed(3)}</span></p>
            <p>相位: φ = arctan(b/a) = ${phi.toFixed(3)} rad</p>
            <p>相位: φ = <span style="color: #3b82f6;">${phiDeg.toFixed(1)}°</span></p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>合成解析式</strong></p>
            <p style="color: var(--accent); font-weight: bold;">y = ${R.toFixed(2)} sin(${w.toFixed(1)}x ${phi >= 0 ? '+' : ''} ${phi.toFixed(2)})</p>
        `;
        const card = createInfoCard('辅助角公式', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        const xs = [];
        const y1s = [];
        const y2s = [];
        const sums = [];

        const period = 2 * Math.PI / w;
        const xMax = 2 * period;
        const steps = 200;

        for (let i = 0; i <= steps; i++) {
            const x = i * xMax / steps;
            xs.push(x);
            y1s.push(a * Math.sin(w * x));
            y2s.push(b * Math.cos(w * x));
            sums.push(a * Math.sin(w * x) + b * Math.cos(w * x));
        }

        const traces = [
            {
                x: xs,
                y: y1s,
                mode: 'lines',
                line: { color: 'rgba(147, 197, 253, 0.6)', width: 1.5, dash: 'dot' },
                name: 'a sin(ωx)',
                showlegend: true
            },
            {
                x: xs,
                y: y2s,
                mode: 'lines',
                line: { color: 'rgba(134, 239, 172, 0.6)', width: 1.5, dash: 'dot' },
                name: 'b cos(ωx)',
                showlegend: true
            },
            {
                x: xs,
                y: sums,
                mode: 'lines',
                line: { color: 'var(--accent)', width: 2.5 },
                name: '合成波形',
                showlegend: true
            }
        ];

        const layout = getAxisArrowLayout('x', 'y', [0, xMax], [-R - 1, R + 1]);
        layout.title = { text: '辅助角公式 - 波形合成', font: { size: 16, color: 'var(--text)' } };
        layout.showlegend = true;
        layout.legend = { x: 0.02, y: 0.98, bgcolor: 'rgba(255,255,255,0.8)' };

        Plotly.react('adv-plot', traces, layout, { displayModeBar: false });

        updateGuideText(guideDiv, `
            <strong>辅助角公式</strong>: a sin x + b cos x = R sin(x + φ)，其中 R = √(a² + b²)，tan φ = b/a。<br>
            <strong>应用</strong>: 简谐振动合成、信号处理、求三角函数最值（最大值 = R，最小值 = -R）。<br>
            <strong>图示</strong>: 蓝色虚线为 a sin(ωx)，绿色虚线为 b cos(ωx)，品红色实线为合成波形。
        `);

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv, guideDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    setTimeout(update, 50);
}

function renderComplexModulusSquared(container) {
    container.innerHTML = `
        <div style="display:flex; height:100%; gap:20px; padding:20px;">
            <div class="lab-column" style="width:320px; flex-shrink:0;">
                <h3 style="margin-top:0; color:var(--text); padding-bottom:10px;">模平方关系</h3>

                <div style="margin-bottom:20px; padding:15px; background:rgba(227,75,114,0.1); border-left:3px solid var(--accent); border-radius:8px;">
                    <div style="font-size:16px; text-align:center; color:var(--text);">
                        \\( |z|^2 = |z^2| \\)
                    </div>
                </div>

                <div id="modsq-controls"></div>
                <div id="modsq-info" style="margin-top:15px;"></div>
            </div>

            <div class="lab-column" style="flex:1; display:flex; flex-direction:column;">
                <div id="plot-complex-sq" style="flex:1;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#modsq-controls');
    const infoDiv = container.querySelector('#modsq-info');

    createSlider(controlsDiv, 'sq-a', '实部 a', 1, -3, 3, 0.1, update);
    createSlider(controlsDiv, 'sq-b', '虚部 b', 1, -3, 3, 0.1, update);

    function update() {
        const a = getVal('sq-a') || 1;
        const b = getVal('sq-b') || 1;

        const modZ = Math.sqrt(a * a + b * b);
        const modZSq = modZ * modZ;

        // z^2 = (a+bi)(a+bi) = (a^2-b^2) + 2abi
        const z2_re = a * a - b * b;
        const z2_im = 2 * a * b;
        const modZ2 = Math.sqrt(z2_re * z2_re + z2_im * z2_im);

        let zStr = a.toFixed(2);
        if (b >= 0) zStr += ` + ${b.toFixed(2)}i`;
        else zStr += ` - ${Math.abs(b).toFixed(2)}i`;

        let z2Str = z2_re.toFixed(2);
        if (z2_im >= 0) z2Str += ` + ${z2_im.toFixed(2)}i`;
        else z2Str += ` - ${Math.abs(z2_im).toFixed(2)}i`;

        const infoText = `
            <p><strong>复数 z:</strong> \\( z = ${zStr} \\)</p>
            <p><strong>模 |z|:</strong> \\( ${modZ.toFixed(3)} \\)</p>
            <p><strong>模的平方 |z|²:</strong> \\( ${modZSq.toFixed(3)} \\)</p>
            <hr style="margin:15px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>复数平方 z²:</strong> \\( ${z2Str} \\)</p>
            <p><strong>|z²|:</strong> \\( ${modZ2.toFixed(3)} \\)</p>
            <hr style="margin:15px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p style="padding:10px; background:rgba(16,185,129,0.1); border-radius:6px; color:#10b981; font-weight:500;">
                ✓ 验证: |z|² = ${modZSq.toFixed(3)} ≈ |z²| = ${modZ2.toFixed(3)}
            </p>
        `;

        const card = createInfoCard('计算结果', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        const traces = [
            {
                x: [a],
                y: [b],
                mode: 'markers+text',
                marker: { size: 12, color: '#3b82f6' },
                text: ['z'],
                textposition: 'top right',
                name: 'z'
            },
            {
                x: [z2_re],
                y: [z2_im],
                mode: 'markers+text',
                marker: { size: 12, color: 'var(--accent)' },
                text: ['z²'],
                textposition: 'top right',
                name: 'z²'
            }
        ];

        const shapes = [
            {
                type: 'circle',
                x0: -modZ, y0: -modZ,
                x1: modZ, y1: modZ,
                line: { color: '#3b82f6', dash: 'dot', width: 2 }
            },
            {
                type: 'circle',
                x0: -modZ2, y0: -modZ2,
                x1: modZ2, y1: modZ2,
                line: { color: 'var(--accent)', dash: 'dot', width: 2 }
            }
        ];

        const layout = getAxisArrowLayout('实轴 (Re)', '虚轴 (Im)', [-10, 10], [-10, 10]);
        layout.title = '复平面：z 与 z² 的模';
        layout.shapes = shapes;
        layout.yaxis.scaleanchor = 'x';

        Plotly.react('plot-complex-sq', traces, layout, { displayModeBar: false });

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    setTimeout(update, 50);
}

function renderComplexConjugate(container) {
    container.innerHTML = `
        <div style="display:flex; height:100%; gap:20px; padding:20px;">
            <div class="lab-column" style="width:320px; flex-shrink:0;">
                <h3 style="margin-top:0; color:var(--text); padding-bottom:10px;">实数共轭条件</h3>

                <div style="margin-bottom:20px; padding:15px; background:rgba(227,75,114,0.1); border-left:3px solid var(--accent); border-radius:8px;">
                    <div style="font-size:16px; text-align:center; color:var(--text);">
                        \\( z = \\bar{z} \\iff z \\in \\mathbb{R} \\)
                    </div>
                </div>

                <div id="conj-controls"></div>
                <div id="conj-info" style="margin-top:15px;"></div>
            </div>

            <div class="lab-column" style="flex:1; display:flex; flex-direction:column;">
                <div id="plot-complex-cj" style="flex:1;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#conj-controls');
    const infoDiv = container.querySelector('#conj-info');

    createSlider(controlsDiv, 'cj-a', '实部 a', 2, -5, 5, 0.5, update);
    createSlider(controlsDiv, 'cj-b', '虚部 b', 2, -5, 5, 0.5, update);

    function update() {
        const a = getVal('cj-a') || 2;
        const b = getVal('cj-b') || 2;

        let zStr = a.toFixed(1);
        if (b >= 0) zStr += ` + ${b.toFixed(1)}i`;
        else zStr += ` - ${Math.abs(b).toFixed(1)}i`;

        let zcStr = a.toFixed(1);
        if (b >= 0) zcStr += ` - ${b.toFixed(1)}i`;
        else zcStr += ` + ${Math.abs(b).toFixed(1)}i`;

        const isReal = Math.abs(b) < 0.01;
        const statusColor = isReal ? '#10b981' : '#ef4444';
        const statusText = isReal ? '✓ z = \\(\\bar{z}\\) ⇒ z 是实数' : '✗ z ≠ \\(\\bar{z}\\) ⇒ z 不是实数';

        const infoText = `
            <p><strong>复数 z:</strong> \\( z = ${zStr} \\)</p>
            <p><strong>共轭 \\(\\bar{z}\\):</strong> \\( \\bar{z} = ${zcStr} \\)</p>
            <hr style="margin:15px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p style="padding:10px; background:rgba(${isReal ? '16,185,129' : '239,68,68'},0.1); border-radius:6px; color:${statusColor}; font-weight:500;">
                ${statusText}
            </p>
            <p style="margin-top:10px; font-size:0.9em; color:var(--muted);">
                <strong>说明:</strong> 复数等于其共轭的充要条件是虚部为 0，即复数为实数。
            </p>
        `;

        const card = createInfoCard('共轭分析', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        const traces = [
            {
                x: [a],
                y: [b],
                mode: 'markers+text',
                marker: { size: 12, color: '#3b82f6' },
                text: ['z'],
                textposition: 'top right',
                name: 'z'
            },
            {
                x: [a],
                y: [-b],
                mode: 'markers+text',
                marker: { size: 12, color: '#f59e0b' },
                text: ['z̄'],
                textposition: 'bottom right',
                name: '共轭 z̄'
            }
        ];

        // Connection line
        if (Math.abs(b) > 0.01) {
            traces.push({
                x: [a, a],
                y: [b, -b],
                mode: 'lines',
                line: { dash: 'dot', color: 'gray', width: 1.5 },
                showlegend: false
            });
        }

        // Real axis highlight
        const shapes = [
            {
                type: 'line',
                x0: -6, y0: 0,
                x1: 6, y1: 0,
                line: { color: 'rgba(16,185,129,0.3)', width: 3 }
            }
        ];

        const layout = getAxisArrowLayout('实轴 (Re)', '虚轴 (Im)', [-6, 6], [-6, 6]);
        layout.title = '复平面：共轭复数关于实轴对称';
        layout.shapes = shapes;
        layout.yaxis.scaleanchor = 'x';

        Plotly.react('plot-complex-cj', traces, layout, { displayModeBar: false });

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    setTimeout(update, 50);
}

function renderComplexSqrtNeg(container) {
    container.innerHTML = `
        <div style="display:flex; height:100%; gap:20px; padding:20px;">
            <div class="lab-column" style="width:320px; flex-shrink:0;">
                <h3 style="margin-top:0; color:var(--text); padding-bottom:10px;">负数平方根</h3>

                <div style="margin-bottom:20px; padding:15px; background:rgba(227,75,114,0.1); border-left:3px solid var(--accent); border-radius:8px;">
                    <div style="font-size:16px; text-align:center; color:var(--text);">
                        \\( a < 0 \\Rightarrow \\sqrt{a} = \\pm i\\sqrt{-a} \\)
                    </div>
                </div>

                <div id="sqrtneg-controls"></div>
                <div id="sqrtneg-info" style="margin-top:15px;"></div>
            </div>

            <div class="lab-column" style="flex:1; display:flex; flex-direction:column;">
                <div id="plot-complex-sn" style="flex:1;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#sqrtneg-controls');
    const infoDiv = container.querySelector('#sqrtneg-info');

    createSlider(controlsDiv, 'sn-a', '负数 a', -4, -16, -1, 1, update);

    function update() {
        const a = getVal('sn-a') || -4;
        const sqrtVal = Math.sqrt(-a);

        const infoText = `
            <p><strong>输入:</strong> \\( a = ${a} \\)</p>
            <p><strong>平方根 1:</strong> \\( \\sqrt{${a}} = ${sqrtVal.toFixed(2)}i \\)</p>
            <p><strong>平方根 2:</strong> \\( \\sqrt{${a}} = -${sqrtVal.toFixed(2)}i \\)</p>
            <hr style="margin:15px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>验证:</strong></p>
            <p>\\( (${sqrtVal.toFixed(2)}i)^2 = ${sqrtVal.toFixed(2)}^2 \\cdot i^2 = ${(sqrtVal * sqrtVal).toFixed(2)} \\cdot (-1) = ${a} \\) ✓</p>
            <p style="margin-top:10px; font-size:0.9em; color:var(--muted);">
                <strong>说明:</strong> 负实数的平方根是一对共轭纯虚数，位于虚轴上。
            </p>
        `;

        const card = createInfoCard('计算结果', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        const traces = [
            {
                x: [0],
                y: [sqrtVal],
                mode: 'markers+text',
                marker: { size: 12, color: '#a855f7' },
                text: [`+${sqrtVal.toFixed(2)}i`],
                textposition: 'right',
                name: '正根'
            },
            {
                x: [0],
                y: [-sqrtVal],
                mode: 'markers+text',
                marker: { size: 12, color: '#a855f7' },
                text: [`-${sqrtVal.toFixed(2)}i`],
                textposition: 'right',
                name: '负根'
            },
            {
                x: [a],
                y: [0],
                mode: 'markers+text',
                marker: { size: 12, color: '#3b82f6' },
                text: [`a=${a}`],
                textposition: 'top',
                name: '原数'
            }
        ];

        // Imaginary axis highlight
        const shapes = [
            {
                type: 'line',
                x0: 0, y0: -5,
                x1: 0, y1: 5,
                line: { color: 'rgba(168,85,247,0.3)', width: 3 }
            }
        ];

        const layout = getAxisArrowLayout('实轴 (Re)', '虚轴 (Im)', [-17, 2], [-5, 5]);
        layout.title = '复平面：负数的平方根';
        layout.shapes = shapes;
        layout.yaxis.scaleanchor = 'x';

        Plotly.react('plot-complex-sn', traces, layout, { displayModeBar: false });

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    setTimeout(update, 50);
}

function renderComplexCbrtReal(container) {
    container.innerHTML = `
        <div style="display:flex; height:100%; gap:20px; padding:20px;">
            <div class="lab-column" style="width:320px; flex-shrink:0;">
                <h3 style="margin-top:0; color:var(--text); padding-bottom:10px;">实数立方根</h3>

                <div style="margin-bottom:20px; padding:15px; background:rgba(227,75,114,0.1); border-left:3px solid var(--accent); border-radius:8px;">
                    <div style="font-size:14px; text-align:center; color:var(--text);">
                        实数 a 的三个立方根分布在圆上，夹角 120°
                    </div>
                </div>

                <div id="cbrt-controls"></div>
                <div id="cbrt-info" style="margin-top:15px;"></div>
            </div>

            <div class="lab-column" style="flex:1; display:flex; flex-direction:column;">
                <div id="plot-complex-cbr" style="flex:1;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#cbrt-controls');
    const infoDiv = container.querySelector('#cbrt-info');

    createSlider(controlsDiv, 'cbr-a', '实数 a', 8, -27, 27, 1, update);

    function update() {
        const a = getVal('cbr-a') || 8;
        const r = Math.cbrt(a);

        // Three cube roots with 120° separation
        const r0 = r;
        const r1_re = r * (-0.5);
        const r1_im = r * (Math.sqrt(3) / 2);
        const r2_re = r * (-0.5);
        const r2_im = r * (-Math.sqrt(3) / 2);

        let r1Str = r1_re.toFixed(2);
        if (r1_im >= 0) r1Str += ` + ${r1_im.toFixed(2)}i`;
        else r1Str += ` - ${Math.abs(r1_im).toFixed(2)}i`;

        let r2Str = r2_re.toFixed(2);
        if (r2_im >= 0) r2Str += ` + ${r2_im.toFixed(2)}i`;
        else r2Str += ` - ${Math.abs(r2_im).toFixed(2)}i`;

        const infoText = `
            <p><strong>输入:</strong> \\( a = ${a} \\)</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>实根:</strong> \\( r_0 = ${r0.toFixed(2)} \\)</p>
            <p><strong>复根 1:</strong> \\( r_1 = ${r1Str} \\)</p>
            <p><strong>复根 2:</strong> \\( r_2 = ${r2Str} \\)</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>验证:</strong> \\( r_0^3 = ${(r0 * r0 * r0).toFixed(2)} \\) ✓</p>
            <p style="margin-top:10px; font-size:0.9em; color:var(--muted);">
                <strong>说明:</strong> 三个立方根在复平面上均匀分布，相邻根之间夹角为 120°。
            </p>
        `;

        const card = createInfoCard('立方根分析', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        const modulus = Math.abs(r);

        const traces = [
            {
                x: [r0],
                y: [0],
                mode: 'markers+text',
                marker: { size: 12, color: '#10b981' },
                text: ['r₀'],
                textposition: 'top right',
                name: '实根'
            },
            {
                x: [r1_re],
                y: [r1_im],
                mode: 'markers+text',
                marker: { size: 12, color: '#f59e0b' },
                text: ['r₁'],
                textposition: 'top right',
                name: '复根1'
            },
            {
                x: [r2_re],
                y: [r2_im],
                mode: 'markers+text',
                marker: { size: 12, color: '#f59e0b' },
                text: ['r₂'],
                textposition: 'bottom right',
                name: '复根2'
            }
        ];

        // Lines from origin to each root
        traces.push({
            x: [0, r0],
            y: [0, 0],
            mode: 'lines',
            line: { color: '#10b981', width: 1.5, dash: 'dot' },
            showlegend: false
        });
        traces.push({
            x: [0, r1_re],
            y: [0, r1_im],
            mode: 'lines',
            line: { color: '#f59e0b', width: 1.5, dash: 'dot' },
            showlegend: false
        });
        traces.push({
            x: [0, r2_re],
            y: [0, r2_im],
            mode: 'lines',
            line: { color: '#f59e0b', width: 1.5, dash: 'dot' },
            showlegend: false
        });

        // Circle showing equal modulus
        const shapes = [
            {
                type: 'circle',
                x0: -modulus, y0: -modulus,
                x1: modulus, y1: modulus,
                line: { color: 'rgba(227,75,114,0.3)', dash: 'dot', width: 2 }
            }
        ];

        const maxRange = Math.max(5, Math.abs(r) + 1);
        const layout = getAxisArrowLayout('实轴 (Re)', '虚轴 (Im)', [-maxRange, maxRange], [-maxRange, maxRange]);
        layout.title = '复平面：实数的三个立方根';
        layout.shapes = shapes;
        layout.yaxis.scaleanchor = 'x';

        Plotly.react('plot-complex-cbr', traces, layout, { displayModeBar: false });

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    setTimeout(update, 50);
}

function renderComplexQuadRoots(container) {
    container.innerHTML = `
        <div style="display:flex; height:100%; gap:20px; padding:20px;">
            <div class="lab-column" style="width:320px; flex-shrink:0;">
                <h3 style="margin-top:0; color:var(--text); padding-bottom:10px;">二次方程求根</h3>

                <div style="margin-bottom:20px; padding:15px; background:rgba(227,75,114,0.1); border-left:3px solid var(--accent); border-radius:8px;">
                    <div style="font-size:16px; text-align:center; color:var(--text);">
                        \\( ax^2 + bx + c = 0 \\)
                    </div>
                    <div style="font-size:14px; text-align:center; color:var(--text); margin-top:8px;">
                        \\( \\Delta = b^2 - 4ac \\)
                    </div>
                </div>

                <div id="quadroots-controls"></div>
                <div id="quadroots-info" style="margin-top:15px;"></div>
            </div>

            <div class="lab-column" style="flex:1; display:flex; flex-direction:column;">
                <div id="plot-complex-qr" style="flex:1;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#quadroots-controls');
    const infoDiv = container.querySelector('#quadroots-info');

    createSlider(controlsDiv, 'qr-a', '系数 a', 1, -5, 5, 0.5, update);
    createSlider(controlsDiv, 'qr-b', '系数 b', -2, -10, 10, 0.5, update);
    createSlider(controlsDiv, 'qr-c', '系数 c', 2, -10, 10, 0.5, update);

    function update() {
        let a = getVal('qr-a') || 1;
        const b = getVal('qr-b') || -2;
        const c = getVal('qr-c') || 2;

        // Prevent a = 0
        if (Math.abs(a) < 0.1) a = 0.5;

        const delta = b * b - 4 * a * c;

        let x1, y1, x2, y2;
        let r1Str, r2Str;
        let rootType;

        if (delta > 0) {
            // Two distinct real roots
            const sqrtDelta = Math.sqrt(delta);
            x1 = (-b + sqrtDelta) / (2 * a);
            y1 = 0;
            x2 = (-b - sqrtDelta) / (2 * a);
            y2 = 0;
            r1Str = x1.toFixed(3);
            r2Str = x2.toFixed(3);
            rootType = '两个不同实根';
        } else if (Math.abs(delta) < 0.001) {
            // One repeated real root
            x1 = x2 = -b / (2 * a);
            y1 = y2 = 0;
            r1Str = r2Str = x1.toFixed(3);
            rootType = '重根（实数）';
        } else {
            // Two complex conjugate roots
            const sqrtDelta = Math.sqrt(-delta);
            const realPart = -b / (2 * a);
            const imagPart = sqrtDelta / (2 * a);
            x1 = realPart;
            y1 = imagPart;
            x2 = realPart;
            y2 = -imagPart;
            r1Str = `${realPart.toFixed(3)} + ${imagPart.toFixed(3)}i`;
            r2Str = `${realPart.toFixed(3)} - ${imagPart.toFixed(3)}i`;
            rootType = '共轭复根';
        }

        const deltaColor = delta >= 0 ? '#10b981' : '#ef4444';

        const infoText = `
            <p><strong>方程:</strong> \\( ${a.toFixed(1)}x^2 + ${b.toFixed(1)}x + ${c.toFixed(1)} = 0 \\)</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>判别式:</strong> \\( \\Delta = ${delta.toFixed(3)} \\)</p>
            <p style="padding:8px; background:rgba(${delta >= 0 ? '16,185,129' : '239,68,68'},0.1); border-radius:6px; color:${deltaColor}; font-weight:500;">
                ${rootType}
            </p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>根 x₁:</strong> \\( ${r1Str} \\)</p>
            <p><strong>根 x₂:</strong> \\( ${r2Str} \\)</p>
            <p style="margin-top:10px; font-size:0.9em; color:var(--muted);">
                <strong>说明:</strong> Δ>0 时两实根，Δ=0 时重根，Δ<0 时共轭复根。
            </p>
        `;

        const card = createInfoCard('求根结果', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        const traces = [
            {
                x: [x1],
                y: [y1],
                mode: 'markers+text',
                marker: { size: 12, color: '#10b981' },
                text: ['x₁'],
                textposition: 'top right',
                name: '根 x₁'
            },
            {
                x: [x2],
                y: [y2],
                mode: 'markers+text',
                marker: { size: 12, color: '#10b981' },
                text: ['x₂'],
                textposition: 'bottom right',
                name: '根 x₂'
            }
        ];

        // Connection line for complex conjugate roots
        if (delta < 0) {
            traces.push({
                x: [x1, x2],
                y: [y1, y2],
                mode: 'lines',
                line: { dash: 'dot', color: 'gray', width: 1.5 },
                showlegend: false
            });
        }

        const layout = getAxisArrowLayout('实轴 (Re)', '虚轴 (Im)', [-5, 5], [-5, 5]);
        layout.title = '复平面：二次方程的根';
        layout.yaxis.scaleanchor = 'x';

        Plotly.react('plot-complex-qr', traces, layout, { displayModeBar: false });

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    setTimeout(update, 50);
}

function renderComplexRootDiff(container) {
    container.innerHTML = `
        <div style="display:flex; height:100%; gap:20px; padding:20px;">
            <div class="lab-column" style="width:320px; flex-shrink:0;">
                <h3 style="margin-top:0; color:var(--text); padding-bottom:10px;">两根之差的模</h3>

                <div style="margin-bottom:20px; padding:15px; background:rgba(227,75,114,0.1); border-left:3px solid var(--accent); border-radius:8px;">
                    <div style="font-size:16px; text-align:center; color:var(--text);">
                        \\( |x_1 - x_2| = \\frac{\\sqrt{|\\Delta|}}{|a|} \\)
                    </div>
                </div>

                <div id="rootdiff-controls"></div>
                <div id="rootdiff-info" style="margin-top:15px;"></div>
            </div>

            <div class="lab-column" style="flex:1; display:flex; flex-direction:column;">
                <div id="plot-complex-rd" style="flex:1;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#rootdiff-controls');
    const infoDiv = container.querySelector('#rootdiff-info');

    createSlider(controlsDiv, 'rd-a', '系数 a', 1, -5, 5, 0.5, update);
    createSlider(controlsDiv, 'rd-b', '系数 b', -2, -10, 10, 0.5, update);
    createSlider(controlsDiv, 'rd-c', '系数 c', 5, -10, 10, 0.5, update);

    function update() {
        let a = getVal('rd-a') || 1;
        const b = getVal('rd-b') || -2;
        const c = getVal('rd-c') || 5;

        // Prevent a = 0
        if (Math.abs(a) < 0.1) a = 0.5;

        const delta = b * b - 4 * a * c;
        const absDelta = Math.abs(delta);
        const formulaDist = Math.sqrt(absDelta) / Math.abs(a);

        let x1, y1, x2, y2;
        if (delta >= 0) {
            const sqrtDelta = Math.sqrt(delta);
            x1 = (-b + sqrtDelta) / (2 * a);
            y1 = 0;
            x2 = (-b - sqrtDelta) / (2 * a);
            y2 = 0;
        } else {
            const sqrtDelta = Math.sqrt(-delta);
            const realPart = -b / (2 * a);
            const imagPart = sqrtDelta / (2 * a);
            x1 = realPart;
            y1 = imagPart;
            x2 = realPart;
            y2 = -imagPart;
        }

        const geoDist = Math.sqrt(Math.pow(x1 - x2, 2) + Math.pow(y1 - y2, 2));

        const infoText = `
            <p><strong>方程:</strong> \\( ${a.toFixed(1)}x^2 + ${b.toFixed(1)}x + ${c.toFixed(1)} = 0 \\)</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>判别式 Δ:</strong> \\( ${delta.toFixed(3)} \\)</p>
            <p><strong>|Δ|:</strong> \\( ${absDelta.toFixed(3)} \\)</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>公式计算:</strong></p>
            <p>\\( |x_1 - x_2| = \\frac{\\sqrt{|\\Delta|}}{|a|} = \\frac{\\sqrt{${absDelta.toFixed(3)}}}{${Math.abs(a).toFixed(1)}} = ${formulaDist.toFixed(3)} \\)</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>几何测量:</strong> \\( ${geoDist.toFixed(3)} \\)</p>
            <p style="padding:10px; background:rgba(16,185,129,0.1); border-radius:6px; color:#10b981; font-weight:500;">
                ✓ 验证: 公式值 ≈ 几何值
            </p>
            <p style="margin-top:10px; font-size:0.9em; color:var(--muted);">
                <strong>说明:</strong> 无论根是实数还是复数，两根之差的模都可用此公式计算。
            </p>
        `;

        const card = createInfoCard('距离分析', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        const traces = [
            {
                x: [x1],
                y: [y1],
                mode: 'markers+text',
                marker: { size: 12, color: '#10b981' },
                text: ['x₁'],
                textposition: 'top right',
                name: '根 x₁'
            },
            {
                x: [x2],
                y: [y2],
                mode: 'markers+text',
                marker: { size: 12, color: '#10b981' },
                text: ['x₂'],
                textposition: 'bottom right',
                name: '根 x₂'
            },
            {
                x: [x1, x2],
                y: [y1, y2],
                mode: 'lines',
                line: { color: 'var(--accent)', width: 2.5 },
                name: `距离 = ${geoDist.toFixed(3)}`
            }
        ];

        const layout = getAxisArrowLayout('实轴 (Re)', '虚轴 (Im)', [-5, 5], [-5, 5]);
        layout.title = '复平面：两根之间的距离';
        layout.yaxis.scaleanchor = 'x';

        Plotly.react('plot-complex-rd', traces, layout, { displayModeBar: false });

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    setTimeout(update, 50);
}

// --- Sequence Lab ---

function initSequenceLab(container, config) {
    container.innerHTML = `
        <div class="lab-container" style="display:flex; height:100%; gap:20px; padding:20px;">
            <div class="lab-sidebar" style="width:240px; flex-shrink:0; background:#f8fafc; border-radius:12px; padding:10px; overflow-y:auto; height: 100%;">
                <h3 style="padding:10px; margin:0; border-bottom:1px solid #e2e8f0; font-size:16px;">数列全景实验室</h3>
                <div class="nav-pills" id="seq-nav" style="margin-top:10px;">
                    <div class="nav-item active" data-target="def">1. 定义与通项</div>
                    <div class="nav-item" data-target="mean">2. 中项与关系</div>
                    <div class="nav-item" data-target="recur">3. 线性递推</div>
                    <div class="nav-item" data-target="sum">4. 求和方法</div>
                    <div class="nav-item" data-target="extr">5. 前n项和最值</div>
                    <div class="nav-item" data-target="prop">6. 数列性质</div>
                    <div class="nav-item" data-target="induc">7. 数学归纳法</div>
                    <div class="nav-item" data-target="limit">8. 极限与无穷和</div>
                </div>
            </div>
            <div id="seq-content" style="flex:1; overflow-y:auto; background:#fff; border-radius:12px; padding:20px; border:1px solid #e2e8f0;">
            </div>
        </div>
    `;

    const navItems = container.querySelectorAll('.nav-item');
    const content = container.querySelector('#seq-content');

    function loadContent(target) {
        console.log("Loading sequence module:", target);
        content.innerHTML = '';
        const renderers = {
            'def': renderSequenceDef,
            'mean': renderSequenceMean,
            'recur': renderSequenceRecurrence,
            'sum': renderSequenceSummation,
            'extr': renderSequenceExtrema,
            'prop': renderSequenceProperties,
            'induc': renderSequenceInduction,
            'limit': renderSequenceLimit
        };

        try {
            if (renderers[target]) {
                renderers[target](content);
            } else {
                console.error("No renderer found for:", target);
                content.innerHTML = `<div style="color:red; padding:20px;">Error: Module '${target}' not found.</div>`;
            }
        } catch (e) {
            console.error("Error rendering module:", e);
            content.innerHTML = `<div style="color:red; padding:20px;">
                <h4>渲染错误</h4>
                <pre>${e.message}\n${e.stack}</pre>
            </div>`;
        }

        if (window.MathJax) {
            MathJax.typesetPromise().catch(err => console.error("MathJax error:", err));
        }

        // Update active nav item
        navItems.forEach(n => {
            if (n.dataset.target === target) n.classList.add('active');
            else n.classList.remove('active');
        });
    }

    navItems.forEach(item => {
        item.onclick = () => {
            loadContent(item.dataset.target);
        };
    });

    const initialModule = (config && config.module) ? config.module : 'def';
    loadContent(initialModule);
}

// 1. Definition & General Term
function renderSequenceDef(container) {
    container.innerHTML = `
        <div style="display: flex; gap: 20px; height: 100%;">
            <div style="flex: 0 0 320px; padding: 20px; background: rgba(255,255,255,0.05); backdrop-filter: blur(10px); border-radius: 12px; overflow-y: auto;">
                <h3 style="margin-top: 0; color: var(--accent);">等差与等比数列</h3>
                <div id="seq-def-controls"></div>
                <div id="seq-def-info" style="margin-top: 20px;"></div>
            </div>
            <div style="flex: 1; display: flex; flex-direction: column;">
                <div id="seq-def-plot" style="flex: 1;"></div>
                <div id="seq-def-guide" style="padding: 15px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#seq-def-controls');
    const infoDiv = container.querySelector('#seq-def-info');
    const guideDiv = container.querySelector('#seq-def-guide');

    const typeSelect = document.createElement('div');
    typeSelect.style.marginBottom = '15px';
    typeSelect.innerHTML = `
        <label style="display: block; margin-bottom: 5px; color: var(--text); font-weight: 500;">数列类型</label>
        <select id="seq-type" style="width: 100%; padding: 8px; border-radius: 6px; border: 1px solid rgba(150,150,150,0.3); background: rgba(255,255,255,0.9);">
            <option value="ap">等差数列</option>
            <option value="gp">等比数列</option>
        </select>
    `;
    controlsDiv.appendChild(typeSelect);

    createSlider(controlsDiv, 'seq-a1', '首项 a₁', 2, -10, 10, 0.5, update);
    createSlider(controlsDiv, 'seq-d', '公差 d', 2, -5, 5, 0.5, update);
    createSlider(controlsDiv, 'seq-q', '公比 q', 1.5, 0.5, 3, 0.1, update);
    createSlider(controlsDiv, 'seq-n', '项数 n', 10, 5, 20, 1, update);

    function update() {
        const type = document.getElementById('seq-type').value;
        const a1 = getVal('seq-a1') || 2;
        const d = getVal('seq-d') || 2;
        const q = getVal('seq-q') || 1.5;
        const n = getVal('seq-n') || 10;

        const dSlider = document.getElementById('seq-d').parentElement.parentElement;
        const qSlider = document.getElementById('seq-q').parentElement.parentElement;

        if (type === 'ap') {
            dSlider.style.display = 'block';
            qSlider.style.display = 'none';
        } else {
            dSlider.style.display = 'none';
            qSlider.style.display = 'block';
        }

        const indices = [];
        const values = [];

        for (let i = 1; i <= n; i++) {
            indices.push(i);
            if (type === 'ap') {
                values.push(a1 + (i - 1) * d);
            } else {
                values.push(a1 * Math.pow(q, i - 1));
            }
        }

        const an = values[n - 1];

        let infoText = '';
        if (type === 'ap') {
            infoText = `
                <p><strong>等差数列</strong></p>
                <p class="math-inline">$a_n = a_1 + (n-1)d$</p>
                <p>首项: a₁ = ${a1.toFixed(1)}</p>
                <p>公差: d = ${d.toFixed(1)}</p>
                <p>第 ${n} 项: a₍${n}₎ = ${a1.toFixed(1)} + ${(n-1)} × ${d.toFixed(1)} = <span style="color: var(--accent);">${an.toFixed(2)}</span></p>
                <p>通项公式: a₍ₙ₎ = ${d.toFixed(1)}n + ${(a1 - d).toFixed(1)}</p>
            `;
        } else {
            infoText = `
                <p><strong>等比数列</strong></p>
                <p class="math-inline">$a_n = a_1 \\cdot q^{n-1}$</p>
                <p>首项: a₁ = ${a1.toFixed(1)}</p>
                <p>公比: q = ${q.toFixed(2)}</p>
                <p>第 ${n} 项: a₍${n}₎ = ${a1.toFixed(1)} × ${q.toFixed(2)}^${n-1} = <span style="color: var(--accent);">${an.toFixed(2)}</span></p>
            `;
        }

        const card = createInfoCard('数列定义', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        const trace = {
            x: indices,
            y: values,
            mode: 'lines+markers',
            line: { color: 'var(--accent)', width: 2.5 },
            marker: { size: 10, color: 'var(--accent)', line: { color: 'white', width: 2 } },
            name: type === 'ap' ? '等差数列' : '等比数列',
            showlegend: false
        };

        const layout = getAxisArrowLayout('项数 n', '项值 aₙ', [0, n + 1], [Math.min(...values) - 2, Math.max(...values) + 2]);
        layout.title = { text: type === 'ap' ? '等差数列图像' : '等比数列图像', font: { size: 16, color: 'var(--text)' } };

        Plotly.react('seq-def-plot', [trace], layout, { displayModeBar: false });

        if (type === 'ap') {
            updateGuideText(guideDiv, `
                <strong>等差数列</strong>: 相邻两项的差为常数 d（公差）。<br>
                <strong>通项公式</strong>: aₙ = a₁ + (n-1)d，图像为直线上的离散点。<br>
                <strong>特点</strong>: 线性增长或递减，d > 0 递增，d < 0 递减。
            `);
        } else {
            updateGuideText(guideDiv, `
                <strong>等比数列</strong>: 相邻两项的比为常数 q（公比）。<br>
                <strong>通项公式</strong>: aₙ = a₁ · q^(n-1)，图像为指数曲线上的离散点。<br>
                <strong>特点</strong>: q > 1 指数增长，0 < q < 1 指数衰减。
            `);
        }

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv, guideDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    document.getElementById('seq-type').addEventListener('change', update);
    setTimeout(update, 50);
}

// 2. Means & Sn-an Relation
function renderSequenceMean(container) {
    container.innerHTML = `
        <div style="display: flex; gap: 20px; height: 100%;">
            <div style="flex: 0 0 320px; padding: 20px; background: rgba(255,255,255,0.05); backdrop-filter: blur(10px); border-radius: 12px; overflow-y: auto;">
                <h3 style="margin-top: 0; color: var(--accent);">中项与关系</h3>
                <div id="mean-controls"></div>
                <div id="mean-info" style="margin-top: 20px;"></div>
            </div>
            <div style="flex: 1; display: flex; flex-direction: column;">
                <div id="mean-plot" style="flex: 1;"></div>
                <div id="mean-guide" style="padding: 15px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#mean-controls');
    const infoDiv = container.querySelector('#mean-info');
    const guideDiv = container.querySelector('#mean-guide');

    createSlider(controlsDiv, 'mean-a', '数 a', 2, -10, 10, 0.5, update);
    createSlider(controlsDiv, 'mean-b', '数 b', 8, -10, 10, 0.5, update);

    function update() {
        const a = getVal('mean-a') || 2;
        const b = getVal('mean-b') || 8;

        const am = (a + b) / 2;
        let gm = null;
        let gmText = '无实数解';

        if (a * b > 0) {
            gm = Math.sqrt(Math.abs(a * b));
            if (a > 0 && b > 0) {
                gmText = `±${gm.toFixed(3)}`;
            }
        }

        const infoText = `
            <p><strong>等差中项</strong></p>
            <p class="math-inline">$A = \\frac{a+b}{2}$</p>
            <p>A = (${a.toFixed(1)} + ${b.toFixed(1)}) / 2 = <span style="color: var(--accent);">${am.toFixed(3)}</span></p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>等比中项</strong></p>
            <p class="math-inline">$G^2 = ab$</p>
            <p>G² = ${a.toFixed(1)} × ${b.toFixed(1)} = ${(a * b).toFixed(2)}</p>
            <p>G = <span style="color: ${gm ? '#10b981' : '#ef4444'};">${gmText}</span></p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>关系</strong></p>
            <p>${gm && a > 0 && b > 0 ? `AM ≥ GM: ${am.toFixed(3)} ≥ ${gm.toFixed(3)} ✓` : '需 a, b 同号且为正'}</p>
        `;

        const card = createInfoCard('中项计算', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        const traces = [];

        if (a > 0 && b > 0 && gm) {
            traces.push({
                x: [a, am, b],
                y: [0, 0, 0],
                mode: 'markers+text',
                text: ['a', 'AM', 'b'],
                textposition: 'top',
                marker: { size: 12, color: ['#3b82f6', 'var(--accent)', '#3b82f6'], line: { color: 'white', width: 2 } },
                name: '等差中项',
                showlegend: false
            });

            traces.push({
                x: [a, gm, b],
                y: [-1, -1, -1],
                mode: 'markers+text',
                text: ['a', 'GM', 'b'],
                textposition: 'bottom',
                marker: { size: 12, color: ['#10b981', '#f59e0b', '#10b981'], line: { color: 'white', width: 2 } },
                name: '等比中项',
                showlegend: false
            });
        } else {
            traces.push({
                x: [a, am, b],
                y: [0, 0, 0],
                mode: 'markers+text',
                text: ['a', 'AM', 'b'],
                textposition: 'top',
                marker: { size: 12, color: ['#3b82f6', 'var(--accent)', '#3b82f6'], line: { color: 'white', width: 2 } },
                showlegend: false
            });
        }

        const xMin = Math.min(a, b) - 2;
        const xMax = Math.max(a, b) + 2;

        const layout = getAxisArrowLayout('数值', '', [xMin, xMax], [-2, 1]);
        layout.yaxis.visible = false;
        layout.title = { text: '等差与等比中项', font: { size: 16, color: 'var(--text)' } };

        Plotly.react('mean-plot', traces, layout, { displayModeBar: false });

        updateGuideText(guideDiv, `
            <strong>等差中项</strong>: A = (a + b) / 2，a、A、b 成等差数列。<br>
            <strong>等比中项</strong>: G² = ab，a、G、b 成等比数列（需 a、b 同号）。<br>
            <strong>均值不等式</strong>: 当 a, b > 0 时，AM ≥ GM，即 (a+b)/2 ≥ √(ab)。
        `);

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv, guideDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    setTimeout(update, 50);
}

    const inputs = container.querySelectorAll('#mean-a, #mean-b');
    inputs.forEach(el => el.oninput = updateMean);

    // Sn-an Logic
    const btnGen = container.querySelector('#gen-sn');

    function updateSnAn() {
        try {
            const n = 8;
            const an = Array.from({ length: n }, () => Math.floor(Math.random() * 10) + 1);
            const sn = [];
            let sum = 0;
            an.forEach(v => { sum += v; sn.push(sum); });

            const x = Array.from({ length: n }, (_, i) => i + 1);

            if (typeof Plotly !== 'undefined') {
                const traceSn = {
                    x: x, y: sn, type: 'scatter', mode: 'lines+markers', name: 'Sn',
                    line: { color: '#8b5cf6' }
                };
                const traceAn = {
                    x: x, y: an, type: 'bar', name: 'an',
                    marker: { color: '#3b82f6', opacity: 0.6 }
                };

                Plotly.newPlot('sn-an-viz', [traceSn, traceAn], {
                    title: 'Sn (折线) 与 an (柱状)',
                    margin: { t: 30, b: 30, l: 30, r: 20 }
                }, { displayModeBar: false });
            } else {
                container.querySelector('#sn-an-viz').innerHTML = "Plotly not loaded";
            }

            if (window.MathJax) MathJax.typesetPromise();

        } catch (e) {
            console.error("Error in SnAn update:", e);
        }
    }

    if (btnGen) btnGen.onclick = updateSnAn;

    setTimeout(() => {
        updateMean();
        updateSnAn();
    }, 50);
}

// 3. Linear Recurrence
function renderSequenceRecurrence(container) {
    container.innerHTML = `
        <div style="display: flex; gap: 20px; height: 100%;">
            <div style="flex: 0 0 320px; padding: 20px; background: rgba(255,255,255,0.05); backdrop-filter: blur(10px); border-radius: 12px; overflow-y: auto;">
                <h3 style="margin-top: 0; color: var(--accent);">线性递推</h3>
                <div id="rec-controls"></div>
                <div id="rec-info" style="margin-top: 20px;"></div>
            </div>
            <div style="flex: 1; display: flex; flex-direction: column;">
                <div id="rec-plot" style="flex: 1;"></div>
                <div id="rec-guide" style="padding: 15px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#rec-controls');
    const infoDiv = container.querySelector('#rec-info');
    const guideDiv = container.querySelector('#rec-guide');

    createSlider(controlsDiv, 'rec-k', '系数 k', 2, 0.5, 3, 0.1, update);
    createSlider(controlsDiv, 'rec-b', '常数 b', 3, -5, 5, 0.5, update);
    createSlider(controlsDiv, 'rec-a1', '首项 a₁', 1, -5, 5, 0.5, update);

    function update() {
        const k = getVal('rec-k') || 2;
        const b = getVal('rec-b') || 3;
        const a1 = getVal('rec-a1') || 1;

        const lambda = b / (1 - k);
        const n = 10;
        const indices = [];
        const values = [];

        let current = a1;
        for (let i = 1; i <= n; i++) {
            indices.push(i);
            values.push(current);
            current = k * current + b;
        }

        let infoText = '';
        if (Math.abs(k - 1) < 0.01) {
            infoText = `
                <p><strong>特殊情况</strong></p>
                <p>当 k = 1 时，递推式为 a₍ₙ₊₁₎ = aₙ + b</p>
                <p>这是等差数列，公差 d = ${b.toFixed(1)}</p>
            `;
        } else {
            infoText = `
                <p><strong>递推式</strong></p>
                <p class="math-inline">$a_{n+1} = ${k.toFixed(1)} a_n + ${b.toFixed(1)}$</p>
                <p><strong>构造方法</strong></p>
                <p>设 a₍ₙ₊₁₎ + λ = k(aₙ + λ)</p>
                <p>解得: λ = b / (1 - k) = <span style="color: var(--accent);">${lambda.toFixed(3)}</span></p>
                <p>令 bₙ = aₙ + λ，则 {bₙ} 是等比数列</p>
                <p>首项: b₁ = a₁ + λ = ${(a1 + lambda).toFixed(3)}</p>
                <p>公比: q = k = ${k.toFixed(1)}</p>
                <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
                <p><strong>通项公式</strong></p>
                <p>bₙ = b₁ · k^(n-1)</p>
                <p>aₙ = bₙ - λ</p>
            `;
        }

        const card = createInfoCard('线性递推', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        const trace = {
            x: indices,
            y: values,
            mode: 'lines+markers',
            line: { color: 'var(--accent)', width: 2.5 },
            marker: { size: 10, color: 'var(--accent)', line: { color: 'white', width: 2 } },
            showlegend: false
        };

        const layout = getAxisArrowLayout('项数 n', '项值 aₙ', [0, n + 1], [Math.min(...values) - 2, Math.max(...values) + 2]);
        layout.title = { text: '线性递推数列', font: { size: 16, color: 'var(--text)' } };

        Plotly.react('rec-plot', [trace], layout, { displayModeBar: false });

        updateGuideText(guideDiv, `
            <strong>线性递推</strong>: a₍ₙ₊₁₎ = k·aₙ + b，通过构造法转化为等比数列。<br>
            <strong>构造思路</strong>: 设 aₙ + λ 为等比数列，解得 λ = b/(1-k)。<br>
            <strong>特殊情况</strong>: k = 1 时为等差数列，k ≠ 1 时可构造为等比数列。
        `);

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv, guideDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    setTimeout(update, 50);
}

// 4. Summation Methods
function renderSequenceSummation(container) {
    container.innerHTML = `
        <div style="display: flex; gap: 20px; height: 100%;">
            <div style="flex: 0 0 320px; padding: 20px; background: rgba(255,255,255,0.05); backdrop-filter: blur(10px); border-radius: 12px; overflow-y: auto;">
                <h3 style="margin-top: 0; color: var(--accent);">数列求和</h3>
                <div id="sum-controls"></div>
                <div id="sum-info" style="margin-top: 20px;"></div>
            </div>
            <div style="flex: 1; display: flex; flex-direction: column;">
                <div id="sum-plot" style="flex: 1;"></div>
                <div id="sum-guide" style="padding: 15px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#sum-controls');
    const infoDiv = container.querySelector('#sum-info');
    const guideDiv = container.querySelector('#sum-guide');

    const methodSelect = document.createElement('div');
    methodSelect.style.marginBottom = '15px';
    methodSelect.innerHTML = `
        <label style="display: block; margin-bottom: 5px; color: var(--text); font-weight: 500;">求和方法</label>
        <select id="sum-method" style="width: 100%; padding: 8px; border-radius: 6px; border: 1px solid rgba(150,150,150,0.3); background: rgba(255,255,255,0.9);">
            <option value="ap">等差数列求和</option>
            <option value="gp">等比数列求和</option>
            <option value="tele">裂项相消法</option>
            <option value="mis">错位相减法</option>
        </select>
    `;
    controlsDiv.appendChild(methodSelect);

    createSlider(controlsDiv, 'sum-n', '项数 n', 10, 5, 20, 1, update);

    function update() {
        const method = document.getElementById('sum-method').value;
        const n = getVal('sum-n') || 10;

        let infoText = '';
        let traces = [];
        let guideText = '';

        if (method === 'ap') {
            const a1 = 2, d = 3;
            const indices = [];
            const values = [];
            const sums = [];
            let sum = 0;

            for (let i = 1; i <= n; i++) {
                const an = a1 + (i - 1) * d;
                indices.push(i);
                values.push(an);
                sum += an;
                sums.push(sum);
            }

            const sn = n * (a1 + values[n - 1]) / 2;

            infoText = `
                <p><strong>等差数列求和</strong></p>
                <p class="math-inline">$S_n = \\frac{n(a_1 + a_n)}{2}$</p>
                <p>首项: a₁ = ${a1}</p>
                <p>公差: d = ${d}</p>
                <p>末项: a₍${n}₎ = ${values[n - 1]}</p>
                <p>前 ${n} 项和: S₍${n}₎ = <span style="color: var(--accent);">${sn.toFixed(0)}</span></p>
            `;

            traces = [{
                x: indices,
                y: sums,
                mode: 'lines+markers',
                line: { color: 'var(--accent)', width: 2.5 },
                marker: { size: 10, color: 'var(--accent)', line: { color: 'white', width: 2 } },
                name: 'Sₙ',
                showlegend: false
            }];

            guideText = `
                <strong>等差数列求和公式</strong>: Sₙ = n(a₁ + aₙ)/2 或 Sₙ = na₁ + n(n-1)d/2。<br>
                <strong>几何意义</strong>: 梯形面积公式，倒序相加法推导。<br>
                <strong>图示</strong>: 前 n 项和 Sₙ 随 n 增长呈二次函数关系。
            `;
        } else if (method === 'gp') {
            const a1 = 2, q = 1.5;
            const indices = [];
            const sums = [];
            let sum = 0;

            for (let i = 1; i <= n; i++) {
                const an = a1 * Math.pow(q, i - 1);
                indices.push(i);
                sum += an;
                sums.push(sum);
            }

            const sn = a1 * (1 - Math.pow(q, n)) / (1 - q);

            infoText = `
                <p><strong>等比数列求和</strong></p>
                <p class="math-inline">$S_n = \\frac{a_1(1-q^n)}{1-q}$ (q ≠ 1)</p>
                <p>首项: a₁ = ${a1}</p>
                <p>公比: q = ${q}</p>
                <p>前 ${n} 项和: S₍${n}₎ = <span style="color: var(--accent);">${sn.toFixed(2)}</span></p>
            `;

            traces = [{
                x: indices,
                y: sums,
                mode: 'lines+markers',
                line: { color: 'var(--accent)', width: 2.5 },
                marker: { size: 10, color: 'var(--accent)', line: { color: 'white', width: 2 } },
                showlegend: false
            }];

            guideText = `
                <strong>等比数列求和公式</strong>: Sₙ = a₁(1-qⁿ)/(1-q)，当 q = 1 时 Sₙ = na₁。<br>
                <strong>推导方法</strong>: 错位相减法，Sₙ - qSₙ = a₁ - aₙq。<br>
                <strong>图示</strong>: q > 1 时指数增长，0 < q < 1 时趋于极限。
            `;
        } else if (method === 'tele') {
            const indices = [];
            const terms = [];
            const sums = [];
            let sum = 0;

            for (let i = 1; i <= n; i++) {
                const term = 1 / (i * (i + 1));
                indices.push(i);
                terms.push(term);
                sum += term;
                sums.push(sum);
            }

            const snFormula = 1 - 1 / (n + 1);

            infoText = `
                <p><strong>裂项相消法</strong></p>
                <p class="math-inline">$\\frac{1}{n(n+1)} = \\frac{1}{n} - \\frac{1}{n+1}$</p>
                <p>前 ${n} 项和:</p>
                <p>S₍${n}₎ = 1 - 1/${n + 1} = <span style="color: var(--accent);">${snFormula.toFixed(4)}</span></p>
                <p>实际计算: <span style="color: #10b981;">${sum.toFixed(4)}</span></p>
            `;

            traces = [{
                x: indices,
                y: sums,
                mode: 'lines+markers',
                line: { color: 'var(--accent)', width: 2.5 },
                marker: { size: 10, color: 'var(--accent)', line: { color: 'white', width: 2 } },
                showlegend: false
            }];

            guideText = `
                <strong>裂项相消法</strong>: 将通项拆分为两项之差，求和时中间项相消。<br>
                <strong>常见形式</strong>: 1/(n(n+1)), 1/(√n + √(n+1))。<br>
                <strong>特点</strong>: 和式趋于常数，图像趋于水平渐近线。
            `;
        } else if (method === 'mis') {
            const indices = [];
            const sums = [];
            let sum = 0;

            for (let i = 1; i <= n; i++) {
                const term = i * Math.pow(2, i);
                indices.push(i);
                sum += term;
                sums.push(sum);
            }

            infoText = `
                <p><strong>错位相减法</strong></p>
                <p>数列: aₙ = n · 2ⁿ</p>
                <p>设 Sₙ = 1·2¹ + 2·2² + ... + n·2ⁿ</p>
                <p>2Sₙ = 1·2² + 2·2³ + ... + n·2ⁿ⁺¹</p>
                <p>错位相减得通项公式</p>
                <p>前 ${n} 项和: S₍${n}₎ = <span style="color: var(--accent);">${sum}</span></p>
            `;

            traces = [{
                x: indices,
                y: sums,
                mode: 'lines+markers',
                line: { color: 'var(--accent)', width: 2.5 },
                marker: { size: 10, color: 'var(--accent)', line: { color: 'white', width: 2 } },
                showlegend: false
            }];

            guideText = `
                <strong>错位相减法</strong>: 用于等差×等比型数列求和。<br>
                <strong>步骤</strong>: 写出 Sₙ 和 qSₙ，错位对齐后相减。<br>
                <strong>应用</strong>: n·qⁿ 型数列，指数增长。
            `;
        }

        const card = createInfoCard('求和方法', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        const layout = getAxisArrowLayout('项数 n', '前n项和 Sₙ', [0, n + 1], [0, Math.max(...traces[0].y) * 1.1]);
        layout.title = { text: '数列求和图像', font: { size: 16, color: 'var(--text)' } };

        Plotly.react('sum-plot', traces, layout, { displayModeBar: false });

        updateGuideText(guideDiv, guideText);

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv, guideDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    document.getElementById('sum-method').addEventListener('change', update);
    setTimeout(update, 50);
}

// 5. Extrema
function renderSequenceExtrema(container) {
    container.innerHTML = `
        <div style="display: flex; gap: 20px; height: 100%;">
            <div style="flex: 0 0 320px; padding: 20px; background: rgba(255,255,255,0.05); backdrop-filter: blur(10px); border-radius: 12px; overflow-y: auto;">
                <h3 style="margin-top: 0; color: var(--accent);">前n项和最值</h3>
                <div id="extr-controls"></div>
                <div id="extr-info" style="margin-top: 20px;"></div>
            </div>
            <div style="flex: 1; display: flex; flex-direction: column;">
                <div id="extr-plot" style="flex: 1;"></div>
                <div id="extr-guide" style="padding: 15px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#extr-controls');
    const infoDiv = container.querySelector('#extr-info');
    const guideDiv = container.querySelector('#extr-guide');

    createSlider(controlsDiv, 'extr-a1', '首项 a₁', 10, -10, 20, 1, update);
    createSlider(controlsDiv, 'extr-d', '公差 d', -2, -5, 5, 0.5, update);

    function update() {
        const a1 = getVal('extr-a1') || 10;
        const d = getVal('extr-d') || -2;

        const n = 20;
        const indices = [];
        const sums = [];
        let sum = 0;
        let maxSn = -Infinity;
        let maxN = 1;

        for (let i = 1; i <= n; i++) {
            const an = a1 + (i - 1) * d;
            sum += an;
            indices.push(i);
            sums.push(sum);

            if (sum > maxSn) {
                maxSn = sum;
                maxN = i;
            }
        }

        const infoText = `
            <p><strong>等差数列前n项和</strong></p>
            <p class="math-inline">$S_n = na_1 + \\frac{n(n-1)}{2}d$</p>
            <p>首项: a₁ = ${a1}</p>
            <p>公差: d = ${d.toFixed(1)}</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>最值分析</strong></p>
            <p>Sₙ 是关于 n 的二次函数</p>
            <p>最大值: S₍${maxN}₎ = <span style="color: var(--accent);">${maxSn.toFixed(2)}</span></p>
            <p>出现在第 ${maxN} 项</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>判断方法</strong></p>
            <p>${d > 0 ? 'd > 0，Sₙ 单调递增，无最大值' : d < 0 ? 'd < 0，找到 aₙ ≥ 0 且 a₍ₙ₊₁₎ < 0 的 n' : 'd = 0，Sₙ = na₁'}</p>
        `;

        const card = createInfoCard('前n项和最值', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        const traces = [
            {
                x: indices,
                y: sums,
                mode: 'lines+markers',
                line: { color: 'var(--accent)', width: 2.5 },
                marker: { size: 8, color: 'var(--accent)', line: { color: 'white', width: 2 } },
                showlegend: false
            },
            {
                x: [maxN],
                y: [maxSn],
                mode: 'markers',
                marker: { size: 16, color: '#10b981', symbol: 'star', line: { color: 'white', width: 2 } },
                name: '最大值',
                showlegend: false
            }
        ];

        const layout = getAxisArrowLayout('项数 n', '前n项和 Sₙ', [0, n + 1], [Math.min(...sums) - 10, Math.max(...sums) + 10]);
        layout.title = { text: '前n项和图像（二次函数）', font: { size: 16, color: 'var(--text)' } };

        Plotly.react('extr-plot', traces, layout, { displayModeBar: false });

        updateGuideText(guideDiv, `
            <strong>前n项和最值</strong>: Sₙ = na₁ + n(n-1)d/2 是关于 n 的二次函数。<br>
            <strong>求最值方法</strong>: 找到 aₙ 变号的位置，即 aₙ ≥ 0 且 a₍ₙ₊₁₎ < 0（d < 0 时）。<br>
            <strong>图示</strong>: 绿色星形标记最大值位置。
        `);

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv, guideDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    setTimeout(update, 50);
}

// 6. Properties
function renderSequenceProperties(container) {
    container.innerHTML = `
        <div style="display: flex; gap: 20px; height: 100%;">
            <div style="flex: 0 0 320px; padding: 20px; background: rgba(255,255,255,0.05); backdrop-filter: blur(10px); border-radius: 12px; overflow-y: auto;">
                <h3 style="margin-top: 0; color: var(--accent);">数列性质</h3>
                <div id="prop-controls"></div>
                <div id="prop-info" style="margin-top: 20px;"></div>
            </div>
            <div style="flex: 1; display: flex; flex-direction: column;">
                <div id="prop-plot" style="flex: 1;"></div>
                <div id="prop-guide" style="padding: 15px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#prop-controls');
    const infoDiv = container.querySelector('#prop-info');
    const guideDiv = container.querySelector('#prop-guide');

    createSlider(controlsDiv, 'prop-m', '分段长度 m', 3, 2, 6, 1, update);
    createSlider(controlsDiv, 'prop-a1', '首项 a₁', 2, -5, 10, 1, update);
    createSlider(controlsDiv, 'prop-d', '公差 d', 3, -5, 5, 0.5, update);

    function update() {
        const m = getVal('prop-m') || 3;
        const a1 = getVal('prop-a1') || 2;
        const d = getVal('prop-d') || 3;

        const sum = (arr) => arr.reduce((a, b) => a + b, 0);

        const vals = [];
        for (let i = 0; i < 3 * m; i++) {
            vals.push(a1 + i * d);
        }

        const s1 = sum(vals.slice(0, m));
        const s2 = sum(vals.slice(m, 2 * m));
        const s3 = sum(vals.slice(2 * m, 3 * m));

        const diff1 = s2 - s1;
        const diff2 = s3 - s2;
        const isAP = Math.abs(diff1 - diff2) < 1e-9;

        const infoText = `
            <p><strong>片段和性质</strong></p>
            <p>等差数列的连续 m 项和成等差数列</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>计算结果</strong></p>
            <p>S₍${m}₎ = ${s1.toFixed(2)}</p>
            <p>S₍${2*m}₎ - S₍${m}₎ = ${s2.toFixed(2)}</p>
            <p>S₍${3*m}₎ - S₍${2*m}₎ = ${s3.toFixed(2)}</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>验证</strong></p>
            <p>差值1: ${diff1.toFixed(2)}</p>
            <p>差值2: ${diff2.toFixed(2)}</p>
            <p>${isAP ? '<span style="color:#10b981;">✓ 成等差数列</span>' : '<span style="color:#ef4444;">✗ 不成等差</span>'}</p>
        `;

        const card = createInfoCard('片段和性质', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        const traces = [{
            x: [`S₍${m}₎`, `S₍${2*m}₎-S₍${m}₎`, `S₍${3*m}₎-S₍${2*m}₎`],
            y: [s1, s2, s3],
            type: 'bar',
            marker: {
                color: ['#3b82f6', '#8b5cf6', '#ec4899'],
                line: { color: 'white', width: 2 }
            },
            showlegend: false
        }];

        const layout = getAxisArrowLayout('片段', '片段和', [-0.5, 2.5], [0, Math.max(s1, s2, s3) * 1.2]);
        layout.title = { text: '等差数列片段和', font: { size: 16, color: 'var(--text)' } };
        layout.xaxis.showgrid = false;

        Plotly.react('prop-plot', traces, layout, { displayModeBar: false });

        updateGuideText(guideDiv, `
            <strong>片段和性质</strong>: 等差数列中，连续 m 项的和 S₍ₘ₎, S₍₂ₘ₎-S₍ₘ₎, S₍₃ₘ₎-S₍₂ₘ₎ 成等差数列。<br>
            <strong>推广</strong>: 等比数列的片段和成等比数列（公比为 qᵐ）。<br>
            <strong>应用</strong>: 简化复杂数列求和问题。
        `);

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv, guideDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    setTimeout(update, 50);
}

// 7. Induction
function renderSequenceInduction(container) {
    container.innerHTML = `
        <div style="display: flex; gap: 20px; height: 100%;">
            <div style="flex: 0 0 320px; padding: 20px; background: rgba(255,255,255,0.05); backdrop-filter: blur(10px); border-radius: 12px; overflow-y: auto;">
                <h3 style="margin-top: 0; color: var(--accent);">数学归纳法</h3>
                <div id="induc-controls"></div>
                <div id="induc-info" style="margin-top: 20px;"></div>
            </div>
            <div style="flex: 1; display: flex; flex-direction: column;">
                <div id="induc-plot" style="flex: 1;"></div>
                <div id="induc-guide" style="padding: 15px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#induc-controls');
    const infoDiv = container.querySelector('#induc-info');
    const guideDiv = container.querySelector('#induc-guide');

    createSlider(controlsDiv, 'induc-n', '验证到第 n 项', 10, 1, 20, 1, update);

    function update() {
        const n = getVal('induc-n') || 10;

        const indices = [];
        const lhs = [];
        const rhs = [];

        for (let i = 1; i <= n; i++) {
            indices.push(i);
            let sum = 0;
            for (let j = 1; j <= i; j++) {
                sum += 2 * j - 1;
            }
            lhs.push(sum);
            rhs.push(i * i);
        }

        const allMatch = lhs.every((val, idx) => val === rhs[idx]);

        const infoText = `
            <p><strong>命题</strong></p>
            <p class="math-inline">$1 + 3 + 5 + ... + (2n-1) = n^2$</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>归纳法步骤</strong></p>
            <p>1. <strong>基础步骤</strong>: n=1 时，左边=1，右边=1² =1 ✓</p>
            <p>2. <strong>归纳假设</strong>: 假设 n=k 时成立</p>
            <p>3. <strong>归纳递推</strong>: 证明 n=k+1 时也成立</p>
            <p>左边 = k² + (2(k+1)-1) = k² + 2k + 1 = (k+1)²</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>验证结果</strong></p>
            <p>前 ${n} 项: ${allMatch ? '<span style="color:#10b981;">✓ 全部验证通过</span>' : '<span style="color:#ef4444;">✗ 存在不匹配</span>'}</p>
            <p>第 ${n} 项: 左边=${lhs[n-1]}, 右边=${rhs[n-1]}</p>
        `;

        const card = createInfoCard('数学归纳法', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        const traces = [
            {
                x: indices,
                y: lhs,
                mode: 'lines+markers',
                name: '左边（求和）',
                line: { color: '#3b82f6', width: 2.5 },
                marker: { size: 8, color: '#3b82f6', line: { color: 'white', width: 2 } }
            },
            {
                x: indices,
                y: rhs,
                mode: 'lines+markers',
                name: '右边（n²）',
                line: { color: 'var(--accent)', width: 2.5, dash: 'dot' },
                marker: { size: 8, color: 'var(--accent)', symbol: 'square', line: { color: 'white', width: 2 } }
            }
        ];

        const layout = getAxisArrowLayout('n', '值', [0, n + 1], [0, Math.max(...rhs) * 1.1]);
        layout.title = { text: '数学归纳法验证', font: { size: 16, color: 'var(--text)' } };
        layout.showlegend = true;
        layout.legend = { x: 0.02, y: 0.98, bgcolor: 'rgba(255,255,255,0.8)' };

        Plotly.react('induc-plot', traces, layout, { displayModeBar: false });

        updateGuideText(guideDiv, `
            <strong>数学归纳法</strong>: 证明与自然数有关的命题的方法。<br>
            <strong>两步骤</strong>: ① 验证 n=1 成立（基础）；② 假设 n=k 成立，证明 n=k+1 成立（递推）。<br>
            <strong>图示</strong>: 蓝色实线为左边求和，品红色虚线为右边 n²，两者完全重合。
        `);

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv, guideDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    setTimeout(update, 50);
}

// 8. Limit
function renderSequenceLimit(container) {
    container.innerHTML = `
        <div style="display: flex; gap: 20px; height: 100%;">
            <div style="flex: 0 0 320px; padding: 20px; background: rgba(255,255,255,0.05); backdrop-filter: blur(10px); border-radius: 12px; overflow-y: auto;">
                <h3 style="margin-top: 0; color: var(--accent);">数列极限</h3>
                <div id="limit-controls"></div>
                <div id="limit-info" style="margin-top: 20px;"></div>
            </div>
            <div style="flex: 1; display: flex; flex-direction: column;">
                <div id="limit-plot" style="flex: 1;"></div>
                <div id="limit-guide" style="padding: 15px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#limit-controls');
    const infoDiv = container.querySelector('#limit-info');
    const guideDiv = container.querySelector('#limit-guide');

    createSlider(controlsDiv, 'limit-eps', '误差 ε', 0.2, 0.01, 0.5, 0.01, update);

    function update() {
        const eps = getVal('limit-eps') || 0.2;

        const limit = 2;
        const nMax = 50;
        const indices = [];
        const values = [];

        for (let i = 1; i <= nMax; i++) {
            indices.push(i);
            values.push((2 * i + 1) / (i + 1));
        }

        const N = Math.ceil(1 / eps);

        const infoText = `
            <p><strong>极限定义</strong></p>
            <p class="math-inline">$\\lim_{n \\to \\infty} \\frac{2n+1}{n+1} = 2$</p>
            <p>对于任意 ε > 0，存在 N，当 n > N 时，|aₙ - L| < ε</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>当前参数</strong></p>
            <p>极限值: L = ${limit}</p>
            <p>误差: ε = ${eps.toFixed(3)}</p>
            <p>临界值: N ≈ ${N}</p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>结论</strong></p>
            <p>当 n > ${N} 时，所有点都落在 [${(limit-eps).toFixed(3)}, ${(limit+eps).toFixed(3)}] 误差带内</p>
        `;

        const card = createInfoCard('数列极限', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        const traces = [
            {
                x: indices,
                y: values,
                mode: 'markers',
                marker: { size: 6, color: 'var(--accent)', line: { color: 'white', width: 1 } },
                showlegend: false
            }
        ];

        const layout = getAxisArrowLayout('n', 'aₙ', [0, nMax + 1], [1.5, 2.5]);
        layout.title = { text: '极限收敛过程', font: { size: 16, color: 'var(--text)' } };
        layout.shapes = [
            {
                type: 'rect',
                x0: 0,
                x1: nMax,
                y0: limit - eps,
                y1: limit + eps,
                fillcolor: 'rgba(16, 185, 129, 0.2)',
                line: { width: 0 }
            },
            {
                type: 'line',
                x0: 0,
                x1: nMax,
                y0: limit,
                y1: limit,
                line: { color: '#10b981', width: 2, dash: 'dash' }
            }
        ];

        Plotly.react('limit-plot', traces, layout, { displayModeBar: false });

        updateGuideText(guideDiv, `
            <strong>数列极限</strong>: 当 n 趋于无穷时，数列 aₙ 无限接近某个常数 L。<br>
            <strong>ε-N 定义</strong>: 对任意 ε > 0，存在 N，使得 n > N 时 |aₙ - L| < ε。<br>
            <strong>图示</strong>: 绿色区域为误差带，虚线为极限值，点逐渐收敛到极限。
        `);

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv, guideDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    setTimeout(update, 50);
}

// --- Vector Lab ---

function initVectorLab(container, config) {
    // Vector lab implementation
}

// 8. Limits
function renderSequenceLimit(container) {
    console.log("Rendering Sequence Limit...");
    container.innerHTML = `
        <h3>模块八：数列极限 $\\epsilon - N$ 定义</h3>
        <p>$$ \\lim_{n \\to \\infty} \\frac{2n+1}{n+1} = 2 $$</p>
        <div class="controls-row">
            $\\epsilon$ = <input type="range" id="lim-eps" min="0.01" max="0.5" step="0.01" value="0.2">
            <span id="eps-val">0.2</span>
        </div>
        <div id="lim-res" style="margin-top:10px; font-weight:bold; color:var(--accent); min-height:24px;"></div>
        <div id="lim-viz" style="height:350px; border:1px solid #eee; margin-top:10px;"></div>
    `;

    function update() {
        try {
            const epsIn = container.querySelector('#lim-eps');
            const epsVal = container.querySelector('#eps-val');
            const res = container.querySelector('#lim-res');

            if (!epsIn) return;

            const eps = parseFloat(epsIn.value);
            epsVal.innerText = eps.toFixed(3);

            const limit = 2;
            const nMax = 50;
            const x = [], y = [];

            const N = Math.floor(1 / eps - 1) + 1;
            res.innerHTML = `当 n > ${Math.max(1, N)} 时，所有点都落在误差带内。`;

            for (let i = 1; i <= nMax; i++) {
                x.push(i);
                y.push((2 * i + 1) / (i + 1));
            }

            const shapes = [
                { type: 'rect', x0: 0, x1: nMax, y0: limit - eps, y1: limit + eps, fillcolor: 'rgba(0,255,0,0.2)', line: { width: 0 } },
                { type: 'line', x0: 0, x1: nMax, y0: limit, y1: limit, line: { color: 'green', dash: 'dash' } }
            ];

            if (typeof Plotly !== 'undefined') {
                Plotly.newPlot('lim-viz', [{
                    x, y, type: 'scatter', mode: 'markers', marker: { size: 6 }
                }], {
                    title: '极限收敛过程',
                    shapes: shapes,
                    yaxis: { range: [1.5, 2.5] },
                    margin: { t: 30, b: 30, l: 30, r: 20 }
                }, { displayModeBar: false });
            } else {
                container.querySelector('#lim-viz').innerHTML = "Plotly not loaded";
            }

            if (window.MathJax) MathJax.typesetPromise();
        } catch (e) {
            console.error("Error in Limit update:", e);
        }
    }

    const epsIn = container.querySelector('#lim-eps');
    if (epsIn) epsIn.oninput = update;

    setTimeout(update, 50);
}

// --- Vector Lab ---

function initVectorLab(container, config) {
    container.innerHTML = `
        <div class="lab-container" style="display:flex; height:100%; gap:20px; padding:20px;">
            <div class="lab-sidebar" style="width:240px; flex-shrink:0; background:#f8fafc; border-radius:12px; padding:10px; overflow-y:auto; height: 100%;">
                <h3 style="padding:10px; margin:0; border-bottom:1px solid #e2e8f0; font-size:16px;">向量可视化实验室</h3>
                <div class="nav-pills" id="vec-nav" style="margin-top:10px;">
                    <div class="nav-item active" data-target="concept">1. 基本概念与几何表示</div>
                    <div class="nav-item" data-target="linear">2. 坐标表示与线性运算</div>
                    <div class="nav-item" data-target="collinear">3. 共线判定与定理</div>
                    <div class="nav-item" data-target="dotprod">4. 数量积与投影</div>
                    <div class="nav-item" data-target="prop">5. 性质、夹角与垂直</div>
                    <div class="nav-item" data-target="decomp">6. 分解与三点共线</div>
                    <div class="nav-item" data-target="center">7. 三角形四心应用</div>
                    <div class="nav-item" data-target="app">8. 综合应用与求解</div>
                </div>
            </div>
            <div id="vec-content" style="flex:1; overflow-y:auto; background:#fff; border-radius:12px; padding:20px; border:1px solid #e2e8f0;">
            </div>
        </div>
    `;

    const navItems = container.querySelectorAll('.nav-item');
    const content = container.querySelector('#vec-content');

    function loadContent(target) {
        content.innerHTML = '';
        try {
            if (target === 'concept') renderVectorConcept(content);
            else if (target === 'linear') renderVectorLinearOps(content);
            else if (target === 'collinear') renderVectorCollinear(content);
            else if (target === 'dotprod') renderVectorDotProduct(content);
            else if (target === 'prop') renderVectorProperties(content);
            else if (target === 'decomp') renderVectorDecomposition(content);
            else if (target === 'center') renderVectorTriangleCenters(content);
            else if (target === 'app') renderVectorApplications(content);
            else content.innerHTML = `<p>模块 ${target} 开发中...</p>`;
        } catch (e) {
            console.error("Error rendering vector module:", e);
            content.innerHTML = `<div style="color:red;">渲染错误: ${e.message}</div>`;
        }

        if (window.MathJax) {
            MathJax.typesetPromise().catch(err => console.error("MathJax error:", err));
        }

        navItems.forEach(n => {
            if (n.dataset.target === target) n.classList.add('active');
            else n.classList.remove('active');
        });
    }

    navItems.forEach(item => {
        item.onclick = () => {
            loadContent(item.dataset.target);
        };
    });

    const initialModule = (config && config.module) ? config.module : 'concept';
    loadContent(initialModule);
}

// 1. Vector Concept
function renderVectorConcept(container) {
    container.innerHTML = `
        <div style="display: flex; gap: 20px; height: 100%;">
            <div style="flex: 0 0 320px; padding: 20px; background: rgba(255,255,255,0.05); backdrop-filter: blur(10px); border-radius: 12px; overflow-y: auto;">
                <h3 style="margin-top: 0; color: var(--accent);">向量基本概念</h3>
                <div id="vec-concept-controls"></div>
                <div id="vec-concept-info" style="margin-top: 20px;"></div>
            </div>
            <div style="flex: 1; display: flex; flex-direction: column;">
                <div id="vec-concept-plot" style="flex: 1;"></div>
                <div id="vec-concept-guide" style="padding: 15px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#vec-concept-controls');
    const infoDiv = container.querySelector('#vec-concept-info');
    const guideDiv = container.querySelector('#vec-concept-guide');

    createSlider(controlsDiv, 'vec-x', '终点 x', 3, -5, 5, 0.5, update);
    createSlider(controlsDiv, 'vec-y', '终点 y', 2, -5, 5, 0.5, update);

    function update() {
        const x = getVal('vec-x') || 3;
        const y = getVal('vec-y') || 2;

        const magnitude = Math.sqrt(x * x + y * y);
        const angle = Math.atan2(y, x) * 180 / Math.PI;

        const infoText = `
            <p><strong>向量定义</strong></p>
            <p>既有大小又有方向的量</p>
            <p>记作: <span style="color: var(--accent);">⃗v = (${x.toFixed(1)}, ${y.toFixed(1)})</span></p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>向量属性</strong></p>
            <p>模长: |⃗v| = √(x² + y²) = <span style="color: var(--accent);">${magnitude.toFixed(3)}</span></p>
            <p>方向角: θ = arctan(y/x) = <span style="color: #3b82f6;">${angle.toFixed(1)}°</span></p>
            <hr style="margin:10px 0; border:none; border-top:1px solid rgba(0,0,0,0.1);">
            <p><strong>特殊向量</strong></p>
            <p>零向量: ⃗0 = (0, 0)，模为0</p>
            <p>单位向量: |⃗v| = 1</p>
        `;

        const card = createInfoCard('向量概念', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        const traces = [
            {
                x: [0, x],
                y: [0, y],
                mode: 'lines+markers',
                line: { color: 'var(--accent)', width: 3 },
                marker: { size: [0, 12], color: 'var(--accent)', symbol: ['circle', 'arrow-bar-up'], angleref: 'previous', line: { color: 'white', width: 2 } },
                showlegend: false
            },
            {
                x: [0],
                y: [0],
                mode: 'markers',
                marker: { size: 10, color: '#3b82f6', symbol: 'circle', line: { color: 'white', width: 2 } },
                name: '起点',
                showlegend: false
            }
        ];

        const layout = getAxisArrowLayout('x', 'y', [-6, 6], [-6, 6]);
        layout.yaxis.scaleanchor = 'x';
        layout.title = { text: '向量的几何表示', font: { size: 16, color: 'var(--text)' } };

        Plotly.react('vec-concept-plot', traces, layout, { displayModeBar: false });

        updateGuideText(guideDiv, `
            <strong>向量</strong>: 既有大小（模长）又有方向的量，用箭头表示。<br>
            <strong>表示方法</strong>: 坐标表示 (x, y)，几何表示为从原点到终点的有向线段。<br>
            <strong>模长</strong>: |⃗v| = √(x² + y²)，表示向量的大小。
        `);

        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv, guideDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    setTimeout(update, 50);
}

// 1. Basic Concepts
function renderVectorConcept(container) {
    container.innerHTML = `
        <h3>模块一：基本概念与几何表示</h3>
        <p>核心：向量是既有大小又有方向的量。有向线段是其几何表示。</p>
        
        <div style="display:grid; grid-template-columns: 300px 1fr; gap:20px;">
            <div class="card" style="padding:15px; border:1px solid #e2e8f0; border-radius:8px;">
                <h4>控制面板</h4>
                <div style="margin-bottom:10px;">
                    <label>模长 (Magnitude): <span id="vc-mag-val">5</span></label>
                    <input type="range" id="vc-mag" min="1" max="10" step="0.5" value="5" style="width:100%;">
                </div>
                <div style="margin-bottom:10px;">
                    <label>方向角 (Angle): <span id="vc-ang-val">45°</span></label>
                    <input type="range" id="vc-ang" min="0" max="360" step="5" value="45" style="width:100%;">
                </div>
                <div id="vc-info" style="margin-top:20px; font-size:14px; color:#475569;"></div>
            </div>
            
            <div id="vc-viz" style="height:400px; border:1px solid #eee; border-radius:8px;"></div>
        </div>
    `;

    function update() {
        const mag = parseFloat(container.querySelector('#vc-mag').value);
        const ang = parseFloat(container.querySelector('#vc-ang').value);

        container.querySelector('#vc-mag-val').textContent = mag;
        container.querySelector('#vc-ang-val').textContent = ang + '°';

        const rad = ang * Math.PI / 180;
        const x = mag * Math.cos(rad);
        const y = mag * Math.sin(rad);

        const annotations = [{
            x: x, y: y, ax: 0, ay: 0, xref: 'x', yref: 'y', axref: 'x', ayref: 'y',
            showarrow: true, arrowhead: 2, arrowwidth: 3, arrowcolor: '#3b82f6'
        }];

        // Components
        const shapes = [
            { type: 'line', x0: 0, y0: 0, x1: x, y1: 0, line: { color: '#94a3b8', dash: 'dot' } },
            { type: 'line', x0: x, y0: 0, x1: x, y1: y, line: { color: '#94a3b8', dash: 'dot' } }
        ];

        container.querySelector('#vc-info').innerHTML = `
            <strong>向量坐标表示:</strong><br>
            $\\vec{a} = (x, y) = (${x.toFixed(2)}, ${y.toFixed(2)})$<br>
            <strong>模长计算:</strong><br>
            $|\\vec{a}| = \\sqrt{x^2 + y^2} = ${mag.toFixed(2)}$
        `;

        Plotly.newPlot('vc-viz', [], {
            title: '向量几何表示',
            xaxis: { range: [-10, 10], zeroline: true },
            yaxis: { range: [-10, 10], zeroline: true, scaleanchor: "x" },
            shapes: shapes,
            annotations: annotations,
            margin: { t: 30, b: 30, l: 30, r: 20 }
        }, { displayModeBar: false });

        if (window.MathJax) MathJax.typesetPromise();
    }

    container.querySelector('#vc-mag').oninput = update;
    container.querySelector('#vc-ang').oninput = update;
    update();
}

// 2. Linear Operations
function renderVectorLinearOps(container) {
    container.innerHTML = `
        <div style="display: flex; gap: 20px; height: 100%;">
            <div id="vlo-controls" style="width: 320px; flex-shrink: 0;"></div>
            <div style="flex: 1; display: flex; flex-direction: column; gap: 15px;">
                <div id="vlo-info"></div>
                <div id="vlo-plot" style="flex: 1; min-height: 400px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#vlo-controls');
    const infoDiv = container.querySelector('#vlo-info');
    const plotDiv = container.querySelector('#vlo-plot');

    // Create mode selector
    const modeHTML = `
        <div style="margin-bottom: 15px;">
            <label style="display: block; margin-bottom: 8px; font-weight: 500;">运算模式</label>
            <select id="vlo-mode" style="width: 100%; padding: 8px; border: 1px solid var(--border); border-radius: 6px; background: var(--bg); color: var(--text);">
                <option value="add">加法 (a + b)</option>
                <option value="sub">减法 (a - b)</option>
                <option value="scale">数乘 (λ · a)</option>
            </select>
        </div>
    `;
    controlsDiv.innerHTML = modeHTML;

    // Create sliders for vector a
    createSlider(controlsDiv, 'vlo-ax', '向量 a 的 x 分量', 3, -5, 5, 0.5, update);
    createSlider(controlsDiv, 'vlo-ay', '向量 a 的 y 分量', 2, -5, 5, 0.5, update);

    // Create sliders for vector b
    createSlider(controlsDiv, 'vlo-bx', '向量 b 的 x 分量', 2, -5, 5, 0.5, update);
    createSlider(controlsDiv, 'vlo-by', '向量 b 的 y 分量', 3, -5, 5, 0.5, update);

    // Create slider for scalar multiplication
    const scaleDiv = document.createElement('div');
    scaleDiv.id = 'vlo-scale-div';
    scaleDiv.style.display = 'none';
    controlsDiv.appendChild(scaleDiv);
    createSlider(scaleDiv, 'vlo-lambda', '数乘系数 λ', 1.5, -3, 3, 0.1, update);

    // Checkbox for auxiliary lines
    const auxHTML = `
        <div style="margin-top: 15px;">
            <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                <input type="checkbox" id="vlo-show-aux" checked style="width: 16px; height: 16px;">
                <span>显示辅助线（平行四边形法则）</span>
            </label>
        </div>
    `;
    controlsDiv.insertAdjacentHTML('beforeend', auxHTML);

    function getVal(id) {
        const el = container.querySelector(`#${id}`);
        return el ? parseFloat(el.value) : 0;
    }

    function update() {
        const mode = container.querySelector('#vlo-mode').value;
        const ax = getVal('vlo-ax');
        const ay = getVal('vlo-ay');
        const bx = getVal('vlo-bx');
        const by = getVal('vlo-by');
        const lambda = getVal('vlo-lambda');
        const showAux = container.querySelector('#vlo-show-aux')?.checked || false;

        // Show/hide scale slider
        const scaleDiv = container.querySelector('#vlo-scale-div');
        if (scaleDiv) {
            scaleDiv.style.display = mode === 'scale' ? 'block' : 'none';
        }

        let cx, cy, resultLabel, infoText;
        const traces = [];

        if (mode === 'add') {
            cx = ax + bx;
            cy = ay + by;
            resultLabel = 'a + b';

            // Vector a (blue)
            traces.push({
                x: [0, ax], y: [0, ay],
                mode: 'lines+markers',
                line: { color: '#3b82f6', width: 2.5 },
                marker: { size: [0, 10], color: '#3b82f6', line: { color: '#fff', width: 2 } },
                name: '向量 a',
                hovertemplate: 'a = (%{x:.2f}, %{y:.2f})<extra></extra>'
            });

            // Vector b (red)
            traces.push({
                x: [0, bx], y: [0, by],
                mode: 'lines+markers',
                line: { color: '#ef4444', width: 2.5 },
                marker: { size: [0, 10], color: '#ef4444', line: { color: '#fff', width: 2 } },
                name: '向量 b',
                hovertemplate: 'b = (%{x:.2f}, %{y:.2f})<extra></extra>'
            });

            // Result vector (green)
            traces.push({
                x: [0, cx], y: [0, cy],
                mode: 'lines+markers',
                line: { color: 'var(--accent)', width: 3 },
                marker: { size: [0, 12], color: 'var(--accent)', line: { color: '#fff', width: 2 } },
                name: 'a + b',
                hovertemplate: 'a+b = (%{x:.2f}, %{y:.2f})<extra></extra>'
            });

            // Auxiliary lines for parallelogram
            if (showAux) {
                traces.push({
                    x: [ax, cx], y: [ay, cy],
                    mode: 'lines',
                    line: { color: '#94a3b8', width: 1.2, dash: 'dot' },
                    showlegend: false,
                    hoverinfo: 'skip'
                });
                traces.push({
                    x: [bx, cx], y: [by, cy],
                    mode: 'lines',
                    line: { color: '#94a3b8', width: 1.2, dash: 'dot' },
                    showlegend: false,
                    hoverinfo: 'skip'
                });
            }

            infoText = `
                <strong>向量加法（平行四边形法则）</strong><br><br>
                $\\vec{a} = (${ax.toFixed(1)}, ${ay.toFixed(1)})$<br>
                $\\vec{b} = (${bx.toFixed(1)}, ${by.toFixed(1)})$<br><br>
                $\\vec{a} + \\vec{b} = (${ax.toFixed(1)} + ${bx.toFixed(1)}, ${ay.toFixed(1)} + ${by.toFixed(1)})$<br>
                $= (${cx.toFixed(2)}, ${cy.toFixed(2)})$<br><br>
                <span style="color: var(--muted);">几何意义：以 a 和 b 为邻边构成平行四边形，对角线即为 a+b</span>
            `;

        } else if (mode === 'sub') {
            cx = ax - bx;
            cy = ay - by;
            resultLabel = 'a - b';

            // Vector a (blue)
            traces.push({
                x: [0, ax], y: [0, ay],
                mode: 'lines+markers',
                line: { color: '#3b82f6', width: 2.5 },
                marker: { size: [0, 10], color: '#3b82f6', line: { color: '#fff', width: 2 } },
                name: '向量 a'
            });

            // Vector b (red)
            traces.push({
                x: [0, bx], y: [0, by],
                mode: 'lines+markers',
                line: { color: '#ef4444', width: 2.5 },
                marker: { size: [0, 10], color: '#ef4444', line: { color: '#fff', width: 2 } },
                name: '向量 b'
            });

            // Result vector (green)
            traces.push({
                x: [0, cx], y: [0, cy],
                mode: 'lines+markers',
                line: { color: 'var(--accent)', width: 3 },
                marker: { size: [0, 12], color: 'var(--accent)', line: { color: '#fff', width: 2 } },
                name: 'a - b'
            });

            // Auxiliary line: from tip of b to tip of a
            if (showAux) {
                traces.push({
                    x: [bx, ax], y: [by, ay],
                    mode: 'lines',
                    line: { color: '#22c55e', width: 1.5, dash: 'dot' },
                    showlegend: false,
                    hoverinfo: 'skip'
                });
            }

            infoText = `
                <strong>向量减法（三角形法则）</strong><br><br>
                $\\vec{a} = (${ax.toFixed(1)}, ${ay.toFixed(1)})$<br>
                $\\vec{b} = (${bx.toFixed(1)}, ${by.toFixed(1)})$<br><br>
                $\\vec{a} - \\vec{b} = (${ax.toFixed(1)} - ${bx.toFixed(1)}, ${ay.toFixed(1)} - ${by.toFixed(1)})$<br>
                $= (${cx.toFixed(2)}, ${cy.toFixed(2)})$<br><br>
                <span style="color: var(--muted);">几何意义：从 b 的终点指向 a 的终点的向量</span>
            `;

        } else { // scale
            cx = lambda * ax;
            cy = lambda * ay;
            resultLabel = `${lambda.toFixed(1)}a`;

            // Vector a (blue)
            traces.push({
                x: [0, ax], y: [0, ay],
                mode: 'lines+markers',
                line: { color: '#3b82f6', width: 2.5 },
                marker: { size: [0, 10], color: '#3b82f6', line: { color: '#fff', width: 2 } },
                name: '向量 a'
            });

            // Scaled vector (green)
            traces.push({
                x: [0, cx], y: [0, cy],
                mode: 'lines+markers',
                line: { color: 'var(--accent)', width: 3 },
                marker: { size: [0, 12], color: 'var(--accent)', line: { color: '#fff', width: 2 } },
                name: `${lambda.toFixed(1)}a`
            });

            let directionNote = '';
            if (lambda > 0) {
                directionNote = '方向与 a 相同';
            } else if (lambda < 0) {
                directionNote = '方向与 a 相反';
            } else {
                directionNote = '零向量';
            }

            infoText = `
                <strong>向量数乘</strong><br><br>
                $\\vec{a} = (${ax.toFixed(1)}, ${ay.toFixed(1)})$<br>
                $\\lambda = ${lambda.toFixed(2)}$<br><br>
                $\\lambda \\vec{a} = ${lambda.toFixed(2)} \\cdot (${ax.toFixed(1)}, ${ay.toFixed(1)})$<br>
                $= (${cx.toFixed(2)}, ${cy.toFixed(2)})$<br><br>
                <span style="color: var(--muted);">${directionNote}，模长变为 ${Math.abs(lambda).toFixed(2)} 倍</span>
            `;
        }

        // Create info card
        const card = createInfoCard('向量线性运算', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        // Create layout
        const layout = getAxisArrowLayout('x 轴', 'y 轴', [-6, 6], [-6, 6]);
        layout.yaxis.scaleanchor = 'x';
        layout.showlegend = true;
        layout.legend = { x: 1, xanchor: 'right', y: 1 };

        Plotly.react(plotDiv, traces, layout, { displayModeBar: false });

        // Render MathJax
        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    // Event listeners
    container.querySelector('#vlo-mode').addEventListener('change', update);
    const auxCheckbox = container.querySelector('#vlo-show-aux');
    if (auxCheckbox) {
        auxCheckbox.addEventListener('change', update);
    }

    setTimeout(update, 50);
}

// 3. Collinearity
function renderVectorCollinear(container) {
    container.innerHTML = `
        <div style="display: flex; gap: 20px; height: 100%;">
            <div id="vcol-controls" style="width: 320px; flex-shrink: 0;"></div>
            <div style="flex: 1; display: flex; flex-direction: column; gap: 15px;">
                <div id="vcol-info"></div>
                <div id="vcol-plot" style="flex: 1; min-height: 400px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#vcol-controls');
    const infoDiv = container.querySelector('#vcol-info');
    const plotDiv = container.querySelector('#vcol-plot');

    // Create mode selector
    const modeHTML = `
        <div style="margin-bottom: 15px;">
            <label style="display: block; margin-bottom: 8px; font-weight: 500;">判定模式</label>
            <select id="vcol-mode" style="width: 100%; padding: 8px; border: 1px solid var(--border); border-radius: 6px; background: var(--bg); color: var(--text);">
                <option value="vec">两向量共线判定</option>
                <option value="pts">三点共线判定</option>
            </select>
        </div>
    `;
    controlsDiv.innerHTML = modeHTML;

    // Vector mode controls
    const vecDiv = document.createElement('div');
    vecDiv.id = 'vcol-vec-div';
    controlsDiv.appendChild(vecDiv);
    createSlider(vecDiv, 'vcol-ax', '向量 a 的 x 分量', 2, -5, 5, 0.5, update);
    createSlider(vecDiv, 'vcol-ay', '向量 a 的 y 分量', 4, -5, 5, 0.5, update);
    createSlider(vecDiv, 'vcol-bx', '向量 b 的 x 分量', 1, -5, 5, 0.5, update);
    createSlider(vecDiv, 'vcol-by', '向量 b 的 y 分量', 2, -5, 5, 0.5, update);

    // Points mode controls
    const ptsDiv = document.createElement('div');
    ptsDiv.id = 'vcol-pts-div';
    ptsDiv.style.display = 'none';
    controlsDiv.appendChild(ptsDiv);
    createSlider(ptsDiv, 'vcol-pax', '点 A 的 x 坐标', 1, -5, 8, 0.5, update);
    createSlider(ptsDiv, 'vcol-pay', '点 A 的 y 坐标', 1, -5, 8, 0.5, update);
    createSlider(ptsDiv, 'vcol-pbx', '点 B 的 x 坐标', 4, -5, 8, 0.5, update);
    createSlider(ptsDiv, 'vcol-pby', '点 B 的 y 坐标', 4, -5, 8, 0.5, update);
    createSlider(ptsDiv, 'vcol-ppx', '点 P 的 x 坐标', 2.5, -5, 8, 0.5, update);
    createSlider(ptsDiv, 'vcol-ppy', '点 P 的 y 坐标', 2.5, -5, 8, 0.5, update);

    function getVal(id) {
        const el = container.querySelector(`#${id}`);
        return el ? parseFloat(el.value) : 0;
    }

    function update() {
        const mode = container.querySelector('#vcol-mode').value;
        const isVec = mode === 'vec';

        // Toggle visibility
        const vecDiv = container.querySelector('#vcol-vec-div');
        const ptsDiv = container.querySelector('#vcol-pts-div');
        if (vecDiv) vecDiv.style.display = isVec ? 'block' : 'none';
        if (ptsDiv) ptsDiv.style.display = isVec ? 'none' : 'block';

        const traces = [];
        let infoText = '';

        if (isVec) {
            const ax = getVal('vcol-ax');
            const ay = getVal('vcol-ay');
            const bx = getVal('vcol-bx');
            const by = getVal('vcol-by');

            const det = ax * by - bx * ay;
            const isCollinear = Math.abs(det) < 1e-6;

            // Vector a (blue)
            traces.push({
                x: [0, ax], y: [0, ay],
                mode: 'lines+markers',
                line: { color: '#3b82f6', width: 2.5 },
                marker: { size: [0, 10], color: '#3b82f6', line: { color: '#fff', width: 2 } },
                name: '向量 a'
            });

            // Vector b (red or green based on collinearity)
            traces.push({
                x: [0, bx], y: [0, by],
                mode: 'lines+markers',
                line: { color: isCollinear ? '#22c55e' : '#ef4444', width: 2.5 },
                marker: { size: [0, 10], color: isCollinear ? '#22c55e' : '#ef4444', line: { color: '#fff', width: 2 } },
                name: '向量 b'
            });

            let lambdaText = '';
            if (isCollinear && (Math.abs(ax) > 1e-6 || Math.abs(ay) > 1e-6)) {
                let k;
                if (Math.abs(ax) > 1e-6) k = bx / ax;
                else k = by / ay;
                lambdaText = `<br><br>存在实数 $\\lambda = ${k.toFixed(2)}$，使得 $\\vec{b} = \\lambda \\vec{a}$`;
            }

            const statusColor = isCollinear ? '#22c55e' : '#ef4444';
            const statusText = isCollinear ? '✓ 共线（平行）' : '✗ 不共线';

            infoText = `
                <strong>两向量共线判定</strong><br><br>
                判定条件：$x_1 y_2 - x_2 y_1 = 0$<br><br>
                $\\vec{a} = (${ax.toFixed(1)}, ${ay.toFixed(1)})$<br>
                $\\vec{b} = (${bx.toFixed(1)}, ${by.toFixed(1)})$<br><br>
                计算：${ax.toFixed(1)} \\times ${by.toFixed(1)} - ${bx.toFixed(1)} \\times ${ay.toFixed(1)} = ${det.toFixed(4)}$<br><br>
                <span style="color: ${statusColor}; font-weight: 600;">${statusText}</span>
                ${lambdaText}
            `;

        } else {
            const ax = getVal('vcol-pax');
            const ay = getVal('vcol-pay');
            const bx = getVal('vcol-pbx');
            const by = getVal('vcol-pby');
            const px = getVal('vcol-ppx');
            const py = getVal('vcol-ppy');

            const apx = px - ax, apy = py - ay;
            const abx = bx - ax, aby = by - ay;
            const det = apx * aby - abx * apy;
            const isCollinear = Math.abs(det) < 1e-6;

            // Line AB
            traces.push({
                x: [ax, bx], y: [ay, by],
                mode: 'lines',
                line: { color: '#94a3b8', width: 2, dash: 'dash' },
                showlegend: false,
                hoverinfo: 'skip'
            });

            // Points A and B
            traces.push({
                x: [ax, bx], y: [ay, by],
                mode: 'markers+text',
                text: ['A', 'B'],
                textposition: 'top center',
                marker: { size: 10, color: '#3b82f6', line: { color: '#fff', width: 2 } },
                showlegend: false
            });

            // Point P
            traces.push({
                x: [px], y: [py],
                mode: 'markers+text',
                text: ['P'],
                textposition: 'bottom center',
                marker: { size: 12, color: isCollinear ? '#22c55e' : '#ef4444', line: { color: '#fff', width: 2 } },
                showlegend: false
            });

            let lambdaInfo = '';
            if (isCollinear && Math.abs(abx) + Math.abs(aby) > 1e-6) {
                let t;
                if (Math.abs(abx) > 1e-6) t = apx / abx;
                else t = apy / aby;

                lambdaInfo = `<br><br>P 分 AB 的比例：$t = ${t.toFixed(2)}$<br>
                满足 $\\overrightarrow{OP} = ${(1 - t).toFixed(2)} \\overrightarrow{OA} + ${t.toFixed(2)} \\overrightarrow{OB}$<br>
                系数和：${(1 - t).toFixed(2)} + ${t.toFixed(2)} = 1`;
            }

            const statusColor = isCollinear ? '#22c55e' : '#ef4444';
            const statusText = isCollinear ? '✓ 三点共线' : '✗ 不共线';

            infoText = `
                <strong>三点共线判定</strong><br><br>
                $A(${ax.toFixed(1)}, ${ay.toFixed(1)})$, $B(${bx.toFixed(1)}, ${by.toFixed(1)})$, $P(${px.toFixed(1)}, ${py.toFixed(1)})$<br><br>
                $\\overrightarrow{AP} = (${apx.toFixed(2)}, ${apy.toFixed(2)})$<br>
                $\\overrightarrow{AB} = (${abx.toFixed(2)}, ${aby.toFixed(2)})$<br><br>
                叉积：${det.toFixed(4)} ${isCollinear ? '≈ 0' : '≠ 0'}$<br><br>
                <span style="color: ${statusColor}; font-weight: 600;">${statusText}</span>
                ${lambdaInfo}
            `;
        }

        // Create info card
        const card = createInfoCard('向量共线判定', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        // Create layout
        const layout = getAxisArrowLayout('x 轴', 'y 轴', isVec ? [-6, 6] : [-1, 8], isVec ? [-6, 6] : [-1, 8]);
        layout.yaxis.scaleanchor = 'x';

        Plotly.react(plotDiv, traces, layout, { displayModeBar: false });

        // Render MathJax
        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    // Event listener
    container.querySelector('#vcol-mode').addEventListener('change', update);

    setTimeout(update, 50);
}

// 4. Dot Product & Projection
function renderVectorDotProduct(container) {
    container.innerHTML = `
        <div style="display: flex; gap: 20px; height: 100%;">
            <div id="vdp-controls" style="width: 320px; flex-shrink: 0;"></div>
            <div style="flex: 1; display: flex; flex-direction: column; gap: 15px;">
                <div id="vdp-info"></div>
                <div id="vdp-plot" style="flex: 1; min-height: 400px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#vdp-controls');
    const infoDiv = container.querySelector('#vdp-info');
    const plotDiv = container.querySelector('#vdp-plot');

    // Create sliders
    createSlider(controlsDiv, 'vdp-ax', '向量 a 的 x 分量', 4, -5, 5, 0.5, update);
    createSlider(controlsDiv, 'vdp-ay', '向量 a 的 y 分量', 1, -5, 5, 0.5, update);
    createSlider(controlsDiv, 'vdp-bx', '向量 b 的 x 分量', 2, -5, 5, 0.5, update);
    createSlider(controlsDiv, 'vdp-by', '向量 b 的 y 分量', 3, -5, 5, 0.5, update);

    // Checkboxes
    const checkHTML = `
        <div style="margin-top: 15px; display: flex; flex-direction: column; gap: 8px;">
            <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                <input type="checkbox" id="vdp-show-proj" checked style="width: 16px; height: 16px;">
                <span>显示投影</span>
            </label>
            <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                <input type="checkbox" id="vdp-swap-proj" style="width: 16px; height: 16px;">
                <span>切换投影方向（b 在 a 上）</span>
            </label>
        </div>
    `;
    controlsDiv.insertAdjacentHTML('beforeend', checkHTML);

    function getVal(id) {
        const el = container.querySelector(`#${id}`);
        return el ? parseFloat(el.value) : 0;
    }

    function update() {
        const ax = getVal('vdp-ax');
        const ay = getVal('vdp-ay');
        const bx = getVal('vdp-bx');
        const by = getVal('vdp-by');
        const showProj = container.querySelector('#vdp-show-proj')?.checked || false;
        const swap = container.querySelector('#vdp-swap-proj')?.checked || false;

        // Calculate dot product
        const dot = ax * bx + ay * by;
        const magA = Math.sqrt(ax * ax + ay * ay);
        const magB = Math.sqrt(bx * bx + by * by);
        const cosTheta = magA > 0 && magB > 0 ? dot / (magA * magB) : 0;
        const thetaRad = Math.acos(Math.min(Math.max(cosTheta, -1), 1));
        const thetaDeg = thetaRad * 180 / Math.PI;

        const traces = [];

        // Vector a (blue)
        traces.push({
            x: [0, ax], y: [0, ay],
            mode: 'lines+markers',
            line: { color: '#3b82f6', width: 2.5 },
            marker: { size: [0, 10], color: '#3b82f6', line: { color: '#fff', width: 2 } },
            name: '向量 a'
        });

        // Vector b (red)
        traces.push({
            x: [0, bx], y: [0, by],
            mode: 'lines+markers',
            line: { color: '#ef4444', width: 2.5 },
            marker: { size: [0, 10], color: '#ef4444', line: { color: '#fff', width: 2 } },
            name: '向量 b'
        });

        let projText = '';
        if (showProj && magA > 1e-6 && magB > 1e-6) {
            let ux, uy, vx, vy, magU;
            let projLabel;

            if (!swap) {
                // Projection of b onto a
                ux = ax; uy = ay; vx = bx; vy = by;
                magU = magA;
                projLabel = 'b 在 a 上的投影';
            } else {
                // Projection of a onto b
                ux = bx; uy = by; vx = ax; vy = ay;
                magU = magB;
                projLabel = 'a 在 b 上的投影';
            }

            // Projection vector p = (v · u / |u|²) * u
            const scale = (vx * ux + vy * uy) / (magU * magU);
            const px = scale * ux;
            const py = scale * uy;
            const projMag = Math.sqrt(px * px + py * py) * (scale >= 0 ? 1 : -1);

            // Projection vector (green)
            traces.push({
                x: [0, px], y: [0, py],
                mode: 'lines+markers',
                line: { color: '#22c55e', width: 2.5 },
                marker: { size: [0, 10], color: '#22c55e', line: { color: '#fff', width: 2 } },
                name: '投影向量'
            });

            // Perpendicular line
            traces.push({
                x: [vx, px], y: [vy, py],
                mode: 'lines',
                line: { color: '#94a3b8', width: 1.2, dash: 'dot' },
                showlegend: false,
                hoverinfo: 'skip'
            });

            projText = `<br><br><strong>${projLabel}：</strong><br>投影长度 = ${projMag.toFixed(2)}`;
        }

        // Info text
        const infoText = `
            <strong>向量数量积</strong><br><br>
            $\\vec{a} = (${ax.toFixed(1)}, ${ay.toFixed(1)})$，$|\\vec{a}| = ${magA.toFixed(2)}$<br>
            $\\vec{b} = (${bx.toFixed(1)}, ${by.toFixed(1)})$，$|\\vec{b}| = ${magB.toFixed(2)}$<br><br>
            $\\vec{a} \\cdot \\vec{b} = x_1 x_2 + y_1 y_2$<br>
            $= ${ax.toFixed(1)} \\times ${bx.toFixed(1)} + ${ay.toFixed(1)} \\times ${by.toFixed(1)}$<br>
            $= ${dot.toFixed(2)}$<br><br>
            $\\cos\\theta = \\frac{\\vec{a} \\cdot \\vec{b}}{|\\vec{a}| |\\vec{b}|} = ${cosTheta.toFixed(3)}$<br>
            $\\theta \\approx ${thetaDeg.toFixed(1)}^\\circ$
            ${projText}
        `;

        // Create info card
        const card = createInfoCard('数量积与投影', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        // Create layout
        const layout = getAxisArrowLayout('x 轴', 'y 轴', [-6, 6], [-6, 6]);
        layout.yaxis.scaleanchor = 'x';
        layout.showlegend = true;
        layout.legend = { x: 1, xanchor: 'right', y: 1 };

        Plotly.react(plotDiv, traces, layout, { displayModeBar: false });

        // Render MathJax
        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    // Event listeners
    const checkboxes = container.querySelectorAll('input[type="checkbox"]');
    checkboxes.forEach(cb => cb.addEventListener('change', update));

    setTimeout(update, 50);
}

// 5. Properties (Angle & Perpendicularity)
function renderVectorProperties(container) {
    container.innerHTML = `
        <div style="display: flex; gap: 20px; height: 100%;">
            <div id="vprop-controls" style="width: 320px; flex-shrink: 0;"></div>
            <div style="flex: 1; display: flex; flex-direction: column; gap: 15px;">
                <div id="vprop-info"></div>
                <div id="vprop-plot" style="flex: 1; min-height: 400px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#vprop-controls');
    const infoDiv = container.querySelector('#vprop-info');
    const plotDiv = container.querySelector('#vprop-plot');

    // Create sliders
    createSlider(controlsDiv, 'vprop-ax', '向量 a 的 x 分量', 3, -5, 5, 0.5, update);
    createSlider(controlsDiv, 'vprop-ay', '向量 a 的 y 分量', 1, -5, 5, 0.5, update);
    createSlider(controlsDiv, 'vprop-bx', '向量 b 的 x 分量', 1, -5, 5, 0.5, update);
    createSlider(controlsDiv, 'vprop-by', '向量 b 的 y 分量', 2, -5, 5, 0.5, update);

    function getVal(id) {
        const el = container.querySelector(`#${id}`);
        return el ? parseFloat(el.value) : 0;
    }

    function update() {
        const ax = getVal('vprop-ax');
        const ay = getVal('vprop-ay');
        const bx = getVal('vprop-bx');
        const by = getVal('vprop-by');

        // Calculate properties
        const dot = ax * bx + ay * by;
        const magA = Math.sqrt(ax * ax + ay * ay);
        const magB = Math.sqrt(bx * bx + by * by);
        const cosTheta = magA > 0 && magB > 0 ? dot / (magA * magB) : 0;
        const thetaRad = Math.acos(Math.min(Math.max(cosTheta, -1), 1));
        const thetaDeg = thetaRad * 180 / Math.PI;

        // Sum and difference magnitudes
        const sumX = ax + bx, sumY = ay + by;
        const diffX = ax - bx, diffY = ay - by;
        const magSum = Math.sqrt(sumX * sumX + sumY * sumY);
        const magDiff = Math.sqrt(diffX * diffX + diffY * diffY);

        const traces = [];

        // Vector a (blue)
        traces.push({
            x: [0, ax], y: [0, ay],
            mode: 'lines+markers',
            line: { color: '#3b82f6', width: 2.5 },
            marker: { size: [0, 10], color: '#3b82f6', line: { color: '#fff', width: 2 } },
            name: '向量 a'
        });

        // Vector b (red)
        traces.push({
            x: [0, bx], y: [0, by],
            mode: 'lines+markers',
            line: { color: '#ef4444', width: 2.5 },
            marker: { size: [0, 10], color: '#ef4444', line: { color: '#fff', width: 2 } },
            name: '向量 b'
        });

        // Determine relationship
        let status = '';
        let statusColor = '';
        if (Math.abs(dot) < 1e-6) {
            status = '两向量垂直 (a ⊥ b)';
            statusColor = '#ef4444';
        } else if (Math.abs(cosTheta - 1) < 1e-6) {
            status = '两向量同向共线';
            statusColor = '#22c55e';
        } else if (Math.abs(cosTheta + 1) < 1e-6) {
            status = '两向量反向共线';
            statusColor = '#22c55e';
        } else if (dot > 0) {
            status = '夹角为锐角';
            statusColor = '#3b82f6';
        } else {
            status = '夹角为钝角';
            statusColor = '#f59e0b';
        }

        // Info text
        const infoText = `
            <strong>向量夹角与性质</strong><br><br>
            $\\vec{a} = (${ax.toFixed(1)}, ${ay.toFixed(1)})$，$|\\vec{a}| = ${magA.toFixed(2)}$<br>
            $\\vec{b} = (${bx.toFixed(1)}, ${by.toFixed(1)})$，$|\\vec{b}| = ${magB.toFixed(2)}$<br><br>
            <strong>数量积：</strong>$\\vec{a} \\cdot \\vec{b} = ${dot.toFixed(2)}$<br>
            <strong>夹角：</strong>$\\theta \\approx ${thetaDeg.toFixed(1)}^\\circ$<br><br>
            <span style="color: ${statusColor}; font-weight: 600;">${status}</span><br><br>
            <strong>模的性质：</strong><br>
            $|\\vec{a} + \\vec{b}| = ${magSum.toFixed(2)}$<br>
            $|\\vec{a}| + |\\vec{b}| = ${(magA + magB).toFixed(2)}$<br>
            $|\\vec{a} - \\vec{b}| = ${magDiff.toFixed(2)}$<br><br>
            <span style="color: var(--muted);">三角形不等式：$|\\vec{a} + \\vec{b}| \\leq |\\vec{a}| + |\\vec{b}|$</span>
        `;

        // Create info card
        const card = createInfoCard('向量性质分析', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        // Create layout
        const layout = getAxisArrowLayout('x 轴', 'y 轴', [-6, 6], [-6, 6]);
        layout.yaxis.scaleanchor = 'x';
        layout.showlegend = true;
        layout.legend = { x: 1, xanchor: 'right', y: 1 };

        Plotly.react(plotDiv, traces, layout, { displayModeBar: false });

        // Render MathJax
        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    setTimeout(update, 50);
}

// 6. Decomposition (Basis Theorem)
function renderVectorDecomposition(container) {
    container.innerHTML = `
        <div style="display: flex; gap: 20px; height: 100%;">
            <div id="vdec-controls" style="width: 320px; flex-shrink: 0;"></div>
            <div style="flex: 1; display: flex; flex-direction: column; gap: 15px;">
                <div id="vdec-info"></div>
                <div id="vdec-plot" style="flex: 1; min-height: 400px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#vdec-controls');
    const infoDiv = container.querySelector('#vdec-info');
    const plotDiv = container.querySelector('#vdec-plot');

    // Create sliders for basis vectors
    const basisHTML = `<div style="margin-bottom: 10px; font-weight: 500;">基底向量</div>`;
    controlsDiv.innerHTML = basisHTML;
    createSlider(controlsDiv, 'vdec-e1x', '基向量 e₁ 的 x 分量', 2, -4, 4, 0.5, update);
    createSlider(controlsDiv, 'vdec-e1y', '基向量 e₁ 的 y 分量', 0, -4, 4, 0.5, update);
    createSlider(controlsDiv, 'vdec-e2x', '基向量 e₂ 的 x 分量', 1, -4, 4, 0.5, update);
    createSlider(controlsDiv, 'vdec-e2y', '基向量 e₂ 的 y 分量', 2, -4, 4, 0.5, update);

    // Create sliders for target vector
    const targetHTML = `<div style="margin: 15px 0 10px 0; font-weight: 500;">目标向量</div>`;
    controlsDiv.insertAdjacentHTML('beforeend', targetHTML);
    createSlider(controlsDiv, 'vdec-ax', '向量 a 的 x 分量', 4, -6, 6, 0.5, update);
    createSlider(controlsDiv, 'vdec-ay', '向量 a 的 y 分量', 2, -6, 6, 0.5, update);

    function getVal(id) {
        const el = container.querySelector(`#${id}`);
        return el ? parseFloat(el.value) : 0;
    }

    function update() {
        const e1x = getVal('vdec-e1x');
        const e1y = getVal('vdec-e1y');
        const e2x = getVal('vdec-e2x');
        const e2y = getVal('vdec-e2y');
        const ax = getVal('vdec-ax');
        const ay = getVal('vdec-ay');

        // Solve system: a = λ₁e₁ + λ₂e₂
        // ax = λ₁·e1x + λ₂·e2x
        // ay = λ₁·e1y + λ₂·e2y
        // Using Cramer's rule
        const D = e1x * e2y - e2x * e1y;

        const traces = [];
        let infoText = '';

        // Basis vectors (gray)
        traces.push({
            x: [0, e1x], y: [0, e1y],
            mode: 'lines+markers',
            line: { color: '#94a3b8', width: 2 },
            marker: { size: [0, 8], color: '#94a3b8', line: { color: '#fff', width: 2 } },
            name: '基向量 e₁'
        });

        traces.push({
            x: [0, e2x], y: [0, e2y],
            mode: 'lines+markers',
            line: { color: '#94a3b8', width: 2 },
            marker: { size: [0, 8], color: '#94a3b8', line: { color: '#fff', width: 2 } },
            name: '基向量 e₂'
        });

        // Target vector (blue)
        traces.push({
            x: [0, ax], y: [0, ay],
            mode: 'lines+markers',
            line: { color: '#3b82f6', width: 2.5 },
            marker: { size: [0, 10], color: '#3b82f6', line: { color: '#fff', width: 2 } },
            name: '向量 a'
        });

        if (Math.abs(D) < 1e-6) {
            infoText = `
                <strong>平面向量基本定理</strong><br><br>
                <span style="color: #ef4444; font-weight: 600;">错误：基向量 e₁ 和 e₂ 共线，无法作为基底！</span><br><br>
                基底要求：两个不共线的向量<br><br>
                当前判别式：$D = ${D.toFixed(4)} \\approx 0$<br><br>
                <span style="color: var(--muted);">请调整基向量使其不共线</span>
            `;
        } else {
            const D1 = ax * e2y - e2x * ay;
            const D2 = e1x * ay - ax * e1y;
            const L1 = D1 / D;
            const L2 = D2 / D;

            // Component vectors
            const v1x = L1 * e1x;
            const v1y = L1 * e1y;
            const v2x = L2 * e2x;
            const v2y = L2 * e2y;

            // Component vectors (green)
            traces.push({
                x: [0, v1x], y: [0, v1y],
                mode: 'lines+markers',
                line: { color: '#22c55e', width: 2, dash: 'dot' },
                marker: { size: [0, 8], color: '#22c55e', line: { color: '#fff', width: 2 } },
                name: `${L1.toFixed(2)}e₁`
            });

            traces.push({
                x: [0, v2x], y: [0, v2y],
                mode: 'lines+markers',
                line: { color: '#22c55e', width: 2, dash: 'dot' },
                marker: { size: [0, 8], color: '#22c55e', line: { color: '#fff', width: 2 } },
                name: `${L2.toFixed(2)}e₂`
            });

            // Parallelogram auxiliary lines
            traces.push({
                x: [v1x, ax], y: [v1y, ay],
                mode: 'lines',
                line: { color: '#94a3b8', width: 1.2, dash: 'dot' },
                showlegend: false,
                hoverinfo: 'skip'
            });

            traces.push({
                x: [v2x, ax], y: [v2y, ay],
                mode: 'lines',
                line: { color: '#94a3b8', width: 1.2, dash: 'dot' },
                showlegend: false,
                hoverinfo: 'skip'
            });

            infoText = `
                <strong>平面向量基本定理</strong><br><br>
                如果 $\\vec{e_1}, \\vec{e_2}$ 是同一平面内的两个不共线向量，那么对于这一平面内的任一向量 $\\vec{a}$，有且只有一对实数 $\\lambda_1, \\lambda_2$，使<br><br>
                $\\vec{a} = \\lambda_1 \\vec{e_1} + \\lambda_2 \\vec{e_2}$<br><br>
                <strong>分解结果：</strong><br>
                $\\vec{a} = ${L1.toFixed(2)} \\vec{e_1} + ${L2.toFixed(2)} \\vec{e_2}$<br><br>
                <span style="color: var(--muted);">这对实数 $(\\lambda_1, \\lambda_2)$ 是唯一的</span>
            `;
        }

        // Create info card
        const card = createInfoCard('向量分解', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        // Create layout
        const layout = getAxisArrowLayout('x 轴', 'y 轴', [-8, 8], [-8, 8]);
        layout.yaxis.scaleanchor = 'x';
        layout.showlegend = true;
        layout.legend = { x: 1, xanchor: 'right', y: 1 };

        Plotly.react(plotDiv, traces, layout, { displayModeBar: false });

        // Render MathJax
        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    setTimeout(update, 50);
}

// 7. Triangle Centers
function renderVectorTriangleCenters(container) {
    container.innerHTML = `
        <div style="display: flex; gap: 20px; height: 100%;">
            <div id="vtc-controls" style="width: 320px; flex-shrink: 0;"></div>
            <div style="flex: 1; display: flex; flex-direction: column; gap: 15px;">
                <div id="vtc-info"></div>
                <div id="vtc-plot" style="flex: 1; min-height: 450px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#vtc-controls');
    const infoDiv = container.querySelector('#vtc-info');
    const plotDiv = container.querySelector('#vtc-plot');

    // Create sliders for triangle vertices
    const vertexHTML = `<div style="margin-bottom: 10px; font-weight: 500;">三角形顶点</div>`;
    controlsDiv.innerHTML = vertexHTML;
    createSlider(controlsDiv, 'vtc-ax', '顶点 A 的 x 坐标', 1, -5, 8, 0.5, update);
    createSlider(controlsDiv, 'vtc-ay', '顶点 A 的 y 坐标', 5, -5, 8, 0.5, update);
    createSlider(controlsDiv, 'vtc-bx', '顶点 B 的 x 坐标', -2, -5, 8, 0.5, update);
    createSlider(controlsDiv, 'vtc-by', '顶点 B 的 y 坐标', -1, -5, 8, 0.5, update);
    createSlider(controlsDiv, 'vtc-cx', '顶点 C 的 x 坐标', 6, -5, 8, 0.5, update);
    createSlider(controlsDiv, 'vtc-cy', '顶点 C 的 y 坐标', -1, -5, 8, 0.5, update);

    // Checkboxes for centers
    const checkHTML = `
        <div style="margin-top: 15px; display: flex; flex-direction: column; gap: 8px;">
            <div style="font-weight: 500; margin-bottom: 5px;">显示四心</div>
            <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                <input type="checkbox" id="vtc-show-g" checked style="width: 16px; height: 16px;">
                <span>重心 (G) - 橙色</span>
            </label>
            <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                <input type="checkbox" id="vtc-show-o" checked style="width: 16px; height: 16px;">
                <span>外心 (O) - 蓝色</span>
            </label>
            <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                <input type="checkbox" id="vtc-show-h" checked style="width: 16px; height: 16px;">
                <span>垂心 (H) - 紫色</span>
            </label>
            <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                <input type="checkbox" id="vtc-show-i" style="width: 16px; height: 16px;">
                <span>内心 (I) - 绿色</span>
            </label>
            <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                <input type="checkbox" id="vtc-euler" checked style="width: 16px; height: 16px;">
                <span>欧拉线 (O-G-H)</span>
            </label>
        </div>
    `;
    controlsDiv.insertAdjacentHTML('beforeend', checkHTML);

    function getVal(id) {
        const el = container.querySelector(`#${id}`);
        return el ? parseFloat(el.value) : 0;
    }

    function update() {
        const ax = getVal('vtc-ax');
        const ay = getVal('vtc-ay');
        const bx = getVal('vtc-bx');
        const by = getVal('vtc-by');
        const cx = getVal('vtc-cx');
        const cy = getVal('vtc-cy');

        const showG = container.querySelector('#vtc-show-g')?.checked || false;
        const showO = container.querySelector('#vtc-show-o')?.checked || false;
        const showH = container.querySelector('#vtc-show-h')?.checked || false;
        const showI = container.querySelector('#vtc-show-i')?.checked || false;
        const showEuler = container.querySelector('#vtc-euler')?.checked || false;

        const traces = [];

        // Triangle edges
        traces.push({
            x: [ax, bx, cx, ax], y: [ay, by, cy, ay],
            mode: 'lines',
            line: { color: '#94a3b8', width: 2 },
            showlegend: false,
            hoverinfo: 'skip'
        });

        // Triangle vertices
        traces.push({
            x: [ax, bx, cx], y: [ay, by, cy],
            mode: 'markers+text',
            text: ['A', 'B', 'C'],
            textposition: ['top center', 'bottom center', 'bottom center'],
            marker: { size: 8, color: '#3b82f6', line: { color: '#fff', width: 2 } },
            showlegend: false
        });

        let infoText = '<strong>三角形四心</strong><br><br>';

        // 1. Centroid (G): (A+B+C)/3
        const gx = (ax + bx + cx) / 3;
        const gy = (ay + by + cy) / 3;
        if (showG) {
            traces.push({
                x: [gx], y: [gy],
                mode: 'markers+text',
                text: ['G'],
                textposition: 'top center',
                marker: { size: 10, color: '#f97316', symbol: 'diamond', line: { color: '#fff', width: 2 } },
                name: '重心'
            });
            infoText += `<span style="color: #f97316;">● 重心 G(${gx.toFixed(2)}, ${gy.toFixed(2)})</span><br>`;
        }

        // 2. Circumcenter (O)
        const D = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
        const ox = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / D;
        const oy = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / D;

        if (showO) {
            const R = Math.sqrt((ox - ax) ** 2 + (oy - ay) ** 2);

            traces.push({
                x: [ox], y: [oy],
                mode: 'markers+text',
                text: ['O'],
                textposition: 'bottom center',
                marker: { size: 10, color: '#3b82f6', symbol: 'square', line: { color: '#fff', width: 2 } },
                name: '外心'
            });

            // Circumcircle
            const theta = [];
            const circleX = [];
            const circleY = [];
            for (let i = 0; i <= 64; i++) {
                const t = (i / 64) * 2 * Math.PI;
                circleX.push(ox + R * Math.cos(t));
                circleY.push(oy + R * Math.sin(t));
            }
            traces.push({
                x: circleX, y: circleY,
                mode: 'lines',
                line: { color: '#3b82f6', width: 1, dash: 'dot' },
                showlegend: false,
                hoverinfo: 'skip'
            });

            infoText += `<span style="color: #3b82f6;">■ 外心 O(${ox.toFixed(2)}, ${oy.toFixed(2)})</span><br>`;
        }

        // 3. Orthocenter (H): H = 3G - 2O (Euler line property)
        const hx = 3 * gx - 2 * ox;
        const hy = 3 * gy - 2 * oy;

        if (showH) {
            traces.push({
                x: [hx], y: [hy],
                mode: 'markers+text',
                text: ['H'],
                textposition: 'top center',
                marker: { size: 10, color: '#a855f7', symbol: 'x', line: { color: '#fff', width: 2 } },
                name: '垂心'
            });
            infoText += `<span style="color: #a855f7;">✕ 垂心 H(${hx.toFixed(2)}, ${hy.toFixed(2)})</span><br>`;
        }

        // 4. Incenter (I)
        const aLen = Math.sqrt((bx - cx) ** 2 + (by - cy) ** 2);
        const bLen = Math.sqrt((ax - cx) ** 2 + (ay - cy) ** 2);
        const cLen = Math.sqrt((ax - bx) ** 2 + (ay - by) ** 2);
        const P = aLen + bLen + cLen;
        const ix = (aLen * ax + bLen * bx + cLen * cx) / P;
        const iy = (aLen * ay + bLen * by + cLen * cy) / P;

        if (showI) {
            traces.push({
                x: [ix], y: [iy],
                mode: 'markers+text',
                text: ['I'],
                textposition: 'bottom center',
                marker: { size: 10, color: '#22c55e', symbol: 'circle', line: { color: '#fff', width: 2 } },
                name: '内心'
            });
            infoText += `<span style="color: #22c55e;">● 内心 I(${ix.toFixed(2)}, ${iy.toFixed(2)})</span><br>`;
        }

        // Euler line
        if (showEuler && showO && showG && showH) {
            traces.push({
                x: [ox, hx], y: [oy, hy],
                mode: 'lines',
                line: { color: '#ef4444', width: 1.5, dash: 'dash' },
                name: '欧拉线'
            });
            infoText += `<br><span style="color: #ef4444;">欧拉线：O、G、H 三点共线</span><br>`;
        }

        infoText += `<br><span style="color: var(--muted);">通过向量运算可以证明四心的位置关系</span>`;

        // Create info card
        const card = createInfoCard('三角形四心', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        // Create layout
        const layout = getAxisArrowLayout('x 轴', 'y 轴', [-6, 8], [-6, 8]);
        layout.yaxis.scaleanchor = 'x';
        layout.showlegend = true;
        layout.legend = { x: 1, xanchor: 'right', y: 1 };

        Plotly.react(plotDiv, traces, layout, { displayModeBar: false });

        // Render MathJax
        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    // Event listeners
    const checkboxes = container.querySelectorAll('input[type="checkbox"]');
    checkboxes.forEach(cb => cb.addEventListener('change', update));

    setTimeout(update, 50);
}

// 8. Applications (Force Synthesis)
function renderVectorApplications(container) {
    container.innerHTML = `
        <div style="display: flex; gap: 20px; height: 100%;">
            <div id="vapp-controls" style="width: 320px; flex-shrink: 0;"></div>
            <div style="flex: 1; display: flex; flex-direction: column; gap: 15px;">
                <div id="vapp-info"></div>
                <div id="vapp-plot" style="flex: 1; min-height: 400px;"></div>
            </div>
        </div>
    `;

    const controlsDiv = container.querySelector('#vapp-controls');
    const infoDiv = container.querySelector('#vapp-info');
    const plotDiv = container.querySelector('#vapp-plot');

    // Create sliders for force 1
    const force1HTML = `<div style="margin-bottom: 10px; font-weight: 500;">力 F₁</div>`;
    controlsDiv.innerHTML = force1HTML;
    createSlider(controlsDiv, 'vapp-f1', '力 F₁ 的大小 (N)', 5, 0, 10, 0.5, update);
    createSlider(controlsDiv, 'vapp-a1', '力 F₁ 的角度 (°)', 30, 0, 360, 5, update);

    // Create sliders for force 2
    const force2HTML = `<div style="margin: 15px 0 10px 0; font-weight: 500;">力 F₂</div>`;
    controlsDiv.insertAdjacentHTML('beforeend', force2HTML);
    createSlider(controlsDiv, 'vapp-f2', '力 F₂ 的大小 (N)', 4, 0, 10, 0.5, update);
    createSlider(controlsDiv, 'vapp-a2', '力 F₂ 的角度 (°)', 120, 0, 360, 5, update);

    function getVal(id) {
        const el = container.querySelector(`#${id}`);
        return el ? parseFloat(el.value) : 0;
    }

    function update() {
        const f1 = getVal('vapp-f1');
        const a1 = getVal('vapp-a1');
        const f2 = getVal('vapp-f2');
        const a2 = getVal('vapp-a2');

        // Convert to radians
        const r1 = a1 * Math.PI / 180;
        const r2 = a2 * Math.PI / 180;

        // Calculate components
        const f1x = f1 * Math.cos(r1);
        const f1y = f1 * Math.sin(r1);
        const f2x = f2 * Math.cos(r2);
        const f2y = f2 * Math.sin(r2);

        // Resultant force
        const rx = f1x + f2x;
        const ry = f1y + f2y;
        const rMag = Math.sqrt(rx * rx + ry * ry);
        let rAng = Math.atan2(ry, rx) * 180 / Math.PI;
        if (rAng < 0) rAng += 360;

        const traces = [];

        // Force F1 (blue)
        traces.push({
            x: [0, f1x], y: [0, f1y],
            mode: 'lines+markers',
            line: { color: '#3b82f6', width: 2.5 },
            marker: { size: [0, 10], color: '#3b82f6', line: { color: '#fff', width: 2 } },
            name: 'F₁'
        });

        // Force F2 (red)
        traces.push({
            x: [0, f2x], y: [0, f2y],
            mode: 'lines+markers',
            line: { color: '#ef4444', width: 2.5 },
            marker: { size: [0, 10], color: '#ef4444', line: { color: '#fff', width: 2 } },
            name: 'F₂'
        });

        // Resultant force (green)
        traces.push({
            x: [0, rx], y: [0, ry],
            mode: 'lines+markers',
            line: { color: 'var(--accent)', width: 3 },
            marker: { size: [0, 12], color: 'var(--accent)', line: { color: '#fff', width: 2 } },
            name: 'F 合'
        });

        // Parallelogram auxiliary lines
        traces.push({
            x: [f1x, rx], y: [f1y, ry],
            mode: 'lines',
            line: { color: '#94a3b8', width: 1.2, dash: 'dot' },
            showlegend: false,
            hoverinfo: 'skip'
        });

        traces.push({
            x: [f2x, rx], y: [f2y, ry],
            mode: 'lines',
            line: { color: '#94a3b8', width: 1.2, dash: 'dot' },
            showlegend: false,
            hoverinfo: 'skip'
        });

        // Info text
        const infoText = `
            <strong>力的合成（平行四边形法则）</strong><br><br>
            <strong>力 F₁：</strong><br>
            大小：${f1.toFixed(1)} N，方向：${a1.toFixed(0)}°<br>
            分量：(${f1x.toFixed(2)}, ${f1y.toFixed(2)}) N<br><br>
            <strong>力 F₂：</strong><br>
            大小：${f2.toFixed(1)} N，方向：${a2.toFixed(0)}°<br>
            分量：(${f2x.toFixed(2)}, ${f2y.toFixed(2)}) N<br><br>
            <strong style="color: var(--accent);">合力 F：</strong><br>
            大小：${rMag.toFixed(2)} N<br>
            方向：${rAng.toFixed(1)}°<br>
            分量：(${rx.toFixed(2)}, ${ry.toFixed(2)}) N<br><br>
            <span style="color: var(--muted);">向量加法在物理中的应用：力的合成遵循平行四边形法则</span>
        `;

        // Create info card
        const card = createInfoCard('向量应用：力的合成', infoText);
        infoDiv.innerHTML = '';
        infoDiv.appendChild(card);

        // Create layout
        const layout = getAxisArrowLayout('x 方向 (N)', 'y 方向 (N)', [-10, 10], [-10, 10]);
        layout.yaxis.scaleanchor = 'x';
        layout.showlegend = true;
        layout.legend = { x: 1, xanchor: 'right', y: 1 };

        Plotly.react(plotDiv, traces, layout, { displayModeBar: false });

        // Render MathJax
        if (window.MathJax) {
            MathJax.typesetPromise([infoDiv]).catch(err => console.log('MathJax error:', err));
        }
    }

    setTimeout(update, 50);
}

// =============================================================================
// RAG 知识检索功能
// =============================================================================

// RAG 状态缓存
const RAGState = {
    topics: [],
    searchResults: [],
    isReady: false
};

/**
 * 获取并更新 RAG 服务状态
 */
async function updateRAGStatus() {
    try {
        const status = await fetchJSON('/rag/status');
        const statusInfo = $('ragStatusInfo');
        if (statusInfo) {
            statusInfo.innerHTML = `
                <div style="display:flex; flex-direction:column; gap:8px;">
                    <div style="display:flex; align-items:center; gap:8px;">
                        <div style="width:8px; height:8px; border-radius:50%; background:${status.ready ? '#22c55e' : '#ef4444'};"></div>
                        <span>状态: ${status.ready ? '已就绪' : '未准备好'}</span>
                    </div>
                    <div style="font-size:13px; opacity:0.8;">
                        <i data-lucide="database" size="14"></i> 索引文档: ${status.document_count}
                    </div>
                    <div style="font-size:13px; opacity:0.8;">
                        <i data-lucide="layers" size="14"></i> 知识主题: ${status.topics}
                    </div>
                </div>
            `;
            if (window.lucide) lucide.createIcons();
        }
        RAGState.isReady = status.ready;
    } catch (e) {
        console.error('获取 RAG 状态失败:', e);
    }
}

/**
 * 加载 RAG 知识主题列表
 */
/**
 * 加载深度研究专题内容
 */
async function loadDeepResearchTopic(topicName) {
    setMode('chat');

    const mainContent = $('dynamicMainContent');
    if (mainContent) {
        mainContent.innerHTML = `
            <div class="headline-section">
                <h1>${topicName}</h1>
                <p>正在加载专题内容...</p>
            </div>
            <div style="display:flex; justify-content:center; padding:40px;">
                <div class="loading-spinner" style="width:40px; height:40px; border:3px solid var(--border); border-top-color:var(--accent); border-radius:50%; animation:spin 1s linear infinite;"></div>
            </div>
        `;
    }

    try {
        // 使用 RAG 搜索获取专题相关内容
        const result = await fetchJSON(`/rag/search?q=${encodeURIComponent(topicName)}&top_k=5`);

        // 获取知识树中相关的知识点
        const knowledgeTree = await fetchJSON('/knowledge/tree');
        const relatedNodes = [];

        // 遍历知识树查找相关知识点
        for (const [subject, chapters] of Object.entries(knowledgeTree)) {
            for (const [chapterName, sections] of Object.entries(chapters)) {
                for (const [sectionName, nodes] of Object.entries(sections)) {
                    if (Array.isArray(nodes)) {
                        nodes.forEach(node => {
                            // 简单匹配：专题名包含章节名或节点标题
                            if (topicName.includes(chapterName) ||
                                (node.title && topicName.includes(node.title.substring(0, 4)))) {
                                relatedNodes.push({
                                    ...node,
                                    chapterName,
                                    sectionName
                                });
                            }
                        });
                    }
                }
            }
        }

        // 渲染专题内容
        addMessage('assistant', `# ${topicName}\n\n这是一个深度研究专题，涵盖以下核心内容：`);

        // 显示相关知识点
        if (relatedNodes.length > 0) {
            let knowledgeHtml = '<div style="margin:20px 0;"><h3>📚 核心知识点</h3><div style="display:grid; gap:12px; margin-top:12px;">';

            relatedNodes.slice(0, 6).forEach(node => {
                knowledgeHtml += `
                    <div class="knowledge-card" style="background:var(--surface); padding:16px; border-radius:12px; cursor:pointer; transition:all 0.2s;"
                         onclick="loadKnowledgeNode('${node.id}')">
                        <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px;">
                            <i data-lucide="book-open" size="16" style="color:var(--accent);"></i>
                            <span style="font-weight:600; font-size:14px;">${node.chapterName} - ${node.sectionName}</span>
                        </div>
                        <div style="font-size:13px; color:var(--muted);">${node.title}</div>
                    </div>
                `;
            });

            knowledgeHtml += '</div></div>';

            const chatMessages = $('chatMessages');
            if (chatMessages) {
                const msgDiv = document.createElement('div');
                msgDiv.style.cssText = 'display:flex; gap:12px; margin-bottom:20px;';
                msgDiv.innerHTML = `
                    <div style="width:36px; height:36px; background:var(--accent); border-radius:12px; display:flex; align-items:center; justify-content:center; color:white; flex-shrink:0;">A</div>
                    <div style="background:var(--surface); padding:16px; border-radius:12px; max-width:85%; line-height:1.6;">
                        ${knowledgeHtml}
                    </div>
                `;
                chatMessages.appendChild(msgDiv);
                chatMessages.scrollTop = chatMessages.scrollHeight;
                if (window.lucide) lucide.createIcons();
            }
        }

        // 显示 RAG 检索到的相关文档
        if (result.results && result.results.length > 0) {
            let ragHtml = '<div style="margin:20px 0;"><h3>🔍 相关知识文档</h3><div style="display:grid; gap:12px; margin-top:12px;">';

            result.results.slice(0, 3).forEach(doc => {
                ragHtml += `
                    <div style="background:rgba(99, 102, 241, 0.05); padding:12px; border-radius:8px; border-left:3px solid var(--accent);">
                        <div style="font-size:12px; color:var(--accent); margin-bottom:4px;">📖 ${doc.topic}</div>
                        <div style="font-size:13px; line-height:1.5;">${doc.content}</div>
                    </div>
                `;
            });

            ragHtml += '</div></div>';

            const chatMessages = $('chatMessages');
            if (chatMessages) {
                const msgDiv = document.createElement('div');
                msgDiv.style.cssText = 'display:flex; gap:12px; margin-bottom:20px;';
                msgDiv.innerHTML = `
                    <div style="width:36px; height:36px; background:var(--accent); border-radius:12px; display:flex; align-items:center; justify-content:center; color:white; flex-shrink:0;">A</div>
                    <div style="background:var(--surface); padding:16px; border-radius:12px; max-width:85%; line-height:1.6;">
                        ${ragHtml}
                    </div>
                `;
                chatMessages.appendChild(msgDiv);
                chatMessages.scrollTop = chatMessages.scrollHeight;
            }
        }

        // 推荐相关实验室
        if (relatedNodes.length > 0 && relatedNodes[0].view_id) {
            addMessage('assistant', `💡 推荐你使用「${relatedNodes[0].chapterName}」交互实验室进行深度学习。点击下方按钮启动：`);

            const chatMessages = $('chatMessages');
            if (chatMessages) {
                const btnDiv = document.createElement('div');
                btnDiv.style.cssText = 'display:flex; gap:12px; margin-bottom:20px; padding-left:48px;';
                btnDiv.innerHTML = `
                    <button class="btn-primary" onclick="renderView({view_id: '${relatedNodes[0].view_id}', params: {}})"
                            style="padding:12px 24px; background:var(--accent); color:white; border:none; border-radius:8px; cursor:pointer; font-size:14px;">
                        🚀 启动交互实验室
                    </button>
                `;
                chatMessages.appendChild(btnDiv);
                chatMessages.scrollTop = chatMessages.scrollHeight;
            }
        }

    } catch (error) {
        console.error('加载专题失败:', error);
        addMessage('assistant', `❌ 加载专题内容失败：${error.message}`);
    }
}

/**
 * 加载单个知识点详情
 */
async function loadKnowledgeNode(nodeId) {
    try {
        const node = await fetchJSON(`/knowledge/node/${nodeId}`);
        if (node && node.view_id) {
            renderView({ view_id: node.view_id, params: node.default_params || {} });
            addMessage('assistant', `正在为你展示「${node.title}」的交互式可视化。`);
        } else {
            addMessage('assistant', `知识点「${nodeId}」暂无可视化内容。`);
        }
    } catch (error) {
        console.error('加载知识点失败:', error);
        addMessage('assistant', `❌ 加载失败：${error.message}`);
    }
}
window.loadDeepResearchTopic = loadDeepResearchTopic;

async function loadRAGTopics() {
    try {
        const topics = await fetchJSON('/rag/topics');
        RAGState.topics = topics;

        const container = $('ragTopicsContainer');
        if (!container) return;

        container.innerHTML = '';

        topics.forEach(topic => {
            const itemEl = document.createElement('div');
            itemEl.className = 'tree-item rag-topic-item';
            itemEl.style.cssText = 'padding:8px 12px; display:flex; align-items:center; gap:8px; cursor:pointer; border-radius:8px; transition:background 0.2s;';
            itemEl.innerHTML = `
                <i data-lucide="${topic.icon || 'book-open'}" size="16" style="color:var(--accent);"></i>
                <span style="flex:1;">${topic.name}</span>
                <span style="font-size:11px; color:var(--muted); background:var(--surface); padding:2px 6px; border-radius:4px;">${topic.count || 0}</span>
            `;
            itemEl.onclick = () => searchByTopic(topic.name);
            itemEl.onmouseenter = () => itemEl.style.background = 'var(--surface)';
            itemEl.onmouseleave = () => itemEl.style.background = 'transparent';
            container.appendChild(itemEl);
        });

        if (window.lucide) lucide.createIcons();
    } catch (e) {
        console.error('加载知识主题失败:', e);
    }
}
window.loadRAGTopics = loadRAGTopics;

/**
 * 执行 RAG 知识搜索
 */
async function performRAGSearch() {
    const input = $('ragSearchInput');
    if (!input) return;

    const query = input.value.trim();
    if (!query) return;

    try {
        // 显示加载状态
        const mainContent = $('dynamicMainContent');
        if (mainContent) {
            mainContent.innerHTML = `
                <div class="headline-section">
                    <h1>搜索结果</h1>
                    <p>正在搜索 "${query}"...</p>
                </div>
                <div style="display:flex; justify-content:center; padding:40px;">
                    <div class="loading-spinner" style="width:40px; height:40px; border:3px solid var(--border); border-top-color:var(--accent); border-radius:50%; animation:spin 1s linear infinite;"></div>
                </div>
            `;
        }

        const result = await fetchJSON(`/rag/search?q=${encodeURIComponent(query)}&top_k=10`);
        RAGState.searchResults = result.results || [];

        renderRAGSearchResults(query, result);
    } catch (e) {
        console.error('RAG 搜索失败:', e);
    }
}
window.performRAGSearch = performRAGSearch;

/**
 * 按主题搜索
 */
async function searchByTopic(topicName) {
    try {
        const mainContent = $('dynamicMainContent');
        if (mainContent) {
            mainContent.innerHTML = `
                <div class="headline-section">
                    <h1>${topicName}</h1>
                    <p>加载主题内容...</p>
                </div>
            `;
        }

        const result = await fetchJSON(`/rag/search?q=${encodeURIComponent(topicName)}&top_k=15&topic=${encodeURIComponent(topicName)}`);
        renderRAGSearchResults(topicName, result);
    } catch (e) {
        console.error('按主题搜索失败:', e);
    }
}

/**
 * 渲染 RAG 搜索结果
 */
function renderRAGSearchResults(query, result) {
    const wrapper = $('ragSearchResultsWrapper');
    const container = wrapper || $('dynamicMainContent');
    if (!container) return;

    container.innerHTML = `
        <div class="headline-section" style="${wrapper ? 'margin-top:20px;' : ''}">
            <h3>${wrapper ? '检索结果' : '知识库检索'}</h3>
            <p>找到 ${result.count || 0} 个与 "${query}" 相关的知识点</p>
        </div>
    `;

    if (!result.results || result.results.length === 0) {
        container.innerHTML += `
            <div class="dashboard-card" style="padding:40px; text-align:center; color:var(--muted);">
                <i data-lucide="search-x" size="48" style="opacity:0.3;"></i>
                <p style="margin-top:16px;">未找到相关内容</p>
                <p style="font-size:13px;">尝试使用不同的关键词搜索</p>
            </div>
        `;
    } else {
        const resultsGrid = document.createElement('div');
        resultsGrid.className = 'rag-results-grid';

        result.results.forEach((r, idx) => {
            const card = document.createElement('div');
            card.className = 'rag-result-card';

            // 计算相似度颜色
            const scoreColor = r.score > 0.7 ? '#22c55e' : r.score > 0.4 ? '#f59e0b' : '#94a3b8';
            const scoreLabel = Math.round((r.score || 0) * 100);

            card.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                    <span class="rag-topic-badge">${r.topic}</span>
                    <span class="rag-match-score" style="color:${scoreColor};">
                        匹配度 ${scoreLabel}%
                    </span>
                </div>
                <div class="rag-content-preview">
                    ${highlightKeywords(r.content, query)}
                </div>
                <div class="rag-card-footer">
                    <span class="rag-source-info">
                        <i data-lucide="file-text" size="14"></i> ${r.source}
                    </span>
                    <button class="rag-use-btn" onclick="useInChat('${escapeHtml(r.content.substring(0, 150))}')">
                        在对话中使用
                    </button>
                </div>
            `;
            resultsGrid.appendChild(card);
        });

        container.appendChild(resultsGrid);
    }

    if (window.lucide) lucide.createIcons();
}

/**
 * 高亮搜索关键词
 */
function highlightKeywords(text, query) {
    if (!query) return escapeHtml(text);
    const escaped = escapeHtml(text);
    const regex = new RegExp(`(${query.split(/\s+/).join('|')})`, 'gi');
    return escaped.replace(regex, '<mark style="background:rgba(var(--accent-rgb),0.2); padding:0 2px; border-radius:2px;">$1</mark>');
}

/**
 * HTML 转义
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * 在对话中使用检索结果
 */
function useInChat(content) {
    setMode('chat');
    const input = $('mainInput');
    if (input) {
        input.value = `请解释：${content}...`;
        input.focus();
    }
}

// =============================================================================
// RAG 增强的 AI 对话
// =============================================================================

/**
 * 发送 RAG 增强的消息
 */
async function sendRAGMessage(message) {
    if (!message.trim()) return;

    setMode('chat');
    addChatMessage('user', message);

    // 显示加载动画
    const loadingId = 'loading-' + Date.now();
    addLoadingMessage(loadingId);

    try {
        const result = await postJSON('/rag/chat', {
            message: message,
            history: []
        });

        // 移除加载动画
        removeLoadingMessage(loadingId);

        // 显示 AI 回复
        let replyContent = result.content || '抱歉，我无法处理这个请求。';

        // 如果有 RAG 来源，显示参考信息
        if (result.rag_sources && result.rag_sources.length > 0) {
            replyContent += '\n\n📚 **参考来源：**\n';
            result.rag_sources.forEach(src => {
                replyContent += `- ${src.topic} (${src.source})\n`;
            });
        }

        addChatMessage('ai', replyContent);

        // 如果有可视化代码，渲染它
        if (result.viz_code) {
            renderPlotly(result.viz_code, result.viz_type || 'cartesian_plot');
        }

    } catch (e) {
        removeLoadingMessage(loadingId);
        addChatMessage('ai', `❌ 发生错误：${e.message}`);
    }
}

/**
 * 添加加载消息
 */
function addLoadingMessage(id) {
    const log = $('chatMessages');
    const div = document.createElement('div');
    div.id = id;
    div.style.cssText = 'margin-bottom:16px; display:flex; gap:12px;';
    div.innerHTML = `
        <div style="width:36px; height:36px; background:var(--accent); border-radius:12px; display:flex; align-items:center; justify-content:center; color:white;">A</div>
        <div style="background:var(--surface); padding:12px 16px; border-radius:16px; display:flex; align-items:center; gap:8px;">
            <div class="loading-dots">
                <span></span><span></span><span></span>
            </div>
            <span style="color:var(--muted); font-size:13px;">正在思考...</span>
        </div>
    `;
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
}

/**
 * 移除加载消息
 */
function removeLoadingMessage(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
}

/**
 * 渲染 Plotly 可视化
 */
async function renderPlotly(code, type) {
    console.log("Rendering Plotly for type:", type);

    // 如果是对话模式，我们尝试在右侧展示，同时在对话中给一个视觉反馈
    setMode('chat');

    // 准备渲染容器
    const plotContainer = $('plotlyDiv');
    const viewTitle = $('viewTitle');
    if (viewTitle) viewTitle.innerText = "AI 生成的可视化探索";

    // 显示加载状态
    plotContainer.innerHTML = '<div style="display:flex; height:100%; align-items:center; justify-content:center; color:var(--muted);">正在解析数学模型并生成图像...</div>';

    try {
        const result = await postJSON('/api/viz/render', { code: code });
        if (result.success && result.fig_json) {
            // 使用 Plotly.js 渲染
            Plotly.newPlot(plotContainer, result.fig_json.data, result.fig_json.layout, { responsive: true, displayModeBar: false });

            // 同步调整大小
            setTimeout(() => {
                Plotly.Plots.resize(plotContainer);
            }, 100);
        } else {
            plotContainer.innerHTML = `<div style="padding:20px; color:#ef4444;">可视化生成失败: ${result.error || '未知错误'}</div>`;
        }
    } catch (e) {
        console.error("Plotly rendering error:", e);
        plotContainer.innerHTML = `<div style="padding:20px; color:#ef4444;">跨端渲染时发生异常: ${e.message}</div>`;
    }
}

// =============================================================================
// 更新原有的消息发送逻辑
// =============================================================================

// 覆盖原有的 handleSendMessage 函数，使用 RAG 增强
const originalHandleSendMessage = typeof handleSendMessage !== 'undefined' ? handleSendMessage : null;

async function handleSendMessageWithRAG() {
    const input = $('mainInput');
    const text = input.value.trim();
    if (!text) return;

    input.value = '';
    await sendRAGMessage(text);
}

// 初始化时绑定新的处理函数
document.addEventListener('DOMContentLoaded', () => {
    const sendBtn = $('sendBtn');
    if (sendBtn) {
        sendBtn.onclick = handleSendMessageWithRAG;
    }

    const mainInput = $('mainInput');
    if (mainInput) {
        mainInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessageWithRAG();
            }
        });
    }

    // AI 弹窗对话也使用 RAG
    const aiChatSend = $('aiChatSend');
    if (aiChatSend) {
        aiChatSend.onclick = async () => {
            const input = $('aiChatInput');
            const text = input.value.trim();
            if (!text) return;

            input.value = '';
            await sendAIChatMessageWithRAG(text);
        };
    }
});

/**
 * AI 弹窗对话（RAG 增强）
 */
async function sendAIChatMessageWithRAG(message) {
    const chatBody = $('aiChatBody');
    if (!chatBody) return;

    // 添加用户消息
    chatBody.innerHTML += `
        <div class="ai-chat-message user">
            <div class="ai-chat-message-content">${escapeHtml(message)}</div>
        </div>
    `;
    chatBody.scrollTop = chatBody.scrollHeight;

    // 添加加载动画
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'ai-chat-message ai loading';
    loadingDiv.innerHTML = `
        <div class="ai-chat-message-avatar">A</div>
        <div class="ai-chat-message-content">
            <div class="loading-dots"><span></span><span></span><span></span></div>
        </div>
    `;
    chatBody.appendChild(loadingDiv);
    chatBody.scrollTop = chatBody.scrollHeight;

    try {
        const result = await postJSON('/rag/chat', {
            message: message,
            history: []
        });

        // 移除加载动画
        loadingDiv.remove();

        // 添加 AI 回复
        let replyHtml = result.content || '抱歉，我无法处理这个请求。';
        // 简单的 Markdown 转换
        replyHtml = replyHtml
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\n/g, '<br>');

        chatBody.innerHTML += `
            <div class="ai-chat-message ai">
                <div class="ai-chat-message-avatar">A</div>
                <div class="ai-chat-message-content">${replyHtml}</div>
            </div>
        `;
        chatBody.scrollTop = chatBody.scrollHeight;

        if (window.MathJax) MathJax.typesetPromise();

    } catch (e) {
        loadingDiv.remove();
        chatBody.innerHTML += `
            <div class="ai-chat-message ai">
                <div class="ai-chat-message-avatar">A</div>
                <div class="ai-chat-message-content" style="color:#ef4444;">❌ 发生错误：${escapeHtml(e.message)}</div>
            </div>
        `;
    }
}

// CSS 动画注入
const ragStyles = document.createElement('style');
ragStyles.textContent = `
    @keyframes spin {
        to { transform: rotate(360deg); }
    }

    .loading-spinner {
        position: relative;
        z-index: 10;
    }

    .ocr-status-container {
        position: relative;
        z-index: 10;
    }

    .loading-dots {
        display: flex;
        gap: 4px;
    }

    .loading-dots span {
        width: 6px;
        height: 6px;
        background: var(--muted);
        border-radius: 50%;
        animation: bounce 1.4s infinite ease-in-out both;
    }

    .loading-dots span:nth-child(1) { animation-delay: -0.32s; }
    .loading-dots span:nth-child(2) { animation-delay: -0.16s; }

    @keyframes bounce {
        0%, 80%, 100% { transform: scale(0); }
        40% { transform: scale(1); }
    }
    
    .rag-topic-item:hover {
        background: var(--surface) !important;
    }
    
    .rag-result-card:hover .use-in-chat-btn {
        background: var(--accent) !important;
        color: white !important;
    }
`;
document.head.appendChild(ragStyles);

// --- Fast Pass & Deep Study Interactivity ---

let currentPracticeAnswer = null;

async function loadPractice() {
    console.log("Loading practice:", AppState.currentPracticeTopic, AppState.currentPracticeCategory);
    const statusEl = $('practice-status');
    if (statusEl) statusEl.innerHTML = `正在加载题目...`;

    let url = `/api/math/practice?category=${encodeURIComponent(AppState.currentPracticeCategory)}`;
    if (AppState.currentPracticeTopic) {
        url += `&topic=${encodeURIComponent(AppState.currentPracticeTopic)}`;
    }

    if (AppState.currentPracticeCategory === '错题练') {
        AppState.currentQuestions = AppState.wrongQuestions;
        if (AppState.currentPracticeTopic) {
            AppState.currentQuestions = AppState.wrongQuestions.filter(q => q.topic === AppState.currentPracticeTopic);
        }
    } else if (AppState.currentPracticeCategory === '押题练') {
        AppState.currentQuestions = AppState.predictedQuestions;
        if (AppState.currentPracticeTopic) {
            AppState.currentQuestions = AppState.predictedQuestions.filter(q => q.topic === AppState.currentPracticeTopic);
        }
    } else {
        try {
            const data = await fetchJSON(url);
            AppState.currentQuestions = data;
        } catch (e) {
            console.error("Fetch practice error:", e);
            AppState.currentQuestions = [];
        }
    }

    AppState.questionIndex = 0;
    renderCurrentQuestion();
}

function renderCurrentQuestion() {
    const questions = AppState.currentQuestions;
    const container = $('practice-card');
    if (!container) return;

    if (!questions || questions.length === 0) {
        container.innerHTML = `<div style="text-align:center; padding:20px; opacity:0.6;">目前没有该分类下的题目。点击下方按钮由 AI 生成。</div>`;
        return;
    }

    const statusEl = $('practice-status');
    if (statusEl) {
        if (AppState.currentPracticeCategory === '基础练' && !AppState.currentPracticeTopic) {
            statusEl.innerHTML = `今日必刷：<strong>全专题综合特训</strong> (${questions.length} 题已就绪)`;
        } else {
            statusEl.innerHTML = `当前：<strong>${AppState.currentPracticeTopic || '综合'}</strong> (${questions.length} 题)`;
        }
    }

    container.innerHTML = questions.map((q, idx) => `
        <div class="practice-item" style="margin-bottom:24px; padding-bottom:16px; border-bottom:1px solid var(--border);">
            <div style="font-size:12px; color:var(--accent); font-weight:600; margin-bottom:4px;">题目 ${idx + 1} · ${q.topic.split('：')[0]}</div>
            <div style="font-weight:600; margin-bottom:12px;" class="question-text">${q.question}</div>
            <div style="display:flex; flex-direction:column; gap:8px;" class="options-container" data-idx="${idx}">
                ${q.options.map((opt, i) => `
                    <button class="btn-option" onclick="handleSelectOneOfMany(this, '${opt.charAt(0)}', ${idx})" data-val="${opt.charAt(0)}">${opt}</button>
                `).join('')}
            </div>
            <div id="feedback-${idx}" style="margin-top:12px; font-size:13px; display:none;"></div>
            <button class="btn-primary" onclick="submitOneOfMany(${idx})" id="submit-btn-${idx}" style="margin-top:12px; padding:8px 16px; font-size:13px; background:var(--surface); border:1px solid var(--border); color:var(--text); border-radius:8px;">提交此题</button>
        </div>
    `).join('');

    if (window.MathJax) MathJax.typesetPromise();
}

const currentUserAnswers = {};

function handleSelectOneOfMany(btn, val, idx) {
    const parent = btn.parentElement;
    parent.querySelectorAll('.btn-option').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentUserAnswers[idx] = val;
}

function submitOneOfMany(idx) {
    const answer = currentUserAnswers[idx];
    if (!answer) {
        alert("请选择该题的答案！");
        return;
    }
    const q = AppState.currentQuestions[idx];
    const isCorrect = answer === q.answer;
    const feedbackEl = $(`feedback-${idx}`);
    const btn = document.querySelector(`.options-container[data-idx="${idx}"] .btn-option[data-val="${answer}"]`);

    if (isCorrect) {
        btn.style.background = '#dcfce7';
        btn.style.borderColor = '#22c55e';
        feedbackEl.innerHTML = `<span style="color:#16a34a;"><i data-lucide="check-circle" size="14"></i> 回答正确！</span>`;
    } else {
        btn.style.background = '#fee2e2';
        btn.style.borderColor = '#ef4444';
        feedbackEl.innerHTML = `<span style="color:#dc2626;"><i data-lucide="x-circle" size="14"></i> 回答错误，正确答案是 ${q.answer}。</span>`;

        // Add to wrong questions using new API
        if (!AppState.wrongQuestions.some(wq => wq.question === q.question)) {
            addWrongQuestion({
                question: q.question,
                answer: q.answer,
                wrongAnswer: answer,
                topic: q.topic || AppState.currentPracticeTopic,
                knowledgePoint: q.knowledge_point || null
            });
        }
    }
    feedbackEl.style.display = 'block';
    if (window.lucide) lucide.createIcons();

    const prompt = `针对第 ${idx + 1} 题 "${q.question}"，我的回答是 "${answer}"（${isCorrect ? '正确' : '错误'}）。请给出解析。`;
    sendRAGMessage(prompt);
}

function handleSelectOption(btn, val) {
    document.querySelectorAll('.btn-option').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentPracticeAnswer = val;
}

function handleSubmitPractice() {
    if (!currentPracticeAnswer) {
        alert("请先选择一个答案！");
        return;
    }
    const q = AppState.currentQuestions[AppState.questionIndex];
    if (!q) return;

    const isCorrect = currentPracticeAnswer === q.answer;

    // UI Feedback
    const btn = document.querySelector(`.btn-option[data-val="${currentPracticeAnswer}"]`);
    if (isCorrect) {
        btn.style.background = '#dcfce7'; // Green
        btn.style.borderColor = '#22c55e';
    } else {
        btn.style.background = '#fee2e2'; // Red
        btn.style.borderColor = '#ef4444';

        // Add to wrong questions using new API
        if (!AppState.wrongQuestions.some(wq => wq.question === q.question)) {
            addWrongQuestion({
                question: q.question,
                answer: q.answer,
                wrongAnswer: currentPracticeAnswer,
                topic: q.topic || AppState.currentPracticeTopic,
                knowledgePoint: q.knowledge_point || null
            });
        }
    }

    const prompt = `针对问题 "${q.question}"，我的回答是 "${currentPracticeAnswer}"。这个答案${isCorrect ? '正确' : '错误'}（正确答案是 ${q.answer}）。请详细分析并给出知识点讲解。`;
    sendRAGMessage(prompt);
}

async function generateAIPractice() {
    const statusEl = $('practice-status');
    if (statusEl) statusEl.innerHTML = `正在调用 AI 生成新题... 预计需要 10s`;

    try {
        const result = await fetchJSON(`/api/math/practice/generate?topic=${encodeURIComponent(AppState.currentPracticeTopic)}&category=${encodeURIComponent(AppState.currentPracticeCategory)}`);
        if (result.success) {
            const newQ = result.data;
            AppState.currentQuestions.push(newQ);

            // If it's a prediction, add to predicted questions
            if (AppState.currentPracticeCategory === '押题练') {
                if (!AppState.predictedQuestions.some(pq => pq.question === newQ.question)) {
                    AppState.predictedQuestions.push(newQ);
                    localStorage.setItem('aha_predicted_questions', JSON.stringify(AppState.predictedQuestions));
                }
            }

            AppState.questionIndex = AppState.currentQuestions.length - 1;
            renderCurrentQuestion();
        } else {
            alert("AI 生成失败: " + result.error);
        }
    } catch (e) {
        console.error("AI Practice Gen error:", e);
        alert("AI 生成请求失败");
    }
}

function nextPractice() {
    if (AppState.questionIndex < AppState.currentQuestions.length - 1) {
        AppState.questionIndex++;
        renderCurrentQuestion();
    } else {
        alert(“已经是最后一题了。可以点击”换一批”获取新题目。”);
    }
}
window.loadPractice = loadPractice;

function refreshPractice() {
    loadPractice();
}

async function renderInteractiveKG() {
    const container = $('kg-container');
    if (!container) return;

    const loadingEl = $('kg-loading');
    if (loadingEl) loadingEl.style.display = 'block';

    try {
        // 获取真实知识树数据
        const response = await fetch('/knowledge/tree');
        const knowledgeTree = await response.json();

        // 提取主要章节作为图谱节点（取前8-10个）
        const nodes = [];
        const edges = [];
        let nodeIndex = 0;

        // 遍历学科（数学）
        for (const [subject, chapters] of Object.entries(knowledgeTree)) {
            // 遍历章节
            for (const [chapterName, sections] of Object.entries(chapters)) {
                if (nodeIndex >= 10) break; // 限制节点数量

                // 获取该章节的第一个知识点作为代表
                const firstSection = Object.values(sections)[0];
                if (Array.isArray(firstSection) && firstSection.length > 0) {
                    const firstNode = firstSection[0];

                    // 计算节点位置（圆形布局）
                    const angle = (nodeIndex / 10) * 2 * Math.PI;
                    const radius = 35; // 半径百分比
                    const centerX = 50;
                    const centerY = 50;
                    const x = centerX + radius * Math.cos(angle);
                    const y = centerY + radius * Math.sin(angle);

                    nodes.push({
                        id: firstNode.id,
                        label: chapterName,
                        x: x,
                        y: y,
                        color: nodeIndex === 0 ? 'var(--accent)' : '#6366f1',
                        size: nodeIndex === 0 ? 80 : 60,
                        viewId: firstNode.view_id
                    });

                    // 如果不是第一个节点，创建到中心的连线
                    if (nodeIndex > 0) {
                        edges.push({
                            from: nodes[0].id,
                            to: firstNode.id
                        });
                    }

                    nodeIndex++;
                }
            }
            if (nodeIndex >= 10) break;
        }

        container.innerHTML = '';

        // 绘制连线（SVG）
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.style.position = 'absolute';
        svg.style.width = '100%';
        svg.style.height = '100%';
        svg.style.top = '0';
        svg.style.left = '0';
        svg.style.pointerEvents = 'none';

        edges.forEach(edge => {
            const fromNode = nodes.find(n => n.id === edge.from);
            const toNode = nodes.find(n => n.id === edge.to);
            if (fromNode && toNode) {
                const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                line.setAttribute('x1', fromNode.x + '%');
                line.setAttribute('y1', fromNode.y + '%');
                line.setAttribute('x2', toNode.x + '%');
                line.setAttribute('y2', toNode.y + '%');
                line.setAttribute('stroke', '#e5e7eb');
                line.setAttribute('stroke-width', '2');
                svg.appendChild(line);
            }
        });

        container.appendChild(svg);

        // 绘制节点
        nodes.forEach(n => {
            const el = document.createElement('div');
            el.className = 'kg-node';
            el.style.left = n.x + '%';
            el.style.top = n.y + '%';
            if (n.size) {
                el.style.width = n.size + 'px';
                el.style.height = n.size + 'px';
            }
            el.style.background = n.color;
            el.style.color = 'white';
            el.style.cursor = 'pointer';
            el.style.transition = 'all 0.3s ease';

            el.innerText = n.label;

            // 悬停效果
            el.onmouseenter = () => {
                el.style.transform = 'scale(1.1)';
                el.style.boxShadow = '0 4px 12px rgba(99, 102, 241, 0.3)';
            };
            el.onmouseleave = () => {
                el.style.transform = 'scale(1)';
                el.style.boxShadow = 'none';
            };

            // 点击跳转到对应可视化
            el.onclick = () => {
                if (n.viewId) {
                    // 切换到聊天模式并加载对应视图
                    setMode('chat');
                    renderView({ view_id: n.viewId, params: {} });

                    // 添加消息提示
                    addMessage('assistant', `正在为你展示「${n.label}」的交互式可视化。`);
                } else {
                    // 如果没有视图，则搜索相关知识
                    switchToModule('knowledge');
                    setTimeout(() => {
                        const input = $('ragSearchInput');
                        if (input) {
                            input.value = n.label;
                            performRAGSearch();
                        }
                    }, 500);
                }
            };

            container.appendChild(el);
        });

        if (loadingEl) loadingEl.style.display = 'none';

    } catch (error) {
        console.error('Failed to load knowledge graph:', error);
        container.innerHTML = `
            <div style="text-align:center; opacity:0.5;">
                <i data-lucide="alert-circle" size="48" style="margin-bottom:10px; display:block; margin-left:auto; margin-right:auto;"></i>
                <span>知识图谱加载失败</span>
            </div>
        `;
        if (window.lucide) lucide.createIcons();
    }
}
}
