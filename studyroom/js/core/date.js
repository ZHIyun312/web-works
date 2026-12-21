/**
 * core/date.js —— 日期与时间（纯函数，不碰 DOM）
 *
 * 这个文件存在的唯一理由：把「日期时间」这件事从页面里抽出来，
 * 让它可以被 node --test 直接测，而不是靠在浏览器里点。
 */

/** 开放时间：08:00 – 22:00（分钟数，便于比较） */
export const OPEN_MIN = 8 * 60;
export const CLOSE_MIN = 22 * 60;

/** 开始时间粒度：30 分钟 */
export const STEP_MIN = 30;

/** 今天至少要提前这么多分钟才能约（任务书 4.4） */
export const LEAD_MIN = 5;

/** 单次时长上限（小时） */
export const MAX_HOURS = 4;

/** 可预约天数（含今天） */
export const BOOK_DAYS = 7;

const DOW = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

const pad = (n) => String(n).padStart(2, '0');

/**
 * 本地日期字符串 YYYY-MM-DD。
 *
 * 为什么不用 toISOString().slice(0, 10)：
 * toISOString 走 UTC，东八区凌晨 00:00–07:59 会算成「昨天」，
 * 于是「今天」的日期卡全部错位一天。这是本项目最容易被忽略的坑之一。
 */
export function toLocalISO(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** 本地今天的日期串 */
export function todayISO() {
  return toLocalISO(new Date());
}

/**
 * 把 YYYY-MM-DD 解析成**本地**零点的 Date。
 * new Date('2026-11-17') 会按 UTC 解析，东八区会得到 08:00，加减天数就对不齐。
 */
export function parseLocalDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

/** 在日期串上加减天数，跨月跨年由 Date 负责 */
export function addDays(iso, days) {
  const d = parseLocalDate(iso);
  d.setDate(d.getDate() + days);
  return toLocalISO(d);
}

/** 两个日期串相差的天数（b - a） */
export function diffDays(a, b) {
  const ms = parseLocalDate(b).getTime() - parseLocalDate(a).getTime();
  return Math.round(ms / 86400000);
}

/** 星期几的中文 */
export function dayOfWeekCN(iso) {
  return DOW[parseLocalDate(iso).getDay()];
}

/** 「11 月 17 日」 */
export function monthDayCN(iso) {
  const d = parseLocalDate(iso);
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日`;
}

/** 「11 月 17 日 周一」 */
export function fullDateCN(iso) {
  return `${monthDayCN(iso)} ${dayOfWeekCN(iso)}`;
}

/** 「今天 / 明天 / 后天 / 周几」 */
export function relativeDayCN(iso, base = todayISO()) {
  const n = diffDays(base, iso);
  if (n === 0) return '今天';
  if (n === 1) return '明天';
  if (n === 2) return '后天';
  return dayOfWeekCN(iso);
}

/** "14:30" → 870 */
export function minutesOfTime(time) {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

/** 870 → "14:30" */
export function timeFromMinutes(minutes) {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/** 当前本地时间的分钟数（不看秒，粒度到分钟足够） */
export function nowMinutes(date = new Date()) {
  return date.getHours() * 60 + date.getMinutes();
}

/** 把「日期 + 分钟数」拼成本地 Date，用于和 now 比较 */
export function dateTimeOf(iso, minutes) {
  const d = parseLocalDate(iso);
  d.setMinutes(minutes);
  return d;
}

/** 时长（分钟）→「2 小时」/「1.5 小时」 */
export function humanDuration(minutes) {
  const h = minutes / 60;
  return Number.isInteger(h) ? `${h} 小时` : `${h} 小时`;
}

/**
 * 生成开始时间候选项。
 *
 * 规则来源（任务书 4.4）：
 *  - 08:00–21:00，每 30 分钟一档（21:00 是最后可开始的时刻，保证至少 1 小时）
 *  - 今天必须至少提前 LEAD_MIN 分钟
 *
 * @param {string} dateISO 选中的日期
 * @param {Date}   now     当前时间（测试时注入，默认真实时间）
 * @returns {{value:string, minutes:number, disabled:boolean}[]}
 */
export function buildStartOptions(dateISO, now = new Date()) {
  const list = [];
  const isToday = dateISO === toLocalISO(now);
  const nowMin = nowMinutes(now);
  const earliest = LEAD_MIN;

  for (let m = OPEN_MIN; m <= CLOSE_MIN - 60; m += STEP_MIN) {
    let disabled = false;
    if (isToday && m - nowMin < earliest) disabled = true;
    list.push({ value: timeFromMinutes(m), minutes: m, disabled });
  }
  return list;
}

/**
 * 给定开始时间，返回允许的时长（小时）。
 *
 * 约束：
 *  - 1/2/3/4 小时
 *  - 结束时间不得超过 22:00 ——所以 21:00 只能选 1 小时
 *
 * @param {number} startMin 开始（分钟）
 * @returns {number[]} 可选的小时数
 */
export function allowedDurations(startMin) {
  const out = [];
  for (let h = 1; h <= MAX_HOURS; h += 1) {
    if (startMin + h * 60 <= CLOSE_MIN) out.push(h);
  }
  return out;
}

/**
 * 半开区间重叠判断：[aStart, aEnd) 与 [bStart, bEnd)
 *
 * 为什么是半开区间：14:00–16:00 和 16:00–18:00 必须能连着约，
 * 若用闭区间 [14:00, 16:00]，端点相接会被误判成冲突（T01 就过不了）。
 *
 * 也不能只比较开始时间：A 14:00–18:00、B 15:00–16:00，
 * B 的开始晚于 A，但 B 完全落在 A 里面，仍然冲突。
 */
export function isOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

/** 日期是否在可预约范围内（今天起 BOOK_DAYS 天） */
export function isBookableDate(dateISO, now = new Date()) {
  const n = diffDays(toLocalISO(now), dateISO);
  return n >= 0 && n < BOOK_DAYS;
}