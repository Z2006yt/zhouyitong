// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-04 | 大模型：GLM-5.3-Flash
/* zyt_ai.js —— AI助手页逻辑：聊天气泡 / loading气泡 / mock提示 / localStorage历史恢复 */
(function () {
  const chatEl = document.getElementById('zyt-chat');
  const inputEl = document.getElementById('zyt-input');
  const sendBtn = document.getElementById('zyt-send');
  const mockBar = document.getElementById('zyt-mock-bar');
  const HISTORY_KEY = 'zyt_ai_history';
  const WELCOME = '你好呀！我是QQ AI助手 🤖\n可以问我聊天、写文案、算数学、查知识，随时待命～';
  let history = []; // [{role:'user'|'ai', text}]
  let zytSending = false;

  function zytEscape(s) {
    if (s === null || s === undefined) return '';
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function zytSaveHistory() {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  }

  /* 渲染一条气泡 */
  function zytAppendBubble(role, text) {
    const row = document.createElement('div');
    row.className = 'zyt-row' + (role === 'user' ? ' zyt-row-me' : '');
    row.innerHTML =
      '<div class="zyt-msg-avatar" style="background:' + (role === 'user' ? '#4096ff' : 'linear-gradient(135deg,#4096ff,#722ed1)') + '">' +
      (role === 'user' ? '🙂' : '🤖') + '</div>' +
      '<div class="zyt-msg-bubble">' + zytEscape(text) + '</div>';
    chatEl.appendChild(row);
    chatEl.scrollTop = chatEl.scrollHeight;
    return row;
  }

  /* 思考中 loading 气泡（三点跳动动画），返回可移除的节点 */
  function zytAppendLoading() {
    const row = document.createElement('div');
    row.className = 'zyt-row';
    row.innerHTML =
      '<div class="zyt-msg-avatar" style="background:linear-gradient(135deg,#4096ff,#722ed1)">🤖</div>' +
      '<div class="zyt-msg-bubble"><span style="color:#888888;font-size:12px;margin-right:8px">思考中…</span>' +
      '<span class="zyt-loading-dots"><span></span><span></span><span></span></span></div>';
    chatEl.appendChild(row);
    chatEl.scrollTop = chatEl.scrollHeight;
    return row;
  }

  function zytRenderAll() {
    chatEl.innerHTML = '';
    zytAppendBubble('ai', WELCOME);
    history.forEach(function (m) { zytAppendBubble(m.role === 'user' ? 'user' : 'ai', m.text); });
  }

  async function zytSend() {
    const text = inputEl.value.trim();
    if (!text || zytSending) return;
    if (!zytGetToken()) {
      zytToast('请先登录后再使用AI助手', 'err');
      setTimeout(function () { location.href = 'login.html?from=ai.html'; }, 800);
      return;
    }
    inputEl.value = '';
    zytAppendBubble('user', text);
    history.push({ role: 'user', text: text });
    zytSaveHistory();
    const loadingRow = zytAppendLoading(); // 思考中…气泡
    zytSending = true;
    sendBtn.disabled = true;
    try {
      const res = await zytRequest('/api/ai/chat', { method: 'POST', body: { message: text } });
      console.log('AI接口返回', res);
      loadingRow.remove();
      if (res.code === 0 && res.data) {
        if (res.data.mode === 'mock') mockBar.classList.add('show'); // 顶部灰字提示本地模拟
        const reply = res.data.reply || '（空回复）';
        zytAppendBubble('ai', reply);
        history.push({ role: 'ai', text: reply });
        zytSaveHistory();
      } else {
        zytAppendBubble('ai', '出错了：' + (res.msg || '未知错误'));
      }
    } catch (e) {
      loadingRow.remove();
      zytAppendBubble('ai', '网络异常，请稍后重试');
    } finally {
      zytSending = false;
      sendBtn.disabled = false;
      inputEl.focus();
    }
  }

  sendBtn.addEventListener('click', zytSend);
  inputEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      zytSend();
    }
  });
  // 输入框自适应高度
  inputEl.addEventListener('input', function () {
    inputEl.style.height = 'auto';
    inputEl.style.height = Math.min(inputEl.scrollHeight, 120) + 'px';
  });
  // 清空记录
  document.getElementById('zyt-clear').addEventListener('click', function () {
    history = [];
    zytSaveHistory();
    zytRenderAll();
    zytToast('聊天记录已清空', 'ok');
  });

  // 进入页面：显示欢迎语 + 恢复历史记录
  zytRenderAll();
  inputEl.focus();
})();
