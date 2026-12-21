/**
 * ui/profile.js —— 个人资料（姓名 / 学号）
 *
 * 单独一个模块的理由：
 * 三个页面都要判断「资料填了没有」，而且填完要能立刻在页头显示。
 * 如果各页自己写一遍校验，迟早出现「A 页允许 2 个字、B 页要求 3 个字」。
 */

export const NAME_MAX = 20;
export const SID_MAX = 20;

/**
 * 校验资料。
 * 返回 { ok, errors: { name?, studentId? } }
 */
export function validateProfile(profile) {
  const errors = {};
  const name = (profile?.name || '').trim();
  const sid = (profile?.studentId || '').trim();

  if (!name) errors.name = '请填写姓名';
  else if (name.length > NAME_MAX) errors.name = `姓名不能超过 ${NAME_MAX} 个字`;

  if (!sid) errors.studentId = '请填写学号';
  else if (!/^[A-Za-z0-9]{4,20}$/.test(sid)) errors.studentId = '学号应为 4–20 位字母或数字';

  return { ok: Object.keys(errors).length === 0, errors };
}

/**
 * 清洗输入。
 *
 * 为什么只做 trim + 截断，不做「过滤特殊字符」：
 * 姓名里出现 < > & 是合法的（少数民族姓名转写、外籍学生），
 * 把它们删掉是错的；正确做法是**输出时转义**（渲染一律用 textContent）。
 * 这里只挡住长度和首尾空白。
 */
export function sanitizeProfile(profile) {
  return {
    name: (profile?.name || '').trim().slice(0, NAME_MAX),
    studentId: (profile?.studentId || '').trim().slice(0, SID_MAX)
  };
}

/** 资料是否齐全（决定「确认预约」能不能点） */
export function isProfileReady(profile) {
  return validateProfile(profile).ok;
}

/** 页头显示：有名字显示名字，没有显示「未填写」 */
export function profileLabel(profile) {
  const name = (profile?.name || '').trim();
  return name ? `${name} · ${profile.studentId || '未填学号'}` : '未填写资料';
}