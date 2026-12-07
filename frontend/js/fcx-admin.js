/**
 * 番茄音乐 · 后台公共脚本（登录校验、侧边栏、通用增删改查表格）
 * 文件：js/fcx-admin.js      作者：冯玺成    学号：24001010403
 * 时间：2026-12-07　大模型：DeepSeek-V3
 * 说明：所有后台页面共用同一套外壳与表格逻辑：进入页面先校验 token 与管理员角色，
 *       未登录直接跳转后台登录页；表格统一支持搜索、分页、新增、编辑、删除。
 */
(function (window, document) {
  'use strict';

  var API = window.FCX_API;

  var MENU = [
    { key: 'dashboard', text: '数据仪表盘', icon: 'chart', href: 'index.html' },
    { key: 'songs', text: '歌曲管理', icon: 'music', href: 'songs.html' },
    { key: 'playlists', text: '歌单管理', icon: 'playlist', href: 'playlists.html' },
    { key: 'users', text: '用户管理', icon: 'user', href: 'users.html' },
    { key: 'comments', text: '评论巡查', icon: 'comment', href: 'comments.html' }
  ];

  var currentUser = null;

  /* ------------------------------------------------------------- 工具 */
  function $(selector, scope) { return (scope || document).querySelector(selector); }
  function $$(selector, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(selector)); }

  function esc(value) {
    return String(value === undefined || value === null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function icon(name, className) {
    return '<svg class="fcx-icon ' + (className || '') + '" aria-hidden="true"><use href="../images/feng-icons.svg#fcx-i-' + name + '"></use></svg>';
  }

  function asset(path) {
    if (!path) return '../images/empty.svg';
    if (/^(https?:)?\/\//.test(path)) return path;
    return '../' + String(path).replace(/^\.?\//, '');
  }

  function fmtNum(value) {
    var num = Number(value) || 0;
    if (num >= 100000000) return (num / 100000000).toFixed(1) + '亿';
    if (num >= 10000) return (num / 10000).toFixed(num >= 100000 ? 0 : 1) + '万';
    return String(num);
  }

  var toastTimer = null;
  function toast(message) {
    var el = $('.fcx-ad-toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'fcx-ad-toast';
      document.body.appendChild(el);
    }
    el.textContent = message;
    void el.offsetWidth;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, 1900);
  }

  function confirmDialog(options) {
    var opts = options || {};
    return new Promise(function (resolve) {
      var modal = document.createElement('div');
      modal.className = 'fcx-ad-modal is-open';
      modal.innerHTML =
        '<div class="fcx-ad-modal__mask"></div>' +
        '<div class="fcx-ad-modal__panel" style="width:min(92vw,380px)">' +
        '<div class="fcx-ad-modal__hd"><h3>' + esc(opts.title || '确认操作') + '</h3></div>' +
        '<p style="font-size:13px;color:#4b4f58;line-height:1.8">' + esc(opts.text || '') + '</p>' +
        '<div class="fcx-ad-modal__foot">' +
        '<button type="button" class="fcx-ad-btn" data-act="cancel">取消</button>' +
        '<button type="button" class="fcx-ad-btn fcx-ad-btn--primary" data-act="ok">' + esc(opts.okText || '确定') + '</button>' +
        '</div></div>';
      document.body.appendChild(modal);
      modal.addEventListener('click', function (event) {
        var act = event.target.getAttribute('data-act');
        if (act === 'ok' || act === 'cancel' || event.target.classList.contains('fcx-ad-modal__mask')) {
          modal.remove();
          resolve(act === 'ok');
        }
      });
    });
  }

  /* --------------------------------------------------------- 页面外壳 */
  function renderShell(activeKey) {
    var side = $('[data-side]');
    if (side) {
      side.innerHTML =
        '<a class="fcx-ad__brand" href="index.html">' +
        '<img src="../images/logo.svg" alt="番茄音乐">' +
        '<span><b>番茄音乐</b><span>ADMIN CONSOLE</span></span></a>' +
        '<nav class="fcx-ad__nav">' +
        MENU.map(function (item) {
          return '<a class="fcx-ad__nav-item' + (item.key === activeKey ? ' is-active' : '') + '" href="' + item.href + '">' +
            icon(item.icon) + '<span>' + item.text + '</span></a>';
        }).join('') +
        '</nav>' +
        '<div class="fcx-ad__side-foot">' +
        '高级网页设计I 三级项目<br>冯玺成 · 24001010403<br>' +
        '<a href="../index.html">← 返回前台首页</a>' +
        '</div>';
    }

    var top = $('[data-top]');
    if (top && currentUser) {
      top.innerHTML =
        '<button type="button" class="fcx-ad__menu-btn" data-act="menu" aria-label="菜单">' +
        icon('list') + '</button>' +
        '<div><h1>' + esc(top.getAttribute('data-title') || '后台管理') + '</h1>' +
        '<div class="fcx-ad__crumb">' + esc(top.getAttribute('data-crumb') || '番茄音乐后台管理系统') + '</div></div>' +
        '<div class="fcx-ad__top-right">' +
        '<span class="fcx-ad__who"><img src="' + asset(currentUser.avatar) + '" alt="头像"><span>' +
        esc(currentUser.nickname) + '（' + (currentUser.role === 'admin' ? '管理员' : '用户') + '）</span></span>' +
        '<button type="button" class="fcx-ad-btn fcx-ad-btn--sm" data-act="logout">' +
        icon('logout', 'fcx-icon--sm') + '退出</button>' +
        '</div>';

      top.addEventListener('click', function (event) {
        if (event.target.closest('[data-act="logout"]')) {
          confirmDialog({ title: '退出登录', text: '退出后将返回后台登录页。', okText: '退出' }).then(function (yes) {
            if (!yes) return;
            API.post('/api/auth/logout', {}, { silent: true }).finally(function () {
              API.clearAuth();
              location.replace('login.html');
            });
          });
        }
        if (event.target.closest('[data-act="menu"]')) {
          var nav = $('.fcx-ad__side');
          if (nav) nav.classList.toggle('is-open');
        }
      });
    }
  }

  /**
   * 登录校验：没有 token 或不是管理员一律跳转登录页
   * @returns {Promise<object|null>} 当前登录用户
   */
  function guard() {
    if (!API.isLogin()) {
      location.replace('login.html?redirect=' + encodeURIComponent(location.pathname.split('/').pop() + location.search));
      return Promise.resolve(null);
    }
    return API.get('/api/auth/me')
      .then(function (user) {
        if (user.role !== 'admin') {
          toast('当前账号没有后台权限');
          setTimeout(function () { location.replace('../mine.html'); }, 900);
          return null;
        }
        currentUser = user;
        return user;
      })
      .catch(function () {
        location.replace('login.html');
        return null;
      });
  }

  /* ======================================================== 通用表格 */
  /**
   * @param {object} config 见各页面调用处的配置说明
   */
  function resource(config) {
    var state = { page: 1, size: 8, kw: '', total: 0, list: [], editing: null };

    var toolbar = $('[data-toolbar]');
    var tableWrap = $('[data-table]');
    var pagerHost = $('[data-pager]');
    var modal = null;

    /* -------- 工具栏 -------- */
    function renderToolbar() {
      toolbar.innerHTML =
        '<label class="fcx-ad-search">' + icon('search', 'fcx-icon--sm') +
        '<input type="search" data-kw placeholder="' + esc(config.searchPlaceholder || '搜索') + '" value="' + esc(state.kw) + '"></label>' +
        '<button type="button" class="fcx-ad-btn" data-act="reload">' + icon('refresh', 'fcx-icon--sm') + '刷新</button>' +
        (config.readOnly ? '' :
          '<button type="button" class="fcx-ad-btn fcx-ad-btn--primary" data-act="create">' +
          icon('plus', 'fcx-icon--sm') + '新增' + esc(config.entityName || '记录') + '</button>') +
        '<span class="fcx-ad-muted" style="margin-left:auto;font-size:12px">共 <b data-total>0</b> 条</span>';

      var input = $('[data-kw]', toolbar);
      var timer = null;
      input.addEventListener('input', function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          state.kw = input.value.trim();
          state.page = 1;
          load();
        }, 320);
      });

      toolbar.addEventListener('click', function (event) {
        if (event.target.closest('[data-act="reload"]')) {
          load();
          toast('已刷新');
        }
        if (event.target.closest('[data-act="create"]')) openForm(null);
      });
    }

    /* -------- 表格 -------- */
    function renderTable() {
      if (!state.list.length) {
        tableWrap.innerHTML = '<div class="fcx-ad-empty">没有查询到数据' +
          (state.kw ? '，试试其他关键词' : '') + '</div>';
        pagerHost.innerHTML = '';
        return;
      }
      var head = '<tr>' + config.columns.map(function (col) {
        return '<th>' + esc(col.label) + '</th>';
      }).join('') + (config.readOnly ? '' : '<th style="width:150px">操作</th>') + '</tr>';

      var body = state.list.map(function (row) {
        return '<tr data-id="' + row.id + '">' +
          config.columns.map(function (col) {
            var value = col.render ? col.render(row) : esc(row[col.key]);
            return '<td' + (col.cls ? ' class="' + col.cls + '"' : '') + '>' + value + '</td>';
          }).join('') +
          (config.readOnly ? '' :
            '<td><div class="fcx-ad-ops">' +
            '<button type="button" class="fcx-ad-btn fcx-ad-btn--sm" data-act="edit">' + icon('edit', 'fcx-icon--sm') + '编辑</button>' +
            '<button type="button" class="fcx-ad-btn fcx-ad-btn--sm fcx-ad-btn--danger" data-act="del">' + icon('trash', 'fcx-icon--sm') + '删除</button>' +
            '</div></td>') +
          '</tr>';
      }).join('');

      tableWrap.innerHTML = '<div class="fcx-ad-table-wrap"><table class="fcx-ad-table"><thead>' +
        head + '</thead><tbody>' + body + '</tbody></table></div>';

      tableWrap.onclick = function (event) {
        var btn = event.target.closest('[data-act]');
        if (!btn) return;
        var tr = btn.closest('tr');
        var row = state.list.find(function (item) { return String(item.id) === tr.getAttribute('data-id'); });
        if (!row) return;
        if (btn.getAttribute('data-act') === 'edit') openForm(row);
        if (btn.getAttribute('data-act') === 'del') {
          confirmDialog({
            title: '删除确认',
            text: '确定删除「' + (config.labelOf ? config.labelOf(row) : row.id) + '」吗？删除后不可恢复。',
            okText: '确认删除'
          }).then(function (yes) {
            if (!yes) return;
            API.del(config.endpoint + '/' + row.id)
              .then(function () {
                toast('删除成功');
                load();
              })
              .catch(function (err) { toast(err.message); });
          });
        }
      };
    }

    /* -------- 分页 -------- */
    function renderPager() {
      var pages = Math.max(1, Math.ceil(state.total / state.size));
      var html = '<button type="button" class="fcx-ad-pager__btn" data-page="' + (state.page - 1) + '"' +
        (state.page <= 1 ? ' disabled' : '') + '>上一页</button>';
      for (var i = 1; i <= pages; i++) {
        if (pages > 7 && i > 2 && i < pages - 1 && Math.abs(i - state.page) > 1) {
          if (i === 3) html += '<span class="fcx-ad-muted" style="padding:0 4px">…</span>';
          continue;
        }
        html += '<button type="button" class="fcx-ad-pager__btn' + (i === state.page ? ' is-active' : '') +
          '" data-page="' + i + '">' + i + '</button>';
      }
      html += '<button type="button" class="fcx-ad-pager__btn" data-page="' + (state.page + 1) + '"' +
        (state.page >= pages ? ' disabled' : '') + '>下一页</button>';
      html += '<span class="fcx-ad-pager__info">第 ' + state.page + ' / ' + pages + ' 页，每页 ' + state.size + ' 条</span>';
      pagerHost.innerHTML = html;
      pagerHost.onclick = function (event) {
        var btn = event.target.closest('[data-page]');
        if (!btn) return;
        state.page = Math.max(1, Number(btn.getAttribute('data-page')));
        load();
      };
    }

    /* -------- 表单弹窗 -------- */
    function fieldHtml(field, value) {
      var id = 'ad-f-' + field.name;
      var control;
      if (field.type === 'select') {
        control = '<select id="' + id + '" name="' + field.name + '">' + field.options.map(function (option) {
          var optValue = typeof option === 'object' ? option.value : option;
          var optLabel = typeof option === 'object' ? option.label : option;
          return '<option value="' + esc(optValue) + '"' +
            (String(optValue) === String(value) ? ' selected' : '') + '>' + esc(optLabel) + '</option>';
        }).join('') + '</select>';
      } else if (field.type === 'textarea') {
        control = '<textarea id="' + id + '" name="' + field.name + '" placeholder="' +
          esc(field.placeholder || '') + '">' + esc(value === undefined ? '' : value) + '</textarea>';
      } else {
        control = '<input id="' + id + '" name="' + field.name + '" type="' +
          (field.type || 'text') + '" value="' + esc(value === undefined ? '' : value) +
          '" placeholder="' + esc(field.placeholder || '') + '">';
      }
      return '<div class="fcx-ad-field' + (field.full ? ' fcx-ad-field--full' : '') + '" data-field="' + field.name + '">' +
        '<label for="' + id + '">' + esc(field.label) + (field.required ? ' *' : '') + '</label>' +
        control + '<span class="fcx-ad-field__err"></span></div>';
    }

    function openForm(row) {
      if (config.readOnly) return;
      state.editing = row;
      var fields = config.fields.filter(function (field) {
        return !(field.createOnly && row);
      });
      var values = row || (config.defaults || {});

      if (modal) modal.remove();
      modal = document.createElement('div');
      modal.className = 'fcx-ad-modal is-open';
      modal.innerHTML =
        '<div class="fcx-ad-modal__mask"></div>' +
        '<div class="fcx-ad-modal__panel">' +
        '<div class="fcx-ad-modal__hd"><h3>' + (row ? '编辑' : '新增') + esc(config.entityName || '记录') + '</h3>' +
        '<button type="button" data-act="close" aria-label="关闭">' + icon('close') + '</button></div>' +
        '<form class="fcx-ad-form" data-form>' +
        fields.map(function (field) { return fieldHtml(field, values[field.name]); }).join('') +
        '</form>' +
        '<div class="fcx-ad-modal__foot">' +
        '<button type="button" class="fcx-ad-btn" data-act="close">取消</button>' +
        '<button type="button" class="fcx-ad-btn fcx-ad-btn--primary" data-act="save">保存</button>' +
        '</div></div>';
      document.body.appendChild(modal);

      modal.addEventListener('click', function (event) {
        if (event.target.getAttribute('data-act') === 'close' || event.target.classList.contains('fcx-ad-modal__mask')) {
          modal.remove();
          modal = null;
        }
        if (event.target.closest('[data-act="save"]')) submitForm();
      });

      var first = modal.querySelector('input,select,textarea');
      if (first) first.focus();
    }

    function submitForm() {
      var form = modal.querySelector('[data-form]');
      var payload = {};
      var valid = true;

      config.fields.forEach(function (field) {
        if (field.createOnly && state.editing) return;
        var wrap = form.querySelector('[data-field="' + field.name + '"]');
        if (!wrap) return;
        var input = wrap.querySelector('input,select,textarea');
        var value = input.value.trim();
        if (field.required && !value) {
          wrap.classList.add('is-error');
          wrap.querySelector('.fcx-ad-field__err').textContent = field.label + '不能为空';
          valid = false;
        } else if (field.pattern && value && !field.pattern.test(value)) {
          wrap.classList.add('is-error');
          wrap.querySelector('.fcx-ad-field__err').textContent = field.patternText || '格式不正确';
          valid = false;
        } else {
          wrap.classList.remove('is-error');
          wrap.querySelector('.fcx-ad-field__err').textContent = '';
        }
        payload[field.name] = field.type === 'number' ? Number(value || 0) : value;
      });

      if (!valid) return;

      var request = state.editing
        ? API.put(config.endpoint + '/' + state.editing.id, payload)
        : API.post(config.endpoint, payload);

      request.then(function () {
        toast(state.editing ? '保存成功' : '新增成功');
        if (modal) modal.remove();
        modal = null;
        load();
      }).catch(function (err) { toast(err.message); });
    }

    /* -------- 数据加载 -------- */
    function load() {
      tableWrap.innerHTML = '<div class="fcx-ad-empty">正在加载…</div>';
      API.get(config.endpoint, { page: state.page, size: state.size, kw: state.kw })
        .then(function (data) {
          state.list = data.list;
          state.total = data.total;
          var totalEl = $('[data-total]', toolbar);
          if (totalEl) totalEl.textContent = data.total;
          renderTable();
          renderPager();
        })
        .catch(function (err) {
          tableWrap.innerHTML = '<div class="fcx-ad-empty">' + esc(err.message) + '</div>';
        });
    }

    return {
      start: function () {
        renderToolbar();
        load();
      },
      reload: load
    };
  }

  window.FCX_ADMIN = {
    $: $, $$: $$, esc: esc, icon: icon, asset: asset, fmtNum: fmtNum,
    toast: toast, confirm: confirmDialog, guard: guard, renderShell: renderShell,
    resource: resource,
    menu: MENU,
    user: function () { return currentUser; }
  };
})(window, document);

