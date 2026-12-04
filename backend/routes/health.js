// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-04 | 大模型：GLM-5.3-Flash
// 健康检查与数据库测试路由（免登录）
const router = require('express').Router();
const ctrl = require('../controllers/healthController');

router.get('/health', ctrl.health);
router.post('/db-test', ctrl.dbTest);

module.exports = router;
