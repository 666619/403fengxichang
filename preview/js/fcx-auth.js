/**
 * 番茄音乐 · 登录 / 注册页脚本（两个页面共用）
 * 文件：js/fcx-auth.js      作者：冯玺成    学号：24001010403
 * 时间：2026-12-07　大模型：DeepSeek-V3
 * 说明：根据表单是否包含「确认密码」字段区分登录与注册；
 *       实现图形验证码拉取与刷新、密码显隐、逐项校验、提交防重复、登录态保存与跳转。
 */
(function () {
  'use strict';

  var F = window.FCX;
  var API = window.FCX_API;

  var captchaId = '';
  var submitting = false;
  var isRegister = false;
  var form = null;

  /* ------------------------------------------------------- 图形验证码 */
  function refreshCaptcha() {
    var box = F.$('[data-captcha]');
    API.get('/api/auth/captcha').then(function (data) {
      captchaId = data.id;
      box.innerHTML = '<img src="' + data.image + '" alt="图形验证码">';
    }).catch(function (err) {
      F.toast('验证码加载失败：' + err.message);
    });
  }

  /* ------------------------------------------------------------ 校验 */
  function fieldByName(name) {
    return form.querySelector('[name="' + name + '"]');
  }

  function validateAll(silent) {
    var ok = true;
    var fields = [
      { name: 'username', rule: 'username' },
      { name: 'password', rule: 'password' }
    ];
    if (isRegister) {
      fields = [
        { name: 'username', rule: 'username' },
        { name: 'nickname', rule: 'nickname' },
        { name: 'phone', rule: 'phone', required: false },
        { name: 'password', rule: 'password' },
        { name: 'confirm', rule: null, confirmOf: 'password' }
      ];
    }
    fields.forEach(function (item) {
      var input = fieldByName(item.name);
      if (!input) return;
      var valid = F.validateField(input, {
        rule: item.rule,
        required: item.required !== false,
        confirmOf: item.confirmOf ? fieldByName(item.confirmOf) : null
      });
      if (!valid) ok = false;
    });

    var captchaInput = fieldByName('captchaCode');
    if (!captchaInput.value.trim()) {
      F.setFieldError(captchaInput, '请输入图形验证码');
      ok = false;
    } else {
      F.setFieldError(captchaInput, '');
    }

    if (isRegister) {
      var agree = F.$('[data-agree]');
      if (!agree.classList.contains('is-checked')) {
        if (!silent) F.toast('请先勾选同意用户协议');
        ok = false;
      }
    }
    return ok;
  }

  /* ------------------------------------------------------------ 提交 */
  function submit() {
    if (submitting) return;
    if (!validateAll()) return;

    var btn = F.$('[data-submit]');
    var payload = {
      username: fieldByName('username').value.trim(),
      password: fieldByName('password').value,
      captchaId: captchaId,
      captchaCode: fieldByName('captchaCode').value.trim()
    };
    if (isRegister) {
      payload.nickname = fieldByName('nickname').value.trim();
      payload.phone = fieldByName('phone').value.trim();
    }

    submitting = true;
    btn.disabled = true;
    btn.textContent = isRegister ? '注册中…' : '登录中…';

    API.post(isRegister ? '/api/auth/register' : '/api/auth/login', payload)
      .then(function (data) {
        API.setToken(data.token, data.user);
        F.toast((isRegister ? '注册成功，' : '登录成功，') + '欢迎你，' + data.user.nickname);
        var redirect = new URLSearchParams(location.search).get('redirect');
        var target = redirect ? decodeURIComponent(redirect) : (data.user.role === 'admin' ? 'admin/index.html' : 'mine.html');
        setTimeout(function () { location.replace(target); }, 650);
      })
      .catch(function (err) {
        F.toast(err.message);
        if (/验证码/.test(err.message)) refreshCaptcha();
        submitting = false;
        btn.disabled = false;
        btn.textContent = isRegister ? '注 册' : '登 录';
      });
  }

  /* ------------------------------------------------------------ 绑定 */
  function bind() {
    form = F.$('[data-form]');
    isRegister = !!fieldByName('confirm');

    F.$('[data-captcha]').addEventListener('click', refreshCaptcha);

    // 密码显隐切换
    F.$$('[data-act="toggle-pwd"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var input = btn.closest('.fcx-field__box').querySelector('input');
        var show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.innerHTML = F.icon(show ? 'eye-off' : 'eye', 'fcx-icon--sm');
      });
    });

    // 协议勾选
    var agree = F.$('[data-agree]') || F.$('[data-remember]');
    if (agree) {
      agree.addEventListener('click', function (event) {
        if (event.target.closest('a')) return;
        agree.classList.toggle('is-checked');
      });
    }

    var forget = F.$('[data-act="forget"]');
    if (forget) {
      forget.addEventListener('click', function () {
        F.toast('请联系管理员重置密码（admin / 123456）');
      });
    }

    // 逐项失去焦点校验
    F.$$('.fcx-field__input').forEach(function (input) {
      input.addEventListener('blur', function () {
        if (!input.value.trim()) return;
        var name = input.getAttribute('name');
        if (name === 'confirm') {
          F.validateField(input, { confirmOf: fieldByName('password') });
          return;
        }
        var rule = input.getAttribute('data-rule');
        F.validateField(input, { rule: rule, required: false });
      });
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      submit();
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    bind();
    refreshCaptcha();
    var first = form.querySelector('input[name="username"]');
    if (first) first.focus();
  });
})();
