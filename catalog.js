/**
 * catalog.js
 * 合规媒体检索与片单管理引擎
 * 支持：
 * 1. 内置开源 / 公共领域演示片单（含多清晰度 HLS、MP4、离线合成测试流与合规磁力链）
 * 2. Internet Archive 公共馆藏实时检索与在线流/公共磁力链解析
 * 3. 用户自定义片单（本地增删、JSON/M3U8 导入导出、可选自建 JSON 检索 API）
 */
(function (global) {
  'use strict';

  const STORAGE_ITEMS_KEY = 'mediadeck_custom_catalog_v1';
  const STORAGE_API_KEY = 'mediadeck_custom_api_v1';

  const BUILTIN_CATALOG = [
    {
      id: 'builtin-bbb',
      title: 'Big Buck Bunny（大雄兔 · 多清晰度 HLS 演示）',
      aliases: ['big buck bunny', 'bbb', '大雄兔', '兔子', 'blender', 'hls', '1080p', '开源动画', '演示'],
      source: 'builtin',
      sourceLabel: '开源演示库',
      license: 'CC BY 3.0',
      year: '2008',
      description: 'Blender 基金会开源动画短片。提供多码率 HLS 自适应流（可在线切换清晰度）与 MP4 直链，适合测试在线解码、倍速与高清截图。',
      streams: [
        {
          label: 'HLS 自适应 (多清晰度)',
          url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
          type: 'hls'
        },
        {
          label: '720P MP4 直链',
          url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
          type: 'mp4'
        }
      ],
      magnet: '',
      archiveId: 'BigBuckBunny_124',
      downloadUrl: 'https://peach.blender.org/download/',
      downloadLabel: '官方开源下载页'
    },
    {
      id: 'builtin-sintel',
      title: 'Sintel（辛特尔 · Blender 开源电影）',
      aliases: ['sintel', '辛特尔', 'blender', '开源电影', '奇幻', '磁力', 'magnet', 'hls'],
      source: 'builtin',
      sourceLabel: '开源演示库',
      license: 'CC BY 3.0',
      year: '2010',
      description: 'Blender 开源 3D 奇幻动画短片。同时包含多清晰度 HLS 在线流、MP4 直链及官方开源分发 CC 磁力链。',
      streams: [
        {
          label: 'HLS 自适应 (多清晰度)',
          url: 'https://bitdash-a.akamaihd.net/content/sintel/hls/playlist.m3u8',
          type: 'hls'
        },
        {
          label: '高清 MP4 直链',
          url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
          type: 'mp4'
        }
      ],
      magnet: 'magnet:?xt=urn:btih:08ada5a7a6183aae1e09d831df6748d566095a10&dn=Sintel&tr=wss%3A%2F%2Ftracker.openwebtorrent.com&tr=udp%3A%2F%2Ftracker.leechers-paradise.org%3A6969&ws=https%3A%2F%2Fwebtorrent.io%2Ftorrents%2F',
      archiveId: 'Sintel',
      downloadUrl: 'https://durian.blender.org/download/',
      downloadLabel: '官方开源下载页'
    },
    {
      id: 'builtin-tos',
      title: 'Tears of Steel（钢铁之泪 · 开源科幻短片）',
      aliases: ['tears of steel', '钢铁之泪', '科幻', 'blender', '4k', 'hls', '实拍'],
      source: 'builtin',
      sourceLabel: '开源演示库',
      license: 'CC BY 3.0',
      year: '2012',
      description: 'Blender 基金会实拍 + CG 开源科幻短片，含 Unified Streaming 官方多清晰度 HLS 自适应流与 MP4 直链。',
      streams: [
        {
          label: 'HLS 自适应 (多清晰度)',
          url: 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8',
          type: 'hls'
        },
        {
          label: 'MP4 直链',
          url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
          type: 'mp4'
        }
      ],
      magnet: '',
      archiveId: 'Tears-of-Steel',
      downloadUrl: 'https://mango.blender.org/download/',
      downloadLabel: '官方开源下载页'
    },
    {
      id: 'builtin-ed',
      title: 'Elephants Dream（大象之梦 · Blender 开源动画）',
      aliases: ['elephants dream', '大象之梦', 'blender', '开源动画', '短片'],
      source: 'builtin',
      sourceLabel: '开源演示库',
      license: 'CC BY 2.5',
      year: '2006',
      description: '全球首部开源 3D 动画电影，适合测试标准 MP4 浏览器解码、逐帧定位与截图拼图。',
      streams: [
        {
          label: 'MP4 标清/高清直链',
          url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
          type: 'mp4'
        }
      ],
      magnet: '',
      archiveId: 'ElephantsDream',
      downloadUrl: 'https://orange.blender.org/download/',
      downloadLabel: '官方开源下载页'
    },
    {
      id: 'builtin-synthetic',
      title: '本地实时合成多清晰度测试流（零网络离线可用）',
      aliases: ['测试', '离线', 'test', 'synthetic', '1080p', '720p', '480p', '演示', '本地'],
      source: 'builtin',
      sourceLabel: '离线内置引擎',
      license: 'Local Generated',
      year: 'Live',
      description: '直接在浏览器内实时渲染生成含动态时间码、广播彩条、运动色块和帧号的多清晰度视频流，断网环境下也能完整验证清晰度切换、倍速播放与截图导出。',
      streams: [
        { label: '1080P 离线流', url: 'synthetic://1080p', type: 'synthetic', width: 1920, height: 1080 },
        { label: '720P 离线流', url: 'synthetic://720p', type: 'synthetic', width: 1280, height: 720 },
        { label: '480P 离线流', url: 'synthetic://480p', type: 'synthetic', width: 854, height: 480 }
      ],
      magnet: '',
      downloadUrl: '',
      downloadLabel: ''
    }
  ];

  const PUBLIC_TRACKERS = [
    'udp://tracker.opentrackr.org:1337/announce',
    'udp://open.stealth.si:80/announce',
    'wss://tracker.openwebtorrent.com'
  ];

  let hasLocalRelay = false;
  let serverHealthInfo = { ok: false, lanMode: false, lanUrls: [], port: 8790, staticHost: false };

  function isLikelyLocalServerHost(hostname) {
    const h = String(hostname || '').toLowerCase();
    if (!h) return false;
    if (h === 'localhost' || h === '127.0.0.1' || h === '[::1]') return true;
    // IPv4 numeric host (local LAN server)
    return /^\d{1,3}(\.\d{1,3}){3}$/.test(h);
  }

  async function detectLocalRelay() {
    if (window.location.protocol === 'file:') {
      hasLocalRelay = false;
      serverHealthInfo = { ok: false, lanMode: false, lanUrls: [], port: 8790, staticHost: false };
      return serverHealthInfo;
    }
    if (!isLikelyLocalServerHost(window.location.hostname)) {
      // Static public host (e.g. GitHub Pages): do not probe /api/health to avoid 404
      hasLocalRelay = false;
      serverHealthInfo = { ok: false, lanMode: false, lanUrls: [], port: 0, staticHost: true };
      return serverHealthInfo;
    }
    try {
      const resp = await fetchWithTimeout('/api/health', 1800);
      if (resp.ok) {
        const data = await resp.json();
        hasLocalRelay = Boolean(data && data.ok);
        serverHealthInfo = {
          ok: hasLocalRelay,
          lanMode: Boolean(data && data.lanMode),
          lanUrls: Array.isArray(data && data.lanUrls) ? data.lanUrls : [],
          port: (data && data.port) || 8790,
          staticHost: false
        };
        return serverHealthInfo;
      }
    } catch (_) {
      // ignore
    }
    hasLocalRelay = false;
    serverHealthInfo = { ok: false, lanMode: false, lanUrls: [], port: 8790, staticHost: false };
    return serverHealthInfo;
  }

  function fetchWithTimeout(url, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs || 8000);
    return fetch(url, { signal: controller.signal }).finally(() => clearTimeout(timer));
  }

  function normalizeText(str) {
    return String(str || '').toLowerCase().trim();
  }

  function matchesQuery(item, query) {
    const q = normalizeText(query);
    if (!q) return true;
    const tokens = q.split(/\s+/).filter(Boolean);
    const haystack = normalizeText([
      item.title,
      item.description,
      item.year,
      item.license,
      ...(item.aliases || [])
    ].join(' '));
    return tokens.every((t) => haystack.includes(t));
  }

  /* ================= Custom Catalog Persistence ================= */
  function loadCustomItems() {
    try {
      const raw = localStorage.getItem(STORAGE_ITEMS_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.map(normalizeCustomItem).filter(Boolean) : [];
    } catch (_) {
      return [];
    }
  }

  function saveCustomItems(items) {
    localStorage.setItem(STORAGE_ITEMS_KEY, JSON.stringify(items));
  }

  function getCustomApiEndpoint() {
    return localStorage.getItem(STORAGE_API_KEY) || '';
  }

  function setCustomApiEndpoint(url) {
    const cleaned = String(url || '').trim();
    if (!cleaned) {
      localStorage.removeItem(STORAGE_API_KEY);
    } else {
      localStorage.setItem(STORAGE_API_KEY, cleaned);
    }
  }

  function guessStreamType(url) {
    const u = String(url || '').toLowerCase();
    if (u.startsWith('synthetic://')) return 'synthetic';
    if (u.includes('.m3u8')) return 'hls';
    if (u.includes('.mpd')) return 'dash';
    if (u.includes('.webm')) return 'webm';
    return 'mp4';
  }

  function normalizeCustomItem(raw, idx) {
    if (!raw || !raw.title) return null;
    const streams = [];
    if (Array.isArray(raw.streams)) {
      raw.streams.forEach((s, i) => {
        if (s && s.url) {
          streams.push({
            label: s.label || `线路 ${i + 1}`,
            url: String(s.url).trim(),
            type: s.type || guessStreamType(s.url)
          });
        }
      });
    } else if (raw.url || raw.streamUrl) {
      const u = String(raw.url || raw.streamUrl).trim();
      streams.push({
        label: raw.quality || raw.label || '在线播放',
        url: u,
        type: guessStreamType(u)
      });
    }

    return {
      id: raw.id || `custom-${Date.now()}-${idx || Math.random().toString(36).slice(2, 7)}`,
      title: String(raw.title).trim(),
      aliases: Array.isArray(raw.aliases) ? raw.aliases : [],
      source: 'custom',
      sourceLabel: raw.sourceLabel || '自定义片单',
      license: raw.license || 'Custom',
      year: raw.year ? String(raw.year) : '',
      description: String(raw.description || '').trim(),
      streams,
      magnet: String(raw.magnet || '').trim(),
      torrentUrl: String(raw.torrentUrl || '').trim(),
      downloadUrl: String(raw.downloadUrl || '').trim(),
      downloadLabel: raw.downloadLabel || '直链下载'
    };
  }

  function addCustomItem(itemInput) {
    const list = loadCustomItems();
    const normalized = normalizeCustomItem(itemInput, list.length);
    if (!normalized) throw new Error('资源名称不能为空');
    list.unshift(normalized);
    saveCustomItems(list);
    return normalized;
  }

  function parseM3UPlaylist(text) {
    const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const items = [];
    let pendingTitle = '';
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.startsWith('#EXTINF')) {
        const commaIdx = line.indexOf(',');
        pendingTitle = commaIdx >= 0 ? line.slice(commaIdx + 1).trim() : '';
      } else if (!line.startsWith('#')) {
        if (/^https?:\/\//i.test(line) || /^magnet:\?/i.test(line)) {
          const isMagnet = /^magnet:\?/i.test(line);
          const fallbackTitle = pendingTitle || `导入条目 ${items.length + 1}`;
          items.push(normalizeCustomItem({
            title: fallbackTitle,
            streams: isMagnet ? [] : [{ label: guessStreamType(line).toUpperCase(), url: line, type: guessStreamType(line) }],
            magnet: isMagnet ? line : '',
            description: '通过 M3U/M3U8 列表导入'
          }, items.length));
          pendingTitle = '';
        }
      }
    }
    return items.filter(Boolean);
  }

  function importCatalogText(filename, text) {
    const lower = String(filename || '').toLowerCase();
    let parsed = [];
    if (lower.endsWith('.json') || text.trim().startsWith('[') || text.trim().startsWith('{')) {
      const data = JSON.parse(text);
      const rawList = Array.isArray(data) ? data : (Array.isArray(data.items) ? data.items : []);
      parsed = rawList.map(normalizeCustomItem).filter(Boolean);
    } else {
      parsed = parseM3UPlaylist(text);
    }
    if (!parsed.length) {
      throw new Error('未在文件中解析到有效媒体条目');
    }
    const existing = loadCustomItems();
    const merged = [...parsed, ...existing];
    saveCustomItems(merged);
    return parsed.length;
  }

  function getTemplateJson() {
    return JSON.stringify({
      items: [
        {
          title: '示例：自建演示视频（多清晰度）',
          year: '2026',
          license: 'Internal / CC',
          description: '支持配置多个清晰度在线播放流以及合规磁力链或下载地址',
          streams: [
            { label: 'HLS 自适应', url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', type: 'hls' },
            { label: '720P MP4', url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4', type: 'mp4' }
          ],
          magnet: 'magnet:?xt=urn:btih:08ada5a7a6183aae1e09d831df6748d566095a10&dn=Sintel',
          downloadUrl: 'https://peach.blender.org/download/'
        }
      ]
    }, null, 2);
  }

  /* ================= Internet Archive Public-Domain Search ================= */
  function buildArchiveMagnet(identifier, title, btih) {
    if (!btih) return '';
    const params = [
      `xt=urn:btih:${encodeURIComponent(btih)}`,
      `dn=${encodeURIComponent(title || identifier)}`
    ];
    PUBLIC_TRACKERS.forEach((tr) => {
      params.push(`tr=${encodeURIComponent(tr)}`);
    });
    params.push(`ws=${encodeURIComponent(`https://archive.org/download/${identifier}/`)}`);
    return `magnet:?${params.join('&')}`;
  }

  function inferHeightLabel(fileObj) {
    const h = Number(fileObj.height || 0);
    const name = String(fileObj.name || '');
    if (h >= 2000 || /2160|4k/i.test(name)) return '4K';
    if (h >= 1000 || /1080/i.test(name)) return '1080P';
    if (h >= 680 || /720/i.test(name)) return '720P';
    if (h >= 440 || /480|512/i.test(name)) return '480P';
    if (h > 0) return `${h}P`;
    return '标清';
  }

  function formatBytes(bytes) {
    const n = Number(bytes || 0);
    if (!n || Number.isNaN(n)) return '';
    if (n >= 1024 * 1024 * 1024) return `${(n / (1024 ** 3)).toFixed(2)} GB`;
    if (n >= 1024 * 1024) return `${(n / (1024 ** 2)).toFixed(1)} MB`;
    return `${Math.round(n / 1024)} KB`;
  }

  async function resolveArchiveItemDetails(identifier, fallbackTitle) {
    const safeId = encodeURIComponent(identifier);
    const url = hasLocalRelay
      ? `/api/archive-meta?id=${safeId}`
      : `https://archive.org/metadata/${safeId}`;

    const resp = await fetchWithTimeout(url, 9000);
    if (!resp.ok) throw new Error(`Archive 元数据获取失败 (${resp.status})`);
    const data = await resp.json();
    const files = Array.isArray(data.files) ? data.files : [];

    // Extract direct playable MP4 / WebM / OGV streams
    const playable = files
      .filter((f) => {
        if (!f || !f.name) return false;
        const lower = f.name.toLowerCase();
        return (lower.endsWith('.mp4') || lower.endsWith('.webm') || lower.endsWith('.ogv')) && !lower.includes('_thumb');
      })
      .map((f) => {
        const lower = f.name.toLowerCase();
        const ext = lower.endsWith('.webm') ? 'WebM' : (lower.endsWith('.ogv') ? 'OGV' : 'MP4');
        const height = Number(f.height || 0);
        const size = Number(f.size || 0);
        const encodedPath = f.name.split('/').map(encodeURIComponent).join('/');
        return {
          label: `${inferHeightLabel(f)} ${ext}${size ? ` (${formatBytes(size)})` : ''}`,
          url: `https://archive.org/download/${safeId}/${encodedPath}`,
          type: ext === 'WebM' ? 'webm' : 'mp4',
          height,
          size
        };
      })
      .sort((a, b) => (b.height - a.height) || (b.size - a.size))
      .slice(0, 5);

    // Extract official .torrent and btih infohash for public-domain magnet
    const torrentFile = files.find((f) => f && f.name && f.name.toLowerCase().endsWith('.torrent'));
    const btih = (torrentFile && torrentFile.btih) || (data.metadata && data.metadata.btih) || '';
    const torrentUrl = torrentFile
      ? `https://archive.org/download/${safeId}/${torrentFile.name.split('/').map(encodeURIComponent).join('/')}`
      : '';
    const title = (data.metadata && data.metadata.title) || fallbackTitle || identifier;
    const magnet = buildArchiveMagnet(identifier, title, btih);

    return {
      streams: playable,
      torrentUrl,
      magnet,
      resolved: true
    };
  }

  async function searchInternetArchive(query) {
    const q = String(query || '').trim();
    if (!q) return { items: [], warning: '' };

    const sanitized = q.replace(/["'()]/g, ' ').trim();
    const archiveQuery = `mediatype:(movies) AND collection:(opensource_movies OR feature_films OR classic_tv OR prelinger OR nasa) AND (title:(${sanitized}) OR description:(${sanitized}) OR subject:(${sanitized}))`;

    const url = hasLocalRelay
      ? `/api/archive-search?q=${encodeURIComponent(sanitized)}`
      : `https://archive.org/advancedsearch.php?q=${encodeURIComponent(archiveQuery)}&fl[]=identifier&fl[]=title&fl[]=description&fl[]=year&fl[]=downloads&fl[]=licenseurl&sort[]=downloads+desc&rows=8&page=1&output=json`;

    try {
      const resp = await fetchWithTimeout(url, 9000);
      if (!resp.ok) {
        return { items: [], warning: `Internet Archive 接口返回状态 ${resp.status}` };
      }
      const json = await resp.json();
      const docs = (json && json.response && Array.isArray(json.response.docs)) ? json.response.docs : [];
      const items = docs.map((doc) => {
        const desc = Array.isArray(doc.description) ? doc.description[0] : (doc.description || '');
        const cleanDesc = String(desc).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        return {
          id: `archive-${doc.identifier}`,
          archiveId: doc.identifier,
          title: Array.isArray(doc.title) ? doc.title[0] : (doc.title || doc.identifier),
          source: 'archive',
          sourceLabel: 'Internet Archive',
          license: doc.licenseurl ? 'CC / Public Domain' : 'Public Archive',
          year: doc.year ? String(doc.year) : '',
          description: cleanDesc || 'Internet Archive 公共领域/开源影视馆藏条目。点击下方按钮自动解析多清晰度在线流与官方公共磁力链。',
          streams: [],
          magnet: '',
          torrentUrl: '',
          downloadUrl: `https://archive.org/details/${encodeURIComponent(doc.identifier)}`,
          downloadLabel: 'Archive 馆藏页',
          resolved: false
        };
      });
      return { items, warning: '' };
    } catch (err) {
      const msg = err && err.name === 'AbortError'
        ? 'Internet Archive 公共检索超时（当前网络可能无法直连 archive.org），内置开源库与自定义片单仍可正常使用。'
        : `Internet Archive 公共检索暂时不可达（${err.message || '网络异常'}），内置开源库与自定义片单仍可正常使用。`;
      return { items: [], warning: msg };
    }
  }

  async function searchCustomApi(query) {
    const tpl = getCustomApiEndpoint();
    if (!tpl || !query) return { items: [], warning: '' };
    try {
      const endpoint = tpl.includes('{query}')
        ? tpl.replace(/\{query\}/g, encodeURIComponent(query))
        : `${tpl}${tpl.includes('?') ? '&' : '?'}q=${encodeURIComponent(query)}`;
      const resp = await fetchWithTimeout(endpoint, 7000);
      if (!resp.ok) return { items: [], warning: `自建 API 返回状态 ${resp.status}` };
      const data = await resp.json();
      const rawArr = Array.isArray(data) ? data : (Array.isArray(data.items) ? data.items : []);
      const items = rawArr.map((r, i) => {
        const norm = normalizeCustomItem(r, i);
        if (norm) norm.sourceLabel = '自建 API';
        return norm;
      }).filter(Boolean);
      return { items, warning: '' };
    } catch (err) {
      return { items: [], warning: `自建 API 检索失败：${err.message || '请求异常'}` };
    }
  }

  async function searchAll(query, sourceFilter) {
    const filter = sourceFilter || 'all';
    const warnings = [];
    const results = [];

    // 1. Built-in open catalog
    if (filter === 'all' || filter === 'builtin') {
      const matchedBuiltin = BUILTIN_CATALOG
        .filter((item) => matchesQuery(item, query))
        .map((item) => ({ ...item, streams: item.streams.map((s) => ({ ...s })) }));
      results.push(...matchedBuiltin);
    }

    // 2. Local custom catalog
    if (filter === 'all' || filter === 'custom') {
      const customMatched = loadCustomItems().filter((item) => matchesQuery(item, query));
      results.push(...customMatched);
      if (query && getCustomApiEndpoint()) {
        const apiRes = await searchCustomApi(query);
        if (apiRes.warning) warnings.push(apiRes.warning);
        results.push(...apiRes.items);
      }
    }

    // 3. Internet Archive public-domain live search
    if ((filter === 'all' || filter === 'archive') && normalizeText(query)) {
      const archiveRes = await searchInternetArchive(query);
      if (archiveRes.warning) warnings.push(archiveRes.warning);
      results.push(...archiveRes.items);
    }

    return { items: results, warnings };
  }

  global.MediaCatalog = {
    BUILTIN_CATALOG,
    detectLocalRelay,
    isRelayActive: () => hasLocalRelay,
    getServerHealth: () => serverHealthInfo,
    searchAll,
    resolveArchiveItemDetails,
    loadCustomItems,
    addCustomItem,
    clearCustomItems: () => saveCustomItems([]),
    importCatalogText,
    exportCustomJson: () => JSON.stringify({ items: loadCustomItems() }, null, 2),
    getTemplateJson,
    getCustomApiEndpoint,
    setCustomApiEndpoint,
    guessStreamType
  };
})(window);
