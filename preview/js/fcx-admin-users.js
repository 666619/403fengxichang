/**
 * 番茄音乐 · 后台「用户管理」页面配置
 * 文件：js/fcx-admin-users.js     作者：冯玺成    学号：24001010403
 * 时间：2026-12-07　大模型：DeepSeek-V3
 */
(function () {
  'use strict';

  var AD = window.FCX_ADMIN;
  var AVATARS = [];
  for (var i = 1; i <= 4; i++) {
    AVATARS.push({ value: 'images/avatars/a' + i + '.svg', label: '头像 a' + i });
  }

  document.addEventListener('DOMContentLoaded', function () {
    AD.guard().then(function (user) {
      if (!user) return;
      AD.renderShell('users');

      AD.resource({
        entityName: '用户',
        endpoint: '/api/admin/users',
        searchPlaceholder: '搜索用户名 / 昵称 / 手机号',
        labelOf: function (row) { return row.nickname + '（' + row.username + '）'; },
        defaults: { role: 'user', vip: 0, status: 1, avatar: AVATARS[0].value },
        columns: [
          {
            label: '用户',
            render: function (row) {
              return '<div class="fcx-ad-cell-cover">' +
                '<img src="' + AD.asset(row.avatar) + '" alt="" style="border-radius:50%">' +
                '<div class="fcx-ad-cell-title"><b>' + AD.esc(row.nickname) + '</b>' +
                '<span>@' + AD.esc(row.username) + '</span></div></div>';
            }
          },
          { label: '手机号', render: function (row) { return AD.esc(row.phone || '—'); }, cls: 'fcx-ad-num' },
          {
            label: '角色',
            render: function (row) {
              return row.role === 'admin'
                ? '<span class="fcx-ad-tag fcx-ad-tag--blue">管理员</span>'
                : '<span class="fcx-ad-tag fcx-ad-tag--grey">普通用户</span>';
            }
          },
          { label: 'VIP', render: function (row) { return row.vip ? '<span class="fcx-ad-tag fcx-ad-tag--green">VIP</span>' : '—'; } },
          {
            label: '状态',
            render: function (row) {
              return row.status === 1 ? '<span class="fcx-ad-tag fcx-ad-tag--green">正常</span>'
                : '<span class="fcx-ad-tag">已禁用</span>';
            }
          },
          { label: '注册时间', render: function (row) { return AD.esc(row.createdAt); }, cls: 'fcx-ad-num' }
        ],
        fields: [
          {
            name: 'username', label: '用户名', required: true, createOnly: true,
            placeholder: '字母开头 3~18 位', pattern: /^[a-zA-Z][a-zA-Z0-9_]{2,17}$/,
            patternText: '需以字母开头，3~18 位字母、数字或下划线'
          },
          {
            name: 'password', label: '初始密码', required: true, createOnly: true,
            placeholder: '至少 6 位', pattern: /^.{6,20}$/, patternText: '密码需 6~20 位'
          },
          { name: 'nickname', label: '昵称', placeholder: '番茄小冯' },
          {
            name: 'phone', label: '手机号', placeholder: '11 位手机号',
            pattern: /^1[3-9]\d{9}$/, patternText: '手机号格式不正确'
          },
          {
            name: 'role', label: '角色', type: 'select',
            options: [{ value: 'user', label: '普通用户' }, { value: 'admin', label: '管理员' }]
          },
          {
            name: 'vip', label: 'VIP', type: 'select',
            options: [{ value: 0, label: '否' }, { value: 1, label: '是' }]
          },
          {
            name: 'status', label: '账号状态', type: 'select',
            options: [{ value: 1, label: '正常' }, { value: 0, label: '禁用' }]
          },
          { name: 'avatar', label: '头像', type: 'select', options: AVATARS }
        ]
      }).start();
    });
  });
})();
