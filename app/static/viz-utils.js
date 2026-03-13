/**
 * 茅塞顿开 - 可视化工具函数库
 * 统一的 Plotly 样式、控制器生成、标注工具
 *
 * 设计原则：
 * 1. 与 Liquid Glass 风格一致
 * 2. 教学级可视化标准
 * 3. 可复用、可扩展
 */

'use strict';

// ═══════════════════════════════════════════════════════════
// 1. Plotly 基础布局模板
// ═══════════════════════════════════════════════════════════

/**
 * 获取基础 Plotly Layout 配置
 * @param {Object} overrides - 覆盖默认配置的选项
 * @returns {Object} Plotly layout 对象
 */
function getBaseLayout(overrides = {}) {
    const base = {
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        font: {
            family: 'var(--font-family), Inter, system-ui, sans-serif',
            size: 13,
            color: getComputedStyle(document.documentElement).getPropertyValue('--text').trim() || '#121212'
        },
        margin: { l: 50, r: 30, t: 40, b: 50 },
        xaxis: {
            showgrid: true,
            gridcolor: 'rgba(150,150,150,0.12)',
            gridwidth: 1,
            zeroline: true,
            zerolinecolor: 'rgba(150,150,150,0.4)',
            zerolinewidth: 1.5,
            showline: false,
            tickfont: { size: 11 },
            title: { standoff: 10 }
        },
        yaxis: {
            showgrid: true,
            gridcolor: 'rgba(150,150,150,0.12)',
            gridwidth: 1,
            zeroline: true,
            zerolinecolor: 'rgba(150,150,150,0.4)',
            zerolinewidth: 1.5,
            showline: false,
            tickfont: { size: 11 },
            title: { standoff: 10 }
        },
        showlegend: true,
        legend: {
            bgcolor: 'rgba(255,255,255,0.85)',
            bordercolor: 'rgba(150,150,150,0.2)',
            borderwidth: 1,
            font: { size: 11 },
            x: 1,
            xanchor: 'right',
            y: 1,
            yanchor: 'top'
        },
        hovermode: 'closest',
        hoverlabel: {
            bgcolor: 'rgba(255,255,255,0.95)',
            bordercolor: 'rgba(150,150,150,0.3)',
            font: { size: 12, family: 'var(--font-family)' }
        }
    };

    // 深度合并 overrides
    return deepMerge(base, overrides);
}

/**
 * 获取带箭头坐标轴的 Layout（教学级）
 * @param {Object} overrides - 覆盖选项
 * @returns {Object} Plotly layout with arrow annotations
 */
function getAxisArrowLayout(overrides = {}) {
    const base = getBaseLayout(overrides);

    // 添加箭头标注
    base.annotations = base.annotations || [];

    // X轴箭头
    base.annotations.push({
        x: 1,
        y: 0,
        xref: 'paper',
        yref: 'y',
        text: '',
        showarrow: true,
        arrowhead: 2,
        arrowsize: 1,
        arrowwidth: 1.5,
        arrowcolor: 'rgba(100,100,100,0.6)',
        ax: 20,
        ay: 0
    });

    // Y轴箭头
    base.annotations.push({
        x: 0,
        y: 1,
        xref: 'x',
        yref: 'paper',
        text: '',
        showarrow: true,
        arrowhead: 2,
        arrowsize: 1,
        arrowwidth: 1.5,
        arrowcolor: 'rgba(100,100,100,0.6)',
        ax: 0,
        ay: -20
    });

    return base;
}

/**
 * 获取主题色（从 CSS 变量读取）
 */
function getAccentColor() {
    return getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#E34B72';
}

/**
 * 获取主函数曲线样式
 */
function getMainCurveStyle() {
    return {
        mode: 'lines',
        line: {
            color: getAccentColor(),
            width: 2.5,
            shape: 'spline'
        },
        hovertemplate: 'x = %{x:.2f}<br>f(x) = %{y:.2f}<extra></extra>'
    };
}

/**
 * 获取辅助线样式
 */
function getAuxLineStyle(color = 'rgba(100,100,100,0.4)') {
    return {
        mode: 'lines',
        line: {
            color: color,
            width: 1.2,
            dash: 'dash'
        },
        showlegend: false,
        hoverinfo: 'skip'
    };
}

/**
 * 获取关键点标记样式
 */
function getKeyPointStyle(color = null) {
    return {
        mode: 'markers',
        marker: {
            size: 10,
            color: color || getAccentColor(),
            line: {
                color: 'white',
                width: 2
            }
        },
        hovertemplate: 'x = %{x:.2f}<br>y = %{y:.2f}<extra></extra>'
    };
}

// ═══════════════════════════════════════════════════════════
// 2. 控制器生成工具
// ═══════════════════════════════════════════════════════════

/**
 * 创建美化的滑块控制器
 * @param {Object} config - 配置对象
 * @returns {HTMLElement} 滑块容器元素
 */
function createSlider(config) {
    const {
        id,
        label,
        min,
        max,
        step,
        value,
        unit = '',
        onChange,
        mathLabel = null // 可选：数学公式标签（用 MathJax 渲染）
    } = config;

    const container = document.createElement('div');
    container.className = 'viz-slider-container';
    container.style.cssText = `
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-bottom: 16px;
    `;

    // 标签行
    const labelRow = document.createElement('div');
    labelRow.style.cssText = `
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 13px;
        color: var(--muted);
    `;

    const labelSpan = document.createElement('span');
    if (mathLabel) {
        labelSpan.innerHTML = `${label}: \\(${mathLabel}\\)`;
    } else {
        labelSpan.textContent = label;
    }

    const valueSpan = document.createElement('span');
    valueSpan.id = `${id}-value`;
    valueSpan.style.cssText = `
        font-weight: 600;
        color: var(--accent);
        font-size: 14px;
    `;
    valueSpan.textContent = `${value}${unit}`;

    labelRow.appendChild(labelSpan);
    labelRow.appendChild(valueSpan);

    // 滑块
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.id = id;
    slider.min = min;
    slider.max = max;
    slider.step = step;
    slider.value = value;
    slider.className = 'viz-slider';
    slider.style.cssText = `
        width: 100%;
        height: 6px;
        border-radius: 3px;
        background: linear-gradient(to right,
            var(--accent) 0%,
            var(--accent) ${((value - min) / (max - min)) * 100}%,
            rgba(150,150,150,0.2) ${((value - min) / (max - min)) * 100}%,
            rgba(150,150,150,0.2) 100%);
        outline: none;
        -webkit-appearance: none;
        cursor: pointer;
        transition: all 0.2s ease;
    `;

    // 滑块样式（thumb）
    const style = document.createElement('style');
    style.textContent = `
        .viz-slider::-webkit-slider-thumb {
            -webkit-appearance: none;
            appearance: none;
            width: 18px;
            height: 18px;
            border-radius: 50%;
            background: var(--accent);
            cursor: pointer;
            box-shadow: 0 2px 8px rgba(227, 75, 114, 0.3);
            transition: all 0.2s ease;
        }
        .viz-slider::-webkit-slider-thumb:hover {
            transform: scale(1.15);
            box-shadow: 0 3px 12px rgba(227, 75, 114, 0.5);
        }
        .viz-slider::-moz-range-thumb {
            width: 18px;
            height: 18px;
            border-radius: 50%;
            background: var(--accent);
            cursor: pointer;
            border: none;
            box-shadow: 0 2px 8px rgba(227, 75, 114, 0.3);
            transition: all 0.2s ease;
        }
        .viz-slider::-moz-range-thumb:hover {
            transform: scale(1.15);
            box-shadow: 0 3px 12px rgba(227, 75, 114, 0.5);
        }
    `;
    document.head.appendChild(style);

    // 事件监听
    slider.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        valueSpan.textContent = `${val}${unit}`;

        // 更新滑块背景渐变
        const percent = ((val - min) / (max - min)) * 100;
        slider.style.background = `linear-gradient(to right,
            var(--accent) 0%,
            var(--accent) ${percent}%,
            rgba(150,150,150,0.2) ${percent}%,
            rgba(150,150,150,0.2) 100%)`;

        if (onChange) onChange(val);
    });

    container.appendChild(labelRow);
    container.appendChild(slider);

    // 如果有数学公式，触发 MathJax 渲染
    if (mathLabel && window.MathJax) {
        setTimeout(() => MathJax.typesetPromise([container]), 0);
    }

    return container;
}

/**
 * 创建参数控制面板
 * @param {Array} sliders - 滑块配置数组
 * @returns {HTMLElement} 控制面板容器
 */
function createControlPanel(sliders) {
    const panel = document.createElement('div');
    panel.className = 'viz-control-panel';
    panel.style.cssText = `
        background: rgba(255,255,255,0.6);
        backdrop-filter: blur(10px);
        border: 1px solid rgba(150,150,150,0.15);
        border-radius: 12px;
        padding: 20px;
        margin-bottom: 20px;
    `;

    sliders.forEach(config => {
        panel.appendChild(createSlider(config));
    });

    return panel;
}

// ═══════════════════════════════════════════════════════════
// 3. 标注工具
// ═══════════════════════════════════════════════════════════

/**
 * 创建点标注
 * @param {number} x - x坐标
 * @param {number} y - y坐标
 * @param {string} text - 标注文本
 * @param {Object} options - 额外选项
 * @returns {Object} Plotly annotation 对象
 */
function annotatePoint(x, y, text, options = {}) {
    return {
        x: x,
        y: y,
        xref: 'x',
        yref: 'y',
        text: text,
        showarrow: true,
        arrowhead: 2,
        arrowsize: 1,
        arrowwidth: 1.5,
        arrowcolor: options.arrowColor || 'rgba(100,100,100,0.6)',
        ax: options.ax || 0,
        ay: options.ay || -40,
        bgcolor: options.bgcolor || 'rgba(255,255,255,0.9)',
        bordercolor: options.borderColor || 'rgba(150,150,150,0.3)',
        borderwidth: 1,
        borderpad: 4,
        font: {
            size: options.fontSize || 11,
            color: options.fontColor || '#121212'
        },
        ...options
    };
}

/**
 * 创建垂直线标注（如渐近线）
 * @param {number} x - x坐标
 * @param {string} label - 标签
 * @returns {Object} Plotly shape 对象
 */
function createVerticalLine(x, label = null) {
    const shape = {
        type: 'line',
        x0: x,
        y0: 0,
        x1: x,
        y1: 1,
        xref: 'x',
        yref: 'paper',
        line: {
            color: 'rgba(100,100,100,0.4)',
            width: 1.5,
            dash: 'dash'
        }
    };

    if (label) {
        // 返回 shape 和 annotation
        return {
            shape: shape,
            annotation: {
                x: x,
                y: 1,
                xref: 'x',
                yref: 'paper',
                text: label,
                showarrow: false,
                yanchor: 'bottom',
                font: { size: 10, color: 'rgba(100,100,100,0.7)' }
            }
        };
    }

    return { shape: shape };
}

/**
 * 创建水平线标注
 * @param {number} y - y坐标
 * @param {string} label - 标签
 * @returns {Object} Plotly shape 对象
 */
function createHorizontalLine(y, label = null) {
    const shape = {
        type: 'line',
        x0: 0,
        y0: y,
        x1: 1,
        y1: y,
        xref: 'paper',
        yref: 'y',
        line: {
            color: 'rgba(100,100,100,0.4)',
            width: 1.5,
            dash: 'dash'
        }
    };

    if (label) {
        return {
            shape: shape,
            annotation: {
                x: 1,
                y: y,
                xref: 'paper',
                yref: 'y',
                text: label,
                showarrow: false,
                xanchor: 'left',
                font: { size: 10, color: 'rgba(100,100,100,0.7)' }
            }
        };
    }

    return { shape: shape };
}

/**
 * 高亮区域（如定义域）
 * @param {number} x0 - 起始x
 * @param {number} x1 - 结束x
 * @param {string} color - 填充颜色
 * @returns {Object} Plotly shape 对象
 */
function highlightRegion(x0, x1, color = 'rgba(227, 75, 114, 0.1)') {
    return {
        type: 'rect',
        x0: x0,
        y0: 0,
        x1: x1,
        y1: 1,
        xref: 'x',
        yref: 'paper',
        fillcolor: color,
        line: { width: 0 },
        layer: 'below'
    };
}

// ═══════════════════════════════════════════════════════════
// 4. 教学引导文字
// ═══════════════════════════════════════════════════════════

/**
 * 更新教学引导文字
 * @param {HTMLElement} container - 容器元素
 * @param {string} text - 引导文字（支持HTML）
 */
function updateGuideText(container, text) {
    let guideBox = container.querySelector('.viz-guide-box');

    if (!guideBox) {
        guideBox = document.createElement('div');
        guideBox.className = 'viz-guide-box';
        guideBox.style.cssText = `
            background: rgba(227, 75, 114, 0.08);
            border-left: 3px solid var(--accent);
            border-radius: 8px;
            padding: 12px 16px;
            margin-top: 16px;
            font-size: 13px;
            line-height: 1.6;
            color: var(--text);
        `;
        container.appendChild(guideBox);
    }

    guideBox.innerHTML = text;

    // 如果包含数学公式，触发 MathJax
    if (text.includes('\\(') || text.includes('$$') && window.MathJax) {
        MathJax.typesetPromise([guideBox]);
    }
}

/**
 * 创建信息卡片
 * @param {string} title - 标题
 * @param {string} content - 内容
 * @returns {HTMLElement} 卡片元素
 */
function createInfoCard(title, content) {
    const card = document.createElement('div');
    card.className = 'viz-info-card';
    card.style.cssText = `
        background: rgba(255,255,255,0.7);
        backdrop-filter: blur(10px);
        border: 1px solid rgba(150,150,150,0.15);
        border-radius: 10px;
        padding: 16px;
        margin-top: 12px;
    `;

    const titleEl = document.createElement('div');
    titleEl.style.cssText = `
        font-weight: 600;
        font-size: 14px;
        margin-bottom: 8px;
        color: var(--text);
    `;
    titleEl.textContent = title;

    const contentEl = document.createElement('div');
    contentEl.style.cssText = `
        font-size: 13px;
        line-height: 1.6;
        color: var(--muted);
    `;
    contentEl.innerHTML = content;

    card.appendChild(titleEl);
    card.appendChild(contentEl);

    // 触发 MathJax
    if (window.MathJax) {
        setTimeout(() => MathJax.typesetPromise([card]), 0);
    }

    return card;
}

// ═══════════════════════════════════════════════════════════
// 5. 数学计算辅助函数
// ═══════════════════════════════════════════════════════════

/**
 * 生成函数数据点
 * @param {Function} fn - 函数
 * @param {number} xMin - x最小值
 * @param {number} xMax - x最大值
 * @param {number} numPoints - 点数
 * @returns {Object} {x: [], y: []}
 */
function generateFunctionData(fn, xMin, xMax, numPoints = 200) {
    const x = [];
    const y = [];
    const step = (xMax - xMin) / (numPoints - 1);

    for (let i = 0; i < numPoints; i++) {
        const xVal = xMin + i * step;
        try {
            const yVal = fn(xVal);
            if (isFinite(yVal)) {
                x.push(xVal);
                y.push(yVal);
            }
        } catch (e) {
            // 跳过无效点
        }
    }

    return { x, y };
}

/**
 * 查找函数零点（简单二分法）
 * @param {Function} fn - 函数
 * @param {number} a - 区间起点
 * @param {number} b - 区间终点
 * @param {number} tolerance - 容差
 * @returns {number|null} 零点或null
 */
function findZero(fn, a, b, tolerance = 0.0001) {
    let fa = fn(a);
    let fb = fn(b);

    if (fa * fb > 0) return null; // 同号，无零点

    while (Math.abs(b - a) > tolerance) {
        const mid = (a + b) / 2;
        const fmid = fn(mid);

        if (Math.abs(fmid) < tolerance) return mid;

        if (fa * fmid < 0) {
            b = mid;
            fb = fmid;
        } else {
            a = mid;
            fa = fmid;
        }
    }

    return (a + b) / 2;
}

/**
 * 查找函数极值点（简单数值方法）
 * @param {Function} fn - 函数
 * @param {number} xMin - 搜索范围最小值
 * @param {number} xMax - 搜索范围最大值
 * @returns {Object} {max: {x, y}, min: {x, y}}
 */
function findExtrema(fn, xMin, xMax) {
    const numPoints = 1000;
    const step = (xMax - xMin) / numPoints;

    let maxPoint = { x: xMin, y: fn(xMin) };
    let minPoint = { x: xMin, y: fn(xMin) };

    for (let i = 0; i <= numPoints; i++) {
        const x = xMin + i * step;
        const y = fn(x);

        if (isFinite(y)) {
            if (y > maxPoint.y) maxPoint = { x, y };
            if (y < minPoint.y) minPoint = { x, y };
        }
    }

    return { max: maxPoint, min: minPoint };
}

// ═══════════════════════════════════════════════════════════
// 6. 工具函数
// ═══════════════════════════════════════════════════════════

/**
 * 深度合并对象
 */
function deepMerge(target, source) {
    const output = Object.assign({}, target);
    if (isObject(target) && isObject(source)) {
        Object.keys(source).forEach(key => {
            if (isObject(source[key])) {
                if (!(key in target))
                    Object.assign(output, { [key]: source[key] });
                else
                    output[key] = deepMerge(target[key], source[key]);
            } else {
                Object.assign(output, { [key]: source[key] });
            }
        });
    }
    return output;
}

function isObject(item) {
    return item && typeof item === 'object' && !Array.isArray(item);
}

/**
 * 格式化数字
 */
function formatNumber(num, decimals = 2) {
    return Number(num).toFixed(decimals);
}

// ═══════════════════════════════════════════════════════════
// 导出（如果使用模块系统）
// ═══════════════════════════════════════════════════════════

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        getBaseLayout,
        getAxisArrowLayout,
        getAccentColor,
        getMainCurveStyle,
        getAuxLineStyle,
        getKeyPointStyle,
        createSlider,
        createControlPanel,
        annotatePoint,
        createVerticalLine,
        createHorizontalLine,
        highlightRegion,
        updateGuideText,
        createInfoCard,
        generateFunctionData,
        findZero,
        findExtrema,
        formatNumber
    };
}
