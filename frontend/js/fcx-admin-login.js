/**
 * 番茄音乐 · 后台登录脚本
 * 文件：js/fcx-admin-login.js   作者：冯玺成    学号：24001010403
 * 时间：2026-12-07　大模型：DeepSeek-V3
 * 说明：提交管理员账号密码，校验成功后保存 token 并跳转到仪表盘或 redirect 指定页面。
 */
(function () {
  'use strict';

  var API = window.FCX_API;
  var AD = window.FCX_ADMIN;
  var form = null;
  var submitting = false;

  function submit() {
    if (submitting) return;
    var username = form.querySelector('[name="username"]');
    var password = form.querySelector('[name="password"]');
    var ok = true;

    [username, password].forEach(function (input) {
      var field = input.closest('[data-field]');
      var empty = !input.value.trim();
      field.style.borderColor = empty ? '#f5222d' : '';
      if (empty) ok = false;
    });
    if (!ok) return AD.toast('请填写用户名与密码');

    submitting = true;
    var btn = form.querySelector('[data-submit]');
    btn.disabled = true;
    btn.textContent = '登录中…';

    API.post('/api/auth/login', { username: username.value.trim(), password: password.value })
      .then(function (data) {
        if (data.user.role !== 'admin') {
          AD.toast('该账号不是管理员，无法进入后台');
          submitting = false;
          btn.disabled = false;
          btn.textContent = '登 录 后 台';
          return;
        }
        API.setToken(data.token, data.user);
        AD.toast('登录成功，正在进入后台…');
        var redirect = new URLSearchParams(location.search).get('redirect');
        setTimeout(function () {
          location.replace(redirect ? decodeURIComponent(redirect) : 'index.html');
        }, 600);
      })
      .catch(function (err) {
        AD.toast(err.message);
        submitting = false;
        btn.disabled = false;
        btn.textContent = '登 录 后 台';
      });
  }

  document.addEventListener('DOMContentLoaded', function () {
    form = document.querySelector('[data-form]');

    // 已登录且是管理员时直接跳转仪表盘
    if (API.isLogin()) {
      API.get('/api/auth/me', null, { silent: true }).then(function (user) {
        if (user.role === 'admin') location.replace('index.html');
      }).catch(function () { /* 忽略 */ });
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      submit();
    });

    var eye = form.querySelector('[data-act="eye"]');
    eye.addEventListener('click', function () {
      var input = form.querySelector('[name="password"]');
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      eye.innerHTML = AD.icon(show ? 'eye-off' : 'eye', 'fcx-icon--sm');
    });
  });
})();
