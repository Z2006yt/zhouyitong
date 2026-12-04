// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-04 | 大模型：GLM-5.3-Flash
/* zyt_register.js —— 注册页逻辑：表单校验 + 注册成功自动登录 */
window.zytNoAuth = true; // 注册页豁免 401 自动跳转

(function () {
  const el = function (id) { return document.getElementById(id); };
  const phoneEl = el('zyt-phone');
  const nickEl = el('zyt-nick');
  const pwdEl = el('zyt-pwd');
  const pwd2El = el('zyt-pwd2');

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
  // 同款校验：手机号正则 / 昵称2-12字 / 密码6-20位 / 两次密码一致
  function zytValidate() {
    const okPhone = zytSetErr(phoneEl, el('zyt-phone-tip'), /^1[3-9]\d{9}$/.test(phoneEl.value.trim()) ? '' : '请输入正确的手机号');
    const nick = nickEl.value.trim();
    const okNick = zytSetErr(nickEl, el('zyt-nick-tip'), (nick.length >= 2 && nick.length <= 12) ? '' : '昵称需为2-12个字符');
    const pwd = pwdEl.value;
    const okPwd = zytSetErr(pwdEl, el('zyt-pwd-tip'), (pwd.length >= 6 && pwd.length <= 20) ? '' : '密码需为6-20位');
    const okPwd2 = zytSetErr(pwd2El, el('zyt-pwd2-tip'), (pwd2El.value === pwd && pwd2El.value) ? '' : '两次输入的密码不一致');
    return okPhone && okNick && okPwd && okPwd2;
  }
  [phoneEl, nickEl, pwdEl, pwd2El].forEach(function (ipt) {
    ipt.addEventListener('input', function () {
      ipt.classList.remove('zyt-input-err');
      ipt.parentElement.querySelector('.zyt-tip').textContent = '';
    });
  });

  let zytSubmitting = false;
  async function zytDoRegister() {
    if (zytSubmitting) return;
    if (!zytValidate()) return; // 校验不通过不发请求
    zytSubmitting = true;
    const btn = el('zyt-reg-btn');
    btn.disabled = true;
    btn.textContent = '注册中…';
    try {
      const res = await zytRequest('/api/user/register', {
        method: 'POST',
        body: {
          username: phoneEl.value.trim(),
          nickname: nickEl.value.trim(),
          password: pwdEl.value
        }
      });
      console.log('注册接口返回', res);
      if (res.code === 0 && res.data && res.data.token) {
        // 注册成功自动登录
        zytSetToken(res.data.token);
        if (res.data.user) localStorage.setItem('zyt_user', JSON.stringify(res.data.user));
        zytToast('注册成功，已自动登录', 'ok');
        setTimeout(function () { location.href = 'message.html'; }, 1000);
      } else {
        zytToast(res.msg || '注册失败', 'err');
      }
    } catch (e) {
      // 网络类错误已在 zytRequest 中统一提示
    } finally {
      zytSubmitting = false;
      btn.disabled = false;
      btn.textContent = '注 册';
    }
  }
  el('zyt-reg-btn').addEventListener('click', zytDoRegister);
  [phoneEl, nickEl, pwdEl, pwd2El].forEach(function (ipt) {
    ipt.addEventListener('keydown', function (e) { if (e.key === 'Enter') zytDoRegister(); });
  });
})();
