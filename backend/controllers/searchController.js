// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-04 | 大模型：GLM-5.3-Flash
// 全局搜索：消息 / 好友 / 动态 LIKE 模糊搜索
const { pool } = require('../config/db');
const { ok, fail } = require('../utils/helper');

// GET /api/search?kw=关键词（免登录）
exports.search = async (req, res) => {
  const kw = req.query.kw === undefined ? '' : String(req.query.kw).trim();
  try {
    const like = `%${kw}%`;
    const [messages] = await pool.query(
      `SELECT m.id, m.friend_id, f.name AS friend_name, m.content, m.is_me, m.send_time
       FROM zyt_messages m LEFT JOIN zyt_friends f ON f.id = m.friend_id
       WHERE m.content LIKE ?
       ORDER BY m.send_time DESC LIMIT 20`,
      [like]
    );
    const [friends] = await pool.query(
      `SELECT id, name, avatar_color, group_name, remark, online
       FROM zyt_friends
       WHERE name LIKE ? OR remark LIKE ? OR group_name LIKE ?
       ORDER BY id ASC LIMIT 20`,
      [like, like, like]
    );
    const [dynamics] = await pool.query(
      `SELECT id, author, avatar_color, content, likes, comments, create_time
       FROM zyt_dynamics
       WHERE content LIKE ? OR author LIKE ?
       ORDER BY create_time DESC LIMIT 20`,
      [like, like]
    );
    ok(res, { messages, friends, dynamics });
  } catch (e) {
    fail(res, '搜索失败');
  }
};
