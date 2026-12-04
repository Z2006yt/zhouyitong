// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-04 | 大模型：GLM-5.3-Flash
// AI 聊天：有 AI_API_KEY 时调用 OpenAI 兼容接口；否则本地模板兜底。密钥绝不出现在响应中
const { ok, fail } = require('../utils/helper');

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

// POST /api/ai/chat（需 token）body: { message }
exports.chat = async (req, res) => {
  const { message } = req.body || {};
  if (!message || !String(message).trim()) return fail(res, '消息内容不能为空');
  const text = String(message).trim().slice(0, 1000);

  const key = (process.env.AI_API_KEY || '').trim();
  const url = process.env.AI_API_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions';
  const model = process.env.AI_MODEL || 'qwen-turbo';

  if (key) {
    try {
      const resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: '你是QQ里的智能小助手，回答简洁友好，使用中文。' },
            { role: 'user', content: text }
          ]
        })
      });
      const json = await resp.json();
      const reply = json && json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content;
      if (reply) return ok(res, { reply, mode: 'llm' });
    } catch (e) {
      // 调用失败时走本地兜底
    }
  }
  ok(res, { reply: mockReply(text), mode: 'mock' });
};
