// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-04 | 大模型：GLM-5.3-Flash
// 消息模块：会话列表 / 聊天详情 / 发送消息
const { pool } = require('../config/db');
const { ok, fail, parsePage } = require('../utils/helper');

// GET /api/messages/list?page=1&size=20（免登录）
// 按最后一条消息时间倒序；unread 按 friend_id 伪随机 0-4
exports.list = async (req, res) => {
  const { page, size, offset } = parsePage(req.query, 20);
  try {
    const [cnt] = await pool.query('SELECT COUNT(*) AS c FROM zyt_friends');
    const total = cnt[0].c;
    const [rows] = await pool.query(
      `SELECT f.id AS friend_id, f.name, f.avatar_color, f.group_name, f.remark,
              m.content AS last_content, m.send_time AS last_time
       FROM zyt_friends f
       LEFT JOIN zyt_messages m ON m.id = (
         SELECT id FROM zyt_messages WHERE friend_id = f.id ORDER BY send_time DESC, id DESC LIMIT 1
       )
       ORDER BY m.send_time DESC, f.id ASC
       LIMIT ? OFFSET ?`,
      [size, offset]
    );
    const list = rows.map((r) => ({
      friend_id: r.friend_id,
      name: r.name,
      avatar_color: r.avatar_color,
      group_name: r.group_name,
      remark: r.remark,
      last_content: r.last_content || '',
      last_time: r.last_time || '',
      unread: (r.friend_id * 3 + 1) % 5
    }));
    ok(res, { total, list });
  } catch (e) {
    fail(res, '获取消息列表失败');
  }
};

// GET /api/messages/detail?fid=1&page=1&size=50（免登录）消息正序
exports.detail = async (req, res) => {
  const fid = parseInt(req.query.fid, 10);
  if (!Number.isInteger(fid) || fid < 1) return fail(res, '好友不存在');
  const { page, size, offset } = parsePage(req.query, 50);
  try {
    const [friends] = await pool.query(
      'SELECT id, name, avatar_color, group_name, remark FROM zyt_friends WHERE id = ?',
      [fid]
    );
    if (friends.length === 0) return fail(res, '好友不存在');
    const [rows] = await pool.query(
      'SELECT id, content, is_me, send_time FROM zyt_messages WHERE friend_id = ? ORDER BY send_time ASC, id ASC LIMIT ? OFFSET ?',
      [fid, size, offset]
    );
    ok(res, { friend: friends[0], list: rows });
  } catch (e) {
    fail(res, '获取消息详情失败');
  }
};

// POST /api/messages/send（需 token）body: { fid, content }
exports.send = async (req, res) => {
  const { fid, content } = req.body || {};
  const id = parseInt(fid, 10);
  if (!Number.isInteger(id) || id < 1) return fail(res, '好友不存在');
  if (!content || !String(content).trim()) return fail(res, '消息内容不能为空');
  const text = String(content).trim();
  if (text.length > 500) return fail(res, '消息内容过长（最多500字符）');
  try {
    const [friends] = await pool.query('SELECT id FROM zyt_friends WHERE id = ?', [id]);
    if (friends.length === 0) return fail(res, '好友不存在');
    await pool.query(
      'INSERT INTO zyt_messages (friend_id, content, is_me, send_time) VALUES (?, ?, 1, NOW())',
      [id, text]
    );
    ok(res, { msg: '发送成功' });
  } catch (e) {
    fail(res, '发送失败');
  }
};
