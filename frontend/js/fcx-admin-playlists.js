/**
 * 番茄音乐 · 后台「歌单管理」页面配置
 * 文件：js/fcx-admin-playlists.js   作者：冯玺成    学号：24001010403
 * 时间：2026-12-07　大模型：DeepSeek-V3
 */
(function () {
  'use strict';

  var AD = window.FCX_ADMIN;
  var CATEGORIES = ['流行', '电子', '民谣', '摇滚', '古风', '说唱'];
  var COVERS = [];
  for (var i = 1; i <= 12; i++) {
    COVERS.push({ value: 'images/covers/c' + (i < 10 ? '0' + i : i) + '.svg', label: '封面 c' + (i < 10 ? '0' + i : i) });
  }

  document.addEventListener('DOMContentLoaded', function () {
    AD.guard().then(function (user) {
      if (!user) return;
      AD.renderShell('playlists');

      AD.resource({
        entityName: '歌单',
        endpoint: '/api/admin/playlists',
        searchPlaceholder: '搜索歌单名称 / 简介 / 创建者',
        labelOf: function (row) { return row.name; },
        defaults: { category: '流行', cover: COVERS[0].value, creator: '番茄编辑部', plays: 0 },
        columns: [
          {
            label: '歌单',
            render: function (row) {
              return '<div class="fcx-ad-cell-cover">' +
                '<img src="' + AD.asset(row.cover) + '" alt="">' +
                '<div class="fcx-ad-cell-title"><b>' + AD.esc(row.name) + '</b>' +
                '<span>' + AD.esc(row.creator) + ' · ' + row.songCount + ' 首</span></div></div>';
            }
          },
          { label: '分类', render: function (row) { return '<span class="fcx-ad-tag">' + AD.esc(row.category) + '</span>'; } },
          {
            label: '简介',
            render: function (row) {
              var text = AD.esc(row.description);
              return '<span title="' + text + '">' + (text.length > 18 ? text.slice(0, 18) + '…' : text) + '</span>';
            }
          },
          { label: '播放量', render: function (row) { return AD.fmtNum(row.plays); }, cls: 'fcx-ad-num' },
          { label: '创建时间', render: function (row) { return AD.esc(row.createdAt); }, cls: 'fcx-ad-num' }
        ],
        fields: [
          { name: 'name', label: '歌单名称', required: true, placeholder: '如：深夜情绪电台' },
          {
            name: 'category', label: '分类', type: 'select',
            options: CATEGORIES.map(function (item) { return { value: item, label: item }; })
          },
          { name: 'creator', label: '创建者', placeholder: '番茄编辑部' },
          { name: 'plays', label: '播放量', type: 'number', placeholder: '0' },
          { name: 'cover', label: '封面图片', type: 'select', options: COVERS },
          { name: 'description', label: '歌单简介', type: 'textarea', full: true, placeholder: '一句话介绍这个歌单' }
        ]
      }).start();
    });
  });
})();
