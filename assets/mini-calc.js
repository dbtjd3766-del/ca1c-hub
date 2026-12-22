/* 똑딱계산 — 미니 계산기 팝업
   - 평소에는 오른쪽 아래 '계산기' 버튼 1개만 띄우고, 클릭할 때만 팝업이 열립니다.
   - 모든 계산은 브라우저 안에서만 실행되며 서버로 전송되는 값은 없습니다.
   - 최근 계산 이력 5개는 sessionStorage(탭을 닫으면 사라짐)에만 보관합니다. */
(function () {
  'use strict';

  if (window.__QQ_MINI_CALC__) return;
  window.__QQ_MINI_CALC__ = true;

  var HISTORY_KEY = 'qq-minicalc-history-v1';
  var MAX_HISTORY = 5;
  var MAX_DIGITS = 12;

  var SIGN = { add: '+', sub: '−', mul: '×', div: '÷' };

  var fab, panel, valueEl, exprEl, histEl, histBtn, copyBtn;

  var isOpen = false;
  var error = false;
  var current = '0';      /* 지금 입력·표시 중인 숫자 문자열 (콤마 없음) */
  var acc = null;         /* 연산자 앞의 누적 값 */
  var op = null;          /* add | sub | mul | div */
  var waiting = false;    /* 연산자 직후 새 숫자 입력 대기 */
  var justEvaluated = false;
  var exprText = '';
  var historyOpen = false;
  var history = loadHistory();
  var copyTimer = null;

  /* ── 계산 이력 (sessionStorage, 저장소를 못 쓰면 메모리에만 유지) ── */
  function loadHistory() {
    try {
      var raw = window.sessionStorage.getItem(HISTORY_KEY);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr.filter(function (x) { return typeof x === 'string'; }).slice(0, MAX_HISTORY);
    } catch (e) {
      return [];
    }
  }

  function saveHistory() {
    try {
      window.sessionStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, MAX_HISTORY)));
    } catch (e) {
      /* 저장소를 쓸 수 없으면 메모리에만 유지 */
    }
  }

  function addHistory(line) {
    if (!line) return;
    history.unshift(line);
    if (history.length > MAX_HISTORY) history = history.slice(0, MAX_HISTORY);
    saveHistory();
    renderHistory();
  }

  /* ── 숫자 처리 ── */
  function clean(n) {
    if (typeof n !== 'number' || !isFinite(n)) return n;
    if (n === 0) return 0;
    var r = Number(n.toPrecision(12));
    return r === 0 ? 0 : r; /* -0 정리 */
  }

  function numToStr(n) {
    var v = clean(n);
    if (!isFinite(v)) return '오류';
    return String(v);
  }

  function parseCurrent() {
    var n = Number(current);
    return isFinite(n) ? n : 0;
  }

  function countDigits(s) {
    return (s.match(/\d/g) || []).length;
  }

  function formatNumber(s) {
    if (!s || s === '오류') return s || '';
    if (/e/i.test(s)) return s;
    var neg = s.charAt(0) === '-';
    if (neg) s = s.slice(1);
    var parts = s.split('.');
    var intPart = (parts[0] || '0').replace(/^0+(?=\d)/, '');
    intPart = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    var out = intPart;
    if (parts.length > 1) out += '.' + parts[1];
    return (neg ? '-' : '') + out;
  }

  function compute(a, operator, b) {
    var r;
    if (operator === 'add') r = a + b;
    else if (operator === 'sub') r = a - b;
    else if (operator === 'mul') r = a * b;
    else if (operator === 'div') {
      if (b === 0) return null;
      r = a / b;
    } else return null;
    if (!isFinite(r)) return null;
    return clean(r);
  }

  function clearAll() {
    error = false;
    current = '0';
    acc = null;
    op = null;
    waiting = false;
    justEvaluated = false;
    exprText = '';
  }

  /* ── 입력 동작 ── */
  function beginEntry() {
    if (waiting) {
      current = '0';
      waiting = false;
      return true;
    }
    if (justEvaluated) {
      current = '0';
      exprText = '';
      acc = null;
      op = null;
      justEvaluated = false;
      return true;
    }
    return false;
  }

  function inputDigit(d) {
    if (error) clearAll();
    if (beginEntry()) {
      current = d === '00' ? '0' : d;
      return render();
    }
    if (d === '00') {
      if (current === '0') return;
      if (countDigits(current) >= MAX_DIGITS) return;
      current += countDigits(current) <= MAX_DIGITS - 2 ? '00' : '0';
      return render();
    }
    if (current === '0') {
      current = d;
      return render();
    }
    if (countDigits(current) >= MAX_DIGITS) return;
    current += d;
    render();
  }

  function inputDot() {
    if (error) clearAll();
    beginEntry();
    if (current.indexOf('.') !== -1) return;
    current += '.';
    render();
  }

  function setOp(nextOp) {
    if (error) return;
    var v = parseCurrent();
    if (op !== null && !waiting) {
      var r = compute(acc, op, v);
      if (r === null) return setError(formatNumber(numToStr(acc)) + ' ' + SIGN[op] + ' ' + formatNumber(current) + ' =');
      acc = r;
      current = numToStr(r);
    } else if (op === null) {
      acc = v;
    }
    op = nextOp;
    waiting = true;
    justEvaluated = false;
    exprText = formatNumber(numToStr(acc)) + ' ' + SIGN[nextOp];
    render();
  }

  function equals() {
    if (error) return;
    if (op !== null) {
      var a = acc;
      var b = waiting ? acc : parseCurrent();
      var full = formatNumber(numToStr(a)) + ' ' + SIGN[op] + ' ' + formatNumber(numToStr(b)) + ' =';
      var r = compute(a, op, b);
      if (r === null) return setError(full);
      current = numToStr(r);
      exprText = full;
      addHistory(full + ' ' + formatNumber(current));
      acc = null;
      op = null;
      waiting = false;
      justEvaluated = true;
      return render();
    }
    if (justEvaluated) return;
    exprText = formatNumber(current) + ' =';
    justEvaluated = true;
    render();
  }

  function setError(expr) {
    error = true;
    acc = null;
    op = null;
    waiting = false;
    justEvaluated = false;
    exprText = expr || '';
    render();
  }

  function backspace() {
    if (error) {
      clearAll();
      return render();
    }
    if (waiting || justEvaluated) return;
    if (current.length <= 1) current = '0';
    else current = current.slice(0, -1);
    if (current === '' || current === '-') current = '0';
    render();
  }

  function percent() {
    if (error) return;
    var v = parseCurrent();
    if (op !== null && !waiting) {
      if (op === 'mul' || op === 'div') current = numToStr(v / 100);
      else current = numToStr((acc || 0) * v / 100);
      render();
      return;
    }
    if (op !== null && waiting) return;
    current = numToStr(v / 100);
    render();
  }

  /* 부가세 단축키: factor 1.1, roundWon이면 원 단위 반올림(공급가액) */
  function vat(factor, roundWon) {
    if (error) clearAll();
    var v = parseCurrent();
    if (op !== null && !waiting) {
      var pending = compute(acc, op, v);
      if (pending === null) return setError(formatNumber(numToStr(acc)) + ' ' + SIGN[op] + ' ' + formatNumber(current) + ' =');
      v = pending;
    }
    var r = roundWon ? Math.round(clean(v / factor)) : clean(v * factor);
    if (!isFinite(r)) return setError('');
    current = numToStr(r);
    var symbol = roundWon ? ' ÷ ' : ' × ';
    var label = roundWon ? ' (공급가액)' : ' (부가세 포함)';
    exprText = formatNumber(numToStr(v)) + symbol + String(factor) + label;
    addHistory(exprText + ' = ' + formatNumber(current));
    acc = null;
    op = null;
    waiting = false;
    justEvaluated = true;
    render();
  }

  /* ── 복사 ── */
  function fallbackCopy(text) {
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
  }

  function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text).then(
          function () { return true; },
          function () { return fallbackCopy(text); }
        );
      }
    } catch (e) {
      /* 아래 fallback 시도 */
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function copyValue() {
    var text = error ? '' : current.replace(/\.$/, '');
    copyText(text).then(function (ok) {
      if (!copyBtn) return;
      if (copyTimer) clearTimeout(copyTimer);
      copyBtn.classList.toggle('is-copied', ok);
      copyBtn.textContent = ok ? '복사됨' : '복사 실패';
      copyTimer = setTimeout(function () {
        copyBtn.textContent = '복사';
        copyBtn.classList.remove('is-copied');
      }, 1200);
    });
  }

  /* ── 화면 갱신 ── */
  function render() {
    if (!valueEl) return;
    valueEl.textContent = error ? '오류' : formatNumber(current);
    valueEl.classList.toggle('is-error', error);
    if (exprEl) exprEl.textContent = exprText;
  }

  function renderHistory() {
    if (!histEl) return;
    histEl.hidden = !historyOpen;
    if (histBtn) {
      histBtn.setAttribute('aria-expanded', historyOpen ? 'true' : 'false');
      histBtn.classList.toggle('is-active', historyOpen);
    }
    while (histEl.firstChild) histEl.removeChild(histEl.firstChild);
    if (!history.length) {
      var empty = document.createElement('p');
      empty.className = 'minicalc-history-empty';
      empty.textContent = '최근 계산이 없습니다.';
      histEl.appendChild(empty);
      return;
    }
    history.forEach(function (line) {
      var item = document.createElement('div');
      item.className = 'minicalc-history-item';
      item.textContent = line;
      histEl.appendChild(item);
    });
  }

  function toggleHistory() {
    historyOpen = !historyOpen;
    renderHistory();
  }

  function open() {
    if (isOpen) return;
    isOpen = true;
    panel.hidden = false;
    fab.setAttribute('aria-expanded', 'true');
    render();
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    panel.hidden = true;
    historyOpen = false;
    clearAll();
    renderHistory();
    render();
    fab.setAttribute('aria-expanded', 'false');
  }

  /* ── 버튼 동작 ── */
  function handleKey(key, btn) {
    switch (key) {
      case 'digit': inputDigit(btn.getAttribute('data-digit') || ''); break;
      case 'dot': inputDot(); break;
      case 'op': setOp(btn.getAttribute('data-op') || ''); break;
      case 'equals': equals(); break;
      case 'clear': clearAll(); render(); break;
      case 'back': backspace(); break;
      case 'percent': percent(); break;
      case 'vat-mul': vat(1.1, false); break;
      case 'vat-div': vat(1.1, true); break;
      case 'history': toggleHistory(); break;
      case 'copy': copyValue(); break;
      case 'close': close(); break;
    }
  }

  function isEditableTarget(t) {
    if (!t || !t.tagName) return false;
    var tag = t.tagName.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
    return !!t.isContentEditable;
  }

  function onKeydown(e) {
    if (!isOpen) return;
    if (e.defaultPrevented || e.isComposing) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    /* 다른 입력칸에 포커스가 있으면 키보드를 가로채지 않습니다. */
    if (isEditableTarget(e.target)) return;
    var k = e.key;
    var handled = true;
    if (k.length === 1 && k >= '0' && k <= '9') inputDigit(k);
    else if (k === '.') inputDot();
    else if (k === '+') setOp('add');
    else if (k === '-') setOp('sub');
    else if (k === '*' || k === 'x' || k === 'X') setOp('mul');
    else if (k === '/') setOp('div');
    else if (k === 'Enter' || k === '=') equals();
    else if (k === 'Backspace') backspace();
    else if (k === '%') percent();
    else if (k === 'Escape') close();
    else handled = false;
    if (handled) e.preventDefault();
  }

  /* ── DOM 구성 ── */
  function padButton(label, extra) {
    return '<button type="button" class="minicalc-key' + (extra && extra.cls ? ' ' + extra.cls : '') + '"' +
      (extra && extra.key ? ' data-key="' + extra.key + '"' : '') +
      (extra && extra.digit !== undefined ? ' data-digit="' + extra.digit + '"' : '') +
      (extra && extra.op ? ' data-op="' + extra.op + '"' : '') +
      (extra && extra.aria ? ' aria-label="' + extra.aria + '"' : '') +
      '>' + label + '</button>';
  }

  function build() {
    if (document.querySelector('.minicalc-fab')) return;

    var wrap = document.createElement('div');
    wrap.className = 'minicalc';
    wrap.innerHTML = [
      '<button type="button" class="minicalc-fab" id="minicalc-fab" aria-expanded="false" aria-controls="minicalc-panel">',
      '  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">',
      '    <rect x="5" y="3.5" width="14" height="17" rx="2.5"></rect>',
      '    <rect x="8" y="7" width="8" height="3" rx="0.8"></rect>',
      '    <path d="M8.5 13.5h.01M12 13.5h.01M15.5 13.5h.01M8.5 17h.01M12 17h.01M15.5 17h.01"></path>',
      '  </svg>',
      '  <span>계산기</span>',
      '</button>',
      '<div class="minicalc-panel" id="minicalc-panel" role="dialog" aria-label="미니 계산기" hidden>',
      '  <div class="minicalc-head">',
      '    <span class="minicalc-title">계산기</span>',
      '    <button type="button" class="minicalc-mini" data-key="copy" title="현재 값을 숫자만 복사">복사</button>',
      '    <button type="button" class="minicalc-close" data-key="close" aria-label="계산기 닫기">×</button>',
      '  </div>',
      '  <div class="minicalc-display">',
      '    <div class="minicalc-expr" id="minicalc-expr" aria-hidden="true"></div>',
      '    <div class="minicalc-value" id="minicalc-value" aria-live="polite">0</div>',
      '  </div>',
      '  <div class="minicalc-keys minicalc-aux">',
      '    <button type="button" class="minicalc-key minicalc-key-fn" data-key="clear" aria-label="전체 지우기">C</button>',
      '    <button type="button" class="minicalc-key minicalc-key-fn" data-key="back" aria-label="한 글자 지우기">⌫</button>',
      '    <button type="button" class="minicalc-key minicalc-key-fn" data-key="percent" aria-label="퍼센트">%</button>',
      padButton('÷', { key: 'op', op: 'div', cls: 'minicalc-key-op', aria: '나누기' }),
      '  </div>',
      '  <div class="minicalc-vat">',
      '    <button type="button" class="minicalc-vat-btn" data-key="vat-mul" title="부가세 포함 금액 = 현재 값 × 1.1">×1.1 부가세 포함</button>',
      '    <button type="button" class="minicalc-vat-btn" data-key="vat-div" title="공급가액 = 현재 값 ÷ 1.1 (원 단위 반올림)">÷1.1 공급가액</button>',
      '    <button type="button" class="minicalc-vat-btn minicalc-history-toggle" data-key="history" aria-expanded="false" aria-controls="minicalc-history">기록</button>',
      '  </div>',
      '  <div class="minicalc-history" id="minicalc-history" hidden></div>',
      '  <div class="minicalc-keys minicalc-pad">',
      padButton('7', { key: 'digit', digit: '7' }),
      padButton('8', { key: 'digit', digit: '8' }),
      padButton('9', { key: 'digit', digit: '9' }),
      padButton('×', { key: 'op', op: 'mul', cls: 'minicalc-key-op', aria: '곱하기' }),
      padButton('4', { key: 'digit', digit: '4' }),
      padButton('5', { key: 'digit', digit: '5' }),
      padButton('6', { key: 'digit', digit: '6' }),
      padButton('−', { key: 'op', op: 'sub', cls: 'minicalc-key-op', aria: '빼기' }),
      padButton('1', { key: 'digit', digit: '1' }),
      padButton('2', { key: 'digit', digit: '2' }),
      padButton('3', { key: 'digit', digit: '3' }),
      padButton('+', { key: 'op', op: 'add', cls: 'minicalc-key-op', aria: '더하기' }),
      padButton('00', { key: 'digit', digit: '00' }),
      padButton('0', { key: 'digit', digit: '0' }),
      padButton('.', { key: 'dot', aria: '소수점' }),
      padButton('=', { key: 'equals', cls: 'minicalc-key-eq', aria: '계산하기' }),
      '  </div>',
      '</div>'
    ].join('\n');

    document.body.appendChild(wrap);

    fab = wrap.querySelector('.minicalc-fab');
    panel = wrap.querySelector('.minicalc-panel');
    valueEl = wrap.querySelector('#minicalc-value');
    exprEl = wrap.querySelector('#minicalc-expr');
    histEl = wrap.querySelector('#minicalc-history');
    histBtn = wrap.querySelector('[data-key="history"]');
    copyBtn = wrap.querySelector('[data-key="copy"]');

    fab.addEventListener('click', function () {
      if (isOpen) close();
      else open();
    });

    panel.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('button[data-key]') : null;
      if (!btn || !panel.contains(btn)) return;
      handleKey(btn.getAttribute('data-key'), btn);
    });

    document.addEventListener('keydown', onKeydown);

    renderHistory();
    render();
  }

  function init() {
    if (!document.body) return;
    build();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
