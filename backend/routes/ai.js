// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-11 | 大模型：GLM-5.3-Flash
// AI 助手路由（需 token）：chat 多轮对话升级 + 会话管理（列表/消息/重命名/删除）
const router = require('express').Router();
const ctrl = require('../controllers/aiController');
const auth = require('../middleware/auth');

router.post('/chat', auth, ctrl.chat);
router.get('/sessions', auth, ctrl.sessions);
router.get('/sessions/:id/messages', auth, ctrl.sessionMessages);
router.put('/sessions/:id', auth, ctrl.renameSession);
router.delete('/sessions/:id', auth, ctrl.deleteSession);

module.exports = router;
