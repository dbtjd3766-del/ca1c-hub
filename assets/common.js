/* 똑딱계산 — 공통 스크립트
   모든 계산은 사용자의 브라우저 안에서만 실행되며, 어떤 입력값도 서버로 전송되지 않습니다. */
(function () {
  'use strict';

  var QQ = (window.QQ = window.QQ || {});

  QQ.el = function (id) {
    return document.getElementById(id);
  };

  QQ.num = function (v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    if (v === null || v === undefined) return 0;
    var n = Number(String(v).replace(/[^0-9.\-]/g, ''));
    return isFinite(n) ? n : 0;
  };

  QQ.val = function (id) {
    var el = document.getElementById(id);
    return el ? QQ.num(el.value) : 0;
  };

  QQ.checked = function (id) {
    var el = document.getElementById(id);
    return !!(el && el.checked);
  };

  QQ.radio = function (name) {
    var el = document.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : '';
  };

  QQ.fmt = function (n) {
    var r = Math.round(QQ.num(n));
    if (Object.is(r, -0)) r = 0;
    return (r < 0 ? '-' : '') + Math.abs(r).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };

  QQ.krw = function (n) {
    return QQ.fmt(n) + '원';
  };

  QQ.fix = function (n, d) {
    var x = QQ.num(n);
    return (isFinite(x) ? x : 0).toFixed(typeof d === 'number' ? d : 1);
  };

  QQ.text = function (id, s) {
    var el = document.getElementById(id);
    if (el) el.textContent = s;
  };

  QQ.set = function (id, v) {
    var el = document.getElementById(id);
    if (!el) return;
    el.value = el.classList && el.classList.contains('js-krw') ? QQ.fmt(v) : v;
  };

  QQ.toggleClass = function (id, name, on) {
    var el = document.getElementById(id);
    if (el) el.classList.toggle(name, !!on);
  };

  /* 금액 입력칸에 천 단위 쉼표를 자동으로 넣고 커서 위치를 유지합니다. */
  QQ.formatKrwInput = function (el) {
    var before = el.value;
    var selStart = typeof el.selectionStart === 'number' ? el.selectionStart : before.length;
    var digitsBefore = (before.slice(0, selStart).match(/\d/g) || []).length;
    var digits = before.replace(/[^\d]/g, '').replace(/^0+(?=\d)/, '');
    if (digits.length > 12) digits = digits.slice(0, 12);
    var formatted = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    if (formatted === before) return;
    el.value = formatted;
    var pos = 0;
    if (digitsBefore > 0) {
      var count = 0;
      for (var i = 0; i < formatted.length; i++) {
        if (/\d/.test(formatted.charAt(i))) count++;
        if (count === digitsBefore) {
          pos = i + 1;
          break;
        }
      }
      if (digitsBefore > digits.length) pos = formatted.length;
    }
    try {
      el.setSelectionRange(pos, pos);
    } catch (e) {
      /* 일부 입력 형식에서는 selectionSetRange를 지원하지 않을 수 있음 */
    }
  };

  QQ.initKrwInputs = function () {
    var list = document.querySelectorAll('input.js-krw');
    Array.prototype.forEach.call(list, function (el) {
      el.addEventListener('input', function () {
        QQ.formatKrwInput(el);
      });
    });
  };

  QQ.copyText = async function (text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) {
      /* 아래 fallback 시도 */
    }
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  };

  QQ.initCopy = function (summaryFn) {
    var btn = document.getElementById('copy-btn');
    if (!btn) return;
    var original = btn.textContent;
    var timer = null;
    btn.addEventListener('click', async function () {
      var text = typeof summaryFn === 'function' ? summaryFn() : '';
      var ok = await QQ.copyText(text);
      if (timer) clearTimeout(timer);
      btn.classList.toggle('is-copied', ok);
      btn.textContent = ok ? '✓ 복사됨' : '복사 실패 — 직접 선택해 복사하세요';
      timer = setTimeout(function () {
        btn.textContent = original;
        btn.classList.remove('is-copied');
      }, 1800);
    });
  };

  /* 홈 계산기 검색·분류 필터 */
  QQ.initFinder = function () {
    var root = document.getElementById('finder');
    if (!root || root.getAttribute('data-ready') === '1') return;
    var input = document.getElementById('calc-search');
    if (!input) return;
    root.setAttribute('data-ready', '1');

    var clearBtn = document.getElementById('search-clear');
    var resetBtn = document.getElementById('finder-reset');
    var empty = document.getElementById('finder-empty');
    var status = document.getElementById('finder-status');
    var pills = Array.prototype.slice.call(root.querySelectorAll('.filter-pill'));
    var sections = Array.prototype.slice.call(document.querySelectorAll('[data-cat-section]'));
    var tiles = Array.prototype.slice.call(document.querySelectorAll('.calc-tile[data-cat]'));
    var items = tiles.map(function (el) {
      return {
        el: el,
        cat: el.getAttribute('data-cat') || '',
        hay: ((el.textContent || '') + ' ' + (el.getAttribute('data-keywords') || '')).toLowerCase()
      };
    });
    var state = { cat: 'all' };

    function apply() {
      var tokens = input.value.toLowerCase().replace(/,/g, ' ').split(/\s+/).filter(Boolean);
      var shown = 0;
      var counts = {};
      items.forEach(function (it) {
        var okCat = state.cat === 'all' || it.cat === state.cat;
        var okQuery = tokens.every(function (t) { return it.hay.indexOf(t) !== -1; });
        var ok = okCat && okQuery;
        it.el.hidden = !ok;
        if (ok) {
          shown += 1;
          counts[it.cat] = (counts[it.cat] || 0) + 1;
        }
      });
      sections.forEach(function (sec) {
        var c = sec.getAttribute('data-cat-section');
        sec.hidden = !counts[c];
      });
      if (empty) empty.hidden = shown !== 0;
      if (status) {
        status.textContent = shown === 0 ? '검색 결과가 없습니다.' : '계산기 ' + shown + '개가 표시되고 있습니다.';
      }
      if (clearBtn) clearBtn.hidden = input.value.length === 0;
      pills.forEach(function (p) {
        var active = p.getAttribute('data-filter') === state.cat;
        p.classList.toggle('is-active', active);
        p.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }

    function reset() {
      input.value = '';
      state.cat = 'all';
      apply();
      input.focus();
    }

    input.addEventListener('input', apply);
    input.addEventListener('search', apply);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && input.value) {
        input.value = '';
        apply();
      }
    });
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        input.value = '';
        apply();
        input.focus();
      });
    }
    if (resetBtn) resetBtn.addEventListener('click', reset);
    pills.forEach(function (p) {
      p.addEventListener('click', function () {
        state.cat = p.getAttribute('data-filter') || 'all';
        apply();
      });
    });
    apply();
  };

  /* 폼 안의 모든 input/change에서 즉시 계산하고, 초기화 버튼을 연결합니다. */
  QQ.bind = function (calc) {
    var form = document.getElementById('calc-form');
    if (!form) return;
    form.addEventListener('input', calc);
    form.addEventListener('change', calc);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
    });
    var resetBtn = document.getElementById('reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function (e) {
        e.preventDefault();
        form.reset();
        calc();
      });
    }
    calc();
  };
})();
