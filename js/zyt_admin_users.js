// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-04 | 大模型：GLM-5.3-Flash
/* zyt_admin_users.js —— 用户管理：搜索/分页/新增/编辑/删除（自定义弹窗+确认条），全部文本 zytEscape */

if (!zytCheckAuth()) {
  // 无 token 已跳 login.html
} else {
  (function () {
    const el = function (id) { return document.getElementById(id); };
    const PAGE_SIZE = 8;
    let zytKw = '';
    let zytPage = 1;
    let zytTotal = 0;
    let zytTotalPage = 1;
    let zytEditingId = null;   // null=新增，数字=编辑
    let zytColor = 0;
    let zytPendingDelete = null;
    let zytLastList = [];      // 当前页数据缓存，供编辑回填

    /* ---------- 列表渲染 ---------- */
    async function zytLoadList() {
      const tbody = el('zyt-tbody');
      tbody.innerHTML = '<tr><td colspan="6" class="zyt-empty">加载中…</td></tr>';
      try {
        const res = await zytRequest('/api/admin/users/list?kw=' + encodeURIComponent(zytKw) + '&page=' + zytPage + '&size=' + PAGE_SIZE);
        console.log('用户列表返回', res);
        if (res.code !== 0 || !res.data) {
          tbody.innerHTML = '<tr><td colspan="6" class="zyt-empty">' + zytEscape(res.msg || '加载失败') + '</td></tr>';
          return;
        }
        zytTotal = res.data.total || 0;
        zytTotalPage = Math.max(1, Math.ceil(zytTotal / PAGE_SIZE));
        el('zyt-page-info').textContent = '第 ' + zytPage + ' / ' + zytTotalPage + ' 页 · 共 ' + zytTotal + ' 条';
        el('zyt-prev').disabled = zytPage <= 1;
        el('zyt-next').disabled = zytPage >= zytTotalPage;
        const list = res.data.list || [];
        zytLastList = list; // 缓存当前页数据，供编辑回填
        if (!list.length) {
          tbody.innerHTML = '<tr><td colspan="6" class="zyt-empty">暂无数据</td></tr>';
          return;
        }
        tbody.innerHTML = list.map(function (u) {
          return '<tr>' +
            '<td>' + zytEscape(u.id) + '</td>' +
            '<td><span class="zyt-mini-ava" style="background:' + zytAvatarBg(u.avatar_color) + '">' + zytEscape((u.nickname || '?').slice(0, 1)) + '</span>' + zytEscape(u.username) + '</td>' +
            '<td>' + zytEscape(u.nickname) + '</td>' +
            '<td><span class="zyt-role-tag ' + (u.role === 'admin' ? 'zyt-role-admin' : 'zyt-role-user') + '">' + (u.role === 'admin' ? '管理员' : '用户') + '</span></td>' +
            '<td>' + zytEscape(zytFormatTime(u.create_time)) + '</td>' +
            '<td>' +
              '<button class="zyt-op-btn zyt-op-edit" data-edit="' + zytEscape(u.id) + '">编辑</button>' +
              '<button class="zyt-op-btn zyt-op-del" data-del="' + zytEscape(u.id) + '" data-name="' + zytEscape(u.nickname || u.username) + '">删除</button>' +
            '</td>' +
          '</tr>';
        }).join('');
      } catch (e) {
        tbody.innerHTML = '<tr><td colspan="6" class="zyt-empty">网络错误，加载失败</td></tr>';
      }
    }

    /* ---------- 分页 / 搜索 ---------- */
    el('zyt-prev').addEventListener('click', function () { if (zytPage > 1) { zytPage--; zytLoadList(); } });
    el('zyt-next').addEventListener('click', function () { if (zytPage < zytTotalPage) { zytPage++; zytLoadList(); } });
    function zytDoSearch() {
      zytKw = el('zyt-kw').value.trim();
      zytPage = 1;
      zytLoadList();
    }
    el('zyt-search-btn').addEventListener('click', zytDoSearch);
    el('zyt-kw').addEventListener('keydown', function (e) { if (e.key === 'Enter') zytDoSearch(); });

    /* ---------- 头像色选择 ---------- */
    function zytRenderColors() {
      el('zyt-i-color').innerHTML = zytAvatarPalette.map(function (c, i) {
        return '<span class="zyt-ava-opt' + (i === zytColor ? ' active' : '') + '" data-c="' + i + '" style="background:' + c + '"></span>';
      }).join('');
    }
    el('zyt-i-color').addEventListener('click', function (e) {
      const t = e.target.closest('.zyt-ava-opt');
      if (!t) return;
      zytColor = Number(t.getAttribute('data-c'));
      zytRenderColors();
    });

    /* ---------- 弹窗：打开/关闭 ---------- */
    function zytSetFieldErr(key, msg) {
      const tip = el('zyt-t-' + key);
      const input = el('zyt-i-' + key);
      if (tip) tip.textContent = msg || '';
      if (input) input.classList.toggle('zyt-input-err', !!msg);
      return !msg;
    }
    function zytOpenModal(mode, row) {
      zytEditingId = mode === 'edit' ? row.id : null;
      el('zyt-modal-title').textContent = mode === 'edit' ? '编辑用户（ID:' + row.id + '）' : '新增用户';
      // 新增：显示 用户名/昵称/密码/角色；编辑：显示 昵称/签名/角色/头像色
      el('zyt-f-username').style.display = mode === 'edit' ? 'none' : '';
      el('zyt-f-password').style.display = mode === 'edit' ? 'none' : '';
      el('zyt-f-sign').style.display = mode === 'edit' ? '' : 'none';
      el('zyt-f-color').style.display = mode === 'edit' ? '' : 'none';
      el('zyt-i-username').value = mode === 'edit' ? '' : '';
      el('zyt-i-nickname').value = row ? (row.nickname || '') : '';
      el('zyt-i-password').value = '';
      el('zyt-i-role').value = row ? (row.role || 'user') : 'user';
      el('zyt-i-sign').value = row ? (row.sign || '') : '';
      zytColor = row && row.avatar_color !== undefined ? Number(row.avatar_color) : 0;
      zytRenderColors();
      ['username', 'nickname', 'password'].forEach(function (k) { zytSetFieldErr(k, ''); });
      el('zyt-modal-mask').classList.add('show');
    }
    function zytCloseModal() { el('zyt-modal-mask').classList.remove('show'); }
    el('zyt-add-btn').addEventListener('click', function () { zytOpenModal('add', null); });
    el('zyt-cancel-btn').addEventListener('click', zytCloseModal);

    /* ---------- 表格事件委托：编辑 / 删除 ---------- */
    el('zyt-tbody').addEventListener('click', function (e) {
      const editBtn = e.target.closest('[data-edit]');
      const delBtn = e.target.closest('[data-del]');
      if (editBtn) {
        const id = Number(editBtn.getAttribute('data-edit'));
        const row = zytLastList.find(function (u) { return u.id === id; });
        if (row) zytOpenModal('edit', row);
      } else if (delBtn) {
        zytPendingDelete = Number(delBtn.getAttribute('data-del'));
        el('zyt-confirm-text').textContent = '确定删除用户「' + delBtn.getAttribute('data-name') + '」（ID:' + zytPendingDelete + '）吗？该操作不可恢复。';
        el('zyt-confirm-mask').classList.add('show');
      }
    });

    /* ---------- 删除二次确认 ---------- */
    el('zyt-confirm-no').addEventListener('click', function () {
      zytPendingDelete = null;
      el('zyt-confirm-mask').classList.remove('show');
    });
    el('zyt-confirm-yes').addEventListener('click', async function () {
      if (!zytPendingDelete) return;
      const id = zytPendingDelete;
      zytPendingDelete = null;
      el('zyt-confirm-mask').classList.remove('show');
      try {
        const res = await zytRequest('/api/admin/users/delete?id=' + id, { method: 'DELETE' });
        console.log('删除用户返回', res);
        if (res.code === 0) {
          zytToast('删除成功', 'ok');
          if (zytPage > 1 && (zytTotal - 1) <= (zytPage - 1) * PAGE_SIZE) zytPage--;
          zytLoadList();
        } else {
          zytToast(res.msg || '删除失败', 'err');
        }
      } catch (e) { /* 已统一提示 */ }
    });

    /* ---------- 保存（新增/编辑） ---------- */
    async function zytSave() {
      let body;
      if (zytEditingId === null) {
        // 新增：用户名/昵称/密码/角色
        const username = el('zyt-i-username').value.trim();
        const nickname = el('zyt-i-nickname').value.trim();
        const password = el('zyt-i-password').value;
        const okU = zytSetFieldErr('username', /^1[3-9]\d{9}$/.test(username) ? '' : '请输入正确的手机号');
        const okN = zytSetFieldErr('nickname', (nickname.length >= 2 && nickname.length <= 12) ? '' : '昵称需为2-12个字符');
        const okP = zytSetFieldErr('password', (password.length >= 6 && password.length <= 20) ? '' : '密码需为6-20位');
        if (!(okU && okN && okP)) return; // 必填校验不通过不提交
        body = { username: username, nickname: nickname, password: password, role: el('zyt-i-role').value };
      } else {
        // 编辑：昵称/签名/角色/头像色
        const nickname = el('zyt-i-nickname').value.trim();
        const okN = zytSetFieldErr('nickname', (nickname.length >= 2 && nickname.length <= 12) ? '' : '昵称需为2-12个字符');
        if (!okN) return;
        body = {
          id: zytEditingId,
          nickname: nickname,
          sign: el('zyt-i-sign').value.trim(),
          role: el('zyt-i-role').value,
          avatar_color: zytColor
        };
      }
      const isEdit = zytEditingId !== null;
      const btn = el('zyt-save-btn');
      btn.disabled = true;
      btn.textContent = '保存中…';
      try {
        const res = await zytRequest(isEdit ? '/api/admin/users/update' : '/api/admin/users/add', {
          method: isEdit ? 'PUT' : 'POST',
          body: body
        });
        console.log((isEdit ? '更新' : '新增') + '用户返回', res);
        if (res.code === 0) {
          zytToast(isEdit ? '更新成功' : '新增成功', 'ok');
          zytCloseModal();
          zytLoadList();
        } else {
          zytToast(res.msg || '保存失败', 'err');
        }
      } catch (e) { /* 已统一提示 */ } finally {
        btn.disabled = false;
        btn.textContent = '保存';
      }
    }
    el('zyt-save-btn').addEventListener('click', zytSave);

    zytLoadList();
  })();
}
