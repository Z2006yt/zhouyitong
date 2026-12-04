// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-04 | 大模型：GLM-5.3-Flash
/* zyt_login.js —— 登录页逻辑：canvas图形验证码 + 表单校验 + 登录跳转 */
window.zytNoAuth = true; // 登录页豁免 401 自动跳转

(function () {
  const el = function (id) { return document.getElementById(id); };
  const phoneEl = el('zyt-phone');
  const pwdEl = el('zyt-pwd');
  const capEl = el('zyt-cap');
  const canvasEl = el('zyt-code');
  const ctx = canvasEl.getContext('2d');
  let zytCapCode = '';

  /* ===== canvas 图形验证码 ===== */
  const CAP_CHARS = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789'; // 剔除 0 o 1 i I l
  const CAP_COLORS = ['#4096ff', '#52c41a', '#faad14', '#f5222d', '#eb2f96', '#13c2c2', '#722ed1', '#fa8c16'];

  function zytGenCode() {
    let s = '';
    for (let i = 0; i < 4; i++) s += CAP_CHARS[Math.floor(Math.random() * CAP_CHARS.length)];
    return s;
  }
  function zytDrawCode() {
    zytCapCode = zytGenCode();
    const w = canvasEl.width, h = canvasEl.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#24262b';
    ctx.fillRect(0, 0, w, h);
    // 随机干扰线
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = CAP_COLORS[Math.floor(Math.random() * CAP_COLORS.length)];
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(Math.random() * w, Math.random() * h);
      ctx.lineTo(Math.random() * w, Math.random() * h);
      ctx.stroke();
    }
    // 随机噪点
    ctx.globalAlpha = 0.8;
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = CAP_COLORS[Math.floor(Math.random() * CAP_COLORS.length)];
      ctx.fillRect(Math.random() * w, Math.random() * h, 1.6, 1.6);
    }
    ctx.globalAlpha = 1;
    // 字符：每字符随机旋转 + 随机颜色
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.translate(17 + i * 25, h / 2 + (Math.random() * 8 - 4));
      ctx.rotate((Math.random() * 44 - 22) * Math.PI / 180);
      ctx.font = 'bold 24px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = CAP_COLORS[Math.floor(Math.random() * CAP_COLORS.length)];
      ctx.fillText(zytCapCode[i], 0, 0);
      ctx.restore();
    }
  }
  zytDrawCode();
  canvasEl.addEventListener('click', zytDrawCode); // 点击刷新验证码

  /* ===== 表单校验 ===== */
  function zytSetErr(inputNode, tipNode, msg) {
    if (msg) {
      inputNode.classList.add('zyt-input-err');
      tipNode.textContent = msg;
    } else {
      inputNode.classList.remove('zyt-input-err');
      tipNode.textContent = '';
    }
    return !msg;
  }
  function zytValidate() {
    const okPhone = zytSetErr(phoneEl, el('zyt-phone-tip'), /^1[3-9]\d{9}$/.test(phoneEl.value.trim()) ? '' : '请输入正确的手机号');
    const pwd = pwdEl.value;
    const okPwd = zytSetErr(pwdEl, el('zyt-pwd-tip'), (pwd.length >= 6 && pwd.length <= 20) ? '' : '密码需为6-20位');
    return okPhone && okPwd;
  }
  phoneEl.addEventListener('input', function () { zytSetErr(phoneEl, el('zyt-phone-tip'), ''); });
  pwdEl.addEventListener('input', function () { zytSetErr(pwdEl, el('zyt-pwd-tip'), ''); });
  capEl.addEventListener('input', function () { zytSetErr(capEl, el('zyt-cap-tip'), ''); });

  /* ===== 登录提交 ===== */
  let zytSubmitting = false;
  async function zytDoLogin() {
    if (zytSubmitting) return;
    if (!zytValidate()) return; // 校验不通过不发请求
    if (capEl.value.trim().toLowerCase() !== zytCapCode.toLowerCase()) {
      zytSetErr(capEl, el('zyt-cap-tip'), '验证码不正确');
      zytDrawCode(); // 错误后刷新验证码
      capEl.value = '';
      return;
    }
    zytSubmitting = true;
    const btn = el('zyt-login-btn');
    btn.disabled = true;
    btn.textContent = '登录中…';
    try {
      const res = await zytRequest('/api/user/login', {
        method: 'POST',
        body: { username: phoneEl.value.trim(), password: pwdEl.value }
      });
      console.log('登录接口返回', res);
      if (res.code === 0 && res.data && res.data.token) {
        zytSetToken(res.data.token);
        if (res.data.user) localStorage.setItem('zyt_user', JSON.stringify(res.data.user));
        zytToast('登录成功', 'ok');
        const from = zytQuery('from');
        setTimeout(function () { location.href = from || 'message.html'; }, 1000);
      } else {
        zytToast(res.msg || '登录失败', 'err');
        zytDrawCode();
        capEl.value = '';
      }
    } catch (e) {
      // 网络类错误已在 zytRequest 中统一提示
    } finally {
      zytSubmitting = false;
      btn.disabled = false;
      btn.textContent = '登 录';
    }
  }
  el('zyt-login-btn').addEventListener('click', zytDoLogin);
  [phoneEl, pwdEl, capEl].forEach(function (ipt) {
    ipt.addEventListener('keydown', function (e) { if (e.key === 'Enter') zytDoLogin(); });
  });
})();
