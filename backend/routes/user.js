// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-04 | 大模型：GLM-5.3-Flash
// 用户路由：register/login 免登录，info/profile 需 token
const router = require('express').Router();
const ctrl = require('../controllers/userController');
const auth = require('../middleware/auth');

router.post('/register', ctrl.register);
router.post('/login', ctrl.login);
router.get('/info', auth, ctrl.info);
router.put('/profile', auth, ctrl.profile);

module.exports = router;
