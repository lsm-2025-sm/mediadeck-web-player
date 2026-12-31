/**
 * app.js
 * 界面状态管理、检索交互、播放器控制、自定义片单弹窗与快捷键绑定
 */
(function () {
  'use strict';

  const { OnlineDecoderPlayer, ScreenshotStudio, formatTime, parseTimeInput, isIOS } = window.MediaPlayerEngine;
  const Catalog = window.MediaCatalog;

  const $ = (id) => document.getElementById(id);

  // Elements
  const els = {
    directUrlInput: $('directUrlInput'),
    btnPlayDirectUrl: $('btnPlayDirectUrl'),
    localFileInput: $('localFileInput'),
    btnSyntheticTest: $('btnSyntheticTest'),
    btnOpenCatalogModal: $('btnOpenCatalogModal'),
    btnOpenPhoneModal: $('btnOpenPhoneModal'),

    playerStatusDot: $('playerStatusDot'),
    currentMediaTitle: $('currentMediaTitle'),
    badgeDecoder: $('badgeDecoder'),
    badgeResolution: $('badgeResolution'),
    badgeSpeed: $('badgeSpeed'),
    badgeCors: $('badgeCors'),
    btnToggleHud: $('btnToggleHud'),
    btnPip: $('btnPip'),
    btnWebFullscreen: $('btnWebFullscreen'),
    btnFullscreen: $('btnFullscreen'),
    playerStageWrap: $('playerStageWrap'),
    fsTitleText: $('fsTitleText'),
    btnFsQuickShot: $('btnFsQuickShot'),
    btnFsMarkPoint: $('btnFsMarkPoint'),
    btnFsExit: $('btnFsExit'),
    btnDeckWebFs: $('btnDeckWebFs'),

    videoDropZone: $('videoDropZone'),
    videoPlayer: $('videoPlayer'),
    playerPlaceholder: $('playerPlaceholder'),
    btnQuickDemoHls: $('btnQuickDemoHls'),
    btnQuickSynthetic: $('btnQuickSynthetic'),
    playerLoading: $('playerLoading'),
    playerLoadingText: $('playerLoadingText'),
    playPrompt: $('playPrompt'),
    playPromptText: $('playPromptText'),
    btnResume: $('btnResume'),
    captureFlash: $('captureFlash'),

    decoderHud: $('decoderHud'),
    hudEngine: $('hudEngine'),
    hudRes: $('hudRes'),
    hudBitrate: $('hudBitrate'),
    hudFrames: $('hudFrames'),
    hudBuffer: $('hudBuffer'),
    hudCodecs: $('hudCodecs'),

    intervalBadge: $('intervalBadge'),
    intervalBadgeText: $('intervalBadgeText'),

    timeCurrent: $('timeCurrent'),
    timeDuration: $('timeDuration'),
    seekBarWrap: $('seekBarWrap'),
    seekBuffered: $('seekBuffered'),
    seekPlayed: $('seekPlayed'),
    seekSlider: $('seekSlider'),
    seekTooltip: $('seekTooltip'),

    btnPlayPause: $('btnPlayPause'),
    playPauseIcon: $('playPauseIcon'),
    btnSkipBack: $('btnSkipBack'),
    btnFrameBack: $('btnFrameBack'),
    btnFrameFwd: $('btnFrameFwd'),
    btnSkipFwd: $('btnSkipFwd'),
    btnMute: $('btnMute'),
    volumeSlider: $('volumeSlider'),

    qualitySelect: $('qualitySelect'),
    btnSpeedToggle: $('btnSpeedToggle'),
    speedPopover: $('speedPopover'),
    speedPopoverValue: $('speedPopoverValue'),
    speedSlider: $('speedSlider'),
    chkPreservesPitch: $('chkPreservesPitch'),
    btnCaptureNow: $('btnCaptureNow'),
    btnToggleInterval: $('btnToggleInterval'),

    // Studio
    galleryCountBadge: $('galleryCountBadge'),
    pinpointInput: $('pinpointInput'),
    btnAddCurrentPin: $('btnAddCurrentPin'),
    pinpointChips: $('pinpointChips'),
    btnRunPinpointShots: $('btnRunPinpointShots'),
    btnClearPins: $('btnClearPins'),
    pinpointProgressText: $('pinpointProgressText'),

    clipStartInput: $('clipStartInput'),
    clipEndInput: $('clipEndInput'),
    btnSetClipStart: $('btnSetClipStart'),
    btnSetClipEnd: $('btnSetClipEnd'),
    clipQualitySelect: $('clipQualitySelect'),
    btnRecordClip: $('btnRecordClip'),
    btnStopClip: $('btnStopClip'),
    clipProgressText: $('clipProgressText'),

    enhSharpen: $('enhSharpen'),
    enhSharpenVal: $('enhSharpenVal'),
    enhContrast: $('enhContrast'),
    enhContrastVal: $('enhContrastVal'),
    enhBrightness: $('enhBrightness'),
    enhBrightnessVal: $('enhBrightnessVal'),
    enhSaturation: $('enhSaturation'),
    enhSaturationVal: $('enhSaturationVal'),
    chkEnhanceExport: $('chkEnhanceExport'),

    clipsSection: $('clipsSection'),
    clipsCountBadge: $('clipsCountBadge'),
    btnClearClips: $('btnClearClips'),
    clipsList: $('clipsList'),

    shotFormat: $('shotFormat'),
    shotQuality: $('shotQuality'),
    shotQualityVal: $('shotQualityVal'),
    shotScale: $('shotScale'),
    customWidthField: $('customWidthField'),
    shotCustomWidth: $('shotCustomWidth'),
    shotWatermarkPos: $('shotWatermarkPos'),
    shotFilenameTpl: $('shotFilenameTpl'),
    chkWatermark: $('chkWatermark'),
    chkAutoDownload: $('chkAutoDownload'),

    intervalSec: $('intervalSec'),
    intervalMax: $('intervalMax'),
    btnStartInterval: $('btnStartInterval'),
    btnStopInterval: $('btnStopInterval'),
    sampleCount: $('sampleCount'),
    sampleColumns: $('sampleColumns'),
    btnRunUniformSample: $('btnRunUniformSample'),
    sampleProgressText: $('sampleProgressText'),

    gallerySummary: $('gallerySummary'),
    storyboardCols: $('storyboardCols'),
    btnExportStoryboard: $('btnExportStoryboard'),
    btnDownloadAllShots: $('btnDownloadAllShots'),
    btnClearShots: $('btnClearShots'),
    screenshotGallery: $('screenshotGallery'),

    // Search
    serverModeBadge: $('serverModeBadge'),
    searchForm: $('searchForm'),
    searchInput: $('searchInput'),
    btnMoreResults: $('btnMoreResults'),
    quickTags: $('quickTags'),
    webSearchLinks: $('webSearchLinks'),
    searchWarning: $('searchWarning'),
    searchStatusText: $('searchStatusText'),
    resultsList: $('resultsList'),

    // Modals
    catalogModal: $('catalogModal'),
    addCustomItemForm: $('addCustomItemForm'),
    customTitle: $('customTitle'),
    customQualityLabel: $('customQualityLabel'),
    customStreamUrl: $('customStreamUrl'),
    customMagnet: $('customMagnet'),
    customDesc: $('customDesc'),
    importCatalogFile: $('importCatalogFile'),
    btnDownloadTemplate: $('btnDownloadTemplate'),
    btnExportCustom: $('btnExportCustom'),
    btnClearCustom: $('btnClearCustom'),
    customCatalogStats: $('customCatalogStats'),
    customApiEndpoint: $('customApiEndpoint'),
    btnSaveApiEndpoint: $('btnSaveApiEndpoint'),

    lightboxModal: $('lightboxModal'),
    lightboxMeta: $('lightboxMeta'),
    lightboxImage: $('lightboxImage'),
    lightboxIosHint: $('lightboxIosHint'),
    btnLightboxJump: $('btnLightboxJump'),
    btnLightboxShare: $('btnLightboxShare'),
    btnLightboxDownload: $('btnLightboxDownload'),

    phoneModal: $('phoneModal'),
    phoneLanStatus: $('phoneLanStatus'),

    toastContainer: $('toastContainer')
  };

  let activeSourceFilter = 'all';
  let playbackChoice = 0;
  let searchSession = null;
  let activeLightboxShot = null;
  let isSeeking = false;
  let pinnedTimestamps = [];

  const ENHANCE_PRESETS = {
    off: { sharpen: 0, contrast: 100, brightness: 100, saturation: 100, label: '原画（关闭）' },
    clear: { sharpen: 0.35, contrast: 108, brightness: 102, saturation: 104, label: '轻度清晰' },
    sharp: { sharpen: 0.75, contrast: 116, brightness: 104, saturation: 108, label: '高清锐化' },
    night: { sharpen: 0.35, contrast: 112, brightness: 124, saturation: 108, label: '暗场提亮' },
    vivid: { sharpen: 0.45, contrast: 114, brightness: 104, saturation: 132, label: '通透鲜艳' }
  };

  /* ================= Toast ================= */
  function showToast(text, type) {
    const div = document.createElement('div');
    div.className = `toast ${type || ''}`;
    div.textContent = text;
    els.toastContainer.appendChild(div);
    setTimeout(() => {
      div.style.opacity = '0';
      div.style.transition = 'opacity 0.25s';
      setTimeout(() => div.remove(), 260);
    }, 3200);
  }

  function flashShutter() {
    els.captureFlash.classList.add('flash');
    requestAnimationFrame(() => {
      setTimeout(() => els.captureFlash.classList.remove('flash'), 60);
    });
  }

  async function copyToClipboard(text, successMsg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      showToast(successMsg || '已复制到剪贴板', 'success');
    } catch (_) {
      showToast('复制失败，请手动选中链接复制', 'error');
    }
  }

  /* ================= Player & Studio Init ================= */
  const player = new OnlineDecoderPlayer(els.videoPlayer, {
    stateChange: ({ state }) => {
      if (state === 'playing') els.playPrompt.classList.add('hidden');
      els.playerStatusDot.className = `status-dot ${state}`;
      els.playPauseIcon.textContent = state === 'playing' ? '⏸' : '▶';
    },
    loading: ({ loading, text }) => {
      els.playerLoading.classList.toggle('hidden', !loading);
      if (text) els.playerLoadingText.textContent = text;
    },
    playPrompt: (prompt) => {
      els.playPrompt.classList.toggle('hidden', !prompt);
      if (!prompt) return;
      els.playerPlaceholder.classList.add('hidden');
      els.currentMediaTitle.textContent = player.currentTitle;
      els.playPromptText.textContent = prompt.text;
      els.btnResume.textContent = prompt.retry ? '重新加载' : '点击播放';
      els.btnResume.dataset.action = prompt.retry ? 'retry' : 'play';
      els.playerStatusDot.className = prompt.retry ? 'status-dot error' : 'status-dot paused';
      els.playPauseIcon.textContent = '▶';
    },
    mediaLoaded: ({ title, corsRestricted }) => {
      els.playerPlaceholder.classList.add('hidden');
      els.currentMediaTitle.textContent = title;
      els.fsTitleText.textContent = title;
      els.badgeCors.textContent = corsRestricted ? '远端限制截图 (无CORS)' : '截图就绪';
      els.badgeCors.classList.toggle('warn', Boolean(corsRestricted));
    },
    metadata: (info) => {
      // Automatically expand portrait short videos cleanly on phones/desktop
      const isPortrait = info && info.height > info.width && info.width > 0;
      els.videoDropZone.classList.toggle('is-portrait', Boolean(isPortrait));
      const dur = Number.isFinite(els.videoPlayer.duration) ? els.videoPlayer.duration : 0;
      if (dur > 0) {
        els.clipStartInput.value = formatTime(0, true);
        els.clipEndInput.value = formatTime(Math.min(dur, 4), true);
      }
    },
    qualitiesChanged: ({ options, selected }) => {
      els.qualitySelect.innerHTML = '';
      options.forEach((opt) => {
        const o = document.createElement('option');
        o.value = opt.value;
        o.textContent = opt.label;
        if (opt.value === selected) o.selected = true;
        els.qualitySelect.appendChild(o);
      });
    },
    speedChange: ({ speed }) => {
      const text = `${speed.toFixed(2)}x`;
      els.badgeSpeed.textContent = `倍速: ${text}`;
      els.btnSpeedToggle.textContent = text;
      els.speedPopoverValue.textContent = text;
      els.speedSlider.value = String(speed);
      document.querySelectorAll('.speed-presets button').forEach((btn) => {
        const val = Number(btn.dataset.speed);
        btn.classList.toggle('active', Math.abs(val - speed) < 0.01);
      });
    },
    timeUpdate: ({ current, duration, bufferedEnd }) => {
      els.timeCurrent.textContent = formatTime(current, true);
      els.timeDuration.textContent = formatTime(duration, true);
      if (!isSeeking && duration > 0) {
        const pct = Math.min(100, (current / duration) * 100);
        els.seekPlayed.style.width = `${pct}%`;
        els.seekSlider.value = String(Math.round(pct * 10));
      }
      if (duration > 0) {
        const bufPct = Math.min(100, (bufferedEnd / duration) * 100);
        els.seekBuffered.style.width = `${bufPct}%`;
      }
    },
    telemetry: (info) => {
      els.badgeDecoder.textContent = `引擎: ${info.engine}`;
      els.badgeResolution.textContent = `分辨率: ${info.resolution}`;
      els.hudEngine.textContent = info.engine;
      els.hudRes.textContent = info.resolution;
      els.hudBitrate.textContent = info.bitrateLabel;
      els.hudFrames.textContent = `${info.totalFrames} / ${info.droppedFrames}`;
      els.hudBuffer.textContent = info.bufferAhead;
      els.hudCodecs.textContent = info.codecs;
    },
    toast: ({ type, text }) => showToast(text, type),
    error: ({ message }) => {
      els.playerStatusDot.className = 'status-dot error';
      showToast(message || '播放出错', 'error');
    }
  });

  const studio = new ScreenshotStudio(player);

  /* ================= Render Gallery & Clips ================= */
  function updateTotalMediaBadge() {
    els.galleryCountBadge.textContent = String(studio.shots.length + studio.clips.length);
  }

  function renderGallery() {
    const shots = studio.shots;
    updateTotalMediaBadge();
    const hasShots = shots.length > 0;
    els.btnExportStoryboard.disabled = !hasShots;
    els.btnDownloadAllShots.disabled = !hasShots;
    els.btnClearShots.disabled = !hasShots;

    if (!hasShots) {
      els.gallerySummary.textContent = '尚未截取画面，按 S 键或点击“📷 截图”开始采集。';
      els.screenshotGallery.innerHTML = '';
      return;
    }

    const totalSize = shots.reduce((acc, s) => acc + s.sizeBytes, 0);
    els.gallerySummary.textContent = `共采集 ${shots.length} 张截图（合计 ${(totalSize / (1024 * 1024)).toFixed(2)} MB），点击缩略图可放大预览或定位回帧。`;

    const canShareFiles = studio.canNativeShareFiles();
    els.screenshotGallery.innerHTML = '';
    shots.forEach((shot) => {
      const card = document.createElement('div');
      card.className = 'shot-item';
      card.innerHTML = `
        <div class="shot-thumb-wrap" title="点击查看大图">
          <img src="${shot.objectUrl}" alt="${shot.filename}" loading="lazy" />
          <span class="shot-time-badge">${shot.formattedTime}</span>
        </div>
        <div class="shot-meta">
          <div class="shot-info-line">
            <span>${shot.width}×${shot.height}</span>
            <span>${shot.ext} · ${shot.sizeLabel}</span>
          </div>
          <div class="shot-actions">
            <button type="button" class="jump">定位</button>
            ${canShareFiles ? '<button type="button" class="share">存相册</button>' : '<button type="button" class="dl">下载</button>'}
            <button type="button" class="del">删除</button>
          </div>
        </div>
      `;

      card.querySelector('.shot-thumb-wrap').addEventListener('click', () => openLightbox(shot));
      card.querySelector('.jump').addEventListener('click', () => {
        if (Number.isFinite(els.videoPlayer.duration)) {
          els.videoPlayer.currentTime = shot.timestamp;
          showToast(`已定位到 ${shot.formattedTime}`, 'success');
        }
      });
      const dlBtn = card.querySelector('.dl');
      if (dlBtn) dlBtn.addEventListener('click', () => studio.downloadShot(shot));
      const shareBtn = card.querySelector('.share');
      if (shareBtn) shareBtn.addEventListener('click', () => studio.shareOrSaveShot(shot));
      card.querySelector('.del').addEventListener('click', () => {
        studio.removeShot(shot.id);
        renderGallery();
      });

      els.screenshotGallery.appendChild(card);
    });
  }

  function renderClips() {
    const clips = studio.clips;
    updateTotalMediaBadge();
    els.clipsCountBadge.textContent = String(clips.length);
    els.clipsSection.classList.toggle('hidden', clips.length === 0);
    els.clipsList.innerHTML = '';

    const canShare = studio.canNativeShareFiles();
    clips.forEach((clip) => {
      const card = document.createElement('div');
      card.className = 'clip-card';
      card.innerHTML = `
        <video controls playsinline webkit-playsinline preload="metadata" src="${clip.objectUrl}"></video>
        <div class="clip-card-body">
          <div class="clip-card-meta">
            <span>${clip.rangeLabel}</span>
            <span>${clip.width}×${clip.height} · ${clip.ext} · ${clip.sizeLabel}</span>
          </div>
          <div class="clip-card-actions">
            ${canShare ? '<button type="button" class="share-clip">存相册/分享</button>' : ''}
            <button type="button" class="dl-clip">下载短视频</button>
            <button type="button" class="del-clip">删除</button>
          </div>
        </div>
      `;
      const shareBtn = card.querySelector('.share-clip');
      if (shareBtn) shareBtn.addEventListener('click', () => studio.shareOrSaveClip(clip));
      card.querySelector('.dl-clip').addEventListener('click', () => studio.downloadClip(clip));
      card.querySelector('.del-clip').addEventListener('click', () => {
        studio.removeClip(clip.id);
        renderClips();
      });
      els.clipsList.appendChild(card);
    });
  }

  function renderPinChips() {
    els.pinpointChips.innerHTML = '';
    pinnedTimestamps.sort((a, b) => a - b);
    pinnedTimestamps.forEach((t, idx) => {
      const chip = document.createElement('span');
      chip.className = 'pin-chip';
      chip.innerHTML = `<span class="pin-jump" title="点击跳转到该时间点">📍 ${formatTime(t, true)}</span><button type="button" aria-label="删除">✕</button>`;
      chip.querySelector('.pin-jump').addEventListener('click', () => {
        if (Number.isFinite(els.videoPlayer.duration)) {
          els.videoPlayer.currentTime = t;
          showToast(`已定位到定点 ${formatTime(t, true)}`, 'success');
        }
      });
      chip.querySelector('button').addEventListener('click', () => {
        pinnedTimestamps.splice(idx, 1);
        renderPinChips();
      });
      els.pinpointChips.appendChild(chip);
    });
  }

  function addCurrentTimePin() {
    if (!els.videoPlayer.videoWidth) {
      showToast('请先加载视频后再标记时间点', 'warn');
      return;
    }
    const cur = Number((els.videoPlayer.currentTime || 0).toFixed(2));
    if (!pinnedTimestamps.some((x) => Math.abs(x - cur) < 0.05)) {
      pinnedTimestamps.push(cur);
      renderPinChips();
    }
    showToast(`已标记定点：${formatTime(cur, true)}`, 'success');
  }

  function toggleWebFullscreen(forceState) {
    const active = typeof forceState === 'boolean'
      ? forceState
      : !els.playerStageWrap.classList.contains('is-web-fullscreen');
    els.playerStageWrap.classList.toggle('is-web-fullscreen', active);
    document.body.style.overflow = active ? 'hidden' : '';
    els.btnWebFullscreen.textContent = active ? '退出网页全屏' : '网页全屏';
  }

  function exitAllFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    if (els.playerStageWrap.classList.contains('is-web-fullscreen')) {
      toggleWebFullscreen(false);
    }
  }

  function syncEnhanceUi(cfg, activePresetKey) {
    els.enhSharpen.value = String(cfg.sharpen);
    els.enhSharpenVal.textContent = `${Math.round(cfg.sharpen * 100)}%`;
    els.enhContrast.value = String(cfg.contrast);
    els.enhContrastVal.textContent = `${cfg.contrast}%`;
    els.enhBrightness.value = String(cfg.brightness);
    els.enhBrightnessVal.textContent = `${cfg.brightness}%`;
    els.enhSaturation.value = String(cfg.saturation);
    els.enhSaturationVal.textContent = `${cfg.saturation}%`;
    document.querySelectorAll('.enhance-preset').forEach((btn) => {
      btn.classList.toggle('active', Boolean(activePresetKey && btn.dataset.preset === activePresetKey));
    });
    player.applyEnhancement(cfg);
  }

  function openLightbox(shot) {
    activeLightboxShot = shot;
    els.lightboxImage.src = shot.objectUrl;
    els.lightboxMeta.textContent = `${shot.filename}  |  ${shot.formattedTime}  |  ${shot.width}×${shot.height}  |  ${shot.sizeLabel}`;
    const showShare = studio.canNativeShareFiles();
    els.btnLightboxShare.classList.toggle('hidden', !showShare);
    els.lightboxIosHint.classList.toggle('hidden', !isIOS);
    els.lightboxModal.classList.remove('hidden');
  }

  function closeLightbox() {
    activeLightboxShot = null;
    els.lightboxModal.classList.add('hidden');
  }

  async function doCaptureNow() {
    try {
      const shot = await studio.captureCurrentFrame();
      flashShutter();
      renderGallery();
      showToast(`截图成功：${shot.width}×${shot.height} (${shot.ext})`, 'success');
    } catch (err) {
      showToast(err.message || '截图失败', 'error');
    }
  }

  function syncIntervalUi(running, countText) {
    els.btnStartInterval.disabled = running;
    els.btnStopInterval.disabled = !running;
    els.btnToggleInterval.classList.toggle('active', running);
    els.btnToggleInterval.textContent = running ? '⏹ 停止定时' : '⏱ 定时截图';
    els.intervalBadge.classList.toggle('hidden', !running);
    if (countText) els.intervalBadgeText.textContent = countText;
  }

  function startIntervalCapture() {
    if (!els.videoPlayer.videoWidth) {
      showToast('请先加载并播放视频，再启动定时截图', 'warn');
      return;
    }
    const sec = Number(els.intervalSec.value) || 3;
    const max = Number(els.intervalMax.value) || 0;
    if (els.videoPlayer.paused) {
      els.videoPlayer.play().catch(() => {});
    }
    syncIntervalUi(true, `定时截图中 (0${max ? '/' + max : ''})`);
    showToast(`已开启定时截图：每 ${sec} 秒自动截取 1 帧`, 'success');

    studio.startInterval(
      sec,
      max,
      (shot, count, limit) => {
        flashShutter();
        renderGallery();
        syncIntervalUi(true, `定时截图中 (${count}${limit ? '/' + limit : ''})`);
      },
      (reason) => {
        syncIntervalUi(false);
        showToast(reason || '定时截图已停止', 'warn');
      }
    );
  }

  function stopIntervalCapture() {
    studio.stopInterval();
    syncIntervalUi(false);
    showToast('已停止定时截图');
  }

  /* ================= Search & Results Rendering ================= */
  function revealPlayer() {
    const rect = els.videoDropZone.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom > window.innerHeight) {
      els.videoDropZone.scrollIntoView({ block: 'center' });
    }
  }

  async function playItem(item, index = 0) {
    playbackChoice++;
    revealPlayer();
    try {
      await player.loadMediaItem(item, index);
    } catch (err) {
      showToast(err.message || '加载视频失败', 'error');
    }
  }

  function createResultCard(item) {
    const card = document.createElement('article');
    card.className = 'result-card';
    card.dataset.source = item.source;

    const badgeClass = ['archive', 'custom', 'commons', 'dailymotion'].includes(item.source) ? item.source : 'builtin';
    card.innerHTML = `
      <div class="result-top">
        <h3 class="result-title"></h3>
        <div class="result-badges">
          <span class="src-badge ${badgeClass}"></span>
        </div>
      </div>
      <p class="result-desc"></p>
      <div class="result-streams"></div>
      <div class="result-downloads"></div>
      <div class="magnet-preview hidden"></div>
    `;

    card.querySelector('.result-title').textContent = item.title;
    card.querySelector('.result-desc').textContent = item.description || '暂无简介';
    card.querySelector('.src-badge').textContent = item.sourceLabel;
    if (item.year) {
      const year = document.createElement('span');
      year.className = 'src-badge';
      year.textContent = item.year;
      card.querySelector('.result-badges').appendChild(year);
    }

    const streamsBox = card.querySelector('.result-streams');
    const downloadsBox = card.querySelector('.result-downloads');
    const magnetPreview = card.querySelector('.magnet-preview');

    const renderStreamsAndDownloads = () => {
      streamsBox.innerHTML = '';
      downloadsBox.innerHTML = '';

      if (item.watchUrl) {
        const link = document.createElement('a');
        link.className = 'stream-btn';
        link.href = item.watchUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = '原站观看 ↗';
        streamsBox.appendChild(link);
      } else if (item.streams && item.streams.length) {
        item.streams.forEach((st, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'stream-btn';
          btn.textContent = `▶ ${st.label}`;
          btn.addEventListener('click', () => playItem(item, idx));
          streamsBox.appendChild(btn);
        });
      } else if (item.resolved || !item.archiveId) {
        streamsBox.textContent = '没有可直接播放的视频，请查看资源详情或用下载器打开磁力链。';
      }

      if (item.archiveId && !item.resolved) {
        const resolveBtn = document.createElement('button');
        resolveBtn.type = 'button';
        const playAfterResolve = !item.streams.length;
        resolveBtn.className = playAfterResolve ? 'stream-btn' : 'magnet-btn';
        resolveBtn.textContent = playAfterResolve ? '▶ 解析并在线播放' : '🧲 解析公共磁力链与更多清晰度';
        resolveBtn.addEventListener('click', async () => {
          const choice = playAfterResolve ? ++playbackChoice : null;
          resolveBtn.disabled = true;
          resolveBtn.textContent = '解析中...';
          try {
            const details = await Catalog.resolveArchiveItemDetails(item.archiveId, item.title);
            const existingUrls = new Set(item.streams.map((s) => s.url));
            details.streams.forEach((s) => {
              if (!existingUrls.has(s.url)) item.streams.push(s);
            });
            if (details.magnet) item.magnet = details.magnet;
            if (details.torrentUrl) item.torrentUrl = details.torrentUrl;
            item.resolved = true;
            renderStreamsAndDownloads();
            if (!item.streams.length) {
              showToast('该馆藏没有公开的视频直链，可查看馆藏页。', 'warn');
              return;
            }
            if (playAfterResolve) {
              if (choice === playbackChoice && card.isConnected) playItem(item);
              return;
            }
            showToast(
              `解析完成：发现 ${details.streams.length} 个在线源${details.magnet ? ' + 1 条公共磁力链' : ''}`,
              'success'
            );
          } catch (err) {
            resolveBtn.disabled = false;
            resolveBtn.textContent = playAfterResolve ? '重试解析并播放' : '重试解析 Archive 资源';
            showToast(err.message || '解析失败', 'error');
          }
        });
        downloadsBox.appendChild(resolveBtn);
      }

      if (/^magnet:\?/i.test(item.magnet)) {
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'magnet-btn';
        copyBtn.textContent = '🧲 复制磁力链';
        copyBtn.addEventListener('click', () => copyToClipboard(item.magnet, '已复制磁力链接（可粘贴到 qBittorrent / 迅雷等下载器）'));
        downloadsBox.appendChild(copyBtn);

        const openLink = document.createElement('a');
        openLink.className = 'magnet-btn';
        openLink.href = item.magnet;
        openLink.textContent = '⬇ 唤起下载器';
        downloadsBox.appendChild(openLink);

        const peekBtn = document.createElement('button');
        peekBtn.type = 'button';
        peekBtn.className = 'link-btn';
        peekBtn.textContent = '查看磁力详情';
        peekBtn.addEventListener('click', () => {
          magnetPreview.textContent = item.magnet;
          magnetPreview.classList.toggle('hidden');
        });
        downloadsBox.appendChild(peekBtn);
      }

      if (/^https?:\/\//i.test(item.torrentUrl)) {
        const tLink = document.createElement('a');
        tLink.className = 'link-btn';
        tLink.href = item.torrentUrl;
        tLink.target = '_blank';
        tLink.rel = 'noopener noreferrer';
        tLink.textContent = '📦 .torrent 种子';
        downloadsBox.appendChild(tLink);
      }

      if (/^https?:\/\//i.test(item.downloadUrl)) {
        const dLink = document.createElement('a');
        dLink.className = 'link-btn';
        dLink.href = item.downloadUrl;
        dLink.target = '_blank';
        dLink.rel = 'noopener noreferrer';
        dLink.textContent = `↗ ${item.downloadLabel || '直链/详情页'}`;
        downloadsBox.appendChild(dLink);
      }
    };

    renderStreamsAndDownloads();
    return card;
  }

  function setSourceFilter(source) {
    activeSourceFilter = source;
    document.querySelectorAll('.source-filters .chip').forEach((chip) => {
      const selected = chip.dataset.source === source;
      chip.classList.toggle('active', selected);
      chip.setAttribute('aria-pressed', String(selected));
    });
  }

  function showWebSearchLinks(query) {
    const nav = els.webSearchLinks;
    nav.replaceChildren();
    nav.classList.toggle('hidden', !query);
    if (!query) return;
    const term = encodeURIComponent(query);
    const destinations = [
      ['必应视频', `https://www.bing.com/videos/search?q=${term}`],
      ['哔哩哔哩', `https://search.bilibili.com/all?keyword=${term}`],
      ['腾讯视频', `https://v.qq.com/x/search/?q=${term}`],
      ['爱奇艺', `https://so.iqiyi.com/so/q_${term}`],
      ['优酷', `https://so.youku.com/search_video/q_${term}`],
      ['YouTube', `https://www.youtube.com/results?search_query=${term}`]
    ];
    const label = document.createElement('span');
    label.className = 'tag-label';
    label.textContent = '去其他网站搜';
    nav.appendChild(label);
    for (const [name, url] of destinations) {
      const link = document.createElement('a');
      link.className = 'mini-tag';
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = name + ' ↗';
      nav.appendChild(link);
    }
  }

  function isLink(text) {
    return /^(?:[a-z][a-z0-9+.-]*:\/\/|magnet:|data:|blob:|www\.)/i.test(text);
  }

  async function executeSearch(query, more = false) {
    const q = String(query || '').trim();
    if (isLink(q)) {
      if (!more) {
        els.directUrlInput.value = q;
        els.btnPlayDirectUrl.textContent = '在线播放';
        els.btnPlayDirectUrl.click();
      }
      return;
    }
    if (!more) {
      searchSession?.controller.abort();
      searchSession = { controller: new AbortController(), query: q, seen: new Set(), network: 0 };
      els.resultsList.replaceChildren();
      els.resultsList.scrollTop = 0;
      els.quickTags.classList.toggle('hidden', Boolean(q));
      showWebSearchLinks(q && !['builtin', 'custom'].includes(activeSourceFilter) ? q : '');
    }
    const session = searchSession;
    const { signal } = session.controller;
    els.btnMoreResults.classList.add('hidden');
    els.searchWarning.textContent = '';
    els.resultsList.setAttribute('aria-busy', 'true');
    const caption = () => session.seen.size === session.network
      ? `“${q}” · 已显示 ${session.network} 条网络视频`
      : `“${q}” · 已显示 ${session.seen.size} 条，其中网络视频 ${session.network} 条`;
    els.searchStatusText.textContent = more ? '正在加载更多结果…' : '正在搜索…';

    // Keep the best title matches from each service together on this page, independent of response order.
    let firstOtherResult = null;
    const terms = q.toLowerCase().split(/\s+/);
    const { warnings, next } = await Catalog.searchAll(q, activeSourceFilter, {
      signal, pages: session.pages,
      onBatch(items) {
        if (signal.aborted) return;
        const network = ['commons', 'archive', 'dailymotion'].includes(items[0].source);
        const matches = document.createDocumentFragment();
        const cards = document.createDocumentFragment();
        for (const item of items) {
          const key = `${item.source}:${item.id}`;
          if (session.seen.has(key)) continue;
          session.seen.add(key);
          if (network) session.network++;
          const title = String(item.title).toLowerCase();
          const featured = network && activeSourceFilter === 'all' && matches.childElementCount < 2
            && terms.every((term) => title.includes(term));
          (featured ? matches : cards).appendChild(createResultCard(item));
        }
        els.resultsList.insertBefore(matches, firstOtherResult);
        if (network && !firstOtherResult) firstOtherResult = cards.firstElementChild;
        els.resultsList.appendChild(cards);
        els.searchStatusText.textContent = caption() + ' · 搜索中…';
      }
    });
    if (signal.aborted) return;
    session.pages = next;
    els.resultsList.setAttribute('aria-busy', 'false');
    els.btnMoreResults.classList.toggle('hidden', !Object.keys(next).length);
    els.searchWarning.textContent = warnings.join(' · ');
    if (!q) {
      els.searchStatusText.textContent = activeSourceFilter === 'all'
        ? '输入关键词，同时搜维基共享、Archive、Dailymotion 和本地片单。'
        : (session.seen.size ? `当前显示 ${session.seen.size} 条` : '请输入关键词搜索所选来源。');
    } else if (session.seen.size) {
      els.searchStatusText.textContent = ['builtin', 'custom'].includes(activeSourceFilter)
        ? `“${q}” · 已显示 ${session.seen.size} 条` : caption();
    } else {
      els.searchStatusText.textContent = warnings.length
        ? '搜索未完整返回，请重试或更换来源。'
        : `没有找到“${q}”，请试试更短的关键词或切换来源。`;
    }
  }

  /* ================= Custom Catalog Modal ================= */
  function refreshCustomStats() {
    const count = Catalog.loadCustomItems().length;
    els.customCatalogStats.textContent = `当前自定义片单共有 ${count} 条记录（存储在浏览器本地）。`;
    els.customApiEndpoint.value = Catalog.getCustomApiEndpoint();
  }

  function downloadTextFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime || 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  /* ================= Event Wiring ================= */
  function bindEvents() {
    // Top Quick Loader
    els.directUrlInput.addEventListener('input', () => {
      els.btnPlayDirectUrl.textContent = isLink(els.directUrlInput.value.trim()) ? '在线播放' : '搜索';
    });
    els.btnPlayDirectUrl.addEventListener('click', async () => {
      const url = els.directUrlInput.value.trim();
      if (!isLink(url)) {
        setSourceFilter('all');
        els.searchInput.value = url;
        els.directUrlInput.blur();
        executeSearch(url);
        els.searchForm.scrollIntoView({ block: 'start' });
        if (!url) els.searchInput.focus({ preventScroll: true });
        return;
      }
      const choice = ++playbackChoice;
      try {
        const archivePage = url.match(/^https?:\/\/(?:www\.)?archive\.org\/details\/([\w.-]+)(?:[/?#]|$)/i);
        if (archivePage) {
          showToast('正在解析 Archive 馆藏…');
          const details = await Catalog.resolveArchiveItemDetails(archivePage[1]);
          if (choice === playbackChoice) await playItem(details);
          return;
        }
        revealPlayer();
        await player.loadDirectUrl(url);
      } catch (err) {
        showToast(err.message || '直链加载失败', 'error');
      }
    });

    els.directUrlInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) els.btnPlayDirectUrl.click();
    });

    els.localFileInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) {
        playbackChoice++;
        player.loadLocalFile(file);
        showToast(`已载入本地视频：${file.name}`, 'success');
      }
      e.target.value = '';
    });

    const launchSynthetic = () => {
      const item = Catalog.BUILTIN_CATALOG.find((x) => x.id === 'builtin-synthetic');
      if (item) playItem(item);
    };

    els.btnSyntheticTest.addEventListener('click', launchSynthetic);
    els.btnQuickSynthetic.addEventListener('click', launchSynthetic);

    els.btnQuickDemoHls.addEventListener('click', () => playItem(Catalog.BUILTIN_CATALOG[0]));

    // Drag & drop local video onto player viewport
    ['dragenter', 'dragover'].forEach((evt) => {
      els.videoDropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        els.videoDropZone.classList.add('drag-over');
      });
    });
    ['dragleave', 'drop'].forEach((evt) => {
      els.videoDropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        els.videoDropZone.classList.remove('drag-over');
      });
    });
    els.videoDropZone.addEventListener('drop', (e) => {
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) {
        playbackChoice++;
        player.loadLocalFile(file);
        showToast(`已拖入本地视频：${file.name}`, 'success');
      }
    });

    // Player Header Actions
    els.btnToggleHud.addEventListener('click', () => {
      const isHidden = els.decoderHud.classList.toggle('hidden');
      els.btnToggleHud.setAttribute('aria-pressed', String(!isHidden));
    });

    els.btnPip.addEventListener('click', async () => {
      try {
        if (document.pictureInPictureElement) {
          await document.exitPictureInPicture();
        } else if (els.videoPlayer.requestPictureInPicture) {
          await els.videoPlayer.requestPictureInPicture();
        } else {
          showToast('当前浏览器不支持画中画', 'warn');
        }
      } catch (err) {
        showToast(err.message || '切换画中画失败', 'warn');
      }
    });

    els.btnWebFullscreen.addEventListener('click', () => {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      toggleWebFullscreen();
    });

    els.btnDeckWebFs.addEventListener('click', () => {
      if (isIOS) {
        toggleWebFullscreen();
      } else {
        els.btnFullscreen.click();
      }
    });

    els.btnFsExit.addEventListener('click', exitAllFullscreen);
    els.btnFsQuickShot.addEventListener('click', doCaptureNow);
    els.btnFsMarkPoint.addEventListener('click', addCurrentTimePin);

    els.btnFullscreen.addEventListener('click', () => {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else if (els.playerStageWrap.requestFullscreen) {
        els.playerStageWrap.requestFullscreen().catch(() => {
          if (typeof els.videoPlayer.webkitEnterFullscreen === 'function') {
            els.videoPlayer.webkitEnterFullscreen();
          } else {
            toggleWebFullscreen(true);
          }
        });
      } else if (typeof els.videoPlayer.webkitEnterFullscreen === 'function') {
        els.videoPlayer.webkitEnterFullscreen();
      } else {
        toggleWebFullscreen(true);
      }
    });

    document.addEventListener('fullscreenchange', () => {
      const isFs = Boolean(document.fullscreenElement);
      els.btnFullscreen.textContent = isFs ? '退出全屏' : '系统全屏';
    });

    // Video Click Play/Pause
    els.btnResume.addEventListener('click', () => {
      playbackChoice++;
      if (els.btnResume.dataset.action === 'retry') {
        player.retry().catch((err) => showToast(err.message, 'error'));
      } else {
        player.togglePlay();
      }
    });
    els.videoPlayer.addEventListener('click', () => player.togglePlay());

    // Timeline Seek
    els.seekSlider.addEventListener('input', () => {
      isSeeking = true;
      const pct = Number(els.seekSlider.value) / 10;
      els.seekPlayed.style.width = `${pct}%`;
      if (Number.isFinite(els.videoPlayer.duration)) {
        els.timeCurrent.textContent = formatTime((pct / 100) * els.videoPlayer.duration, true);
      }
    });

    els.seekSlider.addEventListener('change', () => {
      const pct = Number(els.seekSlider.value) / 1000;
      if (Number.isFinite(els.videoPlayer.duration)) {
        els.videoPlayer.currentTime = pct * els.videoPlayer.duration;
      }
      isSeeking = false;
    });

    els.seekBarWrap.addEventListener('mousemove', (e) => {
      if (!Number.isFinite(els.videoPlayer.duration) || els.videoPlayer.duration <= 0) return;
      const rect = els.seekBarWrap.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      els.seekTooltip.style.left = `${ratio * 100}%`;
      els.seekTooltip.textContent = formatTime(ratio * els.videoPlayer.duration, true);
      els.seekTooltip.classList.remove('hidden');
    });
    els.seekBarWrap.addEventListener('mouseleave', () => els.seekTooltip.classList.add('hidden'));

    // Transport Controls
    els.btnPlayPause.addEventListener('click', () => player.togglePlay());
    els.btnSkipBack.addEventListener('click', () => player.seekRelative(-10));
    els.btnSkipFwd.addEventListener('click', () => player.seekRelative(10));
    els.btnFrameBack.addEventListener('click', () => player.stepFrame(-1));
    els.btnFrameFwd.addEventListener('click', () => player.stepFrame(1));

    // Volume
    els.videoPlayer.volume = Number(els.volumeSlider.value);
    els.volumeSlider.addEventListener('input', () => {
      els.videoPlayer.muted = false;
      els.videoPlayer.volume = Number(els.volumeSlider.value);
      els.btnMute.textContent = els.videoPlayer.volume === 0 ? '🔇' : '🔊';
    });
    els.btnMute.addEventListener('click', () => {
      els.videoPlayer.muted = !els.videoPlayer.muted;
      els.btnMute.textContent = els.videoPlayer.muted ? '🔇' : '🔊';
    });

    // Quality Switch
    els.qualitySelect.addEventListener('change', (e) => {
      playbackChoice++;
      player.selectQuality(e.target.value).catch((err) => showToast(err.message || '切换清晰度失败', 'error'));
    });

    // Speed Popover
    els.btnSpeedToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      els.speedPopover.classList.toggle('hidden');
    });
    document.addEventListener('click', (e) => {
      if (!els.speedPopover.contains(e.target) && e.target !== els.btnSpeedToggle) {
        els.speedPopover.classList.add('hidden');
      }
    });
    document.querySelectorAll('.speed-presets button').forEach((btn) => {
      btn.addEventListener('click', () => {
        player.applySpeed(Number(btn.dataset.speed));
      });
    });
    els.speedSlider.addEventListener('input', () => {
      player.applySpeed(Number(els.speedSlider.value));
    });
    els.chkPreservesPitch.addEventListener('change', () => {
      player.applySpeed(player.playbackRate, els.chkPreservesPitch.checked);
    });

    // Capture Buttons
    els.btnCaptureNow.addEventListener('click', doCaptureNow);
    els.btnToggleInterval.addEventListener('click', () => {
      if (studio.isIntervalRunning()) stopIntervalCapture();
      else startIntervalCapture();
    });
    els.btnStartInterval.addEventListener('click', startIntervalCapture);
    els.btnStopInterval.addEventListener('click', stopIntervalCapture);

    // Uniform Storyboard Sampler
    els.btnRunUniformSample.addEventListener('click', async () => {
      const count = Number(els.sampleCount.value) || 9;
      els.storyboardCols.value = els.sampleColumns.value;
      els.btnRunUniformSample.disabled = true;
      els.sampleProgressText.textContent = `准备抽帧 (0/${count})...`;
      try {
        await studio.runUniformSample(count, (done, total) => {
          els.sampleProgressText.textContent = `抽帧中 (${done}/${total})...`;
          renderGallery();
        });
        els.sampleProgressText.textContent = `完成 ${count} 帧均匀采样！`;
        showToast(`已完成 ${count} 帧均匀采样，可前往“截图画廊与拼图”一键导出拼图`, 'success');
        switchStudioTab('gallery');
      } catch (err) {
        els.sampleProgressText.textContent = '';
        showToast(err.message || '均匀抽帧失败', 'error');
      } finally {
        els.btnRunUniformSample.disabled = false;
      }
    });

    // Pinpoint Fixed-Time Screenshots
    els.btnAddCurrentPin.addEventListener('click', addCurrentTimePin);

    els.btnClearPins.addEventListener('click', () => {
      pinnedTimestamps = [];
      els.pinpointInput.value = '';
      renderPinChips();
      showToast('已清空定点列表');
    });

    els.btnRunPinpointShots.addEventListener('click', async () => {
      const parsedFromInput = els.pinpointInput.value
        .split(/[,，;\n]+/)
        .map((s) => parseTimeInput(s))
        .filter((n) => Number.isFinite(n));
      const allTimes = Array.from(new Set([...pinnedTimestamps, ...parsedFromInput].map((n) => Number(n.toFixed(2))))).sort((a, b) => a - b);
      if (!allTimes.length) {
        showToast('请先点击“+ 标记当前点”或在输入框填写时间点（如 00:01.50, 00:03.00）', 'warn');
        return;
      }

      els.btnRunPinpointShots.disabled = true;
      els.pinpointProgressText.textContent = `定点抽帧中 (0/${allTimes.length})...`;
      try {
        await studio.captureAtTimestamps(allTimes, (done, total) => {
          els.pinpointProgressText.textContent = `定点抽帧中 (${done}/${total})...`;
          renderGallery();
        });
        els.pinpointProgressText.textContent = `已完成 ${allTimes.length} 个定点精准截图！`;
        showToast(`已完成 ${allTimes.length} 个定点截图，已保存到画廊`, 'success');
        switchStudioTab('gallery');
      } catch (err) {
        els.pinpointProgressText.textContent = '';
        showToast(err.message || '定点截图失败', 'error');
      } finally {
        els.btnRunPinpointShots.disabled = false;
      }
    });

    // Pinpoint A -> B Short Video Clipper
    els.btnSetClipStart.addEventListener('click', () => {
      const cur = els.videoPlayer.currentTime || 0;
      els.clipStartInput.value = formatTime(cur, true);
      showToast(`已设起点 A：${formatTime(cur, true)}`, 'success');
    });

    els.btnSetClipEnd.addEventListener('click', () => {
      const cur = els.videoPlayer.currentTime || 0;
      els.clipEndInput.value = formatTime(cur, true);
      showToast(`已设终点 B：${formatTime(cur, true)}`, 'success');
    });

    document.querySelectorAll('.clip-dur-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const durAdd = Number(btn.dataset.dur) || 5;
        const start = parseTimeInput(els.clipStartInput.value);
        const base = Number.isFinite(start) ? start : (els.videoPlayer.currentTime || 0);
        const maxDur = Number.isFinite(els.videoPlayer.duration) && els.videoPlayer.duration > 0
          ? els.videoPlayer.duration
          : base + durAdd;
        const targetEnd = Math.min(maxDur, base + durAdd);
        els.clipStartInput.value = formatTime(base, true);
        els.clipEndInput.value = formatTime(targetEnd, true);
      });
    });

    els.btnRecordClip.addEventListener('click', async () => {
      const start = parseTimeInput(els.clipStartInput.value);
      const end = parseTimeInput(els.clipEndInput.value);
      if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start + 0.2) {
        showToast('请确保终点 B 大于起点 A（至少 0.3 秒）', 'warn');
        return;
      }
      els.btnRecordClip.disabled = true;
      els.btnStopClip.classList.remove('hidden');
      els.intervalBadge.classList.remove('hidden');
      els.intervalBadgeText.textContent = '短视频截取中 0%';
      els.clipProgressText.textContent = '准备定点录制...';

      try {
        const clip = await studio.recordClipRange(
          start,
          end,
          els.clipQualitySelect.value,
          (elapsed, total, pct) => {
            const msg = `截取短视频 ${elapsed.toFixed(1)}s / ${total.toFixed(1)}s (${pct}%)`;
            els.clipProgressText.textContent = msg;
            els.intervalBadgeText.textContent = msg;
          }
        );
        renderClips();
        els.clipProgressText.textContent = `已完成：${clip.rangeLabel} (${clip.sizeLabel})`;
        showToast(`短视频截取完成（${clip.ext} · ${clip.sizeLabel}），已加入画廊与短视频库`, 'success');
        switchStudioTab('gallery');
      } catch (err) {
        els.clipProgressText.textContent = '';
        showToast(err.message || '短视频截取失败', 'error');
      } finally {
        els.btnRecordClip.disabled = false;
        els.btnStopClip.classList.add('hidden');
        if (!studio.isIntervalRunning()) {
          els.intervalBadge.classList.add('hidden');
        }
      }
    });

    els.btnStopClip.addEventListener('click', () => {
      studio.stopClipRecording();
    });

    els.btnClearClips.addEventListener('click', () => {
      studio.clearClips();
      renderClips();
      showToast('已清空短视频片段库');
    });

    // Real-time Video Clarity Enhancement
    document.querySelectorAll('.enhance-preset').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = ENHANCE_PRESETS[btn.dataset.preset];
        if (!preset) return;
        syncEnhanceUi(preset, btn.dataset.preset);
        showToast(`已应用画质预设：${preset.label}`, 'success');
      });
    });

    const handleManualEnhance = () => {
      const cfg = {
        sharpen: Number(els.enhSharpen.value),
        contrast: Number(els.enhContrast.value),
        brightness: Number(els.enhBrightness.value),
        saturation: Number(els.enhSaturation.value)
      };
      syncEnhanceUi(cfg, null);
    };
    [els.enhSharpen, els.enhContrast, els.enhBrightness, els.enhSaturation].forEach((el) => {
      el.addEventListener('input', handleManualEnhance);
    });
    els.chkEnhanceExport.addEventListener('change', () => {
      player.applyEnhancement({ applyToExport: els.chkEnhanceExport.checked });
    });

    // Studio Tabs
    const switchStudioTab = (tabName) => {
      document.querySelectorAll('.studio-tab').forEach((t) => {
        t.classList.toggle('active', t.dataset.tab === tabName);
      });
      document.querySelectorAll('.studio-pane').forEach((p) => {
        p.classList.toggle('active', p.id === `tab-${tabName}`);
      });
    };
    document.querySelectorAll('.studio-tab').forEach((tab) => {
      tab.addEventListener('click', () => switchStudioTab(tab.dataset.tab));
    });

    // Screenshot Config Controls
    els.shotFormat.addEventListener('change', () => studio.updateConfig({ format: els.shotFormat.value }));
    els.shotQuality.addEventListener('input', () => {
      const q = Number(els.shotQuality.value);
      els.shotQualityVal.textContent = `${Math.round(q * 100)}%`;
      studio.updateConfig({ quality: q });
    });
    els.shotScale.addEventListener('change', () => {
      const v = els.shotScale.value;
      els.customWidthField.classList.toggle('hidden', v !== 'custom');
      studio.updateConfig({ scale: v });
    });
    els.shotCustomWidth.addEventListener('input', () => studio.updateConfig({ customWidth: Number(els.shotCustomWidth.value) || 1600 }));
    els.shotWatermarkPos.addEventListener('change', () => studio.updateConfig({ watermarkPos: els.shotWatermarkPos.value }));
    els.shotFilenameTpl.addEventListener('input', () => studio.updateConfig({ filenameTpl: els.shotFilenameTpl.value }));
    els.chkWatermark.addEventListener('change', () => studio.updateConfig({ watermark: els.chkWatermark.checked }));
    els.chkAutoDownload.addEventListener('change', () => studio.updateConfig({ autoDownload: els.chkAutoDownload.checked }));

    // Gallery Actions
    els.btnExportStoryboard.addEventListener('click', async () => {
      try {
        await studio.exportStoryboard(Number(els.storyboardCols.value) || 3);
        showToast('多宫格拼图已合成并开始下载', 'success');
      } catch (err) {
        showToast(err.message || '导出拼图失败', 'error');
      }
    });

    els.btnDownloadAllShots.addEventListener('click', () => {
      const ordered = [...studio.shots].reverse();
      ordered.forEach((shot, i) => {
        setTimeout(() => studio.downloadShot(shot), i * 180);
      });
      showToast(`开始批量下载 ${ordered.length} 张截图`, 'success');
    });

    els.btnClearShots.addEventListener('click', () => {
      studio.clearAll();
      renderGallery();
      showToast('已清空截图画廊');
    });

    // Lightbox
    document.querySelectorAll('[data-close-lightbox="true"]').forEach((el) => {
      el.addEventListener('click', closeLightbox);
    });
    els.btnLightboxJump.addEventListener('click', () => {
      if (activeLightboxShot && Number.isFinite(els.videoPlayer.duration)) {
        els.videoPlayer.currentTime = activeLightboxShot.timestamp;
        closeLightbox();
        showToast(`已跳转到 ${activeLightboxShot.formattedTime}`, 'success');
      }
    });
    els.btnLightboxDownload.addEventListener('click', () => {
      if (activeLightboxShot) studio.downloadShot(activeLightboxShot);
    });
    els.btnLightboxShare.addEventListener('click', () => {
      if (activeLightboxShot) studio.shareOrSaveShot(activeLightboxShot);
    });

    // Phone Access Modal
    const renderPhoneModal = () => {
      const info = Catalog.getServerHealth();
      if (info.staticHost) {
        const curUrl = window.location.origin + window.location.pathname;
        els.phoneLanStatus.innerHTML = `
          <p class="lan-ok">✅ 已通过公网 HTTPS 静态发布，无需开电脑，iPhone 11 Pro 可随时用 Safari 打开：</p>
          <div class="lan-url-list">
            <div class="lan-url-row">
              <code class="mono">${curUrl}</code>
              <button type="button" class="btn btn-sm btn-primary">复制网址</button>
            </div>
          </div>
          <p class="muted-text" style="margin-top:8px;">🔒 <strong>手机端纯本地存储保障：</strong>本页面为纯静态前端，所有本地视频、截图、短视频与自定义片单只在您的手机本地处理和保存，绝不上传至 GitHub 或任何服务器。</p>
        `;
        els.phoneLanStatus.querySelector('button').addEventListener('click', () => {
          copyToClipboard(curUrl, '已复制公开访问网址');
        });
      } else if (info.ok && info.lanMode) {
        if (info.lanUrls && info.lanUrls.length) {
          els.phoneLanStatus.innerHTML = `
            <p class="lan-ok">✅ 已开启局域网手机访问模式，请用 iPhone Safari 打开以下地址（确保在同一 Wi-Fi 下）：</p>
            <div class="lan-url-list"></div>
          `;
          const list = els.phoneLanStatus.querySelector('.lan-url-list');
          info.lanUrls.forEach((u) => {
            const row = document.createElement('div');
            row.className = 'lan-url-row';
            row.innerHTML = `<code class="mono">${u}</code><button type="button" class="btn btn-sm btn-primary">复制地址</button>`;
            row.querySelector('button').addEventListener('click', () => copyToClipboard(u, `已复制手机访问地址：${u}`));
            list.appendChild(row);
          });
        } else {
          els.phoneLanStatus.innerHTML = `<p class="lan-ok">✅ 已开启局域网监听（端口 ${info.port}），请在 iPhone Safari 中输入电脑局域网 IP 访问。</p>`;
        }
      } else if (info.ok) {
        els.phoneLanStatus.innerHTML = `
          <p class="lan-warn">当前为【仅本机访问模式 (127.0.0.1)】，iPhone 暂时无法直连。</p>
          <p class="muted-text" style="margin-top:6px;">请关闭当前本地服务窗口，然后双击项目目录中的 <code>启动手机局域网访问.bat</code>，电脑会显示可供 iPhone Safari 直接打开的局域网地址（例如 <code>http://192.168.x.x:${info.port}/</code>）。</p>
        `;
      } else {
        els.phoneLanStatus.innerHTML = `
          <p class="lan-warn">当前为纯前端模式（未连接本地服务）。</p>
          <p class="muted-text" style="margin-top:6px;">若要在 iPhone 11 Pro 上使用，请在电脑上双击 <code>启动手机局域网访问.bat</code>（同 Wi-Fi 下 Safari 打开显示的地址），或将整个文件夹托管到任意 HTTPS/局域网静态服务器。</p>
        `;
      }
    };

    els.btnOpenPhoneModal.addEventListener('click', () => {
      renderPhoneModal();
      els.phoneModal.classList.remove('hidden');
    });
    document.querySelectorAll('[data-close-phone="true"]').forEach((el) => {
      el.addEventListener('click', () => els.phoneModal.classList.add('hidden'));
    });

    // Search Form & Filters
    els.searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      els.searchInput.blur();
      executeSearch(els.searchInput.value);
    });

    els.btnMoreResults.addEventListener('click', () => executeSearch(searchSession.query, true));

    document.querySelectorAll('.source-filters .chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        setSourceFilter(chip.dataset.source);
        executeSearch(els.searchInput.value);
      });
    });

    document.querySelectorAll('.mini-tag[data-query]').forEach((tag) => {
      tag.addEventListener('click', () => {
        els.searchInput.value = tag.dataset.query;
        executeSearch(tag.dataset.query);
      });
    });

    // Custom Catalog Modal
    els.btnOpenCatalogModal.addEventListener('click', () => {
      refreshCustomStats();
      els.catalogModal.classList.remove('hidden');
    });
    document.querySelectorAll('[data-close-modal="true"]').forEach((el) => {
      el.addEventListener('click', () => els.catalogModal.classList.add('hidden'));
    });

    els.addCustomItemForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = els.customTitle.value.trim();
      const streamUrl = els.customStreamUrl.value.trim();
      const magnet = els.customMagnet.value.trim();
      if (!streamUrl && !magnet) {
        showToast('请至少填写在线播放地址或磁力链其中之一', 'warn');
        return;
      }
      try {
        Catalog.addCustomItem({
          title,
          streams: streamUrl ? [{ label: els.customQualityLabel.value.trim() || '在线源', url: streamUrl }] : [],
          magnet,
          description: els.customDesc.value.trim()
        });
        els.addCustomItemForm.reset();
        els.customQualityLabel.value = '1080P';
        refreshCustomStats();
        executeSearch(els.searchInput.value);
        showToast(`已添加到自定义片单：${title}`, 'success');
      } catch (err) {
        showToast(err.message || '添加失败', 'error');
      }
    });

    els.importCatalogFile.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const count = Catalog.importCatalogText(file.name, text);
        refreshCustomStats();
        executeSearch(els.searchInput.value);
        showToast(`成功导入 ${count} 条自定义媒体记录`, 'success');
      } catch (err) {
        showToast(err.message || '文件解析失败', 'error');
      }
      e.target.value = '';
    });

    els.btnDownloadTemplate.addEventListener('click', () => {
      downloadTextFile('media-catalog-template.json', Catalog.getTemplateJson());
    });

    els.btnExportCustom.addEventListener('click', () => {
      downloadTextFile('my-media-catalog.json', Catalog.exportCustomJson());
    });

    els.btnClearCustom.addEventListener('click', () => {
      Catalog.clearCustomItems();
      refreshCustomStats();
      executeSearch(els.searchInput.value);
      showToast('已清空自定义片单');
    });

    els.btnSaveApiEndpoint.addEventListener('click', () => {
      Catalog.setCustomApiEndpoint(els.customApiEndpoint.value);
      showToast('已保存自建检索 API 配置', 'success');
    });

    // Global Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (!els.catalogModal.classList.contains('hidden')) {
        if (e.key === 'Escape') els.catalogModal.classList.add('hidden');
        return;
      }
      if (!els.phoneModal.classList.contains('hidden')) {
        if (e.key === 'Escape') els.phoneModal.classList.add('hidden');
        return;
      }
      if (!els.lightboxModal.classList.contains('hidden')) {
        if (e.key === 'Escape') closeLightbox();
        return;
      }

      if (e.key === 'Escape' && els.playerStageWrap.classList.contains('is-web-fullscreen')) {
        toggleWebFullscreen(false);
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        player.togglePlay();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        player.seekRelative(-5);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        player.seekRelative(5);
      } else if (e.key === ',') {
        e.preventDefault();
        player.stepFrame(-1);
      } else if (e.key === '.') {
        e.preventDefault();
        player.stepFrame(1);
      } else if (e.key === '[') {
        player.applySpeed(Math.max(0.1, Number((player.playbackRate - 0.25).toFixed(2))));
      } else if (e.key === ']') {
        player.applySpeed(Math.min(4.0, Number((player.playbackRate + 0.25).toFixed(2))));
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        doCaptureNow();
      } else if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        addCurrentTimePin();
      } else if (e.key === 'm' || e.key === 'M') {
        els.btnMute.click();
      } else if (e.key === 'f' || e.key === 'F') {
        els.btnFullscreen.click();
      }
    });
  }

  /* ================= Boot ================= */
  async function init() {
    if (isIOS) {
      document.documentElement.classList.add('is-ios');
    }
    // On narrow phones (e.g. iPhone 11 Pro 375px), collapse HUD by default so video frame stays unobstructed
    if (window.innerWidth <= 680) {
      els.decoderHud.classList.add('hidden');
      els.btnToggleHud.setAttribute('aria-pressed', 'false');
    }

    bindEvents();
    renderGallery();
    refreshCustomStats();
    const health = await Catalog.detectLocalRelay();
    if (health && health.staticHost) {
      els.serverModeBadge.textContent = '网页版';
      els.serverModeBadge.classList.add('online');
    } else if (health && health.ok) {
      els.serverModeBadge.textContent = health.lanMode ? '局域网服务已就绪' : '本地服务已连接';
      els.serverModeBadge.classList.add('online');
    }

    // Register offline PWA shell Service Worker on HTTPS or localhost
    if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    await executeSearch('');
  }

  init();
})();
