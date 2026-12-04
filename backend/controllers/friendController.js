// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-04 | 大模型：GLM-5.3-Flash
// 好友模块：好友列表 / 好友详情
const { pool } = require('../config/db');
const { ok, fail } = require('../utils/helper');

// GET /api/friends/list（免登录）
exports.list = async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, avatar_color, group_name, remark, online FROM zyt_friends ORDER BY id ASC'
    );
    ok(res, { list: rows });
  } catch (e) {
    fail(res, '获取好友列表失败');
  }
};

// GET /api/friends/detail?id=1（免登录）
exports.detail = async (req, res) => {
  const id = parseInt(req.query.id, 10);
  if (!Number.isInteger(id) || id < 1) return fail(res, '好友不存在');
  try {
    const [rows] = await pool.query(
      'SELECT id, name, avatar_color, group_name, remark, online, user_id, create_time FROM zyt_friends WHERE id = ?',
      [id]
    );
    if (rows.length === 0) return fail(res, '好友不存在');
    ok(res, rows[0]);
  } catch (e) {
    fail(res, '获取好友详情失败');
  }
};
