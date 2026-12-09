// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-09 | 大模型：GLM-5.3-Flash
// auth.html 登录/注册一体页逻辑：一键登录、账密登录、手机号验证、注册，成功均跳 message.html
(function () {
  'use strict';

  var zytApiBase = 'http://localhost:8118';
  var zytDefaultAccount = { username: '13612345678', password: '123456' };

  // ---------- 工具 ----------
  function zytToast(msg, isErr) {
    var t = document.getElementById('zytToast');
    t.textContent = msg;
    t.classList.toggle('err', !!isErr);
    t.classList.add('show');
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.classList.remove('show'); }, 2200);
    console.log('[auth toast]', msg);
  }

  function zytPost(path, body) {
    return fetch(zytApiBase + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    }).then(function (res) { return res.json(); });
  }

  function zytAgreed() {
    return document.querySelector('.zyt-agree-row.on') !== null;
  }

  function zytSaveLogin(data, rememberAccount) {
    localStorage.setItem('zyt_token', data.token);
    localStorage.setItem('zyt_user', JSON.stringify(data.user || {}));
    if (rememberAccount) {
      localStorage.setItem('zyt_last_user', JSON.stringify(rememberAccount));
    }
  }

  function zytGoMessage() {
    var from = new URLSearchParams(location.search).get('from');
    setTimeout(function () { location.href = from || 'message.html'; }, 600);
  }

  // ---------- 视图切换 ----------
  var zytViews = {
    welcome: document.getElementById('zytViewWelcome'),
    pwd: document.getElementById('zytViewPwd'),
    phone: document.getElementById('zytViewPhone'),
    register: document.getElementById('zytViewRegister')
  };
  var zytBack = document.getElementById('zytBack');
  var zytHistory = [];

  function zytShow(name) {
    Object.keys(zytViews).forEach(function (k) {
      zytViews[k].classList.toggle('active', k === name);
    });
    // 顶部返回键：欢迎页隐藏，其余显示
    zytBack.classList.toggle('show', name !== 'welcome');
    // 底部第一项文案：欢迎页/手机号页叫"账密登录"，账密页叫"手机号登录"
    document.querySelector('.zyt-circle-label[data-welcome]').textContent =
      (name === 'pwd' || name === 'register') ? '手机号登录' : '账密登录';
    console.log('[auth view]', name);
  }

  zytBack.addEventListener('click', function () {
    var prev = zytHistory.pop() || 'welcome';
    zytShow(prev);
  });
  function zytNav(name) {
    var current = Object.keys(zytViews).filter(function (k) { return zytViews[k].classList.contains('active'); })[0];
    if (current) zytHistory.push(current);
    zytShow(name);
  }

  // ---------- 协议勾选（全页面同步） ----------
  document.querySelectorAll('.zyt-agree-row').forEach(function (row) {
    row.addEventListener('click', function () {
      var on = row.classList.contains('on');
      document.querySelectorAll('.zyt-agree-row').forEach(function (r) {
        r.classList.toggle('on', !on);
      });
    });
  });

  // ---------- 底部三个圆形入口 ----------
  document.querySelectorAll('.zyt-circle-item').forEach(function (item) {
    item.addEventListener('click', function () {
      var go = item.dataset.go;
      if (go === 'sheet') {
        document.getElementById('zytMask').classList.add('show');
        document.getElementById('zytSheet').classList.add('show');
      } else if (go === 'register') {
        zytNav('register');
      } else {
        zytNav(go);
      }
    });
  });

  // ---------- 弹层 ----------
  function zytCloseSheet() {
    document.getElementById('zytMask').classList.remove('show');
    document.getElementById('zytSheet').classList.remove('show');
  }
  document.getElementById('zytMask').addEventListener('click', zytCloseSheet);
  document.getElementById('zytSheetClose').addEventListener('click', zytCloseSheet);
  document.getElementById('zytRowPhone').addEventListener('click', function () {
    zytCloseSheet();
    zytNav('phone');
  });
  document.getElementById('zytRowWx').addEventListener('click', function () {
    zytToast('暂未开通微信登录，请使用其他方式', true);
  });

  // ---------- 一键登录（欢迎页 / 手机号页共用） ----------
  function zytQuickLogin(source) {
    if (!zytAgreed()) return zytToast('请先勾选同意服务协议和隐私政策', true);
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem('zyt_last_user') || 'null'); } catch (e) { saved = null; }
    var account = saved || zytDefaultAccount;
    console.log('[一键登录]', source, account.username);
    zytPost('/api/user/login', account).then(function (res) {
      console.log('[一键登录响应]', res);
      if (res.code === 0) {
        zytSaveLogin(res.data, account);
        zytToast('登录成功，正在进入QQ…');
        zytGoMessage();
      } else {
        zytToast(res.msg || '登录失败', true);
      }
    }).catch(function (e) { console.error(e); zytToast('网络错误，请确认后端已启动', true); });
  }
  document.getElementById('zytQuickLogin').addEventListener('click', function () { zytQuickLogin('welcome'); });
  document.getElementById('zytPhoneLogin').addEventListener('click', function () { zytQuickLogin('phone'); });

  // ---------- 欢迎页：切换账号 → 账密登录 ----------
  document.getElementById('zytSwitchAccount').addEventListener('click', function () { zytNav('pwd'); });
  document.getElementById('zytOtherPhone').addEventListener('click', function () { zytNav('pwd'); });

  // ---------- 账号密码登录 ----------
  function zytMarkErr(input, tip, bad, msg) {
    input.classList.toggle('err', bad);
    tip.style.display = bad ? 'block' : 'none';
    tip.textContent = msg || tip.textContent;
    return bad;
  }
  document.getElementById('zytLoginBtn').addEventListener('click', function () {
    var acc = document.getElementById('zytAccount');
    var pwd = document.getElementById('zytPwd');
    var e1 = zytMarkErr(acc, document.getElementById('zytAccountTip'), !acc.value.trim(), '请输入账号');
    var e2 = zytMarkErr(pwd, document.getElementById('zytPwdTip'), pwd.value.length < 6 || pwd.value.length > 20);
    if (e1 || e2) return;
    if (!zytAgreed()) return zytToast('请先勾选同意服务协议和隐私政策', true);
    zytPost('/api/user/login', { username: acc.value.trim(), password: pwd.value }).then(function (res) {
      console.log('[账密登录响应]', res);
      if (res.code === 0) {
        zytSaveLogin(res.data, { username: acc.value.trim(), password: pwd.value });
        zytToast('登录成功，正在进入QQ…');
        zytGoMessage();
      } else {
        zytToast(res.msg || '账号或密码错误', true);
      }
    }).catch(function (e) { console.error(e); zytToast('网络错误，请确认后端已启动', true); });
  });
  document.getElementById('zytForgot').addEventListener('click', function () {
    zytToast('请联系客服找回密码（演示占位）');
  });

  // ---------- 注册 ----------
  document.getElementById('zytRegBtn').addEventListener('click', function () {
    var phone = document.getElementById('zytRegPhone');
    var nick = document.getElementById('zytRegNick');
    var p1 = document.getElementById('zytRegPwd');
    var p2 = document.getElementById('zytRegPwd2');
    var e1 = zytMarkErr(phone, document.getElementById('zytRegPhoneTip'), !/^1[3-9]\d{9}$/.test(phone.value.trim()));
    var e2 = zytMarkErr(nick, document.getElementById('zytRegNickTip'), nick.value.trim().length < 2 || nick.value.trim().length > 12);
    var e3 = zytMarkErr(p1, document.getElementById('zytRegPwdTip'), p1.value.length < 6 || p1.value.length > 20);
    var e4 = zytMarkErr(p2, document.getElementById('zytRegPwd2Tip'), p2.value !== p1.value);
    if (e1 || e2 || e3 || e4) return;
    if (!zytAgreed()) return zytToast('请先勾选同意服务协议和隐私政策', true);
    zytPost('/api/user/register', {
      username: phone.value.trim(),
      nickname: nick.value.trim(),
      password: p1.value
    }).then(function (res) {
      console.log('[注册响应]', res);
      if (res.code === 0) {
        zytSaveLogin(res.data, { username: phone.value.trim(), password: p1.value });
        localStorage.setItem('zyt_last_phone', phone.value.trim());
        zytToast('注册成功，正在进入QQ…');
        zytGoMessage();
      } else {
        zytToast(res.msg || '注册失败', true);
      }
    }).catch(function (e) { console.error(e); zytToast('网络错误，请确认后端已启动', true); });
  });

  // ---------- 帮助 ----------
  document.getElementById('zytHelp').addEventListener('click', function () {
    zytToast('如需帮助请联系客服：400-000-0000（演示占位）');
  });

  // 进入页面默认欢迎视图
  zytShow('welcome');
})();
