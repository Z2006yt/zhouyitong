// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-11 | 大模型：GLM-5.3-Flash
// 后台管理路由：全部需 token；X = users|friends|dynamics 通用 CRUD + 统计总览 + AI 用量统计
const router = require('express').Router();
const ctrl = require('../controllers/adminController');
const auth = require('../middleware/auth');

router.use(auth);

router.get('/stat/overview', ctrl.overview);
router.get('/stat/ai', ctrl.aiStat);

// 动态参数路由：/api/admin/:x/list 等，x = users|friends|dynamics（控制器内校验非法值返回404）
router.get('/:x/list', ctrl.list);
router.post('/:x/add', ctrl.add);
router.put('/:x/update', ctrl.update);
router.delete('/:x/delete', ctrl.remove);

module.exports = router;
