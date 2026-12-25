/* 鸡蛋送货助手 — 页面与交互（第 1–2 步：基础数据、录单、装车、送货、多趟） */
(function () {
  'use strict';

  const C = window.Core;
  const DB = window.DB;
  const APP_VERSION = '0.17.0';
  const DRAFT_KEY = 'egg_draft_v3';
  const RECENT_KEY = 'egg_recent_customers_v1';

  const scrollMemory = new Map();
  let currentRouteHash = location.hash || '#/today';
  let lastScrollY = window.scrollY || 0;
  let pendingRouteScroll = null;
  let currentDepth = 0;
  let pendingDepth = null;

  const INDUSTRIES = ['餐饮', '超市', '菜市场', '干货店', '食堂', '个人', '其他'];
  const RECYCLE_OPTIONS = ['只收蛋盘', '箱盘都收', '都不收'];

  const AREA_COLORS = [
    { name: '蓝', color: '#2563eb', bg: '#eff6ff' },
    { name: '绿', color: '#15803d', bg: '#f0fdf4' },
    { name: '橙', color: '#c2410c', bg: '#fff7ed' },
    { name: '紫', color: '#7e22ce', bg: '#faf5ff' },
    { name: '青', color: '#0f766e', bg: '#f0fdfa' },
    { name: '红', color: '#b91c1c', bg: '#fef2f2' },
    { name: '粉', color: '#be185d', bg: '#fdf2f8' },
    { name: '灰', color: '#475569', bg: '#f8fafc' }
  ];

  const ICONS = {
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"></rect><path d="M8 3v4M16 3v4M3 10h18"></path></svg>',
    plusDoc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path><path d="M14 3v6h6M12 13v4M10 15h4"></path></svg>',
    truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h11v9H3z"></path><path d="M14 10h4l3 3v3h-7z"></path><circle cx="7" cy="18" r="2"></circle><circle cx="17" cy="18" r="2"></circle></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11z"></path><circle cx="12" cy="10" r="2.5"></circle></svg>',
    more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="5" cy="12" r="1.4"></circle><circle cx="12" cy="12" r="1.4"></circle><circle cx="19" cy="12" r="1.4"></circle></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"></path></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"></path></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>',
    box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 8l-9-5-9 5 9 5 9-5z"></path><path d="M3 8v8l9 5 9-5V8"></path><path d="M12 13v8"></path></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"></circle><path d="M2.5 20a6.5 6.5 0 0 1 13 0"></path><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M17.5 13.5A6.5 6.5 0 0 1 22 20"></path></svg>',
    tag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13l-7 7-9-9V4h7z"></path><circle cx="7.5" cy="7.5" r="1.2"></circle></svg>',
    map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"></path><path d="M9 4v14M15 6v14"></path></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"></path></svg>',
    cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 18h10a4 4 0 0 0 .8-7.9A6 6 0 0 0 6.3 9.2 4.5 4.5 0 0 0 7 18z"></path></svg>',
    help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M9.5 9a2.6 2.6 0 0 1 5 1c0 1.6-2.5 2-2.5 3.5"></path><path d="M12 17h.01"></path></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6V21h-4v-.1a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.6-1H3v-4h.1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.6V3h4v.1a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.1v4H21a1.7 1.7 0 0 0-1.6 1z"></path></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V5h6v2M7 7l1 13h8l1-13"></path></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h4l2 5-3 2a14 14 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2z"></path></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"></path></svg>'
  };

  const state = {
    areas: [],
    customers: [],
    products: [],
    industries: [],
    tripLocks: {},
    tripClosed: {},
    unlockedTrip: null,
    tricycleCapacity: 20,
    cartCapacity: 4,
    deliveryBatch: false,
    deliverySelected: {},
    selectedDate: C.todayLocal(),
    showArchivedCustomers: false,
    orderEditor: null,
    routeMode: 'load',
    routeSorting: false,
    selectedTrip: 1,
    renderToken: 0,
    initialized: false
  };

  let activeDialogResolve = null;
  let toastTimer = null;
  let draftSaveTimer = null;

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $$(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function icon(name) {
    return ICONS[name] || '';
  }

  function esc(value) {
    return C.escapeHtml(value);
  }

  function escAttr(value) {
    return C.escapeAttr(value);
  }

  function areaById(id) {
    return state.areas.find(function (a) { return a.id === id; }) || null;
  }

  function customerById(id) {
    return state.customers.find(function (c) { return c.id === id; }) || null;
  }

  function productById(id) {
    return state.products.find(function (p) { return p.id === id; }) || null;
  }

  function areaName(id) {
    const area = areaById(id);
    return area ? area.name : '未分片区';
  }

  function areaStyle(area) {
    const color = area && /^#[0-9a-f]{6}$/i.test(area.color || '') ? area.color : '#1e3a8a';
    const bg = area && /^#[0-9a-f]{6}$/i.test(area.bg || '') ? area.bg : '#eff6ff';
    return '--area:' + color + ';--area-bg:' + bg + ';';
  }

  function fallbackArea() {
    return { id: '', name: '未分片区', color: '#64748b', bg: '#f1f5f9' };
  }

  function tripLabel(tripNo) {
    return '第 ' + C.tripNoOf({ tripNo: tripNo }) + ' 趟';
  }

  function chineseNumber(n) {
    const value = Math.max(1, Math.floor(Number(n) || 1));
    const digits = '零一二三四五六七八九';
    if (value <= 10) return value === 10 ? '十' : digits[value];
    if (value < 20) return '十' + (value % 10 ? digits[value % 10] : '');
    if (value < 100) return digits[Math.floor(value / 10)] + '十' + (value % 10 ? digits[value % 10] : '');
    return String(value);
  }

  function tripLabelCN(tripNo) {
    return '第' + chineseNumber(C.tripNoOf({ tripNo: tripNo })) + '趟';
  }

  function areaDefaultTrip(area) {
    const n = Math.floor(Number(area && area.defaultTripNo));
    return Number.isFinite(n) && n > 0 ? n : 1;
  }

  /* 当前日期里当前趟次是否还有；没有就回到第一趟（送货页优先回到还有未送完的趟） */
  function resolveTrip(orders, requested, preferPending) {
    const trips = C.tripNumbersOf(orders);
    if (!trips.length) return 1;
    const wanted = Math.floor(Number(requested));
    if (Number.isFinite(wanted) && trips.indexOf(wanted) >= 0) return wanted;
    const remembered = Math.floor(Number(state.selectedTrip));
    if (Number.isFinite(remembered) && trips.indexOf(remembered) >= 0) return remembered;
    if (preferPending) {
      const pending = trips.find(function (no) {
        return orders.some(function (o) {
          return C.tripNoOf(o) === no && !o.delivered;
        });
      });
      if (pending) return pending;
    }
    return trips[0];
  }

  function tripTabsHtml(orders, activeTrip) {
    const trips = C.tripNumbersOf(orders);
    if (trips.length <= 0) return '';
    return '<div class="trip-tabs" role="tablist" aria-label="选择趟次">' +
      trips.map(function (no) {
        const list = orders.filter(function (o) { return C.tripNoOf(o) === no; });
        const pieces = C.round2(C.sumBy(list, function (o) { return o.totalPieces; }));
        const active = no === activeTrip;
        return '<button type="button" role="tab" aria-selected="' + (active ? 'true' : 'false') + '" class="trip-tab' + (active ? ' active' : '') + '" data-trip="' + no + '">' +
          '<span class="trip-tab-name">' + tripLabel(no) + '</span>' +
          '<span class="trip-tab-count">' + numberText(pieces) + ' 件</span>' +
          '</button>';
      }).join('') +
      '</div>';
  }

  function initialOf(name) {
    const s = String(name || '').trim();
    return s ? s.slice(0, 1) : '客';
  }

  function money(n) {
    return C.formatMoney(n);
  }

  function numberText(n) {
    return C.formatNumber(n);
  }

  function errorText(err) {
    if (!err) return '未知错误';
    if (err.name === 'QuotaExceededError') return '手机存储空间不足，请清理空间后重试';
    if (err.name === 'ConstraintError') return '数据重复，请返回检查';
    return err.message || String(err);
  }

  function nameWithWechat(name, wechat) {
    return esc(name || '未命名客户') + (wechat ? ' <span class="name-wechat">微信：' + esc(wechat) + '</span>' : '');
  }

  function orderWechat(order) {
    if (!order) return '';
    if (order.wechatName) return order.wechatName;
    const customer = customerById(order.customerId);
    return customer ? customer.wechatName || '' : '';
  }

  /* ---------------- 页面框架 ---------------- */

  function syncAppbarHeight() {
    const appbar = document.getElementById('appbar');
    if (!appbar) return;
    document.documentElement.style.setProperty('--appbar-height', appbar.offsetHeight + 'px');
  }

  function setScreen(options) {
    const opts = options || {};
    const appbar = document.getElementById('appbar');
    const view = document.getElementById('view');
    const back = opts.back
      ? '<button type="button" class="icon-btn" data-back="' + escAttr(opts.back) + '" aria-label="返回">' + icon('back') + '</button>'
      : '';
    const subtitle = opts.subtitle
      ? '<span class="subtitle">' + esc(opts.subtitle) + '</span>'
      : '';
    appbar.innerHTML = back +
      '<h1>' + esc(opts.title || '鸡蛋送货助手') + subtitle + '</h1>' +
      '<div class="appbar-actions">' + (opts.actions || '') + '</div>';
    view.innerHTML = opts.html || '';
    syncAppbarHeight();
    document.body.classList.toggle('no-tabbar', !!opts.noTabbar);
    updateTabbar(opts.tab || 'today');
    clearActionbar();
    if (opts.scroll !== false) {
      if (pendingRouteScroll !== null) {
        const target = pendingRouteScroll;
        pendingRouteScroll = null;
        window.scrollTo(0, target);
      } else {
        window.scrollTo(0, 0);
      }
    }
  }

  function updateTabbar(activeTab) {
    $$('.tab').forEach(function (tab) {
      tab.classList.toggle('active', tab.getAttribute('data-tab') === activeTab);
    });
  }

  function setActionbar(html) {
    clearActionbar();
    const bar = document.createElement('div');
    bar.id = 'actionbar';
    bar.className = 'actionbar';
    bar.innerHTML = html;
    document.getElementById('app').appendChild(bar);
    document.body.classList.add('has-actionbar');
  }

  function clearActionbar() {
    const bar = document.getElementById('actionbar');
    if (bar) bar.remove();
    document.body.classList.remove('has-actionbar');
  }

  function renderTabbar() {
    const tabs = [
      { key: 'today', label: '今日', iconName: 'calendar', hash: '#/today' },
      { key: 'order', label: '录单', iconName: 'plusDoc', hash: '#/order/new' },
      { key: 'route', label: '装车', iconName: 'truck', hash: '#/route' },
      { key: 'delivery', label: '送货', iconName: 'pin', hash: '#/delivery' },
      { key: 'more', label: '更多', iconName: 'more', hash: '#/more' }
    ];
    document.getElementById('tabbar').innerHTML = tabs.map(function (tab) {
      return '<a class="tab" data-tab="' + tab.key + '" href="' + tab.hash + '">' +
        icon(tab.iconName) + '<span>' + tab.label + '</span></a>';
    }).join('');
  }

  function toast(message, ms) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
    }, ms || 2400);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (err) { /* 继续用下面的兜底方式 */ }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.left = '-9999px';
      document.body.appendChild(area);
      area.select();
      area.setSelectionRange(0, area.value.length);
      const ok = document.execCommand('copy');
      document.body.removeChild(area);
      return ok;
    } catch (err) {
      return false;
    }
  }

  function openModal(html, options) {
    const opts = options || {};
    const root = document.getElementById('modal-root');
    root.innerHTML = '<div class="modal-backdrop" data-modal-backdrop><div class="modal-sheet" role="dialog" aria-modal="true">' + html + '</div></div>';
    const sheet = root.querySelector('.modal-sheet');
    if (opts.focus !== false) {
      const focusable = sheet.querySelector('input, select, textarea, button');
      if (focusable) setTimeout(function () { focusable.focus(); }, 40);
    }
    return sheet;
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (activeDialogResolve) {
      const resolve = activeDialogResolve;
      activeDialogResolve = null;
      resolve(null);
    }
    root.innerHTML = '';
  }

  function dialog(options, message) {
    if (typeof options === 'string') {
      options = { title: options, message: message || '' };
    }
    const opts = options || {};
    const actions = opts.actions || [{ label: '知道了', value: true, primary: true }];
    return new Promise(function (resolve) {
      const sheet = openModal(
        '<div class="modal-head"><h2>' + esc(opts.title || '提示') + '</h2></div>' +
        '<div class="muted" style="font-size:15px;line-height:1.65;">' + (opts.messageHtml || esc(opts.message || '')) + '</div>' +
        '<div class="divider"></div>' +
        '<div class="row" style="gap:8px;flex-wrap:wrap;justify-content:flex-end;">' +
        actions.map(function (action, index) {
          const cls = action.primary ? 'btn-primary' : (action.danger ? 'btn-danger' : 'btn-secondary');
          return '<button type="button" class="btn ' + cls + '" data-dialog-index="' + index + '">' + esc(action.label) + '</button>';
        }).join('') +
        '</div>',
        { focus: false }
      );
      activeDialogResolve = resolve;
      $$('[data-dialog-index]', sheet).forEach(function (button) {
        button.addEventListener('click', function () {
          const index = Number(button.getAttribute('data-dialog-index'));
          activeDialogResolve = null;
          closeModal();
          resolve(actions[index].value);
        });
      });
    });
  }

  function confirmDialog(title, message, options) {
    const opts = options || {};
    return dialog({
      title: title,
      message: opts.messageHtml ? '' : message,
      messageHtml: opts.messageHtml,
      actions: [
        { label: opts.cancelText || '取消', value: false },
        { label: opts.confirmText || '确定', value: true, primary: !opts.danger, danger: !!opts.danger }
      ]
    });
  }

  function navigate(hash, options) {
    closeModal();
    const opts = options || {};
    const target = hash || '#/today';
    if (location.hash === target) {
      route();
      return;
    }
    scrollMemory.set(currentRouteHash, lastScrollY);
    if (opts.replace) {
      const state = history.state && typeof history.state.eggDepth === 'number'
        ? history.state
        : { eggDepth: currentDepth, from: null };
      history.replaceState({ eggDepth: state.eggDepth, from: state.from }, '', target);
      currentDepth = state.eggDepth;
      pendingRouteScroll = null;
      currentRouteHash = target;
      route();
      return;
    }
    pendingDepth = (history.state && typeof history.state.eggDepth === 'number'
      ? history.state.eggDepth
      : currentDepth) + 1;
    location.hash = target;
  }

  function goBack(fallbackHash) {
    if (history.state && typeof history.state.eggDepth === 'number' && history.state.eggDepth > 0) {
      history.back();
      return;
    }
    navigate(fallbackHash || '#/today', { replace: true });
  }

  function returnTo(hash) {
    const target = hash || '#/today';
    const state = history.state;
    if (state && state.from === target && typeof state.eggDepth === 'number' && state.eggDepth > 0) {
      history.back();
      return;
    }
    navigate(target, { replace: true });
  }

  /* ---------------- 路由 ---------------- */

  function parseRoute() {
    const raw = location.hash.replace(/^#\/?/, '');
    const split = raw.split('?');
    const parts = split[0].split('/').filter(Boolean);
    const params = new URLSearchParams(split[1] || '');
    return { parts: parts, params: params };
  }

  function route() {
    const parsed = parseRoute();
    const parts = parsed.parts;
    const head = parts[0] || 'today';

    if (head === 'today') return renderToday();
    if (head === 'order') {
      if (!parts[1] || parts[1] === 'new') return renderOrderEditor(null, parsed.params);
      return renderOrderEditor(parts[1], parsed.params);
    }
    if (head === 'customers') {
      if (!parts[1]) return renderCustomers();
      if (parts[1] === 'new') return renderCustomerForm(null);
      if (parts[2] === 'edit') return renderCustomerForm(parts[1]);
      if (parts[2] === 'orders') return renderCustomerHistory(parts[1]);
      return renderCustomerDetail(parts[1]);
    }
    if (head === 'products') {
      if (!parts[1]) return renderProducts();
      if (parts[1] === 'new') return renderProductForm(null);
      return renderProductForm(parts[1]);
    }
    if (head === 'prices') {
      navigate('#/products', { replace: true });
      return;
    }
    if (head === 'areas') {
      if (!parts[1]) return renderAreas();
      if (parts[1] === 'new') return renderAreaForm(null);
      return renderAreaForm(parts[1]);
    }
    if (head === 'more') return renderMore();
    if (head === 'industries') return renderIndustries();
    if (head === 'settings') return renderSettings();
    if (head === 'help') return renderHelp();
    if (head === 'stats') return renderStats(parsed.params);
    if (head === 'backup') return renderBackup();
    if (head === 'route') return renderRoute({ trip: parsed.params.get('trip') });
    if (head === 'trip-sheet') return renderTripSheet(parsed.params.get('trip'));
    if (head === 'area-route') return renderAreaRoute(parsed.params.get('area'));
    if (head === 'plan') return renderTripPlan();
    if (head === 'delivery') {
      if (!parts[1]) return renderDeliveryList({ trip: parsed.params.get('trip') });
      return renderDeliveryStop(parts[1]);
    }
    return renderToday();
  }

  /* ---------------- 基础数据 ---------------- */

  async function refreshBaseData() {
    const results = await Promise.all([
      DB.getAreas(),
      DB.getCustomers(true),
      DB.getProducts(true),
      DB.getSetting('industries', null),
      DB.getSetting('tripLocks', null),
      DB.getSetting('tricycleCapacity', 20),
      DB.getSetting('cartCapacity', 4),
      DB.getSetting('tripClosed', null)
    ]);
    state.areas = results[0];
    state.customers = results[1];
    state.products = results[2];
    state.industries = Array.isArray(results[3]) && results[3].length
      ? results[3].slice()
      : INDUSTRIES.slice();
    state.tripLocks = results[4] && typeof results[4] === 'object' && !Array.isArray(results[4])
      ? results[4]
      : {};
    state.tricycleCapacity = Math.max(1, Math.floor(Number(results[5]) || 20));
    state.cartCapacity = Math.max(1, Math.floor(Number(results[6]) || 4));
    state.tripClosed = results[7] && typeof results[7] === 'object' && !Array.isArray(results[7])
      ? results[7]
      : {};
  }

  function tripLockKey(date, tripNo) {
    return date + '|' + normalizeTripNo(tripNo, 1);
  }

  function tripLockInfo(date, tripNo) {
    return state.tripLocks[tripLockKey(date, tripNo)] || null;
  }

  function tripCloseKey(date, tripNo) {
    return date + '|' + normalizeTripNo(tripNo, 1);
  }

  function tripCloseInfo(date, tripNo) {
    return state.tripClosed[tripCloseKey(date, tripNo)] || null;
  }

  async function setTripClosed(date, tripNo, closed) {
    const key = tripCloseKey(date, tripNo);
    const next = Object.assign({}, state.tripClosed);
    if (closed) next[key] = { closedAt: C.nowISO() };
    else delete next[key];
    await DB.setSetting('tripClosed', next);
    state.tripClosed = next;
  }

  function paperNoteCount(orders) {
    const seen = new Set();
    (orders || []).forEach(function (order) {
      if (order.needsPaperNote) seen.add(order.customerId || order.id);
    });
    return seen.size;
  }

  function tripLockTime(info) {
    if (!info || !info.lockedAt) return '';
    const date = new Date(info.lockedAt);
    if (Number.isNaN(date.getTime())) return '';
    return String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0');
  }

  async function setTripLocked(date, tripNo, locked) {
    const key = tripLockKey(date, tripNo);
    const next = Object.assign({}, state.tripLocks);
    if (locked) {
      next[key] = { lockedAt: C.nowISO() };
    } else {
      delete next[key];
    }
    await DB.setSetting('tripLocks', next);
    state.tripLocks = next;
  }

  async function maybeRelockTrip(date, tripNo) {
    const unlocked = state.unlockedTrip;
    if (!unlocked || unlocked.date !== date || unlocked.trip !== normalizeTripNo(tripNo, 1)) return false;
    state.unlockedTrip = null;
    await setTripLocked(date, tripNo, true);
    toast('已重新锁定', 1400);
    return true;
  }

  async function unlockTrip(date, tripNo) {
    const ok = await confirmDialog(
      '解锁本趟？',
      '解锁后可以临时修改订单、金额、重量和装车顺序；改完后点“发车”重新锁定并去送货。',
      { confirmText: '解锁修改', danger: true }
    );
    if (!ok) return false;
    await setTripLocked(date, tripNo, false);
    state.unlockedTrip = { date: date, trip: normalizeTripNo(tripNo, 1) };
    toast('本趟已解锁，改完后点“发车”重新锁定', 2200);
    return true;
  }

  async function relockTrip(date, tripNo) {
    await setTripLocked(date, tripNo, true);
    state.unlockedTrip = null;
    toast('已重新锁定', 1400);
  }

  function lockBannerHtml(date, tripNo, options) {
    const opts = options || {};
    if (tripCloseInfo(date, tripNo)) {
      return '<div class="lock-banner closed"><div class="lock-banner-main"><strong>本趟送货已结束</strong><span>要改订单请到送货页点“恢复送货”；现金金额仍可补录</span></div>' +
        '<div class="row" style="gap:8px;"><button type="button" class="btn btn-sm btn-secondary" data-nav="#/trip-sheet?trip=' + tripNo + '">本趟清单</button></div></div>';
    }
    const info = tripLockInfo(date, tripNo);
    if (info) {
      return '<div class="lock-banner"><div class="lock-banner-main"><strong>本趟已发车 · 已锁定' + (tripLockTime(info) ? ' ' + tripLockTime(info) : '') + '</strong><span>订单、重量、顺序已锁定；现金金额可补录</span></div>' +
        '<div class="row" style="gap:8px;"><button type="button" class="btn btn-sm btn-secondary" data-nav="#/trip-sheet?trip=' + tripNo + '">本趟清单</button>' +
        (opts.unlock === false ? '' : '<button type="button" class="btn btn-sm btn-secondary" data-unlock-trip="' + escAttr(tripNo) + '">解锁修改</button>') +
        '</div></div>';
    }
    if (state.unlockedTrip && state.unlockedTrip.date === date && state.unlockedTrip.trip === normalizeTripNo(tripNo, 1)) {
      return '<div class="lock-banner unlocked"><div class="lock-banner-main"><strong>本趟已解锁，可以临时修改</strong><span>改完后点“发车”重新锁定并去送货</span></div>' +
        '<div class="row" style="gap:8px;"><button type="button" class="btn btn-sm btn-secondary" data-nav="#/trip-sheet?trip=' + tripNo + '">本趟清单</button></div></div>';
    }
    return '';
  }

  function activeCustomers() {
    return state.customers.filter(function (c) { return !c.archived; });
  }

  function activeProducts() {
    return state.products.filter(function (p) { return !p.archived; });
  }

  function customerSearchText(customer) {
    return [customer.name, customer.phone, customer.wechatName, customer.address, areaName(customer.areaId), customer.industry]
      .join(' ').toLowerCase();
  }

  function recycleLabel(value) {
    return RECYCLE_OPTIONS.indexOf(value) >= 0 ? value : '都不收';
  }

  function orderOrdinalFor(order, dayOrders) {
    const same = (dayOrders || []).filter(function (o) {
      return o.customerId === order.customerId;
    }).slice().sort(function (a, b) {
      const createdCmp = String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
      if (createdCmp) return createdCmp;
      return String(a.id || '').localeCompare(String(b.id || ''));
    });
    if (same.length < 2) return 0;
    const index = same.findIndex(function (o) { return o.id === order.id; });
    return index >= 0 ? index + 1 : 0;
  }

  function statusChips(order) {
    const chips = [];
    if (order.delivered) {
      chips.push('<span class="chip chip-green">已送达</span>');
    } else if (order.loaded) {
      chips.push('<span class="chip chip-blue">已装车</span>');
    } else {
      chips.push('<span class="chip chip-gray">待装</span>');
    }
    return chips.join('');
  }

  function routeFlagsHtml(order) {
    const chips = [];
    if (C.isCash(order)) chips.push('<span class="chip chip-blue">收现金</span>');
    if (order.needsPaperNote) chips.push('<span class="chip chip-orange">送货单</span>');
    return chips.join('');
  }

  /* ---------------- 今日 ---------------- */

  async function renderToday() {
    const token = ++state.renderToken;
    const today = C.todayLocal();
    if (!state.selectedDate) state.selectedDate = today;
    const date = state.selectedDate;
    const yesterday = C.addDays(today, -1);
    const newOrderHash = '#/order/new?date=' + encodeURIComponent(date);

    let orders;
    let yesterdayOrders;
    let lastBackupAt;
    let todayLines = [];
    try {
      const results = await Promise.all([
        DB.getOrdersByDate(date),
        DB.getOrdersByDate(yesterday),
        DB.getSetting('lastBackupAt', '')
      ]);
      orders = results[0];
      yesterdayOrders = results[1];
      lastBackupAt = results[2];
      if (orders.length) todayLines = await DB.getOrderLinesForOrders(orders.map(function (order) { return order.id; }));
    } catch (err) {
      toast('读取订单失败：' + errorText(err));
      orders = [];
      yesterdayOrders = [];
      lastBackupAt = '';
      todayLines = [];
    }

    if (token !== state.renderToken) return;

    const groups = C.tripNumbersOf(orders).map(function (tripNo) {
      const list = C.withTripPositions(orders.filter(function (o) {
        return C.tripNoOf(o) === tripNo;
      }), state.areas);
      return {
        tripNo: tripNo,
        orders: list,
        pieces: C.round2(C.sumBy(list, function (o) { return o.totalPieces; })),
        amount: C.round2(C.sumBy(list, function (o) { return C.orderAmount(o); })),
        delivered: list.filter(function (o) { return o.delivered; }).length
      };
    });

    const totalPieces = C.round2(C.sumBy(orders, function (o) { return o.totalPieces; }));
    const todayParts = summarizeLines(todayLines, totalPieces);
    const cashOrders = orders.filter(C.isCash);
    const cashPending = C.round2(C.sumBy(cashOrders, function (o) { return C.orderDue(o); }));
    const cashDone = C.round2(C.sumBy(cashOrders, function (o) { return C.receivedAmountOf(o); }));
    const undeliveredYesterday = yesterdayOrders.filter(function (o) { return !o.delivered; }).length;


    const dateChips = [-1, 0, 1].map(function (offset) {
      const d = C.addDays(today, offset);
      const label = offset === -1 ? '昨天' : (offset === 0 ? '今天' : '明天');
      return '<button type="button" class="' + (date === d ? 'active' : '') + '" data-date-offset="' + offset + '">' + label + '</button>';
    }).join('');

    let banners = '';
    if (date === today && undeliveredYesterday > 0) {
      banners += '<div class="banner">' +
        '<div class="banner-main"><strong>昨天还有 ' + undeliveredYesterday + ' 单没送完</strong>可以切到昨天查看，别漏掉。</div>' +
        '<button type="button" class="btn btn-sm btn-secondary" data-action="goto-yesterday">切到昨天</button>' +
        '</div>';
    }
    if (activeProducts().length === 0) {
      banners += '<div class="banner blue">' +
        '<div class="banner-main"><strong>还没有品种</strong>先添加品种，才能录单。</div>' +
        '<button type="button" class="btn btn-sm btn-secondary" data-nav="#/products/new">去添加</button>' +
        '</div>';
    }
    if (activeCustomers().length === 0) {
      banners += '<div class="banner blue">' +
        '<div class="banner-main"><strong>还没有客户</strong>先添加常送客户，录单会快很多。</div>' +
        '<button type="button" class="btn btn-sm btn-secondary" data-nav="#/customers/new">去添加</button>' +
        '</div>';
    }
    const backupInfo = backupDue(lastBackupAt);
    const hasBusinessData = activeCustomers().length > 0 || activeProducts().length > 0 || orders.length > 0;
    if (hasBusinessData && backupInfo.due) {
      banners += '<div class="banner">' +
        '<div class="banner-main"><strong>' +
        (backupInfo.never ? '还没备份过' : '已经 ' + backupInfo.days + ' 天没备份了') +
        '</strong>数据只在这台手机，建议每周导出一次。</div>' +
        '<button type="button" class="btn btn-sm btn-secondary" data-nav="#/backup">去备份</button>' +
        '</div>';
    }

    const groupsHtml = groups.map(function (group) {
      const cards = group.orders.map(function (order) {
        const area = areaById(order.areaId) || fallbackArea();
        const ordinal = orderOrdinalFor(order, orders);
        return '<button type="button" class="order-card" style="' + areaStyle(area) + '" data-nav="#/order/' + escAttr(order.id) + '">' +
          '<span class="seq-badge">' + esc(order.deliveryPos || '—') + '</span>' +
          '<div class="order-main">' +
          '<div class="order-title">' + nameWithWechat(order.customerName, orderWechat(order)) + (ordinal ? ' <span class="chip chip-outline">第 ' + ordinal + ' 单</span>' : '') + '</div>' +
          '<div class="order-sub">' + esc(area.name) + ' · ' + esc(order.summary || '查看明细') + '</div>' +
          '<div class="status-row">' + statusChips(order) + '</div>' +
          '</div>' +
          '<div class="order-side">' +
          (C.orderHasAmount(order) ? '<span class="order-amount">' + money(order.totalAmount) + '</span>' : '') +
          '<span class="order-pieces">' + numberText(order.totalPieces) + ' 件</span>' +
          '</div>' +
          '</button>';
      }).join('');
      return '<div class="area-group">' +
        '<div class="trip-head">' +
        '<span class="trip-head-name">' + tripLabel(group.tripNo) + '</span>' +
        '<span class="trip-head-meta">' + group.orders.length + ' 单 · ' + numberText(group.pieces) + ' 件' + (group.amount ? ' · ' + money(group.amount) : '') + '</span>' +
        '<span class="trip-head-done">已送 ' + group.delivered + ' 单' + (tripCloseInfo(state.selectedDate, group.tripNo) ? ' · 已结束' : '') + '</span>' +
        '</div>' + cards + '</div>';
    }).join('');

    const emptyHtml = orders.length === 0
      ? '<div class="empty"><div class="empty-icon">' + icon('box') + '</div><h3>这天还没有订单</h3><p>客户下单后，点“新建订单”开始录。</p><button type="button" class="btn btn-primary mt-16" data-nav="' + escAttr(newOrderHash) + '">新建订单</button></div>'
      : groupsHtml;

    const html =
      '<div class="date-chips">' + dateChips + '</div>' +
      '<div class="date-bar" style="margin-bottom:12px;"><label class="small muted" for="today-date">日期</label><input class="input date-input" id="today-date" type="date" value="' + escAttr(date) + '" aria-label="送货日期"></div>' +
      banners +
      '<div class="divider" style="margin-top:4px;"></div>' +
      '<div class="summary-grid">' +
      '<div class="summary-card"><div class="summary-value">' + orders.length + '</div><div class="summary-label">订单数</div></div>' +
      '<div class="summary-card"><div class="summary-value">' + numberText(totalPieces) + '</div><div class="summary-label">全天件数</div></div>' +
      '<div class="summary-card"><div class="summary-value">' + groups.length + '</div><div class="summary-label">趟数</div></div>' +
      '</div>' +
      '<div class="pay-card parts-card"><div class="pay-row"><span class="label">整件 / 散盘</span><span class="value">整件 ' + numberText(todayParts.boxes) + ' 件 · 散盘 ' + numberText(todayParts.trays) + ' 盘</span></div></div>' +
      (cashOrders.length
        ? '<div class="pay-card">' +
          '<div class="pay-row"><span class="label">现场收现金</span><span class="value">待收 ' + money(cashPending) + ' · 已收 ' + money(cashDone) + '</span></div>' +
          '</div>'
        : '') +
      '<div class="mt-16"><button type="button" class="btn btn-primary btn-block btn-lg" data-nav="' + escAttr(newOrderHash) + '">＋ 新建订单</button></div>' +
      '<div class="section">' + emptyHtml + '</div>';

    setScreen({
      title: '今日',
      subtitle: '',
      tab: 'today',
      html: html,
      actions: ''
    });

    const dateInput = document.getElementById('today-date');
    if (dateInput) {
      dateInput.addEventListener('change', function () {
        if (C.isDateString(dateInput.value)) {
          state.selectedDate = dateInput.value;
          renderToday();
        }
      });
    }
    $$('[data-date-offset]').forEach(function (button) {
      button.addEventListener('click', function () {
        const offset = Number(button.getAttribute('data-date-offset'));
        state.selectedDate = C.addDays(today, offset);
        renderToday();
      });
    });
    const yesterdayButton = $('[data-action="goto-yesterday"]');
    if (yesterdayButton) {
      yesterdayButton.addEventListener('click', function () {
        state.selectedDate = yesterday;
        renderToday();
      });
    }
    const todayButton = $('[data-action="goto-today"]');
    if (todayButton) {
      todayButton.addEventListener('click', function () {
        state.selectedDate = C.todayLocal();
        renderToday();
      });
    }
  }

  /* ---------------- 客户列表 ---------------- */

  async function renderCustomers() {
    const token = ++state.renderToken;
    if (!state.initialized) {
      setScreen({ title: '客户管理', tab: 'more', html: '<div class="empty">正在加载…</div>' });
      return;
    }
    if (token !== state.renderToken) return;

    const source = state.showArchivedCustomers
      ? state.customers
      : state.customers.filter(function (customer) { return !customer.archived; });
    const all = source.slice().sort(function (a, b) {
      const aa = a.archived ? 1 : 0;
      const bb = b.archived ? 1 : 0;
      if (aa !== bb) return aa - bb;
      return String(a.name || '').localeCompare(String(b.name || ''), 'zh-CN');
    });

    const sortedAreas = C.sortAreas(state.areas);
    const grouped = [];
    const groupMap = new Map();
    sortedAreas.forEach(function (area) {
      groupMap.set(area.id, { area: area, customers: [] });
    });
    all.forEach(function (customer) {
      const area = areaById(customer.areaId) || fallbackArea();
      if (!groupMap.has(area.id)) {
        groupMap.set(area.id, { area: area, customers: [] });
      }
      groupMap.get(area.id).customers.push(customer);
    });
    groupMap.forEach(function (group) {
      if (group.customers.length) grouped.push(group);
    });

    const listHtml = grouped.map(function (group) {
      const rows = group.customers.map(function (customer) {
        return '<button type="button" class="picker-row" data-customer-row data-search="' + escAttr(customerSearchText(customer)) + '" data-nav="#/customers/' + escAttr(customer.id) + '">' +
          '<span class="avatar" style="' + areaStyle(group.area) + '">' + esc(initialOf(customer.name)) + '</span>' +
          '<span class="picker-main">' +
          '<span class="picker-title">' + nameWithWechat(customer.name, customer.wechatName) + (customer.archived ? ' <span class="chip chip-gray">已停用</span>' : '') + '</span>' +
          '<span class="picker-sub">' + esc([customer.industry, customer.phone, C.isCash(customer) ? '￥' : ''].filter(Boolean).join(' · ')) + '</span>' +
          '</span>' +
          '<span class="chev">' + icon('chev') + '</span>' +
          '</button>';
      }).join('');
      return '<div class="card" data-customer-group style="' + areaStyle(group.area) + ';padding:0 14px;">' +
        '<div class="area-head" style="margin-top:12px;"><span class="area-dot"></span><span class="area-name">' + esc(group.area.name) + '</span><span class="area-count">' + group.customers.length + ' 户</span></div>' +
        rows + '</div>';
    }).join('');

    const html =
      '<div class="search-wrap">' + icon('search') + '<input class="input" id="customer-search" type="search" placeholder="搜索客户、电话、地址" autocomplete="off"></div>' +
      '<div class="between mb-12"><span class="small muted">共 ' + all.length + ' 户</span><label class="checkline"><input type="checkbox" id="show-archived" ' + (state.showArchivedCustomers ? 'checked' : '') + '> 显示停用</label></div>' +
      (all.length === 0 ? '<div class="empty"><div class="empty-icon">' + icon('users') + '</div><h3>还没有客户</h3><p>先添加 10–20 个常送客户。</p><button type="button" class="btn btn-primary mt-16" data-nav="#/customers/new">新增客户</button></div>' : listHtml) +
      '<div id="customer-search-empty" class="empty hidden"><p>没有找到匹配的客户。</p></div>';

    setScreen({
      title: '客户管理',
      tab: 'more',
      back: '#/more',
      html: html,
      actions: '<button type="button" class="btn btn-sm btn-primary" data-nav="#/customers/new">新增</button>'
    });

    const search = document.getElementById('customer-search');
    if (search) {
      search.addEventListener('input', function () {
        const keyword = search.value.trim().toLowerCase();
        let visible = 0;
        $$('[data-customer-row]').forEach(function (row) {
          const match = !keyword || (row.getAttribute('data-search') || '').indexOf(keyword) >= 0;
          row.classList.toggle('hidden', !match);
          if (match) visible += 1;
        });
        $$('[data-customer-group]').forEach(function (group) {
          const rows = $$('[data-customer-row]:not(.hidden)', group);
          group.classList.toggle('hidden', rows.length === 0);
        });
        const empty = document.getElementById('customer-search-empty');
        if (empty) empty.classList.toggle('hidden', visible > 0 || all.length === 0);
      });
    }
    const archivedToggle = document.getElementById('show-archived');
    if (archivedToggle) {
      archivedToggle.addEventListener('change', async function () {
        state.showArchivedCustomers = archivedToggle.checked;
        await refreshBaseData();
        renderCustomers();
      });
    }
  }

  /* ---------------- 客户表单 ---------------- */

  async function renderCustomerForm(customerId) {
    const token = ++state.renderToken;
    let customer = customerId ? customerById(customerId) : null;
    if (customerId && !customer) {
      toast('客户不存在');
      navigate('#/customers', { replace: true });
      return;
    }
    if (token !== state.renderToken) return;

    const isEdit = !!customer;
    const areas = C.sortAreas(state.areas);
    const defaultAreaId = areas.length ? areas[0].id : '';
    const selectedAreaId = customer ? customer.areaId : defaultAreaId;
    const selectedIndustry = customer ? (customer.industry || '餐饮') : '餐饮';
    const selectedRecycle = customer ? recycleLabel(customer.recycle) : '都不收';
    const isCash = customer ? C.isCash(customer) : false;
    const selectedWechat = customer ? (customer.wechatName || '') : '';
    const needsPaperNote = customer ? !!customer.needsPaperNote : false;
    const usualItems = customer && Array.isArray(customer.usualItems) ? C.clone(customer.usualItems) : [];

    const areaOptions = areas.map(function (area) {
      return '<option value="' + escAttr(area.id) + '" ' + (area.id === selectedAreaId ? 'selected' : '') + '>' + esc(area.name) + '</option>';
    }).join('');
    const industryList = (state.industries && state.industries.length ? state.industries : INDUSTRIES).slice();
    const legacyIndustry = selectedIndustry && industryList.indexOf(selectedIndustry) < 0;
    if (legacyIndustry) industryList.unshift(selectedIndustry);
    const industryOptions = industryList.map(function (item) {
      const label = (legacyIndustry && item === selectedIndustry) ? '旧：' + item : item;
      return '<option value="' + escAttr(item) + '" ' + (item === selectedIndustry ? 'selected' : '') + '>' + esc(label) + '</option>';
    }).join('');
    const recycleOptions = RECYCLE_OPTIONS.map(function (item) {
      const display = C.recycleDisplay(item);
      const label = display ? display.symbol + ' ' + display.label : '不收';
      return '<option value="' + escAttr(item) + '" ' + (item === selectedRecycle ? 'selected' : '') + '>' + esc(label) + '</option>';
    }).join('');

    const html =
      '<form id="customer-form" novalidate>' +
      '<div class="field"><label for="customer-name">客户名称 *</label><input class="input" id="customer-name" type="text" value="' + escAttr(customer ? customer.name : '') + '" placeholder="例如：老张饭店" autocomplete="off"></div>' +
      '<div class="form-grid">' +
      '<div class="field"><label for="customer-phone">电话</label><input class="input" id="customer-phone" type="tel" inputmode="tel" value="' + escAttr(customer ? customer.phone : '') + '" placeholder="选填"></div>' +
      '<div class="field"><label for="customer-industry">客户行业</label><select class="select" id="customer-industry">' + industryOptions + '</select></div>' +
      '</div>' +
      '<div class="field"><label for="customer-wechat">微信名称（选填）</label><input class="input" id="customer-wechat" type="text" value="' + escAttr(selectedWechat) + '" placeholder="微信名，录单时用小字显示"></div>' +
      '<div class="field"><label for="customer-address">地址</label><input class="input" id="customer-address" type="text" value="' + escAttr(customer ? customer.address : '') + '" placeholder="选填，用于打开地图"></div>' +
      '<div class="field"><label for="customer-area">片区 *</label><select class="select" id="customer-area">' + areaOptions + '</select></div>' +
      '<div class="field"><label for="customer-drop">固定放货点</label><input class="input" id="customer-drop" type="text" value="' + escAttr(customer ? customer.dropPoint : '') + '" placeholder="例如：后门第三个冰柜旁边"></div>' +
      '<div class="form-grid">' +
      '<div class="field"><label for="customer-recycle">回收偏好</label><select class="select" id="customer-recycle">' + recycleOptions + '</select></div>' +
      '<div>' +
      '<label class="checkline mb-8"><input type="checkbox" id="customer-cash" ' + (isCash ? 'checked' : '') + '> <strong>￥</strong> 现场收现金</label>' +
      '<div class="small muted mb-8">不勾 = 微信转账，送货时不显示收款。</div>' +
      '<label class="checkline"><input type="checkbox" id="customer-paper-note" ' + (needsPaperNote ? 'checked' : '') + '> 需要纸质送货单</label>' +
      '</div>' +
      '</div>' +
      '<div class="field"><label for="customer-recycle-note">回收抵扣备注</label><input class="input" id="customer-recycle-note" type="text" value="' + escAttr(customer ? customer.recycleNote : '') + '" placeholder="例如：蛋盘可抵 20 元（只显示，不自动算）"></div>' +
      '<div class="section">' +
      '<div class="section-head"><h2>常订品种</h2><span class="spacer"></span><button type="button" class="mini-btn" id="add-usual">＋ 添加</button></div>' +
      '<div id="usual-items"></div>' +
      '<div id="usual-empty" class="small muted ' + (usualItems.length ? 'hidden' : '') + '">还没有常订品种。录单时可以点“存为常订”自动生成，也可以在这里加。</div>' +
      '</div>' +
      '<div class="field mt-16"><label for="customer-note">备注</label><textarea class="textarea" id="customer-note" placeholder="其他偏好，例如：只收蛋盘、下午送">' + esc(customer ? customer.note : '') + '</textarea></div>' +
      '</form>';

    setScreen({
      title: isEdit ? '编辑客户' : '新增客户',
      subtitle: '',
      tab: 'more',
      back: isEdit ? '#/customers/' + customer.id : '#/customers',
      noTabbar: true,
      html: html,
      actions: '<button type="button" class="btn btn-sm btn-primary" id="customer-save-top">保存</button>'
    });


    const usualContainer = document.getElementById('usual-items');
    const usualEmpty = document.getElementById('usual-empty');

    function productOptions(selectedId) {
      return state.products.map(function (product) {
        return '<option value="' + escAttr(product.id) + '" ' + (product.id === selectedId ? 'selected' : '') + '>' + esc(product.name) + (product.archived ? '（已停用）' : '') + '</option>';
      }).join('');
    }

    function usualRowHtml(item) {
      const row = item || { productId: '', qty: 1 };
      return '<div class="card card-tight mb-8" data-usual-row>' +
        '<div class="form-grid" style="grid-template-columns:1.6fr .6fr;">' +
        '<div class="field"><label>品种</label><select class="select" data-usual-product>' + productOptions(row.productId) + '</select></div>' +
        '<div class="field"><label>数量</label><input class="input" data-usual-qty type="text" inputmode="numeric" value="' + escAttr(row.qty) + '"></div>' +
        '</div>' +
        '<div class="row" style="justify-content:flex-end;"><button type="button" class="mini-btn danger" data-remove-usual>删除</button></div>' +
        '</div>';
    }

    function renderUsualRows(items) {
      if (!items.length) {
        usualContainer.innerHTML = '';
        usualEmpty.classList.remove('hidden');
        return;
      }
      usualEmpty.classList.add('hidden');
      usualContainer.innerHTML = items.map(usualRowHtml).join('');
      $$('[data-remove-usual]', usualContainer).forEach(function (button) {
        button.addEventListener('click', function () {
          button.closest('[data-usual-row]').remove();
          if (!$$('[data-usual-row]', usualContainer).length) usualEmpty.classList.remove('hidden');
        });
      });
    }

    renderUsualRows(usualItems);

    document.getElementById('add-usual').addEventListener('click', function () {
      if (!state.products.length) {
        toast('先添加品种');
        navigate('#/products/new');
        return;
      }
      const div = document.createElement('div');
      div.innerHTML = usualRowHtml({ productId: state.products[0].id, qty: 1, unit: '件' });
      const row = div.firstElementChild;
      usualContainer.appendChild(row);
      usualEmpty.classList.add('hidden');
      $('[data-remove-usual]', row).addEventListener('click', function () {
        row.remove();
        if (!$$('[data-usual-row]', usualContainer).length) usualEmpty.classList.remove('hidden');
      });
      const qty = $('[data-usual-qty]', row);
      if (qty) qty.focus();
    });

    async function saveCustomerForm() {
      const name = document.getElementById('customer-name').value.trim();
      if (!name) {
        toast('请填客户名称');
        document.getElementById('customer-name').focus();
        return;
      }
      const areaId = document.getElementById('customer-area').value;
      if (!areaId) {
        toast('请选择片区');
        return;
      }
      const phone = document.getElementById('customer-phone').value.trim();
      const phoneDigits = phone.replace(/\D/g, '');
      const nameKey = name.toLowerCase();
      const duplicates = state.customers.filter(function (item) {
        if (customer && item.id === customer.id) return false;
        const sameName = String(item.name || '').trim().toLowerCase() === nameKey;
        const itemPhone = String(item.phone || '').replace(/\D/g, '');
        const samePhone = phoneDigits && itemPhone && itemPhone === phoneDigits;
        return sameName || samePhone;
      });
      if (duplicates.length) {
        const list = duplicates.slice(0, 3).map(function (item) {
          return '· ' + esc(item.name) + (item.archived ? '（已停用）' : '') +
            ' · ' + esc(areaName(item.areaId)) + (item.phone ? ' · ' + esc(item.phone) : '');
        }).join('<br>');
        const actions = [
          { label: '取消', value: 'cancel' },
          { label: '继续保存', value: 'save', primary: true }
        ];
        if (duplicates.length === 1) {
          actions.splice(1, 0, { label: '打开已有客户', value: 'open' });
        }
        const choice = await dialog({
          title: '可能有重复客户',
          messageHtml: '已有相似客户：<br>' + list + '<br><br>确认不是同一个人，可以继续保存。',
          actions: actions
        });
        if (choice === 'open') {
          navigate('#/customers/' + duplicates[0].id, { replace: true });
          return;
        }
        if (choice !== 'save') return;
      }
      const usual = [];
      const seen = new Set();
      $$('[data-usual-row]', usualContainer).forEach(function (row) {
        const productId = $('[data-usual-product]', row).value;
        const qty = C.parseIntSafe($('[data-usual-qty]', row).value, 0);
        const product = productById(productId);
        if (!productId || !product || qty <= 0) return;
        const unit = C.normalizeUnit(product.defaultUnit);
        if (seen.has(productId)) {
          const existing = usual.find(function (item) { return item.productId === productId; });
          if (existing) existing.qty += qty;
          return;
        }
        seen.add(productId);
        usual.push({ productId: productId, qty: qty, unit: unit });
      });

      const now = C.nowISO();
      const fields = {
        name: name,
        phone: phone,
        wechatName: document.getElementById('customer-wechat').value.trim(),
        address: document.getElementById('customer-address').value.trim(),
        areaId: areaId,
        industry: document.getElementById('customer-industry').value,
        dropPoint: document.getElementById('customer-drop').value.trim(),
        recycle: document.getElementById('customer-recycle').value,
        recycleNote: document.getElementById('customer-recycle-note').value.trim(),
        cash: document.getElementById('customer-cash').checked,
        needsPaperNote: document.getElementById('customer-paper-note').checked,
        usualItems: usual,
        note: document.getElementById('customer-note').value.trim(),
        archived: customer ? !!customer.archived : false,
        updatedAt: now
      };
      const record = customer
        ? Object.assign({}, customer, fields)
        : Object.assign({ id: C.uid(), createdAt: now }, fields);

      try {
        await DB.saveCustomer(record);
        await refreshBaseData();
        toast(isEdit ? '客户已保存' : '客户已添加');
        returnTo('#/customers');
      } catch (err) {
        toast('保存失败：' + errorText(err));
      }
    }

    document.getElementById('customer-form').addEventListener('submit', function (event) {
      event.preventDefault();
      saveCustomerForm();
    });
    ['customer-save-top'].forEach(function (id) {
      const button = document.getElementById(id);
      if (button) {
        button.addEventListener('click', function (event) {
          event.preventDefault();
          saveCustomerForm();
        });
      }
    });
  }

  /* ---------------- 客户详情 ---------------- */

  function lineFilledWeightText(line) {
    if (line.pricingType !== 'weight') return '';
    const values = normalizeWeights(line.weights, line.qty, line.unit).filter(function (value) { return value !== null; });
    return values.length ? values.map(function (value) { return formatWeight(value) + ' 斤'; }).join(' · ') : '';
  }

  async function renderCustomerHistory(customerId) {
    const token = ++state.renderToken;
    const customer = customerById(customerId);
    if (!customer) {
      toast('客户不存在');
      navigate('#/customers', { replace: true });
      return;
    }
    let orders = [];
    let lines = [];
    try {
      orders = await DB.getOrdersByCustomer(customerId);
      if (orders.length) {
        lines = await DB.getOrderLinesForOrders(orders.map(function (order) { return order.id; }));
      }
    } catch (err) {
      toast('读取历史订单失败：' + errorText(err));
    }
    if (token !== state.renderToken) return;
    orders.sort(function (a, b) {
      return String(b.deliveryDate || '').localeCompare(String(a.deliveryDate || '')) ||
        (C.tripNoOf(b) - C.tripNoOf(a));
    });
    const linesByOrder = new Map();
    lines.forEach(function (line) {
      if (!linesByOrder.has(line.orderId)) linesByOrder.set(line.orderId, []);
      linesByOrder.get(line.orderId).push(line);
    });
    const months = new Map();
    orders.forEach(function (order) {
      const date = String(order.deliveryDate || '');
      const key = date.slice(0, 7) || '未知月份';
      if (!months.has(key)) months.set(key, []);
      months.get(key).push(order);
    });
    const monthHtml = Array.from(months.entries()).map(function (entry) {
      const key = entry[0];
      const monthLabel = key.indexOf('-') > 0
        ? key.slice(0, 4) + '年' + Number(key.slice(5, 7)) + '月'
        : '未知月份';
      const rows = entry[1].map(function (order) {
        const area = areaById(order.areaId) || fallbackArea();
        const orderLines = linesByOrder.get(order.id) || [];
        const linesHtml = orderLines.length
          ? orderLines.map(function (line) {
            const qtyText = lineQtyText(line);
            if (line.pricingType === 'weight') {
              const weightText = lineFilledWeightText(line);
              return '<div class="history-line">' + esc(qtyText) + (weightText ? '：' + esc(weightText) : '') + '</div>';
            }
            return '<div class="history-line">' + esc(qtyText) + '（一口价）</div>';
          }).join('')
          : '<div class="history-line">' + esc(order.summary || '没有明细') + '</div>';
        return '<div class="history-row">' +
          '<div class="history-top"><span class="history-date">' + esc(C.formatDateCN(order.deliveryDate)) + ' · ' + esc(tripLabel(C.tripNoOf(order))) + ' · ' + esc(area.name) + '</span>' +
          '<strong>' + numberText(order.totalPieces) + ' 件</strong></div>' +
          '<div class="history-lines">' + linesHtml + '</div>' +
          (C.orderHasAmount(order) ? '<div class="history-amount">现金 ' + money(order.totalAmount) + '</div>' : '') +
          '</div>';
      }).join('');
      return '<div class="section"><div class="section-head"><h2>' + esc(monthLabel) + '</h2></div>' +
        '<div class="list-card" style="padding:0 14px;">' + rows + '</div></div>';
    }).join('');
    const html = '<div class="card"><div class="order-title">' + nameWithWechat(customer.name, customer.wechatName) + '</div>' +
      '<div class="small muted mt-4">共 ' + orders.length + ' 单 · 只读历史，不能修改</div></div>' +
      (monthHtml || '<div class="empty"><div class="empty-icon">' + icon('box') + '</div><h3>还没有历史订单</h3></div>');
    setScreen({
      title: '历史订单',
      subtitle: '',
      tab: 'more',
      back: '#/customers/' + customer.id,
      html: html
    });
  }

  async function renderCustomerDetail(customerId) {
    const token = ++state.renderToken;
    const customer = customerById(customerId);
    if (!customer) {
      toast('客户不存在');
      navigate('#/customers', { replace: true });
      return;
    }
    let orders = [];
    try {
      orders = await DB.getOrdersByCustomer(customerId);
    } catch (err) {
      toast('读取客户数据失败：' + errorText(err));
    }
    if (token !== state.renderToken) return;

    orders.sort(function (a, b) {
      return String(b.deliveryDate || '').localeCompare(String(a.deliveryDate || ''));
    });
    const totalOrders = orders.length;
    const totalPieces = C.round2(C.sumBy(orders, function (o) { return o.totalPieces; }));
    const totalAmount = C.round2(C.sumBy(orders, function (o) { return C.orderAmount(o); }));
    const area = areaById(customer.areaId) || fallbackArea();
    const cash = C.isCash(customer);
    const recycle = C.recycleDisplay(customer.recycle);
    const paperChip = customer.needsPaperNote ? ' <span class="chip chip-orange">送货单</span>' : '';

    const usualHtml = (customer.usualItems || []).map(function (item) {
      const product = productById(item.productId);
      return '<span class="chip chip-outline">' + esc(product ? product.name : '已删除品种') + '</span>';
    }).join('');

    const recentOrders = orders.slice(0, 10).map(function (order) {
      return '<button type="button" class="list-row" data-nav="#/order/' + escAttr(order.id) + '">' +
        '<span class="main"><span class="title">' + esc(C.formatDateCN(order.deliveryDate)) + ' · ' + numberText(order.totalPieces) + ' 件</span>' +
        '<span class="sub">' + esc(order.summary || '') + '</span></span>' +
        '<span class="row">' + (C.orderHasAmount(order) ? '<strong>' + money(order.totalAmount) + '</strong>' : '') + '<span class="chev">' + icon('chev') + '</span></span>' +
        '</button>';
    }).join('');

    const phoneRow = customer.phone
      ? '<a class="btn btn-secondary btn-sm" href="tel:' + escAttr(customer.phone) + '">' + icon('phone') + ' 打电话</a>'
      : '';
    const mapRow = customer.address
      ? '<a class="btn btn-secondary btn-sm" target="_blank" rel="noopener" href="https://maps.apple.com/?q=' + encodeURIComponent(customer.address) + '">' + icon('map') + ' 地图</a>'
      : '';

    const html =
      '<div class="card card-area" style="' + areaStyle(area) + '">' +
      '<div class="between"><div><div class="order-title">' + nameWithWechat(customer.name, customer.wechatName) + (cash ? ' <span class="chip chip-outline">￥</span>' : '') + paperChip + (customer.archived ? ' <span class="chip chip-gray">已停用</span>' : '') + '</div>' +
      '<div class="order-sub">' + esc(area.name) + ' · ' + esc(customer.industry || '未填行业') + '</div></div>' +
      '<span class="avatar" style="' + areaStyle(area) + '">' + esc(initialOf(customer.name)) + '</span></div>' +
      ((phoneRow || mapRow) ? '<div class="row mt-12" style="flex-wrap:wrap;">' + phoneRow + mapRow + '</div>' : '') +
      '<div class="divider"></div>' +
      '<div class="small muted" style="line-height:1.8;">' +
      (customer.needsPaperNote ? '需要纸质送货单<br>' : '') +
      '放货点：' + esc(customer.dropPoint || '未填') + '<br>' +
      '回收：' + esc(recycle ? recycle.compact : '不收') + (customer.recycleNote ? '（' + esc(customer.recycleNote) + '）' : '') + '<br>' +
      (customer.note ? '备注：' + esc(customer.note) : '') +
      '</div></div>' +
      '<div class="summary-grid mt-12">' +
      '<div class="summary-card"><div class="summary-value">' + totalOrders + '</div><div class="summary-label">累计订单</div></div>' +
      '<div class="summary-card"><div class="summary-value">' + numberText(totalPieces) + '</div><div class="summary-label">累计件数</div></div>' +
      '<div class="summary-card"><div class="summary-value" style="font-size:17px;">' + money(totalAmount) + '</div><div class="summary-label">累计金额</div></div>' +
      '</div>' +
      '<div class="section"><div class="section-head"><h2>常订品种</h2></div><div class="chips">' + (usualHtml || '<span class="small muted">未设置</span>') + '</div></div>' +
      '<div class="section"><div class="section-head"><h2>最近订单</h2>' + (totalOrders ? '<button type="button" class="btn btn-sm btn-secondary" data-nav="#/customers/' + escAttr(customer.id) + '/orders">历史订单（' + totalOrders + ' 单）</button>' : '') + '</div><div class="list-card" style="padding:0 14px;">' + (recentOrders || '<div class="empty" style="padding:24px 0;"><p>还没有订单</p></div>') + '</div></div>' +
      '<div class="section"><button type="button" class="btn btn-secondary btn-block" data-nav="#/customers/' + escAttr(customer.id) + '/edit">编辑客户</button>' +
      '<button type="button" class="btn ' + (customer.archived ? 'btn-secondary' : 'btn-danger') + ' btn-block mt-8" id="toggle-archive">' + (customer.archived ? '恢复启用' : '停用客户') + '</button>' +
      '<button type="button" class="btn btn-danger btn-block mt-8" id="delete-customer">删除客户</button></div>';

    setScreen({
      title: '客户详情',
      subtitle: '',
      tab: 'more',
      back: '#/customers',
      html: html
    });

    document.getElementById('toggle-archive').addEventListener('click', async function () {
      const next = !customer.archived;
      const ok = await confirmDialog(
        next ? '停用这个客户？' : '恢复这个客户？',
        next ? '停用后录单选客户时不再显示，历史订单保留。' : '恢复后录单可以重新选到这个客户。',
        { confirmText: next ? '停用' : '恢复', danger: next }
      );
      if (!ok) return;
      customer.archived = next;
      customer.updatedAt = C.nowISO();
      try {
        await DB.saveCustomer(customer);
        await refreshBaseData();
        renderCustomerDetail(customer.id);
        toast(next ? '客户已停用' : '客户已恢复');
      } catch (err) {
        toast('操作失败：' + errorText(err));
      }
    });

    document.getElementById('delete-customer').addEventListener('click', async function () {
      let customerOrders = [];
      try {
        customerOrders = await DB.getOrdersByCustomer(customer.id);
      } catch (err) {
        toast('读取订单失败：' + errorText(err));
        return;
      }
      if (customerOrders.length) {
        const choice = await dialog({
          title: '不能直接删除',
          message: '这个客户有 ' + customerOrders.length + ' 张历史订单。删除后订单会找不到客户，建议停用；停用后历史订单保留。',
          actions: [
            { label: '取消', value: 'cancel' },
            { label: '停用客户', value: 'archive', primary: true }
          ]
        });
        if (choice !== 'archive') return;
        customer.archived = true;
        customer.updatedAt = C.nowISO();
        try {
          await DB.saveCustomer(customer);
          await refreshBaseData();
          renderCustomerDetail(customer.id);
          toast('客户已停用');
        } catch (err) {
          toast('操作失败：' + errorText(err));
        }
        return;
      }
      const ok = await confirmDialog('删除这个客户？', '删除后不能恢复；客户没有历史订单。', { confirmText: '删除', danger: true });
      if (!ok) return;
      try {
        await DB.deleteCustomer(customer.id);
        await refreshBaseData();
        toast('客户已删除');
        returnTo('#/customers');
      } catch (err) {
        toast('删除失败：' + errorText(err));
      }
    });

  }

  /* ---------------- 品种 ---------------- */

  function renderProducts() {
    const all = state.products.slice().sort(function (a, b) {
      const aa = a.archived ? 1 : 0;
      const bb = b.archived ? 1 : 0;
      if (aa !== bb) return aa - bb;
      return String(a.name || '').localeCompare(String(b.name || ''), 'zh-CN');
    });

    const rows = all.map(function (product) {
      const pricingLabel = product.pricingType === 'weight' ? '按重量' : '一口价';
      const subline = ['单位：' + (product.defaultUnit || '件'), pricingLabel, product.note || ''].filter(Boolean).join(' · ');
      return '<button type="button" class="list-row" data-nav="#/products/' + escAttr(product.id) + '">' +
        '<span class="avatar" style="--area:#1e3a8a;--area-bg:#eff6ff;">' + icon('tag') + '</span>' +
        '<span class="main"><span class="title">' + esc(product.name) + (product.archived ? ' <span class="chip chip-gray">已停用</span>' : '') + '</span>' +
        '<span class="sub">' + esc(subline) + '</span></span>' +
        '<span class="chev">' + icon('chev') + '</span></button>';
    }).join('');

    const html =
      '<div class="list-card" style="padding:0 14px;">' + (rows || '<div class="empty" style="padding:28px 0;"><div class="empty-icon">' + icon('tag') + '</div><h3>还没有品种</h3><p>先添加 6–10 个常卖品种。</p></div>') + '</div>';

    setScreen({
      title: '品种',
      tab: 'more',
      back: '#/more',
      html: html,
      actions: '<button type="button" class="btn btn-sm btn-primary" data-nav="#/products/new">新增</button>'
    });
  }

  async function renderProductForm(productId) {
    const token = ++state.renderToken;
    const product = productId ? productById(productId) : null;
    if (productId && !product) {
      toast('品种不存在');
      navigate('#/products', { replace: true });
      return;
    }
    if (token !== state.renderToken) return;

    const isEdit = !!product;
    const defaultUnit = product ? (product.defaultUnit || '件') : '件';
    const pricingType = product && product.pricingType === 'weight' ? 'weight' : 'fixed';

    const html =
      '<form id="product-form" novalidate>' +
      '<div class="field"><label for="product-name">品种名称 *</label><input class="input" id="product-name" type="text" value="' + escAttr(product ? product.name : '') + '" placeholder="例如：白蛋、绿蛋" autocomplete="off"></div>' +
      '<div class="field"><label>单位（固定）</label><div class="segmented" id="product-default-unit">' +
      '<button type="button" data-unit="件" class="' + (defaultUnit === '件' ? 'active' : '') + '">件（整箱）</button>' +
      '<button type="button" data-unit="盘" class="' + (defaultUnit === '盘' ? 'active' : '') + '">盘（散装）</button>' +
      '</div><div class="help">一个品种只用一个单位，录单不能切换；同一品种要按件和盘卖，请建两个品种（如“白蛋-件”“白蛋-盘”）。</div></div>' +
      '<div class="field"><label>计价方式</label><div class="segmented" id="product-pricing">' +
      '<button type="button" data-pricing="weight" class="' + (pricingType === 'weight' ? 'active' : '') + '">按重量（逐件称重）</button>' +
      '<button type="button" data-pricing="fixed" class="' + (pricingType === 'fixed' ? 'active' : '') + '">一口价</button>' +
      '</div><div class="help">按重量：装车时每件录斤数；一口价：不称重。两种都不需要单价。</div></div>' +
      '<div class="field"><label for="product-note">备注</label><input class="input" id="product-note" type="text" value="' + escAttr(product ? product.note : '') + '" placeholder="规格等，选填"></div>' +
      '<label class="checkline mb-16"><input type="checkbox" id="product-archived" ' + (product && product.archived ? 'checked' : '') + '> 停用这个品种（历史订单保留，录单不再显示）</label>' +
      '</form>';

    setScreen({
      title: isEdit ? '编辑品种' : '新增品种',
      subtitle: '',
      tab: 'more',
      back: '#/products',
      noTabbar: true,
      html: html,
      actions: '<button type="button" class="btn btn-sm btn-primary" id="product-save-top">保存</button>'
    });

    let selectedUnit = defaultUnit;
    let selectedPricing = pricingType;
    $$('#product-default-unit [data-unit]').forEach(function (button) {
      button.addEventListener('click', function () {
        selectedUnit = button.getAttribute('data-unit');
        $$('#product-default-unit [data-unit]').forEach(function (b) { b.classList.toggle('active', b === button); });
      });
    });
    $$('#product-pricing [data-pricing]').forEach(function (button) {
      button.addEventListener('click', function () {
        selectedPricing = button.getAttribute('data-pricing') === 'weight' ? 'weight' : 'fixed';
        $$('#product-pricing [data-pricing]').forEach(function (b) { b.classList.toggle('active', b === button); });
      });
    });

    async function saveProductForm() {
      const name = document.getElementById('product-name').value.trim();
      if (!name) {
        toast('请填品种名称');
        document.getElementById('product-name').focus();
        return;
      }
      const duplicate = state.products.find(function (p) {
        return p.id !== (product ? product.id : '') && p.name === name;
      });
      if (duplicate) {
        toast('已经有同名品种：' + name);
        return;
      }
      const now = C.nowISO();
      const note = document.getElementById('product-note').value.trim();
      const archived = document.getElementById('product-archived').checked;
      const record = product
        ? Object.assign({}, product, {
          name: name,
          defaultUnit: selectedUnit,
          pricingType: selectedPricing,
          note: note,
          archived: archived,
          updatedAt: now
        })
        : {
          id: C.uid(),
          name: name,
          defaultUnit: selectedUnit,
          pricingType: selectedPricing,
          note: note,
          archived: archived,
          createdAt: now,
          updatedAt: now
        };
      try {
        await DB.saveProduct(record);
        await refreshBaseData();
        toast(isEdit ? '品种已保存' : '品种已添加');
        returnTo('#/products');
      } catch (err) {
        toast('保存失败：' + errorText(err));
      }
    }

    document.getElementById('product-form').addEventListener('submit', function (event) {
      event.preventDefault();
      saveProductForm();
    });
    ['product-save-top'].forEach(function (id) {
      const button = document.getElementById(id);
      if (button) {
        button.addEventListener('click', function (event) {
          event.preventDefault();
          saveProductForm();
        });
      }
    });
  }

  /* ---------------- 片区 ---------------- */

  function renderAreas() {
    const areas = C.sortAreas(state.areas);
    const rows = areas.map(function (area) {
      const count = state.customers.filter(function (c) { return c.areaId === area.id && !c.archived; }).length;
      return '<button type="button" class="list-row" data-nav="#/areas/' + escAttr(area.id) + '">' +
        '<span class="area-dot" style="' + areaStyle(area) + ';width:18px;height:18px;border-radius:6px;"></span>' +
        '<span class="main"><span class="title">' + esc(area.name) + '</span><span class="sub">排序 ' + esc(area.sortOrder) + ' · 默认' + tripLabel(areaDefaultTrip(area)) + ' · ' + count + ' 户</span></span>' +
        '<span class="chev">' + icon('chev') + '</span></button>';
    }).join('');

    const html =
      '<div class="banner blue"><div class="banner-main"><strong>片区决定默认趟次和颜色</strong>录单时按片区带出趟次；每趟内的送货顺序在装车页自由调整。片区暂不支持删除，避免客户丢失归属。</div></div>' +
      '<div class="list-card" style="padding:0 14px;">' + (rows || '<div class="empty" style="padding:28px 0;"><p>还没有片区</p></div>') + '</div>';

    setScreen({
      title: '片区管理',
      tab: 'more',
      back: '#/more',
      html: html,
      actions: '<button type="button" class="btn btn-sm btn-primary" data-nav="#/areas/new">新增</button>'
    });
  }

  function renderAreaForm(areaId) {
    const area = areaId ? areaById(areaId) : null;
    if (areaId && !area) {
      toast('片区不存在');
      navigate('#/areas', { replace: true });
      return;
    }
    const isEdit = !!area;
    const selectedColor = area ? area.color : AREA_COLORS[0].color;
    const selectedBg = area ? area.bg : AREA_COLORS[0].bg;
    const maxSort = state.areas.reduce(function (max, item) { return Math.max(max, Number(item.sortOrder) || 0); }, 0);

    const swatches = AREA_COLORS.map(function (item) {
      const selected = item.color === selectedColor;
      return '<button type="button" class="color-swatch ' + (selected ? 'selected' : '') + '" data-color="' + escAttr(item.color) + '" data-bg="' + escAttr(item.bg) + '" style="background:' + escAttr(item.color) + ';" aria-label="' + escAttr(item.name) + '"></button>';
    }).join('');

    const html =
      '<form id="area-form" novalidate>' +
      '<div class="field"><label for="area-name">片区名称 *</label><input class="input" id="area-name" type="text" value="' + escAttr(area ? area.name : '') + '" placeholder="例如：东片、西片、城北"></div>' +
      '<div class="field"><label>颜色</label><div class="color-swatches" id="area-colors">' + swatches + '</div><input type="hidden" id="area-color" value="' + escAttr(selectedColor) + '"><input type="hidden" id="area-bg" value="' + escAttr(selectedBg) + '"></div>' +
      '<div class="field"><label for="area-sort">排序号</label><input class="input" id="area-sort" type="text" inputmode="numeric" value="' + escAttr(area ? area.sortOrder : maxSort + 10) + '"><div class="help">数字越小越靠前；建议用 10、20、30 留空档。</div></div>' +
      '<div class="field"><label for="area-trip">默认第几趟</label><input class="input" id="area-trip" type="text" inputmode="numeric" value="' + escAttr(areaDefaultTrip(area)) + '"><div class="help">录单时自动带出这个趟次；临时加到别的趟，可以在录单页改。</div></div>' +
      '</form>';

    setScreen({
      title: isEdit ? '编辑片区' : '新增片区',
      tab: 'more',
      back: '#/areas',
      noTabbar: true,
      html: html,
      actions: '<button type="button" class="btn btn-sm btn-primary" id="area-save-top">保存</button>'
    });

    $$('#area-colors .color-swatch').forEach(function (button) {
      button.addEventListener('click', function () {
        $$('#area-colors .color-swatch').forEach(function (b) { b.classList.toggle('selected', b === button); });
        document.getElementById('area-color').value = button.getAttribute('data-color');
        document.getElementById('area-bg').value = button.getAttribute('data-bg');
      });
    });

    async function saveAreaForm() {
      const name = document.getElementById('area-name').value.trim();
      if (!name) {
        toast('请填片区名称');
        return;
      }
      const duplicate = state.areas.find(function (a) {
        return a.id !== (area ? area.id : '') && a.name === name;
      });
      if (duplicate) {
        toast('已经有同名片区');
        return;
      }
      const sortValue = C.parseIntSafe(document.getElementById('area-sort').value, 0);
      const defaultTripNo = C.parseIntSafe(document.getElementById('area-trip').value, 1);
      if (!(defaultTripNo >= 1)) {
        toast('默认趟次必须是 1 或更大的整数');
        return;
      }
      const record = {
        id: area ? area.id : C.uid(),
        name: name,
        color: document.getElementById('area-color').value,
        bg: document.getElementById('area-bg').value,
        sortOrder: sortValue || 0,
        defaultTripNo: defaultTripNo,
        createdAt: area ? area.createdAt : C.nowISO(),
        updatedAt: C.nowISO()
      };
      try {
        await DB.saveArea(record);
        await refreshBaseData();
        toast(isEdit ? '片区已保存' : '片区已添加');
        returnTo('#/areas');
      } catch (err) {
        toast('保存失败：' + errorText(err));
      }
    }

    document.getElementById('area-form').addEventListener('submit', function (event) {
      event.preventDefault();
      saveAreaForm();
    });
    ['area-save-top'].forEach(function (id) {
      const button = document.getElementById(id);
      if (button) button.addEventListener('click', function (event) { event.preventDefault(); saveAreaForm(); });
    });
  }

  /* ---------------- 录单 ---------------- */

  function newEditorState() {
    return {
      mode: 'new',
      orderId: null,
      customerId: null,
      customer: null,
      areaId: null,
      tripNo: 1,
      tripMax: 0,
      deliveryDate: C.todayLocal(),
      note: '',
      lines: [],
      original: null,
      originalLines: [],
      lastOrderLines: null,
      loadedDraft: false,
      dirty: false,
      saving: false,
      saved: false
    };
  }

  function normalizeTripNo(value, fallback) {
    const n = Math.floor(Number(value));
    return Number.isFinite(n) && n > 0 ? n : fallback;
  }

  function editorTripOptions(editor) {
    const max = Math.max(0, Number(editor.tripMax) || 0);
    const current = normalizeTripNo(editor.tripNo, 1);
    const top = Math.max(max + 1, current);
    const options = [];
    for (let i = 1; i <= top; i++) options.push(i);
    return options;
  }

  /* 新建订单默认趟次：跳过已全部送完的趟；片区默认更高时以片区为准 */
  function nextOpenTripNo(orders, fallback) {
    const trips = C.tripNumbersOf(orders || []);
    let next = 0;
    for (const no of trips) {
      const list = (orders || []).filter(function (o) { return C.tripNoOf(o) === no; });
      if (!list.length) continue;
      if (!list.every(function (o) { return o.delivered; })) {
        next = no;
        break;
      }
    }
    if (!next) next = trips.length ? trips[trips.length - 1] + 1 : 0;
    return Math.max(normalizeTripNo(fallback, 1), next || 1);
  }

  function readDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return null;
      const draft = JSON.parse(raw);
      if (!draft || draft.version !== 3 || !draft.customerId || !Array.isArray(draft.lines)) return null;
      return draft;
    } catch (err) {
      return null;
    }
  }

  function saveDraftNow() {
    const editor = state.orderEditor;
    if (!editor || editor.mode !== 'new' || !editor.customerId || editor.saving || editor.saved) return;
    if (!editor.lines.length && !editor.note.trim()) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({
        version: 3,
        customerId: editor.customerId,
        areaId: editor.areaId || null,
        tripNo: editor.tripNo || 1,
        deliveryDate: editor.deliveryDate,
        note: editor.note,
        lines: editor.lines.map(function (line) {
          return {
            id: line.id,
            productId: line.productId,
            productName: line.productName,
            qty: line.qty,
            unit: line.unit,
            pricingType: line.pricingType || 'fixed',
            weights: line.weights || []
          };
        }),
        savedAt: C.nowISO()
      }));
      editor.dirty = false;
    } catch (err) {
      /* 本地草稿失败不阻塞录单 */
    }
  }

  function saveDraftSoon() {
    clearTimeout(draftSaveTimer);
    draftSaveTimer = setTimeout(saveDraftNow, 400);
  }

  function clearDraft() {
    clearTimeout(draftSaveTimer);
    draftSaveTimer = null;
    try {
      localStorage.removeItem(DRAFT_KEY);
      localStorage.removeItem('egg_draft_v1');
      localStorage.removeItem('egg_draft_v2');
    } catch (err) { /* ignore */ }
    if (state.orderEditor) state.orderEditor.loadedDraft = false;
  }

  function rememberCustomer(customerId) {
    let ids = [];
    try { ids = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch (err) { ids = []; }
    ids = [customerId].concat(ids.filter(function (id) { return id !== customerId; })).slice(0, 8);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(ids)); } catch (err) { /* ignore */ }
  }

  function recentCustomerIds() {
    try {
      const ids = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      return Array.isArray(ids) ? ids : [];
    } catch (err) {
      return [];
    }
  }

  function linePiecesText(line) {
    if (line.unit === '盘') return '计 1 件 · ' + numberText(line.qty) + '盘';
    return '计 ' + numberText(line.pieces) + ' 件';
  }

  function weightCountForLine(qty, unit) {
    if (C.normalizeUnit(unit) === '盘') return 1;
    return Math.max(1, Math.floor(Number(qty) || 1));
  }

  function normalizeWeights(weights, qty, unit) {
    const source = Array.isArray(weights) ? weights : [];
    if (C.normalizeUnit(unit) === '盘') {
      const values = source.map(function (value) { return Number(value); }).filter(function (value) {
        return Number.isFinite(value) && value > 0;
      });
      if (!values.length) return [null];
      const total = values.reduce(function (sum, value) { return sum + value; }, 0);
      return [Math.round(total * 10) / 10];
    }
    const count = Math.max(1, Math.floor(Number(qty) || 1));
    const result = [];
    for (let i = 0; i < count; i += 1) {
      const value = source[i];
      result.push(value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value)) && Number(value) > 0
        ? Math.round(Number(value) * 10) / 10
        : null);
    }
    return result;
  }

  function summarizeLines(lines, fallbackPieces) {
    let boxes = 0;
    let trays = 0;
    (lines || []).forEach(function (line) {
      const qty = Number(line.qty) || 0;
      if (C.normalizeUnit(line.unit) === '盘') trays += qty;
      else boxes += qty;
    });
    if (!lines || !lines.length) boxes = Number(fallbackPieces) || 0;
    return { boxes: C.round2(boxes), trays: C.round2(trays) };
  }

  function lineQtyText(line) {
    return line.productName + ' ' + numberText(line.qty) + ' ' + line.unit;
  }

  function formatWeight(value) {
    return Number(value).toFixed(1);
  }

  function lineWeightText(line) {
    if (line.pricingType !== 'weight') return '';
    const values = normalizeWeights(line.weights, line.qty, line.unit).filter(function (value) { return value !== null; });
    return values.length ? values.map(function (value) { return formatWeight(value) + ' 斤'; }).join(' · ') : '未称';
  }

  function groupCustomerLines(route, linesByOrder) {
    const groups = new Map();
    (route || []).forEach(function (order) {
      const key = order.customerId || order.id;
      if (!groups.has(key)) {
        groups.set(key, { order: order, lines: [] });
      }
      const group = groups.get(key);
      (linesByOrder.get(order.id) || []).forEach(function (line) {
        const lineKey = (line.productId || line.productName) + '|' + C.normalizeUnit(line.unit);
        let existing = group.lines.find(function (item) { return item.__key === lineKey; });
        if (!existing) {
          existing = Object.assign({}, line, { qty: 0, weights: [], __key: lineKey });
          group.lines.push(existing);
        }
        existing.qty += Number(line.qty) || 0;
        existing.weights = (existing.weights || []).concat(normalizeWeights(line.weights, line.qty, line.unit));
      });
    });
    return Array.from(groups.values()).map(function (group) {
      group.lines.forEach(function (line) {
        line.weights = normalizeWeights(line.weights, line.qty, line.unit);
        delete line.__key;
      });
      return group;
    });
  }

  function isSaltEggName(name) {
    const text = String(name || '');
    return text.indexOf('盐蛋') >= 0 || text.indexOf('皮蛋') >= 0;
  }

  function saltEggSummaryGroups(route, linesByOrder) {
    const map = new Map();
    (route || []).forEach(function (order) {
      (linesByOrder.get(order.id) || []).forEach(function (line) {
        if (!isSaltEggName(line.productName)) return;
        const key = line.productId || ('name:' + String(line.productName || ''));
        if (!map.has(key)) {
          map.set(key, { key: key, name: line.productName || '', unit: C.normalizeUnit(line.unit), total: 0, customers: new Map() });
        }
        const group = map.get(key);
        const qty = Number(line.qty) || 0;
        group.total += qty;
        const customerKey = order.customerId || order.id;
        if (!group.customers.has(customerKey)) group.customers.set(customerKey, { name: order.customerName || '未命名客户', qty: 0 });
        group.customers.get(customerKey).qty += qty;
      });
    });
    return Array.from(map.values()).map(function (group) {
      return {
        name: group.name,
        unit: group.unit,
        total: C.round2(group.total),
        customers: Array.from(group.customers.values()).map(function (customer) {
          return { name: customer.name, qty: C.round2(customer.qty) };
        })
      };
    }).sort(function (a, b) {
      if (b.total !== a.total) return b.total - a.total;
      return String(a.name || '').localeCompare(String(b.name || ''), 'zh-CN');
    });
  }

  function traySummaryGroups(route, linesByOrder) {
    const map = new Map();
    (route || []).forEach(function (order) {
      (linesByOrder.get(order.id) || []).forEach(function (line) {
        if (C.normalizeUnit(line.unit) !== '盘') return;
        if (isSaltEggName(line.productName)) return;
        const key = line.productId || ('name:' + String(line.productName || ''));
        if (!map.has(key)) map.set(key, { key: key, name: line.productName || '散盘', total: 0, customers: new Map() });
        const group = map.get(key);
        const qty = Number(line.qty) || 0;
        group.total += qty;
        const customerKey = order.customerId || order.id;
        if (!group.customers.has(customerKey)) {
          group.customers.set(customerKey, { name: order.customerName || '未命名客户', qty: 0, orderId: order.id, lineId: line.id });
        }
        group.customers.get(customerKey).qty += qty;
      });
    });
    return Array.from(map.values()).map(function (group) {
      return {
        name: group.name,
        total: C.round2(group.total),
        customers: Array.from(group.customers.values()).map(function (customer) {
          return { name: customer.name, qty: C.round2(customer.qty), orderId: customer.orderId, lineId: customer.lineId };
        })
      };
    }).sort(function (a, b) {
      if (b.total !== a.total) return b.total - a.total;
      return String(a.name || '').localeCompare(String(b.name || ''), 'zh-CN');
    });
  }

  function paperNoteCustomers(orders) {
    const seen = new Set();
    const names = [];
    (orders || []).forEach(function (order) {
      if (!order.needsPaperNote) return;
      const key = order.customerId || order.id;
      if (seen.has(key)) return;
      seen.add(key);
      names.push(order.customerName || '未命名客户');
    });
    return names;
  }

  function makeLine(product, qty) {
    const unit = C.normalizeUnit(product.defaultUnit);
    const pricingType = product.pricingType === 'weight' ? 'weight' : 'fixed';
    return {
      id: C.uid(),
      productId: product.id,
      productName: product.name,
      qty: Number(qty) || 1,
      unit: unit,
      pricingType: pricingType,
      weights: pricingType === 'weight' ? normalizeWeights([], qty, unit) : [],
      pieces: C.piecesForLine(qty, unit),
      createdAt: C.nowISO()
    };
  }

  function normalizeEditorLines(lines) {
    const result = [];
    (lines || []).forEach(function (line) {
      const product = productById(line.productId);
      if (!product) return;
      const unit = C.normalizeUnit(line.unit || product.defaultUnit);
      const qty = Math.max(1, Number(line.qty) || 1);
      const pricingType = line.pricingType === 'weight' ? 'weight' : 'fixed';
      const resultLine = {
        id: line.id || C.uid(),
        productId: product.id,
        productName: line.productName || product.name,
        qty: qty,
        unit: unit,
        pricingType: pricingType,
        pieces: C.piecesForLine(qty, unit),
        createdAt: line.createdAt || C.nowISO()
      };
      if (pricingType === 'weight' || Array.isArray(line.weights)) {
        resultLine.weights = normalizeWeights(line.weights, qty, line.unit || unit);
      }
      /* 旧数据字段保留，不在界面显示 */
      if (line.amount !== undefined) resultLine.amount = line.amount;
      if (line.price !== undefined) resultLine.price = line.price;
      result.push(resultLine);
    });
    return result;
  }

  function renderLockedOrderScreen(order, customer) {
    const date = order.deliveryDate;
    const tripNo = C.tripNoOf(order);
    setScreen({
      title: '订单已锁定',
      subtitle: customer.name,
      tab: 'today',
      back: '#/today',
      noTabbar: true,
      html: '<div class="banner"><div class="banner-main"><strong>本趟已发车 · 已锁定</strong>这张订单不能直接修改。需要临时改，先解锁本趟；改完后回装车页点“发车”重新锁定。</div></div>' +
        '<button type="button" class="btn btn-primary btn-block mt-16" id="unlock-order-edit">解锁并编辑</button>' +
        '<button type="button" class="btn btn-secondary btn-block mt-8" data-nav="#/today">返回今日</button>'
    });
    const button = document.getElementById('unlock-order-edit');
    if (button) {
      button.addEventListener('click', async function () {
        const ok = await unlockTrip(date, tripNo);
        if (ok) await renderOrderEditor(order.id);
      });
    }
  }

  async function renderOrderEditor(orderId, params) {
    const token = ++state.renderToken;
    const fresh = params && params.get('fresh') === '1';

    if (orderId) {
      let order;
      let lines;
      let dayOrders;
      try {
        order = await DB.getOrder(orderId);
        if (!order) {
          toast('订单不存在');
          navigate('#/today', { replace: true });
          return;
        }
        lines = await DB.getOrderLines(orderId);
        dayOrders = await DB.getOrdersByDate(order.deliveryDate || C.todayLocal());
      } catch (err) {
        toast('读取订单失败：' + errorText(err));
        navigate('#/today', { replace: true });
        return;
      }
      if (token !== state.renderToken) return;
      const customer = customerById(order.customerId);
      if (!customer) {
        toast('订单对应的客户档案不存在，无法编辑');
        navigate('#/today', { replace: true });
        return;
      }
      if (tripLockInfo(order.deliveryDate, C.tripNoOf(order))) {
        renderLockedOrderScreen(order, customer);
        return;
      }
      const normalizedLines = normalizeEditorLines(lines);
      state.orderEditor = {
        mode: 'edit',
        orderId: order.id,
        customerId: order.customerId,
        customer: customer,
        areaId: order.areaId || customer.areaId,
        tripNo: C.tripNoOf(order),
        tripMax: C.maxTripNo(dayOrders),
        deliveryDate: order.deliveryDate || C.todayLocal(),
        note: order.note || '',
        lines: normalizedLines,
        original: order,
        originalLines: C.clone(normalizedLines),
        lastOrderLines: null,
        loadedDraft: false,
        dirty: false,
        saving: false
      };
      renderOrderForm();
      return;
    }

    const editor = newEditorState();
    if (params && C.isDateString(params.get('date'))) {
      editor.deliveryDate = params.get('date');
    }
    state.orderEditor = editor;
    if (fresh) {
      clearDraft();
    } else {
      const draft = readDraft();
      if (draft) {
        const customer = customerById(draft.customerId);
        if (customer && !customer.archived) {
          editor.customerId = customer.id;
          editor.customer = customer;
          editor.areaId = draft.areaId || customer.areaId;
          editor.deliveryDate = C.isDateString(draft.deliveryDate) ? draft.deliveryDate : C.todayLocal();
          editor.tripNo = normalizeTripNo(draft.tripNo, areaDefaultTrip(areaById(editor.areaId)));
          editor.note = draft.note || '';
          editor.lines = normalizeEditorLines(draft.lines);
          editor.loadedDraft = true;
          try {
            editor.tripMax = C.maxTripNo(await DB.getOrdersByDate(editor.deliveryDate));
          } catch (err) {
            editor.tripMax = 0;
          }
          try {
            const lastOrder = await DB.getLastOrderForCustomer(customer.id);
            editor.lastOrderLines = lastOrder ? await DB.getOrderLines(lastOrder.id) : null;
          } catch (err) {
            editor.lastOrderLines = null;
          }
          if (token !== state.renderToken) return;
          renderOrderForm();
          return;
        }
        clearDraft();
      }
    }
    renderCustomerPicker();
  }

  function renderCustomerPicker() {
    const editor = state.orderEditor;
    if (!editor) return;
    const customers = activeCustomers();
    const sortedAreas = C.sortAreas(state.areas);
    const groups = [];
    const groupMap = new Map();
    sortedAreas.forEach(function (area) { groupMap.set(area.id, { area: area, customers: [] }); });
    customers.forEach(function (customer) {
      const area = areaById(customer.areaId) || fallbackArea();
      if (!groupMap.has(area.id)) groupMap.set(area.id, { area: area, customers: [] });
      groupMap.get(area.id).customers.push(customer);
    });
    groupMap.forEach(function (group) {
      if (group.customers.length) {
        group.customers.sort(function (a, b) { return String(a.name || '').localeCompare(String(b.name || ''), 'zh-CN'); });
        groups.push(group);
      }
    });

    function customerRow(customer, area) {
      return '<button type="button" class="picker-row" data-pick-customer="' + escAttr(customer.id) + '" data-customer-row data-search="' + escAttr(customerSearchText(customer)) + '">' +
        '<span class="avatar" style="' + areaStyle(area) + '">' + esc(initialOf(customer.name)) + '</span>' +
        '<span class="picker-main"><span class="picker-title">' + nameWithWechat(customer.name, customer.wechatName) + '</span>' +
        '<span class="picker-sub">' + esc(area.name) + '</span></span>' +
        '<span class="chev">' + icon('chev') + '</span></button>';
    }

    const groupsHtml = groups.map(function (group) {
      return '<div class="card mb-12" data-customer-group style="' + areaStyle(group.area) + ';padding:0 14px;">' +
        '<div class="area-head" style="margin-top:12px;"><span class="area-dot"></span><span class="area-name">' + esc(group.area.name) + '</span><span class="area-count">' + group.customers.length + ' 户</span></div>' +
        group.customers.map(function (customer) { return customerRow(customer, group.area); }).join('') +
        '</div>';
    }).join('');

    const html =
      '<div class="search-wrap">' + icon('search') + '<input class="input" id="order-customer-search" type="search" placeholder="搜索客户、电话、地址" autocomplete="off"></div>' +
      (customers.length ? groupsHtml : '<div class="empty"><div class="empty-icon">' + icon('users') + '</div><h3>还没有客户</h3><p>先添加常送客户，再回来录单。</p><button type="button" class="btn btn-primary mt-16" data-nav="#/customers/new">新增客户</button></div>') +
      '<div id="order-customer-empty" class="empty hidden"><p>没有找到匹配的客户。</p></div>';

    setScreen({
      title: '选择客户',
      subtitle: '先选客户，再录品种',
      tab: 'order',
      back: '#/today',
      noTabbar: false,
      html: html
    });

    const search = document.getElementById('order-customer-search');
    if (search) {
      search.addEventListener('input', function () {
        const keyword = search.value.trim().toLowerCase();
        let visible = 0;
        $$('[data-customer-row]').forEach(function (row) {
          const match = !keyword || (row.getAttribute('data-search') || '').indexOf(keyword) >= 0;
          row.classList.toggle('hidden', !match);
          if (match) visible += 1;
        });
        $$('[data-customer-group]').forEach(function (group) {
          const rows = $$('[data-customer-row]:not(.hidden)', group);
          group.classList.toggle('hidden', rows.length === 0);
        });
        const empty = document.getElementById('order-customer-empty');
        if (empty) empty.classList.toggle('hidden', visible > 0 || !customers.length);
      });
    }
    $$('[data-pick-customer]').forEach(function (button) {
      button.addEventListener('click', function () {
        selectCustomer(button.getAttribute('data-pick-customer'));
      });
    });
  }

  async function selectCustomer(customerId) {
    const editor = state.orderEditor;
    if (!editor) return;
    const customer = customerById(customerId);
    if (!customer || customer.archived) {
      toast('客户不可用');
      return;
    }
    try {
      const existing = await DB.getOrdersForCustomerDate(customerId, editor.deliveryDate);
      const others = existing.filter(function (o) { return o.id !== editor.orderId; });
      if (others.length) {
        if (editor.mode === 'edit') {
          const choice = await dialog({
            title: '该客户这天还有订单',
            message: '这个客户当天已经有 ' + others.length + ' 张单。要打开那张，还是继续改当前这张？',
            actions: [
              { label: '取消', value: 'cancel' },
              { label: '打开那张单', value: 'open' },
              { label: '继续改当前单', value: 'continue', primary: true }
            ]
          });
          if (choice === 'open') {
            clearDraft();
            navigate('#/order/' + others[others.length - 1].id, { replace: true });
            return;
          }
          if (choice !== 'continue') return;
        } else {
          const latest = others[others.length - 1];
          const choice = await dialog({
            title: '该客户这天已有 ' + others.length + ' 张订单',
            message: '要加到原来的单，还是新建一单？',
            actions: [
              { label: '取消', value: 'cancel' },
              { label: others.length === 1 ? '加原单' : '加最近一单', value: 'open' },
              { label: '新建一单', value: 'new', primary: true }
            ]
          });
          if (choice === 'open') {
            clearDraft();
            navigate('#/order/' + latest.id, { replace: true });
            return;
          }
          if (choice !== 'new') return;
        }
      }
    } catch (err) {
      /* 检查失败不阻塞，用户可以继续建单 */
    }

    editor.customerId = customer.id;
    editor.customer = customer;
    editor.areaId = customer.areaId;
    const defaultTrip = areaDefaultTrip(areaById(customer.areaId));
    editor.tripNo = defaultTrip;
    editor.deliveryDate = C.isDateString(editor.deliveryDate) ? editor.deliveryDate : C.todayLocal();
    try {
      const dayOrders = await DB.getOrdersByDate(editor.deliveryDate);
      editor.tripMax = C.maxTripNo(dayOrders);
      editor.tripNo = nextOpenTripNo(dayOrders, defaultTrip);
    } catch (err) {
      editor.tripMax = 0;
    }
    try {
      const lastOrder = await DB.getLastOrderForCustomer(customer.id);
      editor.lastOrderLines = lastOrder ? await DB.getOrderLines(lastOrder.id) : null;
    } catch (err) {
      editor.lastOrderLines = null;
    }
    editor.loadedDraft = false;
    saveDraftSoon();
    renderOrderForm();
  }

  function usualItemsForCustomer(customer) {
    return (customer.usualItems || []).map(function (item, index) {
      const product = productById(item.productId);
      if (!product || product.archived) return null;
      return {
        index: index,
        product: product,
        qty: Number(item.qty) || 1,
        unit: C.normalizeUnit(product.defaultUnit)
      };
    }).filter(Boolean);
  }

  function lineCardHtml(line) {
    return '<div class="line-card" data-line-id="' + escAttr(line.id) + '">' +
      '<div class="line-top">' +
      '<div class="line-name">' + esc(line.productName) + '</div>' +
      (line.pricingType === 'weight' ? '<span class="chip chip-blue">按重量</span>' : '') +
      '<span class="unit-badge">' + esc(line.unit) + '</span>' +
      '<button type="button" class="mini-btn danger" data-line-remove="' + escAttr(line.id) + '">删</button>' +
      '</div>' +
      '<div class="line-controls line-controls-single">' +
      '<div class="stepper">' +
      '<button type="button" data-line-minus="' + escAttr(line.id) + '" aria-label="减少">−</button>' +
      '<input type="text" inputmode="numeric" value="' + escAttr(line.qty) + '" data-line-qty="' + escAttr(line.id) + '" aria-label="数量">' +
      '<button type="button" data-line-plus="' + escAttr(line.id) + '" aria-label="增加">＋</button>' +
      '</div>' +
      '</div>' +
      '<div class="line-foot">' +
      '<span class="pieces" data-line-pieces>' + linePiecesText(line) + '</span>' +
      '</div>' +
      '</div>';
  }

  function renderOrderLines() {
    const editor = state.orderEditor;
    const container = document.getElementById('order-lines');
    if (!container || !editor) return;
    container.innerHTML = editor.lines.length
      ? editor.lines.map(lineCardHtml).join('')
      : '<div class="empty" style="padding:26px 8px;"><div class="empty-icon">' + icon('box') + '</div><p>还没有明细，点“添加品种”。</p></div>';
  }

  function updateLineDom(line) {
    const card = document.querySelector('[data-line-id="' + line.id + '"]');
    if (!card) return;
    const pieces = $('[data-line-pieces]', card);
    if (pieces) pieces.textContent = linePiecesText(line);
  }

  function recalcOrder() {
    const editor = state.orderEditor;
    if (!editor) return;
    editor.lines.forEach(function (line) {
      line.pieces = C.piecesForLine(line.qty, line.unit);
    });
    const totalPieces = C.round2(C.sumBy(editor.lines, function (line) { return line.pieces; }));
    $$('[data-total-pieces]').forEach(function (el) { el.textContent = numberText(totalPieces); });
    $$('[data-line-count]').forEach(function (el) { el.textContent = String(editor.lines.length); });
    saveDraftSoon();
  }

  function renderOrderForm() {
    const editor = state.orderEditor;
    if (!editor || !editor.customer) {
      renderCustomerPicker();
      return;
    }
    const customer = editor.customer;
    const cash = C.isCash(customer);
    const recycle = C.recycleDisplay(customer.recycle);
    const paperChip = customer.needsPaperNote ? ' <span class="chip chip-orange">送货单</span>' : '';
    const selectedAreaId = editor.areaId || customer.areaId;
    const area = areaById(selectedAreaId) || fallbackArea();
    const areaOptions = C.sortAreas(state.areas).map(function (item) {
      return '<option value="' + escAttr(item.id) + '" ' + (item.id === selectedAreaId ? 'selected' : '') + '>' + esc(item.name) + '</option>';
    }).join('');
    const selectedTrip = normalizeTripNo(editor.tripNo, areaDefaultTrip(area));
    const tripOptions = editorTripOptions(editor).map(function (no) {
      return '<option value="' + no + '" ' + (no === selectedTrip ? 'selected' : '') + '>' + tripLabel(no) + '</option>';
    }).join('');
    const usual = usualItemsForCustomer(customer);
    const usualHtml = usual.length
      ? usual.map(function (item) {
        return '<button type="button" class="btn btn-secondary btn-sm" data-usual-index="' + item.index + '">' +
          esc(item.product.name) +
          '</button>';
      }).join('')
      : '<span class="small muted">还没有常订品种。录完这单可以点“存为常订”。</span>';

    const draftBanner = editor.loadedDraft
      ? '<div class="banner blue"><div class="banner-main"><strong>正在继续上次未保存的草稿</strong>如果不需要，可以放弃后重新录。</div><button type="button" class="btn btn-sm btn-secondary" data-action="discard-draft">放弃草稿</button></div>'
      : '';

    const copyLastButton = editor.lastOrderLines && editor.lastOrderLines.length
      ? '<button type="button" class="btn btn-secondary btn-block mb-12" data-action="copy-last">复制上次订单（数量）</button>'
      : '';

    const html =
      draftBanner +
      '<div class="card card-area" style="' + areaStyle(area) + '">' +
      '<div class="between"><div><div class="order-title">' + nameWithWechat(customer.name, customer.wechatName) + (cash ? ' <span class="chip chip-outline">￥</span>' : '') + paperChip + '</div>' +
      '<div class="order-sub">' + esc(area.name) + '</div></div>' +
      '<button type="button" class="mini-btn" data-action="change-customer">换客户</button></div>' +
      '<div class="divider"></div>' +
      '<div class="small muted" style="line-height:1.7;">' +
      '放货点：' + esc(customer.dropPoint || '未填') + '<br>' +
      '回收：' + esc(recycle ? recycle.compact : '不收') + (customer.recycleNote ? '（' + esc(customer.recycleNote) + '）' : '') +
      '</div></div>' +
      '<div class="field mt-12"><label for="order-date">送货日期</label><input class="input" id="order-date" type="date" value="' + escAttr(editor.deliveryDate) + '"></div>' +
      '<div class="field"><label for="order-area">片区（颜色和默认趟次）</label><select class="select" id="order-area">' + areaOptions + '</select>' +
      '<div class="small muted mt-4">默认跟客户档案；临时换片区可以在这里改。</div></div>' +
      '<div class="field"><label for="order-trip">第几趟</label><select class="select" id="order-trip">' + tripOptions + '</select>' +
      '<div class="small muted mt-4">默认跟片区（' + esc(tripLabel(areaDefaultTrip(area))) + '）；客户临时加单，可以改到别的趟。</div></div>' +
      '<div class="section"><div class="section-head"><h2>常订品种</h2><span class="spacer"></span><button type="button" class="mini-btn" data-action="save-as-usual">存为常订</button></div><div class="chips">' + usualHtml + '</div></div>' +
      '<div class="section"><div class="section-head"><h2>本单明细</h2></div>' +
      copyLastButton +
      '<div id="order-lines"></div>' +
      '<button type="button" class="btn btn-primary btn-block mt-12" data-action="add-product">＋ 添加品种</button>' +
      '</div>' +
      (cash ? '<div class="small muted mt-8">现金客户的金额在装车时填。</div>' : '') +
      '<div class="field mt-16"><label for="order-note">备注</label><textarea class="textarea" id="order-note" placeholder="临时要求，例如：放后门、下午送">' + esc(editor.note) + '</textarea></div>' +
      (editor.mode === 'edit' ? '<button type="button" class="btn btn-danger btn-block mt-16" data-action="delete-order">删除这张订单</button>' : '');

    setScreen({
      title: editor.mode === 'edit' ? '编辑订单' : '新建订单',
      subtitle: '',
      tab: 'order',
      back: '#/today',
      noTabbar: true,
      html: html,
      actions: '<button type="button" class="btn btn-sm btn-primary" data-action="save-order">保存</button>'
    });
    setActionbar(
      '<div class="totals"><div class="small"><span data-total-pieces>' + numberText(C.sumBy(editor.lines, function (l) { return l.pieces; })) + '</span> 件 · <span data-line-count>' + editor.lines.length + '</span> 行</div></div>'
    );
    renderOrderLines();
    recalcOrder();
    bindOrderForm();
  }

  function bindOrderForm() {
    const editor = state.orderEditor;
    if (!editor) return;

    const dateInput = document.getElementById('order-date');
    if (dateInput) {
      dateInput.addEventListener('change', async function () {
        if (!C.isDateString(dateInput.value)) return;
        editor.deliveryDate = dateInput.value;
        saveDraftSoon();
        try {
          editor.tripMax = C.maxTripNo(await DB.getOrdersByDate(editor.deliveryDate));
        } catch (err) {
          editor.tripMax = 0;
        }
        const scrollY = window.scrollY;
        renderOrderForm();
        window.scrollTo(0, scrollY);
      });
    }
    const areaInput = document.getElementById('order-area');
    if (areaInput) {
      areaInput.addEventListener('change', async function () {
        if (!areaInput.value) return;
        editor.areaId = areaInput.value;
        const defaultTrip = areaDefaultTrip(areaById(editor.areaId));
        editor.tripNo = defaultTrip;
        try {
          const dayOrders = await DB.getOrdersByDate(editor.deliveryDate);
          editor.tripMax = C.maxTripNo(dayOrders);
          editor.tripNo = nextOpenTripNo(dayOrders, defaultTrip);
        } catch (err) { /* 保留片区默认趟次 */ }
        saveDraftSoon();
        const scrollY = window.scrollY;
        renderOrderForm();
        window.scrollTo(0, scrollY);
      });
    }
    const tripInput = document.getElementById('order-trip');
    if (tripInput) {
      tripInput.addEventListener('change', function () {
        editor.tripNo = normalizeTripNo(tripInput.value, 1);
        saveDraftSoon();
      });
    }
    const noteInput = document.getElementById('order-note');
    if (noteInput) {
      noteInput.addEventListener('input', function () {
        editor.note = noteInput.value;
        saveDraftSoon();
      });
    }

    $$('[data-action="save-order"]').forEach(function (button) {
      button.addEventListener('click', function (event) {
        event.preventDefault();
        saveOrder();
      });
    });
    $$('[data-action="change-customer"]').forEach(function (button) {
      button.addEventListener('click', async function () {
        const isEditing = editor.mode === 'edit';
        if (isEditing || editor.lines.length) {
          const ok = await confirmDialog(
            '换客户？',
            isEditing
              ? '会新建一张单，原来这张单不动；当前编辑中的修改不会保存。'
              : '当前明细会清空，客户需要重新选。',
            { confirmText: '换客户', danger: true }
          );
          if (!ok) return;
        }
        const keepDate = editor.deliveryDate;
        if (editor.mode === 'new') clearDraft();
        state.orderEditor = newEditorState();
        state.orderEditor.deliveryDate = keepDate;
        renderCustomerPicker();
      });
    });
    $$('[data-action="add-product"]').forEach(function (button) {
      button.addEventListener('click', function () {
        openProductPicker();
      });
    });
    $$('[data-action="copy-last"]').forEach(function (button) {
      button.addEventListener('click', function () {
        copyLastOrder();
      });
    });
    $$('[data-action="save-as-usual"]').forEach(function (button) {
      button.addEventListener('click', function () {
        saveAsUsual();
      });
    });
    $$('[data-action="discard-draft"]').forEach(function (button) {
      button.addEventListener('click', async function () {
        const ok = await confirmDialog('放弃草稿？', '当前未保存的明细会清空。', { confirmText: '放弃', danger: true });
        if (!ok) return;
        clearDraft();
        editor.customerId = null;
        editor.customer = null;
        editor.lines = [];
        editor.note = '';
        editor.lastOrderLines = null;
        renderCustomerPicker();
      });
    });
    $$('[data-action="delete-order"]').forEach(function (button) {
      button.addEventListener('click', function () {
        deleteCurrentOrder();
      });
    });
    $$('[data-usual-index]').forEach(function (button) {
      button.addEventListener('click', function () {
        const index = Number(button.getAttribute('data-usual-index'));
        const item = (editor.customer.usualItems || [])[index];
        if (!item) return;
        addLine(item.productId, item.unit, item.qty);
      });
    });

    const linesContainer = document.getElementById('order-lines');
    if (linesContainer) {
      linesContainer.addEventListener('click', function (event) {
        const target = event.target instanceof Element ? event.target : null;
        if (!target) return;
        const minus = target.closest('[data-line-minus]');
        if (minus) {
          const line = editor.lines.find(function (l) { return l.id === minus.getAttribute('data-line-minus'); });
          if (!line) return;
          if (line.qty <= 1) {
            toast('数量最少 1');
            return;
          }
          line.qty -= 1;
          const input = document.querySelector('[data-line-qty="' + line.id + '"]');
          if (input) input.value = line.qty;
          updateLineDom(line);
          recalcOrder();
          return;
        }
        const plus = target.closest('[data-line-plus]');
        if (plus) {
          const line = editor.lines.find(function (l) { return l.id === plus.getAttribute('data-line-plus'); });
          if (!line) return;
          line.qty += 1;
          const input = document.querySelector('[data-line-qty="' + line.id + '"]');
          if (input) input.value = line.qty;
          updateLineDom(line);
          recalcOrder();
          return;
        }
        const remove = target.closest('[data-line-remove]');
        if (remove) {
          const lineId = remove.getAttribute('data-line-remove');
          editor.lines = editor.lines.filter(function (l) { return l.id !== lineId; });
          renderOrderLines();
          recalcOrder();
          return;
        }
      });

      linesContainer.addEventListener('input', function (event) {
        const target = event.target;
        if (!(target instanceof Element)) return;
        const qtyInput = target.closest('[data-line-qty]');
        if (qtyInput) {
          const line = editor.lines.find(function (l) { return l.id === qtyInput.getAttribute('data-line-qty'); });
          if (!line) return;
          const value = C.parseIntSafe(qtyInput.value, 0);
          if (value > 0) {
            line.qty = value;
            updateLineDom(line);
            recalcOrder();
          }
          return;
        }
      });

      linesContainer.addEventListener('focusout', function (event) {
        const target = event.target;
        if (!(target instanceof Element)) return;
        const qtyInput = target.closest('[data-line-qty]');
        if (qtyInput) {
          const line = editor.lines.find(function (l) { return l.id === qtyInput.getAttribute('data-line-qty'); });
          if (!line) return;
          const value = C.parseIntSafe(qtyInput.value, 0);
          if (value <= 0) {
            qtyInput.value = line.qty;
          } else {
            line.qty = value;
            qtyInput.value = line.qty;
            updateLineDom(line);
            recalcOrder();
          }
          return;
        }
      });
    }
  }

  function addLine(productId, qty) {
    const editor = state.orderEditor;
    if (!editor || !editor.customer) return;
    const product = productById(productId);
    if (!product) {
      toast('品种不存在');
      return;
    }
    const unit = C.normalizeUnit(product.defaultUnit);
    const addQty = Math.max(1, Number(qty) || 1);
    const existing = editor.lines.find(function (line) {
      return line.productId === productId && line.unit === unit;
    });
    if (existing) {
      existing.qty += addQty;
      existing.pieces = C.piecesForLine(existing.qty, existing.unit);
      if (existing.pricingType === 'weight') existing.weights = normalizeWeights(existing.weights, existing.qty, existing.unit);
      renderOrderLines();
      recalcOrder();
      toast('已加到 ' + C.formatQty(existing.qty, existing.unit));
      return;
    }
    const line = makeLine(product, addQty);
    editor.lines.push(line);
    renderOrderLines();
    recalcOrder();
  }

  function openProductPicker() {
    const editor = state.orderEditor;
    if (!editor) return;
    const products = activeProducts().slice().sort(function (a, b) {
      return String(a.name || '').localeCompare(String(b.name || ''), 'zh-CN');
    });

    const rows = products.map(function (product) {
      const unit = C.normalizeUnit(product.defaultUnit);
      return '<div class="product-pick" data-product-row data-search="' + escAttr((product.name + ' ' + (product.note || '')).toLowerCase()) + '">' +
        '<div class="name">' + esc(product.name) + '<div class="prices">单位：' + esc(unit) + (product.pricingType === 'weight' ? ' · 按重量' : ' · 一口价') + (product.note ? ' · ' + esc(product.note) : '') + '</div></div>' +
        '<div class="pick-actions">' +
        '<button type="button" class="btn btn-sm btn-secondary" data-pick-product="' + escAttr(product.id) + '">添加 ' + esc(unit) + '</button>' +
        '</div>' +
        '</div>';
    }).join('');

    const sheet = openModal(
      '<div class="modal-head"><h2>添加品种</h2><button type="button" class="icon-btn" data-modal-close aria-label="关闭">' + icon('close') + '</button></div>' +
      '<div class="search-wrap">' + icon('search') + '<input class="input" id="product-picker-search" type="search" placeholder="搜索品种" autocomplete="off"></div>' +
      (products.length ? rows : '<div class="empty" style="padding:26px 0;"><div class="empty-icon">' + icon('tag') + '</div><h3>还没有品种</h3><p>先添加品种。</p><button type="button" class="btn btn-primary mt-12" data-nav="#/products/new">去添加</button></div>'),
      { focus: false }
    );

    const search = sheet.querySelector('#product-picker-search');
    if (search) {
      search.addEventListener('input', function () {
        const keyword = search.value.trim().toLowerCase();
        $$('[data-product-row]', sheet).forEach(function (row) {
          const match = !keyword || (row.getAttribute('data-search') || '').indexOf(keyword) >= 0;
          row.classList.toggle('hidden', !match);
        });
      });
    }
    $$('[data-pick-product]', sheet).forEach(function (button) {
      button.addEventListener('click', function () {
        addLine(button.getAttribute('data-pick-product'), 1);
        closeModal();
      });
    });
  }

  async function copyLastOrder() {
    const editor = state.orderEditor;
    if (!editor || !editor.lastOrderLines || !editor.lastOrderLines.length) {
      toast('没有上次订单可复制');
      return;
    }
    if (editor.lines.length) {
      const ok = await confirmDialog('复制上次订单？', '当前明细会被替换成上次订单的品种和数量。', { confirmText: '替换', danger: true });
      if (!ok) return;
    }
    const newLines = [];
    editor.lastOrderLines.forEach(function (oldLine) {
      const product = productById(oldLine.productId);
      if (!product || product.archived) return;
      const unit = C.normalizeUnit(product.defaultUnit);
      const qty = Number(oldLine.qty) || 1;
      const existing = newLines.find(function (line) {
        return line.productId === product.id && line.unit === unit;
      });
      if (existing) {
        existing.qty += qty;
        existing.pieces = C.piecesForLine(existing.qty, existing.unit);
        return;
      }
      newLines.push(makeLine(product, qty));
    });
    editor.lines = newLines;
    renderOrderLines();
    recalcOrder();
    toast('已复制上次订单');
  }

  async function saveAsUsual() {
    const editor = state.orderEditor;
    if (!editor || !editor.customer) return;
    if (!editor.lines.length) {
      toast('先加明细');
      return;
    }
    const ok = await confirmDialog(
      '存为常订？',
      '把当前明细的品种和数量存为「' + editor.customer.name + '」的常订品种。只存品种和数量。',
      { confirmText: '存为常订' }
    );
    if (!ok) return;
    const customer = customerById(editor.customer.id);
    if (!customer) return;
    customer.usualItems = editor.lines.map(function (line) {
      return { productId: line.productId, qty: line.qty, unit: line.unit };
    });
    customer.updatedAt = C.nowISO();
    try {
      await DB.saveCustomer(customer);
      await refreshBaseData();
      editor.customer = customerById(customer.id) || customer;
      toast('已存为常订');
    } catch (err) {
      toast('保存失败：' + errorText(err));
    }
  }

  function mergeDuplicateLines(lines) {
    const map = new Map();
    lines.forEach(function (line) {
      const key = line.productId + '|' + line.unit;
      if (map.has(key)) {
        const existing = map.get(key);
        existing.qty += line.qty;
        existing.pieces = C.piecesForLine(existing.qty, existing.unit);
        if (existing.pricingType === 'weight') {
          existing.weights = normalizeWeights((existing.weights || []).concat(line.weights || []), existing.qty, existing.unit);
        }
      } else {
        map.set(key, line);
      }
    });
    return Array.from(map.values());
  }

  function linesSignature(lines) {
    return lines.map(function (line) {
      return line.productId + '|' + line.unit + '|' + line.qty;
    }).sort().join(';');
  }

  async function insertOrderInTrip(orderId, date, tripNo) {
    const orders = await DB.getOrdersByDate(date);
    const tripOrders = orders.filter(function (order) { return C.tripNoOf(order) === tripNo; });
    const target = tripOrders.find(function (order) { return order.id === orderId; });
    if (!target) return null;
    const others = tripOrders.filter(function (order) { return order.id !== orderId; });
    if (!others.length) return null;
    const areaList = C.sortAreas(state.areas);
    const areaIndex = function (areaId) {
      const index = areaList.findIndex(function (area) { return area.id === areaId; });
      return index >= 0 ? index : 9999;
    };
    const customerSeq = function (order) {
      const customer = customerById(order.customerId);
      return customer && Number(customer.routeSeq) > 0 ? Number(customer.routeSeq) : 9999;
    };
    const manual = C.tripIsManual(tripOrders);
    others.sort(function (a, b) {
      if (manual) {
        return (Number(a.seq) || 0) - (Number(b.seq) || 0) ||
          String(a.createdAt || '').localeCompare(String(b.createdAt || '')) ||
          String(a.id || '').localeCompare(String(b.id || ''));
      }
      return areaIndex(a.areaId) - areaIndex(b.areaId) ||
        customerSeq(a) - customerSeq(b) ||
        (Number(a.seq) || 0) - (Number(b.seq) || 0) ||
        String(a.id || '').localeCompare(String(b.id || ''));
    });
    let insertAt = others.length;
    if (manual) {
      let lastSame = -1;
      for (let i = 0; i < others.length; i += 1) {
        if (others[i].areaId === target.areaId) lastSame = i;
      }
      if (lastSame >= 0) {
        insertAt = lastSame + 1;
      } else {
        insertAt = others.findIndex(function (order) { return areaIndex(order.areaId) > areaIndex(target.areaId); });
        if (insertAt < 0) insertAt = others.length;
      }
    } else {
      insertAt = others.findIndex(function (order) {
        if (areaIndex(order.areaId) > areaIndex(target.areaId)) return true;
        if (order.areaId === target.areaId && customerSeq(order) > customerSeq(target)) return true;
        return false;
      });
      if (insertAt < 0) insertAt = others.length;
    }
    others.splice(insertAt, 0, target);
    const now = C.nowISO();
    const updates = others.map(function (order, index) {
      return Object.assign({}, order, {
        seq: (index + 1) * 10,
        manualOrder: manual,
        updatedAt: now
      });
    });
    await DB.saveOrders(updates);
    const area = areaById(target.areaId) || fallbackArea();
    const position = others.slice(0, insertAt + 1).filter(function (order) {
      return order.areaId === target.areaId;
    }).length;
    return { areaName: area.name, position: position };
  }

  async function saveOrder() {
    const editor = state.orderEditor;
    if (!editor || editor.saving) return;
    if (!editor.customer) {
      toast('先选客户');
      return;
    }
    if (!C.isDateString(editor.deliveryDate)) {
      toast('送货日期不对');
      return;
    }
    if (!editor.lines.length) {
      toast('至少加一个品种');
      return;
    }
    if (editor.mode === 'new' && editor.customer.archived) {
      toast('这个客户已停用，不能新建订单');
      return;
    }

    const lines = mergeDuplicateLines(editor.lines.map(function (line) { return Object.assign({}, line); }));
    for (const line of lines) {
      if (!productById(line.productId)) {
        toast('有品种已被删除：' + line.productName);
        return;
      }
      if (!(Number(line.qty) > 0)) {
        toast('数量必须大于 0');
        return;
      }
    }

    const customer = editor.customer;
    const orderAreaId = editor.areaId || customer.areaId;
    const orderTripNo = normalizeTripNo(editor.tripNo, areaDefaultTrip(areaById(orderAreaId)));
    if (tripLockInfo(editor.deliveryDate, orderTripNo)) {
      const ok = await confirmDialog(
        '本趟已发车锁定',
        '这张单属于已发车、已锁定的趟。解锁后保存；保存后请在装车页点“发车”重新锁定。',
        { confirmText: '解锁并保存', danger: true }
      );
      if (!ok) return;
      await setTripLocked(editor.deliveryDate, orderTripNo, false);
      state.unlockedTrip = { date: editor.deliveryDate, trip: orderTripNo };
    }
    const original = editor.original;
    const cash = original ? C.isCash(original) : C.isCash(customer);
    const totalAmount = original && original.totalAmount !== undefined && original.totalAmount !== null
      ? original.totalAmount
      : null;

    const physicalChanged = !!original && (
      linesSignature(editor.originalLines) !== linesSignature(lines) ||
      original.deliveryDate !== editor.deliveryDate ||
      C.tripNoOf(original) !== orderTripNo
    );
    const originalAmount = original ? (Number(original.totalAmount) || 0) : 0;
    const nextAmount = totalAmount === null ? 0 : (Number(totalAmount) || 0);
    const amountChanged = !!original && C.round2(originalAmount) !== C.round2(nextAmount);

    if (original && original.delivered && (physicalChanged || amountChanged)) {
      const ok = await confirmDialog(
        '这张单已经送达',
        '修改后会重置送达/收箱/收款里受影响的状态，需要重新核对。确定保存吗？',
        { confirmText: '保存并重置', danger: true }
      );
      if (!ok) return;
    }

    let tripMeta = { maxSeq: 0, manual: false };
    try {
      tripMeta = await DB.getTripOrderMeta(editor.deliveryDate, orderTripNo);
    } catch (err) {
      toast('读取排序失败：' + errorText(err));
      return;
    }
    const tripChanged = !!original && C.tripNoOf(original) !== orderTripNo;
    const dayChanged = !!original && original.deliveryDate !== editor.deliveryDate;
    const customerRouteSeq = Number(customer.routeSeq);
    const seq = (editor.mode === 'new' || !original || tripChanged || dayChanged)
      ? (tripMeta.manual || !(Number.isFinite(customerRouteSeq) && customerRouteSeq > 0)
        ? tripMeta.maxSeq + 10
        : customerRouteSeq)
      : (Number(original.seq) || 0);
    const manualOrder = tripMeta.manual;

    const now = C.nowISO();
    const totalPieces = C.round2(C.sumBy(lines, function (line) { return line.pieces; }));
    const receivedAmount = original ? C.receivedAmountOf(original) : 0;
    const order = {
      id: original ? original.id : C.uid(),
      deliveryDate: editor.deliveryDate,
      customerId: customer.id,
      areaId: orderAreaId,
      tripNo: orderTripNo,
      customerName: customer.name,
      customerPhone: customer.phone || '',
      customerAddress: customer.address || '',
      industry: customer.industry || '',
      dropPoint: customer.dropPoint || '',
      wechatName: customer.wechatName || '',
      needsPaperNote: !!customer.needsPaperNote,
      recycle: recycleLabel(customer.recycle),
      recycleNote: customer.recycleNote || '',
      cash: cash,
      seq: seq,
      manualOrder: manualOrder,
      totalPieces: totalPieces,
      totalAmount: totalAmount,
      receivedAmount: cash ? receivedAmount : 0,
      summary: C.linesSummary(lines, 3),
      note: (editor.note || '').trim(),
      loaded: original ? !!original.loaded : false,
      delivered: original ? !!original.delivered : false,
      recycleDone: original ? !!original.recycleDone : false,
      paymentDone: cash ? (original ? !!original.paymentDone : false) : false,
      createdAt: original ? original.createdAt : now,
      updatedAt: now
    };
    if (original && original.payment !== undefined) order.payment = original.payment;
    if (physicalChanged && order.loaded) order.loaded = false;
    if (original && original.delivered && (physicalChanged || amountChanged)) {
      order.delivered = false;
      order.recycleDone = false;
      order.paymentDone = false;
    }
    if (cash) {
      order.paymentDone = order.totalAmount !== null && Number(order.totalAmount) > 0
        ? receivedAmount >= Number(order.totalAmount)
        : receivedAmount > 0;
    } else {
      order.paymentDone = false;
    }

    const lineRecords = lines.map(function (line) {
      const record = {
        id: line.id || C.uid(),
        orderId: order.id,
        productId: line.productId,
        productName: line.productName,
        qty: line.qty,
        unit: line.unit,
        pricingType: line.pricingType === 'weight' ? 'weight' : 'fixed',
        weights: line.pricingType === 'weight' ? normalizeWeights(line.weights, line.qty, line.unit) : [],
        pieces: line.pieces,
        createdAt: line.createdAt || now
      };
      /* 旧明细已有 amount/price 时保留，新明细不写 */
      if (line.amount !== undefined && line.amount !== null) record.amount = C.round2(Number(line.amount) || 0);
      if (line.price !== undefined && line.price !== null) record.price = line.price;
      return record;
    });

    editor.saving = true;
    try {
      await DB.saveOrderWithLines(order, lineRecords);
      let inserted = null;
      if (editor.mode === 'new' || tripChanged || dayChanged) {
        try {
          inserted = await insertOrderInTrip(order.id, order.deliveryDate, orderTripNo);
        } catch (insertErr) {
          inserted = null;
        }
      }
      if (editor.mode === 'new') {
        clearDraft();
        editor.saved = true;
      }
      rememberCustomer(customer.id);
      editor.dirty = false;
      const savedDate = editor.deliveryDate;
      const savedTrip = orderTripNo;
      const againHash = '#/order/new?fresh=1&date=' + encodeURIComponent(savedDate) + '&t=' + Date.now();
      const sheet = openModal(
        '<div class="modal-head"><h2>保存成功</h2></div>' +
        '<div class="muted" style="font-size:15px;line-height:1.6;">' + nameWithWechat(customer.name, customer.wechatName) + ' · ' + esc(tripLabel(savedTrip)) + ' · ' + numberText(totalPieces) + ' 件' + (cash && order.totalAmount !== null ? ' · ' + money(order.totalAmount) : '') + (inserted ? '<br>已插到 ' + esc(inserted.areaName) + ' 第 ' + inserted.position + ' 位' : '') + '</div>' +
        '<div class="divider"></div>' +
        '<div class="row" style="gap:10px;"><button type="button" class="btn btn-secondary" style="flex:1;" id="success-today">回今日</button><button type="button" class="btn btn-secondary" style="flex:1;" id="success-route">去装车</button></div>' +
        '<button type="button" class="btn btn-primary btn-block mt-12" id="success-again">再录一单</button>',
        { focus: false }
      );
      sheet.querySelector('#success-today').addEventListener('click', function () {
        closeModal();
        state.selectedDate = savedDate;
        returnTo('#/today');
      });
      sheet.querySelector('#success-again').addEventListener('click', function () {
        closeModal();
        navigate(againHash, { replace: true });
      });
      sheet.querySelector('#success-route').addEventListener('click', function () {
        closeModal();
        state.selectedDate = savedDate;
        state.selectedTrip = savedTrip;
        state.routeMode = 'load';
        state.routeSorting = false;
        returnTo('#/route?trip=' + savedTrip);
      });
    } catch (err) {
      if (err && err.name === 'ConstraintError') {
        toast('这单里有重复明细，请返回检查。');
      } else {
        toast('保存失败：' + errorText(err));
      }
    } finally {
      editor.saving = false;
    }
  }

  async function deleteCurrentOrder() {
    const editor = state.orderEditor;
    if (!editor || editor.mode !== 'edit') return;
    const original = editor.original;
    if (original && tripLockInfo(original.deliveryDate, C.tripNoOf(original))) {
      const unlock = await confirmDialog(
        '本趟已发车锁定',
        '删除这张订单需要先解锁本趟；删除后请在装车页点“发车”重新锁定。',
        { confirmText: '解锁并删除', danger: true }
      );
      if (!unlock) return;
      await setTripLocked(original.deliveryDate, C.tripNoOf(original), false);
      state.unlockedTrip = { date: original.deliveryDate, trip: C.tripNoOf(original) };
    }
    const ok = await confirmDialog('删除这张订单？', '删除后不能恢复，客户档案还在。', { confirmText: '删除', danger: true });
    if (!ok) return;
    try {
      await DB.deleteOrder(editor.orderId);
      toast('订单已删除');
      returnTo('#/today');
    } catch (err) {
      toast('删除失败：' + errorText(err));
    }
  }

  /* ---------------- 统计 ---------------- */

  const STATS_RANGES = [
    { key: 'today', label: '今天' },
    { key: 'week', label: '本周' },
    { key: 'month', label: '本月' },
    { key: 'custom', label: '自定义' }
  ];

  const STATS_DIMS = [
    { key: 'customer', label: '客户' },
    { key: 'area', label: '片区' },
    { key: 'product', label: '品种' }
  ];

  function statsDimLabel(key) {
    const item = STATS_DIMS.find(function (dim) { return dim.key === key; });
    return item ? item.label : '客户';
  }

  function statsRangeLabel(key) {
    const item = STATS_RANGES.find(function (range) { return range.key === key; });
    return item ? item.label : '今天';
  }

  function statsRangeText(rangeKey, start, end) {
    const prefix = statsRangeLabel(rangeKey);
    let inner;
    if (start === end) {
      inner = C.formatDateCN(start);
    } else {
      const a = C.parseLocalDate(start);
      const b = C.parseLocalDate(end);
      if (a.getFullYear() !== b.getFullYear()) {
        inner = C.formatDateFull(start) + '–' + C.formatDateFull(end);
      } else {
        inner = (a.getMonth() + 1) + '月' + a.getDate() + '日–' +
          (b.getMonth() + 1) + '月' + b.getDate() + '日';
      }
    }
    return prefix + '（' + inner + '）';
  }

  function csvRangeText(start, end) {
    const a = C.parseLocalDate(start);
    const b = C.parseLocalDate(end);
    const format = function (d) {
      return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
    };
    if (!a || !b) return '';
    return start === end ? format(a) : format(a) + '–' + format(b);
  }

  function statsHash(rangeKey, dimKey, from, to) {
    let hash = '#/stats?range=' + encodeURIComponent(rangeKey) + '&dim=' + encodeURIComponent(dimKey);
    if (rangeKey === 'custom') {
      hash += '&from=' + encodeURIComponent(from) + '&to=' + encodeURIComponent(to);
    }
    return hash;
  }

  function statsUnitsText(units) {
    const parts = [];
    ['件', '盘'].forEach(function (unit) {
      if (Number(units[unit]) > 0) {
        parts.push(numberText(C.round2(units[unit])) + ' ' + unit);
      }
    });
    return parts.join(' · ');
  }

  function statsLinesMap(lines) {
    const map = new Map();
    (lines || []).forEach(function (line) {
      if (!map.has(line.orderId)) map.set(line.orderId, []);
      map.get(line.orderId).push(line);
    });
    return map;
  }

  function statsMetricsForOrder(order, linesMap) {
    const orderLines = linesMap.get(order.id) || [];
    const parts = summarizeLines(orderLines, order.totalPieces);
    return { boxes: parts.boxes, trays: parts.trays, totalPieces: Number(order.totalPieces) || 0 };
  }

  function statsShortDate(date) {
    const d = C.parseLocalDate(date);
    return d ? (d.getMonth() + 1) + '月' + d.getDate() + '日' : (date || '');
  }

  function statsShortDay(date) {
    const d = C.parseLocalDate(date);
    return d ? (d.getMonth() + 1) + '/' + d.getDate() + ' ' + C.WEEKDAYS[d.getDay()] : (date || '');
  }

  function statsPreviousRange(rangeKey, range) {
    let prevStart = '';
    let prevEnd = '';
    if (rangeKey === 'month') {
      const startDate = C.parseLocalDate(range.start);
      const endDate = C.parseLocalDate(range.end);
      if (startDate) {
        const prevMonthStart = new Date(startDate.getFullYear(), startDate.getMonth() - 1, 1);
        const prevMonthLastDay = new Date(startDate.getFullYear(), startDate.getMonth(), 0);
        const day = Math.min(endDate ? endDate.getDate() : 1, prevMonthLastDay.getDate());
        prevStart = C.dateToLocalString(prevMonthStart);
        prevEnd = C.dateToLocalString(new Date(prevMonthStart.getFullYear(), prevMonthStart.getMonth(), day));
      }
    } else {
      const days = Math.max(1, C.daysBetween(range.start, range.end) + 1);
      prevEnd = C.addDays(range.start, -1);
      prevStart = C.addDays(prevEnd, -(days - 1));
    }
    const label = rangeKey === 'today' ? '昨天' : (rangeKey === 'week' ? '上周同期' : (rangeKey === 'month' ? '上月同期' : '上一周期'));
    return { start: prevStart, end: prevEnd, label: label };
  }

  function statsSummaryOf(orders, lines) {
    const linesMap = statsLinesMap(lines);
    let boxes = 0;
    let trays = 0;
    (orders || []).forEach(function (order) {
      const metrics = statsMetricsForOrder(order, linesMap);
      boxes += metrics.boxes;
      trays += metrics.trays;
    });
    return { orderCount: (orders || []).length, boxes: C.round2(boxes), trays: C.round2(trays) };
  }

  function buildStatsView(orders, lines, dimKey, range) {
    const linesMap = statsLinesMap(lines);
    const totalPieces = C.round2(C.sumBy(orders, function (o) { return o.totalPieces; }));
    const totalAmount = C.round2(C.sumBy(orders.filter(C.isCash), function (o) { return Number(o.totalAmount) || 0; }));
    const delivered = orders.filter(function (o) { return o.delivered; }).length;
    const totalBoxes = C.round2(C.sumBy(orders, function (o) { return statsMetricsForOrder(o, linesMap).boxes; }));
    const totalTrays = C.round2(C.sumBy(orders, function (o) { return statsMetricsForOrder(o, linesMap).trays; }));
    let rows = [];

    if (dimKey === 'product') {
      const orderIds = new Set(orders.map(function (o) { return o.id; }));
      const map = new Map();
      (lines || []).forEach(function (line) {
        if (!orderIds.has(line.orderId)) return;
        const key = line.productId || ('name:' + String(line.productName || ''));
        if (!map.has(key)) {
          const product = line.productId ? productById(line.productId) : null;
          map.set(key, {
            key: key,
            name: product ? product.name : (line.productName || '已删除品种'),
            orderIds: new Set(),
            pieces: 0,
            quantity: 0,
            units: {}
          });
        }
        const row = map.get(key);
        row.orderIds.add(line.orderId);
        row.pieces += line.pieces !== undefined && line.pieces !== null
          ? Number(line.pieces) || 0
          : C.piecesForLine(line.qty, line.unit);
        row.quantity += Number(line.qty) || 0;
        const unit = C.normalizeUnit(line.unit);
        row.units[unit] = (row.units[unit] || 0) + (Number(line.qty) || 0);
      });
      rows = Array.from(map.values()).map(function (row) {
        return {
          key: row.key,
          name: row.name,
          wechat: '',
          areaName: '',
          isCustomer: false,
          isProduct: true,
          orderCount: row.orderIds.size,
          quantity: C.round2(row.quantity),
          pieces: C.round2(row.pieces),
          boxes: 0,
          trays: 0,
          amount: 0,
          showAmount: false,
          unitsText: statsUnitsText(row.units),
          lastOrderDate: '',
          avgBoxes: 0,
          avgTrays: 0,
          nav: ''
        };
      });
    } else {
      const map = new Map();
      orders.forEach(function (order) {
        let key;
        let name;
        let nav = '';
        let wechat = '';
        let areaName = '';
        if (dimKey === 'customer') {
          key = order.customerId || '__none__';
          const customer = customerById(order.customerId);
          name = customer ? customer.name : (order.customerName || '已删除客户');
          wechat = customer ? customer.wechatName || '' : orderWechat(order);
          if (customer) nav = '#/customers/' + order.customerId;
          const area = areaById((customer && customer.areaId) || order.areaId) || fallbackArea();
          areaName = area ? area.name : '';
        } else {
          key = order.areaId || '__none__';
          const area = areaById(order.areaId) || fallbackArea();
          areaName = area ? area.name : '';
          name = areaName;
        }
        if (!map.has(key)) {
          map.set(key, { key: key, name: name, wechat: wechat, areaName: areaName, nav: nav, orderCount: 0, boxes: 0, trays: 0, totalPieces: 0, amount: 0, lastOrderDate: '' });
        }
        const row = map.get(key);
        const metrics = statsMetricsForOrder(order, linesMap);
        row.orderCount += 1;
        row.boxes += metrics.boxes;
        row.trays += metrics.trays;
        row.totalPieces += Number(order.totalPieces) || 0;
        row.amount += C.isCash(order) ? (Number(order.totalAmount) || 0) : 0;
        if (!row.lastOrderDate || String(order.deliveryDate || '') > row.lastOrderDate) {
          row.lastOrderDate = String(order.deliveryDate || '');
        }
      });
      rows = Array.from(map.values()).map(function (row) {
        return {
          key: row.key,
          name: row.name,
          wechat: row.wechat || '',
          areaName: row.areaName || '',
          isCustomer: dimKey === 'customer',
          isProduct: false,
          orderCount: row.orderCount,
          quantity: 0,
          pieces: 0,
          boxes: C.round2(row.boxes),
          trays: C.round2(row.trays),
          amount: C.round2(row.amount),
          showAmount: false,
          unitsText: '',
          lastOrderDate: row.lastOrderDate,
          avgBoxes: row.orderCount ? C.round2(row.boxes / row.orderCount) : 0,
          avgTrays: row.orderCount ? C.round2(row.trays / row.orderCount) : 0,
          nav: row.nav
        };
      });
    }

    rows.sort(function (a, b) {
      if (dimKey === 'product') {
        if (b.quantity !== a.quantity) return b.quantity - a.quantity;
        if (b.pieces !== a.pieces) return b.pieces - a.pieces;
      } else {
        if (b.boxes !== a.boxes) return b.boxes - a.boxes;
        if (b.trays !== a.trays) return b.trays - a.trays;
        if (b.orderCount !== a.orderCount) return b.orderCount - a.orderCount;
      }
      return String(a.name || '').localeCompare(String(b.name || ''), 'zh-CN');
    });

    const dayMap = new Map();
    orders.forEach(function (order) {
      const date = String(order.deliveryDate || '');
      const metrics = statsMetricsForOrder(order, linesMap);
      if (!dayMap.has(date)) dayMap.set(date, { date: date, orderCount: 0, boxes: 0, trays: 0 });
      const day = dayMap.get(date);
      day.orderCount += 1;
      day.boxes += metrics.boxes;
      day.trays += metrics.trays;
    });
    let daily = [];
    const dayCount = range ? C.daysBetween(range.start, range.end) + 1 : 0;
    if (range && dayCount > 0 && dayCount <= 7) {
      for (let i = 0; i < dayCount; i += 1) {
        const date = C.addDays(range.start, i);
        const day = dayMap.get(date) || { date: date, orderCount: 0, boxes: 0, trays: 0 };
        daily.push({ date: date, orderCount: day.orderCount, boxes: C.round2(day.boxes), trays: C.round2(day.trays) });
      }
    } else {
      daily = Array.from(dayMap.values()).map(function (day) {
        return { date: day.date, orderCount: day.orderCount, boxes: C.round2(day.boxes), trays: C.round2(day.trays) };
      }).sort(function (a, b) { return a.date.localeCompare(b.date); });
    }

    return {
      orderCount: orders.length,
      totalPieces: totalPieces,
      totalBoxes: totalBoxes,
      totalTrays: totalTrays,
      totalAmount: totalAmount,
      delivered: delivered,
      pending: orders.length - delivered,
      rows: rows,
      daily: daily
    };
  }

  function statsRowHtml(row, index) {
    const sub = row.isProduct
      ? row.orderCount + ' 单' + (row.unitsText ? ' · ' + row.unitsText : '')
      : (row.areaName ? row.areaName + ' · ' : '') + row.orderCount + ' 单 · 整件 ' + numberText(row.boxes) + ' 件 · 散盘 ' + numberText(row.trays) + ' 盘';
    const sub2 = row.isCustomer
      ? '<span class="stats-sub stats-sub2">最近订购 ' + esc(statsShortDate(row.lastOrderDate)) + ' · 平均每次 整件 ' + numberText(row.avgBoxes) + ' 件 / 散盘 ' + numberText(row.avgTrays) + ' 盘</span>'
      : '';
    const inner = '<span class="stats-rank">' + (index + 1) + '</span>' +
      '<span class="stats-main">' +
      '<span class="stats-name">' + nameWithWechat(row.name, row.wechat) + '</span>' +
      '<span class="stats-sub">' + esc(sub) + '</span>' + sub2 +
      '</span>' +
      (row.showAmount === false ? '' : '<span class="stats-amount">' + money(row.amount || 0) + '</span>') +
      (row.nav ? '<span class="chev">' + icon('chev') + '</span>' : '');
    if (row.nav) {
      return '<button type="button" class="stats-row" data-nav="' + escAttr(row.nav) + '">' + inner + '</button>';
    }
    return '<div class="stats-row">' + inner + '</div>';
  }

  function statsDeltaText(current, previous) {
    const delta = C.round2((Number(current) || 0) - (Number(previous) || 0));
    if (delta > 0) return '+' + numberText(delta);
    return numberText(delta);
  }

  function statsComparisonHtml(comparison) {
    if (!comparison) return '';
    const cur = comparison.current;
    const prev = comparison.previous;
    const prevRange = comparison.range;
    const rangeText = prevRange && prevRange.start
      ? (prevRange.start === prevRange.end ? statsShortDate(prevRange.start) : statsShortDate(prevRange.start) + '–' + statsShortDate(prevRange.end))
      : '';
    const row = function (label, c, p) {
      return '<div class="pay-row"><span class="label">' + label + '</span><span class="value">' +
        numberText(p) + ' → ' + numberText(c) + ' <em class="stats-delta">' + statsDeltaText(c, p) + '</em></span></div>';
    };
    return '<div class="pay-card stats-compare">' +
      '<div class="stats-card-head">对比' + esc(comparison.label) + (rangeText ? ' <span>' + esc(rangeText) + '</span>' : '') + '</div>' +
      row('订单', cur.orderCount, prev.orderCount) +
      row('整件', cur.boxes, prev.boxes) +
      row('散盘', cur.trays, prev.trays) +
      '</div>';
  }

  function statsDailyHtml(view) {
    if (!view || !view.daily || view.daily.length <= 1) return '';
    const rows = view.daily.map(function (day) {
      return '<div class="stats-daily-row"><span class="stats-daily-date">' + esc(statsShortDay(day.date)) + '</span>' +
        '<span class="stats-daily-values">整件 ' + numberText(day.boxes) + ' · 散盘 ' + numberText(day.trays) + '</span>' +
        '<span class="stats-daily-orders">' + day.orderCount + ' 单</span></div>';
    }).join('');
    return '<div class="pay-card stats-daily"><div class="stats-card-head">每日趋势 <span>按整件 / 散盘</span></div>' + rows + '</div>';
  }

  function statsShellHtml(rangeKey, dimKey, from, to, range, view, comparison) {
    const rangeChips = STATS_RANGES.map(function (item) {
      return '<button type="button" class="' + (item.key === rangeKey ? 'active' : '') + '" data-stats-range="' + item.key + '">' + item.label + '</button>';
    }).join('');
    const dimChips = STATS_DIMS.map(function (item) {
      return '<button type="button" class="' + (item.key === dimKey ? 'active' : '') + '" data-stats-dim="' + item.key + '">' + item.label + '</button>';
    }).join('');
    const customDates = rangeKey === 'custom'
      ? '<div class="stats-dates">' +
        '<label class="small muted" for="stats-from">从</label>' +
        '<input class="input" type="date" id="stats-from" value="' + escAttr(from) + '">' +
        '<span class="stats-dates-sep">至</span>' +
        '<input class="input" type="date" id="stats-to" value="' + escAttr(to) + '">' +
        '<button type="button" class="btn btn-sm btn-secondary" id="stats-view">查看</button>' +
        '</div>'
      : '';

    const summaryHtml = '<div class="summary-grid">' +
      '<div class="summary-card"><div class="summary-value">' + (view ? view.orderCount : '—') + '</div><div class="summary-label">订单数</div></div>' +
      '<div class="summary-card"><div class="summary-value">' + (view ? numberText(view.totalBoxes) : '—') + '</div><div class="summary-label">整件</div></div>' +
      '<div class="summary-card"><div class="summary-value">' + (view ? numberText(view.totalTrays) : '—') + '</div><div class="summary-label">散盘</div></div>' +
      '</div>' +
      '<div class="pay-card parts-card"><div class="pay-row"><span class="label">现金金额（仅现场收现金）</span><span class="value">' + (view ? money(view.totalAmount) : '—') + '</span></div></div>';

    let listHtml;
    if (!view) {
      listHtml = '<div class="empty"><div class="empty-icon">' + icon('chart') + '</div><h3>正在统计…</h3></div>';
    } else if (!view.rows.length) {
      listHtml = '<div class="empty"><div class="empty-icon">' + icon('chart') + '</div><h3>这段时间没有订单</h3><p>换个日期范围看看。</p></div>';
    } else {
      listHtml = '<div class="stats-list">' + view.rows.map(statsRowHtml).join('') + '</div>';
    }

    const exportHtml = view && view.rows.length
      ? '<div class="mt-16"><button type="button" class="btn btn-primary btn-block" id="stats-export">导出当前统计 CSV</button>' +
        '<div class="small muted mt-8" style="text-align:center;">CSV 里有客户和金额，自己看，别发群。</div></div>'
      : '';

    return '<div class="date-chips stats-chips">' + rangeChips + '</div>' +
      customDates +
      '<div class="stats-label">汇总方式</div>' +
      '<div class="date-chips stats-chips">' + dimChips + '</div>' +
      '<div class="divider" style="margin-top:4px;"></div>' +
      '<div class="between mb-8"><div class="small muted">' + esc(statsRangeText(rangeKey, range.start, range.end)) + '</div>' +
      (view ? '<div class="small muted">共 ' + view.orderCount + ' 单</div>' : '') + '</div>' +
      summaryHtml +
      (view ? statsComparisonHtml(comparison) : '') +
      (view ? '<div class="small muted stats-note">已送 ' + view.delivered + ' 单 · 未送 ' + view.pending + ' 单 · ' + (dimKey === 'product' ? '按数量从高到低' : '按整件从高到低；散盘单独统计') + '</div>' : '') +
      (view ? statsDailyHtml(view) : '') +
      listHtml +
      exportHtml;
  }

  function statsCsvText(view, dimKey, range) {
    let rows;
    if (dimKey === 'product') {
      rows = [
        ['统计范围', csvRangeText(range.start, range.end)],
        ['汇总方式', '按品种'],
        [],
        ['品种', '单数', '数量', '数量明细']
      ];
      view.rows.forEach(function (row) {
        rows.push([row.name, row.orderCount, C.round2(row.quantity), row.unitsText]);
      });
    } else if (dimKey === 'customer') {
      rows = [
        ['统计范围', csvRangeText(range.start, range.end)],
        ['汇总方式', '按客户'],
        [],
        ['客户', '片区', '单数', '整件', '散盘', '现金金额', '最近订购']
      ];
      view.rows.forEach(function (row) {
        rows.push([row.name, row.areaName, row.orderCount, C.round2(row.boxes), C.round2(row.trays), Number(row.amount || 0).toFixed(2), row.lastOrderDate]);
      });
    } else {
      rows = [
        ['统计范围', csvRangeText(range.start, range.end)],
        ['汇总方式', '按片区'],
        [],
        ['片区', '单数', '整件', '散盘', '现金金额']
      ];
      view.rows.forEach(function (row) {
        rows.push([row.name, row.orderCount, C.round2(row.boxes), C.round2(row.trays), Number(row.amount || 0).toFixed(2)]);
      });
    }
    return C.toCsv(rows);
  }

  /* iPhone 优先调起分享（存到“文件”或发给自己），不支持就下载 */
  async function saveFile(blob, filename, title) {
    let file = null;
    try {
      file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
    } catch (err) {
      file = null;
    }
    if (file && typeof navigator.share === 'function' && typeof navigator.canShare === 'function') {
      let can = false;
      try {
        can = navigator.canShare({ files: [file] });
      } catch (err) {
        can = false;
      }
      if (can) {
        try {
          await navigator.share({ files: [file], title: title || filename });
          return 'shared';
        } catch (err) {
          if (err && err.name === 'AbortError') return 'cancelled';
        }
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    return 'downloaded';
  }

  function bindStatsControls(rangeKey, dimKey, from, to) {
    $$('[data-stats-range]').forEach(function (button) {
      button.addEventListener('click', function () {
        const nextRange = button.getAttribute('data-stats-range');
        let nextFrom = from;
        let nextTo = to;
        if (nextRange === 'custom' && (!C.isDateString(nextFrom) || !C.isDateString(nextTo))) {
          nextFrom = C.addDays(C.todayLocal(), -6);
          nextTo = C.todayLocal();
        }
        const hash = statsHash(nextRange, dimKey, nextFrom, nextTo);
        history.replaceState(history.state || { eggDepth: currentDepth, from: null }, '', hash);
        renderStats(new URLSearchParams(hash.split('?')[1] || ''));
      });
    });

    $$('[data-stats-dim]').forEach(function (button) {
      button.addEventListener('click', function () {
        const nextDim = button.getAttribute('data-stats-dim');
        const hash = statsHash(rangeKey, nextDim, from, to);
        history.replaceState(history.state || { eggDepth: currentDepth, from: null }, '', hash);
        renderStats(new URLSearchParams(hash.split('?')[1] || ''));
      });
    });

    const viewButton = document.getElementById('stats-view');
    if (viewButton) {
      viewButton.addEventListener('click', function () {
        const fromInput = document.getElementById('stats-from');
        const toInput = document.getElementById('stats-to');
        const nextFrom = fromInput ? fromInput.value : '';
        const nextTo = toInput ? toInput.value : '';
        if (!C.isDateString(nextFrom) || !C.isDateString(nextTo)) {
          toast('请选择开始和结束日期');
          return;
        }
        if (nextFrom > nextTo) {
          toast('开始日期不能晚于结束日期');
          return;
        }
        const hash = statsHash('custom', dimKey, nextFrom, nextTo);
        history.replaceState(history.state || { eggDepth: currentDepth, from: null }, '', hash);
        renderStats(new URLSearchParams(hash.split('?')[1] || ''));
      });
    }
  }

  async function renderStats(params) {
    const token = ++state.renderToken;
    const query = params || new URLSearchParams();
    const today = C.todayLocal();
    const rangeKeys = STATS_RANGES.map(function (item) { return item.key; });
    const dimKeys = STATS_DIMS.map(function (item) { return item.key; });
    const rangeKey = rangeKeys.indexOf(query.get('range')) >= 0 ? query.get('range') : 'today';
    const dimKey = dimKeys.indexOf(query.get('dim')) >= 0 ? query.get('dim') : 'customer';
    let from = query.get('from') || '';
    let to = query.get('to') || '';

    if (rangeKey === 'custom' && (!C.isDateString(from) || !C.isDateString(to))) {
      from = C.addDays(today, -6);
      to = today;
      history.replaceState(history.state || { eggDepth: currentDepth, from: null }, '', statsHash(rangeKey, dimKey, from, to));
    }

    const range = C.statsRange(rangeKey, today, from, to);

    setScreen({
      title: '统计',
      tab: 'more',
      back: '#/more',
      html: statsShellHtml(rangeKey, dimKey, from, to, range, null)
    });
    bindStatsControls(rangeKey, dimKey, from, to);

    let orders = [];
    let lines = [];
    let prevOrders = [];
    let prevLines = [];
    let failure = '';
    const prevRange = statsPreviousRange(rangeKey, range);
    try {
      orders = await DB.getOrdersBetween(range.start, range.end);
      if (orders.length) lines = await DB.getOrderLinesForOrders(orders.map(function (o) { return o.id; }));
      if (prevRange.start && prevRange.end) {
        prevOrders = await DB.getOrdersBetween(prevRange.start, prevRange.end);
        if (prevOrders.length) prevLines = await DB.getOrderLinesForOrders(prevOrders.map(function (o) { return o.id; }));
      }
    } catch (err) {
      failure = errorText(err);
    }

    if (token !== state.renderToken) return;

    if (failure) {
      setScreen({
        title: '统计',
        tab: 'more',
        back: '#/more',
        html: '<div class="empty"><div class="empty-icon">' + icon('chart') + '</div><h3>统计失败</h3><p>' + esc(failure) + '</p><button type="button" class="btn btn-secondary mt-16" data-nav="#/stats">重试</button></div>'
      });
      return;
    }

    const view = buildStatsView(orders, lines, dimKey, range);
    const comparison = {
      current: { orderCount: view.orderCount, boxes: view.totalBoxes, trays: view.totalTrays },
      previous: statsSummaryOf(prevOrders, prevLines),
      range: prevRange,
      label: prevRange.label
    };
    setScreen({
      title: '统计',
      tab: 'more',
      back: '#/more',
      html: statsShellHtml(rangeKey, dimKey, from, to, range, view, comparison)
    });
    bindStatsControls(rangeKey, dimKey, from, to);

    const exportButton = document.getElementById('stats-export');
    if (exportButton) {
      exportButton.addEventListener('click', async function () {
        const text = statsCsvText(view, dimKey, range);
        const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
        const filename = '鸡蛋送货统计-' + statsDimLabel(dimKey) + '-' + range.start + '至' + range.end + '.csv';
        const result = await saveFile(blob, filename, '鸡蛋送货统计');
        if (result === 'cancelled') toast('已取消导出');
        else if (result === 'shared') toast('已打开分享');
        else toast('CSV 已导出');
      });
    }
  }

  /* ---------------- 数据备份 ---------------- */

  function backupDue(lastBackupAt) {
    if (!lastBackupAt) return { due: true, days: 0, never: true };
    const d = new Date(lastBackupAt);
    if (isNaN(d.getTime())) return { due: true, days: 0, never: true };
    const days = C.daysBetween(C.dateToLocalString(d), C.todayLocal());
    return { due: days >= 7, days: Math.max(0, days), never: false };
  }

  function backupAgeText(iso) {
    if (!iso) return '还没备份过';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '还没备份过';
    const days = C.daysBetween(C.dateToLocalString(d), C.todayLocal());
    if (days <= 0) return '今天 ' + C.formatTime(iso);
    if (days === 1) return '昨天 ' + C.formatTime(iso);
    return days + ' 天前';
  }

  function backupTimeText(iso) {
    if (!iso) return '未知时间';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '未知时间';
    return C.formatDateFull(C.dateToLocalString(d)) + ' ' + C.formatTime(iso);
  }

  function backupTimeISO(iso) {
    if (iso) {
      const d = new Date(iso);
      if (!isNaN(d.getTime())) return d.toISOString();
    }
    return C.nowISO();
  }

  function backupFilename() {
    const d = new Date();
    return '鸡蛋送货备份-' + C.dateToLocalString(d) + '-' +
      C.pad2(d.getHours()) + C.pad2(d.getMinutes()) + '.json';
  }

  function readFileText(file) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || '')); };
      reader.onerror = function () { reject(reader.error || new Error('文件读取失败')); };
      reader.readAsText(file);
    });
  }

  function buildBackupPayload(data) {
    const names = ['areas', 'customers', 'products', 'customerPrices', 'orders', 'orderLines', 'settings'];
    const counts = {};
    names.forEach(function (name) {
      counts[name] = (data[name] || []).length;
    });
    const exportedAt = C.nowISO();
    return {
      format: 'egg-delivery-backup',
      version: 3,
      appVersion: APP_VERSION,
      exportedAt: exportedAt,
      counts: counts,
      data: data
    };
  }

  async function renderBackup() {
    const token = ++state.renderToken;
    setScreen({
      title: '数据备份',
      tab: 'more',
      back: '#/more',
      html: '<div class="empty"><div class="empty-icon">' + icon('cloud') + '</div><h3>正在读取备份信息…</h3></div>'
    });

    let counts;
    let lastBackupAt;
    let data;
    try {
      const results = await Promise.all([
        DB.getCounts(),
        DB.getSetting('lastBackupAt', ''),
        DB.exportAll()
      ]);
      counts = results[0];
      lastBackupAt = results[1];
      data = results[2];
    } catch (err) {
      if (token !== state.renderToken) return;
      setScreen({
        title: '数据备份',
        tab: 'more',
        back: '#/more',
        html: '<div class="empty"><div class="empty-icon">' + icon('cloud') + '</div><h3>读取失败</h3><p>' + esc(errorText(err)) + '</p><button type="button" class="btn btn-secondary mt-16" data-nav="#/backup">重试</button></div>'
      });
      return;
    }

    if (token !== state.renderToken) return;

    const due = backupDue(lastBackupAt);
    const reminder = due.due
      ? '<div class="banner"><div class="banner-main"><strong>' +
        (due.never ? '还没备份过' : '已经 ' + due.days + ' 天没备份了') +
        '</strong>数据只在这台手机，建议每周导出一次。</div></div>'
      : '';

    const html =
      '<div class="card">' +
      '<div class="settings-row"><span class="muted">上次备份</span><strong>' + esc(backupAgeText(lastBackupAt)) + '</strong></div>' +
      '<div class="settings-row"><span class="muted">数据量</span><strong>' + (counts.customers || 0) + ' 客户 · ' + (counts.orders || 0) + ' 订单 · ' + (counts.orderLines || 0) + ' 明细</strong></div>' +
      '</div>' +
      reminder +
      '<div class="section">' +
      '<button type="button" class="btn btn-primary btn-block btn-lg" id="backup-export">导出备份文件</button>' +
      '<div class="small muted mt-8" style="text-align:center;">iPhone 上会打开分享，可存到“文件”或发给自己。</div>' +
      '<button type="button" class="btn btn-secondary btn-block mt-16" id="backup-import">导入备份（覆盖现有数据）</button>' +
      '<input type="file" id="backup-file" accept=".json,application/json" class="hidden">' +
      '</div>' +
      '<div class="card mt-16">' +
      '<div class="card-title">备份里有什么</div>' +
      '<div class="small" style="line-height:1.75;">' +
      '客户姓名、电话、地址、订单和金额。<br>' +
      '文件只存在你自己选择的位置，App 不会上传。<br>' +
      '<strong>不要发到群里</strong>；换手机或换网址前，先导出备份。' +
      '</div></div>';

    setScreen({
      title: '数据备份',
      tab: 'more',
      back: '#/more',
      html: html
    });

    const exportButton = document.getElementById('backup-export');
    exportButton.addEventListener('click', async function () {
      const payload = buildBackupPayload(data);
      const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
      const result = await saveFile(blob, backupFilename(), '鸡蛋送货备份');
      if (result === 'cancelled') {
        toast('已取消备份');
        return;
      }
      try {
        await DB.setSetting('lastBackupAt', payload.exportedAt);
        toast('备份已导出');
        renderBackup();
      } catch (err) {
        toast('备份已导出，但记录时间失败：' + errorText(err));
      }
    });

    const fileInput = document.getElementById('backup-file');
    document.getElementById('backup-import').addEventListener('click', function () {
      fileInput.click();
    });

    fileInput.addEventListener('change', async function () {
      const file = fileInput.files && fileInput.files[0];
      fileInput.value = '';
      if (!file) return;

      if (file.size > 50 * 1024 * 1024) {
        await dialog({ title: '文件太大', message: '这个文件超过 50 MB，请确认是不是选错了文件。' });
        return;
      }

      let payload;
      try {
        const text = await readFileText(file);
        payload = JSON.parse(text);
      } catch (err) {
        await dialog({ title: '打不开这个文件', message: '不是有效的 JSON 备份文件，或者文件已经损坏。' });
        return;
      }

      if (!payload || payload.format !== 'egg-delivery-backup') {
        await dialog({ title: '不是本 App 的备份', message: '请选择文件名以“鸡蛋送货备份-”开头的 .json 文件。' });
        return;
      }

      if (Number(payload.version) > 3) {
        await dialog({ title: '备份文件版本太新', message: '这个备份来自更新版本的 App，请先更新 App 再恢复。' });
        return;
      }

      const validation = DB.validateBackupData(payload.data);
      if (!validation.ok) {
        await dialog({ title: '备份文件有问题', message: validation.message });
        return;
      }

      const backupCounts = validation.counts;
      const messageHtml =
        '备份时间：' + esc(backupTimeText(payload.exportedAt)) + '<br>' +
        '备份里有 <strong>' + backupCounts.customers + ' 客户 · ' + backupCounts.orders + ' 订单 · ' + backupCounts.orderLines + ' 明细</strong>。' +
        '<br><br>导入后，手机里现在的 <strong>' + (counts.customers || 0) + ' 客户 / ' + (counts.orders || 0) + ' 订单</strong>会被全部替换，' +
        '<strong>不能撤销</strong>。建议先导出当前数据。';

      const ok = await dialog({
        title: '导入并覆盖现有数据？',
        messageHtml: messageHtml,
        actions: [
          { label: '取消', value: false },
          { label: '导入并覆盖', value: true, danger: true }
        ]
      });
      if (!ok) return;

      try {
        await DB.restoreAll(payload.data);
        await DB.setSetting('lastBackupAt', backupTimeISO(payload.exportedAt));
        await DB.setSetting('lastRestoreAt', C.nowISO());
        clearDraft();
        try { localStorage.removeItem(RECENT_KEY); } catch (err) { /* ignore */ }
        await refreshBaseData();
        state.selectedDate = C.todayLocal();
        toast('已恢复：' + backupCounts.customers + ' 客户 · ' + backupCounts.orders + ' 订单', 3000);
        returnTo('#/today');
      } catch (err) {
        toast('恢复失败：' + errorText(err));
      }
    });
  }

  /* ---------------- 更多 ---------------- */

  function renderMore() {
    const activeCustomerCount = activeCustomers().length;
    const activeProductCount = activeProducts().length;
    const groups = [
      {
        title: '客户与商品',
        rows: [
          { iconName: 'users', title: '客户管理', sub: activeCustomerCount + ' 户在用', hash: '#/customers' },
          { iconName: 'tag', title: '行业管理', sub: '新增 / 改名 / 删除客户行业', hash: '#/industries' },
          { iconName: 'tag', title: '品种', sub: activeProductCount + ' 个品种在用', hash: '#/products' }
        ]
      },
      {
        title: '路线与配送',
        rows: [
          { iconName: 'map', title: '片区管理', sub: '片区颜色和默认趟次', hash: '#/areas' },
          { iconName: 'truck', title: '片区路线', sub: '设置每个片区的客户送货顺序', hash: '#/area-route' },
          { iconName: 'truck', title: '排趟', sub: '按区域或单户调整第几趟', hash: '#/plan' }
        ]
      },
      {
        title: '数据与设置',
        rows: [
          { iconName: 'chart', title: '统计', sub: '今天 / 本周 / 本月 / 自定义', hash: '#/stats' },
          { iconName: 'cloud', title: '数据备份', sub: '导出 / 恢复 / 每周提醒', hash: '#/backup' },
          { iconName: 'help', title: '使用说明', sub: '件数规则、总价填写、多单、备份', hash: '#/help' },
          { iconName: 'settings', title: '设置', sub: '版本、数据量、清空测试数据', hash: '#/settings' }
        ]
      }
    ];
    const html = groups.map(function (group) {
      return '<div class="section">' +
        '<div class="section-head"><h2>' + esc(group.title) + '</h2></div>' +
        '<div class="list-card" style="padding:0 14px;">' + group.rows.map(function (row) {
          return '<button type="button" class="list-row" data-nav="' + row.hash + '">' +
            '<span class="avatar" style="--area:#1e3a8a;--area-bg:#eff6ff;">' + icon(row.iconName) + '</span>' +
            '<span class="main"><span class="title">' + esc(row.title) + '</span><span class="sub">' + esc(row.sub) + '</span></span>' +
            '<span class="chev">' + icon('chev') + '</span></button>';
        }).join('') + '</div></div>';
    }).join('') +
      '<div class="small muted" style="text-align:center;padding:24px 0;">鸡蛋送货助手 v' + APP_VERSION + ' · 简化改版</div>';

    setScreen({
      title: '更多',
      tab: 'more',
      html: html
    });
  }

  async function renderTripPlan(options) {
    const opts = options || {};
    const keepScroll = Number.isFinite(opts.scrollY);
    const date = C.isDateString(state.selectedDate) ? state.selectedDate : C.todayLocal();
    let allOrders = [];
    let lines = [];
    try {
      allOrders = await DB.getOrdersByDate(date);
      if (allOrders.length) lines = await DB.getOrderLinesForOrders(allOrders.map(function (order) { return order.id; }));
    } catch (err) {
      toast('读取订单失败：' + errorText(err));
    }
    const counts = countsByOrder(lines);
    const planOrders = allOrders.filter(function (order) { return !order.delivered; });
    const nextTrip = Math.max(1, C.maxTripNo(allOrders) + 1);
    const tripNos = C.tripNumbersOf(planOrders).slice();
    if (tripNos.indexOf(nextTrip) < 0) tripNos.push(nextTrip);
    if (!tripNos.length) tripNos.push(1);
    tripNos.sort(function (a, b) { return a - b; });
    const stats = {};
    tripNos.forEach(function (no) { stats[no] = { count: 0, boxes: 0, trays: 0 }; });
    planOrders.forEach(function (order) {
      const no = C.tripNoOf(order);
      if (!stats[no]) stats[no] = { count: 0, boxes: 0, trays: 0 };
      const count = counts.get(order.id) || { boxes: 0, trays: 0 };
      stats[no].count += 1;
      stats[no].boxes += count.boxes;
      stats[no].trays += count.trays;
    });
    Object.keys(stats).map(Number).forEach(function (no) {
      if (tripNos.indexOf(no) < 0) tripNos.push(no);
    });
    tripNos.sort(function (a, b) { return a - b; });

    const tripCards = tripNos.map(function (no) {
      const item = stats[no] || { count: 0, boxes: 0, trays: 0 };
      const over = item.boxes > state.tricycleCapacity;
      return '<div class="plan-trip' + (over ? ' over' : '') + '"><strong>' + esc(tripLabel(no)) + '</strong><span>' + item.count + ' 单 · ' + numberText(item.boxes) + ' 件 · ' + numberText(item.trays) + ' 盘</span>' +
        (over ? '<span class="plan-warn">三轮车参考 ' + numberText(state.tricycleCapacity) + ' 件</span>' : '') + '</div>';
    }).join('');

    const areaGroups = [];
    const areaMap = new Map();
    C.sortAreas(state.areas).forEach(function (area) { areaMap.set(area.id, []); });
    planOrders.forEach(function (order) {
      const area = areaById(order.areaId) || fallbackArea();
      if (!areaMap.has(area.id)) areaMap.set(area.id, []);
      areaMap.get(area.id).push(order);
    });
    areaMap.forEach(function (orders, areaId) {
      if (orders.length) areaGroups.push({ area: areaById(areaId) || fallbackArea(), orders: orders });
    });

    const areaHtml = areaGroups.map(function (group) {
      const areaOptions = tripNos.map(function (no) {
        return '<option value="' + no + '">' + esc(tripLabel(no)) + '</option>';
      }).join('');
      const areaTotals = group.orders.reduce(function (sum, order) {
        const count = counts.get(order.id) || { boxes: 0, trays: 0 };
        sum.boxes += count.boxes;
        sum.trays += count.trays;
        return sum;
      }, { boxes: 0, trays: 0 });
      const areaSummary = group.orders.length + ' 单 · 共 ' + numberText(areaTotals.boxes) + ' 件' +
        (areaTotals.trays > 0 ? ' · ' + numberText(areaTotals.trays) + ' 盘' : '');
      const rows = group.orders.slice().sort(function (a, b) {
        return C.tripNoOf(a) - C.tripNoOf(b) || (Number(a.seq) || 0) - (Number(b.seq) || 0);
      }).map(function (order) {
        const count = counts.get(order.id) || { boxes: 0, trays: 0 };
        const locked = !!tripLockInfo(date, C.tripNoOf(order));
        const options = tripNos.map(function (no) {
          return '<option value="' + no + '"' + (no === C.tripNoOf(order) ? ' selected' : '') + '>' + esc(tripLabel(no)) + '</option>';
        }).join('');
        return '<div class="plan-order"><div class="plan-order-main"><strong>' + nameWithWechat(order.customerName, orderWechat(order)) + '</strong><span>' + numberText(count.boxes) + ' 件 · ' + numberText(count.trays) + ' 盘</span></div>' +
          (locked ? '<span class="chip chip-orange">已锁定</span>' : '<select class="select plan-order-select" data-plan-order="' + escAttr(order.id) + '">' + options + '</select>') + '</div>';
      }).join('');
      return '<div class="card mt-16"><div class="area-head"><span class="area-dot"></span><span class="area-name">' + esc(group.area.name) + '</span><span class="area-count">' + areaSummary + '</span>' +
        '<select class="select plan-area-select" data-plan-area="' + escAttr(group.area.id) + '"><option value="">整片放入…</option>' + areaOptions + '</select></div>' + rows + '</div>';
    }).join('');

    const html = dateBarHtml('plan-date', date) +
      '<div class="banner blue"><div class="banner-main"><strong>先录单，再排趟</strong>可以整片放入某一趟，也可以单户改趟；已发车锁定的趟不能改。</div></div>' +
      '<div class="card mt-16"><div class="card-title">各趟装载</div>' + tripCards + '</div>' +
      (planOrders.length ? areaHtml : (allOrders.length
        ? '<div class="empty"><div class="empty-icon">' + icon('box') + '</div><h3>这天没有需要排趟的订单</h3><p>已送达的订单会自动隐藏。</p></div>'
        : '<div class="empty"><div class="empty-icon">' + icon('box') + '</div><h3>这天还没有订单</h3></div>'));

    setScreen({
      title: '排趟',
      tab: 'route',
      back: '#/route',
      html: html,
      scroll: !keepScroll
    });
    if (keepScroll) window.scrollTo(0, opts.scrollY);

    bindDateBar('plan-date', function (value) {
      state.selectedDate = value;
      renderTripPlan();
    });

    const assignOrder = async function (orderId, targetTrip) {
      const target = normalizeTripNo(targetTrip, 1);
      const order = allOrders.find(function (item) { return item.id === orderId; });
      if (!order) return false;
      if (tripLockInfo(date, C.tripNoOf(order))) {
        toast('这单所在的趟已锁定，不能改趟');
        return false;
      }
      if (tripLockInfo(date, target)) {
        toast('目标趟已发车锁定，不能放进去');
        return false;
      }
      try {
        const meta = await DB.getTripOrderMeta(date, target);
        const next = Object.assign({}, order, {
          tripNo: target,
          manualOrder: target === C.tripNoOf(order) ? !!order.manualOrder : !!meta.manual,
          seq: target === C.tripNoOf(order) ? order.seq : (meta.manual ? meta.maxSeq + 10 : (Number(order.seq) || 0)),
          updatedAt: C.nowISO()
        });
        await DB.saveOrder(next);
        return true;
      } catch (err) {
        toast('改趟失败：' + errorText(err));
        return false;
      }
    };

    $$('[data-plan-order]').forEach(function (select) {
      select.addEventListener('change', async function () {
        const ok = await assignOrder(select.getAttribute('data-plan-order'), select.value);
        if (ok) {
          await renderTripPlan({ scrollY: window.scrollY });
          toast('已改趟');
        } else {
          renderTripPlan({ scrollY: window.scrollY });
        }
      });
    });

    $$('[data-plan-area]').forEach(function (select) {
      select.addEventListener('change', async function () {
        const target = select.value;
        if (!target) return;
        const areaId = select.getAttribute('data-plan-area');
        const targetTrip = normalizeTripNo(target, 1);
        if (tripLockInfo(date, targetTrip)) {
          toast('目标趟已发车锁定，不能放进去');
          renderTripPlan({ scrollY: window.scrollY });
          return;
        }
        const groupOrders = allOrders.filter(function (order) { return order.areaId === areaId; });
        let moved = 0;
        for (const order of groupOrders) {
          if (tripLockInfo(date, C.tripNoOf(order))) continue;
          if (await assignOrder(order.id, targetTrip)) moved += 1;
        }
        await renderTripPlan({ scrollY: window.scrollY });
        toast(moved ? '已把本片 ' + moved + ' 单放入' + tripLabel(targetTrip) : '没有可移动的订单');
      });
    });
  }

  async function renderAreaRoute(areaParam) {
    const areas = C.sortAreas(state.areas);
    const selectedAreaId = areaParam || (areas[0] ? areas[0].id : '');
    const area = areaById(selectedAreaId) || areas[0] || fallbackArea();
    const customers = state.customers.filter(function (customer) {
      return !customer.archived && customer.areaId === area.id;
    }).sort(function (a, b) {
      const ar = Number(a.routeSeq) > 0 ? Number(a.routeSeq) : 9999;
      const br = Number(b.routeSeq) > 0 ? Number(b.routeSeq) : 9999;
      if (ar !== br) return ar - br;
      return String(a.name || '').localeCompare(String(b.name || ''), 'zh-CN');
    });
    const ordered = customers.slice();

    const tabs = areas.map(function (item) {
      return '<button type="button" class="btn btn-sm ' + (item.id === area.id ? 'btn-primary' : 'btn-secondary') + '" data-nav="#/area-route?area=' + encodeURIComponent(item.id) + '">' + esc(item.name) + '</button>';
    }).join('');

    setScreen({
      title: '片区路线',
      tab: 'more',
      back: '#/more',
      html: '<div class="banner blue"><div class="banner-main"><strong>客户固定送货顺序</strong>按离你的远近排：越靠前越先送。新客户默认排最后，临时某天改动不影响这里。</div></div>' +
        '<div class="row mt-12" style="flex-wrap:wrap;gap:8px;">' + tabs + '</div>' +
        '<div class="card mt-16" style="padding:0 14px;"><div class="area-head"><span class="area-dot"></span><span class="area-name">' + esc(area.name) + '</span><span class="area-count">' + ordered.length + ' 户</span></div><div id="area-route-list"></div></div>' +
        '<button type="button" class="btn btn-primary btn-block mt-16" id="save-area-route">保存顺序</button>'
    });

    const list = document.getElementById('area-route-list');
    const draw = function () {
      list.innerHTML = ordered.length
        ? ordered.map(function (customer, index) {
          return '<div class="list-row" style="padding:10px 0;"><span class="main"><span class="title">' + nameWithWechat(customer.name, customer.wechatName) + '</span><span class="sub">第 ' + (index + 1) + ' 位</span></span>' +
            '<span class="row" style="gap:6px;">' +
            '<button type="button" class="mini-btn" data-route-move="' + escAttr(customer.id) + '" data-direction="-1"' + (index === 0 ? ' disabled' : '') + '>上移</button>' +
            '<button type="button" class="mini-btn" data-route-move="' + escAttr(customer.id) + '" data-direction="1"' + (index === ordered.length - 1 ? ' disabled' : '') + '>下移</button>' +
            '</span></div>';
        }).join('')
        : '<div class="empty" style="padding:24px 0;"><p>这个片区还没有客户</p></div>';
      $$('[data-route-move]').forEach(function (button) {
        button.addEventListener('click', function () {
          const id = button.getAttribute('data-route-move');
          const direction = Number(button.getAttribute('data-direction'));
          const index = ordered.findIndex(function (customer) { return customer.id === id; });
          const target = index + direction;
          if (index < 0 || target < 0 || target >= ordered.length) return;
          const temp = ordered[index];
          ordered[index] = ordered[target];
          ordered[target] = temp;
          draw();
        });
      });
    };
    draw();

    document.getElementById('save-area-route').addEventListener('click', async function () {
      if (!ordered.length) {
        toast('这个片区还没有客户');
        return;
      }
      const now = C.nowISO();
      const updates = ordered.map(function (customer, index) {
        return Object.assign({}, customer, { routeSeq: (index + 1) * 10, updatedAt: now });
      });
      try {
        await DB.saveCustomers(updates);
        const routeMap = {};
        updates.forEach(function (customer) { routeMap[customer.id] = customer.routeSeq; });
        const date = C.isDateString(state.selectedDate) ? state.selectedDate : C.todayLocal();
        const orders = await DB.getOrdersByDate(date);
        const changed = orders.filter(function (order) {
          return routeMap[order.customerId] !== undefined &&
            !order.manualOrder &&
            !tripLockInfo(date, C.tripNoOf(order));
        }).map(function (order) {
          return Object.assign({}, order, { seq: routeMap[order.customerId], updatedAt: now });
        });
        if (changed.length) await DB.saveOrders(changed);
        await refreshBaseData();
        toast('客户顺序已保存，今天的订单也按新顺序排好了');
        await renderAreaRoute(area.id);
      } catch (err) {
        toast('保存失败：' + errorText(err));
      }
    });
  }

  async function renderIndustries() {
    const list = (state.industries && state.industries.length ? state.industries : INDUSTRIES).slice();
    const rows = list.map(function (name) {
      const used = state.customers.filter(function (c) { return c.industry === name; }).length;
      return '<div class="list-row" style="align-items:center;">' +
        '<span class="main"><span class="title">' + esc(name) + '</span><span class="sub">' + used + ' 个客户在用</span></span>' +
        '<span class="row" style="gap:6px;">' +
        '<button type="button" class="mini-btn" data-edit-industry="' + escAttr(name) + '">改名</button>' +
        '<button type="button" class="mini-btn danger" data-delete-industry="' + escAttr(name) + '">删除</button>' +
        '</span></div>';
    }).join('');

    setScreen({
      title: '行业管理',
      tab: 'more',
      back: '#/more',
      html: '<div class="banner blue"><div class="banner-main"><strong>行业是客户档案里的下拉选项</strong>改名会同步更新已有客户；删除后老客户保留原行业，新客户选不到。</div></div>' +
        '<div class="list-card" style="padding:0 14px;">' + (rows || '<div class="empty" style="padding:24px 0;">还没有行业</div>') + '</div>',
      actions: '<button type="button" class="btn btn-sm btn-primary" id="add-industry-top">新增</button>'
    });

    async function saveIndustryList(nextList) {
      await DB.setSetting('industries', nextList);
      state.industries = nextList.slice();
    }

    function openIndustryEditor(oldName) {
      const isEdit = typeof oldName === 'string' && oldName !== '';
      const sheet = openModal(
        '<div class="modal-head"><h2>' + (isEdit ? '行业改名' : '新增行业') + '</h2><button type="button" class="icon-btn" data-modal-close aria-label="关闭">' + icon('close') + '</button></div>' +
        '<div class="field"><label for="industry-name">行业名称</label><input class="input" id="industry-name" type="text" value="' + escAttr(isEdit ? oldName : '') + '" placeholder="例如：餐饮"></div>' +
        (isEdit ? '<div class="small muted mb-12">改名会同步更新已有客户的行业。</div>' : '') +
        '<button type="button" class="btn btn-primary btn-block" id="industry-save">保存</button>',
        { focus: false }
      );
      sheet.querySelector('#industry-save').addEventListener('click', async function () {
        const name = sheet.querySelector('#industry-name').value.trim();
        if (!name) {
          toast('请填行业名称');
          return;
        }
        const base = (state.industries && state.industries.length ? state.industries : INDUSTRIES).slice();
        if (base.some(function (item) { return item === name && item !== oldName; })) {
          toast('已经有这个行业');
          return;
        }
        let nextList;
        if (isEdit) {
          nextList = base.map(function (item) { return item === oldName ? name : item; });
        } else {
          nextList = base.concat([name]);
        }
        try {
          await saveIndustryList(nextList);
          if (isEdit && name !== oldName) {
            const now = C.nowISO();
            const changed = state.customers.filter(function (c) { return c.industry === oldName; }).map(function (c) {
              return Object.assign({}, c, { industry: name, updatedAt: now });
            });
            if (changed.length) await DB.saveCustomers(changed);
          }
          await refreshBaseData();
          closeModal();
          renderIndustries();
          toast(isEdit ? '行业已改名' : '行业已添加');
        } catch (err) {
          toast('保存失败：' + errorText(err));
        }
      });
    }

    const topAdd = document.getElementById('add-industry-top');
    if (topAdd) topAdd.addEventListener('click', function () { openIndustryEditor(''); });

    $$('[data-edit-industry]').forEach(function (button) {
      button.addEventListener('click', function () {
        openIndustryEditor(button.getAttribute('data-edit-industry'));
      });
    });
    $$('[data-delete-industry]').forEach(function (button) {
      button.addEventListener('click', async function () {
        const name = button.getAttribute('data-delete-industry');
        const used = state.customers.filter(function (c) { return c.industry === name; }).length;
        const ok = await confirmDialog(
          '删除行业“' + name + '”？',
          used
            ? '有 ' + used + ' 个客户还在用这个行业。删除后他们保留原行业，只是新客户选不到。'
            : '删除后新客户选不到这个行业。',
          { confirmText: '删除', danger: true }
        );
        if (!ok) return;
        try {
          const base = (state.industries && state.industries.length ? state.industries : INDUSTRIES).slice();
          await saveIndustryList(base.filter(function (item) { return item !== name; }));
          await refreshBaseData();
          renderIndustries();
          toast('行业已删除');
        } catch (err) {
          toast('删除失败：' + errorText(err));
        }
      });
    });
  }

  async function renderSettings() {
    const token = ++state.renderToken;
    let counts = {};
    let estimate = null;
    let lastBackup = '';
    let boardTrolley = true;
    let tricycleCapacity = 20;
    let cartCapacity = 4;
    try {
      const results = await Promise.all([
        DB.getCounts(),
        navigator.storage && navigator.storage.estimate ? navigator.storage.estimate() : Promise.resolve(null),
        DB.getSetting('lastBackupAt', ''),
        DB.getSetting('boardTrolleyReminder', true),
        DB.getSetting('tricycleCapacity', 20),
        DB.getSetting('cartCapacity', 4)
      ]);
      counts = results[0];
      estimate = results[1];
      lastBackup = results[2];
      boardTrolley = results[3] !== false;
      tricycleCapacity = Math.max(1, Math.floor(Number(results[4]) || 20));
      cartCapacity = Math.max(1, Math.floor(Number(results[5]) || 4));
    } catch (err) {
      toast('读取设置失败：' + errorText(err));
    }
    if (token !== state.renderToken) return;

    const storageText = estimate && estimate.usage !== undefined
      ? (estimate.usage / 1024 / 1024).toFixed(1) + ' MB' + (estimate.quota ? ' / ' + (estimate.quota / 1024 / 1024 / 1024).toFixed(1) + ' GB' : '')
      : '系统未提供';

    const html =
      '<div class="card">' +
      '<div class="settings-row"><span class="muted">版本</span><strong>v' + APP_VERSION + '（简化改版）</strong></div>' +
      '<div class="settings-row"><span class="muted">客户</span><strong>' + (counts.customers || 0) + ' 户</strong></div>' +
      '<div class="settings-row"><span class="muted">品种</span><strong>' + (counts.products || 0) + ' 个</strong></div>' +
      '<div class="settings-row"><span class="muted">订单</span><strong>' + (counts.orders || 0) + ' 张</strong></div>' +
      '<div class="settings-row"><span class="muted">明细</span><strong>' + (counts.orderLines || 0) + ' 行</strong></div>' +
      '<div class="settings-row"><span class="muted">已用存储</span><strong>' + esc(storageText) + '</strong></div>' +
      '<div class="settings-row"><span class="muted">上次备份</span><strong>' + esc(lastBackup ? backupAgeText(lastBackup) : '还没备份过') + '</strong></div>' +
      '</div>' +
      '<div class="banner blue mt-16"><div class="banner-main"><strong>数据只在这台手机里</strong>记得每周导出备份；换手机前先备份。</div></div>' +
      '<div class="card mt-16"><label class="checkline"><input type="checkbox" id="board-trolley" ' + (boardTrolley ? 'checked' : '') + '> 发车提醒带板车</label></div>' +
      '<div class="card mt-16"><div class="card-title">车辆参考容量</div>' +
      '<div class="settings-row"><span class="muted">三轮车（件）</span><input class="input" id="tricycle-capacity" type="number" inputmode="numeric" min="1" value="' + tricycleCapacity + '" style="max-width:110px;"></div>' +
      '<div class="settings-row"><span class="muted">板车每次（件）</span><input class="input" id="cart-capacity" type="number" inputmode="numeric" min="1" value="' + cartCapacity + '" style="max-width:110px;"></div>' +
      '<div class="small muted mt-8">只做提醒，不强制拦截；散盘另算。</div></div>' +
      '<div class="section"><button type="button" class="btn btn-danger btn-block" id="clear-test-data">清空所有业务数据</button>' +
      '<div class="small muted mt-8">会删除客户、品种、订单；片区保留。清空前请先导出备份，清空后不能恢复。</div></div>';

    setScreen({
      title: '设置',
      tab: 'more',
      back: '#/more',
      html: html
    });

    const tricycleInput = document.getElementById('tricycle-capacity');
    if (tricycleInput) {
      tricycleInput.addEventListener('change', async function () {
        const value = Math.max(1, Math.floor(Number(tricycleInput.value) || 20));
        tricycleInput.value = value;
        try {
          await DB.setSetting('tricycleCapacity', value);
          state.tricycleCapacity = value;
          toast('三轮车容量已保存');
        } catch (err) { toast('保存失败：' + errorText(err)); }
      });
    }
    const cartInput = document.getElementById('cart-capacity');
    if (cartInput) {
      cartInput.addEventListener('change', async function () {
        const value = Math.max(1, Math.floor(Number(cartInput.value) || 4));
        cartInput.value = value;
        try {
          await DB.setSetting('cartCapacity', value);
          state.cartCapacity = value;
          toast('板车容量已保存');
        } catch (err) { toast('保存失败：' + errorText(err)); }
      });
    }
    const boardToggle = document.getElementById('board-trolley');
    if (boardToggle) {
      boardToggle.addEventListener('change', async function () {
        try {
          await DB.setSetting('boardTrolleyReminder', boardToggle.checked);
          toast(boardToggle.checked ? '发车会提醒带板车' : '已关闭带板车提醒');
        } catch (err) {
          toast('保存失败：' + errorText(err));
        }
      });
    }

    document.getElementById('clear-test-data').addEventListener('click', async function () {
      const first = await confirmDialog('清空所有业务数据？', '客户、品种、订单都会删除，片区保留。建议先导出备份。', { confirmText: '继续', danger: true });
      if (!first) return;
      const second = await confirmDialog('再确认一次', '真的要清空所有业务数据吗？这个操作不能恢复。', { confirmText: '确定清空', danger: true });
      if (!second) return;
      try {
        await DB.clearBusinessData();
        await DB.setSetting('tripLocks', {});
        await DB.setSetting('tripClosed', {});
        state.tripLocks = {};
        state.tripClosed = {};
        state.unlockedTrip = null;
        clearDraft();
        await refreshBaseData();
        state.selectedDate = C.todayLocal();
        toast('已清空所有业务数据');
        returnTo('#/today');
      } catch (err) {
        toast('清空失败：' + errorText(err));
      }
    });
  }

  function renderHelp() {
    const html =
      '<div class="card"><div class="card-title">每天怎么用</div><div class="small" style="line-height:1.8;">' +
      '1. 微信接单后，点底部“录单”。<br>' +
      '2. 选客户，点常订品种，改数量。<br>' +
      '3. 检查件数，点“保存”；金额和重量不在这里填。<br>' +
      '4. 点“去装车”，选第几趟，按装车顺序装货；按重量品种逐件称重，现金客户填金额，装好一单勾一单。<br>' +
      '5. 点“发车”（会提醒带板车），本趟自动锁定，进入片区送货列表，勾选确认送达。<br>' +
      '6. 一趟送完回仓库，切到下一趟继续装、继续送。<br>' +
      '7. 收工在“今日”看订单数、全天件数、整件/散盘和现金待收。' +
      '</div></div>' +
      '<div class="card"><div class="card-title">一天多趟怎么用</div><div class="small" style="line-height:1.8;">' +
      '录单时，“第几趟”默认跟片区；客户临时加单，可以改到别的趟。<br>' +
      '装车页、送货页顶部点“第 1 趟 / 第 2 趟…”切换，每趟单独装车、单独发车、单独看件数。<br>' +
      '每趟先看本趟件数；今日页再看全天订单和现金待收。<br>' +
      '默认按片区集中送；需要跨片区调整时，点“调整顺序”上移/下移，再点“恢复片区顺序”可还原。' +
      '</div></div>' +
      '<div class="card"><div class="card-title">装车和送货怎么用</div><div class="small" style="line-height:1.8;">' +
      '装车页默认是倒序：本趟第 1 站最后装，最后一站最先装。<br>' +
      '装车卡显示全部品种和每件斤数；散盘品种称重只填一个总重（例如 3 盘共 10 斤）；称重弹窗顶部有“下一件”按钮；顶部显示三轮车参考件数、散盘和送货单总数，并默认展开“本趟盐蛋 / 皮蛋、本趟散盘、送货单”三块汇总；点散盘里的客户名字可直接打开该客户称重弹窗；上完最后一户在下面点发车。<br>' +
      '临时加单会排在本趟最后；点“调整顺序”会自动显示送货顺序，改完点“完成调整”自动回装车顺序。<br>' +
      '点发车会弹出“发车前检查”（未称重蓝色、未填金额橙色、板车暗红），确认后本趟默认全部已装车并锁定，直接进入本趟清单；要改订单/斤数点“解锁修改”；现金金额发车后、结束后都可以直接补录，不用解锁；本趟清单有户数/装车件数汇总和客户编号，点 copy 复制文字给同事。<br>' +
      '送货页按片区集中，片区标题显示单数、件数和散盘；订单行显示全部品种、斤数和右上方件数；点客户名看电话、地图、明细；勾选直接确认送达；取消勾选会先弹撤销提示；送达后整单文字划线。<br>' +
      '整趟送完忘记勾，列表最下面、结束送货上面有“剩余 N 户全部确认送达”，确认后一次全部标记。<br>' +
      '送完在列表最下面点“结束送货”；结束后不能再勾送达，但仍然可以补收款，也有小字“恢复送货”可纠错。<br>' +
      '回收用 <strong>● 盘</strong> / <strong>▭ 箱+盘</strong> 图标提醒，只显示、不用勾。' +
      '</div></div>' +
      '<div class="card"><div class="card-title">路线和排趟</div><div class="small" style="line-height:1.8;">' +
      '更多 → 片区路线：设置每个片区客户的固定送货顺序，越靠前越先送。<br>' +
      '更多 → 排趟：录完订单后，按区域整片放入某一趟，或单户改趟；已送达的订单会自动隐藏，只排还没送的；已发车锁定的趟不能改。<br>' +
      '设置里可以改三轮车约 20 件、板车每次约 4 件的参考容量。<br>' +
      '</div></div>' +
      '<div class="card"><div class="card-title">件数怎么算</div><div class="small" style="line-height:1.8;">' +
      '整箱：单位“件”，数量就是件数。例如白蛋 5 件 = 5 件。<br>' +
      '散装盘：单位“盘”，一行只算 1 件，不管几盘。例如绿蛋 3 盘 = 1 件。<br>' +
      '同一张单里，同一个品种同一个单位会自动合并，不会算多。' +
      '</div></div>' +
      '<div class="card"><div class="card-title">重量和金额怎么填</div><div class="small" style="line-height:1.8;">' +
      '录单只填品种和数量，不填金额、不填斤数。<br>' +
      '品种分“按重量”和“一口价”：按重量品种在装车页逐件填斤数，一口价品种不称重；两种都不需要单价。<br>' +
      '只有现金客户在装车页填整单金额；微信/月结不填。金额可以留空，发车前会提醒。' +
      '</div></div>' +
      '<div class="card"><div class="card-title">一天可以多单</div><div class="small" style="line-height:1.8;">' +
      '同一个客户同一天可以建多张订单。选这个客户时，会问“加原单”还是“新建一单”。<br>' +
      '当天已经有 2 张以上时，会问“加最近一单”；要打开指定的单，回今日列表点那一张。<br>' +
      '今日和送货列表会在客户名旁标“第 N 单”，避免看错。' +
      '</div></div>' +
      '<div class="card"><div class="card-title">收款和回收怎么看</div><div class="small" style="line-height:1.8;">' +
      '客户档案里勾了“￥ 现场收现金”，送货页才会显示 ￥ 和应收金额。<br>' +
      '点 ￥ 填“本次收回金额”，默认剩余全部；少收显示差额，不记欠款。<br>' +
      '不勾就是微信转账，送货页不显示收款。<br>' +
      '回收偏好：<strong>● 盘</strong> = 只收蛋盘，<strong>▭ 箱+盘</strong> = 箱和蛋盘都收；图标只显示提醒。' +
      '</div></div>' +
      '<div class="card"><div class="card-title">统计和 CSV</div><div class="small" style="line-height:1.8;">' +
      '更多 → 统计。可以看今天、本周、本月或自定义日期；按客户、片区、品种汇总，不再按趟次。<br>' +
      '按整件从高到低排序，散盘单独显示；客户行显示片区、最近订购和平均每次；现金金额只放在汇总条，不参与排序。<br>' +
      '统计页还会显示和上一周期的对比，以及每日整件/散盘趋势。<br>' +
      '底部点“导出当前统计 CSV”，会打开分享或直接下载，Excel 能打开。' +
      '</div></div>' +
      '<div class="card"><div class="card-title">备份和恢复</div><div class="small" style="line-height:1.8;">' +
      '更多 → 数据备份 → 导出备份文件。iPhone 上可以存到“文件”或发给自己。<br>' +
      '建议每周备份一次；超过 7 天，今日页会提醒。<br>' +
      '换手机或换网址：先在旧手机导出，再在新手机打开同一个网址导入。<br>' +
      '导入是覆盖：手机现在的数据会被备份文件全部替换，不能撤销。导入前先导出当前数据。' +
      '</div></div>' +
      '<div class="card"><div class="card-title">加到主屏幕和离线</div><div class="small" style="line-height:1.8;">' +
      'Safari 打开网址 → 底部分享 → 添加到主屏幕。<br>' +
      '第一次打开需要联网；之后断网也能打开，数据仍然在手机里。<br>' +
      '不要清除 Safari 的网站数据，否则本地订单会一起消失。' +
      '</div></div>' +
      '<div class="card"><div class="card-title">数据安全</div><div class="small" style="line-height:1.8;">' +
      '数据存在这台手机的浏览器里，不上传云端；公开的网页只有代码，没有你的客户数据。<br>' +
      '备份文件里有客户姓名、电话、地址和金额，自己保管，不要发群。' +
      '</div></div>';

    setScreen({
      title: '使用说明',
      tab: 'more',
      back: '#/more',
      html: html
    });
  }

  function renderPlaceholder(title, message, tab) {
    const html = '<div class="empty"><div class="empty-icon">' + icon('box') + '</div><h3>' + esc(title) + '</h3><p>' + esc(message) + '</p><button type="button" class="btn btn-secondary mt-16" data-nav="#/more">回更多</button></div>';
    setScreen({
      title: title,
      tab: tab || 'more',
      back: '#/more',
      html: html
    });
  }

  /* ---------------- 送货日期条 ---------------- */

  function dateBarHtml(inputId, date) {
    const today = C.todayLocal();
    return '<div class="date-bar">' +
      '<label class="small muted" for="' + inputId + '">送货日期</label>' +
      '<input class="input date-input" id="' + inputId + '" type="date" value="' + escAttr(date) + '">' +
      (date !== today ? '<button type="button" class="btn btn-sm btn-secondary" data-date-today="' + inputId + '">今天</button>' : '') +
      '</div>';
  }

  function bindDateBar(inputId, onDate) {
    const input = document.getElementById(inputId);
    if (input) {
      input.addEventListener('change', function () {
        if (C.isDateString(input.value)) onDate(input.value);
      });
    }
    const todayButton = document.querySelector('[data-date-today="' + inputId + '"]');
    if (todayButton) {
      todayButton.addEventListener('click', function () {
        onDate(C.todayLocal());
      });
    }
  }

  /* ---------------- 装车 ---------------- */

  function countsForLines(lines) {
    let boxes = 0;
    let trays = 0;
    (lines || []).forEach(function (line) {
      const qty = Number(line.qty) || 0;
      if (C.normalizeUnit(line.unit) === '盘') trays += qty;
      else boxes += qty;
    });
    return { boxes: boxes, trays: trays };
  }

  function countsByOrder(lines) {
    const map = new Map();
    (lines || []).forEach(function (line) {
      if (!map.has(line.orderId)) map.set(line.orderId, []);
      map.get(line.orderId).push(line);
    });
    const result = new Map();
    map.forEach(function (orderLines, orderId) {
      result.set(orderId, countsForLines(orderLines));
    });
    return result;
  }

  function routeLoadLabel(loadingPos, total) {
    if (total <= 1) return '本趟唯一一单';
    if (loadingPos >= total) return '本趟最后装';
    if (loadingPos <= 1) return '本趟最先装';
    return '本趟第 ' + loadingPos + ' 位装';
  }

  function routeCardHtml(order, area, total, isFirst, isLast, sorting, lines, locked) {
    const delivered = !!order.delivered;
    const loaded = delivered || !!order.loaded;
    const loadLabel = routeLoadLabel(order.loadingPos, total);
    const loadClass = order.loadingPos >= total ? ' last' : (order.loadingPos <= 1 ? ' first' : '');
    const noteHtml = order.note
      ? '<span class="route-note">备注：' + esc(order.note) + '</span>'
      : '';
    const flagHtml = routeFlagsHtml(order);
    const weighed = (lines || []).filter(function (line) { return line.pricingType === 'weight'; });
    const weightTotal = C.sumBy(weighed, function (line) { return weightCountForLine(line.qty, line.unit); });
    const weightDone = C.sumBy(weighed, function (line) {
      return normalizeWeights(line.weights, line.qty, line.unit).filter(function (value) { return value !== null; }).length;
    });
    const amountLabel = C.orderHasAmount(order) ? money(order.totalAmount) : '未填';
    const lineRows = (lines || []).map(function (line) {
      const weights = lineWeightText(line);
      return '<span class="route-line"><span class="route-line-title">' + esc(lineQtyText(line)) + '</span>' +
        (line.pricingType === 'weight'
          ? '<span class="route-line-weights">' + esc(weights) + '</span>'
          : '<span class="route-line-fixed">一口价</span>') +
        '</span>';
    }).join('');
    const lineBlock = lineRows ? '<span class="route-lines">' + lineRows + '</span>' : '';
    const extraButtons = [];
    if (weightTotal > 0) {
      extraButtons.push('<button type="button" class="mini-btn" data-weigh-order="' + escAttr(order.id) + '"' + (locked ? ' disabled' : '') + '>称重 ' + weightDone + '/' + weightTotal + '</button>');
    }
    if (C.isCash(order)) {
      extraButtons.push('<button type="button" class="mini-btn" data-amount-order="' + escAttr(order.id) + '">金额 ' + esc(amountLabel) + '</button>');
    }
    const extraHtml = extraButtons.length
      ? '<div class="route-form-row">' + extraButtons.join('') + '</div>'
      : '';
    const checkboxHtml = sorting
      ? ''
      : '<label class="load-toggle' + (delivered || locked ? ' disabled' : '') + '">' +
        '<input type="checkbox" data-load-toggle="' + escAttr(order.id) + '"' + (loaded ? ' checked' : '') + (delivered || locked ? ' disabled' : '') + '>' +
        '<span>' + (delivered ? '已送' : '已装') + '</span>' +
        '</label>';
    const sortHtml = sorting
      ? '<div class="route-sort-row">' +
        '<div class="route-sort-actions">' +
        '<button type="button" class="btn btn-sm btn-secondary" data-move-order="' + escAttr(order.id) + '" data-direction="-1"' + (isFirst ? ' disabled' : '') + '>上移</button>' +
        '<button type="button" class="btn btn-sm btn-secondary" data-move-order="' + escAttr(order.id) + '" data-direction="1"' + (isLast ? ' disabled' : '') + '>下移</button>' +
        '</div>' +
        '<div class="tiny muted">只在本趟内移动</div>' +
        '</div>'
      : '';

    return '<div class="route-card" data-order-id="' + escAttr(order.id) + '" data-delivery-pos="' + order.deliveryPos + '" data-loading-pos="' + order.loadingPos + '" style="' + areaStyle(area) + '">' +
      '<div class="route-badges">' +
      '<span class="station-badge">第 ' + order.deliveryPos + ' 站</span>' +
      '<span class="load-badge' + loadClass + '">' + esc(loadLabel) + '</span>' +
      '</div>' +
      '<div class="route-body">' +
      '<button type="button" class="route-main" data-nav="#/order/' + escAttr(order.id) + '">' +
      '<span class="route-title">' + nameWithWechat(order.customerName, orderWechat(order)) + '</span>' +
      '<span class="route-sub">' + esc(area.name) + ((lines && lines.length) ? '' : ' · ' + esc(order.summary || '查看明细')) + '</span>' +
      lineBlock +
      noteHtml +
      (flagHtml ? '<span class="status-row">' + flagHtml + '</span>' : '') +
      '</button>' +
      '<div class="route-side">' +
      '<span class="route-pieces">' + numberText(order.totalPieces) + ' 件</span>' +
      checkboxHtml +
      '</div>' +
      '</div>' +
      extraHtml +
      sortHtml +
      '</div>';
  }

  function openAmountDialog(orderId, tripNo) {
    DB.getOrder(orderId).then(function (order) {
      if (!order || !C.isCash(order)) {
        toast('这张单不需要填现金金额');
        return;
      }
      const current = C.orderHasAmount(order) ? String(order.totalAmount) : '';
      const sheet = openModal(
        '<div class="modal-head"><h2>收款金额 · ' + esc(order.customerName || '') + '</h2><button type="button" class="icon-btn" data-modal-close aria-label="关闭">' + icon('close') + '</button></div>' +
        '<div class="field"><label for="route-amount-input">本单收款金额（元）</label><input class="input" id="route-amount-input" type="text" inputmode="decimal" value="' + escAttr(current) + '" placeholder="可以先留空，发车后或结束后也能补"></div>' +
        '<div class="small muted mt-4">整单填一个总数，不用填单价；发车后补金额不需要解锁。</div>' +
        '<div class="row mt-16" style="gap:8px;"><button type="button" class="btn btn-secondary" style="flex:1;" id="route-amount-cancel">取消</button><button type="button" class="btn btn-primary" style="flex:1;" id="route-amount-save">保存</button></div>'
      );
      const close = function () { closeModal(); };
      sheet.querySelector('#route-amount-cancel').addEventListener('click', close);
      sheet.querySelector('[data-modal-close]').addEventListener('click', close);
      sheet.querySelector('#route-amount-save').addEventListener('click', async function () {
        const raw = sheet.querySelector('#route-amount-input').value.trim();
        if (raw !== '' && !C.isNonNegativeNumber(raw)) {
          toast('金额格式不对');
          return;
        }
        try {
          const fresh = await DB.getOrder(orderId);
          if (!fresh) return;
          fresh.totalAmount = raw === '' ? null : C.round2(Number(raw));
          const received = C.receivedAmountOf(fresh);
          fresh.paymentDone = fresh.totalAmount !== null && Number(fresh.totalAmount) > 0
            ? received >= Number(fresh.totalAmount)
            : received > 0;
          fresh.updatedAt = C.nowISO();
          await DB.saveOrder(fresh);
          closeModal();
          const over = fresh.totalAmount !== null && Number(fresh.totalAmount) > 0 && received > Number(fresh.totalAmount);
          toast(fresh.totalAmount === null
            ? (received > 0 ? '金额已清空，已收 ' + money(received) + ' 请核对' : '金额已清空')
            : (over ? '金额已保存，已收 ' + money(received) + ' 超过新金额，请核对' : '金额已保存'), 2200);
          await renderRoute({ trip: tripNo, focusOrderId: orderId });
        } catch (err) {
          toast('保存失败：' + errorText(err));
        }
      });
    }).catch(function (err) {
      toast('读取订单失败：' + errorText(err));
    });
  }

  function openWeighDialog(orderId, tripNo, focusLineId) {
    Promise.all([DB.getOrder(orderId), DB.getOrderLines(orderId)]).then(function (results) {
      const order = results[0];
      const lines = results[1] || [];
      if (!order) {
        toast('订单不存在');
        return;
      }
      if (tripLockInfo(order.deliveryDate, C.tripNoOf(order))) {
        toast('本趟已发车锁定，请先解锁修改');
        return;
      }
      const weighed = lines.filter(function (line) { return line.pricingType === 'weight'; });
      if (!weighed.length) {
        toast('这张单没有按重量品种');
        return;
      }
      const groupsHtml = weighed.map(function (line) {
        const qty = Math.max(1, Number(line.qty) || 1);
        const isTray = C.normalizeUnit(line.unit) === '盘';
        const weights = normalizeWeights(line.weights, qty, line.unit);
        const inputs = [];
        if (isTray) {
          inputs.push('<div class="weigh-cell"><label>总重（斤）</label><input class="input weigh-input" type="text" inputmode="decimal" data-weigh-line="' + escAttr(line.id) + '" data-weigh-index="0" value="' + (weights[0] === null ? '' : escAttr(weights[0])) + '" placeholder="斤"></div>');
        } else {
          for (let i = 0; i < qty; i += 1) {
            inputs.push('<div class="weigh-cell"><label>第 ' + (i + 1) + ' 件</label><input class="input weigh-input" type="text" inputmode="decimal" data-weigh-line="' + escAttr(line.id) + '" data-weigh-index="' + i + '" value="' + (weights[i] === null ? '' : escAttr(weights[i])) + '" placeholder="斤"></div>');
          }
        }
        return '<div class="weigh-group" data-weigh-group="' + escAttr(line.id) + '"' + (isTray ? ' data-weigh-tray="1"' : '') + '><div class="weigh-title">' + esc(line.productName) + ' · ' + numberText(qty) + ' ' + esc(line.unit) + (isTray ? ' · 总重' : '') + '</div><div class="weigh-grid">' + inputs.join('') + '</div><div class="small muted mt-8" data-weigh-line-summary></div></div>';
      }).join('');
      const totalWeighCount = weighed.reduce(function (sum, line) {
        return sum + weightCountForLine(line.qty, line.unit);
      }, 0);
      const sheet = openModal(
        '<div class="modal-head"><h2>称重 · ' + esc(order.customerName || '') + '</h2><button type="button" class="icon-btn" data-modal-close aria-label="关闭">' + icon('close') + '</button></div>' +
        '<div class="weigh-nextbar"><span class="count" id="weigh-progress">已填 0 / ' + totalWeighCount + ' 件</span><button type="button" class="btn btn-sm btn-primary" id="weigh-next">下一件 ↓</button></div>' +
        '<div class="weigh-scroll">' + groupsHtml + '</div>' +
        '<div class="row mt-16" style="gap:8px;"><button type="button" class="btn btn-secondary" style="flex:1;" id="weigh-cancel">取消</button><button type="button" class="btn btn-primary" style="flex:1;" id="weigh-save">保存称重</button></div>',
        { focus: false }
      );
      sheet.classList.add('weigh-sheet');
      const updateSummary = function () {
        const allInputs = Array.from(sheet.querySelectorAll('[data-weigh-line]'));
        allInputs.forEach(function (input) {
          const group = input.closest('[data-weigh-group]');
          if (!group) return;
          const groupInputs = Array.from(group.querySelectorAll('[data-weigh-line]'));
          const groupDone = groupInputs.filter(function (item) { return item.value.trim() !== '' && Number(item.value) > 0; }).length;
          const summary = group.querySelector('[data-weigh-line-summary]');
          if (!summary) return;
          if (group.getAttribute('data-weigh-tray') === '1') {
            summary.textContent = groupDone ? '总重已填' : '总重未填';
          } else {
            summary.textContent = '已称 ' + groupDone + ' / ' + groupInputs.length + ' 件';
          }
        });
      };
      const weighInputs = Array.from(sheet.querySelectorAll('.weigh-input'));
      const nextBtn = sheet.querySelector('#weigh-next');
      const progress = sheet.querySelector('#weigh-progress');
      let activeIndex = 0;
      const updateProgress = function () {
        const filled = weighInputs.filter(function (input) { return input.value.trim() !== '' && Number(input.value) > 0; }).length;
        if (progress) progress.textContent = '已填 ' + filled + ' / ' + weighInputs.length + ' 件';
        if (nextBtn) nextBtn.textContent = activeIndex >= weighInputs.length - 1 ? '保存称重' : '下一件 ↓';
      };
      const focusWeighInput = function (index) {
        const input = weighInputs[index];
        if (!input) return;
        activeIndex = index;
        input.focus();
        input.select();
        input.scrollIntoView({ block: 'center' });
        updateProgress();
      };
      const goNextWeigh = function () {
        if (activeIndex >= weighInputs.length - 1) {
          const saveBtn = sheet.querySelector('#weigh-save');
          if (saveBtn) saveBtn.click();
          return;
        }
        focusWeighInput(activeIndex + 1);
      };
      weighInputs.forEach(function (input, index) {
        input.addEventListener('input', function () { updateSummary(); updateProgress(); });
        input.addEventListener('focus', function () { activeIndex = index; updateProgress(); });
        input.addEventListener('keydown', function (event) {
          if (event.key === 'Enter') {
            event.preventDefault();
            goNextWeigh();
          }
        });
      });
      if (nextBtn) nextBtn.addEventListener('click', goNextWeigh);
      const firstEmpty = weighInputs.findIndex(function (input) { return input.value.trim() === ''; });
      activeIndex = firstEmpty >= 0 ? firstEmpty : 0;
      if (focusLineId) {
        const targetIndex = weighInputs.findIndex(function (input) { return input.getAttribute('data-weigh-line') === focusLineId; });
        if (targetIndex >= 0) activeIndex = targetIndex;
      }
      updateSummary();
      updateProgress();
      if (weighInputs[activeIndex]) {
        weighInputs[activeIndex].focus();
        weighInputs[activeIndex].scrollIntoView({ block: 'center' });
      }
      sheet.querySelector('#weigh-cancel').addEventListener('click', closeModal);
      sheet.querySelector('[data-modal-close]').addEventListener('click', closeModal);
      sheet.querySelector('#weigh-save').addEventListener('click', async function () {
        const nextWeights = {};
        const allInputs = Array.from(sheet.querySelectorAll('[data-weigh-line]'));
        for (const input of allInputs) {
          const raw = input.value.trim();
          if (raw !== '' && (!C.isNonNegativeNumber(raw) || Number(raw) <= 0)) {
            toast('斤数要填大于 0 的数字');
            return;
          }
          const lineId = input.getAttribute('data-weigh-line');
          if (!nextWeights[lineId]) nextWeights[lineId] = [];
          nextWeights[lineId][Number(input.getAttribute('data-weigh-index'))] =
            raw === '' ? null : Math.round(Number(raw) * 10) / 10;
        }
        try {
          const freshLines = await DB.getOrderLines(orderId);
          const updated = freshLines.map(function (line) {
            if (line.pricingType !== 'weight') return line;
            return Object.assign({}, line, {
              weights: normalizeWeights(nextWeights[line.id] || [], line.qty, line.unit)
            });
          });
          await DB.saveOrderLines(updated);
          const done = Object.keys(nextWeights).reduce(function (sum, key) {
            return sum + (nextWeights[key] || []).filter(function (value) { return value !== null; }).length;
          }, 0);
          const total = Object.keys(nextWeights).reduce(function (sum, key) {
            return sum + (nextWeights[key] || []).length;
          }, 0);
          closeModal();
          toast(done < total ? '称重已保存，还有 ' + (total - done) + ' 项未称' : '称重已保存', 1800);
          await renderRoute({ trip: tripNo, focusOrderId: orderId });
        } catch (err) {
          toast('保存失败：' + errorText(err));
        }
      });
    }).catch(function (err) {
      toast('读取称重数据失败：' + errorText(err));
    });
  }

  async function renderTripSheet(tripParam) {
    const date = C.isDateString(state.selectedDate) ? state.selectedDate : C.todayLocal();
    let allOrders = [];
    try {
      allOrders = await DB.getOrdersByDate(date);
    } catch (err) {
      allOrders = [];
    }
    const tripNo = resolveTrip(allOrders, tripParam, true);
    const orders = allOrders.filter(function (order) { return C.tripNoOf(order) === tripNo; });
    const route = C.withTripPositions(orders, state.areas);
    let lines = [];
    try {
      if (orders.length) lines = await DB.getOrderLinesForOrders(orders.map(function (order) { return order.id; }));
    } catch (err) {
      lines = [];
    }
    const linesByOrder = new Map();
    lines.forEach(function (line) {
      if (!linesByOrder.has(line.orderId)) linesByOrder.set(line.orderId, []);
      linesByOrder.get(line.orderId).push(line);
    });
    const groups = groupCustomerLines(route, linesByOrder);
    const tripPieces = C.round2(C.sumBy(orders, function (order) { return order.totalPieces; }));
    const headText = C.formatDateCN(date) + ' · ' + tripLabelCN(tripNo) + ' · 共' + groups.length + '户 · 装车 ' + numberText(tripPieces) + ' 件';
    const textBlocks = [];
    const body = groups.map(function (group, index) {
      const order = group.order;
      const area = areaById(order.areaId) || fallbackArea();
      const wechat = orderWechat(order);
      const headerText = (order.customerName || '未命名客户') +
        (wechat ? ' 微信：' + wechat : '') + ' ' + area.name;
      const items = group.lines.map(function (line) {
        const qtyText = lineQtyText(line);
        if (line.pricingType !== 'weight') {
          return '<div class="trip-sheet-item">' + esc(qtyText) + '<span class="trip-sheet-note">一口价</span></div>';
        }
        return '<div class="trip-sheet-item">' + esc(qtyText) + '</div><div class="trip-sheet-weights">' + esc(lineWeightText(line)) + '</div>';
      }).join('');
      const textLines = group.lines.map(function (line) {
        const qtyText = lineQtyText(line);
        return line.pricingType === 'weight'
          ? qtyText + '：' + lineWeightText(line)
          : qtyText + '（一口价）';
      });
      textBlocks.push((index + 1) + '. ' + headerText + '\n' + textLines.join('\n'));
      return '<div class="trip-sheet-customer"><div class="trip-sheet-name"><span class="trip-sheet-no">' + (index + 1) + '.</span> ' + nameWithWechat(order.customerName, wechat) +
        ' <span class="trip-sheet-area-tag">' + esc(area.name) + '</span></div>' + items + '</div>';
    }).join('');
    const sheetText = groups.length
      ? headText + '\n\n' + textBlocks.join('\n\n')
      : '';
    setScreen({
      title: '本趟清单',
      subtitle: '',
      tab: 'delivery',
      back: '#/route?trip=' + tripNo,
      noTabbar: true,
      actions: groups.length ? '<button type="button" class="btn btn-sm btn-primary" id="copy-sheet">copy</button>' : '',
      html: route.length
        ? '<div class="trip-sheet"><div class="trip-sheet-head">' + esc(headText) + '</div>' + body + '</div>'
        : '<div class="empty"><div class="empty-icon">' + icon('box') + '</div><h3>本趟还没有订单</h3></div>'
    });
    const copyButton = document.getElementById('copy-sheet');
    if (copyButton) {
      copyButton.addEventListener('click', async function () {
        const ok = await copyText(sheetText);
        if (ok) {
          toast('已复制，可以粘贴到微信', 1800);
          return;
        }
        const sheet = openModal(
          '<div class="modal-head"><h2>复制清单</h2><button type="button" class="icon-btn" data-modal-close aria-label="关闭">' + icon('close') + '</button></div>' +
          '<div class="field"><label for="copy-sheet-text">全选下面的文字，再点复制</label><textarea class="textarea" id="copy-sheet-text" rows="12">' + esc(sheetText) + '</textarea></div>' +
          '<button type="button" class="btn btn-primary btn-block mt-12" id="copy-sheet-select">全选文字</button>'
        );
        const textarea = sheet.querySelector('#copy-sheet-text');
        sheet.querySelector('#copy-sheet-select').addEventListener('click', function () {
          textarea.focus();
          textarea.select();
        });
      });
    }
  }

  async function renderRoute(options) {
    const opts = options || {};
    const token = ++state.renderToken;
    const date = C.isDateString(state.selectedDate) ? state.selectedDate : C.todayLocal();
    state.selectedDate = date;
    let allOrders;
    try {
      allOrders = await DB.getOrdersByDate(date);
    } catch (err) {
      toast('读取装车清单失败：' + errorText(err));
      allOrders = [];
    }
    if (token !== state.renderToken) return;

    const tripNo = resolveTrip(allOrders, opts.trip, false);
    state.selectedTrip = tripNo;
    const orders = allOrders.filter(function (o) { return C.tripNoOf(o) === tripNo; });
    let lines = [];
    try {
      if (orders.length) lines = await DB.getOrderLinesForOrders(orders.map(function (o) { return o.id; }));
    } catch (err) {
      lines = [];
    }
    if (token !== state.renderToken) return;
    const linesByOrder = new Map();
    lines.forEach(function (line) {
      if (!linesByOrder.has(line.orderId)) linesByOrder.set(line.orderId, []);
      linesByOrder.get(line.orderId).push(line);
    });

    const mode = state.routeMode === 'delivery' ? 'delivery' : 'load';
    const closed = !!tripCloseInfo(date, tripNo);
    const locked = !!tripLockInfo(date, tripNo) || closed;
    if (locked) state.routeSorting = false;
    const sorting = !!state.routeSorting && mode === 'delivery' && !locked;
    const manual = C.tripIsManual(orders);
    const ordered = mode === 'load'
      ? C.sortOrdersForTripLoading(orders, state.areas)
      : C.withTripPositions(orders, state.areas);

    const totalPieces = C.round2(C.sumBy(orders, function (o) { return o.totalPieces; }));
    const totalAmount = C.round2(C.sumBy(orders, function (o) { return C.orderAmount(o); }));
    const loadedPieces = C.round2(C.sumBy(orders.filter(function (o) { return o.loaded || o.delivered; }), function (o) { return o.totalPieces; }));
    const unloadedPieces = C.round2(totalPieces - loadedPieces);
    const deliveredCount = orders.filter(function (o) { return o.delivered; }).length;
    const dayPieces = C.round2(C.sumBy(allOrders, function (o) { return o.totalPieces; }));
    const dayAmount = C.round2(C.sumBy(allOrders, function (o) { return C.orderAmount(o); }));
    const dayTrips = C.tripNumbersOf(allOrders).length;

    const cardsHtml = ordered.map(function (order, index) {
      const area = areaById(order.areaId) || fallbackArea();
      return routeCardHtml(order, area, ordered.length, index === 0, index === ordered.length - 1, sorting, linesByOrder.get(order.id) || [], locked);
    }).join('');

    const modeHint = mode === 'load'
      ? (manual ? '本趟已手动排序：装车顺序仍是送货倒序。' : '默认按片区集中；同一片区就近送。装车是送货倒序。')
      : (manual ? '本趟已手动排序：按你调整的顺序送；装车会自动反过来。' : '默认按片区集中，片区内按顺序送；装车会自动反过来。');

    const toolbar =
      '<div class="route-toolbar">' +
      '<div class="between"><strong>' + (mode === 'load' ? '装车顺序' : '送货顺序') + '</strong>' +
      '<button type="button" class="mini-btn" data-route-mode="' + (mode === 'load' ? 'delivery' : 'load') + '">' +
      (mode === 'load' ? '看送货顺序' : '看装车顺序') + '</button></div>' +
      '<div class="route-hint">' + esc(modeHint) + '</div>' +
      '</div>';

    const tripCounts = countsForLines(lines);
    const paperCount = paperNoteCount(orders);
    const overTricycle = tripCounts.boxes > state.tricycleCapacity;
    const summary =
      '<div class="summary-grid cols-2">' +
      '<div class="summary-card' + (loadedPieces > 0 ? ' loaded' : '') + '"><div class="summary-value">' + numberText(loadedPieces) + '</div><div class="summary-label">已装</div></div>' +
      '<div class="summary-card' + (unloadedPieces > 0 ? ' unloaded' : '') + '"><div class="summary-value">' + numberText(unloadedPieces) + '</div><div class="summary-label">未装</div></div>' +
      '</div>' +
      '<div class="small muted mt-8">本趟 ' + orders.length + ' 单' + (totalAmount ? ' · 总金额 ' + money(totalAmount) : '') + ' · 已送 ' + deliveredCount + ' 单</div>' +
      '<div class="small muted mt-4">三轮车 ' + numberText(tripCounts.boxes) + ' / ' + numberText(state.tricycleCapacity) + ' 件 · 散盘 ' + numberText(tripCounts.trays) + ' 盘' + (paperCount ? ' · 送货单 ' + numberText(paperCount) + ' 张' : '') + '</div>' +
      (overTricycle ? '<div class="banner mt-8"><div class="banner-main"><strong>三轮车约 ' + numberText(state.tricycleCapacity) + ' 件，当前 ' + numberText(tripCounts.boxes) + ' 件</strong>散盘另算，注意摆放。</div></div>' : '');
    const saltGroups = orders.length ? saltEggSummaryGroups(orders, linesByOrder) : [];
    const trayGroups = orders.length ? traySummaryGroups(orders, linesByOrder) : [];
    const paperCustomers = orders.length ? paperNoteCustomers(orders) : [];
    const saltTotal = C.round2(C.sumBy(saltGroups, function (group) { return group.total; }));
    const trayTotal = C.round2(C.sumBy(trayGroups, function (group) { return group.total; }));
    const saltUnit = saltGroups.length && saltGroups.every(function (group) { return group.unit === saltGroups[0].unit; }) ? saltGroups[0].unit : '件';
    const loadCardParts = [];
    if (saltGroups.length) {
      loadCardParts.push('<div class="load-summary-card salt"><div class="load-card-head"><strong>本趟盐蛋 / 皮蛋</strong><span>共 ' + numberText(saltTotal) + ' ' + esc(saltUnit) + '</span></div>' +
        saltGroups.map(function (group) {
          return '<div class="load-prod-row"><strong>' + esc(group.name) + '</strong><span>' + numberText(group.total) + ' ' + esc(group.unit) + '</span></div>' +
            '<div class="load-cust-line">' + group.customers.map(function (customer) {
              return esc(customer.name) + ' ' + numberText(customer.qty) + ' ' + esc(group.unit);
            }).join(' · ') + '</div>';
        }).join('') + '</div>');
    }
    if (trayGroups.length) {
      loadCardParts.push('<div class="load-summary-card tray"><div class="load-card-head"><strong>本趟散盘</strong><span>共 ' + numberText(trayTotal) + ' 盘</span></div>' +
        trayGroups.map(function (group) {
          return '<div class="load-prod-row"><strong>' + esc(group.name) + '</strong><span>' + numberText(group.total) + ' 盘</span></div>' +
            '<div class="load-cust-line">' + group.customers.map(function (customer) {
              const text = esc(customer.name) + ' ' + numberText(customer.qty) + ' 盘';
              if (locked) return '<span class="load-cust-text">' + text + '</span>';
              return '<button type="button" class="load-cust-link" data-load-weigh-order="' + escAttr(customer.orderId) + '" data-load-weigh-line="' + escAttr(customer.lineId) + '">' + text + '<span class="ar">›</span></button>';
            }).join('<span class="sep">·</span>') + '</div>';
        }).join('') + '</div>');
    }
    if (paperCustomers.length) {
      loadCardParts.push('<div class="load-summary-card doc"><div class="load-card-head"><strong>送货单</strong><span>' + numberText(paperCustomers.length) + ' 张</span></div>' +
        '<div class="load-cust-line">' + paperCustomers.map(function (name) { return esc(name); }).join(' · ') + '</div></div>');
    }
    const loadCards = loadCardParts.length ? '<div class="load-cards">' + loadCardParts.join('') + '</div>' : '';

    const sortRow = (!orders.length || locked)
      ? ''
      : '<div class="row mt-12"><button type="button" class="btn btn-secondary btn-block" data-action="toggle-sort">' + (sorting ? '完成调整' : '调整顺序') + '</button></div>' +
        (sorting && manual ? '<button type="button" class="btn btn-secondary btn-block mt-8" data-action="reset-area-order">恢复片区顺序</button>' : '');
    const departRow = (!orders.length || locked)
      ? ''
      : '<div class="mt-12"><button type="button" class="btn btn-primary btn-block btn-lg" data-action="depart">发车</button></div>';

    const sortingBanner = sorting
      ? '<div class="banner blue mt-12"><div class="banner-main"><strong>正在调整本趟送货顺序</strong>点每单的“上移 / 下移”，可以在本趟内自由移动。装车顺序会自动反过来。</div></div>'
      : '';

    const dayTotal =
      '<div class="day-total mt-16">' +
      '<div class="between"><span class="day-total-label">全天合计</span><strong class="day-total-value">' + numberText(dayPieces) + ' 件</strong></div>' +
      '<div class="small muted mt-4">' + dayTrips + ' 趟 · ' + allOrders.length + ' 单 · ' + money(dayAmount) + '</div>' +
      '</div>';

    const emptyHtml = allOrders.length
      ? ''
      : '<div class="empty"><div class="empty-icon">' + icon('truck') + '</div><h3>这天还没有订单</h3><p>先录单，再装车。</p><button type="button" class="btn btn-primary mt-16" data-nav="#/order/new?date=' + encodeURIComponent(date) + '">新建订单</button></div>';

    const html =
      dateBarHtml('route-date', date) +
      tripTabsHtml(allOrders, tripNo) +
      lockBannerHtml(date, tripNo) +
      toolbar +
      (orders.length ? summary + loadCards + sortRow + sortingBanner + '<div class="section">' + cardsHtml + '</div>' + departRow +
        dayTotal : emptyHtml);

    setScreen({
      title: '装车',
      subtitle: '',
      tab: 'route',
      html: html,
      actions: locked ? '' : '<button type="button" class="btn btn-sm btn-secondary" data-nav="#/plan">排趟</button><button type="button" class="btn btn-sm btn-secondary" data-nav="#/order/new?date=' + encodeURIComponent(date) + '">＋ 加单</button>'
    });

    bindDateBar('route-date', function (value) {
      state.selectedDate = value;
      state.routeSorting = false;
      renderRoute();
    });

    $$('[data-trip]').forEach(function (button) {
      button.addEventListener('click', function () {
        const nextTrip = normalizeTripNo(button.getAttribute('data-trip'), 1);
        state.selectedTrip = nextTrip;
        state.routeSorting = false;
        navigate('#/route?trip=' + nextTrip, { replace: true });
      });
    });

    $$('[data-route-mode]').forEach(function (button) {
      button.addEventListener('click', function () {
        const nextMode = button.getAttribute('data-route-mode');
        if (state.routeMode === nextMode && !state.routeSorting) return;
        state.routeMode = nextMode === 'delivery' ? 'delivery' : 'load';
        state.routeSorting = false;
        renderRoute({ trip: tripNo });
      });
    });

    const resetButton = document.querySelector('[data-action="reset-area-order"]');
    if (resetButton) {
      resetButton.addEventListener('click', function () {
        resetTripToAreaOrder(tripNo);
      });
    }

    const sortButton = document.querySelector('[data-action="toggle-sort"]');
    if (sortButton) {
      sortButton.addEventListener('click', async function () {
        if (state.routeSorting) {
          state.routeSorting = false;
          state.routeMode = 'load';
        } else {
          state.routeMode = 'delivery';
          state.routeSorting = true;
        }
        await renderRoute({ trip: tripNo });
      });
    }

    $$('[data-unlock-trip]').forEach(function (button) {
      button.addEventListener('click', async function () {
        const ok = await unlockTrip(date, tripNo);
        if (ok) await renderRoute({ trip: tripNo });
      });
    });

    $$('[data-action="depart"]').forEach(function (button) {
      button.addEventListener('click', function () {
        departRoute(unloadedPieces, tripNo);
      });
    });

    $$('[data-load-toggle]').forEach(function (checkbox) {
      checkbox.addEventListener('change', function () {
        if (locked) {
          checkbox.checked = !checkbox.checked;
          toast('本趟已发车锁定，请先解锁修改');
          return;
        }
        setOrderLoaded(checkbox.getAttribute('data-load-toggle'), checkbox.checked);
      });
    });

    $$('[data-move-order]').forEach(function (button) {
      button.addEventListener('click', function () {
        moveOrderInTrip(button.getAttribute('data-move-order'), Number(button.getAttribute('data-direction')), tripNo);
      });
    });

    $$('[data-weigh-order]').forEach(function (button) {
      button.addEventListener('click', function () {
        if (locked) {
          toast('本趟已发车锁定，请先解锁修改');
          return;
        }
        openWeighDialog(button.getAttribute('data-weigh-order'), tripNo);
      });
    });

    $$('[data-amount-order]').forEach(function (button) {
      button.addEventListener('click', function () {
        openAmountDialog(button.getAttribute('data-amount-order'), tripNo);
      });
    });

    $$('[data-load-weigh-order]').forEach(function (button) {
      button.addEventListener('click', function () {
        openWeighDialog(button.getAttribute('data-load-weigh-order'), tripNo, button.getAttribute('data-load-weigh-line') || '');
      });
    });

    if (opts.focusOrderId) {
      const card = document.querySelector('.route-card[data-order-id="' + opts.focusOrderId + '"]');
      if (card) card.scrollIntoView({ block: 'center' });
    }
  }

  async function tripIncomplete(tripNo) {
    const date = C.isDateString(state.selectedDate) ? state.selectedDate : C.todayLocal();
    let orders = [];
    let lines = [];
    try {
      const all = await DB.getOrdersByDate(date);
      orders = all.filter(function (order) { return C.tripNoOf(order) === tripNo; });
      if (orders.length) lines = await DB.getOrderLinesForOrders(orders.map(function (order) { return order.id; }));
    } catch (err) {
      return { weightOrders: 0, amountOrders: 0 };
    }
    const linesByOrder = new Map();
    lines.forEach(function (line) {
      if (!linesByOrder.has(line.orderId)) linesByOrder.set(line.orderId, []);
      linesByOrder.get(line.orderId).push(line);
    });
    let weightOrders = 0;
    let amountOrders = 0;
    orders.forEach(function (order) {
      const orderLines = linesByOrder.get(order.id) || [];
      const missingWeight = orderLines.some(function (line) {
        if (line.pricingType !== 'weight') return false;
        return normalizeWeights(line.weights, line.qty, line.unit).some(function (value) { return value === null; });
      });
      if (missingWeight) weightOrders += 1;
      if (C.isCash(order) && !C.orderHasAmount(order)) amountOrders += 1;
    });
    return { weightOrders: weightOrders, amountOrders: amountOrders };
  }

  async function departRoute(unloadedPieces, tripNo) {
    const date = C.isDateString(state.selectedDate) ? state.selectedDate : C.todayLocal();
    const trip = normalizeTripNo(tripNo, 1);
    let orders = [];
    try {
      orders = (await DB.getOrdersByDate(date)).filter(function (order) { return C.tripNoOf(order) === trip; });
    } catch (err) {
      orders = [];
    }
    const customerCount = new Set(orders.map(function (order) { return order.customerId || order.id; })).size;
    const incomplete = await tripIncomplete(trip);
    let boardTrolley = true;
    try {
      boardTrolley = (await DB.getSetting('boardTrolleyReminder', true)) !== false;
    } catch (err) { /* 读取失败默认提醒 */ }
    const checkLines = [];
    if (incomplete.weightOrders) {
      checkLines.push('<div class="check-line check-blue">· ' + incomplete.weightOrders + ' 单还没称完</div>');
    }
    if (incomplete.amountOrders) {
      checkLines.push('<div class="check-line check-orange">· ' + incomplete.amountOrders + ' 单现金金额还没填</div>');
    }
    if (boardTrolley) {
      checkLines.push('<div class="check-line check-red">· 请确认<span class="text-alert">板车</span>在车上</div>');
    }
    if (checkLines.length) {
      const ok = await confirmDialog(
        '发车前检查',
        '',
        {
          confirmText: '确认发车',
          cancelText: '返回检查',
          messageHtml: '<div class="check-intro">本趟 ' + customerCount + ' 户会默认按已装车处理。</div>' +
            '<div class="check-list">' + checkLines.join('') + '</div>'
        }
      );
      if (!ok) return;
    }
    try {
      const now = C.nowISO();
      const updates = orders.map(function (order) {
        return Object.assign({}, order, { loaded: true, updatedAt: now });
      });
      if (updates.length) await DB.saveOrders(updates);
      state.selectedTrip = trip;
      await setTripLocked(date, state.selectedTrip, true);
      state.unlockedTrip = null;
      navigate('#/trip-sheet?trip=' + state.selectedTrip);
    } catch (err) {
      toast('发车失败：' + errorText(err));
    }
  }

  async function setOrderLoaded(orderId, loaded) {
    try {
      const order = await DB.getOrder(orderId);
      if (!order) {
        toast('订单不存在');
        return;
      }
      if (order.delivered) {
        toast('已送达的单不用再改装车');
        return;
      }
      const orderDate = order.deliveryDate;
      const orderTrip = C.tripNoOf(order);
      if (tripLockInfo(orderDate, orderTrip)) {
        toast('本趟已发车锁定，请先解锁修改');
        return;
      }
      order.loaded = !!loaded;
      order.updatedAt = C.nowISO();
      await DB.saveOrder(order);
      toast(loaded ? '已装车' : '已取消装车', 1200);
      if (location.hash.indexOf('#/route') === 0) {
        await renderRoute({ trip: state.selectedTrip, focusOrderId: orderId });
      }
    } catch (err) {
      toast('保存失败：' + errorText(err));
    }
  }

  async function moveOrderInTrip(orderId, direction, tripNo) {
    try {
      const date = state.selectedDate;
      const orders = await DB.getOrdersByDate(date);
      const order = orders.find(function (o) { return o.id === orderId; });
      if (!order) return;
      const targetTrip = normalizeTripNo(tripNo, C.tripNoOf(order));
      if (tripLockInfo(date, targetTrip)) {
        toast('本趟已发车锁定，请先解锁修改');
        return;
      }
      const tripOrders = C.sortOrdersForTrip(orders.filter(function (o) {
        return C.tripNoOf(o) === targetTrip;
      }), state.areas);
      const index = tripOrders.findIndex(function (o) { return o.id === orderId; });
      const target = index + Number(direction || 0);
      if (index < 0 || target < 0 || target >= tripOrders.length) return;
      const reordered = tripOrders.slice();
      const temp = reordered[index];
      reordered[index] = reordered[target];
      reordered[target] = temp;
      const now = C.nowISO();
      const updates = reordered.map(function (item, i) {
        return Object.assign({}, item, { seq: (i + 1) * 10, manualOrder: true, updatedAt: now });
      });
      await DB.saveOrders(updates);
      if (location.hash.indexOf('#/route') === 0) {
        await renderRoute({ trip: targetTrip, focusOrderId: orderId });
      }
    } catch (err) {
      toast('调整顺序失败：' + errorText(err));
    }
  }

  async function resetTripToAreaOrder(tripNo) {
    try {
      const date = state.selectedDate;
      const orders = await DB.getOrdersByDate(date);
      if (tripLockInfo(date, tripNo)) {
        toast('本趟已发车锁定，请先解锁修改');
        return;
      }
      const tripOrders = orders.filter(function (o) { return C.tripNoOf(o) === tripNo; });
      const sorted = C.sortOrdersByArea(tripOrders, state.areas);
      const now = C.nowISO();
      const updates = sorted.map(function (item, i) {
        return Object.assign({}, item, { seq: (i + 1) * 10, manualOrder: false, updatedAt: now });
      });
      await DB.saveOrders(updates);
      state.routeSorting = false;
      await renderRoute({ trip: tripNo });
      toast('已恢复片区顺序');
    } catch (err) {
      toast('恢复失败：' + errorText(err));
    }
  }

  /* ---------------- 送货 ---------------- */

  function stopRowHtml(order, area, ordinal, batch, selected, canDeliver, closed, canPay, orderLines) {
    const recycle = C.recycleDisplay(order.recycle);
    const cash = C.isCash(order);
    const received = C.receivedAmountOf(order);
    const due = C.orderDue(order);
    let payHtml = '';
    if (cash) {
      if (C.orderHasAmount(order)) {
        payHtml = due > 0
          ? '<strong class="text-alert">待收 ' + money(due) + '</strong>'
          : '已收 ' + money(received);
      } else {
        payHtml = '未填总价';
      }
    }
    const tags = [];
    if (order.needsPaperNote) tags.push('<span class="chip chip-orange">送货单</span>');
    if (ordinal) tags.push('<span class="chip chip-outline">第 ' + ordinal + ' 单</span>');
    const stopLines = (orderLines && orderLines.length)
      ? orderLines.map(lineQtyText).join(' · ')
      : (order.summary || '');
    const stopLinesHtml = orderLines && orderLines.length
      ? orderLines.map(function (line) {
        const weights = lineWeightText(line);
        return '<span class="stop-line"><strong>' + esc(lineQtyText(line)) + '</strong>：' +
          (weights ? esc(weights) : '<span class="stop-line-fixed">一口价</span>') + '</span>';
      }).join('')
      : '<span class="stop-line">' + esc(stopLines) + '</span>';
    const titleLeft = '<span class="stop-title-left"><span class="stop-name">' +
      nameWithWechat(order.customerName, orderWechat(order)) + '</span>' + tags.join('') + '</span>';
    const checkHtml = closed
      ? ''
      : (batch
        ? (order.delivered
          ? '<input type="checkbox" checked disabled aria-label="已送达">'
          : '<input type="checkbox" data-batch-select="' + escAttr(order.id) + '"' + (selected && selected[order.id] ? ' checked' : '') + (!canDeliver ? ' disabled' : '') + ' aria-label="选中这一户">')
        : '<input type="checkbox" data-stop-deliver="' + escAttr(order.id) + '" ' + (order.delivered ? 'checked' : '') + (!canDeliver ? ' disabled' : '') + ' aria-label="确认送达">');
    return '<div class="stop-row' + (order.delivered ? ' is-done' : '') + (batch ? ' batch-mode' : '') + '" data-stop-id="' + escAttr(order.id) + '" style="' + areaStyle(area) + '">' +
      (closed ? '' : '<label class="stop-check">' + checkHtml + '</label>') +
      '<button type="button" class="stop-main" data-nav="#/delivery/' + escAttr(order.id) + '">' +
      '<span class="stop-title">' + titleLeft + '<span class="stop-qty">' + numberText(order.totalPieces) + ' 件</span></span>' +
      '<span class="stop-lines">' + stopLinesHtml + '</span>' +
      (payHtml ? '<span class="stop-meta">' + payHtml + '</span>' : '') +
      '</button>' +
      '<span class="stop-actions">' +
      (recycle ? '<span class="recycle-mark" title="' + esc(recycle.label) + '">' + esc(recycle.symbol) + '</span>' : '') +
      (cash ? '<button type="button" class="mini-btn pay-btn" data-stop-collect="' + escAttr(order.id) + '" ' + (order.paymentDone || !canPay ? 'disabled' : '') + '>￥</button>' : '') +
      '</span>' +
      '</div>';
  }

  function deliveryRowsHtml(route, allOrders, batch, selected, canDeliver, closed, canPay, linesByOrder) {
    const counts = {};
    route.forEach(function (order) {
      if (!counts[order.areaId]) counts[order.areaId] = { orders: 0, boxes: 0, trays: 0 };
      const item = counts[order.areaId];
      item.orders += 1;
      const orderLines = linesByOrder.get(order.id) || [];
      if (orderLines.length) {
        orderLines.forEach(function (line) {
          if (C.normalizeUnit(line.unit) === '盘') item.trays += Number(line.qty) || 0;
          else item.boxes += Number(line.qty) || 0;
        });
      } else {
        item.boxes += Number(order.totalPieces) || 0;
      }
    });
    let html = '';
    let lastAreaId = null;
    route.forEach(function (order) {
      const area = areaById(order.areaId) || fallbackArea();
      if (order.areaId !== lastAreaId) {
        if (lastAreaId !== null) html += '</div>';
        const areaCount = counts[order.areaId] || { orders: 0, boxes: 0, trays: 0 };
        html += '<div class="delivery-area"><div class="area-head"><span class="area-dot"></span><span class="area-name">' + esc(area.name) + '</span><span class="area-count">' + areaCount.orders + ' 单 · 整件 ' + numberText(areaCount.boxes) + ' 件 · 散盘 ' + numberText(areaCount.trays) + ' 盘</span>' +
          (batch ? '<button type="button" class="mini-btn" data-batch-area="' + escAttr(order.areaId) + '">全选本片</button>' : '') +
          '</div>';
        lastAreaId = order.areaId;
      }
      html += stopRowHtml(order, area, orderOrdinalFor(order, allOrders), batch, selected, canDeliver, closed, canPay, linesByOrder.get(order.id) || []);
    });
    if (lastAreaId !== null) html += '</div>';
    return html;
  }

  async function renderDeliveryList(options) {
    const opts = options || {};
    const keepScroll = Number.isFinite(opts.scrollY);
    const token = ++state.renderToken;
    const date = C.isDateString(state.selectedDate) ? state.selectedDate : C.todayLocal();
    state.selectedDate = date;
    let allOrders;
    let lines = [];
    try {
      allOrders = await DB.getOrdersByDate(date);
      if (allOrders.length) lines = await DB.getOrderLinesForOrders(allOrders.map(function (order) { return order.id; }));
    } catch (err) {
      toast('读取送货清单失败：' + errorText(err));
      allOrders = [];
    }
    if (token !== state.renderToken) return;

    const tripNo = resolveTrip(allOrders, opts.trip, true);
    state.selectedTrip = tripNo;
    const closed = !!tripCloseInfo(date, tripNo);
    const locked = !!tripLockInfo(date, tripNo) || closed;
    const canDeliver = locked && !closed;
    const canPay = locked;
    if (!canDeliver) {
      state.deliveryBatch = false;
      state.deliverySelected = {};
    }
    const orders = allOrders.filter(function (o) { return C.tripNoOf(o) === tripNo; });
    const route = C.withTripPositions(orders, state.areas);
    const loadCounts = countsByOrder(lines);
    const deliveryLinesByOrder = new Map();
    lines.forEach(function (line) {
      if (!deliveryLinesByOrder.has(line.orderId)) deliveryLinesByOrder.set(line.orderId, []);
      deliveryLinesByOrder.get(line.orderId).push(line);
    });
    const pendingIds = new Set(orders.filter(function (order) { return !order.delivered; }).map(function (order) { return order.id; }));
    const selected = {};
    Object.keys(state.deliverySelected || {}).forEach(function (id) {
      if (state.deliverySelected[id] && pendingIds.has(id)) selected[id] = true;
    });
    state.deliverySelected = selected;
    const batch = false;
    const totalPieces = C.round2(C.sumBy(orders, function (o) { return o.totalPieces; }));
    const deliveredCount = route.filter(function (o) { return o.delivered; }).length;
    const pendingCount = route.length - deliveredCount;
    const cashOrders = orders.filter(C.isCash);
    const cashDue = C.round2(C.sumBy(cashOrders, function (o) { return C.orderDue(o); }));
    const cashReceived = C.round2(C.sumBy(cashOrders, function (o) { return C.receivedAmountOf(o); }));
    const tripDone = orders.length > 0 && deliveredCount === orders.length;
    const allDayDone = allOrders.length > 0 && allOrders.every(function (o) { return o.delivered; });
    const dayTrips = C.tripNumbersOf(allOrders);
    const dayPieces = C.round2(C.sumBy(allOrders, function (o) { return o.totalPieces; }));
    const selectedOrders = orders.filter(function (order) { return selected[order.id] && !order.delivered; });
    const paperCount = paperNoteCount(orders);
    const selectedCounts = selectedOrders.reduce(function (sum, order) {
      const count = loadCounts.get(order.id) || { boxes: 0, trays: 0 };
      sum.boxes += count.boxes;
      sum.trays += count.trays;
      return sum;
    }, { boxes: 0, trays: 0 });

    let doneCard = '';
    if (tripDone && closed) {
      doneCard = '<div class="done-card">' +
        '<div class="done-mark">' + icon('check') + '</div>' +
        '<div><h2>' + (allDayDone ? '今天全部送完' : tripLabel(tripNo) + '全部送完') + '</h2>' +
        '<p>' + (allDayDone ? dayTrips.length + ' 趟 · ' + allOrders.length + ' 单 · ' + numberText(dayPieces) + ' 件' : orders.length + ' 单 · ' + numberText(totalPieces) + ' 件') + '</p>' +
        (cashOrders.length ? '<p class="small">待收 ' + money(cashDue) + ' · 已收 ' + money(cashReceived) + '</p>' : '') +
        '</div></div>';
    }

    const batchBar = batch
      ? '<div class="batch-bar"><div><strong>批量确认送达</strong><div class="small muted" id="batch-summary">已选 ' + selectedOrders.length + ' 户 · ' + numberText(selectedCounts.boxes) + ' 件箱 · ' + numberText(selectedCounts.trays) + ' 盘</div><div class="small" id="batch-warning">' + (selectedCounts.boxes > state.cartCapacity ? '板车约 ' + numberText(state.cartCapacity) + ' 件，当前选中 ' + numberText(selectedCounts.boxes) + ' 件，建议分 2 批。' : '') + '</div></div>' +
        '<div class="row" style="gap:8px;"><button type="button" class="btn btn-sm btn-secondary" id="batch-cancel">取消</button><button type="button" class="btn btn-sm btn-primary" id="batch-confirm"' + (selectedOrders.length ? '' : ' disabled') + '>确认送达</button></div></div>'
      : '';
    const batchStart = '';
    const showUnlockedBanner = state.unlockedTrip && state.unlockedTrip.date === date && state.unlockedTrip.trip === tripNo;
    const notLockedHtml = (!locked && !showUnlockedBanner)
      ? '<div class="banner mt-12"><div class="banner-main"><strong>本趟还没完成装车</strong>先回装车页点“发车”；完成前不能勾送达或收款。</div></div>'
      : '';
    const listHtml = orders.length
      ? '<div class="section">' + deliveryRowsHtml(route, allOrders, batch, selected, canDeliver, closed, canPay, deliveryLinesByOrder) + '</div>'
      : '<div class="empty"><div class="empty-icon">' + icon('pin') + '</div><h3>这天还没有订单</h3><p>先录单，再送货。</p><button type="button" class="btn btn-primary mt-16" data-nav="#/order/new?date=' + encodeURIComponent(date) + '">新建订单</button></div>';

    const html =
      dateBarHtml('delivery-date', date) +
      tripTabsHtml(allOrders, tripNo) +
      (closed ? '<div class="status-done">已结束</div>' : '') +
      '<div class="summary-grid">' +
      '<div class="summary-card"><div class="summary-value">' + route.length + '</div><div class="summary-label">本趟站点</div></div>' +
      '<div class="summary-card' + (deliveredCount > 0 ? ' loaded' : '') + '"><div class="summary-value">' + deliveredCount + '</div><div class="summary-label">已送达</div></div>' +
      '<div class="summary-card' + (pendingCount > 0 ? ' unloaded' : '') + '"><div class="summary-value">' + pendingCount + '</div><div class="summary-label">待送达</div></div>' +
      '</div>' +
      (cashOrders.length
        ? '<div class="pay-card"><div class="pay-row"><span class="label">现场收现金</span><span class="value">' + (cashDue > 0 ? '<strong class="text-alert">待收 ' + money(cashDue) + '</strong>' : '待收 ' + money(cashDue)) + ' · 已收 ' + money(cashReceived) + '</span></div></div>'
        : '') +
      (paperCount ? '<div class="doc-card"><span class="label">▤ 送货单</span><span class="value">' + numberText(paperCount) + ' 张</span></div>' : '') +
      (closed ? '<div class="end-link" id="reopen-delivery">恢复送货</div>' : '') +
      doneCard +
      notLockedHtml +
      listHtml +
      (canDeliver && pendingCount > 0 ? '<button type="button" class="btn btn-secondary btn-block mt-12" id="confirm-all-pending">剩余 ' + pendingCount + ' 户全部确认送达</button>' : '') +
      (canDeliver ? '<button type="button" class="btn btn-primary btn-block mt-12" id="end-delivery">结束送货</button>' : '');

    setScreen({
      title: '送货',
      subtitle: '',
      tab: 'delivery',
      html: html,
      scroll: !keepScroll
    });
    if (keepScroll) window.scrollTo(0, opts.scrollY);

    bindDateBar('delivery-date', function (value) {
      state.selectedDate = value;
      state.deliveryBatch = false;
      state.deliverySelected = {};
      renderDeliveryList();
    });

    $$('[data-trip]').forEach(function (button) {
      button.addEventListener('click', function () {
        const nextTrip = normalizeTripNo(button.getAttribute('data-trip'), 1);
        state.selectedTrip = nextTrip;
        state.deliveryBatch = false;
        state.deliverySelected = {};
        navigate('#/delivery?trip=' + nextTrip, { replace: true });
      });
    });

    $$('[data-unlock-trip]').forEach(function (button) {
      button.addEventListener('click', async function () {
        const ok = await unlockTrip(date, tripNo);
        if (ok) await renderDeliveryList({ trip: tripNo });
      });
    });

    const confirmAllBtn = document.getElementById('confirm-all-pending');
    if (confirmAllBtn) {
      confirmAllBtn.addEventListener('click', async function () {
        if (!canDeliver) return;
        const pending = orders.filter(function (order) { return !order.delivered; });
        if (!pending.length) return;
        const names = pending.map(function (order) { return order.customerName || '未命名客户'; }).join('、');
        const ok = await confirmDialog(
          '全部确认送达？',
          '',
          {
            confirmText: '全部确认送达',
            messageHtml: '将剩余的 <strong>' + pending.length + ' 户</strong>标记为已送达：<br>' + esc(names) +
              '<br><span class="small muted">确认后仍可逐户取消勾选。</span>'
          }
        );
        if (!ok) return;
        try {
          const now = C.nowISO();
          const updates = [];
          for (const order of pending) {
            const fresh = await DB.getOrder(order.id);
            if (fresh && !fresh.delivered) {
              fresh.delivered = true;
              fresh.loaded = true;
              fresh.updatedAt = now;
              updates.push(fresh);
            }
          }
          if (updates.length) await DB.saveOrders(updates);
          await renderDeliveryList({ trip: tripNo, scrollY: window.scrollY });
          toast('已确认 ' + updates.length + ' 户送达', 1600);
        } catch (err) {
          toast('确认失败：' + errorText(err));
        }
      });
    }

    const endDeliveryBtn = document.getElementById('end-delivery');
    if (endDeliveryBtn) {
      endDeliveryBtn.addEventListener('click', async function () {
        const parts = [];
        if (pendingCount > 0) parts.push('还有 ' + pendingCount + ' 单未送达');
        if (cashDue > 0) parts.push('现金待收 ' + money(cashDue));
        const ok = await confirmDialog(
          '结束送货？',
          (parts.length ? parts.join('，') + '。' : '本趟已经全部送达。') +
          '结束后不能再勾送达，但仍然可以补收款。',
          { confirmText: '结束送货', danger: true }
        );
        if (!ok) return;
        try {
          await setTripClosed(date, tripNo, true);
          state.unlockedTrip = null;
          state.deliveryBatch = false;
          state.deliverySelected = {};
          await renderDeliveryList({ trip: tripNo, scrollY: window.scrollY });
          toast('已结束送货', 1600);
        } catch (err) {
          toast('结束失败：' + errorText(err));
        }
      });
    }

    const reopenDelivery = document.getElementById('reopen-delivery');
    if (reopenDelivery) {
      reopenDelivery.addEventListener('click', async function () {
        const ok = await confirmDialog(
          '恢复送货？',
          '恢复后可以重新勾选送达；改完再点“结束送货”。',
          { confirmText: '恢复送货' }
        );
        if (!ok) return;
        try {
          await setTripClosed(date, tripNo, false);
          await renderDeliveryList({ trip: tripNo, scrollY: window.scrollY });
          toast('已恢复送货', 1600);
        } catch (err) {
          toast('恢复失败：' + errorText(err));
        }
      });
    }

    const batchStartBtn = document.getElementById('batch-start');
    if (batchStartBtn) {
      batchStartBtn.addEventListener('click', function () {
        state.deliveryBatch = true;
        state.deliverySelected = {};
        renderDeliveryList({ trip: tripNo, scrollY: window.scrollY });
      });
    }

    const batchCancelBtn = document.getElementById('batch-cancel');
    if (batchCancelBtn) {
      batchCancelBtn.addEventListener('click', function () {
        state.deliveryBatch = false;
        state.deliverySelected = {};
        renderDeliveryList({ trip: tripNo, scrollY: window.scrollY });
      });
    }

    const updateBatchBar = function () {
      const chosen = orders.filter(function (order) {
        return !order.delivered && state.deliverySelected[order.id];
      });
      const counts = chosen.reduce(function (sum, order) {
        const count = loadCounts.get(order.id) || { boxes: 0, trays: 0 };
        sum.boxes += count.boxes;
        sum.trays += count.trays;
        return sum;
      }, { boxes: 0, trays: 0 });
      const summary = document.getElementById('batch-summary');
      if (summary) summary.textContent = '已选 ' + chosen.length + ' 户 · ' + numberText(counts.boxes) + ' 件箱 · ' + numberText(counts.trays) + ' 盘';
      const warning = document.getElementById('batch-warning');
      if (warning) warning.textContent = counts.boxes > state.cartCapacity
        ? '板车约 ' + numberText(state.cartCapacity) + ' 件，当前选中 ' + numberText(counts.boxes) + ' 件，建议分 2 批。'
        : '';
      const confirm = document.getElementById('batch-confirm');
      if (confirm) confirm.disabled = chosen.length === 0;
    };

    $$('[data-batch-select]').forEach(function (input) {
      input.addEventListener('change', function () {
        const id = input.getAttribute('data-batch-select');
        if (input.checked) state.deliverySelected[id] = true;
        else delete state.deliverySelected[id];
        updateBatchBar();
      });
    });

    $$('[data-batch-area]').forEach(function (button) {
      button.addEventListener('click', function () {
        const areaId = button.getAttribute('data-batch-area');
        orders.forEach(function (order) {
          if (order.areaId === areaId && !order.delivered) state.deliverySelected[order.id] = true;
        });
        renderDeliveryList({ trip: tripNo, scrollY: window.scrollY });
      });
    });

    const batchConfirm = document.getElementById('batch-confirm');
    if (batchConfirm) {
      batchConfirm.addEventListener('click', async function () {
        if (!canDeliver) {
          toast('先回装车页完成装车并发车');
          return;
        }
        const chosen = orders.filter(function (order) {
          return !order.delivered && state.deliverySelected[order.id];
        });
        if (!chosen.length) {
          toast('先勾选要确认的客户');
          return;
        }
        const counts = chosen.reduce(function (sum, order) {
          const count = loadCounts.get(order.id) || { boxes: 0, trays: 0 };
          sum.boxes += count.boxes;
          sum.trays += count.trays;
          return sum;
        }, { boxes: 0, trays: 0 });
        if (counts.boxes > state.cartCapacity) {
          const ok = await confirmDialog(
            '这一批超过板车参考容量',
            '板车约 ' + numberText(state.cartCapacity) + ' 件，当前选中 ' + numberText(counts.boxes) + ' 件。建议分 2 批；仍然确认这一批送达吗？',
            { confirmText: '仍然确认', danger: true }
          );
          if (!ok) return;
        }
        const now = C.nowISO();
        const updates = chosen.map(function (order) {
          return Object.assign({}, order, { delivered: true, loaded: true, updatedAt: now });
        });
        try {
          await DB.saveOrders(updates);
          state.deliveryBatch = false;
          state.deliverySelected = {};
          await renderDeliveryList({ trip: tripNo, scrollY: window.scrollY });
          toast('已确认 ' + chosen.length + ' 户送达', 1600);
        } catch (err) {
          toast('批量确认失败：' + errorText(err));
        }
      });
    }

    $$('[data-stop-deliver]').forEach(function (input) {
      input.addEventListener('change', async function () {
        const orderId = input.getAttribute('data-stop-deliver');
        const order = orders.find(function (o) { return o.id === orderId; });
        if (!canDeliver) {
          input.checked = !input.checked;
          toast('先回装车页完成装车并发车');
          return;
        }
        if (input.checked) {
          await markOrderDelivered(orderId, tripNo, true);
        } else {
          const ok = await confirmDialog(
            '撤销送达 ' + (order ? order.customerName : '') + '？',
            '撤销后这单会回到待送达，已装车状态保留。',
            { confirmText: '撤销送达', danger: true }
          );
          if (!ok) {
            input.checked = true;
            return;
          }
          await markOrderDelivered(orderId, tripNo, false);
        }
      });
    });

    $$('[data-stop-collect]').forEach(function (button) {
      button.addEventListener('click', function () {
        openCollectDialog(button.getAttribute('data-stop-collect'), tripNo);
      });
    });
  }

  function deliveryLinesHtml(lines, order) {
    const sorted = (lines || []).slice().sort(function (a, b) {
      return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
    });
    const rows = sorted.map(function (line) {
      const qtyText = C.formatQty(line.qty, line.unit);
      const trayHint = line.unit === '盘' ? '<span class="tiny muted"> · 计 1 件</span>' : '';
      const weightsText = line.pricingType === 'weight' ? lineWeightText(line) : '一口价';
      return '<div class="detail-line">' +
        '<span class="detail-name">' + esc(line.productName) + '</span>' +
        '<span class="detail-qty">' + esc(qtyText) + trayHint + '</span>' +
        '</div>' +
        '<div class="detail-weights">' + esc(weightsText) + '</div>';
    }).join('');
    return (rows || '<div class="small muted">没有明细</div>') +
      '<div class="detail-total"><span>合计</span><span>' + numberText(order.totalPieces) + ' 件</span></div>';
  }

  async function renderDeliveryStop(orderId) {
    const token = ++state.renderToken;
    let order;
    try {
      order = await DB.getOrder(orderId);
    } catch (err) {
      toast('读取订单失败：' + errorText(err));
      navigate('#/delivery', { replace: true });
      return;
    }
    if (!order) {
      toast('订单不存在');
      navigate('#/delivery', { replace: true });
      return;
    }
    if (C.isDateString(order.deliveryDate)) state.selectedDate = order.deliveryDate;
    const date = C.isDateString(order.deliveryDate) ? order.deliveryDate : state.selectedDate;
    let orders;
    let lines;
    try {
      const results = await Promise.all([
        DB.getOrdersByDate(date),
        DB.getOrderLines(order.id)
      ]);
      orders = results[0];
      lines = results[1];
    } catch (err) {
      toast('读取送货信息失败：' + errorText(err));
      navigate('#/delivery', { replace: true });
      return;
    }
    if (token !== state.renderToken) return;

    const tripNo = C.tripNoOf(order);
    state.selectedTrip = tripNo;
    const route = C.withTripPositions(orders.filter(function (o) {
      return C.tripNoOf(o) === tripNo;
    }), state.areas);
    const current = route.find(function (o) { return o.id === order.id; });
    if (!current) {
      toast('这张订单不在当前送货日期里');
      navigate('#/delivery?trip=' + tripNo, { replace: true });
      return;
    }
    const area = areaById(current.areaId) || fallbackArea();
    const cash = C.isCash(current);
    const recycle = C.recycleDisplay(current.recycle);
    const ordinal = orderOrdinalFor(current, orders);
    const phone = String(current.customerPhone || '').replace(/[^\d+]/g, '');
    const phoneBtn = phone
      ? '<a class="btn btn-secondary btn-sm" href="tel:' + escAttr(phone) + '">' + icon('phone') + ' 打电话</a>'
      : '';
    const mapBtn = current.customerAddress
      ? '<a class="btn btn-secondary btn-sm" target="_blank" rel="noopener" href="https://maps.apple.com/?q=' + encodeURIComponent(current.customerAddress) + '">' + icon('map') + ' 地图</a>'
      : '';
    const payHtml = cash
      ? (C.orderHasAmount(current)
        ? (C.orderDue(current) > 0
          ? '<strong class="text-alert">待收 ' + money(C.orderDue(current)) + '</strong>'
          : '已收 ' + money(C.receivedAmountOf(current)))
        : '未填总价')
      : '微信/转账';
    const paperChip = current.needsPaperNote ? '<span class="chip chip-orange">送货单</span>' : '';

    const html =
      '<div class="delivery-hero" style="' + areaStyle(area) + '">' +
      '<div class="between"><span class="station-pill">' + esc(tripLabel(tripNo)) + ' · 第 ' + current.deliveryPos + ' 站 / 共 ' + route.length + ' 站</span>' +
      '<span class="small muted">' + esc(C.formatDateCN(date)) + '</span></div>' +
      '<div class="delivery-title">' + nameWithWechat(current.customerName, orderWechat(current)) + (ordinal ? ' <span class="chip chip-outline">第 ' + ordinal + ' 单</span>' : '') + paperChip + '</div>' +
      '<div class="delivery-sub">' + esc([area.name, current.industry].filter(Boolean).join(' · ')) + '</div>' +
      '<div class="delivery-facts">' +
      '<span class="delivery-fact"><span>件数</span><strong>' + numberText(current.totalPieces) + ' 件</strong></span>' +
      (recycle ? '<span class="delivery-fact"><span>回收</span><strong>' + esc(recycle.compact) + '</strong></span>' : '') +
      (cash ? '<span class="delivery-fact"><span>现金</span><strong>' + payHtml + '</strong></span>' : '') +
      '</div>' +
      ((phoneBtn || mapBtn) ? '<div class="delivery-contact">' + phoneBtn + mapBtn + '</div>' : '') +
      '<div class="status-row mt-8">' + statusChips(current) + '</div>' +
      '</div>' +
      '<div class="focus-card">' +
      '<div class="focus-label">放货点</div>' +
      '<div class="drop-text">' + esc(current.dropPoint || '未填放货点（按地址送）') + '</div>' +
      (current.customerAddress ? '<div class="small muted mt-4">地址：' + esc(current.customerAddress) + '</div>' : '') +
      '</div>' +
      '<div class="focus-card">' +
      '<div class="section-head"><h2>明细</h2><span class="spacer"></span><span class="small muted">共 ' + numberText(current.totalPieces) + ' 件</span></div>' +
      deliveryLinesHtml(lines, current) +
      '</div>' +
      (current.note ? '<div class="focus-card"><div class="focus-label">备注</div><div class="small" style="line-height:1.7;">' + esc(current.note) + '</div></div>' : '');

    setScreen({
      title: '订单详情',
      subtitle: '',
      tab: 'delivery',
      back: '#/delivery?trip=' + tripNo,
      noTabbar: true,
      html: html
    });
    setActionbar('');
  }

  async function markOrderDelivered(orderId, tripNo, delivered) {
    const scrollY = window.scrollY;
    try {
      const order = await DB.getOrder(orderId);
      if (!order) {
        toast('订单不存在');
        return;
      }
      const next = !!delivered;
      if (!!order.delivered === next) return;
      order.delivered = next;
      if (next) order.loaded = true;
      order.updatedAt = C.nowISO();
      await DB.saveOrder(order);
      toast(next ? '已确认送达' : '已撤销送达', 1400);
      await renderDeliveryList({ trip: tripNo, scrollY: scrollY });
    } catch (err) {
      toast('保存失败：' + errorText(err));
    }
  }

  function openCollectDialog(orderId, tripNo) {
    DB.getOrder(orderId).then(function (order) {
      if (!order || !C.isCash(order)) return;
      if (!tripLockInfo(order.deliveryDate, C.tripNoOf(order))) {
        toast('先回装车页完成装车并发车');
        return;
      }
      const total = Number(order.totalAmount);
      const hasTotal = Number.isFinite(total) && total > 0;
      const received = C.receivedAmountOf(order);
      const due = C.orderDue(order);
      const sheet = openModal(
        '<div class="modal-head"><h2>收款 · ' + nameWithWechat(order.customerName, orderWechat(order)) + '</h2><button type="button" class="icon-btn" data-modal-close aria-label="关闭">' + icon('close') + '</button></div>' +
        '<div class="settings-row"><span class="muted">本单总价</span><strong>' + (hasTotal ? money(total) : '未填') + '</strong></div>' +
        '<div class="settings-row"><span class="muted">已收</span><strong>' + money(received) + '</strong></div>' +
        '<div class="settings-row"><span class="muted">剩余</span><strong>' + (hasTotal ? money(due) : '—') + '</strong></div>' +
        '<div class="field mt-12"><label for="collect-amount">本次收回金额</label><input class="input" id="collect-amount" type="text" inputmode="decimal" value="' + escAttr(due > 0 ? due : '') + '" placeholder="填本次实际收回"></div>' +
        '<div class="small muted" id="collect-diff"></div>' +
        '<div class="row mt-16" style="gap:8px;">' +
        '<button type="button" class="btn btn-secondary" style="flex:1;" id="collect-cancel">取消</button>' +
        '<button type="button" class="btn btn-primary" style="flex:1;" id="collect-save">确认收款</button>' +
        '</div>',
        { focus: false }
      );
      const input = sheet.querySelector('#collect-amount');
      const diff = sheet.querySelector('#collect-diff');
      function updateDiff() {
        const raw = input.value.trim();
        if (!hasTotal) {
          diff.textContent = '本单未填总价，只记录收回金额。';
          return;
        }
        if (raw === '' || !C.isNonNegativeNumber(raw)) {
          diff.textContent = '请输入本次收回金额。';
          return;
        }
        const after = C.round2(total - received - Number(raw));
        diff.textContent = after > 0 ? '收完还差 ' + money(after) : (after === 0 ? '正好收满' : '会多收 ' + money(-after));
      }
      input.addEventListener('input', updateDiff);
      updateDiff();
      input.focus();
      sheet.querySelector('#collect-cancel').addEventListener('click', closeModal);
      sheet.querySelector('#collect-save').addEventListener('click', async function () {
        const raw = input.value.trim();
        if (!C.isNonNegativeNumber(raw) || Number(raw) <= 0) {
          toast('请填本次收回金额');
          return;
        }
        try {
          const fresh = await DB.getOrder(orderId);
          if (!fresh) return;
          const freshTotal = Number(fresh.totalAmount);
          const freshHasTotal = Number.isFinite(freshTotal) && freshTotal > 0;
          const base = C.receivedAmountOf(fresh);
          let nextReceived = C.round2(base + Number(raw));
          if (freshHasTotal) nextReceived = Math.min(freshTotal, nextReceived);
          fresh.receivedAmount = nextReceived;
          fresh.paymentDone = freshHasTotal ? nextReceived >= freshTotal : nextReceived > 0;
          fresh.updatedAt = C.nowISO();
          const scrollY = window.scrollY;
          await DB.saveOrder(fresh);
          closeModal();
          await renderDeliveryList({ trip: tripNo, scrollY: scrollY });
          const left = freshHasTotal ? C.round2(freshTotal - nextReceived) : 0;
          toast(left > 0 ? '已收 ' + money(nextReceived) + '，还差 ' + money(left) : '已收 ' + money(nextReceived), 2400);
        } catch (err) {
          toast('保存失败：' + errorText(err));
        }
      });
    }).catch(function (err) {
      toast('读取订单失败：' + errorText(err));
    });
  }

  /* ---------------- 初始化 ---------------- */

  function bindGlobalEvents() {
    document.addEventListener('click', function (event) {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      const tab = target.closest('.tab');
      if (tab) {
        event.preventDefault();
        navigate(tab.getAttribute('href'), { replace: true });
        return;
      }
      const nav = target.closest('[data-nav]');
      if (nav) {
        event.preventDefault();
        navigate(nav.getAttribute('data-nav'));
        return;
      }
      const back = target.closest('[data-back]');
      if (back) {
        event.preventDefault();
        goBack(back.getAttribute('data-back') || '#/today');
        return;
      }
      if (target.closest('[data-modal-close]')) {
        event.preventDefault();
        closeModal();
        return;
      }
      const backdrop = target.closest('[data-modal-backdrop]');
      if (backdrop && event.target === backdrop) {
        closeModal();
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeModal();
    });

    window.addEventListener('scroll', function () {
      lastScrollY = window.scrollY;
    }, { passive: true });
    window.addEventListener('resize', syncAppbarHeight);
    window.addEventListener('orientationchange', function () { setTimeout(syncAppbarHeight, 120); });

    window.addEventListener('hashchange', function () {
      const oldHash = currentRouteHash;
      scrollMemory.set(oldHash, lastScrollY);
      const nextHash = location.hash || '#/today';
      if (!history.state || typeof history.state.eggDepth !== 'number') {
        const depth = typeof pendingDepth === 'number' ? pendingDepth : currentDepth + 1;
        history.replaceState({ eggDepth: depth, from: oldHash }, '', nextHash);
      }
      currentDepth = history.state.eggDepth;
      pendingDepth = null;
      pendingRouteScroll = scrollMemory.has(nextHash) ? scrollMemory.get(nextHash) : null;
      currentRouteHash = nextHash;
      route();
    });

    window.addEventListener('pagehide', function () {
      saveDraftNow();
    });

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') saveDraftNow();
    });

    window.addEventListener('egg-db-versionchange', function () {
      toast('数据已在另一个窗口更新，请关闭其他页面后重新打开', 5000);
    });
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      navigator.serviceWorker.register('./sw.js').catch(function () {
        /* 离线缓存失败不影响正常使用 */
      });
    }
  }

  async function init() {
    try {
      if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
      if (!history.state || typeof history.state.eggDepth !== 'number') {
        history.replaceState({ eggDepth: 0, from: null }, '', location.hash || '#/today');
      }
      currentDepth = history.state.eggDepth;
      renderTabbar();
      setScreen({
        title: '鸡蛋送货助手',
        tab: 'today',
        html: '<div class="empty"><div class="empty-icon">' + icon('box') + '</div><h3>正在打开…</h3><p>第一次打开会慢一点</p></div>'
      });
      await refreshBaseData();
      state.initialized = true;
      state.selectedDate = C.todayLocal();
      bindGlobalEvents();
      registerServiceWorker();
      route();
    } catch (err) {
      setScreen({
        title: '打开失败',
        tab: 'today',
        html: '<div class="empty"><div class="empty-icon">' + icon('box') + '</div><h3>应用打不开</h3><p>' + esc(errorText(err)) + '</p><button type="button" class="btn btn-primary mt-16" data-reload>重新加载</button></div>'
      });
      const reload = document.querySelector('[data-reload]');
      if (reload) reload.addEventListener('click', function () { location.reload(); });
    }
  }

  init();
})();
