/**
 * ui/bar-chart.js —— Canvas 柱状图
 *
 * 四个必须做对的地方：
 *
 * 1) CSS 尺寸 ≠ 画布像素。
 *    <canvas> 的 width/height 属性是「像素缓冲区」大小，CSS 的 width/height 是显示大小。
 *    只设 CSS，浏览器会把默认的 300×150 拉伸，于是文字发虚。
 *
 * 2) devicePixelRatio。
 *    在 2 倍屏上，缓冲区要乘 2，再用 ctx.scale(2,2) 把坐标系缩回逻辑像素，
 *    否则一个逻辑像素被摊到 2 个物理像素，边缘一定糊（T15）。
 *
 * 3) ResizeObserver。
 *    窗口缩放、手机旋转、侧栏展开都会改容器宽度，
 *    但 canvas 不会自己重排，必须监听容器尺寸重绘。
 *    为什么不用 window.resize：容器变了窗口没变（比如单栏变两栏）就收不到。
 *
 * 4) 颜色从 CSS 变量取。
 *    Canvas 画的是像素，不跟着 data-theme 变。主题切换后必须重读变量重绘。
 */

const PADDING = { top: 24, right: 16, bottom: 34, left: 44 };

export function createBarChart(canvas, tooltipEl) {
  const ctx = canvas.getContext('2d');
  let data = [];
  let hoverIndex = -1;
  let cssW = 0;
  let cssH = 0;
  let observer = null;

  /** 从 CSS 变量读当前主题的颜色 —— 每次重绘都读，主题一变自然就对了 */
  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    const get = (name, fallback) => (cs.getPropertyValue(name).trim() || fallback);
    return {
      ink: get('--ink', '#23282d'),
      ink3: get('--ink-3', '#8b949c'),
      line: get('--line', '#ddd6c8'),
      brand: get('--brand', '#2f5d50'),
      accent: get('--accent', '#c8834a'),
      surface: get('--surface', '#fffdf8'),
      font: get('--font-ui', 'sans-serif')
    };
  }

  /** 按 DPR 设置缓冲区，并把坐标系缩放回 CSS 像素 */
  function resizeBuffer() {
    const rect = canvas.getBoundingClientRect();
    cssW = Math.max(1, Math.round(rect.width));
    cssH = Math.max(1, Math.round(rect.height));
    const dpr = window.devicePixelRatio || 1;

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function plotArea() {
    return {
      x: PADDING.left,
      y: PADDING.top,
      w: Math.max(10, cssW - PADDING.left - PADDING.right),
      h: Math.max(10, cssH - PADDING.top - PADDING.bottom)
    };
  }

  function barRects() {
    const { x, y, w, h } = plotArea();
    const n = data.length || 1;
    const slot = w / n;
    const barW = Math.min(38, slot * 0.56);
    return data.map((d, i) => {
      const cx = x + slot * i + slot / 2;
      return {
        i,
        cx,
        barW,
        x: cx - barW / 2,
        w: barW,
        bottom: y + h,
        top: y
      };
    });
  }

  function draw() {
    if (!ctx || cssW === 0) return;
    const color = readColors();
    const { x, y, w, h } = plotArea();

    ctx.clearRect(0, 0, cssW, cssH);

    // 刻度取整小时。
    // 为什么：若把最大值直接三等分，会出现 2.7h / 1.3h 这种读不出来的刻度。
    // 先把上限向上取到整小时，再选一个整数步长，刻度就永远是 0h/1h/2h…
    const rawMax = Math.max(60, ...data.map((d) => d.minutes));
    const maxHours = Math.max(2, Math.ceil(rawMax / 60));
    const stepH = Math.max(1, Math.ceil(maxHours / 4));
    const topHours = stepH * Math.ceil(maxHours / stepH);
    const maxMinutes = topHours * 60;
    const scale = h / maxMinutes;

    ctx.font = `12px ${color.font}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let hh = 0; hh <= topHours; hh += stepH) {
      const gy = y + h - hh * 60 * scale;
      ctx.strokeStyle = color.line;
      ctx.globalAlpha = hh === 0 ? 0.9 : 0.35;
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + w, gy);
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.fillStyle = color.ink3;
      ctx.fillText(`${hh}h`, x - 8, gy);
    }

    // 柱子
    const rects = barRects();
    rects.forEach((r) => {
      const d = data[r.i];
      const value = Math.max(0, d.minutes);
      const barH = value * scale;
      const isHover = r.i === hoverIndex;

      const grad = ctx.createLinearGradient(0, r.bottom - barH, 0, r.bottom);
      grad.addColorStop(0, isHover ? color.accent : color.brand);
      grad.addColorStop(1, isHover ? color.accent : color.brand);

      ctx.fillStyle = grad;
      ctx.globalAlpha = value === 0 ? 0.18 : (isHover ? 1 : 0.86);
      const radius = Math.min(6, r.barW / 2);

      // roundRect 在老浏览器里可能没有，做一次能力判断
      if (typeof ctx.roundRect === 'function') {
        ctx.beginPath();
        ctx.roundRect(r.x, r.bottom - barH, r.barW, Math.max(barH, 2), [radius, radius, 0, 0]);
        ctx.fill();
      } else {
        ctx.fillRect(r.x, r.bottom - barH, r.barW, Math.max(barH, 2));
      }
      ctx.globalAlpha = 1;

      // 数值（只给有值的画，0 的不画，避免一排「0m」）
      if (value > 0) {
        ctx.fillStyle = color.ink;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.font = `600 12px ${color.font}`;
        ctx.fillText(`${(value / 60).toFixed(value % 60 === 0 ? 0 : 1)}h`, r.cx, r.bottom - barH - 4);
      }

      // x 轴日期
      ctx.fillStyle = color.ink3;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.font = `12px ${color.font}`;
      ctx.fillText(d.label, r.cx, y + h + 10);
    });

    ctx.textAlign = 'start';
    ctx.textBaseline = 'alphabetic';
  }

  function showTooltip(index, event) {
    if (!tooltipEl) return;
    const d = data[index];
    if (!d) {
      tooltipEl.hidden = true;
      return;
    }
    const hours = (d.minutes / 60).toFixed(2).replace(/\.?0+$/, '');
    tooltipEl.textContent = `${d.date} · ${hours || 0} 小时 · ${d.count} 次`;
    tooltipEl.hidden = false;

    const rect = canvas.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const py = event.clientY - rect.top;
    tooltipEl.style.left = `${px}px`;
    tooltipEl.style.top = `${py}px`;
  }

  function onMove(event) {
    const rect = canvas.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const rects = barRects();
    let hit = -1;
    for (const r of rects) {
      // 命中区域比柱子宽一点，鼠标不用精确对齐
      if (px >= r.cx - r.barW && px <= r.cx + r.barW) hit = r.i;
    }
    if (hit !== hoverIndex) {
      hoverIndex = hit;
      draw();
    }
    if (hit >= 0) showTooltip(hit, event);
    else if (tooltipEl) tooltipEl.hidden = true;
  }

  function onLeave() {
    hoverIndex = -1;
    if (tooltipEl) tooltipEl.hidden = true;
    draw();
  }

  function setData(next) {
    data = Array.isArray(next) ? next : [];
    draw();
  }

  function mount() {
    resizeBuffer();
    draw();
    canvas.addEventListener('mousemove', onMove);
    canvas.addEventListener('mouseleave', onLeave);

    // 容器尺寸变化 → 重新设缓冲区并重绘
    if (typeof ResizeObserver === 'function') {
      observer = new ResizeObserver(() => {
        resizeBuffer();
        draw();
      });
      observer.observe(canvas.parentElement || canvas);
    } else {
      window.addEventListener('resize', () => {
        resizeBuffer();
        draw();
      });
    }

    // 主题切换：CSS 变量变了，像素不会自己变
    window.addEventListener('jingyuan:themechange', () => {
      // 等一帧，确保 --ink 等变量已生效
      requestAnimationFrame(() => {
        draw();
      });
    });
  }

  function destroy() {
    observer?.disconnect();
    canvas.removeEventListener('mousemove', onMove);
    canvas.removeEventListener('mouseleave', onLeave);
  }

  return { mount, setData, redraw: draw, destroy };
}