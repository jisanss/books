/* =========================================================
   후보자 평가 수업 웹앱 — 학생용 app.js (바닐라 JS, 빌드 없음)
   ========================================================= */
(function () {
  'use strict';

  const CANDIDATES = window.CANDIDATES || [];
  const CRITERIA = window.CRITERIA || [];
  const byId = Object.fromEntries(CANDIDATES.map(c => [c.id, c]));
  const critLabel = Object.fromEntries(CRITERIA.map(c => [c.id, c.label]));

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const uuid = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'r-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10));

  /* ---------- 저장소 ---------- */
  const K = {
    config: 'ce_config_v1',
    local: 'ce_local_v1'
  };
  function readJSON(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
  }
  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
  }

  const DEFAULT_CONFIG = { mode: 'none', gasUrl: '', formUrl: '', entries: { resp: '', choice: '', crit: '', reason: '', pledge: '' }, rtdbUrl: '' };

  /* ---------- URL 설정 인코딩 ----------
     압축형: gas → {m:'g',u} / forms → {m:'f',f,e:[resp,choice,crit,reason,pledge]} / rtdb → {m:'r',d} */
  function encodeConfig(cfg) {
    let packed = null;
    if (cfg.mode === 'gas' && cfg.gasUrl) packed = { m: 'g', u: cfg.gasUrl };
    else if (cfg.mode === 'forms' && cfg.formUrl) packed = { m: 'f', f: cfg.formUrl, e: [cfg.entries.resp, cfg.entries.choice, cfg.entries.crit, cfg.entries.reason, cfg.entries.pledge].map(x => String(x || '').replace(/\D/g, '')) };
    else if (cfg.mode === 'rtdb' && cfg.rtdbUrl) packed = { m: 'r', d: cfg.rtdbUrl };
    if (!packed) return '';
    const json = JSON.stringify(packed);
    const b64 = btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return b64;
  }
  function decodeConfig(str) {
    try {
      const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
      const json = decodeURIComponent(escape(atob(b64)));
      const p = JSON.parse(json);
      const cfg = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
      if (p.m === 'g' && p.u) { cfg.mode = 'gas'; cfg.gasUrl = p.u; }
      else if (p.m === 'f' && p.f) {
        cfg.mode = 'forms'; cfg.formUrl = p.f;
        const e = Array.isArray(p.e) ? p.e : [];
        cfg.entries = { resp: e[0] || '', choice: e[1] || '', crit: e[2] || '', reason: e[3] || '', pledge: e[4] || '' };
      } else if (p.m === 'r' && p.d) { cfg.mode = 'rtdb'; cfg.rtdbUrl = p.d; }
      else return null;
      return cfg;
    } catch (e) { return null; }
  }

  let CONFIG = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
  function loadConfigFromEnvironment() {
    const url = new URL(location.href);
    let loaded = false;
    const c = url.searchParams.get('c');
    if (c) {
      const cfg = decodeConfig(c);
      if (cfg) { CONFIG = cfg; writeJSON(K.config, CONFIG); loaded = true; }
    } else if (url.searchParams.get('api')) {
      CONFIG = Object.assign({}, DEFAULT_CONFIG, { mode: 'gas', gasUrl: url.searchParams.get('api') });
      writeJSON(K.config, CONFIG); loaded = true;
    }
    if (!loaded) {
      const saved = readJSON(K.config, null);
      if (saved && typeof saved === 'object') CONFIG = Object.assign({}, DEFAULT_CONFIG, saved, { entries: Object.assign({}, DEFAULT_CONFIG.entries, saved.entries || {}) });
    }
  }

  /* ---------- 탭 전환 ---------- */
  let currentTab = 'candidates';
  function showTab(tab) {
    currentTab = tab;
    $('#hero').hidden = tab === 'result';
    $('#view-candidates').hidden = tab !== 'candidates';
    $('#view-form').hidden = tab !== 'form';
    $('#view-result').hidden = tab !== 'result';
    $('#tabCandidates').setAttribute('aria-selected', String(tab === 'candidates'));
    $('#tabForm').setAttribute('aria-selected', String(tab === 'form' || tab === 'result'));
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  /* =========================================================
     1. 후보자 공보물 렌더링
     ========================================================= */
  function candStyle(c) { return `--c:${c.color};--ci:${c.ink};--tint:${c.tint}`; }

  function renderCandidates() {
    const grid = $('#candCards');
    grid.innerHTML = CANDIDATES.map(c => `
      <article class="cand" style="${candStyle(c)}" aria-label="후보 ${c.id} 공보물">
        <div class="cand-head">
          <div class="cand-avatar avatar" aria-hidden="true">
            <img src="${c.avatar}" alt="" width="92" height="92">
            <span class="avatar-tag">${c.id}</span>
          </div>
          <div class="cand-id">
            <div class="cand-ballot">기호 ${c.ballot} · 후보 ${c.id}</div>
            <div class="cand-name">후보 ${c.id}</div>
          </div>
        </div>
        <div class="cand-meta">
          <span class="chip">${esc(c.meta.gender)}</span>
          <span class="chip">${esc(c.meta.age)}</span>
          <span class="chip track">${esc(c.meta.track)} 분과</span>
        </div>
        <div class="cand-slogan">“${esc(c.slogan)}”</div>
        <div class="cand-body">
          <div>
            <div class="block-label">걸어온 길</div>
            <ul class="career-list">
              ${c.career.map(x => `<li><span class="career-badge ${x.badge === '수상' ? 'award' : ''}">${esc(x.badge)}</span><span><span class="career-org">${esc(x.org)}</span><span class="career-detail">${esc(x.detail)}</span></span></li>`).join('')}
            </ul>
          </div>
          <div>
            <div class="block-label">3대 공약 (요약 · 누르면 상세 설명)</div>
            <ol class="pledge-list">
              ${c.pledges.map(p => `<li>
                <details class="pledge-item">
                  <summary>
                    <span class="pledge-num">${p.n}</span>
                    <span class="pledge-title">${esc(p.summary || c.summary[p.n - 1] || p.title)}</span>
                    <span class="pledge-hint" aria-hidden="true"><span class="when-closed">펼쳐보기 ▾</span><span class="when-open">접기 ▴</span></span>
                  </summary>
                  <div class="pledge-detail-wrap"><p class="pledge-detail">${esc(p.detail)}</p></div>
                </details>
              </li>`).join('')}
            </ol>
          </div>
          <details class="bio">
            <summary><span>출마의 변 — 저는 이런 의장단이 되겠습니다</span><span class="toggle"><span class="when-closed">펼쳐 읽기 ▾</span><span class="when-open">접기 ▴</span></span></summary>
            <div class="bio-text">${c.bio.map(p => `<p>${esc(p)}</p>`).join('')}</div>
          </details>
        </div>
      </article>`).join('');

    // 데스크톱에서는 출마의 변을 펼쳐 두어 바로 읽을 수 있게
    if (window.matchMedia && window.matchMedia('(min-width: 900px)').matches) {
      $$('details.bio', grid).forEach(d => { d.open = true; });
    }

    // 비교표
    const table = $('#candTable');
    table.innerHTML = `
      <table class="compare">
        <thead>
          <tr>
            <th class="rowhead" scope="col">구분</th>
            ${CANDIDATES.map(c => `<th scope="col" style="${candStyle(c)}"><div class="col-head"><span class="mini-avatar avatar" aria-hidden="true"><img src="${c.avatar}" alt="" width="42" height="42"><span class="avatar-tag">${c.id}</span></span><span class="col-head-text"><b>후보 ${c.id}</b><span>기호 ${c.ballot} · ${esc(c.meta.gender)} · ${esc(c.meta.age)} · ${esc(c.meta.track)}</span></span></div></th>`).join('')}
          </tr>
        </thead>
        <tbody>
          <tr><th class="rowhead" scope="row">슬로건</th>${CANDIDATES.map(c => `<td class="slogan-cell" style="${candStyle(c)}">${esc(c.slogan)}</td>`).join('')}</tr>
          <tr><th class="rowhead" scope="row">걸어온 길</th>${CANDIDATES.map(c => `<td><ul>${c.career.map(x => `<li><b>[${esc(x.badge)}]</b> ${esc(x.org)}<br><span style="color:var(--ink-3)">${esc(x.detail)}</span></li>`).join('')}</ul></td>`).join('')}</tr>
          <tr><th class="rowhead" scope="row">공약 1</th>${CANDIDATES.map(c => `<td><b>${esc(c.pledges[0].title)}</b><br><span style="color:var(--ink-2)">${esc(c.pledges[0].detail)}</span></td>`).join('')}</tr>
          <tr><th class="rowhead" scope="row">공약 2</th>${CANDIDATES.map(c => `<td><b>${esc(c.pledges[1].title)}</b><br><span style="color:var(--ink-2)">${esc(c.pledges[1].detail)}</span></td>`).join('')}</tr>
          <tr><th class="rowhead" scope="row">공약 3</th>${CANDIDATES.map(c => `<td><b>${esc(c.pledges[2].title)}</b><br><span style="color:var(--ink-2)">${esc(c.pledges[2].detail)}</span></td>`).join('')}</tr>
          <tr><th class="rowhead" scope="row">한 줄 요약</th>${CANDIDATES.map(c => `<td>${c.summary.map(s => '· ' + esc(s)).join('<br>')}</td>`).join('')}</tr>
        </tbody>
      </table>`;
  }

  /* 공약 상세 펼침 — <details>의 기본 토글 대신 높이를 부드럽게 애니메이션 */
  function togglePledgeDetail(d) {
    if (d.dataset.animating === '1') return;
    const wrap = d.querySelector('.pledge-detail-wrap');
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!wrap || reduce || typeof wrap.animate !== 'function') { d.open = !d.open; return; }
    d.dataset.animating = '1';
    const done = () => { delete d.dataset.animating; };
    if (!d.open) {
      d.open = true;
      const h = wrap.scrollHeight;
      const anim = wrap.animate(
        [{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }],
        { duration: 240, easing: 'cubic-bezier(.2, .7, .3, 1)' }
      );
      anim.onfinish = done;
      anim.oncancel = done;
    } else {
      const h = wrap.scrollHeight;
      const anim = wrap.animate(
        [{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }],
        { duration: 180, easing: 'ease-in' }
      );
      anim.onfinish = () => { d.open = false; done(); };
      anim.oncancel = () => { d.open = false; done(); };
    }
  }

  let viewMode = 'cards';
  function setCandView(mode) {
    viewMode = mode;
    $('#candCards').hidden = mode !== 'cards';
    $('#candTable').hidden = mode !== 'table';
    $('#segCards').setAttribute('aria-pressed', String(mode === 'cards'));
    $('#segTable').setAttribute('aria-pressed', String(mode === 'table'));
  }

  /* =========================================================
     2. 평가 폼
     ========================================================= */
  function renderForm() {
    $('#choiceGrid').innerHTML = CANDIDATES.map(c => `
      <label class="choice" style="${candStyle(c)}">
        <input type="radio" name="choice" value="${c.id}">
        <span class="choice-inner">
          <span class="cb choice-avatar avatar" aria-hidden="true"><img src="${c.avatar}" alt="" width="48" height="48"><span class="avatar-tag">${c.id}</span></span>
          <span class="choice-text"><b>후보 ${c.id} <small style="font-weight:600;color:var(--ink-3);font-size:12px">기호 ${c.ballot}</small></b><span>${esc(c.slogan)}</span></span>
        </span>
      </label>`).join('');
    $('#critGrid').innerHTML = CRITERIA.map(k => `
      <label class="crit">
        <input type="checkbox" name="crit" value="${k.id}">
        <span class="crit-inner"><span class="crit-box" aria-hidden="true">✓</span><span><b>${esc(k.label)}</b><span>${esc(k.hint)}</span></span></span>
      </label>`).join('');

    const anon = $('#fAnonymous');
    anon.addEventListener('change', () => {
      const resp = $('#fRespondent');
      resp.disabled = anon.checked;
      if (anon.checked) { resp.value = ''; }
    });
    $('#fReason').addEventListener('input', () => { $('#reasonCount').textContent = String($('#fReason').value.length); });
  }

  function readForm() {
    const choiceEl = $('input[name="choice"]:checked');
    const crits = $$('input[name="crit"]:checked').map(x => x.value);
    const anon = $('#fAnonymous').checked;
    const resp = anon ? '익명' : ($('#fRespondent').value.trim() || '이름 미입력');
    return { choice: choiceEl ? choiceEl.value : '', criteria: crits, anonymous: anon, respondent: resp, reason: $('#fReason').value.trim(), pledge: $('#fPledge').value.trim() };
  }

  function validateForm(data) {
    let ok = true;
    const ce = $('#choiceError'), ke = $('#critError');
    if (!data.choice) { ce.textContent = '대표로 뽑고 싶은 후보 한 명을 골라 주세요.'; ce.hidden = false; ok = false; } else ce.hidden = true;
    if (!data.criteria.length) { ke.textContent = '중요하게 본 평가 기준을 1개 이상 골라 주세요.'; ke.hidden = false; ok = false; } else ke.hidden = true;
    return ok;
  }

  /* =========================================================
     3. 결과 카드 · 텍스트 · 이미지
     ========================================================= */
  let lastResult = null;

  function formatTime(iso) {
    const d = iso ? new Date(iso) : new Date();
    if (isNaN(d.getTime())) return '';
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  function criteriaLabels(ids) { return (ids || []).map(id => critLabel[id] || id); }

  function resultText(r) {
    const c = byId[r.choice] || { ballot: '?', meta: {} };
    const lines = [];
    lines.push('【내 평가 카드】 누가 청년의회를 이끌어야 할까?');
    lines.push(`· 평가자: ${r.respondent || '익명'}`);
    lines.push(`· 내가 뽑고 싶은 대표: 후보 ${r.choice} (기호 ${c.ballot} · ${c.meta.gender || ''} · ${c.meta.age || ''} · ${c.meta.track || ''} 분과)`);
    lines.push(`· 중요하게 본 평가 기준: ${criteriaLabels(r.criteria).join(', ')}`);
    lines.push(`· 선택한 이유: ${r.reason}`);
    if (r.pledge) lines.push(`· 마음에 든 / 우려되는 공약: ${r.pledge}`);
    lines.push(`· 제출 시각: ${formatTime(r.ts)}`);
    return lines.join('\n');
  }

  function renderResult(r) {
    lastResult = r;
    const c = byId[r.choice];
    const card = $('#evalCard');
    card.style.cssText = candStyle(c);
    card.innerHTML = `
      <div class="eval-top"><span class="eval-kicker">내 평가 카드 · 후보자 평가</span><span class="eval-time">${esc(formatTime(r.ts))}</span></div>
      <div class="eval-main">
        <div class="eval-avatar avatar" aria-hidden="true"><img src="${c.avatar}" alt="" width="76" height="76"><span class="avatar-tag">${c.id}</span></div>
        <div>
          <div class="who">${esc(r.respondent)} · 내가 뽑고 싶은 대표</div>
          <div class="pick">후보 ${c.id} <span style="font-size:14px;font-weight:700;color:var(--ink-3)">기호 ${c.ballot} · ${esc(c.meta.gender)} · ${esc(c.meta.age)} · ${esc(c.meta.track)} 분과</span></div>
          <div class="pick-slogan">“${esc(c.slogan)}”</div>
        </div>
      </div>
      <div class="eval-sec"><h4>중요하게 본 평가 기준</h4><div class="eval-chips">${criteriaLabels(r.criteria).map(t => `<span class="chip">${esc(t)}</span>`).join('')}</div></div>
      <div class="eval-sec"><h4>선택한 이유</h4><div class="eval-reason">${esc(r.reason)}</div></div>
      ${r.pledge ? `<div class="eval-sec"><h4>마음에 들었던 / 우려되는 공약</h4><div class="eval-reason">${esc(r.pledge)}</div></div>` : ''}
      <div class="eval-foot"><span>사회과 수업 활동 · 블라인드 후보자 평가</span><span>○○청년의회 의장단 후보</span></div>`;
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }
  function wrapLines(ctx, text, maxWidth) {
    const out = [];
    String(text || '').split('\n').forEach(par => {
      if (!par) { out.push(''); return; }
      let line = '';
      for (const ch of Array.from(par)) {
        const test = line + ch;
        if (ctx.measureText(test).width > maxWidth && line) { out.push(line); line = ch; } else { line = test; }
      }
      if (line) out.push(line);
    });
    return out;
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('image load failed'));
      img.src = src;
    });
  }

  async function drawEvalCardCanvas(r) {
    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) {}
    const W = 1080, H = 1350;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    const c = byId[r.choice];
    const FONT = "'Pretendard Variable', Pretendard, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";

    // 배경(종이) + 카드
    ctx.fillStyle = '#F5F2EA'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#FFFFFF'; roundRect(ctx, 54, 54, W - 108, H - 108, 36); ctx.fill();
    ctx.strokeStyle = '#20233F'; ctx.lineWidth = 4; roundRect(ctx, 54, 54, W - 108, H - 108, 36); ctx.stroke();
    // 상단 컬러 띠
    ctx.save(); roundRect(ctx, 54, 54, W - 108, H - 108, 36); ctx.clip();
    ctx.fillStyle = c.color; ctx.fillRect(54, 54, W - 108, 22);
    ctx.restore();

    const X = 108; let Y = 138;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#7A7E96'; ctx.font = `700 26px ${FONT}`;
    ctx.fillText('내 평가 카드 · 후보자 평가', X, Y);
    ctx.textAlign = 'right'; ctx.fillText(formatTime(r.ts), W - X, Y); ctx.textAlign = 'left';

    // 아바타 + 후보 (이미지를 못 불러오면 기존 기호 배지로 대체)
    Y += 46;
    let avatarDrawn = false;
    try {
      const img = await loadImage(c.avatar);
      ctx.save(); roundRect(ctx, X, Y, 132, 132, 30); ctx.clip();
      ctx.drawImage(img, X, Y, 132, 132);
      ctx.restore();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 5; roundRect(ctx, X + 2.5, Y + 2.5, 127, 127, 28); ctx.stroke();
      ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(X + 118, Y + 118, 25, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 5; ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.font = `800 27px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(c.id, X + 118, Y + 119);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      avatarDrawn = true;
    } catch (e) {}
    if (!avatarDrawn) {
      ctx.fillStyle = c.color; roundRect(ctx, X, Y, 132, 132, 30); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = `800 76px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(c.id, X + 66, Y + 70);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    }
    ctx.fillStyle = '#7A7E96'; ctx.font = `700 26px ${FONT}`;
    ctx.fillText(`${r.respondent} · 내가 뽑고 싶은 대표`, X + 156, Y + 44);
    ctx.fillStyle = '#20233F'; ctx.font = `800 56px ${FONT}`;
    ctx.fillText(`후보 ${c.id}`, X + 156, Y + 102);
    ctx.fillStyle = '#7A7E96'; ctx.font = `600 25px ${FONT}`;
    ctx.fillText(`기호 ${c.ballot} · ${c.meta.gender} · ${c.meta.age} · ${c.meta.track} 분과`, X + 156, Y + 140);
    Y += 168;
    ctx.fillStyle = c.tint; roundRect(ctx, X, Y, W - 216, 78, 18); ctx.fill();
    ctx.fillStyle = c.ink; ctx.font = `800 32px ${FONT}`;
    const sl = wrapLines(ctx, '“' + c.slogan + '”', W - 216 - 44)[0];
    ctx.fillText(sl || '', X + 22, Y + 51);
    Y += 124;

    // 기준 칩
    ctx.fillStyle = '#7A7E96'; ctx.font = `800 24px ${FONT}`;
    ctx.fillText('중요하게 본 평가 기준', X, Y); Y += 22;
    let cx = X;
    ctx.font = `700 27px ${FONT}`;
    criteriaLabels(r.criteria).forEach(t => {
      const w = ctx.measureText(t).width + 36;
      if (cx + w > W - X) { cx = X; Y += 56; }
      ctx.fillStyle = '#ECE7DA'; roundRect(ctx, cx, Y, w, 46, 23); ctx.fill();
      ctx.fillStyle = '#20233F'; ctx.fillText(t, cx + 18, Y + 33);
      cx += w + 10;
    });
    Y += 88;

    // 선택한 이유
    ctx.fillStyle = '#7A7E96'; ctx.font = `800 24px ${FONT}`; ctx.fillText('선택한 이유', X, Y); Y += 16;
    ctx.fillStyle = '#20233F'; ctx.font = `600 32px ${FONT}`;
    const reasonLines = wrapLines(ctx, r.reason, W - 2 * X).slice(0, 8);
    reasonLines.forEach(ln => { Y += 46; ctx.fillText(ln, X, Y); });
    if (r.reason && wrapLines(ctx, r.reason, W - 2 * X).length > 8) { Y += 42; ctx.fillStyle = '#7A7E96'; ctx.fillText('…', X, Y); }
    Y += 26;

    // 공약 한마디
    if (r.pledge) {
      if (Y < H - 210) {
        ctx.fillStyle = '#7A7E96'; ctx.font = `800 24px ${FONT}`; ctx.fillText('마음에 든 / 우려되는 공약', X, Y); Y += 16;
        ctx.fillStyle = '#4B4F6B'; ctx.font = `600 29px ${FONT}`;
        const pl = wrapLines(ctx, r.pledge, W - 2 * X).slice(0, Math.max(1, Math.floor((H - 120 - Y) / 42)));
        pl.forEach(ln => { Y += 42; ctx.fillText(ln, X, Y); });
      }
    }

    // 꼬리말
    ctx.fillStyle = '#D9D3C3'; ctx.fillRect(X, H - 128, W - 2 * X, 2);
    ctx.fillStyle = '#7A7E96'; ctx.font = `600 23px ${FONT}`;
    ctx.fillText('사회과 수업 활동 · 블라인드 후보자 평가', X, H - 88);
    ctx.textAlign = 'right'; ctx.fillText('○○청년의회 의장단 후보', W - X, H - 88); ctx.textAlign = 'left';
    return cv;
  }

  async function saveResultPng() {
    if (!lastResult) return;
    const btn = $('#btnSavePng');
    btn.disabled = true; const old = btn.textContent; btn.textContent = '이미지 만드는 중…';
    try {
      const cv = await drawEvalCardCanvas(lastResult);
      const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `내 평가 카드 - 후보 ${lastResult.choice}.png`;
      document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    } catch (e) {
      alert('이미지를 만들지 못했어요: ' + e.message);
    } finally { btn.disabled = false; btn.textContent = old; }
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
    } catch (e) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy'); ta.remove(); return ok;
    } catch (e) { return false; }
  }

  /* =========================================================
     4. 수집 어댑터 (Apps Script / RTDB / Forms / 로컬)
     ========================================================= */
  function jsonp(url, params, timeoutMs) {
    return new Promise((resolve, reject) => {
      let u;
      try { u = new URL(url); } catch (e) { reject(new Error('주소가 올바르지 않아요.')); return; }
      Object.keys(params || {}).forEach(k => u.searchParams.set(k, params[k]));
      const cb = '__ce_cb_' + Math.random().toString(36).slice(2);
      u.searchParams.set('callback', cb);
      const s = document.createElement('script');
      let done = false;
      const cleanup = () => { try { delete window[cb]; } catch (e) { window[cb] = undefined; } s.remove(); };
      const timer = setTimeout(() => { if (!done) { done = true; cleanup(); reject(new Error('응답 시간 초과')); } }, timeoutMs || 9000);
      window[cb] = (data) => { if (done) return; done = true; clearTimeout(timer); cleanup(); resolve(data); };
      s.onerror = () => { if (done) return; done = true; clearTimeout(timer); cleanup(); reject(new Error('요청에 실패했어요. 배포 권한(모든 사용자)과 주소를 확인하세요.')); };
      s.src = u.toString();
      document.body.appendChild(s);
    });
  }

  const isGasUrl = (u) => /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec/.test(String(u || '').trim());

  async function gasList(url) {
    const data = await jsonp(url, { action: 'list' });
    if (data && data.ok && Array.isArray(data.items)) return data.items;
    if (data && data.error) throw new Error(data.error);
    return [];
  }
  async function gasSubmit(url, rec) {
    await fetch(url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(rec) });
    // 전송 확인: 목록에서 내 id 찾기 (최대 ~6초)
    for (let i = 0; i < 5; i++) {
      await new Promise(r => setTimeout(r, 1200));
      try { const items = await gasList(url); if (items.some(x => String(x.id) === String(rec.id))) return true; } catch (e) {}
    }
    return false;
  }

  async function rtdbList(url) {
    const base = String(url || '').trim().replace(/\/+$/, '');
    const res = await fetch(base + '/candidateEval/responses.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    return data ? Object.keys(data).map(k => Object.assign({ id: k }, data[k])) : [];
  }
  async function rtdbSubmit(url, rec) {
    const base = String(url || '').trim().replace(/\/+$/, '');
    const res = await fetch(base + '/candidateEval/responses/' + encodeURIComponent(rec.id) + '.json', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(rec) });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return true;
  }

  function formsSubmit(cfg, rec) {
    let action = String(cfg.formUrl || '').trim();
    if (!action) throw new Error('구글 폼 주소가 비어 있어요.');
    action = action.replace(/\/viewform.*$/, '/formResponse');
    if (/\/formResponse/.test(action) === false) action = action.replace(/\/+$/, '') + '/formResponse';
    // 숨은 iframe + 폼 POST (구글 폼은 CORS가 없어 폼 전송 방식 사용)
    let frame = document.getElementById('ceFormFrame');
    if (!frame) { frame = document.createElement('iframe'); frame.id = 'ceFormFrame'; frame.name = 'ceFormFrame'; frame.style.display = 'none'; frame.title = 'google form submit'; document.body.appendChild(frame); }
    const form = document.createElement('form');
    form.action = action; form.method = 'POST'; form.target = 'ceFormFrame'; form.style.display = 'none';
    const add = (entry, value) => {
      if (!entry) return;
      const inp = document.createElement('input');
      inp.type = 'hidden'; inp.name = 'entry.' + String(entry).replace(/\D/g, ''); inp.value = value;
      form.appendChild(inp);
    };
    add(cfg.entries.resp, rec.respondent);
    add(cfg.entries.choice, '후보 ' + rec.choice);
    rec.criteria.forEach(id => add(cfg.entries.crit, critLabel[id] || id));
    add(cfg.entries.reason, rec.reason);
    add(cfg.entries.pledge, rec.pledge);
    document.body.appendChild(form);
    form.submit();
    setTimeout(() => form.remove(), 4000);
    return true;
  }

  function addLocalResponse(rec) {
    const list = readJSON(K.local, []);
    list.push(rec);
    writeJSON(K.local, list);
  }

  let submitting = false;
  async function handleSubmit(ev) {
    ev.preventDefault();
    if (submitting) return;
    const data = readForm();
    if (!validateForm(data)) return;
    const rec = Object.assign({ id: uuid(), ts: new Date().toISOString(), source: 'student', mode: CONFIG.mode }, data);
    submitting = true;
    const btn = $('#submitBtn'); const old = btn.textContent;
    btn.disabled = true; btn.textContent = '보내는 중…';
    $('#formError').hidden = true;
    addLocalResponse(rec);

    let bannerHtml = '';
    let bannerClass = 'local';
    let note = '';
    try {
      if (CONFIG.mode === 'gas' && CONFIG.gasUrl) {
        $('#submitBtn').textContent = '선생님께 보내는 중…';
        const confirmed = await gasSubmit(CONFIG.gasUrl, rec);
        if (confirmed) { bannerClass = 'ok'; bannerHtml = '<b>제출 완료!</b> 선생님께 전송됐어요. 아래 카드는 복사하거나 이미지로 저장해도 좋아요.'; }
        else { bannerClass = 'err'; bannerHtml = '<b>전송을 확인하지 못했어요.</b> 잠시 뒤 선생님 화면에 나타날 수 있지만, 아래 <b>평가 카드를 복사하거나 이미지로 저장</b>해 꼭 남겨 주세요.'; note = '네트워크가 느리면 확인이 늦어질 수 있어요. 카드는 그대로 만들어졌습니다.'; }
      } else if (CONFIG.mode === 'rtdb' && CONFIG.rtdbUrl) {
        await rtdbSubmit(CONFIG.rtdbUrl, rec);
        bannerClass = 'ok'; bannerHtml = '<b>제출 완료!</b> 선생님께 전송됐어요.';
      } else if (CONFIG.mode === 'forms' && CONFIG.formUrl) {
        formsSubmit(CONFIG, rec);
        bannerClass = 'ok'; bannerHtml = '<b>제출 완료!</b> 구글 폼으로 응답이 전송됐어요. 선생님은 폼 응답 시트에서 확인할 수 있어요.';
        note = '폼 전송은 새 창 없이 이 페이지 뒤에서 이뤄집니다.';
      } else {
        bannerClass = 'local';
        bannerHtml = '<b>내 평가 카드가 만들어졌어요.</b> 이 페이지는 아직 선생님 응답 수집과 연결되어 있지 않아요. 아래 카드를 <b>복사</b>하거나 <b>이미지로 저장</b>해 리로스쿨·패들렛·단톡방에 올려 주세요.';
      }
    } catch (e) {
      bannerClass = 'err';
      bannerHtml = '<b>자동 전송에 실패했어요.</b> 아래 <b>평가 카드를 복사하거나 이미지로 저장</b>해 제출해 주세요. <span style="opacity:.75">(' + esc(e.message || '') + ')</span>';
    } finally {
      submitting = false; btn.disabled = false; btn.textContent = old;
    }
    const banner = $('#resultBanner');
    banner.className = 'result-banner ' + bannerClass;
    banner.innerHTML = '<div>' + bannerHtml + '</div>';
    $('#resultNote').textContent = note;
    renderResult(rec);
    showTab('result');
  }

/* =========================================================
     6. 초기화
     ========================================================= */
  function bindGlobalUi() {
    $('#tabCandidates').addEventListener('click', () => showTab('candidates'));
    $('#tabForm').addEventListener('click', () => showTab(lastResult && $('#view-result') ? 'result' : 'form'));
    $('#brandHome').addEventListener('click', (e) => { e.preventDefault(); showTab('candidates'); });
    $('#btnGoForm').addEventListener('click', () => showTab('form'));
    $('#segCards').addEventListener('click', () => setCandView('cards'));
    $('#segTable').addEventListener('click', () => setCandView('table'));
    // 카드의 공약 항목을 누르면 상세 설명 펼침·접기 (이벤트 위임)
    $('#candCards').addEventListener('click', (e) => {
      const summary = e.target && e.target.closest ? e.target.closest('summary') : null;
      const details = summary && summary.parentElement;
      if (!details || !details.matches('details.pledge-item')) return;
      e.preventDefault();
      togglePledgeDetail(details);
    });
    $('#evalForm').addEventListener('submit', handleSubmit);
    $('#btnCopyResult').addEventListener('click', async () => { if (lastResult) { await copyText(resultText(lastResult)); flashBtn('#btnCopyResult', '복사됨 ✓'); } });
    $('#btnSavePng').addEventListener('click', saveResultPng);
    $('#btnRewrite').addEventListener('click', () => { lastResult = null; $('#evalForm').reset(); $('#fRespondent').disabled = false; $('#reasonCount').textContent = '0'; $('#choiceError').hidden = true; $('#critError').hidden = true; showTab('form'); });
    if (navigator.share) {
      const b = $('#btnShare'); b.hidden = false;
      b.addEventListener('click', async () => {
        if (!lastResult) return;
        try { await navigator.share({ title: '내 평가 카드', text: resultText(lastResult) }); } catch (e) {}
      });
    }
  }


  function init() {
    loadConfigFromEnvironment();
    renderCandidates();
    renderForm();
    bindGlobalUi();
    showTab('candidates');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
