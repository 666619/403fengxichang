/**
 * 番茄音乐 · 接口访问层
 * 文件：js/fcx-api.js        作者：冯玺成    学号：24001010403
 * 时间：2026-12-07　大模型：DeepSeek-V3
 * 说明：对 fetch 做统一封装：自动携带 token、统一解析 {code,message,data}、
 *       401 统一清理登录态并跳转登录页；后端与页面同源时使用相对路径，
 *       用 Live Server 等其它端口打开时自动回退到 http://127.0.0.1:3000。
 */
(function (window) {
  'use strict';

  var TOKEN_KEY = 'fcx_token';
  var USER_KEY = 'fcx_user';

  var pagePort = location.port;
  var samePort = pagePort === '8403' || pagePort === '';
  var base = window.FCX_API_BASE !== undefined
    ? window.FCX_API_BASE
    : (samePort ? '' : 'http://127.0.0.1:8403');

  function getToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; }
  }

  function setToken(token, user) {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch (e) { /* 隐私模式忽略 */ }
  }

  function getUser() {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch (e) { return null; }
  }

  function clearAuth() {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch (e) { /* ignore */ }
  }

  // 401 的默认处理：清登录态并回登录页，登录页自身可覆盖此行为
  var onUnauthorized = function (message) {
    clearAuth();
    if (window.FCX && window.FCX.toast) window.FCX.toast(message || '请先登录');
    var here = location.pathname.split('/').pop() || 'index.html';
    if (here !== 'login.html') {
      setTimeout(function () {
        location.href = base.replace(/\/$/, '') === '' ? 'login.html' : 'login.html';
      }, 700);
    }
  };

  function buildUrl(path, query) {
    var url = base + path;
    if (!query) return url;
    var parts = [];
    Object.keys(query).forEach(function (key) {
      var value = query[key];
      if (value === undefined || value === null || value === '') return;
      parts.push(encodeURIComponent(key) + '=' + encodeURIComponent(value));
    });
    return parts.length ? url + (url.indexOf('?') >= 0 ? '&' : '?') + parts.join('&') : url;
  }

  /**
   * 发起一次请求
   * @param {string} path  例如 '/api/home'
   * @param {object} options { method, query, body, silent }
   */
  function request(path, options) {
    var opts = options || {};
    var headers = { Accept: 'application/json' };
    var token = getToken();
    if (token) headers.Authorization = 'Bearer ' + token;
    var init = { method: opts.method || 'GET', headers: headers, cache: 'no-store' };
    if (opts.body !== undefined) {
      headers['Content-Type'] = 'application/json; charset=utf-8';
      init.body = JSON.stringify(opts.body);
    }

    return fetch(buildUrl(path, opts.query), init)
      .then(function (res) {
        return res.json().catch(function () {
          throw new Error('接口返回格式异常（HTTP ' + res.status + '）');
        });
      })
      .then(function (payload) {
        // 规则：服务器返回的数据与错误信息都要输出到浏览器控制台
        if (window.console && console.log) {
          console.log('[fcx-api] ' + init.method + ' ' + path, payload);
        }
        if (payload.code === 0) return payload.data;
        if (payload.code === 401 && !opts.silent) onUnauthorized(payload.msg);
        var err = new Error(payload.msg || '请求失败');
        err.code = payload.code;
        throw err;
      })
      .catch(function (err) {
        if (window.console && console.error) {
          console.error('[fcx-api] 请求失败 ' + init.method + ' ' + path, err);
        }
        if (err instanceof TypeError) {
          err.message = '无法连接后端接口，请先运行 node backend/server.js';
        }
        throw err;
      });
  }

  window.FCX_API = {
    base: base,
    request: request,
    get: function (path, query, opts) {
      return request(path, Object.assign({}, opts, { method: 'GET', query: query }));
    },
    post: function (path, body, opts) {
      return request(path, Object.assign({}, opts, { method: 'POST', body: body || {} }));
    },
    put: function (path, body, opts) {
      return request(path, Object.assign({}, opts, { method: 'PUT', body: body || {} }));
    },
    del: function (path, opts) {
      return request(path, Object.assign({}, opts, { method: 'DELETE' }));
    },
    getToken: getToken,
    setToken: setToken,
    getUser: getUser,
    clearAuth: clearAuth,
    setUnauthorizedHandler: function (fn) { onUnauthorized = fn; },
    isLogin: function () { return !!getToken(); }
  };
})(window);
