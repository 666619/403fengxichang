/**
 * 番茄音乐 · 后台图表库（canvas 手写，替代 ECharts）
 * 文件：js/fcx-chart.js      作者：冯玺成    学号：24001010403
 * 时间：2026-12-07　大模型：DeepSeek-V3
 * 说明：提供柱状图、折线图、环形图、横向条形图四种图表，全部使用原生 canvas 绘制，
 *       支持高 DPI 自适应与首次绘制动画，不引入任何第三方图表库。
 */
(function (window) {
  'use strict';

  var PALETTE = ['#ff3c4e', '#ff7a4d', '#ffb020', '#22c55e', '#4facfe', '#8e2de2', '#f953c6', '#00c6ff'];

  function prepare(canvas) {
    var dpr = window.devicePixelRatio || 1;
    var rect = canvas.getBoundingClientRect();
    var width = rect.width || canvas.clientWidth || 320;
    var height = rect.height || canvas.clientHeight || 200;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    return { ctx: ctx, width: width, height: height };
  }

  function formatNum(value) {
    var num = Number(value) || 0;
    if (num >= 100000000) return (num / 100000000).toFixed(1) + '亿';
    if (num >= 10000) return (num / 10000).toFixed(num >= 100000 ? 0 : 1) + '万';
    return String(num);
  }

  function animate(duration, onFrame) {
    var start = null;
    var finished = false;
    function draw(progress) {
      if (finished) return;
      // easeOutCubic
      onFrame(1 - Math.pow(1 - progress, 3));
    }
    function step(timestamp) {
      if (finished) return;
      if (start === null) start = timestamp;
      var progress = Math.min(1, (timestamp - start) / duration);
      draw(progress);
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
    // 兜底：某些环境（如无头浏览器截图）不产生动画帧，定时器仍会把图表画到最终状态
    setTimeout(function () {
      if (finished) return;
      finished = true;
      onFrame(1);
    }, duration + 120);
  }

  function roundRect(ctx, x, y, w, h, r) {
    var radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x, y, w, h, radius);
    } else {
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + w - radius, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
      ctx.lineTo(x + w, y + h - radius);
      ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
      ctx.lineTo(x + radius, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
    }
  }

  /* --------------------------------------------------------- 柱状图 */
  function bar(canvas, data, options) {
    var opts = options || {};
    var env = prepare(canvas);
    var ctx = env.ctx;
    var width = env.width;
    var height = env.height;
    var padding = { top: 22, right: 12, bottom: 30, left: 40 };
    var plotW = width - padding.left - padding.right;
    var plotH = height - padding.top - padding.bottom;
    var max = Math.max.apply(null, data.map(function (item) { return item.value; }).concat([1]));
    var axisMax = Math.ceil(max / 4) * 4 || 4;

    animate(700, function (p) {
      ctx.clearRect(0, 0, width, height);
      // 网格与刻度
      ctx.strokeStyle = '#eef0f3';
      ctx.fillStyle = '#9aa0aa';
      ctx.font = '10px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (var i = 0; i <= 4; i++) {
        var y = padding.top + plotH - (plotH / 4) * i;
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(width - padding.right, y);
        ctx.stroke();
        ctx.fillText(String((axisMax / 4) * i), padding.left - 8, y);
      }

      var slot = plotW / data.length;
      var barW = Math.min(30, slot * 0.52);
      data.forEach(function (item, index) {
        var h = (item.value / axisMax) * plotH * p;
        var x = padding.left + slot * index + (slot - barW) / 2;
        var y = padding.top + plotH - h;
        var gradient = ctx.createLinearGradient(0, y, 0, padding.top + plotH);
        gradient.addColorStop(0, opts.color || '#ff6a4d');
        gradient.addColorStop(1, 'rgba(255, 60, 78, .35)');
        ctx.fillStyle = gradient;
        roundRect(ctx, x, y, barW, Math.max(h, 2), 6);
        ctx.fill();

        ctx.fillStyle = '#4b4f58';
        ctx.font = '11px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(item.name, x + barW / 2, padding.top + plotH + 9);
        if (p > 0.65) {
          ctx.fillStyle = '#17181c';
          ctx.textBaseline = 'bottom';
          ctx.fillText(formatNum(item.value), x + barW / 2, y - 4);
        }
      });
    });
  }

  /* --------------------------------------------------------- 折线图 */
  function line(canvas, series, options) {
    var opts = options || {};
    var env = prepare(canvas);
    var ctx = env.ctx;
    var width = env.width;
    var height = env.height;
    var padding = { top: 22, right: 16, bottom: 30, left: 36 };
    var plotW = width - padding.left - padding.right;
    var plotH = height - padding.top - padding.bottom;
    var values = series.values;
    var max = Math.max.apply(null, values.concat([1]));
    var axisMax = Math.max(4, Math.ceil(max / 4) * 4);
    var labels = series.labels || series.dates || [];

    animate(760, function (p) {
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = '#eef0f3';
      ctx.fillStyle = '#9aa0aa';
      ctx.font = '10px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (var i = 0; i <= 4; i++) {
        var y = padding.top + plotH - (plotH / 4) * i;
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(width - padding.right, y);
        ctx.stroke();
        ctx.fillText(String((axisMax / 4) * i), padding.left - 7, y);
      }

      var stepX = labels.length > 1 ? plotW / (labels.length - 1) : plotW;
      var points = values.map(function (value, index) {
        return {
          x: padding.left + stepX * index,
          y: padding.top + plotH - (value / axisMax) * plotH * p
        };
      });

      // 面积
      var gradient = ctx.createLinearGradient(0, padding.top, 0, padding.top + plotH);
      gradient.addColorStop(0, opts.fill || 'rgba(255, 60, 78, .22)');
      gradient.addColorStop(1, 'rgba(255, 60, 78, 0)');
      ctx.beginPath();
      ctx.moveTo(points[0].x, padding.top + plotH);
      points.forEach(function (point) { ctx.lineTo(point.x, point.y); });
      ctx.lineTo(points[points.length - 1].x, padding.top + plotH);
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.fill();

      // 折线
      ctx.beginPath();
      points.forEach(function (point, index) {
        if (index === 0) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
      });
      ctx.strokeStyle = opts.color || '#ff3c4e';
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // 数据点
      points.forEach(function (point) {
        ctx.beginPath();
        ctx.arc(point.x, point.y, 3.4, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.strokeStyle = opts.color || '#ff3c4e';
        ctx.lineWidth = 2;
        ctx.stroke();
      });

      // x 轴标签
      ctx.fillStyle = '#9aa0aa';
      ctx.font = '10px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      labels.forEach(function (label, index) {
        ctx.fillText(String(label).slice(5), points[index].x, padding.top + plotH + 9);
      });
    });
  }

  /* --------------------------------------------------------- 环形图 */
  function donut(canvas, data, options) {
    var opts = options || {};
    var env = prepare(canvas);
    var ctx = env.ctx;
    var width = env.width;
    var height = env.height;
    var cx = width * 0.36;
    var cy = height / 2;
    var radius = Math.min(width * 0.3, height * 0.4);
    var inner = radius * 0.62;
    var total = data.reduce(function (sum, item) { return sum + item.value; }, 0) || 1;

    animate(780, function (p) {
      ctx.clearRect(0, 0, width, height);
      var startAngle = -Math.PI / 2;
      data.forEach(function (item, index) {
        var angle = (item.value / total) * Math.PI * 2 * p;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, startAngle, startAngle + angle);
        ctx.arc(cx, cy, inner, startAngle + angle, startAngle, true);
        ctx.closePath();
        ctx.fillStyle = PALETTE[index % PALETTE.length];
        ctx.fill();
        startAngle += angle;
      });

      // 中心文字
      ctx.fillStyle = '#17181c';
      ctx.font = '700 19px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(total), cx, cy - 6);
      ctx.fillStyle = '#9aa0aa';
      ctx.font = '11px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(opts.centerLabel || '总计', cx, cy + 13);

      // 图例
      var legendX = width * 0.66;
      var legendY = cy - (data.length * 22) / 2 + 6;
      data.forEach(function (item, index) {
        ctx.fillStyle = PALETTE[index % PALETTE.length];
        roundRect(ctx, legendX, legendY + index * 22 - 5, 9, 9, 3);
        ctx.fill();
        ctx.fillStyle = '#4b4f58';
        ctx.font = '11.5px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.name + '  ' + item.value, legendX + 15, legendY + index * 22);
      });
    });
  }

  /* ------------------------------------------------- 横向条形图 */
  function hbar(canvas, data, options) {
    var opts = options || {};
    var env = prepare(canvas);
    var ctx = env.ctx;
    var width = env.width;
    var height = env.height;
    var padding = { top: 14, right: 60, bottom: 8, left: 4 };
    var plotW = width - padding.left - padding.right;
    var rowH = (height - padding.top - padding.bottom) / Math.max(data.length, 1);
    var max = Math.max.apply(null, data.map(function (item) { return item.value; }).concat([1]));

    animate(720, function (p) {
      ctx.clearRect(0, 0, width, height);
      data.forEach(function (item, index) {
        var y = padding.top + rowH * index + (rowH - 16) / 2;
        ctx.fillStyle = '#9aa0aa';
        ctx.font = '11.5px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.name.length > 9 ? item.name.slice(0, 9) + '…' : item.name, padding.left, y + 8);

        ctx.fillStyle = '#f2f3f6';
        roundRect(ctx, padding.left, y + 20, plotW, 6, 3);
        ctx.fill();

        var w = (item.value / max) * plotW * p;
        var gradient = ctx.createLinearGradient(padding.left, 0, padding.left + w, 0);
        gradient.addColorStop(0, opts.color || '#ff7a4d');
        gradient.addColorStop(1, '#ff2d55');
        ctx.fillStyle = gradient;
        roundRect(ctx, padding.left, y + 20, Math.max(w, 3), 6, 3);
        ctx.fill();

        ctx.fillStyle = '#17181c';
        ctx.font = '600 11px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(formatNum(item.value), width - 6, y + 8);
      });
      // 行间距较大时补一行标题占位（保持排版稳定）
      if (rowH > 46) {
        ctx.fillStyle = '#c8ccd4';
        ctx.font = '11px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'left';
      }
    });
  }

  window.FCX_CHART = { bar: bar, line: line, donut: donut, hbar: hbar, palette: PALETTE, formatNum: formatNum };
})(window);

