/**
 * tests/date.test.mjs —— 日期与时间规则
 * 运行：node --test tests/
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  toLocalISO, parseLocalDate, addDays, diffDays,
  minutesOfTime, timeFromMinutes, nowMinutes,
  buildStartOptions, allowedDurations, isOverlap, isBookableDate,
  OPEN_MIN, CLOSE_MIN
} from '../js/core/date.js';

test('toLocalISO 用本地时区，不用 UTC', () => {
  // 东八区 2026-11-17 00:30 —— toISOString() 会给出 11-16，这是最经典的坑
  const d = new Date(2026, 10, 17, 0, 30, 0);
  assert.equal(toLocalISO(d), '2026-11-17');
});

test('parseLocalDate 得到本地零点，不是 UTC 零点', () => {
  const d = parseLocalDate('2026-11-17');
  assert.equal(d.getFullYear(), 2026);
  assert.equal(d.getMonth(), 10);
  assert.equal(d.getDate(), 17);
  assert.equal(d.getHours(), 0);
});

test('addDays 能跨月、跨年', () => {
  assert.equal(addDays('2026-11-30', 1), '2026-12-01');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(addDays('2028-03-01', -1), '2028-02-29'); // 闰年
});

test('diffDays 算的是自然日差', () => {
  assert.equal(diffDays('2026-11-17', '2026-11-20'), 3);
  assert.equal(diffDays('2026-11-20', '2026-11-17'), -3);
});

test('时间与分钟互转', () => {
  assert.equal(minutesOfTime('08:00'), 480);
  assert.equal(minutesOfTime('21:30'), 1290);
  assert.equal(timeFromMinutes(870), '14:30');
  assert.equal(timeFromMinutes(480), '08:00');
  assert.equal(timeFromMinutes(0), '00:00');
});

test('nowMinutes 只看时分', () => {
  assert.equal(nowMinutes(new Date(2026, 10, 17, 14, 2, 59)), 842);
});

test('开始时间候选项：08:00 到 21:00，每 30 分钟一档', () => {
  const list = buildStartOptions('2026-12-10', new Date(2026, 11, 3, 10, 0, 0));
  assert.equal(list[0].value, '08:00');
  assert.equal(list[list.length - 1].value, '21:00');
  assert.equal(list.length, ((CLOSE_MIN - 60 - OPEN_MIN) / 30) + 1);
});

test('今天必须至少提前 5 分钟（T04）', () => {
  const now = new Date(2026, 11, 3, 14, 2, 0); // 14:02
  const list = buildStartOptions('2026-12-03', now);
  const at14 = list.find((o) => o.value === '14:00');
  const at1430 = list.find((o) => o.value === '14:30');
  assert.equal(at14.disabled, true, '14:00 已过，应不可选');
  assert.equal(at1430.disabled, false, '14:30 仍在 5 分钟之外，应可选');
});

test('未来日期不受「提前 5 分钟」限制', () => {
  const now = new Date(2026, 11, 3, 14, 2, 0);
  const list = buildStartOptions('2026-12-04', now);
  assert.equal(list.every((o) => !o.disabled), true);
});

test('21:00 只能选 1 小时（T05）', () => {
  assert.deepEqual(allowedDurations(minutesOfTime('21:00')), [1]);
  assert.deepEqual(allowedDurations(minutesOfTime('20:30')), [1]);
  assert.deepEqual(allowedDurations(minutesOfTime('20:00')), [1, 2]);
  assert.deepEqual(allowedDurations(minutesOfTime('08:00')), [1, 2, 3, 4]);
  assert.deepEqual(allowedDurations(minutesOfTime('18:00')), [1, 2, 3, 4]);
  assert.deepEqual(allowedDurations(minutesOfTime('19:00')), [1, 2, 3]);
});

test('半开区间：相邻不算冲突（T01）', () => {
  assert.equal(isOverlap(840, 960, 960, 1080), false, '14-16 与 16-18 相邻，不冲突');
});

test('半开区间：重叠算冲突（T02）', () => {
  assert.equal(isOverlap(840, 960, 900, 1020), true, '14-16 与 15-17 重叠');
});

test('区间包含也必须判为冲突', () => {
  assert.equal(isOverlap(840, 1080, 900, 960), true, '15-16 落在 14-18 里面');
  assert.equal(isOverlap(900, 960, 840, 1080), true, '反过来同样冲突');
});

test('可预约日期范围：今天起 7 天（T06）', () => {
  const now = new Date(2026, 11, 3, 10, 0, 0);
  assert.equal(isBookableDate('2026-12-03', now), true, '今天可以');
  assert.equal(isBookableDate('2026-12-09', now), true, '第 7 天可以');
  assert.equal(isBookableDate('2026-12-10', now), false, '第 8 天不行');
  assert.equal(isBookableDate('2026-12-02', now), false, '昨天不行');
});