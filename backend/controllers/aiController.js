// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-11 | 大模型：GLM-5.3-Flash
// AI 助手升级：多轮对话上下文管理 + 会话持久化（zyt_ai_sessions/zyt_ai_messages）+ Token 用量统计 + 请求日志留证
// 密钥/地址/模型优先读 LLM_*，为空回退旧 AI_*（AI_API_URL 是完整 chat/completions 地址，LLM_BASE_URL 是 /v1 根路径，兼容结尾斜杠）
// 错误码统一：大模型响应超时 code:5002；大模型调用失败 code:5001；未配置密钥时降级本地模拟回复（mock，token 按 content.length/2 估算）
const { pool } = require('../config/db');
const { ok, fail } = require('../utils/helper');

const SYSTEM_PROMPT = '你是QQ内置AI助手"小叙"，回答简洁友好，使用中文，不超过200字。';
const HISTORY_LIMIT = 10; // 上下文最多携带最近 10 条历史
const CONTEXT_LIMIT = 2000; // 历史字符总量上限，超出最早的压缩为一条中文摘要
const LLM_TIMEOUT_MS = 30000; // LLM 30 秒超时（AbortController）

const MOCK_REPLIES = [
  '我在呢～有什么想聊的都可以跟我说说呀～',
  '这个问题问得好！我的建议是：先把大目标拆成小步骤，一步一步来～',
  '哈哈，被你问住啦，不过我可以说说我的看法：多尝试、多总结，总会有收获的！',
  '听起来今天过得不错嘛～继续保持这份好心情哦！',
  '别着急，慢慢来。要不要先喝口水，休息一下再继续？',
  '收到收到～如果你在学习上遇到难题，也可以试试拆解知识点逐个击破！',
  '好嘞，我记下啦。还有什么想说的尽管说，我一直都在～'
];

function mockReply(message) {
  const i = Math.floor(Math.random() * MOCK_REPLIES.length);
  const base = MOCK_REPLIES[i];
  const text = String(message || '').trim();
  return text ? `${base}（关于「${text.slice(0, 20)}」）` : base;
}

// 归一化 LLM 配置：优先 LLM_*，为空回退 AI_*；统一输出完整 chat/completions 地址
function getLlmConfig() {
  const key = (process.env.LLM_API_KEY || '').trim() || (process.env.AI_API_KEY || '').trim();
  let base = (process.env.LLM_BASE_URL || '').trim();
  if (!base) {
    // AI_API_URL 是完整 chat/completions 地址 → 去掉尾部 /chat/completions 得到根路径
    base = (process.env.AI_API_URL || '').trim().replace(/\/chat\/completions\/?$/i, '');
  }
  base = base.replace(/\/+$/, ''); // 兼容结尾斜杠：/v1/、/v1// 等
  const model = (process.env.LLM_MODEL || '').trim() || (process.env.AI_MODEL || '').trim() || 'qwen-turbo';
  return { key, url: `${base}/chat/completions`, model };
}

// token 估算：mock 模式按 content.length/2 取整
function estimateTokens(text) {
  return Math.round(String(text || '').length / 2);
}

// 组装上下文：历史字符总量 >2000 时，从最新往前保留累计 ≤2000 字符的部分，最早超出部分压缩为一条中文摘要
function buildContext(history) {
  const total = history.reduce((sum, m) => sum + String(m.content).length, 0);
  if (total <= CONTEXT_LIMIT) return { kept: history, summary: null };
  const kept = [];
  let acc = 0;
  for (let i = history.length - 1; i >= 0; i--) {
    const len = String(history[i].content).length;
    if (acc + len > CONTEXT_LIMIT && kept.length > 0) break;
    acc += len;
    kept.unshift(history[i]);
  }
  const overflow = history.slice(0, history.length - kept.length);
  const parts = overflow.map(
    (m) => `${m.role === 'assistant' ? '助手解答' : '用户询问'}：${String(m.content).slice(0, 50)}`
  );
  const summary = `此前对话：${parts.join('；')}`.slice(0, 800);
  return { kept, summary };
}

// POST /api/ai/chat（需 token）body: { session_id?, message }
exports.chat = async (req, res) => {
  const body = req.body || {};
  const message = String(body.message === undefined || body.message === null ? '' : body.message).trim();
  if (!message) return fail(res, '消息内容不能为空');
  if (message.length > 500) return fail(res, '消息内容不能超过500字');

  try {
    // 会话：session_id 缺省时自动创建（标题取消息前12字）；传入时校验归属当前用户
    let sessionId = parseInt(body.session_id, 10);
    if (Number.isInteger(sessionId) && sessionId > 0) {
      const [own] = await pool.query('SELECT id FROM zyt_ai_sessions WHERE id = ? AND user_id = ?', [
        sessionId,
        req.userId
      ]);
      if (own.length === 0) return fail(res, '会话不存在或无权访问');
    } else {
      const [ret] = await pool.query('INSERT INTO zyt_ai_sessions (user_id, title) VALUES (?, ?)', [
        req.userId,
        message.slice(0, 12)
      ]);
      sessionId = ret.insertId;
    }

    // 历史：最近 10 条（正序），超出 2000 字符的最早部分压缩为摘要
    const [histRows] = await pool.query(
      'SELECT role, content FROM (SELECT id, role, content FROM zyt_ai_messages WHERE session_id = ? ORDER BY id DESC LIMIT 10) t ORDER BY id ASC',
      [sessionId]
    );
    const { kept, summary } = buildContext(histRows);

    // messages 数组：system 人设 + [摘要] + 保留历史 + 本轮消息
    const messages = [{ role: 'system', content: SYSTEM_PROMPT }];
    if (summary) messages.push({ role: 'user', content: summary });
    for (const h of kept) messages.push({ role: h.role === 'assistant' ? 'assistant' : 'user', content: h.content });
    messages.push({ role: 'user', content: message });

    // 请求日志留证
    console.log('【LLM请求日志】', new Date().toLocaleString('zh-CN'), `会话id=${sessionId}`, messages);

    const { key, url, model } = getLlmConfig();
    let reply = null;
    let mode = 'mock';
    let tokensIn = 0;
    let tokensOut = 0;

    if (!key) {
      // 未配置密钥：本地模拟回复，token 按 content.length/2 估算
      reply = mockReply(message);
      tokensIn = estimateTokens(message);
      tokensOut = estimateTokens(reply);
    } else {
      // 调用 LLM（30 秒超时，AbortController）
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS);
      let json = null;
      try {
        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
          body: JSON.stringify({ model, messages, stream: false }),
          signal: controller.signal
        });
        json = await resp.json().catch(() => null);
        const content = json && json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content;
        if (!content) throw new Error((json && json.error && json.error.message) || `HTTP状态码 ${resp.status}`);
        reply = content;
      } catch (e) {
        if (e.name === 'AbortError') return fail(res, '大模型响应超时', 5002);
        return fail(res, `大模型调用失败：${e.message}`, 5001);
      } finally {
        clearTimeout(timer);
      }
      mode = 'llm';
      const usage = (json && json.usage) || {};
      tokensIn = Number(usage.prompt_tokens) || estimateTokens(messages.map((m) => m.content).join(''));
      tokensOut = Number(usage.completion_tokens) || estimateTokens(reply);
    }

    // 响应日志留证
    console.log('【LLM响应日志】', reply, { prompt_tokens: tokensIn, completion_tokens: tokensOut, mode });

    // 落库：user 消息 + assistant 回复（token 用量计入 assistant 行）
    await pool.query('INSERT INTO zyt_ai_messages (session_id, role, content) VALUES (?, ?, ?)', [
      sessionId,
      'user',
      message
    ]);
    await pool.query(
      'INSERT INTO zyt_ai_messages (session_id, role, content, tokens_in, tokens_out) VALUES (?, ?, ?, ?, ?)',
      [sessionId, 'assistant', reply, tokensIn, tokensOut]
    );

    ok(res, { session_id: sessionId, reply, mode, usage: { tokens_in: tokensIn, tokens_out: tokensOut } });
  } catch (e) {
    fail(res, '发送失败，请稍后重试');
  }
};

// GET /api/ai/sessions（需 token）：当前用户会话列表（含最近消息时间），按最近消息时间倒序
exports.sessions = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT s.id, s.title, s.create_time, MAX(m.create_time) AS last_message
       FROM zyt_ai_sessions s
       LEFT JOIN zyt_ai_messages m ON m.session_id = s.id
       WHERE s.user_id = ?
       GROUP BY s.id, s.title, s.create_time
       ORDER BY COALESCE(MAX(m.create_time), s.create_time) DESC, s.id DESC`,
      [req.userId]
    );
    ok(res, { list: rows });
  } catch (e) {
    fail(res, '获取会话列表失败');
  }
};

// GET /api/ai/sessions/:id/messages（需 token，校验归属）：该会话全部消息（按时间正序）
exports.sessionMessages = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id < 1) return fail(res, '会话不存在或无权访问');
  try {
    const [own] = await pool.query('SELECT id, title FROM zyt_ai_sessions WHERE id = ? AND user_id = ?', [
      id,
      req.userId
    ]);
    if (own.length === 0) return fail(res, '会话不存在或无权访问');
    const [rows] = await pool.query(
      'SELECT id, role, content, tokens_in, tokens_out, create_time FROM zyt_ai_messages WHERE session_id = ? ORDER BY id ASC',
      [id]
    );
    ok(res, { session: own[0], list: rows });
  } catch (e) {
    fail(res, '获取会话消息失败');
  }
};

// PUT /api/ai/sessions/:id（需 token，校验归属）body: { title } 重命名会话
exports.renameSession = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id < 1) return fail(res, '会话不存在或无权访问');
  const title = String((req.body && req.body.title) || '').trim();
  if (!title) return fail(res, '会话标题不能为空');
  if (title.length > 60) return fail(res, '会话标题不能超过60字');
  try {
    const [ret] = await pool.query('UPDATE zyt_ai_sessions SET title = ? WHERE id = ? AND user_id = ?', [
      title,
      id,
      req.userId
    ]);
    if (ret.affectedRows === 0) return fail(res, '会话不存在或无权访问');
    const [rows] = await pool.query('SELECT id, user_id, title, create_time FROM zyt_ai_sessions WHERE id = ?', [id]);
    ok(res, rows[0]);
  } catch (e) {
    fail(res, '重命名失败');
  }
};

// DELETE /api/ai/sessions/:id（需 token，校验归属）：删除会话及其全部消息
exports.deleteSession = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id < 1) return fail(res, '会话不存在或无权访问');
  try {
    const [ret] = await pool.query('DELETE FROM zyt_ai_sessions WHERE id = ? AND user_id = ?', [id, req.userId]);
    if (ret.affectedRows === 0) return fail(res, '会话不存在或无权访问');
    await pool.query('DELETE FROM zyt_ai_messages WHERE session_id = ?', [id]);
    ok(res, { id });
  } catch (e) {
    fail(res, '删除会话失败');
  }
};
