/**
 * 番茄音乐 · 关于与帮助页脚本
 * 文件：js/fcx-about.js      作者：冯玺成    学号：24001010403
 * 时间：2026-12-07　大模型：DeepSeek-V3
 * 说明：手风琴（accordion）展开收起交互，同一时间只展开一项。
 */
(function () {
  'use strict';

  var F = window.FCX;

  function openItem(item) {
    var body = item.querySelector('.fcx-acc__body');
    item.classList.add('is-open');
    body.style.maxHeight = body.scrollHeight + 'px';
  }

  function closeItem(item) {
    var body = item.querySelector('.fcx-acc__body');
    item.classList.remove('is-open');
    body.style.maxHeight = '0px';
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (window.FCX_PLAYER) window.FCX_PLAYER.init();

    var items = F.$$('[data-acc] .fcx-acc__item');
    items.forEach(function (item) {
      if (item.classList.contains('is-open')) openItem(item);
      else closeItem(item);

      item.querySelector('.fcx-acc__head').addEventListener('click', function () {
        var isOpen = item.classList.contains('is-open');
        items.forEach(function (other) { closeItem(other); });
        if (!isOpen) openItem(item);
      });
    });

    window.addEventListener('resize', function () {
      items.forEach(function (item) {
        if (item.classList.contains('is-open')) openItem(item);
      });
    });
  });
})();
