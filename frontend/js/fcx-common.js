/**
 * 番茄音乐 · 公共脚本（DOM 工具、Toast、底部导航、滚动监听、渐显）
 * 文件：js/fcx-common.js     作者：冯玺成    学号：24001010403
 * 时间：2026-12-07　大模型：DeepSeek-V3
 */
(function (window, document) {
  'use strict';

  var PAGE_DIR = location.pathname.indexOf('/admin/') >= 0 ? '../' : '';

  /* ------------------------------------------------------------- DOM */
  function $(selector, scope) { return (scope || document).querySelector(selector); }
  function $$(selector, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(selector)); }

  function esc(value) {
    return String(value === undefined || value === null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function icon(name, className) {
    return '<svg class="fcx-icon ' + (className || '') + '" aria-hidden="true"><use href="' +
      PAGE_DIR + 'images/feng-icons.svg#fcx-i-' + name + '"></use></svg>';
  }

  function asset(relative) {
    if (!relative) return PAGE_DIR + 'images/empty.svg';
    if (/^(https?:)?\/\//.test(relative) || relative.indexOf('data:') === 0) return relative;
    return PAGE_DIR + relative.replace(/^\.?\//, '');
  }

  /* ----------------------------------------------------------- 数字格式化 */
  function fmtCount(n) {
    var num = Number(n) || 0;
    if (num >= 100000000) return (num / 100000000).toFixed(1) + '亿';
    if (num >= 10000) return (num / 10000).toFixed(num >= 100000 ? 0 : 1) + '万';
    return String(num);
  }

  function fmtDuration(sec) {
    var s = Math.max(0, Math.floor(Number(sec) || 0));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
  }

  function fmtDate(text) {
    if (!text) return '';
    return String(text).replace(/-/g, '.').slice(0, 16);
  }

  function qs(name) {
    return new URLSearchParams(location.search).get(name);
  }

  function debounce(fn, wait) {
    var timer = null;
    return function () {
      var args = arguments;
      var self = this;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(self, args); }, wait || 300);
    };
  }

  function store(key, value) {
    if (value === undefined) {
      try { return JSON.parse(localStorage.getItem('fcx_' + key) || 'null'); } catch (e) { return null; }
    }
    try { localStorage.setItem('fcx_' + key, JSON.stringify(value)); } catch (e) { /* ignore */ }
    return value;
  }

  /* ------------------------------------------------------------- Toast */
  var toastTimer = null;
  function toast(message, duration) {
    var el = $('.fcx-toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'fcx-toast';
      document.body.appendChild(el);
    }
    el.textContent = message;
    // 强制重排以便重复触发动画
    void el.offsetWidth;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, duration || 1800);
  }

  /* -------------------------------------------------------------- 弹窗 */
  function confirmDialog(options) {
    var opts = options || {};
    return new Promise(function (resolve) {
      var modal = document.createElement('div');
      modal.className = 'fcx-modal is-open';
      modal.innerHTML =
        '<div class="fcx-modal__mask"></div>' +
        '<div class="fcx-modal__panel">' +
        '<div class="fcx-modal__title">' + esc(opts.title || '提示') + '</div>' +
        '<div class="fcx-modal__body">' + esc(opts.text || '') + '</div>' +
        '<div class="fcx-modal__foot">' +
        '<button type="button" class="fcx-btn fcx-btn--ghost" data-act="cancel">' + esc(opts.cancelText || '取消') + '</button>' +
        '<button type="button" class="fcx-btn fcx-btn--primary" data-act="ok">' + esc(opts.okText || '确定') + '</button>' +
        '</div></div>';
      document.body.appendChild(modal);

      function close(result) {
        modal.classList.remove('is-open');
        setTimeout(function () { modal.remove(); }, 200);
        resolve(result);
      }
      modal.addEventListener('click', function (event) {
        var act = event.target.getAttribute('data-act');
        if (act === 'ok') close(true);
        else if (act === 'cancel' || event.target.classList.contains('fcx-modal__mask')) close(false);
      });
    });
  }

  /* --------------------------------------------------------- 底部导航 */
  var TABS = [
    { key: 'home', href: 'index.html', icon: 'home', text: '首页' },
    { key: 'discover', href: 'discover.html', icon: 'compass', text: '发现音乐' },
    { key: 'playlist', href: 'discover.html?tab=playlist', icon: 'playlist', text: '歌单' },
    { key: 'player', href: 'player.html', icon: 'play', text: '播放' },
    { key: 'mine', href: 'mine.html', icon: 'user', text: '我的' }
  ];

  function renderTabbar(active) {
    var host = $('[data-fcx-tabbar]');
    if (!host) return;
    host.className = 'fcx-tabbar';
    host.innerHTML = TABS.map(function (tab) {
      var cls = 'fcx-tabbar__item' + (tab.key === 'player' ? ' fcx-tabbar__item--play' : '') +
        (tab.key === active ? ' is-active' : '');
      return '<a class="' + cls + '" href="' + PAGE_DIR + tab.href + '">' +
        icon(tab.icon) + '<span>' + tab.text + '</span></a>';
    }).join('');
  }

  /* ------------------------------------------------------ 滚动监听效果 */
  function initScrollEffects() {
    var header = $('.fcx-hd');
    var backTop = $('[data-fcx-backtop]');
    var lastY = 0;

    function onScroll() {
      var y = window.pageYOffset || document.documentElement.scrollTop;
      if (header) header.classList.toggle('fcx-hd--stuck', y > 6);
      if (backTop) backTop.classList.toggle('is-show', y > 320);
      lastY = y;
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if (backTop) {
      backTop.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
    return lastY;
  }

  /* -------------------------------------------------- 进入视口渐显动画 */
  function initReveal() {
    var items = $$('.fcx-reveal');
    if (!items.length) return;
    if (!('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------------------------------------------------------- 骨架屏 */
  function skeletonRows(count) {
    var html = '';
    for (var i = 0; i < count; i++) {
      html += '<div class="fcx-row fcx-gap-12" style="padding:9px 0">' +
        '<div class="fcx-skeleton" style="width:46px;height:46px;border-radius:9px;flex:none"></div>' +
        '<div style="flex:1">' +
        '<div class="fcx-skeleton" style="height:12px;width:62%"></div>' +
        '<div class="fcx-skeleton" style="height:10px;width:38%;margin-top:7px"></div>' +
        '</div></div>';
    }
    return html;
  }

  /* -------------------------------------------------- 歌曲列表统一渲染 */
  function songRowHtml(song, options) {
    var opts = options || {};
    var showRank = opts.rank !== false;
    return '<a class="fcx-song" href="' + PAGE_DIR + 'player.html?id=' + song.id + '" data-song-id="' + song.id + '">' +
      (showRank ? '<span class="fcx-song__rank' + (opts.index < 3 ? ' fcx-song__rank--top' : '') + '">' + (opts.index + 1) + '</span>' : '') +
      '<span class="fcx-song__cover"><img src="' + asset(song.cover) + '" alt="' + esc(song.title) + '"></span>' +
      '<span class="fcx-song__body">' +
      '<span class="fcx-song__name fcx-ellipsis">' + esc(song.title) + '</span>' +
      '<span class="fcx-song__sub">' +
      (song.hot ? '<span class="fcx-label">HOT</span>' : '') +
      '<span class="fcx-ellipsis">' + esc(song.artist) + '</span>' +
      '<span>' + esc(song.durationText || fmtDuration(song.duration)) + '</span>' +
      '</span></span>' +
      '<span class="fcx-song__act" data-act="play" data-song=\'' + esc(JSON.stringify(song)) + '\'>' + icon('play', 'fcx-icon--sm') + '</span>' +
      '</a>';
  }

  /* --------------------------------------------------------- 表单校验 */
  var RULES = {
    username: { test: /^[a-zA-Z][a-zA-Z0-9_]{2,17}$/, message: '以字母开头，3~18 位字母、数字或下划线' },
    password: { test: /^[^\s]{6,20}$/, message: '密码为 6~20 位，不能包含空格' },
    phone: { test: /^1[3-9]\d{9}$/, message: '请输入有效的 11 位手机号' },
    nickname: { test: /^[\u4e00-\u9fa5a-zA-Z0-9_]{2,12}$/, message: '昵称为 2~12 位中文、字母或数字' }
  };

  function fieldOf(input) {
    return input.closest('.fcx-field');
  }

  function setFieldError(input, message) {
    var field = fieldOf(input);
    if (!field) return;
    field.classList.toggle('is-error', !!message);
    field.classList.toggle('is-ok', !message && !!input.value);
    var msg = $('.fcx-field__msg', field);
    if (msg) msg.textContent = message || '';
  }

  /**
   * 校验单个输入框
   * @param {HTMLInputElement} input
   * @param {object} options { required, rule, confirmOf }
   */
  function validateField(input, options) {
    var opts = options || {};
    var value = input.value.trim();
    if (!value) {
      setFieldError(input, opts.required === false ? '' : (opts.emptyText || '该项不能为空'));
      return !opts.required;
    }
    if (opts.confirmOf && value !== opts.confirmOf.value.trim()) {
      setFieldError(input, '两次输入的密码不一致');
      return false;
    }
    var rule = opts.rule ? RULES[opts.rule] : null;
    if (rule && !rule.test.test(value)) {
      setFieldError(input, opts.ruleText || rule.message);
      return false;
    }
    setFieldError(input, '');
    return true;
  }

  function initFieldFocus() {
    $$('.fcx-field__input').forEach(function (input) {
      input.addEventListener('focus', function () {
        var field = fieldOf(input);
        if (field) field.classList.add('is-focus');
      });
      input.addEventListener('blur', function () {
        var field = fieldOf(input);
        if (field) field.classList.remove('is-focus');
      });
    });
  }

  /* ------------------------------------------------------------- 其它 */
  function requireLogin(redirectName) {
    if (window.FCX_API && window.FCX_API.isLogin()) return true;
    toast('请先登录');
    setTimeout(function () {
      location.href = PAGE_DIR + 'login.html?redirect=' + encodeURIComponent(redirectName || (location.pathname.split('/').pop() + location.search));
    }, 700);
    return false;
  }

  function initEnterSubmit(form, callback) {
    if (!form) return;
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      callback();
    });
  }

  window.FCX = {
    pageDir: PAGE_DIR,
    $: $, $$: $$, esc: esc, icon: icon, asset: asset,
    fmtCount: fmtCount, fmtDuration: fmtDuration, fmtDate: fmtDate,
    qs: qs, debounce: debounce, store: store,
    toast: toast, confirm: confirmDialog,
    renderTabbar: renderTabbar,
    initScrollEffects: initScrollEffects,
    initReveal: initReveal,
    initFieldFocus: initFieldFocus,
    skeletonRows: skeletonRows,
    songRowHtml: songRowHtml,
    setFieldError: setFieldError,
    validateField: validateField,
    rules: RULES,
    requireLogin: requireLogin,
    initEnterSubmit: initEnterSubmit
  };

  document.addEventListener('DOMContentLoaded', function () {
    initFieldFocus();
    initScrollEffects();
    initReveal();
  });
})(window, document);
