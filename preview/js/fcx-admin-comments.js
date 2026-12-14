/**
 * 番茄音乐 · 后台「评论巡查」页面配置（只读）
 * 文件：js/fcx-admin-comments.js  作者：冯玺成    学号：24001010403
 * 时间：2026-12-07　大模型：DeepSeek-V3
 */
(function () {
  'use strict';

  var AD = window.FCX_ADMIN;

  document.addEventListener('DOMContentLoaded', function () {
    AD.guard().then(function (user) {
      if (!user) return;
      AD.renderShell('comments');

      AD.resource({
        entityName: '评论',
        endpoint: '/api/admin/comments',
        searchPlaceholder: '搜索评论内容 / 昵称',
        readOnly: true,
        labelOf: function (row) { return row.content; },
        columns: [
          { label: 'ID', render: function (row) { return '#' + row.id; }, cls: 'fcx-ad-num' },
          {
            label: '所属歌曲',
            render: function (row) {
              return row.songTitle
                ? '<a href="../player.html?id=' + row.songId + '" target="_blank" style="color:#ff3c4e">' +
                  AD.esc(row.songTitle) + '</a>'
                : '<span class="fcx-ad-muted">已删除</span>';
            }
          },
          { label: '昵称', render: function (row) { return AD.esc(row.nickname); } },
          {
            label: '评论内容',
            render: function (row) {
              var text = AD.esc(row.content);
              return '<span title="' + text + '">' + (text.length > 26 ? text.slice(0, 26) + '…' : text) + '</span>';
            }
          },
          { label: '时间', render: function (row) { return AD.esc(row.createdAt); }, cls: 'fcx-ad-num' }
        ],
        fields: []
      }).start();
    });
  });
})();
