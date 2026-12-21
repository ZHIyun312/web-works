/**
 * tests/booking.test.mjs —— 预约规则、状态机、统计
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  STATUS, statusOf, isCancelable, validateSlot, validateBooking,
  findSeatConflict, findUserConflict, createBooking, cancelBooking,
  groupByDate, filterBookings, summarize, last7Days, makeBookingCode, endTimeOf
} from '../js/core/booking.js';

const PROFILE = { name: '赵同学', studentId: '2024030101' };

function booking(over = {}) {
  return {
    id: 'b1',
    code: 'JY1117AAAA',
    seatId: 'A-03',
    seatNo: 'A-03',
    area: 'A',
    features: ['插座'],
    date: '2026-11-17',
    start: '14:00',
    end: '16:00',
    name: PROFILE.name,
    studentId: PROFILE.studentId,
    createdAt: '2026-11-16T10:00:00.000Z',
    status: STATUS.PENDING,
    ...over
  };
}

/* ---------------- 状态机 ---------------- */

test('状态：未到开始时间 = 待使用', () => {
  const b = booking();
  assert.equal(statusOf(b, new Date(2026, 10, 17, 13, 0, 0)), STATUS.PENDING);
});

test('状态：恰好到开始时间 = 使用中（临界规则）', () => {
  const b = booking();
  assert.equal(statusOf(b, new Date(2026, 10, 17, 14, 0, 0)), STATUS.ONGOING);
});

test('状态：恰好到结束时间 = 已结束（临界规则）', () => {
  const b = booking();
  assert.equal(statusOf(b, new Date(2026, 10, 17, 16, 0, 0)), STATUS.DONE);
});

test('状态：已取消永远保持已取消，即使时间已过', () => {
  const b = booking({ status: STATUS.CANCELLED });
  assert.equal(statusOf(b, new Date(2026, 11, 1, 10, 0, 0)), STATUS.CANCELLED);
});

test('只有待使用能取消（T13）', () => {
  const now = new Date(2026, 10, 17, 14, 30, 0); // 使用中
  assert.equal(isCancelable(booking(), now), false);
  assert.equal(isCancelable(booking(), new Date(2026, 10, 17, 13, 0, 0)), true);
});

/* ---------------- 冲突 ---------------- */

test('同座位同日期相邻时段不冲突（T01）', () => {
  const existing = booking();
  const hit = findSeatConflict([existing], {
    date: '2026-11-17', seatId: 'A-03', start: '16:00', end: '18:00'
  });
  assert.equal(hit, null);
});

test('同座位同日期重叠时段冲突（T02）', () => {
  const existing = booking();
  const hit = findSeatConflict([existing], {
    date: '2026-11-17', seatId: 'A-03', start: '15:00', end: '17:00'
  });
  assert.ok(hit);
});

test('已取消的预约不参与冲突判断', () => {
  const existing = booking({ status: STATUS.CANCELLED });
  const hit = findSeatConflict([existing], {
    date: '2026-11-17', seatId: 'A-03', start: '15:00', end: '17:00'
  });
  assert.equal(hit, null);
});

test('同一用户同一时段只能约一个座位（T03）', () => {
  const existing = booking();
  const hit = findUserConflict([existing], {
    date: '2026-11-17', seatId: 'B-06', start: '15:00', end: '16:00'
  }, PROFILE);
  assert.ok(hit, '换座位也不行');
});

test('同一用户相邻时段可以连约', () => {
  const existing = booking();
  const hit = findUserConflict([existing], {
    date: '2026-11-17', seatId: 'B-06', start: '16:00', end: '17:00'
  }, PROFILE);
  assert.equal(hit, null);
});

test('不同日期的同一时段不算冲突', () => {
  const existing = booking();
  const hit = findSeatConflict([existing], {
    date: '2026-11-18', seatId: 'A-03', start: '14:00', end: '16:00'
  });
  assert.equal(hit, null);
});

/* ---------------- 时段校验 ---------------- */

test('超出开放时间被拒', () => {
  const r = validateSlot({ date: '2026-11-17', start: '07:30', end: '09:30' }, new Date(2026, 10, 16, 10, 0, 0));
  assert.equal(r.ok, false);
  assert.equal(r.code, 'OUT_OF_HOURS');
});

test('超过 4 小时被拒', () => {
  const r = validateSlot({ date: '2026-11-17', start: '08:00', end: '13:00' }, new Date(2026, 10, 16, 10, 0, 0));
  assert.equal(r.ok, false);
  assert.equal(r.code, 'TOO_LONG');
});

test('结束早于开始被拒', () => {
  const r = validateSlot({ date: '2026-11-17', start: '16:00', end: '15:00' }, new Date(2026, 10, 16, 10, 0, 0));
  assert.equal(r.ok, false);
  assert.equal(r.code, 'BAD_RANGE');
});

test('今天约已经过去的时段被拒', () => {
  const now = new Date(2026, 11, 3, 14, 2, 0);
  const r = validateSlot({ date: '2026-12-03', start: '14:00', end: '16:00' }, now);
  assert.equal(r.ok, false);
  assert.equal(r.code, 'PAST');
});

/* ---------------- 完整校验 ---------------- */

test('完整校验：没座位 → NO_SEAT', () => {
  const r = validateBooking({ date: '2026-11-17', start: '14:00', end: '16:00' }, [], PROFILE,
    new Date(2026, 10, 16, 10, 0, 0));
  assert.equal(r.code, 'NO_SEAT');
});

test('完整校验：没资料 → NO_PROFILE', () => {
  const r = validateBooking(
    { date: '2026-11-17', start: '14:00', end: '16:00', seatId: 'A-03' },
    [], { name: '', studentId: '' }, new Date(2026, 10, 16, 10, 0, 0)
  );
  assert.equal(r.code, 'NO_PROFILE');
});

test('完整校验：座位被占 → SEAT_TAKEN', () => {
  const r = validateBooking(
    { date: '2026-11-17', start: '15:00', end: '17:00', seatId: 'A-03' },
    [booking()], PROFILE, new Date(2026, 10, 16, 10, 0, 0)
  );
  assert.equal(r.code, 'SEAT_TAKEN');
});

test('完整校验：全通过 → ok', () => {
  const r = validateBooking(
    { date: '2026-11-17', start: '16:00', end: '18:00', seatId: 'A-03' },
    [booking()], PROFILE, new Date(2026, 10, 16, 10, 0, 0)
  );
  assert.equal(r.ok, true);
});

/* ---------------- 构造与取消 ---------------- */

test('createBooking 由开始时间推结束时间', () => {
  const seat = { id: 'A-03', no: 'A-03', area: 'A', features: [] };
  const b = createBooking({ seat, date: '2026-11-17', start: '14:00', hours: 2, profile: PROFILE },
    new Date(2026, 10, 16, 10, 0, 0));
  assert.equal(b.end, '16:00');
  assert.equal(b.status, STATUS.PENDING);
  assert.match(b.code, /^JY\d{4}[A-Z2-9]{4}$/);
});

test('endTimeOf 处理跨整点', () => {
  assert.equal(endTimeOf('21:00', 1), '22:00');
  assert.equal(endTimeOf('08:30', 3), '11:30');
});

test('取消只改状态，不删记录', () => {
  const list = cancelBooking([booking()], 'b1');
  assert.equal(list.length, 1);
  assert.equal(list[0].status, STATUS.CANCELLED);
});

test('预约码不带易混字符 I/O/0/1', () => {
  for (let i = 0; i < 30; i += 1) {
    const code = makeBookingCode('2026-11-17');
    assert.equal(/[IO01]/.test(code.slice(6)), false, `码 ${code} 含易混字符`);
  }
});

/* ---------------- 分组与筛选 ---------------- */

test('按日期分组并各自按开始时间排序', () => {
  const list = [
    booking({ id: 'b1', start: '16:00', end: '18:00' }),
    booking({ id: 'b2', start: '09:00', end: '11:00' }),
    booking({ id: 'b3', date: '2026-11-18', start: '10:00', end: '12:00' })
  ];
  const groups = groupByDate(list);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].date, '2026-11-17');
  assert.deepEqual(groups[0].list.map((b) => b.start), ['09:00', '16:00']);
});

test('筛选：按实时状态', () => {
  const now = new Date(2026, 10, 17, 15, 0, 0);
  const list = [booking({ id: 'b1' }), booking({ id: 'b2', start: '09:00', end: '11:00' })];
  assert.equal(filterBookings(list, 'all', now).length, 2);
  assert.equal(filterBookings(list, STATUS.ONGOING, now).length, 1);
  assert.equal(filterBookings(list, STATUS.DONE, now).length, 1);
  assert.equal(filterBookings(list, STATUS.PENDING, now).length, 0);
});

/* ---------------- 统计 ---------------- */

test('统计：已取消不计入（4.2 C）', () => {
  const now = new Date(2026, 11, 3, 20, 0, 0);
  const list = [
    booking({ id: 'b1', date: '2026-12-01', start: '09:00', end: '11:00', status: STATUS.DONE }),
    booking({ id: 'b2', date: '2026-12-01', start: '14:00', end: '16:00', status: STATUS.CANCELLED })
  ];
  const s = summarize(list, now);
  assert.equal(s.totalCount, 1);
  assert.equal(s.totalMinutes, 120);
  assert.equal(s.totalHours, 2);
});

test('统计：待使用不计入累计时长', () => {
  const now = new Date(2026, 11, 3, 10, 0, 0);
  const list = [
    booking({ id: 'b1', date: '2026-12-01', start: '09:00', end: '11:00', status: STATUS.DONE }),
    booking({ id: 'b2', date: '2026-12-05', start: '09:00', end: '11:00' })
  ];
  const s = summarize(list, now);
  assert.equal(s.totalMinutes, 120, '只有已结束的 2 小时');
  assert.equal(s.pendingCount, 1);
});

test('统计：最常去区域', () => {
  const now = new Date(2026, 11, 10, 23, 0, 0);
  const list = [
    booking({ id: 'b1', date: '2026-12-01', start: '09:00', end: '10:00', area: 'B', status: STATUS.DONE }),
    booking({ id: 'b2', date: '2026-12-02', start: '09:00', end: '10:00', area: 'B', status: STATUS.DONE }),
    booking({ id: 'b3', date: '2026-12-03', start: '09:00', end: '10:00', area: 'A', status: STATUS.DONE })
  ];
  assert.equal(summarize(list, now).favoriteArea, 'B');
});

test('近 7 天：长度 7，最后一天是今天', () => {
  const now = new Date(2026, 11, 3, 10, 0, 0);
  const days = last7Days([], now);
  assert.equal(days.length, 7);
  assert.equal(days[6].date, '2026-12-03');
  assert.equal(days[0].date, '2026-11-27');
});