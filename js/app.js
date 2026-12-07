/* 鸡蛋送货助手 — 页面与交互（第 1–2 步：基础数据、录单、装车、送货、多趟） */
(function () {
  'use strict';

  const C = window.Core;
  const DB = window.DB;
  const APP_VERSION = '0.4.0';
  const DRAFT_KEY = 'egg_draft_v1';
  const RECENT_KEY = 'egg_recent_customers_v1';

  const INDUSTRIES = ['餐饮', '超市', '菜市场', '干货店', '食堂', '个人', '其他'];
  const RECYCLE_OPTIONS = ['只收蛋盘', '箱盘都收', '都不收'];
  const PAYMENT_OPTIONS = ['现场收', '月结', '其他'];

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
    customerPrices: [],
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

  /* ---------------- 页面框架 ---------------- */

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
    document.body.classList.toggle('no-tabbar', !!opts.noTabbar);
    updateTabbar(opts.tab || 'today');
    clearActionbar();
    if (opts.scroll !== false) window.scrollTo(0, 0);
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
      message: message,
      actions: [
        { label: opts.cancelText || '取消', value: false },
        { label: opts.confirmText || '确定', value: true, primary: !opts.danger, danger: !!opts.danger }
      ]
    });
  }

  function navigate(hash) {
    closeModal();
    if (location.hash === hash) {
      route();
    } else {
      location.hash = hash;
    }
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
      return renderCustomerDetail(parts[1]);
    }
    if (head === 'products') {
      if (!parts[1]) return renderProducts();
      if (parts[1] === 'new') return renderProductForm(null);
      return renderProductForm(parts[1]);
    }
    if (head === 'prices') return renderPrices();
    if (head === 'areas') {
      if (!parts[1]) return renderAreas();
      if (parts[1] === 'new') return renderAreaForm(null);
      return renderAreaForm(parts[1]);
    }
    if (head === 'more') return renderMore();
    if (head === 'settings') return renderSettings();
    if (head === 'help') return renderHelp();
    if (head === 'stats') return renderStats(parsed.params);
    if (head === 'backup') return renderBackup();
    if (head === 'route') return renderRoute({ trip: parsed.params.get('trip') });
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
      DB.getAllCustomerPrices()
    ]);
    state.areas = results[0];
    state.customers = results[1];
    state.products = results[2];
    state.customerPrices = results[3];
  }

  function activeCustomers() {
    return state.customers.filter(function (c) { return !c.archived; });
  }

  function activeProducts() {
    return state.products.filter(function (p) { return !p.archived; });
  }

  function customerSearchText(customer) {
    return [customer.name, customer.phone, customer.address, areaName(customer.areaId), customer.industry]
      .join(' ').toLowerCase();
  }

  function paymentLabel(value) {
    return PAYMENT_OPTIONS.indexOf(value) >= 0 ? value : '现场收';
  }

  function recycleLabel(value) {
    return RECYCLE_OPTIONS.indexOf(value) >= 0 ? value : '都不收';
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
    if (order.delivered && paymentLabel(order.payment) === '现场收' && !order.paymentDone) {
      chips.push('<span class="chip chip-orange">待收款</span>');
    }
    if (order.delivered && paymentLabel(order.payment) === '其他' && !order.paymentDone) {
      chips.push('<span class="chip chip-orange">待处理收款</span>');
    }
    if (order.delivered && recycleLabel(order.recycle) !== '都不收' && !order.recycleDone) {
      chips.push('<span class="chip chip-orange">' + (recycleLabel(order.recycle) === '只收蛋盘' ? '待收蛋盘' : '待收箱盘') + '</span>');
    }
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
    let lastPriceUpdateDate;
    let lastBackupAt;
    try {
      const results = await Promise.all([
        DB.getOrdersByDate(date),
        DB.getOrdersByDate(yesterday),
        DB.getSetting('lastPriceUpdateDate', ''),
        DB.getSetting('lastBackupAt', '')
      ]);
      orders = results[0];
      yesterdayOrders = results[1];
      lastPriceUpdateDate = results[2];
      lastBackupAt = results[3];
    } catch (err) {
      toast('读取订单失败：' + errorText(err));
      orders = [];
      yesterdayOrders = [];
      lastPriceUpdateDate = '';
      lastBackupAt = '';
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
        amount: C.round2(C.sumBy(list, function (o) { return o.totalAmount; })),
        delivered: list.filter(function (o) { return o.delivered; }).length
      };
    });

    const totalPieces = C.round2(C.sumBy(orders, function (o) { return o.totalPieces; }));
    const totalAmount = C.round2(C.sumBy(orders, function (o) { return o.totalAmount; }));
    const paymentTotals = { '现场收': 0, '月结': 0, '其他': 0 };
    orders.forEach(function (order) {
      const key = paymentLabel(order.payment);
      paymentTotals[key] = C.round2(paymentTotals[key] + (Number(order.totalAmount) || 0));
    });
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
        '<div class="banner-main"><strong>还没有品种</strong>先添加品种和价格，才能录单。</div>' +
        '<button type="button" class="btn btn-sm btn-secondary" data-nav="#/products/new">去添加</button>' +
        '</div>';
    } else if (lastPriceUpdateDate !== today) {
      banners += '<div class="banner blue">' +
        '<div class="banner-main"><strong>今天的价格还没确认</strong>先点“今日调价”，避免用错价格。</div>' +
        '<button type="button" class="btn btn-sm btn-secondary" data-nav="#/prices">去调价</button>' +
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
        return '<button type="button" class="order-card" style="' + areaStyle(area) + '" data-nav="#/order/' + escAttr(order.id) + '">' +
          '<span class="seq-badge">' + esc(order.deliveryPos || '—') + '</span>' +
          '<div class="order-main">' +
          '<div class="order-title">' + esc(order.customerName || '未命名客户') + '</div>' +
          '<div class="order-sub">' + esc(area.name) + ' · ' + esc(order.summary || '查看明细') + '</div>' +
          '<div class="status-row">' + statusChips(order) + '</div>' +
          '</div>' +
          '<div class="order-side">' +
          '<span class="order-amount">' + money(order.totalAmount) + '</span>' +
          '<span class="order-pieces">' + numberText(order.totalPieces) + ' 件</span>' +
          '</div>' +
          '</button>';
      }).join('');
      return '<div class="area-group">' +
        '<div class="trip-head">' +
        '<span class="trip-head-name">' + tripLabel(group.tripNo) + '</span>' +
        '<span class="trip-head-meta">' + group.orders.length + ' 单 · ' + numberText(group.pieces) + ' 件 · ' + money(group.amount) + '</span>' +
        '<span class="trip-head-done">已送 ' + group.delivered + ' 单</span>' +
        '</div>' + cards + '</div>';
    }).join('');

    const emptyHtml = orders.length === 0
      ? '<div class="empty"><div class="empty-icon">' + icon('box') + '</div><h3>这天还没有订单</h3><p>客户下单后，点“新建订单”开始录。</p><button type="button" class="btn btn-primary mt-16" data-nav="' + escAttr(newOrderHash) + '">新建订单</button></div>'
      : groupsHtml;

    const html =
      '<div class="date-chips">' + dateChips + '</div>' +
      '<div class="field" style="margin-bottom:12px;"><input type="date" class="input" id="today-date" value="' + escAttr(date) + '" aria-label="送货日期"></div>' +
      (date !== today ? '<div class="mb-12"><button type="button" class="btn btn-sm btn-secondary" data-action="goto-today">回到今天</button></div>' : '') +
      banners +
      '<div class="divider" style="margin-top:4px;"></div>' +
      '<div class="between mb-8"><div class="small muted">' + esc(C.formatDateFull(date)) + '</div><div class="small muted">共 ' + orders.length + ' 单 · ' + groups.length + ' 趟</div></div>' +
      '<div class="summary-grid">' +
      '<div class="summary-card"><div class="summary-value">' + orders.length + '</div><div class="summary-label">订单数</div></div>' +
      '<div class="summary-card"><div class="summary-value">' + numberText(totalPieces) + '</div><div class="summary-label">全天件数</div></div>' +
      '<div class="summary-card"><div class="summary-value" style="font-size:18px;">' + money(totalAmount) + '</div><div class="summary-label">总金额</div></div>' +
      '</div>' +
      '<div class="pay-card">' +
      '<div class="pay-row"><span class="label">现场收</span><span class="value">' + money(paymentTotals['现场收']) + '</span></div>' +
      '<div class="pay-row"><span class="label">月结</span><span class="value">' + money(paymentTotals['月结']) + '</span></div>' +
      '<div class="pay-row"><span class="label">其他</span><span class="value">' + money(paymentTotals['其他']) + '</span></div>' +
      '</div>' +
      '<div class="mt-16"><button type="button" class="btn btn-primary btn-block btn-lg" data-nav="' + escAttr(newOrderHash) + '">＋ 新建订单</button></div>' +
      '<div class="section">' + emptyHtml + '</div>' +
      (orders.length
        ? '<div class="day-total"><div class="between"><span class="day-total-label">全天合计</span><strong class="day-total-value">' + numberText(totalPieces) + ' 件</strong></div>' +
          '<div class="small muted mt-4">' + groups.length + ' 趟 · ' + orders.length + ' 单 · ' + money(totalAmount) + '</div></div>'
        : '');

    setScreen({
      title: '今日',
      subtitle: C.formatDateCN(date),
      tab: 'today',
      html: html,
      actions: '<button type="button" class="btn btn-sm btn-secondary" data-nav="#/prices">今日调价</button>'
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
          '<span class="picker-title">' + esc(customer.name) + (customer.archived ? ' <span class="chip chip-gray">已停用</span>' : '') + '</span>' +
          '<span class="picker-sub">' + esc([customer.industry, customer.phone].filter(Boolean).join(' · ')) + '</span>' +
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
      navigate('#/customers');
      return;
    }
    if (token !== state.renderToken) return;

    const isEdit = !!customer;
    const areas = C.sortAreas(state.areas);
    const defaultAreaId = areas.length ? areas[0].id : '';
    const selectedAreaId = customer ? customer.areaId : defaultAreaId;
    const selectedIndustry = customer ? (customer.industry || '餐饮') : '餐饮';
    const selectedRecycle = customer ? recycleLabel(customer.recycle) : '都不收';
    const selectedPayment = customer ? paymentLabel(customer.payment) : '现场收';
    const usualItems = customer && Array.isArray(customer.usualItems) ? C.clone(customer.usualItems) : [];

    const areaOptions = areas.map(function (area) {
      return '<option value="' + escAttr(area.id) + '" ' + (area.id === selectedAreaId ? 'selected' : '') + '>' + esc(area.name) + '</option>';
    }).join('');
    const industryOptions = INDUSTRIES.map(function (item) {
      return '<option value="' + escAttr(item) + '" ' + (item === selectedIndustry ? 'selected' : '') + '>' + esc(item) + '</option>';
    }).join('');
    const recycleOptions = RECYCLE_OPTIONS.map(function (item) {
      return '<option value="' + escAttr(item) + '" ' + (item === selectedRecycle ? 'selected' : '') + '>' + esc(item) + '</option>';
    }).join('');
    const paymentOptions = PAYMENT_OPTIONS.map(function (item) {
      return '<option value="' + escAttr(item) + '" ' + (item === selectedPayment ? 'selected' : '') + '>' + esc(item) + '</option>';
    }).join('');

    const html =
      '<form id="customer-form" novalidate>' +
      '<div class="field"><label for="customer-name">客户名称 *</label><input class="input" id="customer-name" type="text" value="' + escAttr(customer ? customer.name : '') + '" placeholder="例如：老张饭店" autocomplete="off"></div>' +
      '<div class="form-grid">' +
      '<div class="field"><label for="customer-phone">电话</label><input class="input" id="customer-phone" type="tel" inputmode="tel" value="' + escAttr(customer ? customer.phone : '') + '" placeholder="选填"></div>' +
      '<div class="field"><label for="customer-industry">客户行业</label><select class="select" id="customer-industry">' + industryOptions + '</select></div>' +
      '</div>' +
      '<div class="field"><label for="customer-address">地址</label><input class="input" id="customer-address" type="text" value="' + escAttr(customer ? customer.address : '') + '" placeholder="选填，用于打开地图"></div>' +
      '<div class="field"><label for="customer-area">片区 *</label><select class="select" id="customer-area">' + areaOptions + '</select></div>' +
      '<div class="field"><label for="customer-drop">固定放货点</label><input class="input" id="customer-drop" type="text" value="' + escAttr(customer ? customer.dropPoint : '') + '" placeholder="例如：后门第三个冰柜旁边"></div>' +
      '<div class="form-grid">' +
      '<div class="field"><label for="customer-recycle">回收偏好</label><select class="select" id="customer-recycle">' + recycleOptions + '</select></div>' +
      '<div class="field"><label for="customer-payment">收款方式</label><select class="select" id="customer-payment">' + paymentOptions + '</select></div>' +
      '</div>' +
      '<div class="field"><label for="customer-recycle-note">回收抵扣备注</label><input class="input" id="customer-recycle-note" type="text" value="' + escAttr(customer ? customer.recycleNote : '') + '" placeholder="例如：蛋盘可抵 20 元（只显示，不自动算）"></div>' +
      '<div class="section">' +
      '<div class="section-head"><h2>常订品种</h2><span class="spacer"></span><button type="button" class="mini-btn" id="add-usual">＋ 添加</button></div>' +
      '<div id="usual-items"></div>' +
      '<div id="usual-empty" class="small muted ' + (usualItems.length ? 'hidden' : '') + '">还没有常订品种。录单时可以点“存为常订”自动生成，也可以在这里加。</div>' +
      '</div>' +
      '<div class="field mt-16"><label for="customer-note">备注</label><textarea class="textarea" id="customer-note" placeholder="其他偏好，例如：只收蛋盘、下午送">' + esc(customer ? customer.note : '') + '</textarea></div>' +
      '<button type="button" class="btn btn-primary btn-block" id="customer-save-bottom">' + (isEdit ? '保存修改' : '保存客户') + '</button>' +
      '</form>';

    setScreen({
      title: isEdit ? '编辑客户' : '新增客户',
      subtitle: isEdit ? customer.name : '',
      tab: 'more',
      back: isEdit ? '#/customers/' + customer.id : '#/customers',
      noTabbar: true,
      html: html,
      actions: '<button type="button" class="btn btn-sm btn-primary" id="customer-save-top">保存</button>'
    });

    setActionbar('<button type="button" class="btn btn-primary btn-block" id="customer-save-bar">' + (isEdit ? '保存修改' : '保存客户') + '</button>');

    const usualContainer = document.getElementById('usual-items');
    const usualEmpty = document.getElementById('usual-empty');

    function productOptions(selectedId) {
      return state.products.map(function (product) {
        return '<option value="' + escAttr(product.id) + '" ' + (product.id === selectedId ? 'selected' : '') + '>' + esc(product.name) + (product.archived ? '（已停用）' : '') + '</option>';
      }).join('');
    }

    function usualRowHtml(item) {
      const row = item || { productId: '', qty: 1, unit: '件' };
      return '<div class="card card-tight mb-8" data-usual-row>' +
        '<div class="form-grid" style="grid-template-columns:1.4fr .6fr .6fr;">' +
        '<div class="field"><label>品种</label><select class="select" data-usual-product>' + productOptions(row.productId) + '</select></div>' +
        '<div class="field"><label>数量</label><input class="input" data-usual-qty type="text" inputmode="numeric" value="' + escAttr(row.qty) + '"></div>' +
        '<div class="field"><label>单位</label><select class="select" data-usual-unit><option value="件" ' + (row.unit === '件' ? 'selected' : '') + '>件</option><option value="盘" ' + (row.unit === '盘' ? 'selected' : '') + '>盘</option></select></div>' +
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
        toast('先添加品种和价格');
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
      const usual = [];
      const seen = new Set();
      $$('[data-usual-row]', usualContainer).forEach(function (row) {
        const productId = $('[data-usual-product]', row).value;
        const qty = C.parseIntSafe($('[data-usual-qty]', row).value, 0);
        const unit = $('[data-usual-unit]', row).value;
        if (!productId || qty <= 0) return;
        const key = productId + '|' + unit;
        if (seen.has(key)) {
          const existing = usual.find(function (item) { return item.productId === productId && item.unit === unit; });
          if (existing) existing.qty += qty;
          return;
        }
        seen.add(key);
        usual.push({ productId: productId, qty: qty, unit: unit });
      });

      const now = C.nowISO();
      const record = {
        id: customer ? customer.id : C.uid(),
        name: name,
        phone: document.getElementById('customer-phone').value.trim(),
        address: document.getElementById('customer-address').value.trim(),
        areaId: areaId,
        industry: document.getElementById('customer-industry').value,
        dropPoint: document.getElementById('customer-drop').value.trim(),
        recycle: document.getElementById('customer-recycle').value,
        recycleNote: document.getElementById('customer-recycle-note').value.trim(),
        payment: document.getElementById('customer-payment').value,
        usualItems: usual,
        note: document.getElementById('customer-note').value.trim(),
        archived: customer ? !!customer.archived : false,
        createdAt: customer ? customer.createdAt : now,
        updatedAt: now
      };

      try {
        await DB.saveCustomer(record);
        await refreshBaseData();
        toast(isEdit ? '客户已保存' : '客户已添加');
        navigate('#/customers/' + record.id);
      } catch (err) {
        toast('保存失败：' + errorText(err));
      }
    }

    document.getElementById('customer-form').addEventListener('submit', function (event) {
      event.preventDefault();
      saveCustomerForm();
    });
    ['customer-save-top', 'customer-save-bottom', 'customer-save-bar'].forEach(function (id) {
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

  async function renderCustomerDetail(customerId) {
    const token = ++state.renderToken;
    const customer = customerById(customerId);
    if (!customer) {
      toast('客户不存在');
      navigate('#/customers');
      return;
    }
    let orders = [];
    let prices = [];
    try {
      const results = await Promise.all([
        DB.getOrdersByCustomer(customerId),
        DB.getCustomerPrices(customerId)
      ]);
      orders = results[0];
      prices = results[1];
    } catch (err) {
      toast('读取客户数据失败：' + errorText(err));
    }
    if (token !== state.renderToken) return;

    orders.sort(function (a, b) {
      return String(b.deliveryDate || '').localeCompare(String(a.deliveryDate || ''));
    });
    const totalOrders = orders.length;
    const totalPieces = C.round2(C.sumBy(orders, function (o) { return o.totalPieces; }));
    const totalAmount = C.round2(C.sumBy(orders, function (o) { return o.totalAmount; }));
    const area = areaById(customer.areaId) || fallbackArea();

    const usualHtml = (customer.usualItems || []).map(function (item) {
      const product = productById(item.productId);
      return '<span class="chip chip-outline">' + esc(product ? product.name : '已删除品种') + ' ' + C.formatQty(item.qty, item.unit) + '</span>';
    }).join('');

    const pricesHtml = prices.length
      ? prices.map(function (price) {
        const product = productById(price.productId);
        return '<div class="between" style="padding:7px 0;border-bottom:1px dashed var(--line);">' +
          '<span>' + esc(product ? product.name : '已删除品种') + ' · ' + esc(price.unit) + '</span>' +
          '<span class="row"><strong>' + money(price.price) + '</strong><button type="button" class="mini-btn danger" data-delete-price="' + escAttr(price.id) + '">删除</button></span>' +
          '</div>';
      }).join('')
      : '<div class="small muted">还没有专属价。录单时点明细上的“存价”也可以设置。</div>';

    const recentOrders = orders.slice(0, 10).map(function (order) {
      return '<button type="button" class="list-row" data-nav="#/order/' + escAttr(order.id) + '">' +
        '<span class="main"><span class="title">' + esc(C.formatDateCN(order.deliveryDate)) + ' · ' + numberText(order.totalPieces) + ' 件</span>' +
        '<span class="sub">' + esc(order.summary || '') + '</span></span>' +
        '<span class="row"><strong>' + money(order.totalAmount) + '</strong><span class="chev">' + icon('chev') + '</span></span>' +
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
      '<div class="between"><div><div class="order-title">' + esc(customer.name) + (customer.archived ? ' <span class="chip chip-gray">已停用</span>' : '') + '</div>' +
      '<div class="order-sub">' + esc(area.name) + ' · ' + esc(customer.industry || '未填行业') + ' · ' + esc(paymentLabel(customer.payment)) + '</div></div>' +
      '<span class="avatar" style="' + areaStyle(area) + '">' + esc(initialOf(customer.name)) + '</span></div>' +
      ((phoneRow || mapRow) ? '<div class="row mt-12" style="flex-wrap:wrap;">' + phoneRow + mapRow + '</div>' : '') +
      '<div class="divider"></div>' +
      '<div class="small muted" style="line-height:1.8;">' +
      '放货点：' + esc(customer.dropPoint || '未填') + '<br>' +
      '回收：' + esc(recycleLabel(customer.recycle)) + (customer.recycleNote ? '（' + esc(customer.recycleNote) + '）' : '') + '<br>' +
      (customer.note ? '备注：' + esc(customer.note) : '') +
      '</div></div>' +
      '<div class="summary-grid mt-12">' +
      '<div class="summary-card"><div class="summary-value">' + totalOrders + '</div><div class="summary-label">累计订单</div></div>' +
      '<div class="summary-card"><div class="summary-value">' + numberText(totalPieces) + '</div><div class="summary-label">累计件数</div></div>' +
      '<div class="summary-card"><div class="summary-value" style="font-size:17px;">' + money(totalAmount) + '</div><div class="summary-label">累计金额</div></div>' +
      '</div>' +
      '<div class="section"><div class="section-head"><h2>常订品种</h2></div><div class="chips">' + (usualHtml || '<span class="small muted">未设置</span>') + '</div></div>' +
      '<div class="section"><div class="section-head"><h2>专属价</h2><span class="spacer"></span><button type="button" class="mini-btn" id="add-special-price">＋ 添加</button></div>' + pricesHtml + '</div>' +
      '<div class="section"><div class="section-head"><h2>最近订单</h2></div><div class="list-card" style="padding:0 14px;">' + (recentOrders || '<div class="empty" style="padding:24px 0;"><p>还没有订单</p></div>') + '</div></div>' +
      '<div class="section"><button type="button" class="btn btn-secondary btn-block" data-nav="#/customers/' + escAttr(customer.id) + '/edit">编辑客户</button>' +
      '<button type="button" class="btn ' + (customer.archived ? 'btn-secondary' : 'btn-danger') + ' btn-block mt-8" id="toggle-archive">' + (customer.archived ? '恢复启用' : '停用客户') + '</button></div>';

    setScreen({
      title: '客户详情',
      subtitle: customer.name,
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

    const addPriceButton = document.getElementById('add-special-price');
    if (addPriceButton) {
      addPriceButton.addEventListener('click', function () {
        openSpecialPriceModal(customer);
      });
    }
    $$('[data-delete-price]').forEach(function (button) {
      button.addEventListener('click', async function () {
        const ok = await confirmDialog('删除这个专属价？', '删除后，这个客户这个品种会用今日默认价。', { confirmText: '删除', danger: true });
        if (!ok) return;
        try {
          await DB.deleteCustomerPrice(button.getAttribute('data-delete-price'));
          await refreshBaseData();
          renderCustomerDetail(customer.id);
          toast('已删除');
        } catch (err) {
          toast('删除失败：' + errorText(err));
        }
      });
    });
  }

  function openSpecialPriceModal(customer) {
    const products = activeProducts();
    if (!products.length) {
      toast('先添加品种');
      return;
    }
    const productOptions = products.map(function (product) {
      return '<option value="' + escAttr(product.id) + '">' + esc(product.name) + '</option>';
    }).join('');
    const sheet = openModal(
      '<div class="modal-head"><h2>新增专属价</h2><button type="button" class="icon-btn" data-modal-close aria-label="关闭">' + icon('close') + '</button></div>' +
      '<div class="field"><label for="special-product">品种</label><select class="select" id="special-product">' + productOptions + '</select></div>' +
      '<div class="form-grid">' +
      '<div class="field"><label for="special-unit">单位</label><select class="select" id="special-unit"><option value="件">件</option><option value="盘">盘</option></select></div>' +
      '<div class="field"><label for="special-price">单价（元）</label><input class="input" id="special-price" type="text" inputmode="decimal" placeholder="例如 100"></div>' +
      '</div>' +
      '<div class="small muted mb-12">这个价格只对这个客户、这个品种、这个单位生效，优先于今日价。</div>' +
      '<button type="button" class="btn btn-primary btn-block" id="special-save">保存专属价</button>',
      { focus: false }
    );
    sheet.querySelector('#special-save').addEventListener('click', async function () {
      const productId = sheet.querySelector('#special-product').value;
      const unit = sheet.querySelector('#special-unit').value;
      const priceValue = sheet.querySelector('#special-price').value.trim();
      if (!C.isNonNegativeNumber(priceValue)) {
        toast('请填正确的单价');
        return;
      }
      try {
        await DB.saveCustomerPrice({
          id: customer.id + '|' + productId + '|' + unit,
          customerId: customer.id,
          productId: productId,
          unit: unit,
          price: C.round2(Number(priceValue)),
          updatedAt: C.nowISO()
        });
        await refreshBaseData();
        closeModal();
        renderCustomerDetail(customer.id);
        toast('专属价已保存');
      } catch (err) {
        toast('保存失败：' + errorText(err));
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
      const box = C.productPrice(product, '件');
      const tray = C.productPrice(product, '盘');
      const priceText = [
        box !== null ? '件 ' + money(box) : '',
        tray !== null ? '盘 ' + money(tray) : ''
      ].filter(Boolean).join(' · ') || '未设价';
      return '<button type="button" class="list-row" data-nav="#/products/' + escAttr(product.id) + '">' +
        '<span class="avatar" style="--area:#1e3a8a;--area-bg:#eff6ff;">' + icon('tag') + '</span>' +
        '<span class="main"><span class="title">' + esc(product.name) + (product.archived ? ' <span class="chip chip-gray">已停用</span>' : '') + '</span>' +
        '<span class="sub">' + esc(priceText) + ' · 默认按' + esc(product.defaultUnit || '件') + '卖</span></span>' +
        '<span class="chev">' + icon('chev') + '</span></button>';
    }).join('');

    const html =
      '<div class="banner blue"><div class="banner-main"><strong>价格按“品种 + 单位”分别设</strong>同一个品种可以同时有件价和盘价；不卖的单位留空。</div></div>' +
      '<div class="row mb-12" style="gap:8px;"><button type="button" class="btn btn-primary" style="flex:1;" data-nav="#/products/new">＋ 新增品种</button><button type="button" class="btn btn-secondary" style="flex:1;" data-nav="#/prices">今日调价</button></div>' +
      '<div class="list-card" style="padding:0 14px;">' + (rows || '<div class="empty" style="padding:28px 0;"><div class="empty-icon">' + icon('tag') + '</div><h3>还没有品种</h3><p>先添加 6–10 个常卖品种。</p></div>') + '</div>';

    setScreen({
      title: '品种与价格',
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
      navigate('#/products');
      return;
    }
    if (token !== state.renderToken) return;

    const isEdit = !!product;
    const defaultUnit = product ? (product.defaultUnit || '件') : '件';
    const priceBox = product && product.priceBox !== null && product.priceBox !== undefined ? product.priceBox : '';
    const priceTray = product && product.priceTray !== null && product.priceTray !== undefined ? product.priceTray : '';

    const html =
      '<form id="product-form" novalidate>' +
      '<div class="field"><label for="product-name">品种名称 *</label><input class="input" id="product-name" type="text" value="' + escAttr(product ? product.name : '') + '" placeholder="例如：白蛋、绿蛋" autocomplete="off"></div>' +
      '<div class="field"><label>默认单位</label><div class="segmented" id="product-default-unit">' +
      '<button type="button" data-unit="件" class="' + (defaultUnit === '件' ? 'active' : '') + '">件（整箱）</button>' +
      '<button type="button" data-unit="盘" class="' + (defaultUnit === '盘' ? 'active' : '') + '">盘（散装）</button>' +
      '</div><div class="help">录单时优先带出这个单位，也可以临时切换。</div></div>' +
      '<div class="form-grid">' +
      '<div class="field"><label for="product-price-box">件价（元）</label><input class="input" id="product-price-box" type="text" inputmode="decimal" value="' + escAttr(priceBox) + '" placeholder="不按件卖可留空"></div>' +
      '<div class="field"><label for="product-price-tray">盘价（元）</label><input class="input" id="product-price-tray" type="text" inputmode="decimal" value="' + escAttr(priceTray) + '" placeholder="不按盘卖可留空"></div>' +
      '</div>' +
      '<div class="small muted mb-16">至少填一个价格。整箱用“件”，散装用“盘”。</div>' +
      '<div class="field"><label for="product-note">备注</label><input class="input" id="product-note" type="text" value="' + escAttr(product ? product.note : '') + '" placeholder="规格等，选填"></div>' +
      '<label class="checkline mb-16"><input type="checkbox" id="product-archived" ' + (product && product.archived ? 'checked' : '') + '> 停用这个品种（历史订单保留，录单不再显示）</label>' +
      '<button type="button" class="btn btn-primary btn-block" id="product-save-bottom">' + (isEdit ? '保存修改' : '保存品种') + '</button>' +
      '</form>';

    setScreen({
      title: isEdit ? '编辑品种' : '新增品种',
      subtitle: isEdit ? product.name : '',
      tab: 'more',
      back: '#/products',
      noTabbar: true,
      html: html,
      actions: '<button type="button" class="btn btn-sm btn-primary" id="product-save-top">保存</button>'
    });
    setActionbar('<button type="button" class="btn btn-primary btn-block" id="product-save-bar">' + (isEdit ? '保存修改' : '保存品种') + '</button>');

    let selectedUnit = defaultUnit;
    $$('#product-default-unit [data-unit]').forEach(function (button) {
      button.addEventListener('click', function () {
        selectedUnit = button.getAttribute('data-unit');
        $$('#product-default-unit [data-unit]').forEach(function (b) { b.classList.toggle('active', b === button); });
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
      const boxRaw = document.getElementById('product-price-box').value.trim();
      const trayRaw = document.getElementById('product-price-tray').value.trim();
      if (boxRaw === '' && trayRaw === '') {
        toast('件价和盘价至少填一个');
        return;
      }
      if (boxRaw !== '' && !C.isNonNegativeNumber(boxRaw)) {
        toast('件价格式不对');
        return;
      }
      if (trayRaw !== '' && !C.isNonNegativeNumber(trayRaw)) {
        toast('盘价格式不对');
        return;
      }
      const now = C.nowISO();
      const record = {
        id: product ? product.id : C.uid(),
        name: name,
        defaultUnit: selectedUnit,
        priceBox: boxRaw === '' ? null : C.round2(Number(boxRaw)),
        priceTray: trayRaw === '' ? null : C.round2(Number(trayRaw)),
        note: document.getElementById('product-note').value.trim(),
        archived: document.getElementById('product-archived').checked,
        createdAt: product ? product.createdAt : now,
        updatedAt: now
      };
      try {
        await DB.saveProduct(record);
        await refreshBaseData();
        toast(isEdit ? '品种已保存' : '品种已添加');
        navigate('#/products');
      } catch (err) {
        toast('保存失败：' + errorText(err));
      }
    }

    document.getElementById('product-form').addEventListener('submit', function (event) {
      event.preventDefault();
      saveProductForm();
    });
    ['product-save-top', 'product-save-bottom', 'product-save-bar'].forEach(function (id) {
      const button = document.getElementById(id);
      if (button) {
        button.addEventListener('click', function (event) {
          event.preventDefault();
          saveProductForm();
        });
      }
    });
  }

  async function renderPrices() {
    const token = ++state.renderToken;
    const products = activeProducts().slice().sort(function (a, b) {
      return String(a.name || '').localeCompare(String(b.name || ''), 'zh-CN');
    });
    if (token !== state.renderToken) return;

    const rows = products.map(function (product) {
      return '<div class="card" data-price-row data-product-id="' + escAttr(product.id) + '">' +
        '<div class="between"><strong>' + esc(product.name) + '</strong><span class="tiny muted">默认按' + esc(product.defaultUnit || '件') + '</span></div>' +
        '<div class="form-grid mt-8">' +
        '<div class="field"><label>件价（元）</label><input class="input" data-price-box type="text" inputmode="decimal" value="' + escAttr(product.priceBox === null || product.priceBox === undefined ? '' : product.priceBox) + '" placeholder="不卖可留空"></div>' +
        '<div class="field"><label>盘价（元）</label><input class="input" data-price-tray type="text" inputmode="decimal" value="' + escAttr(product.priceTray === null || product.priceTray === undefined ? '' : product.priceTray) + '" placeholder="不卖可留空"></div>' +
        '</div></div>';
    }).join('');

    const html =
      '<div class="banner blue"><div class="banner-main"><strong>只改今天以后的新订单</strong>已经录好的订单价格不会变。</div></div>' +
      (products.length ? rows : '<div class="empty"><div class="empty-icon">' + icon('tag') + '</div><h3>还没有品种</h3><p>先添加品种，再来调价。</p><button type="button" class="btn btn-primary mt-16" data-nav="#/products/new">去添加</button></div>');

    setScreen({
      title: '今日调价',
      subtitle: C.formatDateCN(C.todayLocal()),
      tab: 'more',
      back: '#/more',
      noTabbar: true,
      html: html,
      actions: '<button type="button" class="btn btn-sm btn-primary" id="prices-save-top">保存</button>'
    });
    if (products.length) {
      setActionbar('<button type="button" class="btn btn-primary btn-block" id="prices-save-bar">保存今日价</button>');
    }

    async function saveAllPrices() {
      const updates = [];
      let invalid = null;
      for (const row of $$('[data-price-row]')) {
        const productId = row.getAttribute('data-product-id');
        const product = productById(productId);
        const boxRaw = $('[data-price-box]', row).value.trim();
        const trayRaw = $('[data-price-tray]', row).value.trim();
        if (boxRaw === '' && trayRaw === '') {
          invalid = product ? product.name : '某个品种';
          break;
        }
        if (boxRaw !== '' && !C.isNonNegativeNumber(boxRaw)) {
          invalid = (product ? product.name : '某个品种') + '的件价';
          break;
        }
        if (trayRaw !== '' && !C.isNonNegativeNumber(trayRaw)) {
          invalid = (product ? product.name : '某个品种') + '的盘价';
          break;
        }
        updates.push(Object.assign({}, product, {
          priceBox: boxRaw === '' ? null : C.round2(Number(boxRaw)),
          priceTray: trayRaw === '' ? null : C.round2(Number(trayRaw)),
          updatedAt: C.nowISO()
        }));
      }
      if (invalid) {
        toast(invalid + ' 没填价格或格式不对');
        return;
      }
      try {
        await DB.saveProducts(updates);
        await DB.setSetting('lastPriceUpdateDate', C.todayLocal());
        await refreshBaseData();
        toast('今日价已保存');
        navigate('#/today');
      } catch (err) {
        toast('保存失败：' + errorText(err));
      }
    }

    ['prices-save-top', 'prices-save-bar'].forEach(function (id) {
      const button = document.getElementById(id);
      if (button) button.addEventListener('click', saveAllPrices);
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
      '<div class="list-card" style="padding:0 14px;">' + (rows || '<div class="empty" style="padding:28px 0;"><p>还没有片区</p></div>') + '</div>' +
      '<button type="button" class="btn btn-primary btn-block mt-16" data-nav="#/areas/new">＋ 新增片区</button>';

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
      navigate('#/areas');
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
      '<button type="button" class="btn btn-primary btn-block" id="area-save-bottom">' + (isEdit ? '保存修改' : '保存片区') + '</button>' +
      '</form>';

    setScreen({
      title: isEdit ? '编辑片区' : '新增片区',
      tab: 'more',
      back: '#/areas',
      noTabbar: true,
      html: html,
      actions: '<button type="button" class="btn btn-sm btn-primary" id="area-save-top">保存</button>'
    });
    setActionbar('<button type="button" class="btn btn-primary btn-block" id="area-save-bar">' + (isEdit ? '保存修改' : '保存片区') + '</button>');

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
        navigate('#/areas');
      } catch (err) {
        toast('保存失败：' + errorText(err));
      }
    }

    document.getElementById('area-form').addEventListener('submit', function (event) {
      event.preventDefault();
      saveAreaForm();
    });
    ['area-save-top', 'area-save-bottom', 'area-save-bar'].forEach(function (id) {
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
      saving: false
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

  function readDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return null;
      const draft = JSON.parse(raw);
      if (!draft || draft.version !== 1 || !draft.customerId || !Array.isArray(draft.lines)) return null;
      return draft;
    } catch (err) {
      return null;
    }
  }

  function saveDraftNow() {
    const editor = state.orderEditor;
    if (!editor || editor.mode !== 'new' || !editor.customerId || editor.saving) return;
    if (!editor.lines.length && !editor.note.trim()) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({
        version: 1,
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
            price: line.price,
            priceSource: line.priceSource,
            priceMissing: !!line.priceMissing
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
    try { localStorage.removeItem(DRAFT_KEY); } catch (err) { /* ignore */ }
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

  function sourceLabel(source) {
    return { special: '专属价', today: '今日价', manual: '手改', last: '上次价', missing: '未设价' }[source] || '';
  }

  function resolveLinePrice(customerId, product, unit) {
    const special = state.customerPrices.find(function (price) {
      return price.customerId === customerId && price.productId === product.id && price.unit === unit;
    });
    if (special) {
      return { price: Number(special.price), source: 'special' };
    }
    const todayPrice = C.productPrice(product, unit);
    if (todayPrice !== null) {
      return { price: todayPrice, source: 'today' };
    }
    return { price: null, source: 'missing' };
  }

  function makeLine(product, unit, qty, priceInfo) {
    const normalizedUnit = C.normalizeUnit(unit);
    const amount = priceInfo.price === null ? 0 : C.lineAmount(qty, priceInfo.price);
    return {
      id: C.uid(),
      productId: product.id,
      productName: product.name,
      qty: Number(qty) || 1,
      unit: normalizedUnit,
      price: priceInfo.price === null ? 0 : priceInfo.price,
      priceSource: priceInfo.source,
      priceMissing: priceInfo.price === null,
      amount: amount,
      pieces: C.piecesForLine(qty, normalizedUnit),
      createdAt: C.nowISO()
    };
  }

  function normalizeEditorLines(lines) {
    const result = [];
    (lines || []).forEach(function (line) {
      const product = productById(line.productId);
      if (!product) return;
      const unit = C.normalizeUnit(line.unit);
      const qty = Math.max(1, Number(line.qty) || 1);
      let price = Number(line.price);
      let source = line.priceSource || 'manual';
      let missing = !!line.priceMissing;
      if (!Number.isFinite(price) || price < 0) {
        price = 0;
        missing = true;
        source = 'missing';
      }
      result.push({
        id: line.id || C.uid(),
        productId: product.id,
        productName: line.productName || product.name,
        qty: qty,
        unit: unit,
        price: price,
        priceSource: source,
        priceMissing: missing,
        amount: C.lineAmount(qty, price),
        pieces: C.piecesForLine(qty, unit),
        createdAt: line.createdAt || C.nowISO()
      });
    });
    return result;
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
          navigate('#/today');
          return;
        }
        lines = await DB.getOrderLines(orderId);
        dayOrders = await DB.getOrdersByDate(order.deliveryDate || C.todayLocal());
      } catch (err) {
        toast('读取订单失败：' + errorText(err));
        navigate('#/today');
        return;
      }
      if (token !== state.renderToken) return;
      const customer = customerById(order.customerId);
      if (!customer) {
        toast('订单对应的客户档案不存在，无法编辑');
        navigate('#/today');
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
    const recentIds = recentCustomerIds();
    const recent = recentIds.map(function (id) { return customerById(id); }).filter(function (customer) {
      return customer && !customer.archived;
    });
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
        '<span class="picker-main"><span class="picker-title">' + esc(customer.name) + '</span>' +
        '<span class="picker-sub">' + esc([area.name, customer.industry, customer.phone].filter(Boolean).join(' · ')) + '</span></span>' +
        '<span class="chev">' + icon('chev') + '</span></button>';
    }

    const recentHtml = recent.length
      ? '<div class="card mb-12" data-customer-group style="padding:0 14px;"><div class="area-head" style="margin-top:12px;"><span class="area-name" style="color:var(--muted);">最近</span></div>' +
      recent.map(function (customer) {
        return customerRow(customer, areaById(customer.areaId) || fallbackArea());
      }).join('') + '</div>'
      : '';

    const groupsHtml = groups.map(function (group) {
      return '<div class="card mb-12" data-customer-group style="' + areaStyle(group.area) + ';padding:0 14px;">' +
        '<div class="area-head" style="margin-top:12px;"><span class="area-dot"></span><span class="area-name">' + esc(group.area.name) + '</span><span class="area-count">' + group.customers.length + ' 户</span></div>' +
        group.customers.map(function (customer) { return customerRow(customer, group.area); }).join('') +
        '</div>';
    }).join('');

    const html =
      '<div class="search-wrap">' + icon('search') + '<input class="input" id="order-customer-search" type="search" placeholder="搜索客户、电话、地址" autocomplete="off"></div>' +
      (customers.length ? (recentHtml + groupsHtml) : '<div class="empty"><div class="empty-icon">' + icon('users') + '</div><h3>还没有客户</h3><p>先添加常送客户，再回来录单。</p><button type="button" class="btn btn-primary mt-16" data-nav="#/customers/new">新增客户</button></div>') +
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
      const existing = await DB.getOrderForCustomerDate(customerId, editor.deliveryDate);
      if (existing && existing.id !== editor.orderId) {
        const open = await confirmDialog(
          '该客户这天已有订单',
          '是否打开那张订单继续加？一张单里加品种，避免同一天出现两张单。',
          { confirmText: '打开原单' }
        );
        if (open) {
          clearDraft();
          navigate('#/order/' + existing.id);
          return;
        }
        return;
      }
    } catch (err) {
      /* 检查失败不阻塞，保存时还会再查一次 */
    }

    editor.customerId = customer.id;
    editor.customer = customer;
    editor.areaId = customer.areaId;
    editor.tripNo = areaDefaultTrip(areaById(customer.areaId));
    editor.deliveryDate = C.isDateString(editor.deliveryDate) ? editor.deliveryDate : C.todayLocal();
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
    editor.loadedDraft = false;
    saveDraftSoon();
    renderOrderForm();
  }

  function usualItemsForCustomer(customer) {
    return (customer.usualItems || []).map(function (item, index) {
      const product = productById(item.productId);
      if (!product || product.archived) return null;
      const price = resolveLinePrice(customer.id, product, item.unit);
      return {
        index: index,
        product: product,
        qty: Number(item.qty) || 1,
        unit: C.normalizeUnit(item.unit),
        price: price
      };
    }).filter(Boolean);
  }

  function lineCardHtml(line) {
    const product = productById(line.productId) || { id: line.productId, name: line.productName, priceBox: null, priceTray: null };
    const customerId = state.orderEditor ? state.orderEditor.customerId : null;
    const availableUnits = ['件', '盘'].filter(function (unit) {
      if (unit === line.unit) return true;
      return resolveLinePrice(customerId, product, unit).price !== null;
    });
    const canSwitch = availableUnits.length > 1;
    const unitControl = canSwitch
      ? '<div class="unit-switch">' + availableUnits.map(function (unit) {
        return '<button type="button" class="mini-btn ' + (unit === line.unit ? 'active' : '') + '" data-line-unit="' + escAttr(line.id) + '" data-unit="' + escAttr(unit) + '">' + unit + '</button>';
      }).join('') + '</div>'
      : '<span class="unit-badge">' + esc(line.unit) + '</span>';
    const priceValue = line.priceMissing ? '' : line.price;
    const priceStyle = line.priceMissing ? ' style="border-color:#f59e0b;"' : '';
    return '<div class="line-card" data-line-id="' + escAttr(line.id) + '">' +
      '<div class="line-top">' +
      '<div class="line-name">' + esc(line.productName) + '</div>' +
      unitControl +
      '<button type="button" class="mini-btn star" data-line-star="' + escAttr(line.id) + '">存价</button>' +
      '<button type="button" class="mini-btn danger" data-line-remove="' + escAttr(line.id) + '">删</button>' +
      '</div>' +
      '<div class="line-controls">' +
      '<div class="stepper">' +
      '<button type="button" data-line-minus="' + escAttr(line.id) + '" aria-label="减少">−</button>' +
      '<input type="text" inputmode="numeric" value="' + escAttr(line.qty) + '" data-line-qty="' + escAttr(line.id) + '" aria-label="数量">' +
      '<button type="button" data-line-plus="' + escAttr(line.id) + '" aria-label="增加">＋</button>' +
      '</div>' +
      '<div class="price-box">' +
      '<input class="input" type="text" inputmode="decimal" value="' + escAttr(priceValue) + '" data-line-price="' + escAttr(line.id) + '" placeholder="填价" aria-label="单价"' + priceStyle + '>' +
      '<span class="unit-suffix">元/' + esc(line.unit) + '</span>' +
      '</div>' +
      '</div>' +
      '<div class="line-foot">' +
      '<span class="pieces" data-line-pieces>' + linePiecesText(line) + '</span>' +
      '<span class="row" style="gap:6px;"><span class="tiny muted" data-line-source>' + sourceLabel(line.priceSource) + '</span><span class="amount" data-line-amount>' + money(line.amount) + '</span></span>' +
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
    const amount = $('[data-line-amount]', card);
    if (amount) amount.textContent = money(line.amount);
    const source = $('[data-line-source]', card);
    if (source) source.textContent = sourceLabel(line.priceSource);
  }

  function updatePriceWarnings() {
    const editor = state.orderEditor;
    const container = document.getElementById('price-warning');
    if (!container || !editor) return;
    const missing = editor.lines.filter(function (line) { return line.priceMissing; }).length;
    const last = editor.lines.filter(function (line) { return line.priceSource === 'last'; }).length;
    let html = '';
    if (missing) {
      html += '<div class="banner"><div class="banner-main"><strong>有 ' + missing + ' 行还没有价格</strong>已按 0 元计。请填价，或去“今日调价”设置。</div></div>';
    }
    if (last) {
      html += '<div class="banner blue"><div class="banner-main"><strong>有 ' + last + ' 行沿用上次价格</strong>今天价格可能变了，请核对。</div></div>';
    }
    container.innerHTML = html;
  }

  function recalcOrder() {
    const editor = state.orderEditor;
    if (!editor) return;
    editor.lines.forEach(function (line) {
      line.amount = C.lineAmount(line.qty, line.price);
      line.pieces = C.piecesForLine(line.qty, line.unit);
    });
    const totalPieces = C.round2(C.sumBy(editor.lines, function (line) { return line.pieces; }));
    const totalAmount = C.round2(C.sumBy(editor.lines, function (line) { return line.amount; }));
    $$('[data-total-amount]').forEach(function (el) { el.textContent = money(totalAmount); });
    $$('[data-total-pieces]').forEach(function (el) { el.textContent = numberText(totalPieces); });
    $$('[data-line-count]').forEach(function (el) { el.textContent = String(editor.lines.length); });
    updatePriceWarnings();
    saveDraftSoon();
  }

  function renderOrderForm() {
    const editor = state.orderEditor;
    if (!editor || !editor.customer) {
      renderCustomerPicker();
      return;
    }
    const customer = editor.customer;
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
          esc(item.product.name) + ' ' + C.formatQty(item.qty, item.unit) +
          ' <span class="tiny muted">' + (item.price.price === null ? '未设价' : money(item.price.price)) + '</span>' +
          '</button>';
      }).join('')
      : '<span class="small muted">还没有常订品种。录完这单可以点“存为常订”。</span>';

    const draftBanner = editor.loadedDraft
      ? '<div class="banner blue"><div class="banner-main"><strong>正在继续上次未保存的草稿</strong>如果不需要，可以放弃后重新录。</div><button type="button" class="btn btn-sm btn-secondary" data-action="discard-draft">放弃草稿</button></div>'
      : '';

    const copyLastButton = editor.lastOrderLines && editor.lastOrderLines.length
      ? '<button type="button" class="btn btn-secondary btn-block mb-12" data-action="copy-last">复制上次订单（数量、单位）</button>'
      : '';

    const html =
      draftBanner +
      '<div class="card card-area" style="' + areaStyle(area) + '">' +
      '<div class="between"><div><div class="order-title">' + esc(customer.name) + '</div>' +
      '<div class="order-sub">' + esc(area.name) + ' · ' + esc(customer.industry || '未填行业') + ' · ' + esc(paymentLabel(customer.payment)) + '</div></div>' +
      '<button type="button" class="mini-btn" data-action="change-customer">换客户</button></div>' +
      '<div class="divider"></div>' +
      '<div class="small muted" style="line-height:1.7;">' +
      '放货点：' + esc(customer.dropPoint || '未填') + '<br>' +
      '回收：' + esc(recycleLabel(customer.recycle)) + (customer.recycleNote ? '（' + esc(customer.recycleNote) + '）' : '') +
      '</div></div>' +
      '<div class="field mt-12"><label for="order-date">送货日期</label><input class="input" id="order-date" type="date" value="' + escAttr(editor.deliveryDate) + '"></div>' +
      '<div class="field"><label for="order-area">片区（颜色和默认趟次）</label><select class="select" id="order-area">' + areaOptions + '</select>' +
      '<div class="small muted mt-4">默认跟客户档案；临时换片区可以在这里改。</div></div>' +
      '<div class="field"><label for="order-trip">第几趟</label><select class="select" id="order-trip">' + tripOptions + '</select>' +
      '<div class="small muted mt-4">默认跟片区（' + esc(tripLabel(areaDefaultTrip(area))) + '）；客户临时加单，可以改到别的趟。</div></div>' +
      '<div class="section"><div class="section-head"><h2>常订品种</h2><span class="spacer"></span><button type="button" class="mini-btn" data-action="save-as-usual">存为常订</button></div><div class="chips">' + usualHtml + '</div></div>' +
      '<div class="section"><div class="section-head"><h2>本单明细</h2></div>' +
      copyLastButton +
      '<div id="price-warning"></div>' +
      '<div id="order-lines"></div>' +
      '<button type="button" class="btn btn-primary btn-block mt-12" data-action="add-product">＋ 添加品种</button>' +
      '</div>' +
      '<div class="card mt-16"><div class="between"><span class="muted">合计</span><strong data-total-amount-inline>' + money(C.sumBy(editor.lines, function (l) { return l.amount; })) + '</strong></div>' +
      '<div class="small muted mt-4"><span data-total-pieces-inline>' + numberText(C.sumBy(editor.lines, function (l) { return l.pieces; })) + '</span> 件 · <span data-line-count-inline>' + editor.lines.length + '</span> 行</div></div>' +
      '<div class="field mt-16"><label for="order-note">备注</label><textarea class="textarea" id="order-note" placeholder="临时要求，例如：放后门、下午送">' + esc(editor.note) + '</textarea></div>' +
      (editor.mode === 'edit' ? '<button type="button" class="btn btn-danger btn-block mt-16" data-action="delete-order">删除这张订单</button>' : '');

    setScreen({
      title: editor.mode === 'edit' ? '编辑订单' : '新建订单',
      subtitle: customer.name,
      tab: 'order',
      back: '#/today',
      noTabbar: true,
      html: html,
      actions: '<button type="button" class="btn btn-sm btn-primary" data-action="save-order">保存</button>'
    });
    setActionbar(
      '<div class="totals"><div class="big" data-total-amount>' + money(C.sumBy(editor.lines, function (l) { return l.amount; })) + '</div>' +
      '<div class="small"><span data-total-pieces>' + numberText(C.sumBy(editor.lines, function (l) { return l.pieces; })) + '</span> 件 · <span data-line-count>' + editor.lines.length + '</span> 行</div></div>' +
      '<button type="button" class="btn btn-primary" data-action="save-order">保存</button>'
    );
    renderOrderLines();
    updatePriceWarnings();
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
      areaInput.addEventListener('change', function () {
        if (!areaInput.value) return;
        editor.areaId = areaInput.value;
        editor.tripNo = areaDefaultTrip(areaById(editor.areaId));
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
        const star = target.closest('[data-line-star]');
        if (star) {
          saveLineAsSpecial(star.getAttribute('data-line-star'));
          return;
        }
        const unitButton = target.closest('[data-line-unit]');
        if (unitButton) {
          changeLineUnit(unitButton.getAttribute('data-line-unit'), unitButton.getAttribute('data-unit'));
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
        const priceInput = target.closest('[data-line-price]');
        if (priceInput) {
          const line = editor.lines.find(function (l) { return l.id === priceInput.getAttribute('data-line-price'); });
          if (!line) return;
          const raw = priceInput.value.trim();
          if (raw === '') return;
          const value = Number(raw);
          if (Number.isFinite(value) && value >= 0) {
            line.price = C.round2(value);
            line.priceMissing = false;
            line.priceSource = 'manual';
            priceInput.style.borderColor = '';
            updateLineDom(line);
            recalcOrder();
          }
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
        const priceInput = target.closest('[data-line-price]');
        if (priceInput) {
          const line = editor.lines.find(function (l) { return l.id === priceInput.getAttribute('data-line-price'); });
          if (!line) return;
          const raw = priceInput.value.trim();
          if (raw === '') {
            priceInput.value = '0';
            line.price = 0;
            line.priceMissing = false;
            line.priceSource = 'manual';
            priceInput.style.borderColor = '';
            updateLineDom(line);
            recalcOrder();
          } else if (!C.isNonNegativeNumber(raw)) {
            priceInput.value = line.price;
          }
        }
      });
    }
  }

  function addLine(productId, unit, qty) {
    const editor = state.orderEditor;
    if (!editor || !editor.customer) return;
    const product = productById(productId);
    if (!product) {
      toast('品种不存在');
      return;
    }
    const normalizedUnit = C.normalizeUnit(unit);
    const addQty = Math.max(1, Number(qty) || 1);
    const existing = editor.lines.find(function (line) {
      return line.productId === productId && line.unit === normalizedUnit;
    });
    if (existing) {
      existing.qty += addQty;
      existing.amount = C.lineAmount(existing.qty, existing.price);
      existing.pieces = C.piecesForLine(existing.qty, existing.unit);
      renderOrderLines();
      recalcOrder();
      toast('已加到 ' + C.formatQty(existing.qty, existing.unit));
      return;
    }
    const priceInfo = resolveLinePrice(editor.customerId, product, normalizedUnit);
    const line = makeLine(product, normalizedUnit, addQty, priceInfo);
    editor.lines.push(line);
    renderOrderLines();
    recalcOrder();
    if (priceInfo.price === null) {
      toast('「' + product.name + '」没有' + normalizedUnit + '价，请手动填价');
    }
  }

  function changeLineUnit(lineId, unit) {
    const editor = state.orderEditor;
    if (!editor) return;
    const line = editor.lines.find(function (l) { return l.id === lineId; });
    if (!line || line.unit === unit) return;
    const product = productById(line.productId);
    if (!product) return;
    if (resolveLinePrice(editor.customerId, product, unit).price === null) {
      toast('这个品种没有' + unit + '价');
      return;
    }
    const existing = editor.lines.find(function (l) {
      return l.id !== line.id && l.productId === line.productId && l.unit === unit;
    });
    if (existing) {
      existing.qty += line.qty;
      existing.amount = C.lineAmount(existing.qty, existing.price);
      existing.pieces = C.piecesForLine(existing.qty, existing.unit);
      editor.lines = editor.lines.filter(function (l) { return l.id !== line.id; });
      renderOrderLines();
      recalcOrder();
      toast('已合并到同品种同单位');
      return;
    }
    const priceInfo = resolveLinePrice(editor.customerId, product, unit);
    line.unit = unit;
    line.price = priceInfo.price === null ? 0 : priceInfo.price;
    line.priceSource = priceInfo.source;
    line.priceMissing = priceInfo.price === null;
    line.amount = C.lineAmount(line.qty, line.price);
    line.pieces = C.piecesForLine(line.qty, unit);
    renderOrderLines();
    recalcOrder();
  }

  async function saveLineAsSpecial(lineId) {
    const editor = state.orderEditor;
    if (!editor || !editor.customer) return;
    const line = editor.lines.find(function (l) { return l.id === lineId; });
    if (!line) return;
    if (line.priceMissing) {
      toast('先填单价，再存专属价');
      return;
    }
    const ok = await confirmDialog(
      '存为专属价？',
      '把「' + editor.customer.name + '」的「' + line.productName + '（' + line.unit + '）」单价 ' + money(line.price) + ' 存为专属价。以后这个客户下这个品种这个单位，自动用这个价。',
      { confirmText: '存为专属价' }
    );
    if (!ok) return;
    try {
      await DB.saveCustomerPrice({
        id: editor.customerId + '|' + line.productId + '|' + line.unit,
        customerId: editor.customerId,
        productId: line.productId,
        unit: line.unit,
        price: line.price,
        updatedAt: C.nowISO()
      });
      await refreshBaseData();
      editor.customer = customerById(editor.customerId) || editor.customer;
      line.priceSource = 'special';
      updateLineDom(line);
      toast('已存为专属价');
    } catch (err) {
      toast('保存失败：' + errorText(err));
    }
  }

  function openProductPicker() {
    const editor = state.orderEditor;
    if (!editor) return;
    const products = activeProducts().slice().sort(function (a, b) {
      return String(a.name || '').localeCompare(String(b.name || ''), 'zh-CN');
    });

    const rows = products.map(function (product) {
      const unitInfos = ['件', '盘'].map(function (unit) {
        return { unit: unit, price: resolveLinePrice(editor.customerId, product, unit).price };
      }).filter(function (info) {
        return info.price !== null;
      });
      return '<div class="product-pick" data-product-row data-search="' + escAttr((product.name + ' ' + (product.note || '')).toLowerCase()) + '">' +
        '<div class="name">' + esc(product.name) + '<div class="prices">' + (unitInfos.length ? unitInfos.map(function (info) {
          return info.unit + ' ' + money(info.price);
        }).join(' · ') : '未设价') + '</div></div>' +
        '<div class="pick-actions">' + (unitInfos.length ? unitInfos.map(function (info) {
          return '<button type="button" class="btn btn-sm btn-secondary" data-pick-product="' + escAttr(product.id) + '" data-unit="' + escAttr(info.unit) + '">按' + info.unit + '</button>';
        }).join('') : '<button type="button" class="btn btn-sm btn-danger" data-nav="#/products/' + escAttr(product.id) + '">去设价</button>') + '</div>' +
        '</div>';
    }).join('');

    const sheet = openModal(
      '<div class="modal-head"><h2>添加品种</h2><button type="button" class="icon-btn" data-modal-close aria-label="关闭">' + icon('close') + '</button></div>' +
      '<div class="search-wrap">' + icon('search') + '<input class="input" id="product-picker-search" type="search" placeholder="搜索品种" autocomplete="off"></div>' +
      (products.length ? rows : '<div class="empty" style="padding:26px 0;"><div class="empty-icon">' + icon('tag') + '</div><h3>还没有品种</h3><p>先添加品种和价格。</p><button type="button" class="btn btn-primary mt-12" data-nav="#/products/new">去添加</button></div>'),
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
        addLine(button.getAttribute('data-pick-product'), button.getAttribute('data-unit'), 1);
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
      const ok = await confirmDialog('复制上次订单？', '当前明细会被替换成上次订单的品种、数量和单位。', { confirmText: '替换', danger: true });
      if (!ok) return;
    }
    const newLines = [];
    let lastPriceCount = 0;
    editor.lastOrderLines.forEach(function (oldLine) {
      const product = productById(oldLine.productId);
      if (!product || product.archived) return;
      const unit = C.normalizeUnit(oldLine.unit);
      const existing = newLines.find(function (line) {
        return line.productId === product.id && line.unit === unit;
      });
      if (existing) {
        existing.qty += Number(oldLine.qty) || 1;
        existing.amount = C.lineAmount(existing.qty, existing.price);
        existing.pieces = C.piecesForLine(existing.qty, existing.unit);
        return;
      }
      const priceInfo = resolveLinePrice(editor.customerId, product, unit);
      if (priceInfo.price === null) {
        lastPriceCount += 1;
        newLines.push({
          id: C.uid(),
          productId: product.id,
          productName: product.name,
          qty: Number(oldLine.qty) || 1,
          unit: unit,
          price: Number(oldLine.price) || 0,
          priceSource: 'last',
          priceMissing: false,
          amount: C.lineAmount(Number(oldLine.qty) || 1, Number(oldLine.price) || 0),
          pieces: C.piecesForLine(Number(oldLine.qty) || 1, unit),
          createdAt: C.nowISO()
        });
      } else {
        newLines.push(makeLine(product, unit, Number(oldLine.qty) || 1, priceInfo));
      }
    });
    editor.lines = newLines;
    renderOrderLines();
    recalcOrder();
    if (lastPriceCount) {
      toast('有 ' + lastPriceCount + ' 行没有今日价，已沿用上次价格，请核对');
    } else {
      toast('已复制上次订单');
    }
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
      '把当前明细的品种、数量和单位存为「' + editor.customer.name + '」的常订品种。价格不存，录单时按当天价格算。',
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
        existing.amount = C.lineAmount(existing.qty, existing.price);
        existing.pieces = C.piecesForLine(existing.qty, existing.unit);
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
      if (!Number.isFinite(Number(line.price)) || Number(line.price) < 0) {
        toast('单价不对');
        return;
      }
    }

    const missingCount = lines.filter(function (line) { return line.priceMissing; }).length;
    if (missingCount) {
      const ok = await confirmDialog('还有没填的价格', '有 ' + missingCount + ' 行还没填单价，保存后会按 0 元算。确定保存吗？', { confirmText: '仍然保存', danger: true });
      if (!ok) return;
    }
    const zeroCount = lines.filter(function (line) { return !line.priceMissing && Number(line.price) === 0; }).length;
    if (zeroCount) {
      const ok = await confirmDialog('单价为 0', '有 ' + zeroCount + ' 行单价是 0 元。确定保存吗？', { confirmText: '确定', danger: true });
      if (!ok) return;
    }

    const customer = editor.customer;
    const orderAreaId = editor.areaId || customer.areaId;
    const orderTripNo = normalizeTripNo(editor.tripNo, areaDefaultTrip(areaById(orderAreaId)));
    let existing = null;
    try {
      existing = await DB.getOrderForCustomerDate(customer.id, editor.deliveryDate);
    } catch (err) {
      /* 继续保存，唯一索引还会兜底 */
    }
    if (editor.mode === 'new' && existing) {
      const open = await confirmDialog('该客户这天已有订单', '不能重复建单。是否打开原来那张单继续加？', { confirmText: '打开原单' });
      if (open) {
        clearDraft();
        navigate('#/order/' + existing.id);
      }
      return;
    }
    if (editor.mode === 'edit' && existing && existing.id !== editor.orderId) {
      toast('该客户这天已有另一张订单，请先处理那张');
      return;
    }

    const original = editor.original;
    const physicalChanged = !!original && (
      linesSignature(editor.originalLines) !== linesSignature(lines) ||
      original.deliveryDate !== editor.deliveryDate ||
      C.tripNoOf(original) !== orderTripNo
    );
    const amountChanged = !!original && C.round2(original.totalAmount) !== C.round2(C.sumBy(lines, function (l) { return l.amount; }));

    if (original && original.delivered && (physicalChanged || amountChanged)) {
      const ok = await confirmDialog(
        '这张单已经送达',
        '修改后会重置送达/收箱/收款里受影响的状态，需要重新核对。确定保存吗？',
        { confirmText: '保存并重置', danger: true }
      );
      if (!ok) return;
    }

    let seq = original ? Number(original.seq) || 0 : 0;
    const tripChanged = !!original && C.tripNoOf(original) !== orderTripNo;
    const dayChanged = !!original && original.deliveryDate !== editor.deliveryDate;
    if (editor.mode === 'new' || !original || tripChanged || dayChanged) {
      try {
        seq = (await DB.getMaxSeq(editor.deliveryDate, orderTripNo)) + 10;
      } catch (err) {
        toast('读取排序失败：' + errorText(err));
        return;
      }
    }

    const now = C.nowISO();
    const totalPieces = C.round2(C.sumBy(lines, function (line) { return line.pieces; }));
    const totalAmount = C.round2(C.sumBy(lines, function (line) { return line.amount; }));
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
      recycle: recycleLabel(customer.recycle),
      recycleNote: customer.recycleNote || '',
      payment: paymentLabel(customer.payment),
      seq: seq,
      totalPieces: totalPieces,
      totalAmount: totalAmount,
      summary: C.linesSummary(lines, 3),
      note: (editor.note || '').trim(),
      loaded: original ? !!original.loaded : false,
      delivered: original ? !!original.delivered : false,
      recycleDone: original ? !!original.recycleDone : false,
      paymentDone: original ? !!original.paymentDone : false,
      createdAt: original ? original.createdAt : now,
      updatedAt: now
    };
    if (physicalChanged && order.loaded) order.loaded = false;
    if (original && original.delivered && (physicalChanged || amountChanged)) {
      order.delivered = false;
      order.recycleDone = false;
      order.paymentDone = false;
    }

    const lineRecords = lines.map(function (line) {
      return {
        id: line.id || C.uid(),
        orderId: order.id,
        productId: line.productId,
        productName: line.productName,
        qty: line.qty,
        unit: line.unit,
        price: line.price,
        amount: C.round2(line.amount),
        pieces: line.pieces,
        createdAt: line.createdAt || now
      };
    });

    editor.saving = true;
    try {
      await DB.saveOrderWithLines(order, lineRecords);
      if (editor.mode === 'new') clearDraft();
      rememberCustomer(customer.id);
      editor.dirty = false;
      const savedDate = editor.deliveryDate;
      const savedTrip = orderTripNo;
      const againHash = '#/order/new?fresh=1&date=' + encodeURIComponent(savedDate) + '&t=' + Date.now();
      const sheet = openModal(
        '<div class="modal-head"><h2>保存成功</h2></div>' +
        '<div class="muted" style="font-size:15px;line-height:1.6;">' + esc(customer.name) + ' · ' + esc(tripLabel(savedTrip)) + ' · ' + numberText(totalPieces) + ' 件 · ' + money(totalAmount) + '</div>' +
        '<div class="divider"></div>' +
        '<div class="row" style="gap:10px;"><button type="button" class="btn btn-secondary" style="flex:1;" id="success-today">回今日</button><button type="button" class="btn btn-secondary" style="flex:1;" id="success-again">再录一单</button></div>' +
        '<button type="button" class="btn btn-primary btn-block mt-12" id="success-route">去装车</button>',
        { focus: false }
      );
      sheet.querySelector('#success-today').addEventListener('click', function () {
        closeModal();
        state.selectedDate = savedDate;
        navigate('#/today');
      });
      sheet.querySelector('#success-again').addEventListener('click', function () {
        closeModal();
        navigate(againHash);
      });
      sheet.querySelector('#success-route').addEventListener('click', function () {
        closeModal();
        state.selectedDate = savedDate;
        state.selectedTrip = savedTrip;
        state.routeMode = 'load';
        state.routeSorting = false;
        navigate('#/route?trip=' + savedTrip);
      });
    } catch (err) {
      if (err && err.name === 'ConstraintError') {
        toast('这单和已有订单重复了。请回今日，打开原单继续加。');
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
    const ok = await confirmDialog('删除这张订单？', '删除后不能恢复，客户档案还在。', { confirmText: '删除', danger: true });
    if (!ok) return;
    try {
      await DB.deleteOrder(editor.orderId);
      toast('订单已删除');
      navigate('#/today');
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
    { key: 'product', label: '品种' },
    { key: 'trip', label: '趟次' }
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
        parts.push(unit + ' ' + numberText(C.round2(units[unit])));
      }
    });
    return parts.join(' · ');
  }

  function buildStatsView(orders, lines, dimKey) {
    const totalPieces = C.round2(C.sumBy(orders, function (o) { return o.totalPieces; }));
    const totalAmount = C.round2(C.sumBy(orders, function (o) { return o.totalAmount; }));
    const delivered = orders.filter(function (o) { return o.delivered; }).length;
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
            amount: 0,
            units: {}
          });
        }
        const row = map.get(key);
        row.orderIds.add(line.orderId);
        row.pieces += line.pieces !== undefined && line.pieces !== null
          ? Number(line.pieces) || 0
          : C.piecesForLine(line.qty, line.unit);
        row.amount += line.amount !== undefined && line.amount !== null
          ? Number(line.amount) || 0
          : C.lineAmount(line.qty, line.price);
        const unit = C.normalizeUnit(line.unit);
        row.units[unit] = (row.units[unit] || 0) + (Number(line.qty) || 0);
      });
      rows = Array.from(map.values()).map(function (row) {
        return {
          key: row.key,
          name: row.name,
          orderCount: row.orderIds.size,
          pieces: C.round2(row.pieces),
          amount: C.round2(row.amount),
          unitsText: statsUnitsText(row.units),
          nav: ''
        };
      });
    } else {
      const map = new Map();
      orders.forEach(function (order) {
        let key;
        let name;
        let nav = '';
        if (dimKey === 'customer') {
          key = order.customerId || '__none__';
          const customer = customerById(order.customerId);
          name = customer ? customer.name : (order.customerName || '已删除客户');
          if (customer) nav = '#/customers/' + order.customerId;
        } else if (dimKey === 'area') {
          key = order.areaId || '__none__';
          name = areaName(order.areaId);
        } else {
          key = String(C.tripNoOf(order));
          name = tripLabel(C.tripNoOf(order));
        }
        if (!map.has(key)) {
          map.set(key, { key: key, name: name, nav: nav, orderCount: 0, pieces: 0, amount: 0, unitsText: '' });
        }
        const row = map.get(key);
        row.orderCount += 1;
        row.pieces += Number(order.totalPieces) || 0;
        row.amount += Number(order.totalAmount) || 0;
      });
      rows = Array.from(map.values()).map(function (row) {
        return {
          key: row.key,
          name: row.name,
          orderCount: row.orderCount,
          pieces: C.round2(row.pieces),
          amount: C.round2(row.amount),
          unitsText: '',
          nav: row.nav
        };
      });
    }

    rows.sort(function (a, b) {
      if (b.amount !== a.amount) return b.amount - a.amount;
      if (b.pieces !== a.pieces) return b.pieces - a.pieces;
      return String(a.name || '').localeCompare(String(b.name || ''), 'zh-CN');
    });

    return {
      orderCount: orders.length,
      totalPieces: totalPieces,
      totalAmount: totalAmount,
      delivered: delivered,
      pending: orders.length - delivered,
      rows: rows
    };
  }

  function statsRowHtml(row, index) {
    const inner = '<span class="stats-rank">' + (index + 1) + '</span>' +
      '<span class="stats-main">' +
      '<span class="stats-name">' + esc(row.name) + '</span>' +
      '<span class="stats-sub">' + row.orderCount + ' 单 · ' + numberText(row.pieces) + ' 件' +
      (row.unitsText ? ' · ' + esc(row.unitsText) : '') + '</span>' +
      '</span>' +
      '<span class="stats-amount">' + money(row.amount) + '</span>' +
      (row.nav ? '<span class="chev">' + icon('chev') + '</span>' : '');
    if (row.nav) {
      return '<button type="button" class="stats-row" data-nav="' + escAttr(row.nav) + '">' + inner + '</button>';
    }
    return '<div class="stats-row">' + inner + '</div>';
  }

  function statsShellHtml(rangeKey, dimKey, from, to, range, view) {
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
      '<div class="summary-card"><div class="summary-value">' + (view ? numberText(view.totalPieces) : '—') + '</div><div class="summary-label">件数</div></div>' +
      '<div class="summary-card"><div class="summary-value" style="font-size:18px;">' + (view ? money(view.totalAmount) : '—') + '</div><div class="summary-label">金额</div></div>' +
      '</div>';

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
        '<div class="small muted mt-8" style="text-align:center;">CSV 里也有客户和金额，自己看，别发群。</div></div>'
      : '';

    return '<div class="date-chips stats-chips">' + rangeChips + '</div>' +
      customDates +
      '<div class="stats-label">汇总方式</div>' +
      '<div class="date-chips stats-chips">' + dimChips + '</div>' +
      '<div class="divider" style="margin-top:4px;"></div>' +
      '<div class="between mb-8"><div class="small muted">' + esc(statsRangeText(rangeKey, range.start, range.end)) + '</div>' +
      (view ? '<div class="small muted">共 ' + view.orderCount + ' 单</div>' : '') + '</div>' +
      summaryHtml +
      (view ? '<div class="small muted stats-note">已送 ' + view.delivered + ' 单 · 未送 ' + view.pending + ' 单 · 按金额从高到低</div>' : '') +
      listHtml +
      exportHtml;
  }

  function statsCsvText(view, dimKey, range) {
    const rows = [
      ['统计范围', csvRangeText(range.start, range.end)],
      ['汇总方式', '按' + statsDimLabel(dimKey)],
      [],
      ['名称', '单数', '件数', '金额', '数量明细']
    ];
    view.rows.forEach(function (row) {
      rows.push([
        row.name,
        row.orderCount,
        C.round2(row.pieces),
        Number(row.amount).toFixed(2),
        row.unitsText
      ]);
    });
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
        history.replaceState(null, '', hash);
        renderStats(new URLSearchParams(hash.split('?')[1] || ''));
      });
    });

    $$('[data-stats-dim]').forEach(function (button) {
      button.addEventListener('click', function () {
        const nextDim = button.getAttribute('data-stats-dim');
        const hash = statsHash(rangeKey, nextDim, from, to);
        history.replaceState(null, '', hash);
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
        history.replaceState(null, '', hash);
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
      history.replaceState(null, '', statsHash(rangeKey, dimKey, from, to));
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
    let failure = '';
    try {
      orders = await DB.getOrdersBetween(range.start, range.end);
      if (dimKey === 'product') {
        lines = await DB.getOrderLinesForOrders(orders.map(function (o) { return o.id; }));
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

    const view = buildStatsView(orders, lines, dimKey);
    setScreen({
      title: '统计',
      tab: 'more',
      back: '#/more',
      html: statsShellHtml(rangeKey, dimKey, from, to, range, view)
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
      version: 1,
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
      '客户姓名、电话、地址、专属价、订单和金额。<br>' +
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

      if (Number(payload.version) > 1) {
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
        navigate('#/today');
      } catch (err) {
        toast('恢复失败：' + errorText(err));
      }
    });
  }

  /* ---------------- 更多 ---------------- */

  function renderMore() {
    const activeCustomerCount = activeCustomers().length;
    const activeProductCount = activeProducts().length;
    const rows = [
      { iconName: 'users', title: '客户管理', sub: activeCustomerCount + ' 户在用', hash: '#/customers' },
      { iconName: 'tag', title: '品种与价格', sub: activeProductCount + ' 个品种在用', hash: '#/products' },
      { iconName: 'calendar', title: '今日调价', sub: '每天录单前先确认价格', hash: '#/prices' },
      { iconName: 'map', title: '片区管理', sub: '片区颜色和默认趟次', hash: '#/areas' },
      { iconName: 'chart', title: '统计', sub: '今天 / 本周 / 本月 / 自定义', hash: '#/stats' },
      { iconName: 'cloud', title: '数据备份', sub: '导出 / 恢复 / 每周提醒', hash: '#/backup' },
      { iconName: 'help', title: '使用说明', sub: '件数规则、价格规则', hash: '#/help' },
      { iconName: 'settings', title: '设置', sub: '版本、数据量、清空测试数据', hash: '#/settings' }
    ];
    const html = '<div class="list-card" style="padding:0 14px;">' + rows.map(function (row) {
      return '<button type="button" class="list-row" data-nav="' + row.hash + '">' +
        '<span class="avatar" style="--area:#1e3a8a;--area-bg:#eff6ff;">' + icon(row.iconName) + '</span>' +
        '<span class="main"><span class="title">' + esc(row.title) + '</span><span class="sub">' + esc(row.sub) + '</span></span>' +
        '<span class="chev">' + icon('chev') + '</span></button>';
    }).join('') + '</div>' +
      '<div class="small muted" style="text-align:center;padding:24px 0;">鸡蛋送货助手 v' + APP_VERSION + ' · 第 3 步（完整版）</div>';

    setScreen({
      title: '更多',
      tab: 'more',
      html: html
    });
  }

  async function renderSettings() {
    const token = ++state.renderToken;
    let counts = {};
    let estimate = null;
    let lastPrice = '';
    let lastBackup = '';
    try {
      const results = await Promise.all([
        DB.getCounts(),
        navigator.storage && navigator.storage.estimate ? navigator.storage.estimate() : Promise.resolve(null),
        DB.getSetting('lastPriceUpdateDate', ''),
        DB.getSetting('lastBackupAt', '')
      ]);
      counts = results[0];
      estimate = results[1];
      lastPrice = results[2];
      lastBackup = results[3];
    } catch (err) {
      toast('读取设置失败：' + errorText(err));
    }
    if (token !== state.renderToken) return;

    const storageText = estimate && estimate.usage !== undefined
      ? (estimate.usage / 1024 / 1024).toFixed(1) + ' MB' + (estimate.quota ? ' / ' + (estimate.quota / 1024 / 1024 / 1024).toFixed(1) + ' GB' : '')
      : '系统未提供';

    const html =
      '<div class="card">' +
      '<div class="settings-row"><span class="muted">版本</span><strong>v' + APP_VERSION + '（第 3 步 · 完整版）</strong></div>' +
      '<div class="settings-row"><span class="muted">客户</span><strong>' + (counts.customers || 0) + ' 户</strong></div>' +
      '<div class="settings-row"><span class="muted">品种</span><strong>' + (counts.products || 0) + ' 个</strong></div>' +
      '<div class="settings-row"><span class="muted">订单</span><strong>' + (counts.orders || 0) + ' 张</strong></div>' +
      '<div class="settings-row"><span class="muted">明细</span><strong>' + (counts.orderLines || 0) + ' 行</strong></div>' +
      '<div class="settings-row"><span class="muted">已用存储</span><strong>' + esc(storageText) + '</strong></div>' +
      '<div class="settings-row"><span class="muted">今日价最后确认</span><strong>' + esc(lastPrice ? C.formatDateCN(lastPrice) : '还没确认') + '</strong></div>' +
      '<div class="settings-row"><span class="muted">上次备份</span><strong>' + esc(lastBackup ? backupAgeText(lastBackup) : '还没备份过') + '</strong></div>' +
      '</div>' +
      '<div class="banner blue mt-16"><div class="banner-main"><strong>数据只在这台手机里</strong>记得每周导出备份；换手机前先备份。</div></div>' +
      '<div class="section"><button type="button" class="btn btn-danger btn-block" id="clear-test-data">清空所有业务数据</button>' +
      '<div class="small muted mt-8">会删除客户、品种、订单、价格；片区保留。清空前请先导出备份，清空后不能恢复。</div></div>';

    setScreen({
      title: '设置',
      tab: 'more',
      back: '#/more',
      html: html
    });

    document.getElementById('clear-test-data').addEventListener('click', async function () {
      const first = await confirmDialog('清空所有业务数据？', '客户、品种、订单和专属价都会删除，片区保留。建议先导出备份。', { confirmText: '继续', danger: true });
      if (!first) return;
      const second = await confirmDialog('再确认一次', '真的要清空所有业务数据吗？这个操作不能恢复。', { confirmText: '确定清空', danger: true });
      if (!second) return;
      try {
        await DB.clearBusinessData();
        clearDraft();
        await refreshBaseData();
        state.selectedDate = C.todayLocal();
        toast('已清空所有业务数据');
        navigate('#/today');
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
      '3. 检查件数和金额，点“保存”。<br>' +
      '4. 点“去装车”，选第几趟，按装车顺序装货；装好一单勾一单。<br>' +
      '5. 点“发车”进入本趟送货，按第 1 站到最后一站送。<br>' +
      '6. 一趟送完回仓库，切到下一趟继续装、继续送。<br>' +
      '7. 收工在“今日”看每趟件数，最后看全天总件数、总金额。' +
      '</div></div>' +
      '<div class="card"><div class="card-title">一天多趟怎么用</div><div class="small" style="line-height:1.8;">' +
      '录单时，“第几趟”默认跟片区；客户临时加单，可以改到别的趟。<br>' +
      '装车页、送货页顶部点“第 1 趟 / 第 2 趟…”切换，每趟单独装车、单独发车、单独看件数。<br>' +
      '每趟底部都有“全天合计”，最后核对一天的总件数。<br>' +
      '片区只决定默认趟次和颜色；一趟里的送货顺序，用“调整顺序”自由上移/下移。' +
      '</div></div>' +
      '<div class="card"><div class="card-title">装车和送货怎么用</div><div class="small" style="line-height:1.8;">' +
      '装车页默认是倒序：本趟第 1 站最后装，最后一站最先装。<br>' +
      '临时加单会排在本趟最后；点“调整顺序”用上移/下移改，装车顺序会自动反过来。<br>' +
      '送货页点“开始送货”，一站一屏：放货点、电话、地图、回收、收款都在上面。<br>' +
      '到站勾“已送达”“已收箱”“已收款”，再点“下一站”。' +
      '</div></div>' +
      '<div class="card"><div class="card-title">件数怎么算</div><div class="small" style="line-height:1.8;">' +
      '整箱：单位“件”，数量就是件数。例如白蛋 5 件 = 5 件。<br>' +
      '散装盘：单位“盘”，一行只算 1 件，不管几盘。例如绿蛋 3 盘 = 1 件。<br>' +
      '同一张单里，同一个品种同一个单位会自动合并，不会算多。' +
      '</div></div>' +
      '<div class="card"><div class="card-title">价格怎么算</div><div class="small" style="line-height:1.8;">' +
      '每个品种分别设件价和盘价；不卖的单位留空。<br>' +
      '客户有专属价时，优先用专属价；没有就用今日价。<br>' +
      '录单时改价，只影响这一单。<br>' +
      '点明细上的“存价”，才会把这个客户这个品种这个单位的价格长期存下来。<br>' +
      '“今日调价”只改今天以后的新订单，不改已经录好的单。' +
      '</div></div>' +
      '<div class="card"><div class="card-title">一天一张单</div><div class="small" style="line-height:1.8;">' +
      '同一个客户同一天只保留一张订单。客户后来加单，打开原来那张继续加，避免重复和漏算。' +
      '</div></div>' +
      '<div class="card"><div class="card-title">统计和 CSV</div><div class="small" style="line-height:1.8;">' +
      '更多 → 统计。可以看今天、本周、本月或自定义日期；按客户、片区、品种、趟次汇总。<br>' +
      '底部点“导出当前统计 CSV”，会打开分享或直接下载，Excel 能打开。<br>' +
      'CSV 里有客户和金额，只给自己看，别发群。' +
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

  function routeLoadLabel(loadingPos, total) {
    if (total <= 1) return '本趟唯一一单';
    if (loadingPos >= total) return '本趟最后装';
    if (loadingPos <= 1) return '本趟最先装';
    return '本趟第 ' + loadingPos + ' 位装';
  }

  function routeCardHtml(order, area, total, isFirst, isLast, sorting) {
    const delivered = !!order.delivered;
    const loaded = delivered || !!order.loaded;
    const loadLabel = routeLoadLabel(order.loadingPos, total);
    const loadClass = order.loadingPos >= total ? ' last' : (order.loadingPos <= 1 ? ' first' : '');
    const noteHtml = order.note
      ? '<span class="route-note">备注：' + esc(order.note) + '</span>'
      : '';
    const checkboxHtml = sorting
      ? ''
      : '<label class="load-toggle' + (delivered ? ' disabled' : '') + '">' +
        '<input type="checkbox" data-load-toggle="' + escAttr(order.id) + '"' + (loaded ? ' checked' : '') + (delivered ? ' disabled' : '') + '>' +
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
      '<span class="route-title">' + esc(order.customerName || '未命名客户') + '</span>' +
      '<span class="route-sub">' + esc(area.name) + ' · ' + esc(order.summary || '查看明细') + '</span>' +
      noteHtml +
      '<span class="status-row">' + statusChips(order) + '</span>' +
      '</button>' +
      '<div class="route-side">' +
      '<span class="route-pieces">' + numberText(order.totalPieces) + ' 件</span>' +
      '<span class="route-amount">' + money(order.totalAmount) + '</span>' +
      checkboxHtml +
      '</div>' +
      '</div>' +
      sortHtml +
      '</div>';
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

    const mode = state.routeMode === 'delivery' ? 'delivery' : 'load';
    const sorting = !!state.routeSorting && mode === 'delivery';
    const ordered = mode === 'load'
      ? C.sortOrdersForTripLoading(orders, state.areas)
      : C.withTripPositions(orders, state.areas);

    const totalPieces = C.round2(C.sumBy(orders, function (o) { return o.totalPieces; }));
    const totalAmount = C.round2(C.sumBy(orders, function (o) { return o.totalAmount; }));
    const loadedPieces = C.round2(C.sumBy(orders.filter(function (o) { return o.loaded || o.delivered; }), function (o) { return o.totalPieces; }));
    const unloadedPieces = C.round2(totalPieces - loadedPieces);
    const deliveredCount = orders.filter(function (o) { return o.delivered; }).length;
    const dayPieces = C.round2(C.sumBy(allOrders, function (o) { return o.totalPieces; }));
    const dayAmount = C.round2(C.sumBy(allOrders, function (o) { return o.totalAmount; }));
    const dayTrips = C.tripNumbersOf(allOrders).length;

    const cardsHtml = ordered.map(function (order, index) {
      const area = areaById(order.areaId) || fallbackArea();
      return routeCardHtml(order, area, ordered.length, index === 0, index === ordered.length - 1, sorting);
    }).join('');

    const modeHint = mode === 'load'
      ? '倒序装车：本趟第 1 站最后装，最后一站最先装。点客户名可改单；临时加单后点“调整顺序”移动。'
      : '正序送货：从本趟第 1 站送到最后一站。点客户名可改单。';

    const toolbar =
      '<div class="route-toolbar">' +
      '<div class="segmented route-switch">' +
      '<button type="button" data-route-mode="load" class="' + (mode === 'load' ? 'active' : '') + '">装车顺序</button>' +
      '<button type="button" data-route-mode="delivery" class="' + (mode === 'delivery' ? 'active' : '') + '">送货顺序</button>' +
      '</div>' +
      '<div class="route-hint">' + esc(modeHint) + '</div>' +
      '</div>';

    const summary =
      '<div class="summary-grid">' +
      '<div class="summary-card"><div class="summary-value">' + numberText(totalPieces) + '</div><div class="summary-label">本趟件数</div></div>' +
      '<div class="summary-card' + (loadedPieces > 0 ? ' loaded' : '') + '"><div class="summary-value">' + numberText(loadedPieces) + '</div><div class="summary-label">已装</div></div>' +
      '<div class="summary-card' + (unloadedPieces > 0 ? ' unloaded' : '') + '"><div class="summary-value">' + numberText(unloadedPieces) + '</div><div class="summary-label">未装</div></div>' +
      '</div>' +
      '<div class="small muted mt-8">本趟 ' + orders.length + ' 单 · 总金额 ' + money(totalAmount) + ' · 已送 ' + deliveredCount + ' 单</div>';

    const actionRow = orders.length
      ? '<div class="row mt-12" style="gap:8px;">' +
        '<button type="button" class="btn btn-secondary" style="flex:1;" data-action="toggle-sort">' + (sorting ? '完成调整' : '调整顺序') + '</button>' +
        '<button type="button" class="btn btn-primary" style="flex:1;" data-action="depart">发车</button>' +
        '</div>'
      : '';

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
      toolbar +
      (orders.length ? summary + actionRow + sortingBanner + '<div class="section">' + cardsHtml + '</div>' +
        dayTotal +
        '<div class="mt-16"><button type="button" class="btn btn-primary btn-block btn-lg" data-action="depart">发车</button></div>' : emptyHtml);

    setScreen({
      title: '装车',
      subtitle: C.formatDateCN(date),
      tab: 'route',
      html: html,
      actions: '<button type="button" class="btn btn-sm btn-secondary" data-nav="#/order/new?date=' + encodeURIComponent(date) + '">＋ 加单</button>'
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
        navigate('#/route?trip=' + nextTrip);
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

    const sortButton = document.querySelector('[data-action="toggle-sort"]');
    if (sortButton) {
      sortButton.addEventListener('click', function () {
        if (state.routeSorting) {
          state.routeSorting = false;
        } else {
          state.routeMode = 'delivery';
          state.routeSorting = true;
        }
        renderRoute({ trip: tripNo });
      });
    }

    $$('[data-action="depart"]').forEach(function (button) {
      button.addEventListener('click', function () {
        departRoute(unloadedPieces, tripNo);
      });
    });

    $$('[data-load-toggle]').forEach(function (checkbox) {
      checkbox.addEventListener('change', function () {
        setOrderLoaded(checkbox.getAttribute('data-load-toggle'), checkbox.checked);
      });
    });

    $$('[data-move-order]').forEach(function (button) {
      button.addEventListener('click', function () {
        moveOrderInTrip(button.getAttribute('data-move-order'), Number(button.getAttribute('data-direction')), tripNo);
      });
    });

    if (opts.focusOrderId) {
      const card = document.querySelector('.route-card[data-order-id="' + opts.focusOrderId + '"]');
      if (card) card.scrollIntoView({ block: 'center' });
    }
  }

  async function departRoute(unloadedPieces, tripNo) {
    if (unloadedPieces > 0) {
      const ok = await confirmDialog(
        '本趟还没装完',
        tripLabel(tripNo) + '还有 ' + numberText(unloadedPieces) + ' 件没勾“已装”。确定现在发车吗？',
        { confirmText: '仍然发车', danger: true }
      );
      if (!ok) return;
    }
    state.selectedTrip = normalizeTripNo(tripNo, 1);
    navigate('#/delivery?trip=' + state.selectedTrip);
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
        return Object.assign({}, item, { seq: (i + 1) * 10, updatedAt: now });
      });
      await DB.saveOrders(updates);
      if (location.hash.indexOf('#/route') === 0) {
        await renderRoute({ trip: targetTrip, focusOrderId: orderId });
      }
    } catch (err) {
      toast('调整顺序失败：' + errorText(err));
    }
  }

  /* ---------------- 送货 ---------------- */

  function stopRowHtml(order, area, isNext) {
    const cls = 'stop-row' + (order.delivered ? ' is-done' : '') + (isNext ? ' is-next' : '');
    return '<button type="button" class="' + cls + '" data-stop-id="' + escAttr(order.id) + '" data-delivery-pos="' + order.deliveryPos + '" data-nav="#/delivery/' + escAttr(order.id) + '" style="' + areaStyle(area) + '">' +
      '<span class="stop-badge">' + order.deliveryPos + '</span>' +
      '<span class="stop-main">' +
      '<span class="stop-title">' + esc(order.customerName || '未命名客户') + '</span>' +
      '<span class="stop-sub">' + esc(area.name) + ' · ' + esc(order.summary || '') + '</span>' +
      '<span class="status-row">' + statusChips(order) + '</span>' +
      '</span>' +
      '<span class="stop-side">' +
      '<span class="stop-pieces">' + numberText(order.totalPieces) + ' 件</span>' +
      '<span class="stop-amount">' + money(order.totalAmount) + '</span>' +
      '</span>' +
      '</button>';
  }

  async function renderDeliveryList(options) {
    const opts = options || {};
    const token = ++state.renderToken;
    const date = C.isDateString(state.selectedDate) ? state.selectedDate : C.todayLocal();
    state.selectedDate = date;
    let allOrders;
    try {
      allOrders = await DB.getOrdersByDate(date);
    } catch (err) {
      toast('读取送货清单失败：' + errorText(err));
      allOrders = [];
    }
    if (token !== state.renderToken) return;

    const tripNo = resolveTrip(allOrders, opts.trip, true);
    state.selectedTrip = tripNo;
    const orders = allOrders.filter(function (o) { return C.tripNoOf(o) === tripNo; });
    const route = C.withTripPositions(orders, state.areas);
    const totalPieces = C.round2(C.sumBy(orders, function (o) { return o.totalPieces; }));
    const totalAmount = C.round2(C.sumBy(orders, function (o) { return o.totalAmount; }));
    const deliveredCount = route.filter(function (o) { return o.delivered; }).length;
    const pendingCount = route.length - deliveredCount;
    const nextStop = route.find(function (o) { return !o.delivered; }) || null;
    const pendingCash = route.filter(function (o) {
      return o.delivered && paymentLabel(o.payment) === '现场收' && !o.paymentDone;
    });
    const pendingOther = route.filter(function (o) {
      return o.delivered && paymentLabel(o.payment) === '其他' && !o.paymentDone;
    });
    const pendingRecycle = route.filter(function (o) {
      return o.delivered && recycleLabel(o.recycle) !== '都不收' && !o.recycleDone;
    });
    const pendingCashAmount = C.round2(C.sumBy(pendingCash, function (o) { return o.totalAmount; }));
    const cashDoneAmount = C.round2(C.sumBy(route.filter(function (o) {
      return paymentLabel(o.payment) === '现场收' && o.paymentDone;
    }), function (o) { return o.totalAmount; }));
    const tripDone = orders.length > 0 && deliveredCount === orders.length;
    const dayTrips = C.tripNumbersOf(allOrders);
    const dayPieces = C.round2(C.sumBy(allOrders, function (o) { return o.totalPieces; }));
    const dayAmount = C.round2(C.sumBy(allOrders, function (o) { return o.totalAmount; }));
    const dayCashDone = C.round2(C.sumBy(allOrders.filter(function (o) {
      return paymentLabel(o.payment) === '现场收' && o.paymentDone;
    }), function (o) { return o.totalAmount; }));
    const allDayDone = allOrders.length > 0 && allOrders.every(function (o) { return o.delivered; });
    const nextTripNo = dayTrips.find(function (no) {
      return no !== tripNo && allOrders.some(function (o) {
        return C.tripNoOf(o) === no && !o.delivered;
      });
    });

    const banners = [];
    if (pendingCash.length || pendingOther.length) {
      const parts = [];
      if (pendingCash.length) parts.push('现场收 ' + pendingCash.length + ' 单，共 ' + money(pendingCashAmount));
      if (pendingOther.length) parts.push('其他 ' + pendingOther.length + ' 单还没处理');
      banners.push('<div class="banner"><div class="banner-main"><strong>本趟收款还没处理完</strong>' + parts.join('；') + '。</div></div>');
    }
    if (pendingRecycle.length) {
      banners.push('<div class="banner"><div class="banner-main"><strong>本趟还有 ' + pendingRecycle.length + ' 单没收箱盘</strong>到站后记得提醒。</div></div>');
    }

    let doneCard = '';
    if (allDayDone) {
      doneCard = '<div class="done-card">' +
        '<div class="done-mark">' + icon('check') + '</div>' +
        '<div><h2>今天全部送完</h2><p>' + dayTrips.length + ' 趟 · ' + allOrders.length + ' 单 · ' + numberText(dayPieces) + ' 件 · ' + money(dayAmount) + '</p>' +
        '<p class="small">现场收已收 ' + money(dayCashDone) + '</p></div>' +
        '</div>';
    } else if (tripDone) {
      doneCard = '<div class="done-card">' +
        '<div class="done-mark">' + icon('check') + '</div>' +
        '<div><h2>' + tripLabel(tripNo) + '全部送完</h2><p>' + orders.length + ' 单 · ' + numberText(totalPieces) + ' 件 · ' + money(totalAmount) + '</p>' +
        (nextTripNo
          ? '<button type="button" class="btn btn-primary mt-12" data-nav="#/delivery?trip=' + nextTripNo + '">去' + tripLabel(nextTripNo) + ' · ' + allOrders.filter(function (o) { return C.tripNoOf(o) === nextTripNo && !o.delivered; }).length + ' 单待送</button>'
          : '') +
        '</div>' +
        '</div>';
    }

    const startHtml = nextStop
      ? '<button type="button" class="btn btn-primary btn-block btn-lg mt-12" data-nav="#/delivery/' + escAttr(nextStop.id) + '">' +
        (deliveredCount > 0 ? '继续送货' : '开始送货') + ' · ' + tripLabel(tripNo) + ' 第 ' + nextStop.deliveryPos + ' 站</button>'
      : (!tripDone && orders.length ? '<button type="button" class="btn btn-secondary btn-block mt-12" data-nav="#/delivery/' + escAttr(route[0].id) + '">从头查看第 1 站</button>' : '');

    const rows = route.map(function (order) {
      const area = areaById(order.areaId) || fallbackArea();
      return stopRowHtml(order, area, nextStop && order.id === nextStop.id);
    }).join('');

    const dayTotal = allOrders.length
      ? '<div class="day-total mt-16">' +
        '<div class="between"><span class="day-total-label">全天合计</span><strong class="day-total-value">' + numberText(dayPieces) + ' 件</strong></div>' +
        '<div class="small muted mt-4">' + dayTrips.length + ' 趟 · ' + allOrders.length + ' 单 · ' + money(dayAmount) + '</div>' +
        '</div>'
      : '';

    const listHtml = allOrders.length
      ? '<div class="section">' + rows + '</div>' + dayTotal
      : '<div class="empty"><div class="empty-icon">' + icon('pin') + '</div><h3>这天还没有订单</h3><p>先录单，再送货。</p><button type="button" class="btn btn-primary mt-16" data-nav="#/order/new?date=' + encodeURIComponent(date) + '">新建订单</button></div>';

    const html =
      dateBarHtml('delivery-date', date) +
      tripTabsHtml(allOrders, tripNo) +
      '<div class="summary-grid">' +
      '<div class="summary-card"><div class="summary-value">' + route.length + '</div><div class="summary-label">本趟站点</div></div>' +
      '<div class="summary-card' + (deliveredCount > 0 ? ' loaded' : '') + '"><div class="summary-value">' + deliveredCount + '</div><div class="summary-label">已送达</div></div>' +
      '<div class="summary-card' + (pendingCount > 0 ? ' unloaded' : '') + '"><div class="summary-value">' + pendingCount + '</div><div class="summary-label">待送达</div></div>' +
      '</div>' +
      '<div class="small muted mt-8">本趟 ' + numberText(totalPieces) + ' 件 · 总额 ' + money(totalAmount) + ' · 现场收已收 ' + money(cashDoneAmount) + '</div>' +
      doneCard +
      startHtml +
      banners.join('') +
      listHtml;

    setScreen({
      title: '送货',
      subtitle: C.formatDateCN(date),
      tab: 'delivery',
      html: html
    });

    bindDateBar('delivery-date', function (value) {
      state.selectedDate = value;
      renderDeliveryList();
    });

    $$('[data-trip]').forEach(function (button) {
      button.addEventListener('click', function () {
        const nextTrip = normalizeTripNo(button.getAttribute('data-trip'), 1);
        state.selectedTrip = nextTrip;
        navigate('#/delivery?trip=' + nextTrip);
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
      return '<div class="detail-line">' +
        '<span class="detail-name">' + esc(line.productName) + '</span>' +
        '<span class="detail-qty">' + esc(qtyText) + trayHint + '</span>' +
        '<span class="detail-amount">' + money(line.amount) + '</span>' +
        '</div>';
    }).join('');
    return (rows || '<div class="small muted">没有明细</div>') +
      '<div class="detail-total"><span>合计</span><span>' + numberText(order.totalPieces) + ' 件 · ' + money(order.totalAmount) + '</span></div>';
  }

  async function renderDeliveryStop(orderId, options) {
    const opts = options || {};
    const token = ++state.renderToken;
    let order;
    try {
      order = await DB.getOrder(orderId);
    } catch (err) {
      toast('读取订单失败：' + errorText(err));
      navigate('#/delivery');
      return;
    }
    if (!order) {
      toast('订单不存在');
      navigate('#/delivery');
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
      navigate('#/delivery');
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
      navigate('#/delivery?trip=' + tripNo);
      return;
    }
    const area = areaById(current.areaId) || fallbackArea();
    const nextStop = route.find(function (o) {
      return o.deliveryPos > current.deliveryPos && !o.delivered;
    }) || null;
    const payment = paymentLabel(current.payment);
    const recycle = recycleLabel(current.recycle);
    const phone = String(current.customerPhone || '').replace(/[^\d+]/g, '');
    const phoneBtn = phone
      ? '<a class="btn btn-secondary btn-sm" href="tel:' + escAttr(phone) + '">' + icon('phone') + ' 打电话</a>'
      : '';
    const mapBtn = current.customerAddress
      ? '<a class="btn btn-secondary btn-sm" target="_blank" rel="noopener" href="https://maps.apple.com/?q=' + encodeURIComponent(current.customerAddress) + '">' + icon('map') + ' 地图</a>'
      : '';
    const notLoadedBanner = (!current.loaded && !current.delivered)
      ? '<div class="banner"><div class="banner-main"><strong>这单还没勾装车</strong>确认货在车上，再送这一站。</div></div>'
      : '';

    let recycleHtml = '';
    if (recycle !== '都不收') {
      recycleHtml = '<div class="focus-card">' +
        '<div class="between"><div><div class="focus-label">回收</div><div class="focus-value">' + esc(recycle) + '</div></div>' +
        (current.recycleDone ? '<span class="chip chip-green">已收</span>' : '<span class="chip chip-orange">待收</span>') +
        '</div>' +
        (current.recycleNote ? '<div class="small muted mt-4">' + esc(current.recycleNote) + '</div>' : '') +
        '<button type="button" class="btn ' + (current.recycleDone ? 'btn-secondary' : 'btn-primary') + ' btn-block mt-12" data-toggle-recycle>' +
        (current.recycleDone ? '✓ 已收（点一下撤销）' : (recycle === '只收蛋盘' ? '标记已收蛋盘' : '标记已收箱和蛋盘')) +
        '</button></div>';
    } else {
      recycleHtml = '<div class="focus-card"><div class="focus-label">回收</div><div class="muted">客户不收箱盘，不用回收。</div></div>';
    }

    let paymentHtml = '';
    if (payment === '现场收') {
      paymentHtml = '<div class="focus-card">' +
        '<div class="between"><div><div class="focus-label">收款</div><div class="focus-value">现场收</div></div>' +
        '<div class="pay-big">' + money(current.totalAmount) + '</div></div>' +
        (current.paymentDone ? '<div class="chip chip-green mt-8">已收款</div>' : '<div class="chip chip-orange mt-8">待收款</div>') +
        '<button type="button" class="btn ' + (current.paymentDone ? 'btn-secondary' : 'btn-primary') + ' btn-block mt-12" data-toggle-payment>' +
        (current.paymentDone ? '✓ 已收款（点一下撤销）' : '标记已收款 ' + money(current.totalAmount)) +
        '</button></div>';
    } else if (payment === '其他') {
      paymentHtml = '<div class="focus-card">' +
        '<div class="between"><div><div class="focus-label">收款</div><div class="focus-value">其他</div></div>' +
        '<div class="pay-big">' + money(current.totalAmount) + '</div></div>' +
        (current.paymentDone ? '<div class="chip chip-green mt-8">已处理</div>' : '<div class="chip chip-orange mt-8">待处理</div>') +
        '<button type="button" class="btn ' + (current.paymentDone ? 'btn-secondary' : 'btn-primary') + ' btn-block mt-12" data-toggle-payment>' +
        (current.paymentDone ? '✓ 已处理（点一下撤销）' : '标记已处理') +
        '</button></div>';
    } else {
      paymentHtml = '<div class="focus-card">' +
        '<div class="between"><div><div class="focus-label">收款</div><div class="focus-value">月结</div></div>' +
        '<div class="pay-big">' + money(current.totalAmount) + '</div></div>' +
        '<div class="small muted mt-8">月结，不现场收。</div></div>';
    }

    const html =
      notLoadedBanner +
      '<div class="delivery-hero" style="' + areaStyle(area) + '">' +
      '<div class="between"><span class="station-pill">' + esc(tripLabel(tripNo)) + ' · 第 ' + current.deliveryPos + ' 站 / 共 ' + route.length + ' 站</span>' +
      '<span class="small muted">' + esc(C.formatDateCN(date)) + '</span></div>' +
      '<div class="delivery-title">' + esc(current.customerName || '未命名客户') + '</div>' +
      '<div class="delivery-sub">' + esc([area.name, current.industry, payment].filter(Boolean).join(' · ')) + '</div>' +
      '<div class="delivery-facts">' +
      '<span class="delivery-fact"><span>应收</span><strong>' + money(current.totalAmount) + '</strong></span>' +
      '<span class="delivery-fact"><span>回收</span><strong>' + esc(recycle === '都不收' ? '不用收' : recycle) + '</strong></span>' +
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
      (current.note ? '<div class="focus-card"><div class="focus-label">备注</div><div class="small" style="line-height:1.7;">' + esc(current.note) + '</div></div>' : '') +
      recycleHtml +
      paymentHtml;

    setScreen({
      title: tripLabel(tripNo) + ' · 第 ' + current.deliveryPos + ' 站 / 共 ' + route.length + ' 站',
      subtitle: current.customerName || '',
      tab: 'delivery',
      back: '#/delivery?trip=' + tripNo,
      noTabbar: true,
      html: html
    });

    const nextLabel = nextStop ? '下一站 · 第 ' + nextStop.deliveryPos + ' 站' : '回本趟列表';
    const actionHtml = current.delivered
      ? '<button type="button" class="btn btn-secondary" style="flex:1;" data-delivery-action="undo-deliver">撤销送达</button>' +
        '<button type="button" class="btn btn-primary" style="flex:1;" data-delivery-action="next">' + nextLabel + '</button>'
      : '<button type="button" class="btn btn-secondary" style="flex:1;" data-delivery-action="next">' + nextLabel + '</button>' +
        '<button type="button" class="btn btn-primary" style="flex:1;" data-delivery-action="deliver">✓ 已送达</button>';
    setActionbar(actionHtml);

    const deliverButton = document.querySelector('[data-delivery-action="deliver"]');
    if (deliverButton) deliverButton.addEventListener('click', function () {
      setOrderDelivered(current.id, true);
    });
    const undoButton = document.querySelector('[data-delivery-action="undo-deliver"]');
    if (undoButton) undoButton.addEventListener('click', function () {
      setOrderDelivered(current.id, false);
    });
    const nextButton = document.querySelector('[data-delivery-action="next"]');
    if (nextButton) nextButton.addEventListener('click', function () {
      goNextStop(current.id, current.delivered, tripNo);
    });
    const recycleButton = document.querySelector('[data-toggle-recycle]');
    if (recycleButton) recycleButton.addEventListener('click', function () {
      toggleOrderFlag(current.id, 'recycleDone', '回收');
    });
    const paymentButton = document.querySelector('[data-toggle-payment]');
    if (paymentButton) paymentButton.addEventListener('click', function () {
      toggleOrderFlag(current.id, 'paymentDone', '收款');
    });

    if (opts.keepScroll) {
      window.scrollTo(0, opts.scrollY || 0);
    }
  }

  async function setOrderDelivered(orderId, delivered) {
    try {
      const order = await DB.getOrder(orderId);
      if (!order) {
        toast('订单不存在');
        return;
      }
      order.delivered = !!delivered;
      if (delivered) order.loaded = true;
      order.updatedAt = C.nowISO();
      await DB.saveOrder(order);
      toast(delivered ? '已标记送达' : '已撤销送达', 1400);
      if (location.hash.indexOf('#/delivery/' + orderId) === 0) {
        await renderDeliveryStop(orderId, { keepScroll: true, scrollY: window.scrollY });
      }
    } catch (err) {
      toast('保存失败：' + errorText(err));
    }
  }

  async function toggleOrderFlag(orderId, field, label) {
    try {
      const order = await DB.getOrder(orderId);
      if (!order) {
        toast('订单不存在');
        return;
      }
      order[field] = !order[field];
      order.updatedAt = C.nowISO();
      await DB.saveOrder(order);
      toast(order[field] ? label + '已勾选' : label + '已撤销', 1400);
      if (location.hash.indexOf('#/delivery/' + orderId) === 0) {
        await renderDeliveryStop(orderId, { keepScroll: true, scrollY: window.scrollY });
      }
    } catch (err) {
      toast('保存失败：' + errorText(err));
    }
  }

  async function goNextStop(currentId, delivered, tripNo) {
    if (!delivered) {
      const ok = await confirmDialog(
        '这站还没勾已送达',
        '确定先去下一站吗？回来还可以补勾。',
        { confirmText: '先去下一站' }
      );
      if (!ok) return;
    }
    try {
      const date = state.selectedDate;
      const orders = await DB.getOrdersByDate(date);
      const targetTrip = normalizeTripNo(tripNo, state.selectedTrip);
      const route = C.withTripPositions(orders.filter(function (o) {
        return C.tripNoOf(o) === targetTrip;
      }), state.areas);
      const current = route.find(function (o) { return o.id === currentId; });
      const basePos = current ? current.deliveryPos : 0;
      const next = route.find(function (o) {
        return o.deliveryPos > basePos && !o.delivered;
      });
      if (next) navigate('#/delivery/' + next.id);
      else navigate('#/delivery?trip=' + targetTrip);
    } catch (err) {
      toast('读取下一站失败：' + errorText(err));
    }
  }

  /* ---------------- 初始化 ---------------- */

  function bindGlobalEvents() {
    document.addEventListener('click', function (event) {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      const nav = target.closest('[data-nav]');
      if (nav) {
        event.preventDefault();
        navigate(nav.getAttribute('data-nav'));
        return;
      }
      const back = target.closest('[data-back]');
      if (back) {
        event.preventDefault();
        const hash = back.getAttribute('data-back');
        if (hash) navigate(hash);
        else history.back();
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

    window.addEventListener('hashchange', function () {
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
