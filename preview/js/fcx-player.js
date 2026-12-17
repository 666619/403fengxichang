/**
 * 番茄音乐 · 全局播放器内核
 * 文件：js/fcx-player.js     作者：冯玺成    学号：24001010403
 * 时间：2026-12-07　大模型：DeepSeek-V3
 * 说明：一个页面只创建一个 <audio>，队列、播放模式、进度、迷你播放条统一由本文件管理；
 *       播放记忆写入 localStorage，刷新或跳转页面后仍能续播（本地存储效果）。
 */
(function (window, document) {
  'use strict';

  var MODES = ['list', 'single', 'shuffle'];
  var MODE_TEXT = { list: '列表循环', single: '单曲循环', shuffle: '随机播放' };
  var STORE_KEY = 'fcx_player_state';

  var audio = null;
  var state = {
    queue: [],
    index: -1,
    mode: 'list',
    playing: false
  };
  var listeners = {};
  var mini = null;

  /* -------------------------------------------------------------- 工具 */
  function emit(type, detail) {
    var list = listeners[type] || [];
    list.forEach(function (fn) { try { fn(detail); } catch (e) { console.error(e); } });
    document.dispatchEvent(new CustomEvent('fcx:' + type, { detail: detail }));
  }

  function on(type, fn) {
    if (!listeners[type]) listeners[type] = [];
    listeners[type].push(fn);
    return function () {
      listeners[type] = listeners[type].filter(function (item) { return item !== fn; });
    };
  }

  function current() {
    return state.index >= 0 ? state.queue[state.index] : null;
  }

  function API_BASE_FIX(path) {
    // 音频为本地相对路径，需按页面所在目录补前缀
    if (!path) return '';
    if (/^(https?:)?\/\//.test(path)) return path;
    var dir = location.pathname.indexOf('/admin/') >= 0 ? '../' : '';
    return dir + path.replace(/^\.?\//, '');
  }

  function saveState() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        queue: state.queue.slice(0, 30),
        index: state.index,
        mode: state.mode,
        time: audio ? audio.currentTime : 0
      }));
    } catch (e) { /* ignore */ }
  }

  function restoreState() {
    try {
      var saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (saved && saved.queue && saved.queue.length) {
        state.queue = saved.queue;
        // 恢复的队列如果还没选中曲目（index < 0），默认选中第一首，保证迷你播放条有内容
        state.index = saved.index >= 0 ? Math.min(saved.index, saved.queue.length - 1) : 0;
        state.mode = MODES.indexOf(saved.mode) >= 0 ? saved.mode : 'list';
        if (audio && saved.time) audio.currentTime = saved.time;
      }
    } catch (e) { /* ignore */ }
  }

  /* ------------------------------------------------------------ 初始化 */
  function ensureAudio() {
    if (audio) return audio;
    audio = document.createElement('audio');
    audio.preload = 'metadata';
    audio.setAttribute('data-fcx-audio', '');
    document.body.appendChild(audio);

    audio.addEventListener('timeupdate', function () {
      emit('time', { current: audio.currentTime, duration: audio.duration || 0 });
      updateMiniProgress();
    });
    audio.addEventListener('loadedmetadata', function () {
      emit('loaded', { duration: audio.duration || 0 });
    });
    audio.addEventListener('play', function () {
      state.playing = true;
      emit('play', current());
      syncPlayingClass();
    });
    audio.addEventListener('pause', function () {
      state.playing = false;
      emit('pause', current());
      syncPlayingClass();
    });
    audio.addEventListener('ended', nextEnded);
    audio.addEventListener('error', function () {
      if (current()) emit('error', current());
    });
    return audio;
  }

  function syncPlayingClass() {
    var id = current() ? current().id : null;
    Array.prototype.forEach.call(document.querySelectorAll('[data-song-id]'), function (el) {
      el.classList.toggle('is-playing', String(el.getAttribute('data-song-id')) === String(id) && state.playing);
    });
    if (mini) {
      mini.classList.toggle('is-playing', state.playing);
      var titleEl = mini.querySelector('[data-fcx-mini-name]');
      var subEl = mini.querySelector('[data-fcx-mini-sub]');
      var coverEl = mini.querySelector('[data-fcx-mini-cover]');
      var btnEl = mini.querySelector('[data-fcx-mini-btn]');
      if (current()) {
        if (titleEl) titleEl.textContent = current().title;
        if (subEl) subEl.textContent = current().artist;
        if (coverEl) coverEl.src = API_BASE_FIX(current().cover);
      }
      if (btnEl) btnEl.innerHTML = window.FCX ? window.FCX.icon(state.playing ? 'pause' : 'play', 'fcx-icon--sm') : '';
    }
  }

  function updateMiniProgress() {
    if (!mini || !audio || !audio.duration) return;
    var bar = mini.querySelector('[data-fcx-mini-progress]');
    if (bar) bar.style.width = ((audio.currentTime / audio.duration) * 100).toFixed(2) + '%';
  }

  /* --------------------------------------------------------- 迷你播放条 */
  function buildMini() {
    var host = document.querySelector('[data-fcx-mini]');
    if (!host) return;
    mini = host;
    mini.className = 'fcx-mini is-hidden';
    mini.innerHTML =
      '<span class="fcx-mini__cover"><img data-fcx-mini-cover src="" alt=""></span>' +
      '<span class="fcx-mini__body">' +
      '<span class="fcx-mini__name fcx-ellipsis" data-fcx-mini-name>未在播放</span>' +
      '<span class="fcx-mini__sub fcx-ellipsis" data-fcx-mini-sub>点击任意歌曲开始</span>' +
      '</span>' +
      '<a class="fcx-mini__btn fcx-mini__btn--play" data-fcx-mini-btn href="player.html"></a>' +
      '<span class="fcx-mini__progress"><i data-fcx-mini-progress></i></span>';

    mini.addEventListener('click', function (event) {
      var btn = event.target.closest('[data-fcx-mini-btn]');
      if (btn) {
        event.preventDefault();
        toggle();
      }
    });
    syncPlayingClass();
    if (state.queue.length) mini.classList.remove('is-hidden');
  }

  /* ------------------------------------------------------------ 播放控制 */
  function playAt(songs, index) {
    ensureAudio();
    state.queue = songs.slice();
    state.index = Math.max(0, Math.min(index, songs.length - 1));
    var song = current();
    if (!song) return;
    audio.src = API_BASE_FIX(song.audio);
    audio.play().then(function () {
      if (mini) mini.classList.remove('is-hidden');
      saveState();
      emit('songchange', song);
    }).catch(function (err) {
      if (window.FCX) window.FCX.toast('音频开始播放失败：' + err.message);
    });
  }

  function play(song, queue) {
    var list = queue && queue.length ? queue : [song];
    var idx = list.findIndex(function (item) { return item.id === song.id; });
    playAt(list, idx < 0 ? 0 : idx);
  }

  function toggle() {
    ensureAudio();
    if (!state.queue.length) {
      // 没有队列时优先恢复上次记忆，否则提示
      restoreState();
      if (state.queue.length) {
        playAt(state.queue, state.index);
        return;
      }
      if (window.FCX) window.FCX.toast('还没有选择歌曲哦');
      return;
    }
    if (audio.paused) audio.play().catch(function () {});
    else audio.pause();
  }

  function next() {
    if (!state.queue.length) return;
    var nextIndex;
    if (state.mode === 'shuffle') {
      nextIndex = Math.floor(Math.random() * state.queue.length);
      if (state.queue.length > 1 && nextIndex === state.index) nextIndex = (nextIndex + 1) % state.queue.length;
    } else {
      nextIndex = (state.index + 1) % state.queue.length;
    }
    playAt(state.queue, nextIndex);
  }

  function prev() {
    if (!state.queue.length) return;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }
    playAt(state.queue, (state.index - 1 + state.queue.length) % state.queue.length);
  }

  function nextEnded() {
    if (state.mode === 'single') {
      audio.currentTime = 0;
      audio.play().catch(function () {});
      return;
    }
    next();
  }

  function seekByRatio(ratio) {
    if (!audio || !audio.duration) return;
    audio.currentTime = Math.max(0, Math.min(1, ratio)) * audio.duration;
  }

  function setMode(mode) {
    state.mode = MODES.indexOf(mode) >= 0 ? mode : 'list';
    saveState();
    emit('mode', state.mode);
    return state.mode;
  }

  function cycleMode() {
    return setMode(MODES[(MODES.indexOf(state.mode) + 1) % MODES.length]);
  }

  function addToQueue(song) {
    if (!song) return;
    var exist = state.queue.findIndex(function (item) { return item.id === song.id; });
    if (exist < 0) {
      state.queue.push(song);
      saveState();
    }
  }

  /* --------------------------------------------------------------- 导出 */
  window.FCX_PLAYER = {
    init: function () {
      ensureAudio();
      restoreState();
      buildMini();
      if ('mediaSession' in navigator) {
        try {
          navigator.mediaSession.setActionHandler('play', function () { toggle(); });
          navigator.mediaSession.setActionHandler('pause', function () { toggle(); });
          navigator.mediaSession.setActionHandler('nexttrack', next);
          navigator.mediaSession.setActionHandler('previoustrack', prev);
        } catch (e) { /* 部分浏览器不支持 */ }
      }
      return this;
    },
    audio: function () { return audio; },
    play: play,
    playAt: playAt,
    toggle: toggle,
    next: next,
    prev: prev,
    seekByRatio: seekByRatio,
    setMode: setMode,
    cycleMode: cycleMode,
    addToQueue: addToQueue,
    current: current,
    queue: function () { return state.queue.slice(); },
    index: function () { return state.index; },
    isPlaying: function () { return state.playing; },
    mode: function () { return state.mode; },
    modeText: function () { return MODE_TEXT[state.mode]; },
    modeTexts: MODE_TEXT,
    on: on,
    emit: emit,
    sync: syncPlayingClass
  };
})(window, document);
