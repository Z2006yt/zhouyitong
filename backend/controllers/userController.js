// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-04 | 大模型：GLM-5.3-Flash
// 用户模块：注册 / 登录 / 个人信息 / 资料修改
const { pool } = require('../config/db');
const { md5, generateToken, ok, fail } = require('../utils/helper');

const USER_FIELDS = 'id, username, nickname, avatar_color, status, sign, role, create_time';

function pickUser(row) {
  return {
    id: row.id,
    username: row.username,
    nickname: row.nickname,
    avatar_color: row.avatar_color,
    status: row.status,
    sign: row.sign,
    role: row.role
  };
}

// POST /api/user/register { username, nickname, password }
exports.register = async (req, res) => {
  const { username, nickname, password } = req.body || {};
  if (!username || !nickname || !password) return fail(res, '参数不完整，需要 username、nickname、password');
  const name = String(username).trim();
  const nick = String(nickname).trim();
  if (name.length > 20) return fail(res, '用户名过长（最多20字符）');
  if (nick.length > 30) return fail(res, '昵称过长（最多30字符）');
  try {
    const [exists] = await pool.query('SELECT id FROM zyt_users WHERE username = ?', [name]);
    if (exists.length > 0) return fail(res, '用户名已存在');
    const [ret] = await pool.query(
      'INSERT INTO zyt_users (username, password, nickname, avatar_color, status, sign, role, create_time) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())',
      [name, md5(password), nick, Math.floor(Math.random() * 8), '在线', '', 'user']
    );
    const [rows] = await pool.query(`SELECT ${USER_FIELDS} FROM zyt_users WHERE id = ?`, [ret.insertId]);
    const user = pickUser(rows[0]);
    ok(res, { token: generateToken(user.id), user });
  } catch (e) {
    fail(res, '注册失败');
  }
};

// POST /api/user/login { username, password }
exports.login = async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return fail(res, '参数不完整，需要 username、password');
  try {
    const [rows] = await pool.query(
      'SELECT id, username, password, nickname, avatar_color, status, sign, role FROM zyt_users WHERE username = ?',
      [String(username).trim()]
    );
    if (rows.length === 0 || rows[0].password !== md5(password)) {
      return fail(res, '用户名或密码错误');
    }
    const user = pickUser(rows[0]);
    ok(res, { token: generateToken(user.id), user });
  } catch (e) {
    fail(res, '登录失败');
  }
};

// GET /api/user/info（需 token）
exports.info = async (req, res) => {
  try {
    const [rows] = await pool.query(`SELECT ${USER_FIELDS} FROM zyt_users WHERE id = ?`, [req.userId]);
    if (rows.length === 0) return fail(res, '未登录', 401);
    ok(res, pickUser(rows[0]));
  } catch (e) {
    fail(res, '获取用户信息失败');
  }
};

// PUT /api/user/profile（需 token）body: { nickname, sign, avatar_color }
exports.profile = async (req, res) => {
  const { nickname, sign, avatar_color } = req.body || {};
  const sets = [];
  const params = [];
  if (nickname !== undefined && nickname !== null && String(nickname).trim() !== '') {
    if (String(nickname).trim().length > 30) return fail(res, '昵称过长（最多30字符）');
    sets.push('nickname = ?');
    params.push(String(nickname).trim());
  }
  if (sign !== undefined && sign !== null) {
    if (String(sign).length > 100) return fail(res, '个性签名过长（最多100字符）');
    sets.push('sign = ?');
    params.push(String(sign));
  }
  if (avatar_color !== undefined && avatar_color !== null && avatar_color !== '') {
    const c = Number(avatar_color);
    if (!Number.isInteger(c) || c < 0 || c > 7) return fail(res, 'avatar_color 取值 0-7');
    sets.push('avatar_color = ?');
    params.push(c);
  }
  if (sets.length === 0) return fail(res, '无可更新字段');
  try {
    params.push(req.userId);
    await pool.query(`UPDATE zyt_users SET ${sets.join(', ')} WHERE id = ?`, params);
    const [rows] = await pool.query(`SELECT ${USER_FIELDS} FROM zyt_users WHERE id = ?`, [req.userId]);
    if (rows.length === 0) return fail(res, '用户不存在');
    ok(res, pickUser(rows[0]));
  } catch (e) {
    fail(res, '资料更新失败');
  }
};
