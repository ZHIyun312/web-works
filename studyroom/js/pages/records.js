/**
 * pages/records.js —— 我的预约
 *
 * 三个容易做错的地方：
 *  1. 状态必须**每次渲染时按当前时间算**，不能在创建时写死（4.2 B）；
 *  2. 只有「待使用」能取消，且取消要二次确认（4.2 B）；
 *  3. 空状态要分两种：「一条都没有」和「这个筛选下没有」（4.2 B）。
 */

import {
  FILTERS, STATUS, STATUS_TEXT, statusOf, isCancelable, cancelBooking,
  groupByDate, filterBookings, summarize, isActive
} from '../core/booking.js';
import { fullDateCN, relativeDayCN, todayISO, humanDuration, minutesOfTime } from '../core/date.js';
import { loadState, saveState, subscribe } from '../core/storage.js';
import { openDialog, closeDialog, setupDialogs } from '../ui/dialog.js';
import { toast } from '../ui/toast.js';
import { initShell } from '../ui/shell.js';

const boot = loadState();
let state = boot.state;
let currentFilter = 'all';
let pendingCancelId = null;

const shell = initShell({ page: 'records' });

const $ = (id) => document.getElementById(id);
const els = {
  filters: $('statusFilters'),
  list: $('recordsList'),
  overview: $('recordsOverview'),
  empty: $('recordsEmpty'),
  emptyTitle: $('emptyTitle'),
  emptyDesc: $('emptyDesc'),
  cancelDialog: $('cancelDialog'),
  cancelBody: $('cancelBody'),
  cancelOk: $('cancelOk'),
  cancelNo: $('cancelNo')
};

/* ---------------- 筛选条 ---------------- */
function renderFilters() {
  els.filters.textContent = '';
  FILTERS.forEach((f) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'filter';
    btn.dataset.filter = f.key;
    btn.setAttribute('aria-pressed', String(f.key === currentFilter));
    btn.textContent = f.label;
    btn.addEventListener('click', () => {
      currentFilter = f.key;
      renderFilters();
      render();
    });
    els.filters.appendChild(btn);
  });
}

/* ---------------- 概览 ---------------- */
function renderOverview() {
  const s = summarize(state.bookings, new Date());
  els.overview.textContent = '';
  const parts = [
    ['预约总数', `${s.totalCount} 次`],
    ['累计时长', `${s.totalHours} 小时`],
    ['待使用', `${s.pendingCount} 条`],
    ['常去区域', s.favoriteArea]
  ];
  parts.forEach(([k, v]) => {
    const span = document.createElement('span');
    span.textContent = `${k} `;
    const b = document.createElement('b');
    b.textContent = v;
    span.appendChild(b);
    els.overview.appendChild(span);
  });
}

/* ---------------- 单条预约 ---------------- */
function renderBooking(booking, now) {
  const status = statusOf(booking, now);

  const row = document.createElement('article');
  row.className = 'booking';
  if (status === STATUS.CANCELLED) row.classList.add('booking--cancelled');
  row.dataset.id = booking.id;

  const main = document.createElement('div');
  main.className = 'booking__main';

  const title = document.createElement('div');
  title.className = 'booking__title';
  title.textContent = `${booking.seatNo} · ${booking.area} 区 · ${booking.start}–${booking.end}`;

  const meta = document.createElement('div');
  meta.className = 'booking__meta';
  const dur = humanDuration(minutesOfTime(booking.end) - minutesOfTime(booking.start));
  meta.textContent = `${dur} · ${booking.name || '未填写'} · ${booking.studentId || '学号未填'}`;

  const code = document.createElement('div');
  code.className = 'booking__code';
  code.textContent = `预约码 ${booking.code}`;

  main.append(title, meta, code);

  const side = document.createElement('div');
  side.className = 'booking__side';

  const badge = document.createElement('span');
  badge.className = `badge badge--${status}`;
  badge.textContent = STATUS_TEXT[status];

  side.appendChild(badge);

  // 只有待使用才给取消按钮；其余状态连按钮都不出现，
  // 避免用户点了才被告知「不能取消」
  if (isCancelable(booking, now)) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn--ghost';
    btn.textContent = '取消预约';
    btn.addEventListener('click', () => askCancel(booking, btn));
    side.appendChild(btn);
  }

  row.append(main, side);
  return row;
}

/* ---------------- 主渲染 ---------------- */
function render() {
  const now = new Date();
  const all = state.bookings;
  const filtered = filterBookings(all, currentFilter, now);

  renderOverview();
  els.list.textContent = '';

  const activeCount = all.filter(isActive).length;

  if (all.length === 0) {
    els.empty.hidden = false;
    els.emptyTitle.textContent = '还没有任何预约';
    els.emptyDesc.textContent = '去「预约」页挑一个座位，约好之后会出现在这里。';
    return;
  }

  if (filtered.length === 0) {
    els.empty.hidden = false;
    els.emptyTitle.textContent = '这个筛选下没有记录';
    els.emptyDesc.textContent = `你共有 ${activeCount} 条有效预约，换个筛选看看。`;
    return;
  }

  els.empty.hidden = true;

  const groups = groupByDate(filtered);
  groups.forEach((group) => {
    const wrap = document.createElement('section');
    wrap.className = 'day-group';

    const head = document.createElement('div');
    head.className = 'day-group__head';

    const dateEl = document.createElement('span');
    dateEl.className = 'day-group__date';
    dateEl.textContent = fullDateCN(group.date);

    const metaEl = document.createElement('span');
    metaEl.className = 'day-group__meta';
    // 只在「今天/明天/后天」时显示相对日期；
    // 其余情况 fullDateCN 里已经带了「周几」，再写一遍会变成「周四 · 周四」
    const rel = group.date === todayISO() ? '今天' : relativeDayCN(group.date);
    const showRel = rel === '今天' || rel === '明天' || rel === '后天';
    metaEl.textContent = showRel
      ? `${rel} · ${group.list.length} 条`
      : `${group.list.length} 条`;

    head.append(dateEl, metaEl);
    wrap.appendChild(head);

    group.list.forEach((b) => wrap.appendChild(renderBooking(b, now)));
    els.list.appendChild(wrap);
  });
}

/* ---------------- 取消流程 ---------------- */
function askCancel(booking, trigger) {
  pendingCancelId = booking.id;
  els.cancelBody.textContent = `确定取消 ${booking.seatNo}（${booking.start}–${booking.end}）的预约吗？取消后座位会立刻释放给其他人。`;
  openDialog(els.cancelDialog, trigger);
}

function doCancel() {
  const booking = state.bookings.find((b) => b.id === pendingCancelId);
  if (!booking) {
    closeDialog(els.cancelDialog);
    return;
  }
  // 再校验一次：弹窗开着的这几秒里，这条预约可能已经开始了
  if (!isCancelable(booking, new Date())) {
    closeDialog(els.cancelDialog);
    toast.error('这条预约已经开始，不能取消了');
    render();
    return;
  }

  state = { ...state, bookings: cancelBooking(state.bookings, pendingCancelId) };
  saveState(state);
  closeDialog(els.cancelDialog);
  pendingCancelId = null;
  toast.ok('已取消，座位已释放');
  render();
  shell.refresh(state);
}

/* ---------------- 启动 ---------------- */
function main() {
  if (boot.note) {
    toast[boot.status === 'recovered' ? 'warn' : 'info'](boot.note, 6000);
  }

  renderFilters();
  render();
  shell.refresh(state);

  els.cancelOk.addEventListener('click', doCancel);
  els.cancelNo.addEventListener('click', () => {
    pendingCancelId = null;
    closeDialog(els.cancelDialog);
  });
  setupDialogs([els.cancelDialog]);

  // 每分钟重算一次状态：14:00 的预约到点后要自动变成「使用中」
  setInterval(() => {
    render();
    shell.refresh(state);
  }, 60 * 1000);

  // 跨标签页同步
  subscribe((newValue) => {
    if (!newValue) return;
    try {
      const parsed = JSON.parse(newValue);
      if (parsed?.version === 2) {
        state = parsed;
        render();
        shell.refresh(state);
        toast.info('其他页面的改动已同步');
      }
    } catch (err) {
      /* 忽略坏数据，交给下次加载降级 */
    }
  });

  window.__JY__ = {
    state: () => JSON.parse(JSON.stringify(state)),
    reset() {
      localStorage.removeItem('jingyuan.state');
      location.reload();
    },
    filter: (key) => {
      currentFilter = key;
      renderFilters();
      render();
    }
  };
}

main();