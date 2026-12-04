// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-04 | 大模型：GLM-5.3-Flash
/* zyt_admin_friends.js —— 好友管理：搜索/分页/新增/编辑/删除（自定义弹窗+确认条），全部文本 zytEscape */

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
    let zytEditingId = null;
    let zytColor = 0;
    let zytPendingDelete = null;
    let zytLastList = []; // 当前页数据缓存，供编辑回填

    /* ---------- 列表渲染 ---------- */
    async function zytLoadList() {
      const tbody = el('zyt-tbody');
      tbody.innerHTML = '<tr><td colspan="7" class="zyt-empty">加载中…</td></tr>';
      try {
        const res = await zytRequest('/api/admin/friends/list?kw=' + encodeURIComponent(zytKw) + '&page=' + zytPage + '&size=' + PAGE_SIZE);
        console.log('好友列表返回', res);
        if (res.code !== 0 || !res.data) {
          tbody.innerHTML = '<tr><td colspan="7" class="zyt-empty">' + zytEscape(res.msg || '加载失败') + '</td></tr>';
          return;
        }
        zytTotal = res.data.total || 0;
        zytTotalPage = Math.max(1, Math.ceil(zytTotal / PAGE_SIZE));
        el('zyt-page-info').textContent = '第 ' + zytPage + ' / ' + zytTotalPage + ' 页 · 共 ' + zytTotal + ' 条';
        el('zyt-prev').disabled = zytPage <= 1;
        el('zyt-next').disabled = zytPage >= zytTotalPage;
        const list = res.data.list || [];
        zytLastList = list;
        if (!list.length) {
          tbody.innerHTML = '<tr><td colspan="7" class="zyt-empty">暂无数据</td></tr>';
          return;
        }
        tbody.innerHTML = list.map(function (f) {
          const online = Number(f.online) === 1;
          return '<tr>' +
            '<td>' + zytEscape(f.id) + '</td>' +
            '<td><span class="zyt-mini-ava" style="background:' + zytAvatarBg(f.avatar_color) + '">' + zytEscape((f.name || '?').slice(0, 1)) + '</span>' + zytEscape(f.name) + '</td>' +
            '<td><span class="zyt-group-tag">' + zytEscape(f.group_name) + '</span></td>' +
            '<td>' + zytEscape(f.remark || '-') + '</td>' +
            '<td><span class="zyt-online"><span class="zyt-dot' + (online ? ' on' : '') + '"></span>' + (online ? '在线' : '离线') + '</span></td>' +
            '<td>' + zytEscape(zytFormatTime(f.create_time)) + '</td>' +
            '<td>' +
              '<button class="zyt-op-btn zyt-op-edit" data-edit="' + zytEscape(f.id) + '">编辑</button>' +
              '<button class="zyt-op-btn zyt-op-del" data-del="' + zytEscape(f.id) + '" data-name="' + zytEscape(f.name) + '">删除</button>' +
            '</td>' +
          '</tr>';
        }).join('');
      } catch (e) {
        tbody.innerHTML = '<tr><td colspan="7" class="zyt-empty">网络错误，加载失败</td></tr>';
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
    function zytSetNameErr(msg) {
      el('zyt-t-name').textContent = msg || '';
      el('zyt-i-name').classList.toggle('zyt-input-err', !!msg);
      return !msg;
    }
    function zytOpenModal(mode, row) {
      zytEditingId = mode === 'edit' ? row.id : null;
      el('zyt-modal-title').textContent = mode === 'edit' ? '编辑好友（ID:' + row.id + '）' : '新增好友';
      el('zyt-i-name').value = row ? (row.name || '') : '';
      el('zyt-i-group').value = row ? (row.group_name || '我的好友') : '我的好友';
      el('zyt-i-remark').value = row ? (row.remark || '') : '';
      el('zyt-i-online').value = row ? String(Number(row.online) === 1 ? 1 : 0) : '1';
      zytColor = row && row.avatar_color !== undefined ? Number(row.avatar_color) : 0;
      zytRenderColors();
      zytSetNameErr('');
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
        const row = zytLastList.find(function (f) { return f.id === id; });
        if (row) zytOpenModal('edit', row);
      } else if (delBtn) {
        zytPendingDelete = Number(delBtn.getAttribute('data-del'));
        el('zyt-confirm-text').textContent = '确定删除好友「' + delBtn.getAttribute('data-name') + '」（ID:' + zytPendingDelete + '）吗？该操作不可恢复。';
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
        const res = await zytRequest('/api/admin/friends/delete?id=' + id, { method: 'DELETE' });
        console.log('删除好友返回', res);
        if (res.code === 0) {
          zytToast('删除成功', 'ok');
          if (zytPage > 1 && (zytTotal - 1) <= (zytPage - 1) * PAGE_SIZE) zytPage--;
          zytLoadList();
        } else {
          zytToast(res.msg || '删除失败', 'err');
        }
      } catch (e) { /* 已统一提示 */ }
    });

    /* ---------- 保存（新增/编辑），必填校验 ---------- */
    async function zytSave() {
      const name = el('zyt-i-name').value.trim();
      const okN = zytSetNameErr(name ? '' : '姓名不能为空');
      if (!okN) return;
      const body = {
        name: name,
        group_name: el('zyt-i-group').value,
        remark: el('zyt-i-remark').value.trim(),
        online: Number(el('zyt-i-online').value),
        avatar_color: zytColor
      };
      if (zytEditingId !== null) body.id = zytEditingId;
      const isEdit = zytEditingId !== null;
      const btn = el('zyt-save-btn');
      btn.disabled = true;
      btn.textContent = '保存中…';
      try {
        const res = await zytRequest(isEdit ? '/api/admin/friends/update' : '/api/admin/friends/add', {
          method: isEdit ? 'PUT' : 'POST',
          body: body
        });
        console.log((isEdit ? '更新' : '新增') + '好友返回', res);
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
