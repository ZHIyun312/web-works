/**
 * pages/index.js —— 预约页入口
 *
 * 职责只有三件：
 *  1. 维护「当前选择」（日期 / 开始 / 时长 / 座位）；
 *  2. 选择一变就把界面刷成一致的样子；
 *  3. 把「确认预约」接到核心校验上。
 *
 * 所有规则都在 core/ 里，这里不写规则，只写「什么时候调用哪条规则」。
 */

import {
  BOOK_DAYS, addDays, todayISO, buildStartOptions, timeFromMinutes,
  minutesOfTime, relativeDayCN, fullDateCN, dayOfWeekCN, humanDuration
} from '../core/date.js';
import {
  validateBooking, validateSlot, findSeatConflict, createBooking,
  durationOptions, endTimeOf, STATUS, statusOf, isActive
} from '../core/booking.js';
import { SEATS, AREAS, areaStats, seatById } from '../data/seats.js';
import { loadState, saveState, subscribe } from '../core/storage.js';
import { createSeatMap, SEAT_STATE } from '../ui/seat-map.js';
import { openDialog, closeDialog, setupDialogs } from '../ui/dialog.js';
import { toast } from '../ui/toast.js';
import { initShell } from '../ui/shell.js';
import { validateProfile, sanitizeProfile, isProfileReady } from '../ui/profile.js';

/* ---------------- 启动 ---------------- */
const boot = loadState();
let state = boot.state;

const sel = {
  date: todayISO(),
  start: '',
  hours: 2,
  seatNo: '',
  area: 'all'
};

let seatMap = null;
const shell = initShell({ page: 'index' });

/* ---------------- DOM ---------------- */
const $ = (id) => document.getElementById(id);
const els = {
  dateStrip: $('dateStrip'),
  startChips: $('startChips'),
  durationChips: $('durationChips'),
  regionFilters: $('regionFilters'),
  seatRoot: $('seatMapRoot'),
  seatCount: $('seatCount'),
  sumDate: $('sumDate'),
  sumTime: $('sumTime'),
  sumSeat: $('sumSeat'),
  sumArea: $('sumArea'),
  sumFeature: $('sumFeature'),
  sumUser: $('sumUser'),
  sumHint: $('sumHint'),
  confirmBtn: $('confirmBtn'),
  openProfileBtn: $('openProfileBtn'),
  profileDialog: $('profileDialog'),
  profileForm: $('profileForm'),
  profileName: $('profileName'),
  profileSid: $('profileSid'),
  profileNameErr: $('profileNameErr'),
  profileSidErr: $('profileSidErr'),
  profileSave: $('profileSave'),
  profileDismiss: $('profileDismiss'),
  profileCancel: $('profileCancel'),
  confirmDialog: $('confirmDialog'),
  confirmBody: $('confirmBody'),
  confirmOk: $('confirmOk'),
  confirmCancel: $('confirmCancel'),
  successDialog: $('successDialog'),
  successCode: $('successCode'),
  successView: $('successView'),
  successClose: $('successClose'),
  legend: $('legend'),
  clock: $('heroClock')
};

/* ---------------- 日期卡 ---------------- */
function renderDates() {
  const today = todayISO();
  els.dateStrip.textContent = '';

  for (let i = 0; i < BOOK_DAYS; i += 1) {
    const iso = addDays(today, i);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'date-card';
    btn.dataset.date = iso;
    btn.setAttribute('aria-pressed', String(iso === sel.date));
    btn.setAttribute('aria-label', `${fullDateCN(iso)}，${relativeDayCN(iso)}`);

    const dow = document.createElement('span');
    dow.className = 'date-card__dow';
    dow.textContent = i === 0 ? '今天' : dayOfWeekCN(iso);

    const day = document.createElement('span');
    day.className = 'date-card__day';
    day.textContent = String(Number(iso.slice(8, 10)));

    const mon = document.createElement('span');
    mon.className = 'date-card__mon';
    mon.textContent = `${Number(iso.slice(5, 7))}月`;

    btn.append(dow, day, mon);
    btn.addEventListener('click', () => {
      if (sel.date === iso) return;
      sel.date = iso;
      // 日期一换，原来选的时间可能已经不可约（今天→明天 时反过来也可能）
      sel.start = '';
      renderDates();
      renderStartOptions();
      renderDurationOptions();
      refresh({ notifySeatCleared: false });
    });

    els.dateStrip.appendChild(btn);
  }
}

/* ---------------- 开始时间 ---------------- */
function renderStartOptions() {
  const options = buildStartOptions(sel.date);
  els.startChips.textContent = '';

  options.forEach((opt) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip';
    btn.dataset.start = opt.value;
    btn.textContent = opt.value;
    btn.disabled = opt.disabled;
    btn.setAttribute('aria-pressed', String(opt.value === sel.start));
    if (opt.disabled) {
      btn.title = '今天需要至少提前 5 分钟';
      btn.setAttribute('aria-label', `${opt.value}，不可选（需提前 5 分钟）`);
    }
    btn.addEventListener('click', () => {
      sel.start = opt.value;
      renderStartOptions();
      renderDurationOptions();
      refresh({ notifySeatCleared: true });
    });
    els.startChips.appendChild(btn);
  });

  // 当前选中的时间在新日期下被禁用了：清掉，并告诉用户
  if (sel.start && options.find((o) => o.value === sel.start)?.disabled) {
    sel.start = '';
    toast.warn('这个时间点已经过了，重新选一个吧');
  }
}

/* ---------------- 时长 ---------------- */
function renderDurationOptions() {
  const allowed = sel.start ? durationOptions(sel.start) : [1, 2, 3, 4];
  els.durationChips.textContent = '';

  allowed.forEach((h) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip';
    btn.dataset.hours = String(h);
    btn.textContent = `${h} 小时`;
    btn.setAttribute('aria-pressed', String(h === sel.hours));
    btn.addEventListener('click', () => {
      sel.hours = h;
      renderDurationOptions();
      refresh({ notifySeatCleared: true });
    });
    els.durationChips.appendChild(btn);
  });

  // 21:00 只能选 1 小时：当前选中的时长要收回来
  if (sel.start && !allowed.includes(sel.hours)) {
    sel.hours = allowed[0] || 1;
    renderDurationOptions();
  }
}

/* ---------------- 区域筛选 ---------------- */
function renderRegionFilters() {
  const stats = areaStats();
  const list = [{ id: 'all', name: '全部区域' }, ...AREAS];

  els.regionFilters.textContent = '';
  list.forEach((area) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'filter';
    btn.dataset.area = area.id;
    btn.setAttribute('aria-pressed', String(area.id === sel.area));

    const total = area.id === 'all'
      ? SEATS.length
      : stats.find((s) => s.id === area.id)?.total || 0;
    btn.textContent = area.id === 'all' ? `全部 · ${total}` : `${area.name} · ${total}`;

    btn.addEventListener('click', () => {
      sel.area = area.id;
      renderRegionFilters();
      seatMap.applyFilter(area.id);
      updateSeatCount();
    });
    els.regionFilters.appendChild(btn);
  });
}

/* ---------------- 座位状态 ---------------- */
/** 计算每个座位在当前时段下的状态 */
function computeSeatStates() {
  const map = new Map();
  const now = new Date();
  const start = sel.start;
  const end = start ? endTimeOf(start, sel.hours) : '';

  for (const seat of SEATS) {
    if (seat.maintenance) {
      map.set(seat.no, SEAT_STATE.REPAIR);
      continue;
    }
    if (start) {
      const hit = findSeatConflict(state.bookings, {
        date: sel.date, seatId: seat.id, start, end
      });
      if (hit) {
        map.set(seat.no, SEAT_STATE.TAKEN);
        continue;
      }
    }
    map.set(seat.no, seat.no === sel.seatNo ? SEAT_STATE.PICKED : SEAT_STATE.FREE);
  }

  // 自己的座位也算「不可再选」，但显示成已选中
  return map;
}

function updateSeatCount() {
  const map = computeSeatStates();
  const visibleAreas = sel.area === 'all' ? AREAS.map((a) => a.id) : [sel.area];
  let free = 0;
  let total = 0;
  SEATS.forEach((s) => {
    if (!visibleAreas.includes(s.area)) return;
    total += 1;
    if (map.get(s.no) === SEAT_STATE.FREE) free += 1;
  });
  if (els.seatCount) {
    els.seatCount.innerHTML = `可约 <b>${free}</b> / ${total}`;
  }
}

/* ---------------- 摘要 ---------------- */
function renderSummary() {
  const seat = sel.seatNo ? seatById(sel.seatNo) : null;
  const end = sel.start ? endTimeOf(sel.start, sel.hours) : '';

  els.sumDate.textContent = fullDateCN(sel.date);
  els.sumTime.textContent = sel.start
    ? `${sel.start} – ${end}（${humanDuration(sel.hours * 60)}）`
    : '未选择';
  els.sumTime.classList.toggle('summary__v--muted', !sel.start);

  els.sumSeat.textContent = seat ? seat.no : '未选择';
  els.sumSeat.classList.toggle('summary__v--muted', !seat);

  els.sumArea.textContent = seat ? seat.areaName : '未选择';
  els.sumArea.classList.toggle('summary__v--muted', !seat);

  els.sumFeature.textContent = seat && seat.features.length ? seat.features.join('、') : '—';

  els.sumUser.textContent = state.profile.name
    ? `${state.profile.name} · ${state.profile.studentId}`
    : '未填写';
  els.sumUser.classList.toggle('summary__v--muted', !state.profile.name);

  // 提示条：只显示最该说的那一条，不要一次性堆四条
  const slot = validateSlot({ date: sel.date, start: sel.start, end }, new Date());
  const profileReady = isProfileReady(state.profile);
  let hint = null;

  if (!sel.start) {
    hint = { text: '先选一个开始时间，座位图会跟着刷新。', warn: false };
  } else if (!slot.ok) {
    hint = { text: slot.message, warn: true };
  } else if (!seat) {
    hint = { text: '现在挑一个座位吧。', warn: false };
  } else if (!profileReady) {
    hint = { text: '预约前需要填写姓名和学号。', warn: true };
  }

  if (hint) {
    els.sumHint.hidden = false;
    els.sumHint.textContent = hint.text;
    els.sumHint.classList.toggle('summary__hint--warn', hint.warn);
  } else {
    els.sumHint.hidden = true;
  }

  // 确认按钮：三个条件都满足才可点
  const canConfirm = Boolean(seat) && slot.ok && profileReady;
  els.confirmBtn.disabled = !canConfirm;
  els.confirmBtn.setAttribute('aria-disabled', String(!canConfirm));
}

/* ---------------- 刷新 ---------------- */
function refresh({ notifySeatCleared = false } = {}) {
  const states = computeSeatStates();

  // 选中的座位在新时段下被占了 → 清掉选中并说明原因
  if (sel.seatNo && states.get(sel.seatNo) !== SEAT_STATE.PICKED) {
    sel.seatNo = '';
    if (notifySeatCleared) {
      toast.warn('换时段后原座位不可用了，请重新选择');
    }
    const again = computeSeatStates();
    seatMap.applyStates(again);
  } else {
    seatMap.applyStates(states);
  }

  updateSeatCount();
  renderSummary();
  shell.refresh(state);
}

/* ---------------- 选座 ---------------- */
function handlePick(seat) {
  sel.seatNo = seat.no;
  refresh();
  // 键盘用户点完座位后，焦点留在座位格子上；读屏会念 aria-pressed=true
}

function handleBlocked(message) {
  toast.warn(message);
}

/* ---------------- 资料弹窗 ---------------- */
function openProfile(trigger) {
  els.profileName.value = state.profile.name || '';
  els.profileSid.value = state.profile.studentId || '';
  els.profileNameErr.textContent = '';
  els.profileSidErr.textContent = '';
  openDialog(els.profileDialog, trigger || document.activeElement);
}

function saveProfile(event) {
  event.preventDefault();
  const raw = {
    name: els.profileName.value,
    studentId: els.profileSid.value
  };
  const { ok, errors } = validateProfile(raw);
  els.profileNameErr.textContent = errors.name || '';
  els.profileSidErr.textContent = errors.studentId || '';

  if (!ok) {
    (errors.name ? els.profileName : els.profileSid).focus();
    return;
  }

  state = { ...state, profile: sanitizeProfile(raw) };
  saveState(state);
  closeDialog(els.profileDialog);
  toast.ok('资料已保存');
  refresh();
}

/* ---------------- 确认与提交 ---------------- */
function openConfirm() {
  const seat = seatById(sel.seatNo);
  const end = endTimeOf(sel.start, sel.hours);
  els.confirmBody.textContent = '';

  const rows = [
    ['日期', fullDateCN(sel.date)],
    ['时段', `${sel.start} – ${end}（${humanDuration(sel.hours * 60)}）`],
    ['座位', seat ? `${seat.no} · ${seat.areaName}` : '—'],
    ['特征', seat && seat.features.length ? seat.features.join('、') : '无'],
    ['预约人', `${state.profile.name} · ${state.profile.studentId}`]
  ];

  rows.forEach(([k, v]) => {
    const row = document.createElement('div');
    row.className = 'summary__row';
    const key = document.createElement('span');
    key.className = 'summary__k';
    key.textContent = k;
    const val = document.createElement('span');
    val.className = 'summary__v';
    val.textContent = v;
    row.append(key, val);
    els.confirmBody.appendChild(row);
  });

  openDialog(els.confirmDialog, els.confirmBtn);
}

function submitBooking() {
  const seat = seatById(sel.seatNo);
  const candidate = {
    date: sel.date,
    start: sel.start,
    end: endTimeOf(sel.start, sel.hours),
    seatId: seat?.id,
    seatNo: seat?.no
  };

  const result = validateBooking(candidate, state.bookings, state.profile, new Date());
  if (!result.ok) {
    closeDialog(els.confirmDialog);
    toast.error(result.message);
    refresh();
    return;
  }

  const booking = createBooking(
    { seat, date: sel.date, start: sel.start, hours: sel.hours, profile: state.profile },
    new Date()
  );

  state = { ...state, bookings: [...state.bookings, booking] };
  saveState(state);

  closeDialog(els.confirmDialog);
  els.successCode.textContent = booking.code;
  openDialog(els.successDialog, els.confirmBtn);

  // 预约成功后立刻刷新座位状态：该座位在这个时段要变成「已预约」
  sel.seatNo = '';
  refresh();
  toast.ok('预约成功');
}

/* ---------------- 时钟（证明「今天」的判断是真的在走） ---------------- */
function startClock() {
  if (!els.clock) return;
  const tick = () => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    els.clock.textContent = `${hh}:${mm}`;
  };
  tick();
  setInterval(tick, 1000 * 20);
}

/* ---------------- 事件绑定 ---------------- */
function bindEvents() {
  seatMap = createSeatMap(els.seatRoot, { onPick: handlePick, onBlocked: handleBlocked });

  els.confirmBtn.addEventListener('click', () => {
    if (els.confirmBtn.disabled) return;
    openConfirm();
  });

  els.profileForm.addEventListener('submit', saveProfile);
  els.profileCancel.addEventListener('click', () => closeDialog(els.profileDialog));
  els.profileDismiss?.addEventListener('click', () => closeDialog(els.profileDialog));
  els.profileDialog.addEventListener('close', () => {
    // 从资料弹窗回来后，确认按钮状态可能变了
    renderSummary();
  });

  els.openProfileBtn?.addEventListener('click', (e) => openProfile(e.currentTarget));
  document.addEventListener('shell:openprofile', (e) => {
    openProfile(e.target === document ? document.activeElement : e.target);
  });

  els.confirmOk.addEventListener('click', submitBooking);
  els.confirmCancel.addEventListener('click', () => closeDialog(els.confirmDialog));

  els.successClose.addEventListener('click', () => closeDialog(els.successDialog));
  els.successView.addEventListener('click', () => {
    closeDialog(els.successDialog);
    window.location.href = 'records.html';
  });

  setupDialogs([els.profileDialog, els.confirmDialog, els.successDialog]);

  // 窗口尺寸变化后，视觉列数变了，漫游焦点要用新的列数
  window.addEventListener('resize', () => seatMap.refreshTabIndex());

  // 跨标签页同步
  subscribe((newValue) => {
    if (!newValue) return;
    try {
      const parsed = JSON.parse(newValue);
      if (parsed?.version === 2) {
        state = parsed;
        renderSummary();
        refresh();
        toast.info('其他页面的改动已同步');
      }
    } catch (err) {
      /* 别的标签页写入坏数据时，这里忽略，交给下次加载去降级 */
    }
  });
}

/* ---------------- 调试入口（任务书 4.3 P1） ---------------- */
function exposeDebugApi() {
  window.__JY__ = {
    state: () => JSON.parse(JSON.stringify(state)),
    selection: () => ({ ...sel }),
    reset() {
      localStorage.removeItem('jingyuan.state');
      location.reload();
    },
    seed() {
      // 只给演示用，不自动执行
      import('../data/seed.js').then(({ seedDemo }) => {
        state = { ...state, bookings: seedDemo(state.profile), profile: state.profile.name ? state.profile : { name: '赵同学', studentId: '2404489' } };
        saveState(state);
        toast.ok('演示数据已载入');
        refresh();
      });
    },
    report() {
      const map = computeSeatStates();
      const counts = {};
      map.forEach((v) => { counts[v] = (counts[v] || 0) + 1; });
      return { date: sel.date, start: sel.start, hours: sel.hours, seat: sel.seatNo, counts };
    }
  };
}

/* ---------------- 启动流程 ---------------- */
function main() {
  if (boot.note) {
    toast[boot.status === 'recovered' ? 'warn' : 'info'](boot.note, 6000);
  }

  bindEvents();
  renderDates();
  renderStartOptions();
  renderDurationOptions();
  renderRegionFilters();

  // 首次进入给一个合理默认：选今天最近的可约时段
  const options = buildStartOptions(sel.date);
  const firstOk = options.find((o) => !o.disabled);
  if (firstOk) sel.start = firstOk.value;

  seatMap.applyFilter('all');
  renderDurationOptions();
  refresh();

  startClock();
  exposeDebugApi();
}

main();