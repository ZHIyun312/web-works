/**
 * pages/stats.js —— 使用统计
 *
 * 图表和数据表读的是**同一份** last7Days() 结果，
 * 这是 T16「数据表与柱状图一致」的唯一可靠做法——
 * 两处各算一遍，迟早因为一个四舍五入对不上。
 */

import { summarize, last7Days, STATUS, statusOf, isActive } from '../core/booking.js';
import { todayISO, fullDateCN, humanDuration, minutesOfTime } from '../core/date.js';
import { loadState, subscribe } from '../core/storage.js';
import { createBarChart } from '../ui/bar-chart.js';
import { toast } from '../ui/toast.js';
import { initShell } from '../ui/shell.js';

const boot = loadState();
let state = boot.state;
const shell = initShell({ page: 'stats' });

const $ = (id) => document.getElementById(id);
const els = {
  kpiCount: $('kpiCount'),
  kpiHours: $('kpiHours'),
  kpiPending: $('kpiPending'),
  kpiArea: $('kpiArea'),
  chart: $('chartCanvas'),
  chartTip: $('chartTip'),
  tableBody: $('chartTableBody'),
  tableFoot: $('chartTableFoot'),
  areaList: $('areaList'),
  seatList: $('seatList'),
  empty: $('statsEmpty'),
  chartCard: $('chartCard')
};

let chart = null;

/* ---------------- KPI ---------------- */
function renderKpis() {
  const s = summarize(state.bookings, new Date());
  els.kpiCount.innerHTML = `${s.totalCount}<span class="kpi__unit">次</span>`;
  els.kpiHours.innerHTML = `${s.totalHours}<span class="kpi__unit">小时</span>`;
  els.kpiPending.innerHTML = `${s.pendingCount}<span class="kpi__unit">条</span>`;
  els.kpiArea.textContent = s.favoriteArea;
}

/* ---------------- 区域分布 ---------------- */
function renderAreas() {
  const now = new Date();
  const active = state.bookings.filter((b) => {
    if (!isActive(b)) return false;
    const st = statusOf(b, now);
    return st === STATUS.DONE || st === STATUS.ONGOING;
  });

  const counts = {};
  active.forEach((b) => {
    counts[b.area] = (counts[b.area] || 0) + 1;
  });

  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  els.areaList.textContent = '';

  if (!entries.length) {
    els.areaList.innerHTML = '<div class="empty__desc">还没有已完成的预约</div>';
    return;
  }

  const max = entries[0][1];
  entries.forEach(([area, n]) => {
    const row = document.createElement('div');
    row.className = 'stat-list__row';

    const k = document.createElement('span');
    k.textContent = `${area} 区`;
    const v = document.createElement('b');
    v.textContent = `${n} 次`;

    const bar = document.createElement('div');
    bar.className = 'stat-bar';
    const fill = document.createElement('i');
    fill.style.width = `${Math.round((n / max) * 100)}%`;
    bar.appendChild(fill);

    row.append(k, v, bar);
    els.areaList.appendChild(row);
  });
}

/* ---------------- 常坐座位 ---------------- */
function renderSeats() {
  const now = new Date();
  const counts = {};
  state.bookings
    .filter(isActive)
    .filter((b) => {
      const st = statusOf(b, now);
      return st === STATUS.DONE || st === STATUS.ONGOING;
    })
    .forEach((b) => {
      counts[b.seatNo] = (counts[b.seatNo] || 0) + 1;
    });

  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  els.seatList.textContent = '';

  if (!entries.length) {
    els.seatList.innerHTML = '<div class="empty__desc">还没有记录</div>';
    return;
  }

  entries.forEach(([seatNo, n]) => {
    const row = document.createElement('div');
    row.className = 'stat-list__row';
    const k = document.createElement('span');
    k.textContent = seatNo;
    const v = document.createElement('b');
    v.textContent = `${n} 次`;
    row.append(k, v);
    els.seatList.appendChild(row);
  });
}

/* ---------------- 图表 + 数据表 ---------------- */
function renderChart() {
  const days = last7Days(state.bookings, new Date());

  chart?.setData(days);

  // 数据表：与图表同源，保证数字一致
  els.tableBody.textContent = '';
  let totalMin = 0;
  let totalCount = 0;

  days.forEach((d) => {
    totalMin += d.minutes;
    totalCount += d.count;

    const tr = document.createElement('tr');
    const td1 = document.createElement('td');
    td1.textContent = d.date === todayISO() ? `今天（${d.date.slice(5)}）` : d.date.slice(5);
    const td2 = document.createElement('td');
    td2.textContent = d.minutes ? `${(d.minutes / 60).toFixed(2)} 小时` : '—';
    const td3 = document.createElement('td');
    td3.textContent = `${d.count} 次`;
    tr.append(td1, td2, td3);
    els.tableBody.appendChild(tr);
  });

  els.tableFoot.textContent = '';
  const tr = document.createElement('tr');
  const td1 = document.createElement('th');
  td1.textContent = '合计';
  td1.scope = 'row';
  const td2 = document.createElement('td');
  td2.textContent = `${(totalMin / 60).toFixed(2)} 小时`;
  const td3 = document.createElement('td');
  td3.textContent = `${totalCount} 次`;
  tr.append(td1, td2, td3);
  els.tableFoot.appendChild(tr);
}

/* ---------------- 空状态 ---------------- */
function renderEmpty() {
  const hasAny = state.bookings.filter(isActive).length > 0;
  els.empty.hidden = hasAny;
  els.chartCard.hidden = !hasAny;
}

/* ---------------- 启动 ---------------- */
function main() {
  if (boot.note) {
    toast[boot.status === 'recovered' ? 'warn' : 'info'](boot.note, 6000);
  }

  chart = createBarChart(els.chart, els.chartTip);
  chart.mount();

  renderKpis();
  renderAreas();
  renderSeats();
  renderChart();
  renderEmpty();
  shell.refresh(state);

  // 每分钟刷新：待使用变使用中、使用中变已结束，KPI 都会变
  setInterval(() => {
    renderKpis();
    renderAreas();
    renderSeats();
    renderChart();
    renderEmpty();
    shell.refresh(state);
  }, 60 * 1000);

  subscribe((newValue) => {
    if (!newValue) return;
    try {
      const parsed = JSON.parse(newValue);
      if (parsed?.version === 2) {
        state = parsed;
        renderKpis();
        renderAreas();
        renderSeats();
        renderChart();
        renderEmpty();
        shell.refresh(state);
        toast.info('其他页面的改动已同步');
      }
    } catch (err) {
      /* 忽略坏数据 */
    }
  });

  window.__JY__ = {
    state: () => JSON.parse(JSON.stringify(state)),
    chartData: () => last7Days(state.bookings, new Date()),
    reset() {
      localStorage.removeItem('jingyuan.state');
      location.reload();
    }
  };
}

main();