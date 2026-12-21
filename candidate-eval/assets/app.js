/* =========================================================
   후보자 평가 수업 웹앱 — app.js (바닐라 JS, 빌드 없음)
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
    teacher: 'ce_teacher_v1',
    local: 'ce_local_v1',
    imported: 'ce_imported_v1'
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
    if (url.searchParams.get('teacher') === '1') { try { localStorage.setItem(K.teacher, '1'); } catch (e) {} }
  }
  const isTeacherMode = () => { try { return localStorage.getItem(K.teacher) === '1'; } catch (e) { return false; } };

  /* ---------- 탭 전환 ---------- */
  let currentTab = 'candidates';
  function showTab(tab) {
    currentTab = tab;
    const isTeacher = tab === 'teacher';
    $('#hero').hidden = isTeacher || tab === 'result';
    $('#view-candidates').hidden = tab !== 'candidates';
    $('#view-form').hidden = tab !== 'form';
    $('#view-result').hidden = tab !== 'result';
    $('#view-teacher').hidden = tab !== 'teacher';
    $('#tabCandidates').setAttribute('aria-selected', String(tab === 'candidates'));
    $('#tabForm').setAttribute('aria-selected', String(tab === 'form' || tab === 'result'));
    $('#tabTeacher').setAttribute('aria-selected', String(isTeacher));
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
        $('#submitBtn').textContent = '선생님 대시보드로 보내는 중…';
        const confirmed = await gasSubmit(CONFIG.gasUrl, rec);
        if (confirmed) { bannerClass = 'ok'; bannerHtml = '<b>제출 완료!</b> 선생님 대시보드로 전송됐어요. 아래 카드는 복사하거나 이미지로 저장해도 좋아요.'; }
        else { bannerClass = 'err'; bannerHtml = '<b>전송을 확인하지 못했어요.</b> 잠시 뒤 선생님 화면에 나타날 수 있지만, 아래 <b>평가 카드를 복사하거나 이미지로 저장</b>해 꼭 남겨 주세요.'; note = '네트워크가 느리면 확인이 늦어질 수 있어요. 카드는 그대로 만들어졌습니다.'; }
      } else if (CONFIG.mode === 'rtdb' && CONFIG.rtdbUrl) {
        await rtdbSubmit(CONFIG.rtdbUrl, rec);
        bannerClass = 'ok'; bannerHtml = '<b>제출 완료!</b> 선생님 대시보드로 전송됐어요.';
      } else if (CONFIG.mode === 'forms' && CONFIG.formUrl) {
        formsSubmit(CONFIG, rec);
        bannerClass = 'ok'; bannerHtml = '<b>제출 완료!</b> 구글 폼으로 응답이 전송됐어요. 선생님은 폼 응답 시트에서 확인할 수 있어요.';
        note = '폼 전송은 새 창 없이 이 페이지 뒤에서 이뤄집니다.';
      } else {
        bannerClass = 'local';
        bannerHtml = '<b>내 평가 카드가 만들어졌어요.</b> 이 페이지는 아직 선생님 대시보드와 연결되어 있지 않아요. 아래 카드를 <b>복사</b>하거나 <b>이미지로 저장</b>해 리로스쿨·패들렛·단톡방에 올려 주세요.';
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
    if (isTeacherMode()) refreshRemote();
  }

  /* =========================================================
     5. 교사용: 설정 · QR · 대시보드
     ========================================================= */
  const GAS_SOURCE = String.raw`// =========================================================
//  후보자 평가 · 학생 응답 수집 웹앱 (Google Apps Script)
//  ① 구글 시트를 새로 만들고 ② 확장 프로그램 → Apps Script
//  ③ 기존 코드를 지우고 이 코드를 붙여넣기 ④ 저장
//  ⑤ 배포 → 새 배포 → 웹 앱 → 실행 계정: 나 → 액세스: 모든 사용자
// =========================================================
var SHEET_NAME = 'responses';
var HEADERS = ['id', 'ts', 'respondent', 'anonymous', 'choice', 'criteria', 'reason', 'pledge'];

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.getRange('A1:H1').setFontWeight('bold').setBackground('#EEF0FA');
    sh.setFrozenRows(1);
    sh.setColumnWidth(1, 250);
    sh.setColumnWidth(2, 170);
    sh.setColumnWidth(7, 420);
    sh.setColumnWidth(8, 320);
  }
  return sh;
}

function safeCell_(v) {
  var s = (v === null || v === undefined) ? '' : String(v);
  if (s.length > 4000) s = s.slice(0, 4000);
  if (/^[=+\-@]/.test(s)) s = "'" + s; // 수식 삽입 방지
  return s;
}

function json_(obj, callback) {
  var body = JSON.stringify(obj);
  if (callback) {
    return ContentService.createTextOutput(callback + '(' + body + ')')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  var callback = p.callback || null;
  var lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (err) {}
  try {
    var sh = getSheet_();
    var last = sh.getLastRow();
    var items = [];
    if (last > 1) {
      var values = sh.getRange(2, 1, last - 1, 8).getValues();
      for (var i = 0; i < values.length; i++) {
        var r = values[i];
        if (!r[0]) continue;
        var crit = [];
        try {
          crit = JSON.parse(String(r[5] || '[]'));
        } catch (err2) {
          crit = String(r[5] || '').split(/[,;]/).map(function (s) { return s.trim(); }).filter(Boolean);
        }
        var t = r[1];
        var iso = (t instanceof Date) ? t.toISOString() : String(t || '');
        items.push({
          id: String(r[0]),
          ts: iso,
          respondent: String(r[2] || ''),
          anonymous: (r[3] === true || String(r[3]).toLowerCase() === 'true' || String(r[3]) === '예'),
          choice: String(r[4] || ''),
          criteria: crit,
          reason: String(r[6] || ''),
          pledge: String(r[7] || '')
        });
      }
    }
    return json_({ ok: true, count: items.length, items: items }, callback);
  } catch (err) {
    return json_({ ok: false, error: String(err) }, callback);
  } finally {
    try { lock.releaseLock(); } catch (err3) {}
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (err) {}
  try {
    var data = {};
    try { data = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
    catch (err2) { data = (e && e.parameter) || {}; }
    var sh = getSheet_();
    var id = safeCell_(data.id || '');
    if (!id) return json_({ ok: false, error: 'missing id' });
    // 같은 id가 이미 있으면 중복 저장하지 않음
    var last = sh.getLastRow();
    if (last > 1) {
      var ids = sh.getRange(2, 1, last - 1, 1).getValues();
      for (var i = 0; i < ids.length; i++) {
        if (String(ids[i][0]) === id) return json_({ ok: true, duplicate: true });
      }
    }
    var criteria = Array.isArray(data.criteria) ? data.criteria : [];
    sh.appendRow([
      id,
      safeCell_(data.ts || new Date().toISOString()),
      safeCell_(data.respondent || '익명'),
      data.anonymous ? 'true' : 'false',
      safeCell_(data.choice || ''),
      safeCell_(JSON.stringify(criteria)),
      safeCell_(data.reason || ''),
      safeCell_(data.pledge || '')
    ]);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (err3) {}
  }
}`;

  function ensureTeacherUi() {
    $('#tabTeacher').hidden = !isTeacherMode();
    $('#gasCode').textContent = GAS_SOURCE;
  }

  function currentClassLink() {
    const base = location.origin + location.pathname;
    const enc = encodeConfig(CONFIG);
    return enc ? base + '?c=' + enc : base;
  }

  function renderQR(container, text, cellSize, margin) {
    try {
      const qr = qrcode(0, 'M');
      qr.addData(text);
      qr.make();
      container.innerHTML = qr.createSvgTag(cellSize || 4, margin == null ? 2 : margin);
      const svg = container.querySelector('svg');
      if (svg) { svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', '접속 QR 코드'); svg.removeAttribute('width'); svg.removeAttribute('height'); }
    } catch (e) { container.textContent = 'QR을 만들지 못했어요.'; }
  }

  function refreshQrSection() {
    const link = currentClassLink();
    $('#classLink').textContent = link;
    renderQR($('#qrBox'), link, 4, 2);
    $('#qrNote').innerHTML = CONFIG.mode === 'none'
      ? '지금은 <b>수집 설정이 없는 기본 링크</b>입니다. 학생은 평가 카드를 복사·이미지로 제출합니다.'
      : `현재 수집 방법(<b>${CONFIG.mode === 'gas' ? 'Apps Script 웹앱' : CONFIG.mode === 'forms' ? 'Google Forms' : 'Firebase RTDB'}</b>)이 이 링크에 함께 담겨 있습니다.`;
    $('#qrBigUrl').textContent = link;
  }

  let teacherBound = false;
  function bindTeacherUi() {
    if (teacherBound) { bindTeacherValues(); return; }
    teacherBound = true;
    bindTeacherValues();
    bindTeacherEvents();
  }
  function bindTeacherValues() {
    // 설정 폼 초기값
    const setRadio = (mode) => { const r = $(`input[name="collectMode"][value="${mode}"]`); if (r) r.checked = true; showModeDetail(mode); };
    $('#iGasUrl').value = CONFIG.gasUrl || '';
    $('#iFormUrl').value = CONFIG.formUrl || '';
    $('#iFormEntryResp').value = CONFIG.entries.resp || '';
    $('#iFormEntryChoice').value = CONFIG.entries.choice || '';
    $('#iFormEntryCrit').value = CONFIG.entries.crit || '';
    $('#iFormEntryReason').value = CONFIG.entries.reason || '';
    $('#iFormEntryPledge').value = CONFIG.entries.pledge || '';
    $('#iRtdbUrl').value = CONFIG.rtdbUrl || '';
    setRadio(CONFIG.mode || 'none');
  }
  function bindTeacherEvents() {
    $$('input[name="collectMode"]').forEach(r => r.addEventListener('change', () => { if (r.checked) showModeDetail(r.value); }));

    $('#btnCopyGas').addEventListener('click', async () => {
      const ok = await copyText(GAS_SOURCE);
      const b = $('#btnCopyGas'); const old = b.textContent; b.textContent = ok ? '복사됨 ✓' : '복사 실패';
      setTimeout(() => { b.textContent = old; }, 1600);
    });
    $('#btnTestGas').addEventListener('click', () => testGas(false));
    $('#btnTestRtdb').addEventListener('click', () => testRtdb(false));
    $('#btnSaveConfig').addEventListener('click', saveTeacherConfig);
    $('#btnClearConfig').addEventListener('click', () => {
      CONFIG = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
      try { localStorage.removeItem(K.config); } catch (e) {}
      bindTeacherValues(); refreshQrSection();
      toast('#saveToast', '설정을 지웠습니다 (기본 링크).');
    });
    $('#btnCopyLink').addEventListener('click', async () => { await copyText(currentClassLink()); flashBtn('#btnCopyLink', '복사됨 ✓'); });
    $('#btnBigQr').addEventListener('click', () => { renderQR($('#qrBig'), currentClassLink(), 8, 2); $('#qrBigUrl').textContent = currentClassLink(); $('#qrModal').hidden = false; });
    $('#btnCloseModal').addEventListener('click', () => { $('#qrModal').hidden = true; });
    $('#qrModal').addEventListener('click', (e) => { if (e.target.id === 'qrModal') $('#qrModal').hidden = true; });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('#qrModal').hidden = true; });

    $('#btnDemo').addEventListener('click', () => { demoMode = !demoMode; $('#btnDemo').textContent = demoMode ? '샘플 끄기' : '샘플로 미리보기'; renderDashboard(); });
    $('#btnRefreshDash').addEventListener('click', async () => { await refreshRemote(true); renderDashboard(); });
    $('#respSearch').addEventListener('input', renderResponseList);
    $('#btnExportCsv').addEventListener('click', exportCsv);
    $('#fileImportCsv').addEventListener('change', importCsvFile);
    $('#btnClearLocal').addEventListener('click', () => {
      if (!confirm('이 기기에 저장된 제출 기록을 비울까요? (선생님 대시보드·시트의 응답은 그대로입니다)')) return;
      writeJSON(K.local, []); renderDashboard();
    });
  }

  function refreshQrNoteOnly() { refreshQrSection(); }
  function toast(sel, msg) { const el = $(sel); if (!el) return; el.textContent = msg; setTimeout(() => { if (el.textContent === msg) el.textContent = ''; }, 2600); }
  function flashBtn(sel, msg) { const b = $(sel); const old = b.textContent; b.textContent = msg; setTimeout(() => { b.textContent = old; }, 1500); }

  function showModeDetail(mode) {
    ['none', 'gas', 'forms', 'rtdb'].forEach(m => { const el = $('#mode-' + m); if (el) el.hidden = m !== mode; });
  }

  function readConfigInputs() {
    const mode = ($('input[name="collectMode"]:checked') || {}).value || 'none';
    return {
      mode,
      gasUrl: $('#iGasUrl').value.trim(),
      formUrl: $('#iFormUrl').value.trim(),
      entries: {
        resp: $('#iFormEntryResp').value.replace(/\D/g, ''),
        choice: $('#iFormEntryChoice').value.replace(/\D/g, ''),
        crit: $('#iFormEntryCrit').value.replace(/\D/g, ''),
        reason: $('#iFormEntryReason').value.replace(/\D/g, ''),
        pledge: $('#iFormEntryPledge').value.replace(/\D/g, '')
      },
      rtdbUrl: $('#iRtdbUrl').value.trim().replace(/\/+$/, '')
    };
  }

  function setStatus(sel, cls, text) { const el = $(sel); if (!el) return; el.className = 'status-line ' + cls; el.textContent = text; }

  async function testGas(fromSave) {
    const url = $('#iGasUrl').value.trim();
    if (!isGasUrl(url)) { setStatus('#gasStatus', 'err', '✗ 주소가 …/exec 로 끝나는 Apps Script 웹 앱 URL인지 확인해 주세요.'); return false; }
    setStatus('#gasStatus', 'idle', '연결 확인 중…');
    try {
      const items = await gasList(url);
      const n = items.length;
      setStatus('#gasStatus', 'ok', `✓ 연결됐어요. 지금까지 저장된 응답 ${n}건을 읽었습니다.`);
      if (fromSave) { remoteItems = items; remoteError = ''; renderDashboard(); }
      return true;
    } catch (e) {
      setStatus('#gasStatus', 'err', '✗ 연결하지 못했어요: ' + (e.message || '요청 실패') + ' — 배포 설정(웹 앱 · 액세스: 모든 사용자)을 확인해 주세요.');
      return false;
    }
  }
  async function testRtdb(fromSave) {
    const url = $('#iRtdbUrl').value.trim();
    if (!/^https?:\/\//.test(url)) { setStatus('#rtdbStatus', 'err', '✗ https://…firebaseio.com 주소를 넣어 주세요.'); return false; }
    setStatus('#rtdbStatus', 'idle', '연결 확인 중…');
    try {
      const items = await rtdbList(url);
      setStatus('#rtdbStatus', 'ok', `✓ 연결됐어요. 지금까지 저장된 응답 ${items.length}건을 읽었습니다.`);
      if (fromSave) { remoteItems = items; remoteError = ''; renderDashboard(); }
      return true;
    } catch (e) {
      setStatus('#rtdbStatus', 'err', '✗ 연결하지 못했어요: ' + (e.message || '요청 실패'));
      return false;
    }
  }

  async function saveTeacherConfig() {
    const cfg = readConfigInputs();
    if (cfg.mode === 'gas') {
      if (!isGasUrl(cfg.gasUrl)) { setStatus('#gasStatus', 'err', '✗ 웹 앱 URL(…/exec)을 먼저 넣어 주세요.'); return; }
      CONFIG = cfg; writeJSON(K.config, CONFIG);
      toast('#saveToast', '저장했어요. 연결을 확인합니다…');
      refreshQrSection();
      await testGas(true);
      renderDashboard();
    } else if (cfg.mode === 'forms') {
      const okForm = /^https:\/\/docs\.google\.com\/forms\//.test(cfg.formUrl) && cfg.entries.choice && cfg.entries.reason;
      if (!okForm) { setStatus('#formsStatus', 'err', '✗ 폼 주소와 최소한 ‘대표·이유’ entry ID는 넣어야 합니다.'); return; }
      CONFIG = cfg; writeJSON(K.config, CONFIG);
      setStatus('#formsStatus', 'ok', '✓ 저장했어요. 학생 제출 시 구글 폼으로 자동 전송됩니다. 집계는 응답 시트 CSV를 가져와 확인하세요.');
      refreshQrSection(); toast('#saveToast', '저장했어요. 수업 링크·QR이 새로 만들어졌습니다.');
    } else if (cfg.mode === 'rtdb') {
      if (!/^https?:\/\//.test(cfg.rtdbUrl)) { setStatus('#rtdbStatus', 'err', '✗ Realtime Database URL을 넣어 주세요.'); return; }
      CONFIG = cfg; writeJSON(K.config, CONFIG);
      toast('#saveToast', '저장했어요. 연결을 확인합니다…');
      refreshQrSection();
      await testRtdb(true);
      renderDashboard();
    } else {
      CONFIG = cfg; writeJSON(K.config, CONFIG);
      refreshQrSection(); toast('#saveToast', '저장했어요. 기본 링크(연결 없음)로 설정했습니다.');
      setStatus('#gasStatus', 'idle', '아직 연결하지 않았습니다.');
      setStatus('#rtdbStatus', 'idle', '아직 연결하지 않았습니다.');
    }
  }

  /* ---------- 대시보드 ---------- */
  let remoteItems = [];
  let remoteError = '';
  let demoMode = false;
  let respFilter = 'ALL';
  let pollTimer = null;

  function mergedDataset() {
    if (demoMode) return DEMO_RESPONSES.slice();
    const local = readJSON(K.local, []).map(x => Object.assign({ source: x.source || 'local' }, x));
    const imported = readJSON(K.imported, []);
    const map = new Map();
    [...local, ...remoteItems, ...imported].forEach(x => { if (x && x.id) map.set(String(x.id), x); });
    return Array.from(map.values()).sort((a, b) => String(a.ts).localeCompare(String(b.ts)));
  }

  async function refreshRemote(manual) {
    if (CONFIG.mode === 'gas' && CONFIG.gasUrl) {
      try { remoteItems = await gasList(CONFIG.gasUrl); remoteError = ''; }
      catch (e) { remoteError = e.message || '불러오기 실패'; }
    } else if (CONFIG.mode === 'rtdb' && CONFIG.rtdbUrl) {
      try { remoteItems = await rtdbList(CONFIG.rtdbUrl); remoteError = ''; }
      catch (e) { remoteError = e.message || '불러오기 실패'; }
    } else { remoteItems = []; remoteError = ''; }
    if (manual) renderDashboard();
  }

  function pct(a, b) { return b ? Math.round((a / b) * 100) : 0; }

  function renderDashboard() {
    if (!isTeacherMode()) return;
    const data = mergedDataset();
    const n = data.length;
    // 메타
    const parts = [];
    if (demoMode) parts.push('지금은 <b>샘플 데이터</b>로 미리보기 중입니다.');
    else {
      parts.push(`이 기기 기록 ${readJSON(K.local, []).length}건`);
      if (CONFIG.mode === 'gas' || CONFIG.mode === 'rtdb') parts.push(`서버 응답 ${remoteItems.length}건`);
      const imp = readJSON(K.imported, []).length; if (imp) parts.push(`가져온 CSV ${imp}건`);
    }
    $('#dashMeta').innerHTML = parts.join(' · ') + (remoteError ? ` · <span style="color:var(--err)">불러오기 오류: ${esc(remoteError)}</span>` : '');

    // KPI
    const votes = {}; CANDIDATES.forEach(c => votes[c.id] = 0);
    const critCount = {}; CRITERIA.forEach(k => critCount[k.id] = 0);
    data.forEach(r => { if (votes[r.choice] !== undefined) votes[r.choice]++; (r.criteria || []).forEach(id => { if (critCount[id] !== undefined) critCount[id]++; }); });
    const topVote = CANDIDATES.slice().sort((a, b) => votes[b.id] - votes[a.id])[0];
    const topCrit = CRITERIA.slice().sort((a, b) => critCount[b.id] - critCount[a.id])[0];
    const tieTop = CANDIDATES.filter(c => votes[c.id] === votes[topVote.id]).map(c => c.id);
    $('#kpiRow').innerHTML = `
      <div class="kpi"><div class="k">응답 수</div><div class="v">${n}<span style="font-size:13px;font-weight:700;color:var(--ink-3)"> 건</span></div><div class="s">${n ? '집계에 포함된 평가' : '아직 응답이 없습니다'}</div></div>
      <div class="kpi"><div class="k">가장 많은 선택</div><div class="v">${n ? esc(tieTop.length > 1 ? tieTop.map(x => '후보 ' + x).join(' · ') : '후보 ' + topVote.id) : '–'}</div><div class="s">${n ? `${votes[topVote.id]}표 · ${pct(votes[topVote.id], n)}%` : '응답을 기다리는 중'}</div></div>
      <div class="kpi"><div class="k">1순위 평가 기준</div><div class="v" style="font-size:19px;line-height:1.45">${n ? esc(topCrit.label) : '–'}</div><div class="s">${n ? `${critCount[topCrit.id]}명이 선택 (${pct(critCount[topCrit.id], n)}%)` : ''}</div></div>
      <div class="kpi"><div class="k">평균 선택 기준 수</div><div class="v">${n ? (data.reduce((s, r) => s + (r.criteria || []).length, 0) / n).toFixed(1) : '–'}${n ? '<span style="font-size:13px;font-weight:700;color:var(--ink-3)"> 개</span>' : ''}</div><div class="s">한 응답에서 고른 기준 수</div></div>`;

    // 득표 바
    $('#voteBars').innerHTML = CANDIDATES.map(c => {
      const v = votes[c.id] || 0;
      return `<div class="bar-item" style="--c:${c.color}"><span class="nm"><i></i>후보 ${c.id}</span><span class="bar-track"><span class="bar-fill" style="width:${n ? Math.round((v / n) * 100) : 0}%"></span></span><span class="val">${v}표 <small>${pct(v, n)}%</small></span></div>`;
    }).join('');

    // 기준 바
    const maxCrit = Math.max(1, ...CRITERIA.map(k => critCount[k.id]));
    $('#critBars').innerHTML = CRITERIA.slice().sort((a, b) => critCount[b.id] - critCount[a.id]).map(k => {
      const v = critCount[k.id];
      return `<div class="bar-item"><span class="nm" style="font-size:12.5px;font-weight:700">${esc(k.label)}</span><span class="bar-track"><span class="bar-fill" style="width:${Math.round((v / maxCrit) * 100)}%;background:var(--primary)"></span></span><span class="val">${v}명 <small>${pct(v, n)}%</small></span></div>`;
    }).join('');

    // 교차표
    let cross = '<table class="cross-table"><thead><tr><th>평가 기준</th>' + CANDIDATES.map(c => `<th>후보 ${c.id}</th>`).join('') + '<th>합계</th></tr></thead><tbody>';
    CRITERIA.forEach(k => {
      const row = {}; CANDIDATES.forEach(c => row[c.id] = 0);
      data.forEach(r => { if ((r.criteria || []).includes(k.id) && row[r.choice] !== undefined) row[r.choice]++; });
      cross += `<tr><td>${esc(k.label)}</td>` + CANDIDATES.map(c => `<td class="${row[c.id] === Math.max(...Object.values(row)) && row[c.id] > 0 ? 'hot' : ''}">${row[c.id]}</td>`).join('') + `<td><b>${critCount[k.id]}</b></td></tr>`;
    });
    cross += '<tr><td>응답 수</td>' + CANDIDATES.map(c => `<td><b>${votes[c.id]}</b></td>`).join('') + `<td><b>${n}</b></td></tr></tbody></table>`;
    $('#crossWrap').innerHTML = n ? cross : '<div class="empty">응답이 모이면 후보 × 평가 기준 교차표가 나타납니다.</div>';

    // 필터 칩
    $('#filterChips').innerHTML = ['ALL', ...CANDIDATES.map(c => c.id)].map(id => `<button type="button" class="fchip" data-f="${id}" aria-pressed="${respFilter === id}">${id === 'ALL' ? '전체' : '후보 ' + id}</button>`).join('');
    $$('#filterChips .fchip').forEach(b => b.addEventListener('click', () => { respFilter = b.dataset.f; renderDashboard(); }));

    renderResponseList();
  }

  function renderResponseList() {
    const data = mergedDataset();
    const q = ($('#respSearch').value || '').trim().toLowerCase();
    const list = data.filter(r => respFilter === 'ALL' || r.choice === respFilter)
      .filter(r => !q || [r.reason, r.pledge, r.respondent, criteriaLabels(r.criteria).join(' ')].join(' ').toLowerCase().includes(q))
      .slice().reverse();
    const el = $('#respList');
    if (!list.length) { el.innerHTML = `<div class="empty">${data.length ? '조건에 맞는 응답이 없습니다.' : '아직 응답이 없습니다. 학생들이 제출하면 여기에 나타납니다. (위의 ‘샘플로 미리보기’로 화면을 먼저 확인해 볼 수 있어요.)'}</div>`; return; }
    el.innerHTML = list.map(r => {
      const c = byId[r.choice];
      if (!c) return '';
      const src = demoMode ? '<span class="badge-src demo">샘플</span>' : (r.source === 'import' ? '<span class="badge-src">CSV</span>' : (r.source === 'local' ? '<span class="badge-src">이 기기</span>' : ''));
      return `<div class="resp" style="${candStyle(c)}">
        <div class="resp-head">
          <span class="resp-choice">후보 ${c.id}</span>
          <span class="who">${esc(r.respondent || '익명')}</span>
          ${src}
          <span>${esc(formatTime(r.ts))}</span>
        </div>
        <div class="resp-crits">${criteriaLabels(r.criteria).map(t => `<span class="chip">${esc(t)}</span>`).join('')}</div>
        <div class="resp-reason">${esc(r.reason || '(이유 없음)')}</div>
        ${r.pledge ? `<div class="resp-pledge">${esc(r.pledge)}</div>` : ''}
      </div>`;
    }).join('');
  }

  /* ---------- CSV ---------- */
  function csvCell(v) { const s = String(v == null ? '' : v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function exportCsv() {
    const data = mergedDataset();
    if (!data.length) { alert('내보낼 응답이 없습니다.'); return; }
    const rows = [['id', '시각', '이름', '익명', '선택', '평가기준', '이유', '공약']];
    data.forEach(r => rows.push([r.id, formatTime(r.ts), r.respondent || '', r.anonymous ? '예' : '아니오', '후보 ' + r.choice, criteriaLabels(r.criteria).join('; '), r.reason || '', r.pledge || '']));
    const csv = '\uFEFF' + rows.map(row => row.map(csvCell).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    const p = n => String(n).padStart(2, '0'); const d = new Date();
    a.download = `후보자평가 응답 ${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.csv`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1200);
  }

  function parseCsv(text) {
    const rows = []; let row = [], cur = '', inQ = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQ) {
        if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else inQ = false; }
        else cur += ch;
      } else if (ch === '"') inQ = true;
      else if (ch === ',') { row.push(cur); cur = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; rows.push(row); row = []; }
      else cur += ch;
    }
    if (cur.length || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(r => r.some(x => String(x).trim() !== ''));
  }

  function parseChoice(v) {
    const s = String(v || '').toUpperCase();
    const m = s.match(/후보\s*([ABCD])/) || s.match(/\b([ABCD])\b/) || s.match(/([ABCD])/);
    return m ? m[1] : '';
  }
  function parseCriteriaCell(v) {
    const parts = String(v || '').split(/[,;\n\/]/).map(s => s.trim()).filter(Boolean);
    const ids = [];
    parts.forEach(p => {
      const hit = CRITERIA.find(k => k.label === p) || CRITERIA.find(k => p.includes(k.label.replace('·', '')) || k.label.includes(p));
      if (hit && !ids.includes(hit.id)) ids.push(hit.id);
    });
    return ids;
  }
  function normalizeTs(v, idx) {
    const s = String(v || '').trim();
    if (!s) return new Date(Date.now() - (idx || 0) * 1000).toISOString();
    // ‘2026. 12. 22. 오전 10:15:30’ 같은 구글 폼 한국어 표기 대응
    const ko = s.match(/(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})\.?\s*(오전|오후)?\s*(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (ko) {
      let h = parseInt(ko[5], 10);
      if (ko[4] === '오후' && h < 12) h += 12;
      if (ko[4] === '오전' && h === 12) h = 0;
      const d = new Date(parseInt(ko[1], 10), parseInt(ko[2], 10) - 1, parseInt(ko[3], 10), h, parseInt(ko[6], 10), ko[7] ? parseInt(ko[7], 10) : 0);
      if (!isNaN(d.getTime())) return d.toISOString();
    }
    let d = new Date(s);
    if (isNaN(d.getTime())) d = new Date(s.replace(/\./g, '-').replace(/\s/g, 'T'));
    return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
  }

  function importCsvFile(ev) {
    const file = ev.target.files && ev.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '').replace(/^\uFEFF/, '');
        const rows = parseCsv(text);
        if (rows.length < 2) { alert('CSV에 응답 줄이 없습니다.'); return; }
        const H = rows[0].map(h => String(h).trim().toLowerCase());
        const find = (pats) => H.findIndex(h => pats.some(p => h.includes(p)));
        const iTs = find(['타임스탬프', '시각', '시간', 'date', 'ts']);
        const iResp = find(['이름', '번호', '닉네임', '응답자', '평가자']);
        const iAnon = find(['익명']);
        const iChoice = find(['후보', '대표', '선택']);
        const iCrit = find(['기준']);
        const iReason = find(['이유', '왜']);
        const iPledge = find(['공약', '한마디']);
        const out = [];
        for (let i = 1; i < rows.length; i++) {
          const r = rows[i];
          const choice = parseChoice(iChoice >= 0 ? r[iChoice] : '');
          if (!choice) continue;
          const resp = iResp >= 0 ? String(r[iResp] || '').trim() : '';
          out.push({
            id: 'imp-' + i + '-' + Math.random().toString(36).slice(2, 8),
            ts: normalizeTs(iTs >= 0 ? r[iTs] : '', i),
            respondent: resp || '익명',
            anonymous: iAnon >= 0 ? /예|true|y|o/i.test(String(r[iAnon] || '')) : !resp,
            choice,
            criteria: iCrit >= 0 ? parseCriteriaCell(r[iCrit]) : [],
            reason: iReason >= 0 ? String(r[iReason] || '').trim() : '',
            pledge: iPledge >= 0 ? String(r[iPledge] || '').trim() : '',
            source: 'import'
          });
        }
        if (!out.length) { alert('가져올 응답을 찾지 못했어요. ‘선택한 후보’ 열(후보 A~D)이 있는지 확인해 주세요.'); return; }
        const imp = readJSON(K.imported, []).concat(out);
        writeJSON(K.imported, imp);
        if (iAnon < 0) {
          // 익명 열이 없는 폼이면 이름이 비어 있을 때만 익명 처리 (위에서 처리)
        }
        renderDashboard();
        alert(out.length + '건의 응답을 가져왔어요.');
      } catch (e) { alert('CSV를 읽지 못했어요: ' + e.message); }
      ev.target.value = '';
    };
    reader.readAsText(file, 'utf-8');
  }

  /* ---------- 샘플 데이터 ---------- */
  const DEMO_RESPONSES = [
    { id: 'demo-1', ts: '2026-12-22T09:12:00+09:00', respondent: '2-1 김하늘', anonymous: false, choice: 'A', criteria: ['listen', 'feasible'], reason: '분과 간 합동 조율 테이블처럼 “어떻게 하겠다”는 방법이 구체적이었어요. 의견을 기록하고 문서로 전달하겠다는 점도 신뢰가 갔습니다.', pledge: '공약 1 ‘100% 정책 전달 시스템’이 가장 마음에 들지만, 문서만 쌓이고 실제 정책이 안 되면 어쩌지 걱정도 돼요.' },
    { id: 'demo-2', ts: '2026-12-22T09:13:00+09:00', respondent: '2-1 박서준', anonymous: false, choice: 'B', criteria: ['expertise', 'represent'], reason: '진로탐색·사회진입·경력형성·가족형성 4개 분과를 모두 겪어 본 경력이 청년의 삶 전체를 잇는 의장에 맞다고 생각했어요.', pledge: '공약 2가 좋아요. 제안이 ○○시 정책까지 가는 과정을 투명하게 공개한다는 점.' },
    { id: 'demo-3', ts: '2026-12-22T09:14:00+09:00', respondent: '익명', anonymous: true, choice: 'C', criteria: ['ethics'], reason: '회의록과 예산집행을 공개하겠다는 약속을 가장 먼저 꼽았고, 회의 안내도 사전에 공유해 오해를 막겠다는 태도가 투명해 보였습니다.', pledge: '청년의회 경험이 짧은 만큼 ‘강한 청년의회’가 실제로 가능할지가 우려돼요.' },
    { id: 'demo-4', ts: '2026-12-22T09:15:00+09:00', respondent: '2-2 이도윤', anonymous: false, choice: 'D', criteria: ['commit', 'feasible'], reason: '청년의회 활동 시간을 마일리지로 돌려받게 하자는 공약이 현실적이었고, 이미 조례에 근거가 있다는 점이 설득력 있었어요.', pledge: '공약 1이 가장 좋았어요. 시간을 쪼개 오는 사람들의 부담을 정확히 짚었습니다.' },
    { id: 'demo-5', ts: '2026-12-22T09:16:00+09:00', respondent: '2-2 최지호', anonymous: false, choice: 'B', criteria: ['feasible', 'listen'], reason: '제안 접수부터 관계부서 협의, 반영 여부까지 전 과정을 공유하겠다는 약속이 실현 가능성이 가장 높아 보였습니다.', pledge: '공약 3 분과 간 협업 프로젝트가 기대돼요.' },
    { id: 'demo-6', ts: '2026-12-22T09:17:00+09:00', respondent: '익명', anonymous: true, choice: 'A', criteria: ['commit', 'represent'], reason: '다른 본업 없이 1년간 총력을 기울일 수 있다는 점, 그리고 4개 분과를 생애주기로 연결하겠다는 시각이 좋았습니다.', pledge: '공약 3의 체감형 사업이 실제로 예산까지 갈지 궁금해요.' },
    { id: 'demo-7', ts: '2026-12-22T09:18:00+09:00', respondent: '2-3 정하은', anonymous: false, choice: 'D', criteria: ['expertise', 'commit'], reason: '청년정책네트워크 활동 4년, 제안대회 대상, 표창 경력이 모두 실제 활동에 기반한 것이라 믿음이 갔어요.', pledge: '공약 3 ‘칸막이 없는 청년의회’가 좋았어요. 같은 고민이 분과마다 따로 나오는 걸 막아야 합니다.' },
    { id: 'demo-8', ts: '2026-12-22T09:19:00+09:00', respondent: '2-3 강민재', anonymous: false, choice: 'B', criteria: ['expertise', 'feasible'], reason: '연구·산업 현장 경력과 4개 분과를 직접 경험한 점이 경력형성·가족형성 같은 분과의 현실을 잘 알 것 같았습니다.', pledge: '공약 1 ‘상설 소통창구’가 구체적이어서 좋았어요.' },
    { id: 'demo-9', ts: '2026-12-22T09:20:00+09:00', respondent: '익명', anonymous: true, choice: 'C', criteria: ['ethics', 'represent'], reason: '나이도 가장 어리고 고등학교를 자퇴하고 공장에서 일한 경험이 있어, 소외된 청년의 마음을 누구보다 잘 대변할 수 있을 것 같았어요.', pledge: '‘투명한 청년의회’는 좋지만, 경력이 짧아 의회를 이끌어 갈 수 있을지 걱정돼요.' },
    { id: 'demo-10', ts: '2026-12-22T09:21:00+09:00', respondent: '2-3 윤채원', anonymous: false, choice: 'A', criteria: ['listen', 'ethics'], reason: '서기를 자처해 의견을 기록하고 정책 언어로 다듬어 왔다는 점이 의장에게 꼭 필요한 소통 능력이라고 느꼈어요.', pledge: '공약 2 ‘○○ 청년 수장고’는 대대손손 이어진다는 점이 새로웠어요.' },
    { id: 'demo-11', ts: '2026-12-22T09:22:00+09:00', respondent: '2-4 한서아', anonymous: false, choice: 'D', criteria: ['feasible', 'commit'], reason: '“대표는 혼자 정하는 사람이 아니라, 함께 정한 것을 들고 밖으로 나가 답을 받아 오는 사람”이라는 문장이 가장 와 닿았습니다.', pledge: '평가 기준을 의원이 함께 정하자는 공약 2가 좋았어요.' },
    { id: 'demo-12', ts: '2026-12-22T09:23:00+09:00', respondent: '익명', anonymous: true, choice: 'B', criteria: ['represent', 'listen'], reason: '결혼을 통해 신혼부부의 주거·자산 문제까지 겪은 경험이 가족형성 분과의 목소리를 대변할 거라고 생각했어요.', pledge: '공약 2가 실제 정책으로 이어지는지가 가장 궁금합니다.' }
  ];

  /* =========================================================
     6. 초기화
     ========================================================= */
  function bindGlobalUi() {
    $('#tabCandidates').addEventListener('click', () => showTab('candidates'));
    $('#tabForm').addEventListener('click', () => showTab(lastResult && $('#view-result') ? 'result' : 'form'));
    $('#tabTeacher').addEventListener('click', () => { showTab('teacher'); refreshRemote(); renderDashboard(); });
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
    // 밖에서 teacher 모드로 진입했을 때
    $('#footTeacher').addEventListener('click', (e) => { e.preventDefault(); try { localStorage.setItem(K.teacher, '1'); } catch (err) {} ensureTeacherUi(); bindTeacherUi(); refreshQrSection(); showTab('teacher'); refreshRemote().then(renderDashboard); renderDashboard(); });
  }

  function startPolling() {
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(async () => {
      if (currentTab !== 'teacher') return;
      if (CONFIG.mode === 'gas' || CONFIG.mode === 'rtdb') {
        const before = JSON.stringify(remoteItems);
        await refreshRemote();
        if (JSON.stringify(remoteItems) !== before) renderDashboard();
      }
    }, 5000);
  }

  function init() {
    loadConfigFromEnvironment();
    renderCandidates();
    renderForm();
    bindGlobalUi();
    ensureTeacherUi();
    if (isTeacherMode()) { bindTeacherUi(); refreshQrSection(); }
    startPolling();
    showTab('candidates');
    // 교사 모드로 열었으면 바로 교사용 탭
    if (isTeacherMode() && new URL(location.href).searchParams.get('teacher') === '1') {
      showTab('teacher'); refreshRemote().then(renderDashboard); renderDashboard();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
