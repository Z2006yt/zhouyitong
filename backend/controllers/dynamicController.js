// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-18 | 大模型：GLM-5.3-Flash
// 动态模块：动态列表 / 发布动态 / 点赞
const { pool } = require('../config/db');
const { ok, fail, parsePage } = require('../utils/helper');

// GET /api/dynamics/list?page=1&size=10（免登录）按创建时间倒序
exports.list = async (req, res) => {
  const { page, size, offset } = parsePage(req.query, 10);
  try {
    const [cnt] = await pool.query('SELECT COUNT(*) AS c FROM zyt_dynamics');
    const [rows] = await pool.query(
      'SELECT id, author, avatar_color, content, likes, comments, create_time FROM zyt_dynamics ORDER BY create_time DESC, id DESC LIMIT ? OFFSET ?',
      [size, offset]
    );
    ok(res, { total: cnt[0].c, list: rows });
  } catch (e) {
    fail(res, '获取动态列表失败');
  }
};

// POST /api/dynamics/publish（需 token）body: { content } 用当前用户昵称作为 author
exports.publish = async (req, res) => {
  const { content } = req.body || {};
  if (!content || !String(content).trim()) return fail(res, '动态内容不能为空');
  const text = String(content).trim();
  if (text.length > 500) return fail(res, '动态内容过长（最多500字符）');
  try {
    const [users] = await pool.query('SELECT id, nickname, avatar_color FROM zyt_users WHERE id = ?', [req.userId]);
    if (users.length === 0) return fail(res, '未登录', 401);
    const u = users[0];
    const [ret] = await pool.query(
      'INSERT INTO zyt_dynamics (author, avatar_color, content, likes, comments, create_time) VALUES (?, ?, ?, 0, 0, NOW())',
      [u.nickname, u.avatar_color, text]
    );
    const [rows] = await pool.query(
      'SELECT id, author, avatar_color, content, likes, comments, create_time FROM zyt_dynamics WHERE id = ?',
      [ret.insertId]
    );
    ok(res, rows[0]);
  } catch (e) {
    fail(res, '发布失败');
  }
};

// POST /api/dynamics/like?id=1（需 token）likes+1，返回最新 likes
exports.like = async (req, res) => {
  const id = parseInt(req.query.id !== undefined ? req.query.id : (req.body && req.body.id), 10);
  if (!Number.isInteger(id) || id < 1) return fail(res, '动态不存在');
  const cancel = !!(req.body && req.body.cancel);  // true = 取消赞
  try {
    const sql = cancel
      ? 'UPDATE zyt_dynamics SET likes = GREATEST(likes - 1, 0) WHERE id = ?'
      : 'UPDATE zyt_dynamics SET likes = likes + 1 WHERE id = ?';
    const [ret] = await pool.query(sql, [id]);
    if (ret.affectedRows === 0) return fail(res, '动态不存在');
    const [rows] = await pool.query('SELECT likes FROM zyt_dynamics WHERE id = ?', [id]);
    ok(res, { likes: rows[0].likes });
  } catch (e) {
    fail(res, '点赞失败');
  }
};
