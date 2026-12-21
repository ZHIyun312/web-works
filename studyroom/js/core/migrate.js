/**
 * core/migrate.js —— 旧版数据迁移（v1 → v2）
 *
 * 为什么要单独一个文件：
 * 迁移是「一次性、不可回退、出错就丢数据」的操作，
 * 它必须能被单独测试，而不是埋在 load() 里几十行。
 *
 * 原则：
 *  1. 能救的记录尽量救（字段名不同、座位号没补零、状态词不一样，都救）；
 *  2. 救不了的**逐条跳过并记账**，不要因为一条坏记录丢掉整份数据；
 *  3. 迁移结果必须带 version:2，保证不会二次迁移。
 */

import { SEATS } from '../data/seats.js';
import { STATUS, makeBookingCode } from './booking.js';

const STATE_MAP = {
  booked: STATUS.PENDING,
  booking: STATUS.PENDING,
  pending: STATUS.PENDING,
  using: STATUS.ONGOING,
  ongoing: STATUS.ONGOING,
  done: STATUS.DONE,
  finished: STATUS.DONE,
  ended: STATUS.DONE,
  cancelled: STATUS.CANCELLED,
  canceled: STATUS.CANCELLED,
  cancel: STATUS.CANCELLED
};

/**
 * 座位号归一化：v1 里人写的 "A3" / "a 3" / "A-03" 都要变成 "A-03"
 * 归一化失败（比如 "Z9"、"A-99"）返回 null，由调用方跳过。
 */
export function normalizeSeatNo(raw) {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toUpperCase().replace(/[\s-_]/g, '');
  const m = cleaned.match(/^([ABC])(\d{1,2})$/);
  if (!m) return null;
  const no = `${m[1]}-${m[2].padStart(2, '0')}`;
  return SEATS.some((s) => s.no === no) ? no : null;
}

/** 时间归一化："14:00" / "14:0" / "1400" / "9:30" → "HH:MM" */
export function normalizeTime(raw) {
  if (typeof raw !== 'string') return null;
  let t = raw.trim();
  if (/^\d{3,4}$/.test(t)) t = `${t.slice(0, -2)}:${t.slice(-2)}`;
  const m = t.match(/^(\d{1,2}):(\d{1,2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

/** 日期归一化："2026/11/17"、"2026-11-17"、"20261117" → "2026-11-17" */
export function normalizeDate(raw) {
  if (typeof raw !== 'string') return null;
  const m = raw.trim().match(/^(\d{4})[-/]?(\d{1,2})[-/]?(\d{1,2})$/);
  if (!m) return null;
  const [, y, mo, d] = m;
  const month = Number(mo);
  const day = Number(d);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return `${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * 主迁移函数。
 * @param {object} raw v1 原始对象
 * @returns {{ok:boolean, state?:object, dropped?:object[], reason?:string}}
 */
export function migrateV1(raw) {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, reason: 'NOT_OBJECT' };
  }
  if (Number(raw.version) !== 1) {
    return { ok: false, reason: 'NOT_V1' };
  }

  const dropped = [];
  const orders = Array.isArray(raw.orders) ? raw.orders : [];

  const bookings = [];
  orders.forEach((o, i) => {
    if (!o || typeof o !== 'object') {
      dropped.push({ index: i, reason: 'BAD_RECORD', raw: o });
      return;
    }
    const seatNo = normalizeSeatNo(o.seat ?? o.seatNo ?? o.seat_id);
    const date = normalizeDate(o.day ?? o.date);
    const start = normalizeTime(o.from ?? o.start);
    const end = normalizeTime(o.to ?? o.end);

    if (!seatNo) {
      dropped.push({ index: i, reason: 'BAD_SEAT', raw: o.seat });
      return;
    }
    if (!date || !start || !end) {
      dropped.push({ index: i, reason: 'BAD_TIME', raw: o });
      return;
    }
    if (start >= end) {
      dropped.push({ index: i, reason: 'BAD_RANGE', raw: { start, end } });
      return;
    }

    const seat = SEATS.find((s) => s.no === seatNo);
    bookings.push({
      id: `m_${i}_${date}_${seatNo}`,
      code: typeof o.code === 'string' && o.code ? o.code : makeBookingCode(date),
      seatId: seat.id,
      seatNo,
      area: seat.area,
      features: seat.features,
      date,
      start,
      end,
      name: raw.user?.nickname || raw.user?.name || '（v1 已迁移）',
      studentId: raw.user?.sid || raw.user?.studentId || '',
      createdAt: new Date().toISOString(),
      status: STATE_MAP[String(o.state || '').toLowerCase()] || STATUS.PENDING,
      migratedFrom: 1
    });
  });

  return {
    ok: true,
    dropped,
    state: {
      version: 2,
      profile: {
        name: raw.user?.nickname || raw.user?.name || '',
        studentId: raw.user?.sid || raw.user?.studentId || ''
      },
      bookings
    }
  };
}

/**
 * 真日期校验：正则只能挡住格式，挡不住 2026-13-40 这种「长得对但不存在」的日期。
 * 迁移里的坏记录有一半是这个类型。
 */
function isRealDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

/**
 * 兜底校验：v2 数据也可能被人手改坏。
 * 只做「结构性检查 + 逐条过滤」，不做迁移——
 * 迁移已经结束的数据再迁一次会翻倍出记录。
 */
export function sanitizeV2(state) {
  if (!state || typeof state !== 'object') return null;
  if (Number(state.version) !== 2) return null;

  const bookings = Array.isArray(state.bookings) ? state.bookings : [];
  const clean = [];
  let droppedCount = 0;

  for (const b of bookings) {
    const okSeat = b && SEATS.some((s) => s.no === b.seatNo);
    const okTime = b && typeof b.start === 'string' && typeof b.end === 'string' && b.start < b.end;
    const okDate = b && typeof b.date === 'string' && isRealDate(b.date);
    if (!okSeat || !okTime || !okDate) {
      droppedCount += 1;
      continue;
    }
    clean.push(b);
  }

  return {
    state: {
      version: 2,
      profile: {
        name: typeof state.profile?.name === 'string' ? state.profile.name : '',
        studentId: typeof state.profile?.studentId === 'string' ? state.profile.studentId : ''
      },
      bookings: clean
    },
    droppedCount
  };
}