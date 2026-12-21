/**
 * core/booking.js —— 预约的领域逻辑（纯函数，不碰 DOM、不碰 localStorage）
 *
 * 这里只回答「能不能约」「现在是什么状态」「统计是多少」，
 * 至于怎么显示，交给 ui/ 和 pages/。
 * 这样同一套规则可以被页面、测试、调试入口三方复用，不会三处各写一遍。
 */

import {
  OPEN_MIN, CLOSE_MIN, MAX_HOURS,
  minutesOfTime, timeFromMinutes, dateTimeOf, isOverlap,
  isBookableDate, allowedDurations, todayISO, toLocalISO
} from './date.js';

/** 预约状态 */
export const STATUS = {
  PENDING: 'pending',      // 待使用
  ONGOING: 'ongoing',      // 使用中
  DONE: 'done',            // 已结束
  CANCELLED: 'cancelled'   // 已取消
};

export const STATUS_TEXT = {
  [STATUS.PENDING]: '待使用',
  [STATUS.ONGOING]: '使用中',
  [STATUS.DONE]: '已结束',
  [STATUS.CANCELLED]: '已取消'
};

/** 五个筛选（任务书 4.2 B） */
export const FILTERS = [
  { key: 'all', label: '全部' },
  { key: STATUS.PENDING, label: '待使用' },
  { key: STATUS.ONGOING, label: '使用中' },
  { key: STATUS.DONE, label: '已结束' },
  { key: STATUS.CANCELLED, label: '已取消' }
];

/**
 * 状态必须**实时算**，不能创建时写死。
 * 否则用户 14:00 约完，14:30 再看还是「待使用」——任务书 4.2 B 明确禁止。
 *
 * 临界规则（任务书 4.4）：
 *  - 恰好到开始时间 → 使用中
 *  - 恰好到结束时间 → 已结束
 */
export function statusOf(booking, now = new Date()) {
  if (booking.status === STATUS.CANCELLED) return STATUS.CANCELLED;
  const start = dateTimeOf(booking.date, minutesOfTime(booking.start));
  const end = dateTimeOf(booking.date, minutesOfTime(booking.end));
  if (now < start) return STATUS.PENDING;
  if (now >= end) return STATUS.DONE;
  return STATUS.ONGOING;
}

/** 只有「待使用」能取消 */
export function isCancelable(booking, now = new Date()) {
  return statusOf(booking, now) === STATUS.PENDING;
}

/** 未取消的预约才会参与冲突与统计 */
export function isActive(booking) {
  return booking.status !== STATUS.CANCELLED;
}

/**
 * 座位冲突：同一座位、同一天、区间重叠。
 * 已取消的预约不参与判断（取消后座位要释放）。
 */
export function findSeatConflict(bookings, candidate) {
  const cStart = minutesOfTime(candidate.start);
  const cEnd = minutesOfTime(candidate.end);
  return bookings.find((b) => (
    isActive(b) &&
    b.date === candidate.date &&
    b.seatId === candidate.seatId &&
    isOverlap(cStart, cEnd, minutesOfTime(b.start), minutesOfTime(b.end))
  )) || null;
}

/**
 * 用户冲突：同一个人、同一时段只能有 1 个座位。
 * 注意这里比较的是「时间区间重叠」，与座位无关。
 */
export function findUserConflict(bookings, candidate, profile) {
  if (!profile || !profile.studentId) return null;
  const cStart = minutesOfTime(candidate.start);
  const cEnd = minutesOfTime(candidate.end);
  return bookings.find((b) => (
    isActive(b) &&
    b.date === candidate.date &&
    b.studentId === profile.studentId &&
    isOverlap(cStart, cEnd, minutesOfTime(b.start), minutesOfTime(b.end))
  )) || null;
}

/**
 * 时间段本身是否合法（与具体座位无关）。
 * 返回 { ok, code, message }，code 便于测试断言，message 给人看。
 */
export function validateSlot({ date, start, end }, now = new Date()) {
  if (!date) return { ok: false, code: 'NO_DATE', message: '请先选择日期' };
  if (!isBookableDate(date, now)) {
    return { ok: false, code: 'DATE_RANGE', message: '只能预约今天起 7 天内的日期' };
  }
  if (!start) return { ok: false, code: 'NO_START', message: '请选择开始时间' };

  const s = minutesOfTime(start);
  const e = minutesOfTime(end);

  if (s < OPEN_MIN || e > CLOSE_MIN) {
    return { ok: false, code: 'OUT_OF_HOURS', message: '预约时间需在 08:00–22:00 之间' };
  }
  if (e <= s) {
    return { ok: false, code: 'BAD_RANGE', message: '结束时间必须晚于开始时间' };
  }
  if ((e - s) > MAX_HOURS * 60) {
    return { ok: false, code: 'TOO_LONG', message: `单次最多 ${MAX_HOURS} 小时` };
  }
  // 用 toLocalISO(now) 判断"今天"，而不是 todayISO()：
  // 后者读的是真实时间，会让这个函数依赖"跑测试的那一天"，
  // 属于只在特定日期才暴露的隐藏 bug（2026-12-11 被单元测试抓到）
  if (date === toLocalISO(now) && dateTimeOf(date, s) <= now) {
    return { ok: false, code: 'PAST', message: '今天的时间需要至少提前 5 分钟' };
  }
  return { ok: true, code: 'OK', message: '' };
}

/**
 * 完整校验：时段 + 座位 + 用户。
 * 顺序有讲究：先查时段（用户能自己改），再查座位（别人占的），最后查自己。
 * 先报「时段非法」比先报「座位已占」更容易让用户知道该改哪里。
 */
export function validateBooking(candidate, bookings, profile, now = new Date()) {
  const slot = validateSlot(candidate, now);
  if (!slot.ok) return slot;

  if (!candidate.seatId) {
    return { ok: false, code: 'NO_SEAT', message: '请先选择一个座位' };
  }
  if (!profile || !profile.name || !profile.studentId) {
    return { ok: false, code: 'NO_PROFILE', message: '请先填写姓名与学号' };
  }

  const seatHit = findSeatConflict(bookings, candidate);
  if (seatHit) {
    return {
      ok: false,
      code: 'SEAT_TAKEN',
      message: `该座位 ${seatHit.start}–${seatHit.end} 已被预约`
    };
  }
  const userHit = findUserConflict(bookings, candidate, profile);
  if (userHit) {
    return {
      ok: false,
      code: 'USER_BUSY',
      message: `你在这个时段已有预约（${userHit.seatNo}，${userHit.start}–${userHit.end}）`
    };
  }
  return { ok: true, code: 'OK', message: '' };
}

/** 结束时间由开始 + 时长推出来，避免两处各存一份导致不一致 */
export function endTimeOf(start, hours) {
  return timeFromMinutes(minutesOfTime(start) + hours * 60);
}

/** 时长选项（给 UI 用）：开始时间一变就要重算 */
export function durationOptions(start) {
  if (!start) return [];
  return allowedDurations(minutesOfTime(start));
}

/**
 * 预约码：日期 + 随机，人眼能读、口头能念。
 * 不用序号，因为两个标签页同时提交会撞号。
 */
export function makeBookingCode(date, rand = Math.random) {
  const compact = date.replace(/-/g, '').slice(4); // MMDD
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 去掉 I/O/0/1
  let tail = '';
  for (let i = 0; i < 4; i += 1) {
    tail += alphabet[Math.floor(rand() * alphabet.length)];
  }
  return `JY${compact}${tail}`;
}

/** 造一条预约记录（不写存储，纯构造） */
export function createBooking({ seat, date, start, hours, profile }, now = new Date()) {
  return {
    id: `b_${now.getTime()}_${Math.floor(Math.random() * 1e4)}`,
    code: makeBookingCode(date),
    seatId: seat.id,
    seatNo: seat.no,
    area: seat.area,
    features: seat.features || [],
    date,
    start,
    end: endTimeOf(start, hours),
    name: profile.name,
    studentId: profile.studentId,
    createdAt: now.toISOString(),
    status: STATUS.PENDING
  };
}

/** 取消：只改状态，不删记录（记录页要能看到「已取消」） */
export function cancelBooking(bookings, id) {
  return bookings.map((b) => (b.id === id ? { ...b, status: STATUS.CANCELLED } : b));
}

/** 按日期分组，日期升序；组内按开始时间升序 */
export function groupByDate(bookings) {
  const map = new Map();
  for (const b of bookings) {
    if (!map.has(b.date)) map.set(b.date, []);
    map.get(b.date).push(b);
  }
  return [...map.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, list]) => ({
      date,
      list: list.slice().sort((a, b) => a.start.localeCompare(b.start))
    }));
}

/** 筛选 */
export function filterBookings(bookings, key, now = new Date()) {
  if (key === 'all') return bookings;
  return bookings.filter((b) => statusOf(b, now) === key);
}

/**
 * 统计（任务书 4.2 C）
 * 已取消的**不计入**任何数字。
 */
export function summarize(bookings, now = new Date()) {
  const active = bookings.filter(isActive);
  const today = todayISO();

  let totalMinutes = 0;
  const areaCount = new Map();
  const seatCount = new Map();

  for (const b of active) {
    const status = statusOf(b, now);
    // 只有已经发生的时段才算「学过的时长」，待使用的不算——
    // 否则「累计时长」等于「计划时长」，这个 KPI 就没意义了
    if (status === STATUS.DONE || status === STATUS.ONGOING) {
      totalMinutes += minutesOfTime(b.end) - minutesOfTime(b.start);
      areaCount.set(b.area, (areaCount.get(b.area) || 0) + 1);
      seatCount.set(b.seatNo, (seatCount.get(b.seatNo) || 0) + 1);
    }
  }

  const pending = active.filter((b) => statusOf(b, now) === STATUS.PENDING).length;
  const favoriteArea = [...areaCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '—';
  const favoriteSeat = [...seatCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '—';

  return {
    totalCount: active.length,
    totalMinutes,
    totalHours: +(totalMinutes / 60).toFixed(1),
    pendingCount: pending,
    favoriteArea,
    favoriteSeat,
    areaCount: Object.fromEntries(areaCount)
  };
}

/**
 * 近 7 天（含今天）每日使用时长（分钟）。
 * 用于 Canvas 柱状图与「数据表」——两者读同一份数据，保证数字一致（T16）。
 */
export function last7Days(bookings, now = new Date()) {
  const out = [];
  const base = todayISO();
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const list = bookings.filter((b) => isActive(b) && b.date === iso);
    const minutes = list
      .filter((b) => statusOf(b, now) !== STATUS.PENDING)
      .reduce((sum, b) => sum + (minutesOfTime(b.end) - minutesOfTime(b.start)), 0);
    out.push({ date: iso, count: list.length, minutes, label: iso.slice(5) });
  }
  return out;
}