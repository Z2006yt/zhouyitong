// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-04 | 大模型：GLM-5.3-Flash
// 动态路由：list 免登录，publish/like 需 token
const router = require('express').Router();
const ctrl = require('../controllers/dynamicController');
const auth = require('../middleware/auth');

router.get('/list', ctrl.list);
router.post('/publish', auth, ctrl.publish);
router.post('/like', auth, ctrl.like);

module.exports = router;
