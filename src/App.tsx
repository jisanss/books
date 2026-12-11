import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth, signInAnonymously, onAuthStateChanged,
  GoogleAuthProvider, signInWithPopup, linkWithPopup, signOut, signInWithCredential
} from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, deleteDoc, onSnapshot, getDoc } from 'firebase/firestore';
import {
  Plus, Settings, Search, BookOpen, Calendar, CheckCircle2, Loader2, Save,
  ChevronLeft, Camera, BookKey, MessageSquare, Sparkles,
  Coffee, Feather, Layers, Target, X, Bookmark, Pencil, Trash2, Play,
  LogOut, Link2, Cloud, AlertCircle, Download
} from 'lucide-react';

// 서재 로고 — 손그림 색연필·과슈 질감의 책 세 권 (96px PNG, App.tsx 안에 그대로 실어 어느 배포에서든 보이게)
const APP_LOGO = 'data:image/png;base64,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';

// Firebase 설정 (지선 님의 기존 프로젝트 연동 유지)
const firebaseConfig = {
  apiKey: "AIzaSyDEPLBPPaaJuaYCKwAZvQN4SakVsK28faQ",
  authDomain: "jisan-s-book.firebaseapp.com",
  projectId: "jisan-s-book",
  storageBucket: "jisan-s-book.firebasestorage.app",
  messagingSenderId: "1056282914754",
  appId: "1:1056282914754:web:8c201a294275d51971f05b",
  measurementId: "G-L7YZYEQSY4"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// 책 1쪽당 두께 (cm)
const PAGE_THICKNESS_CM = 0.005;

// 서재 디자인 토큰
const INK = '#2A2520';
const SAGE = '#55715E';
const OAK = '#7B5E43';

// 책 높이 마일스톤 (at: 이 높이에 도달하면 해당 등급)
const HEIGHT_MILESTONES = [
  { at: 0, name: '빈 책상', heightStr: '0cm', icon: '🪑', desc: '첫 책을 쌓아 올려보세요' },
  { at: 1.5, name: '마카롱', heightStr: '1.5cm', icon: '🍪', desc: '한 권의 책이 만든 첫 높이' },
  { at: 3, name: '지우개', heightStr: '3cm', icon: '🧽', desc: '작지만 단단한 시작' },
  { at: 5, name: '에스프레소 잔', heightStr: '5cm', icon: '☕', desc: '한 모금의 여유만큼' },
  { at: 8, name: '사과', heightStr: '8cm', icon: '🍎', desc: '새콤달콤한 독서 습관' },
  { at: 11, name: '머그컵', heightStr: '11cm', icon: '🍵', desc: '따뜻한 차 한 잔 높이' },
  { at: 15, name: '아기 펭귄', heightStr: '15cm', icon: '🐧', desc: '아장아장 걸음마 단계' },
  { at: 20, name: '텀블러', heightStr: '20cm', icon: '🥤', desc: '손에 쥐는 만큼 쌓였어요' },
  { at: 25, name: '아이패드', heightStr: '25cm', icon: '📱', desc: '태블릿 세로 높이 돌파' },
  { at: 32, name: '고양이', heightStr: '32cm', icon: '🐱', desc: '식빵 굽는 고양이 등 높이' },
  { at: 42, name: '시바견', heightStr: '42cm', icon: '🐕', desc: '산책 나가는 기분' },
  { at: 55, name: '웰시코기', heightStr: '55cm', icon: '🐶', desc: '짧은 다리, 긴 독서' },
  { at: 75, name: '카페 테이블', heightStr: '75cm', icon: '🪵', desc: '창가 자리 한 칸만큼' },
  { at: 100, name: '황제펭귄', heightStr: '100cm', icon: '🐧', desc: '남극의 군주만큼 우뚝' },
  { at: 130, name: '알파카', heightStr: '130cm', icon: '🦙', desc: '목을 길게 빼고 한 걸음 더' },
  { at: 165, name: '성인 키', heightStr: '165cm', icon: '🧍', desc: '사람 한 명 키에 닿았어요' },
  { at: 190, name: '냉장고', heightStr: '190cm', icon: '🧊', desc: '쿠킹 사이언스급 축적' },
  { at: 250, name: '농구 골대', heightStr: '250cm', icon: '🏀', desc: '림을 넘는 독서량' },
  { at: 400, name: '기린', heightStr: '400cm', icon: '🦒', desc: '하늘을 읽는 독서가' },
  { at: 5000, name: '전설의 서재', heightStr: '그 이상', icon: '🏛️', desc: '더 이상 비교할 것도 없습니다' },
];

// 서재 책등 팔레트 — 3안(빈티지 손그림 & 다이어리 페이퍼)에 맞춘 화사한 색
// 세이지 · 테라코타 · 머스타드 · 크림 · 더스티 블루 계열
const SPINE_COLORS = [
  '#55715E', '#6E8A74', '#8FA6B8', '#A8C3C7', '#E9C46A',
  '#E3B5B0', '#C6604E', '#C98B6B', '#E2CBA4', '#F2E3C6',
  '#7E8C5A', '#4E6E6A', '#8E6A78', '#8B6D4E'
];
const getRandomColor = () => SPINE_COLORS[Math.floor(Math.random() * SPINE_COLORS.length)];

// ── 색 도구 (책등 글씨 대비 · 유사 톤 추천 · 표지 색 추출) ──────────────
const SPINE_TEXT_DARK = '#2A2520';
const SPINE_TEXT_LIGHT = '#FFFDF6';

const hexToRgb = (hex: string): { r: number; g: number; b: number } | null => {
  const value = String(hex || '').trim().replace('#', '');
  const full = value.length === 3 ? value.split('').map(c => c + c).join('') : value;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16)
  };
};

const rgbToHex = (r: number, g: number, b: number): string =>
  `#${[r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase()}`;

// 상대 휘도 (WCAG) — 밝은 책등엔 어두운 글씨, 어두운 책등엔 크림 글씨를 자동으로
const relativeLuminance = (hex: string): number => {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
};

const spineTextColor = (backgroundColor: string): string =>
  relativeLuminance(backgroundColor) > 0.45 ? SPINE_TEXT_DARK : SPINE_TEXT_LIGHT;

const hexToHsl = (hex: string): { h: number; s: number; l: number } => {
  const rgb = hexToRgb(hex);
  if (!rgb) return { h: 0, s: 0, l: 50 };
  const r = rgb.r / 255, g = rgb.g / 255, b = rgb.b / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  const d = max - min;
  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: s * 100, l: l * 100 };
};

const hslToHex = (h: number, s: number, l: number): string => {
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const light = Math.max(0, Math.min(100, l)) / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sat * Math.min(light, 1 - light);
  const f = (n: number) => light - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbToHex(f(0) * 255, f(8) * 255, f(4) * 255);
};

// 고른 색에서 명도·채도·유사 색조를 조화롭게 변주한 추천 색 6가지
// 3안 다이어리 무드에 맞도록 채도를 눌러 은은하게 만든다.
const buildHarmonyPalette = (hex: string): string[] => {
  const rgb = hexToRgb(hex);
  if (!rgb) return [];
  const { h, s, l } = hexToHsl(hex);
  const clamp = (value: number, min = 0, max = 100) => Math.max(min, Math.min(max, value));
  const tones: [number, number, number][] = [
    [0, -Math.min(20, s * 0.5), Math.min(18, 96 - l)],   // 같은 색조로 밝게
    [0, Math.min(8, 100 - s), -Math.min(18, l - 8)],      // 같은 색조로 깊게
    [14, -Math.min(18, s * 0.35), 2],                     // 따뜻한 이웃 색
    [-14, -Math.min(18, s * 0.35), -2],                   // 차분한 이웃 색
    [0, -(s * 0.55), 6],                                  // 먼지 센 듯 은은한 톤
    [40, -(s * 0.4), 4]                                   // 올리브·머스타드 계열
  ];
  const out: string[] = [];
  tones.forEach(([dh, ds, dl]) => {
    const next = hslToHex((h + dh + 360) % 360, clamp(s + ds, 6, 64), clamp(l + dl, 18, 92));
    if (!out.includes(next) && next.toUpperCase() !== String(hex).toUpperCase()) out.push(next);
  });
  return out.slice(0, 6);
};

// 표지 이미지에서 대표 색 5가지 추출 (CORS로 캔버스를 못 읽으면 조용히 건너뜀)
const coverPaletteCache = new Map<string, string[]>();
const extractCoverPalette = (url?: string | null): Promise<string[]> => new Promise(resolve => {
  const src = String(url || '').trim();
  if (!src) return resolve([]);
  if (coverPaletteCache.has(src)) return resolve(coverPaletteCache.get(src) || []);
  let settled = false;
  const finish = (colors: string[]) => {
    if (settled) return;
    settled = true;
    coverPaletteCache.set(src, colors);
    resolve(colors);
  };
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.referrerPolicy = 'no-referrer';
  img.onload = () => {
    try {
      const w = 72;
      const h = Math.max(1, Math.min(120, Math.round(w * ((img.naturalHeight || 1) / (img.naturalWidth || 1)))));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return finish([]);
      ctx.drawImage(img, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;
      const buckets = new Map<string, { count: number; r: number; g: number; b: number }>();
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 128) continue;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        if (max > 248 && min > 240) continue; // 거의 흰 여백
        if (max < 30) continue; // 거의 검정
        const key = `${r >> 4}-${g >> 4}-${b >> 4}`;
        const cur = buckets.get(key) || { count: 0, r: 0, g: 0, b: 0 };
        cur.count += 1; cur.r += r; cur.g += g; cur.b += b;
        buckets.set(key, cur);
      }
      const colors: string[] = [];
      [...buckets.values()]
        .sort((a, b) => b.count - a.count)
        .slice(0, 12)
        .forEach(bucket => {
          const hex = rgbToHex(bucket.r / bucket.count, bucket.g / bucket.count, bucket.b / bucket.count);
          if (!colors.includes(hex) && colors.length < 5) colors.push(hex);
        });
      finish(colors);
    } catch {
      finish([]); // CORS·캔버스 잠금 → 기본 팔레트만 보여준다
    }
  };
  img.onerror = () => finish([]);
  img.src = src;
  setTimeout(() => finish([]), 8000);
});

// 사진 파일 → 적당한 크기로 줄인 JPEG data URL (Firestore 문서 크기 제한 대비)
const fileToCompressedDataUrl = (file: File, maxW: number, maxH: number, quality = 0.72): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxW / (img.naturalWidth || maxW), maxH / (img.naturalHeight || maxH));
        const w = Math.max(1, Math.round((img.naturalWidth || maxW) * scale));
        const h = Math.max(1, Math.round((img.naturalHeight || maxH) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('canvas'));
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('image'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('read'));
    reader.readAsDataURL(file);
  });

const dataUrlKilobytes = (dataUrl?: string | null): number => {
  const value = String(dataUrl || '');
  const base64 = value.includes(',') ? value.split(',')[1] : value;
  return Math.round((base64.length * 3) / 4 / 1024);
};

// ── 등장인물 · 스케치를 독서 노트(HTML)에 합본 ──────────────────────
const escapeHtmlText = (value: any): string => String(value || '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const CHARS_BLOCK_START = '<!--sj:characters -->';
const CHARS_BLOCK_END = '<!-- /sj:characters -->';
const SKETCH_BLOCK_START = '<!--sj:sketch -->';
const SKETCH_BLOCK_END = '<!-- /sj:sketch -->';

const tagLabel = (tag?: any): string => {
  const value = String(tag || '').trim();
  return value;
};

const buildCharactersHtml = (characters: any[], relations: any[]): string => {
  const people = Array.isArray(characters) ? characters.filter(p => String(p?.name || '').trim()) : [];
  if (people.length === 0) return '';
  const nameOf = (id: string) => String(people.find(p => p.id === id)?.name || '');
  const rows = people.map(person => {
    const memo = String(person.memo || '').trim();
    const tag = tagLabel(person.tag);
    const memoHtml = memo
      ? `<div style="margin:4px 0 0;font-size:0.88em;color:#5D5449;">${escapeHtmlText(memo)}${tag ? ` <span style="color:#857A6C;">[${escapeHtmlText(tag)}]</span>` : ''}</div>`
      : (tag ? `<div style="margin:4px 0 0;font-size:0.82em;color:#857A6C;">[${escapeHtmlText(tag)}]</div>` : '');
    return `<div style="margin:0 0 10px;"><div><strong>${escapeHtmlText(person.name)}</strong>${person.desc ? `<span style="color:#5D5449;font-size:0.9em;"> — ${escapeHtmlText(person.desc)}</span>` : ''}</div>${memoHtml}</div>`;
  }).join('');
  const relationRows = (Array.isArray(relations) ? relations : [])
    .map(rel => {
      const from = nameOf(rel.from), to = nameOf(rel.to);
      if (!from || !to) return '';
      const label = String(rel.label || '').trim();
      return `<li>${escapeHtmlText(from)}${label ? ` — ${escapeHtmlText(label)}` : ' —'} ${escapeHtmlText(to)}</li>`;
    })
    .filter(Boolean);
  const relationHtml = relationRows.length > 0
    ? `<div style="margin-top:10px;padding-top:8px;border-top:1px dashed #E4DACB;"><div style="font-size:0.8em;letter-spacing:0.08em;color:#857A6C;margin-bottom:4px;">관계</div><ul style="margin:0 0 0 16px;padding:0;font-size:0.9em;">${relationRows.join('')}</ul></div>`
    : '';
  return `${CHARS_BLOCK_START}<div data-sj-block="characters" style="border:1px solid #EAE0CE;background:#FDF9F0;border-radius:10px;padding:12px 14px;margin:14px 0;"><div style="font-size:0.78em;letter-spacing:0.1em;color:#857A6C;margin-bottom:8px;">등장인물 정리 · ${people.length}명</div>${rows}${relationHtml}</div>${CHARS_BLOCK_END}`;
};

const buildSketchHtml = (dataUrl?: string | null): string => {
  const src = String(dataUrl || '').trim();
  if (!src) return '';
  return `${SKETCH_BLOCK_START}<div data-sj-block="sketch" style="border:1px solid #EAE0CE;background:#FFFFFF;border-radius:10px;padding:10px 12px;margin:14px 0;"><div style="font-size:0.78em;letter-spacing:0.1em;color:#857A6C;margin-bottom:6px;">스케치 메모</div><img src="${src}" alt="스케치 메모" style="display:block;width:100%;max-width:100%;border-radius:6px;" /></div>${SKETCH_BLOCK_END}`;
};

// 같은 블록이 이미 있으면 새 내용으로 바꾸고, 없으면 노트 끝에 붙인다 (중복 합본 방지)
const mergeBlockIntoNote = (noteHtml: string, start: string, end: string, blockHtml: string): string => {
  const current = String(noteHtml || '');
  if (!blockHtml) return current;
  const startAt = current.indexOf(start);
  const endAt = current.indexOf(end);
  if (startAt >= 0 && endAt > startAt) {
    return `${current.slice(0, startAt)}${blockHtml}${current.slice(endAt + end.length)}`;
  }
  return `${current}${current ? '<br>' : ''}${blockHtml}`;
};

// '읽을 책' 전용 선택지
const READ_SOURCE_OPTIONS = ['밀리의 서재', '도서관', '소장', '리디북스', '교보문고', '직접 입력'];
const READ_FORMAT_OPTIONS = ['이북', '오디오북', '종이책'];
const CUSTOM_SOURCE_LABEL = '직접 입력';

// '읽을 책' 메모 — 왜 이 책을 읽고 싶었는지 한두 줄 (선택 입력)
const WISH_MEMO_MAX = 200;
const wishMemoOf = (book: any): string => String(book?.wishMemo || '');

// 서재 주인(지산) 본인 계정 — 이 계정에서만 '지산' 기본값을 쓰고, 다른 계정·게스트에는 절대 노출하지 않는다
// 공개 저장소·빌드 산출물에 주소가 평문으로 남지 않도록, 솔트를 붙인 SHA-256 해시끼리만 비교한다.
const OWNER_HASH_SALT = 'jisan-s-book-owner:';
const OWNER_EMAIL_HASH = '0b7e79fea5644584735abe919ad00186ae20dcff892f2e2e7c03e007fa06e515';
const OWNER_NICKNAME = '지산';
const NEUTRAL_NICKNAME = '당신';

// 문자열 → SHA-256 16진수 (브라우저 내장 Web Crypto)
const sha256Hex = async (text: string): Promise<string> => {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
};

// 이메일 → 서재 주인 여부 (해시 비교 · 해시를 못 구하면 주인이 아닌 것으로 안전하게 처리)
const isOwnerEmail = async (email?: string | null): Promise<boolean> => {
  const normalized = String(email || '').trim().toLowerCase();
  if (!normalized) return false;
  try {
    if (!crypto?.subtle) return false;
    return (await sha256Hex(OWNER_HASH_SALT + normalized)) === OWNER_EMAIL_HASH;
  } catch {
    return false;
  }
};

// 닉네임 → AI 호칭 ('당신'은 그대로, 이름에는 '님'을 붙인다)
const honorificName = (nickname: string): string => {
  const value = (nickname || '').trim() || NEUTRAL_NICKNAME;
  if (value === NEUTRAL_NICKNAME || value.endsWith('님')) return value;
  return `${value}님`;
};

// 읽을 책 '어디서/어떻게' 값 정규화
// • 예전 저장값(단일 문자열 '밀리의 서재', 쉼표 문자열 '도서관, 소장')과 새 저장값(string[])을 모두 string[]로 통일
const normalizeMultiValue = (value: any): string[] => {
  if (value === null || value === undefined) return [];
  const raw: any[] = Array.isArray(value) ? value : [value];
  const out: string[] = [];
  raw.forEach(item => {
    if (item === null || item === undefined) return;
    String(item).split(',').forEach(part => {
      const v = part.trim();
      if (v && !out.includes(v)) out.push(v);
    });
  });
  return out;
};

const readSourceList = (book: any): string[] => normalizeMultiValue(book?.readSource);
const readFormatList = (book: any): string[] => normalizeMultiValue(book?.readFormat);

// 화면 선택값 + 직접 입력값을 실제 저장용 배열로 (직접 입력 글자도 다른 선택지와 함께 유지)
const composeMultiValue = (selected: string[], custom: string): string[] => {
  const out = selected.filter(v => v !== CUSTOM_SOURCE_LABEL);
  const customValue = (custom || '').trim();
  if (selected.includes(CUSTOM_SOURCE_LABEL) && customValue && !out.includes(customValue)) {
    out.push(customValue);
  }
  return out;
};

// 저장된 배열을 편집 화면용 선택값 + 직접 입력값으로 되돌리기
const splitMultiValue = (values: string[], options: string[]): { selected: string[]; custom: string } => {
  const known = values.filter(v => options.includes(v) && v !== CUSTOM_SOURCE_LABEL);
  const customs = values.filter(v => !options.includes(v));
  return {
    selected: customs.length > 0 ? [...known, CUSTOM_SOURCE_LABEL] : known,
    custom: customs.join(', ')
  };
};

// 알라딘 도서 검색 Netlify Function (배포 전이거나 오류면 Google Books로 폴백)
const ALADIN_FUNCTION = '/.netlify/functions/book-search';
// GitHub Pages 처럼 Netlify Function이 없는 호스팅에서는 같은 함수를 Netlify 사이트에서 부른다(함수는 CORS 허용).
const ALADIN_FUNCTION_REMOTE = 'https://jisansbn.netlify.app/.netlify/functions/book-search';

const readJsonIfPossible = async (res: Response) => {
  const type = res.headers.get('content-type') || '';
  // 함수가 없으면 Vite/Netlify가 index.html을 200으로 돌려주므로 JSON일 때만 읽는다.
  if (!type.includes('json')) return null;
  try { return await res.json(); } catch { return null; }
};

// 같은 사이트 → Netlify 사이트 순으로 함수를 부르고, JSON을 받은 쪽을 쓴다.
const fetchAladinJson = async (params: string, signal: AbortSignal): Promise<any | null> => {
  for (const endpoint of [ALADIN_FUNCTION, ALADIN_FUNCTION_REMOTE]) {
    try {
      const res = await fetch(`${endpoint}?${params}`, { signal });
      const data = res.ok ? await readJsonIfPossible(res) : null;
      if (data) return data;
    } catch {
      if (signal.aborted) return null;
    }
  }
  return null;
};

const fetchAladinSearch = async (query: string): Promise<any[]> => {
  if (!query.trim()) return [];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const data = await fetchAladinJson(`q=${encodeURIComponent(query.trim())}`, controller.signal);
    if (!data?.ok || !Array.isArray(data.books)) return [];
    return data.books
      .filter((b: any) => b && b.itemId && b.title)
      .map((b: any) => ({
        id: `aladin_${b.itemId}`,
        itemId: String(b.itemId),
        isbn: '',
        title: b.title,
        authors: b.authors || '저자 미상',
        publisher: b.publisher || '',
        pubDate: b.pubDate || '',
        thumbnail: b.thumbnail || null,
        pageCount: null,
        source: 'aladin'
      }));
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
};

// 알라딘 상품 상세에서 실제 쪽수 · ISBN 조회
const fetchAladinDetail = async (itemId: string): Promise<{ pageCount: number | null; isbn: string | null } | null> => {
  if (!itemId) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const data = await fetchAladinJson(`itemId=${encodeURIComponent(itemId)}`, controller.signal);
    if (!data?.ok) return null;
    const pageCount = Number(data.pageCount);
    return {
      pageCount: Number.isFinite(pageCount) && pageCount > 0 ? pageCount : null,
      isbn: data.isbn ? String(data.isbn) : null
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

// Gemini 모델 우선순위 (1순위: 가장 빠르고 저렴한 Flash-Lite → 미지원 시 Flash로 1회 폴백)
const GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash'];

// Gemini API 호출 공통 함수 (텍스트 및 멀티모달 비전 지원)
// · 신형 'AQ.' 키도 인식되도록 쿼리 파라미터(?key=) 대신 x-goog-api-key 헤더로 인증합니다.
const callGeminiAPI = async (prompt: string, apiKey: string, imageBase64: string | null = null, history: any[] = []) => {
  const trimmedKey = (apiKey || '').trim();
  if (!trimmedKey) return null;

  let contents: any[] = [];
  if (history && history.length > 0) {
    // 같은 역할이 연달아 오면 한 턴으로 합쳐 API가 거절하지 않게 한다
    const folded: any[] = [];
    history.forEach(msg => {
      const role = msg?.role === 'user' ? 'user' : 'model';
      const text = String(msg?.content || '');
      if (!text.trim()) return;
      const last = folded[folded.length - 1];
      if (last && last.role === role) last.parts.push({ text });
      else folded.push({ role, parts: [{ text }] });
    });
    // 대화가 모델 인사로 시작해도 첫 턴은 사용자로 맞춰 준다
    if (folded.length > 0 && folded[0].role === 'model') {
      folded.unshift({ role: 'user', parts: [{ text: '안녕하세요' }] });
    }
    contents = folded;
    contents.push({ role: 'user', parts: [{ text: prompt }] });
  } else if (imageBase64) {
    const base64Data = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
    contents = [{
      role: 'user',
      parts: [
        { text: prompt },
        { inlineData: { mimeType: 'image/jpeg', data: base64Data } }
      ]
    }];
  } else {
    contents = [{ parts: [{ text: prompt }] }];
  }

  for (let i = 0; i < GEMINI_MODELS.length; i++) {
    const model = GEMINI_MODELS[i];
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': trimmedKey
        },
        body: JSON.stringify({
          contents,
          // 답변이 중간에 잘리지 않도록 출력 토큰을 넉넉히 둔다
          generationConfig: {
            maxOutputTokens: 2048,
            temperature: 0.9,
            topP: 0.95
          }
        })
      });
      if (response.ok) {
        const result = await response.json();
        const candidate = result.candidates?.[0];
        // 여러 파트로 나뉘어 오는 응답도 빠짐없이 이어 붙인다
        const parts = candidate?.content?.parts;
        const text = Array.isArray(parts)
          ? parts.map((part: any) => (typeof part?.text === 'string' ? part.text : '')).join('')
          : '';
        if (candidate?.finishReason === 'MAX_TOKENS' && text && !/[.!?…요다]$/.test(text.trim())) {
          return `${text.trim()} …`;
        }
        return text;
      }
      // 404(모델 없음) · 400(모델 미지원/잘못된 모델명)이면 다음 모델로 1회 폴백
      if ((response.status === 404 || response.status === 400) && i < GEMINI_MODELS.length - 1) {
        console.warn(`Gemini model '${model}' unavailable (${response.status}), falling back to '${GEMINI_MODELS[i + 1]}'`);
        continue;
      }
      console.error(`Gemini API Error (${model}):`, response.status, response.statusText);
      return null;
    } catch (e) {
      console.error(`Gemini API Error (${model}):`, e);
      return null;
    }
  }
  return null;
};

// 도서 실제 쪽수 조회 (1단계: 구글 북스 -> 2단계: Gemini 지식 베이스 폴백 -> 기본 280)
const fetchAccuratePageCount = async (title: string, authors: string, apiKey: string): Promise<number> => {
  try {
    const cleanTitle = title.replace(/\[.*?\]|\(.*?\)|[:,-].*/g, '').trim();
    const query = `${cleanTitle} ${authors || ''}`.trim();
    const res = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=5&langRestrict=ko`);
    const data = await res.json();
    if (data.items && data.items.length > 0) {
      for (const item of data.items) {
        const pages = item.volumeInfo?.pageCount;
        if (pages && pages > 20) return pages;
      }
    }
  } catch (e) {
    console.warn("Google Books page query failed, trying Gemini fallback:", e);
  }

  // 2단계: Gemini가 있을 경우 정확한 한국 단행본 페이지 수 질문
  if (apiKey) {
    try {
      const prompt = `도서 '${title}' (저자: ${authors || '미상'})의 한국어 정식 출판 단행본 총 페이지 수(쪽수)를 숫자만 한 줄로 알려줘. 부가 설명 없이 오직 숫자만 출력해. (예: 320)`;
      const res = await callGeminiAPI(prompt, apiKey);
      if (res) {
        const num = parseInt(res.replace(/[^0-9]/g, ''), 10);
        if (num && num > 20 && num < 2000) return num;
      }
    } catch {}
  }

  return 280; // 기본 평균 단행본 쪽수
};

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [books, setBooks] = useState<any[]>([]);
  const [currentTab, setCurrentTab] = useState<'tower' | 'desk' | 'wishlist' | 'search' | 'addForm' | 'detail' | 'record' | 'settings'>('tower');
  const [selectedBook, setSelectedBook] = useState<any>(null);
  // 책 등록 폼에서 처음 선택될 상태 ('읽을 책' 탭에서 들어오면 wishlist)
  const [addIntent, setAddIntent] = useState<'finished' | 'reading' | 'wishlist'>('reading');

  const [apiKey, setApiKey] = useState(localStorage.getItem('gemini_api_key') || '');
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [authBusy, setAuthBusy] = useState<null | 'google' | 'anon' | 'link' | 'signout'>(null);
  const [authNotice, setAuthNotice] = useState<{ tone: 'error' | 'info'; text: string } | null>(null);
  const [ownerName, setOwnerName] = useState<string>('');
  const [accountOpen, setAccountOpen] = useState(false);
  // 책등 표시 방식 — 그래픽(기본) / 실사(책등 사진이 있는 책만 실사로) · 이 기기에 기억
  const [spineMode, setSpineMode] = useState<'graphic' | 'real'>(() => {
    try { return localStorage.getItem('spine_mode') === 'real' ? 'real' : 'graphic'; } catch { return 'graphic'; }
  });
  // 서재 주인 여부 — 이메일 해시 비교로 판별(비동기)하므로 상태로 들고 있는다
  const [isLibraryOwner, setIsLibraryOwner] = useState(false);

  // 로그인 상태 구독 (자동 익명 로그인 없이, 첫 화면에서 사용자가 선택)
  // 주인 여부 판별까지 마친 뒤 로딩을 풀어 '당신의 서재'가 잠깐 스쳐 보이는 일을 막는다
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      const owner = await isOwnerEmail(currentUser && !currentUser.isAnonymous ? currentUser.email : null);
      setUser(currentUser);
      setIsLibraryOwner(owner);
      setIsLoadingAuth(false);
      if (!currentUser) setAccountOpen(false);
    });
    return () => unsubscribe();
  }, []);

  // 도서 목록 실시간 동기화
  useEffect(() => {
    if (!user) return;
    const booksRef = collection(db, 'users', user.uid, 'books');
    const unsubscribeBooks = onSnapshot(booksRef, (snapshot) => {
      const list: any[] = [];
      snapshot.forEach(d => list.push({ ...d.data(), id: d.id }));
      setBooks(list);
    });

    const fetchKeys = async () => {
      // 서재 주인 이름은 계정(uid)별로 이 기기에 캐시
      const nameKey = `library_owner_name:${user.uid}`;
      const localName = localStorage.getItem(nameKey) || '';
      setOwnerName(localName);
      try {
        const keysDoc = await getDoc(doc(db, 'users', user.uid, 'settings', 'keys'));
        const data = keysDoc.exists() ? keysDoc.data() : null;
        if (data) {
          if (data.gemini && !localStorage.getItem('gemini_api_key')) {
            setApiKey(data.gemini);
            localStorage.setItem('gemini_api_key', data.gemini);
          }
        }
        // 다른 기기에서 정해 둔 서재 주인 이름이 있으면 이 기기에도 반영
        const remoteName = (data && data.libraryOwnerName) || '';
        if (remoteName) {
          localStorage.setItem(nameKey, remoteName);
          setOwnerName(remoteName);
        } else if (localName) {
          // 이 기기에만 정해 둔 이름이 아직 서버에 없으면 올려서 기기 간 동기화
          await setDoc(doc(db, 'users', user.uid, 'settings', 'keys'), { libraryOwnerName: localName }, { merge: true });
        }
      } catch {}
    };
    fetchKeys();

    return () => unsubscribeBooks();
  }, [user]);

  // Gemini 키만 저장 (기존 문서의 다른 필드는 merge로 그대로 보존)
  const saveKeys = async (gemini: string) => {
    const trimmedKey = (gemini || '').trim();
    localStorage.setItem('gemini_api_key', trimmedKey);
    setApiKey(trimmedKey);
    if (user) {
      await setDoc(doc(db, 'users', user.uid, 'settings', 'keys'), { gemini: trimmedKey }, { merge: true });
    }
  };

  // 서재 주인 이름 저장 → 상단에는 "{이름}의 서재"로 표시 (localStorage + Firestore settings/keys)
  const saveOwnerName = async (name: string) => {
    const trimmed = name.trim();
    setOwnerName(trimmed);
    if (user) {
      const nameKey = `library_owner_name:${user.uid}`;
      if (trimmed) localStorage.setItem(nameKey, trimmed);
      else localStorage.removeItem(nameKey);
      try {
        await setDoc(doc(db, 'users', user.uid, 'settings', 'keys'), { libraryOwnerName: trimmed }, { merge: true });
      } catch {}
    }
  };

  // 인증 오류를 사용자가 이해할 수 있는 안내 문장으로
  const describeAuthError = (err: any, mode: 'google' | 'link' = 'google') => {
    const code = err?.code || '';
    const fallback = mode === 'link'
      ? `Google 계정 연결에 실패했어요. (${code || '알 수 없는 오류'}) 잠시 후 다시 시도해 주세요.`
      : `Google 로그인에 실패했어요. (${code || '알 수 없는 오류'}) 잠시 후 다시 시도해 주세요.`;
    switch (code) {
      case 'auth/popup-blocked':
      case 'auth/operation-not-supported-in-this-environment':
        return '브라우저가 로그인 창을 차단했어요. 주소창 옆의 팝업 차단을 허용한 뒤 다시 시도해 주세요.';
      case 'auth/popup-closed-by-user':
      case 'auth/cancelled-popup-request':
        return '로그인 창이 닫혀 시작하지 못했어요. 다시 시도해 주세요.';
      case 'auth/unauthorized-domain':
        return '지금 주소는 Google 로그인이 허용되지 않은 도메인이에요. Firebase 콘솔의 승인된 도메인에 현재 사이트 주소를 추가해 주세요.';
      case 'auth/operation-not-allowed':
        return 'Firebase 콘솔에서 Google 로그인을 사용 설정한 뒤 다시 시도해 주세요.';
      case 'auth/network-request-failed':
        return '네트워크 연결이 불안정해요. 연결을 확인한 뒤 다시 시도해 주세요.';
      case 'auth/too-many-requests':
        return '시도가 너무 많았어요. 잠시 후 다시 시도해 주세요.';
      case 'auth/provider-already-linked':
        return '이미 Google 계정이 연결되어 있어요.';
      default:
        return fallback;
    }
  };

  // Google 계정으로 시작 (로그인 안 된 상태)
  const handleGoogleSignIn = async () => {
    if (authBusy) return;
    setAuthBusy('google');
    setAuthNotice(null);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      setAuthNotice({
        tone: err?.code === 'auth/popup-closed-by-user' ? 'info' : 'error',
        text: describeAuthError(err, 'google'),
      });
    } finally {
      setAuthBusy(null);
    }
  };

  // 로그인 없이 이 기기에서만 체험
  const handleAnonymousStart = async () => {
    if (authBusy) return;
    setAuthBusy('anon');
    setAuthNotice(null);
    try {
      await signInAnonymously(auth);
    } catch (err: any) {
      setAuthNotice({
        tone: 'error',
        text: err?.code === 'auth/operation-not-allowed'
          ? '이 앱에는 아직 익명 체험이 켜져 있지 않아요. Google 계정으로 시작해 주세요.'
          : '이 기기 체험을 시작하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });
    } finally {
      setAuthBusy(null);
    }
  };

  // 익명 체험 기록을 Google 계정으로 승계 (이미 서재가 있으면 그 서재로 접속)
  const handleLinkGoogle = async () => {
    if (authBusy || !user || !user.isAnonymous) return;
    setAuthBusy('link');
    setAuthNotice(null);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      await linkWithPopup(user, provider);
      setAccountOpen(false);
      setAuthNotice({ tone: 'info', text: 'Google 계정을 연결했어요. 이제 폰·아이패드·노트북에서 같은 서재를 볼 수 있어요.' });
    } catch (err: any) {
      setAccountOpen(false);
      const code = err?.code || '';
      if (code === 'auth/credential-already-in-use' || code === 'auth/email-already-in-use') {
        // 이미 이 Google 계정으로 만든 서재가 있는 경우 → 기존 서재로 로그인
        const credential = GoogleAuthProvider.credentialFromError(err);
        if (credential) {
          try {
            await signInWithCredential(auth, credential);
            setAccountOpen(false);
            setAuthNotice({ tone: 'info', text: '이 Google 계정으로 만든 서재가 이미 있어 그 서재로 접속했어요. 이 기기의 체험 기록은 그 서재로 합쳐지지 않아요.' });
            return;
          } catch {
            try {
              await signOut(auth);
              await signInWithPopup(auth, provider);
              setAccountOpen(false);
              setAuthNotice({ tone: 'info', text: '이 Google 계정으로 만든 서재로 접속했어요.' });
            } catch (popupErr: any) {
              setAuthNotice({ tone: 'error', text: describeAuthError(popupErr, 'link') });
            }
            return;
          }
        }
        setAuthNotice({ tone: 'error', text: '이미 이 Google 계정으로 만든 서재가 있어요. 로그인 창이 닫히면 다시 시도해 주세요.' });
        return;
      }
      setAuthNotice({
        tone: code === 'auth/popup-closed-by-user' ? 'info' : 'error',
        text: describeAuthError(err, 'link'),
      });
    } finally {
      setAuthBusy(null);
    }
  };

  // 로그아웃 시 이 기기에 남는 개인 설정(Gemini 키·서재 이름)을 함께 지운다 — 공용 기기 잔류 방지
  const clearLocalUserSettings = () => {
    try {
      const targets: string[] = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (!key) continue;
        if (key === 'gemini_api_key' || key === 'library_owner_name' || key.startsWith('library_owner_name:')) {
          targets.push(key);
        }
      }
      targets.forEach(key => localStorage.removeItem(key));
    } catch (e) {
      console.warn('로컬 설정을 정리하지 못했습니다.', e);
    }
    setApiKey('');
    setOwnerName('');
  };

  const handleSignOut = async () => {
    if (authBusy) return;
    setAuthBusy('signout');
    setAuthNotice(null);
    try {
      await signOut(auth);
      clearLocalUserSettings();
      setAccountOpen(false);
    } catch {
      setAccountOpen(false);
      setAuthNotice({ tone: 'error', text: '로그아웃하지 못했어요. 잠시 후 다시 시도해 주세요.' });
    } finally {
      setAuthBusy(null);
    }
  };

  // 로그인 상태 · 닉네임(서재 이름) 파생값
  const isGoogleUser = !!user && !user.isAnonymous;
  // 지산 님 본인 계정에서만 '지산' 기본값, 그 외 계정·게스트는 대명사 '당신'
  const isOwnerAccount = !!(isGoogleUser && isLibraryOwner);
  const defaultOwnerName = isOwnerAccount ? OWNER_NICKNAME : NEUTRAL_NICKNAME;
  const displayNickname = ownerName.trim() || defaultOwnerName;
  const shelfTitle = `${displayNickname}의 서재`;
  // 책탑 아래 나무 선반 각인 — 본인 외 계정에는 '지산'을 새기지 않는다
  const shelfPlate = isOwnerAccount
    ? "JISAN'S BOOKSHELF"
    : (ownerName.trim() ? `${displayNickname}의 책장` : 'YOUR BOOKSHELF');

  // 브라우저 탭 이름도 서재 이름('{이름}의 서재')과 항상 같게 유지
  useEffect(() => {
    document.title = shelfTitle;
  }, [shelfTitle]);

  const accountLabel = isGoogleUser
    ? (user?.displayName || (user?.email ? String(user.email).split('@')[0] : 'Google 계정'))
    : '게스트';
  const accountInitial = (isGoogleUser ? (user?.displayName || user?.email || 'G') : 'G').trim().charAt(0).toUpperCase();

  const handleBookAddComplete = (newBook: any) => {
    setSelectedBook(newBook);
    setCurrentTab(
      newBook.status === 'reading' ? 'desk'
        : newBook.status === 'wishlist' ? 'wishlist'
          : 'tower'
    );
  };

  // 서재 전체에 잠깐 떴다 사라지는 안내 (완독 합본 안내 등)
  const [appToast, setAppToast] = useState('');
  const appToastTimer = useRef<any>(null);
  const notifyApp = (message: string) => {
    setAppToast(message);
    if (appToastTimer.current) clearTimeout(appToastTimer.current);
    appToastTimer.current = setTimeout(() => setAppToast(''), 2800);
  };

  // '책등' 전환 — 기본은 그래픽, 누르면 실사 책등 사진이 있는 책만 실사로 보인다
  const toggleSpineMode = () => {
    setSpineMode(prev => {
      const next = prev === 'graphic' ? 'real' : 'graphic';
      try { localStorage.setItem('spine_mode', next); } catch { /* 기억 못 해도 이번 화면에는 적용 */ }
      return next;
    });
  };

  // 검색 결과 선택 → 알라딘 상세로 실제 쪽수·ISBN 확인 → 등록 폼
  const handleSelectForAdd = async (picked: any) => {
    let next = { ...picked };
    if (picked?.itemId) {
      const detail = await fetchAladinDetail(String(picked.itemId));
      if (detail) {
        if (detail.pageCount) next.pageCount = detail.pageCount;
        if (detail.isbn) next.isbn = detail.isbn;
      }
    }
    if (!next.pageCount) {
      next.pageCount = await fetchAccuratePageCount(next.title, next.authors, apiKey);
    }
    setSelectedBook(next);
    setCurrentTab('addForm');
  };

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FDF9F0] text-[#55715E]">
        <Loader2 className="animate-spin mb-3 w-9 h-9" />
        <p className="tracking-[0.2em] text-xs text-[#857A6C]">서재로 들어가는 중</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDF9F0] text-[#2A2520] pb-10">
      <style>{`
        @import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css');

        :root, html { font-size: 16px; color-scheme: light; background: #FDF9F0; }
        :root { --ink: ${INK}; --sage: ${SAGE}; --oak: ${OAK}; }
        :root, html, body, #root, button, input, textarea, select {
          font-family: 'Pretendard', 'Pretendard Variable', -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', sans-serif;
        }
        h1, h2, h3, h4 { font-weight: 600; letter-spacing: -0.01em; margin: 0; color: ${INK}; }

        /* 자연스러운 오크 선반 */
        .wood-shelf {
          background: linear-gradient(180deg, #F3E8D5 0%, #E5D6BD 60%, #D9C5A6 100%);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 2px 6px rgba(123, 94, 67, 0.12);
        }

        /* 책등 입체감 */
        .book-spine {
          position: relative;
          box-shadow: 0 1px 2px rgba(42, 37, 32, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.2), inset 0 -1px 0 rgba(0, 0, 0, 0.1);
          border-radius: 3px 5px 5px 3px;
          transition: transform 0.18s ease, box-shadow 0.18s ease;
        }
        .book-spine:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 14px rgba(42, 37, 32, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.2);
        }
        .book-spine::before {
          content: '';
          position: absolute;
          left: 11px;
          top: 0;
          bottom: 0;
          width: 1px;
          background: rgba(0, 0, 0, 0.12);
          box-shadow: 1px 0 0 rgba(255, 255, 255, 0.2);
        }

        /* 3안 다이어리 페이퍼 — 바닐라 종이 위 은은한 모눈 결 */
        body {
          margin: 0;
          background-color: #FDF9F0;
          background-image: radial-gradient(rgba(123, 94, 67, 0.05) 1px, transparent 1px);
          background-size: 18px 18px;
          background-attachment: fixed;
        }
        #root { width: 100%; max-width: 100%; margin: 0; text-align: left; border: none; display: block; min-height: 100vh; }
        body { -webkit-font-smoothing: antialiased; font-feature-settings: 'tnum' on; }

        /* 책등 실사 모드 — 사진 위 글씨가 묻히지 않게 얇은 그림자 */
        .spine-photo-text { text-shadow: 0 1px 2px rgba(42, 37, 32, 0.55), 0 0 8px rgba(42, 37, 32, 0.35); }

        /* 스케치 캔버스 — 아이패드·터치에서도 획이 끊기지 않게 */
        .sketch-canvas { touch-action: none; -webkit-user-select: none; user-select: none; cursor: crosshair; }

        .editor-placeholder:empty::before {
          content: attr(data-placeholder);
          color: #A79C8C;
          pointer-events: none;
        }
        .editor-body:focus { outline: none; }

        /* 얇은 스크롤바 */
        .soft-scroll::-webkit-scrollbar { width: 6px; }
        .soft-scroll::-webkit-scrollbar-thumb { background: #DED4C3; border-radius: 999px; }
        .soft-scroll::-webkit-scrollbar-track { background: transparent; }

        /* 읽을 책 메모 미리보기 — 카드에서는 두세 줄까지만 보이고 나머지는 말아둔다 */
        .memo-clamp { display: -webkit-box; -webkit-box-orient: vertical; overflow: hidden; }
        .memo-clamp-2 { -webkit-line-clamp: 2; }
        .memo-clamp-3 { -webkit-line-clamp: 3; }
      `}</style>

      {!user && (
        <WelcomeView
          onGoogle={handleGoogleSignIn}
          onAnonymous={handleAnonymousStart}
          busy={authBusy}
          notice={authNotice}
          onDismissNotice={() => setAuthNotice(null)}
        />
      )}

      {user && (
      <>
      {/* 상단 헤더 · 탭 메뉴 */}
      <header className="sticky top-0 z-30 bg-[#FDF9F0]/92 backdrop-blur-md border-b border-[#EAE0CE]">
        <div className="max-w-5xl mx-auto px-4 pt-3 pb-2">
          {/* 1행: 브랜드 · 액션 */}
          <div className="flex items-center justify-between gap-3">
            <div
              onClick={() => setCurrentTab('tower')}
              className="flex items-center gap-3 cursor-pointer group min-w-0"
            >
              <div className="w-9 h-9 rounded-xl bg-[#FCF5E4] flex items-center justify-center border border-[#EADFC9] flex-shrink-0 overflow-hidden shadow-[0_1px_3px_rgba(123,94,67,0.10)]">
                <img src={APP_LOGO} alt="서재 로고" className="w-[30px] h-[30px] object-contain select-none" draggable={false} />
              </div>
              <div className="min-w-0">
                <h1 className="text-[17px] md:text-lg font-semibold tracking-tight text-[#2A2520] flex items-center gap-2 min-w-0">
                  <span className="truncate min-w-0">{shelfTitle}</span>
                  <span className="hidden sm:inline-flex flex-shrink-0 text-[9px] font-medium tracking-[0.16em] px-1.5 py-0.5 rounded-md bg-[#F5EFE2] text-[#857A6C] border border-[#EAE0CE]">ARCHIVE</span>
                </h1>
                <p className="text-[10px] text-[#9C9284] tracking-[0.14em] mt-0.5">READING LOG</p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              {/* 계정 · 동기화 상태 */}
              <div className="relative">
                <button
                  onClick={() => setAccountOpen(v => !v)}
                  className={`flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full border transition-colors cursor-pointer ${accountOpen ? 'bg-[#EBF1E6] border-[#D8E2D3]' : 'bg-white border-[#EAE0CE] hover:bg-[#F7F2E6]'}`}
                  title={isGoogleUser ? `${accountLabel} · ${user?.email || ''}` : 'Google 계정 연결하기'}
                >
                  {isGoogleUser ? (
                    <span className="w-6 h-6 rounded-full bg-[#55715E] text-white text-[10px] font-semibold flex items-center justify-center flex-shrink-0">
                      {accountInitial}
                    </span>
                  ) : (
                    <span className="w-6 h-6 rounded-full bg-[#FAF5EE] border border-[#E7D8C2] text-[#7B5E43] flex items-center justify-center flex-shrink-0">
                      <Link2 className="w-3 h-3" />
                    </span>
                  )}
                  <span className="sm:hidden text-[10.5px] font-medium text-[#6B6157]">
                    {isGoogleUser ? '' : '연결'}
                  </span>
                  <span className="hidden sm:inline text-[10.5px] font-medium text-[#6B6157] max-w-[92px] truncate">
                    {isGoogleUser ? accountLabel : 'Google 연결'}
                  </span>
                </button>

                {accountOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setAccountOpen(false)} />
                    <div className="absolute right-0 top-full mt-2 w-[276px] z-40 bg-white border border-[#EAE0CE] rounded-2xl shadow-[0_22px_48px_-22px_rgba(30,35,32,0.42)] p-4 text-left">
                      {isGoogleUser ? (
                        <>
                          <p className="text-[9px] tracking-[0.22em] text-[#9C9284]">SIGNED IN</p>
                          <p className="mt-1.5 text-[13px] font-semibold text-[#2A2520] truncate">{user?.displayName || 'Google 계정'}</p>
                          <p className="text-[11px] text-[#857A6C] truncate mt-0.5">{user?.email}</p>
                          <div className="mt-3 flex items-center gap-1.5 text-[10px] text-[#55715E] bg-[#F1F5EC] border border-[#D8E2D3] rounded-lg px-2.5 py-1.5">
                            <Cloud className="w-3 h-3 flex-shrink-0" /> 폰·아이패드·노트북 실시간 동기화 중
                          </div>
                          <div className="mt-3 pt-3 border-t border-[#F1E9DB] space-y-0.5">
                            <button
                              onClick={() => { setAccountOpen(false); setCurrentTab('settings'); }}
                              className="w-full flex items-center gap-2 px-2 py-2 rounded-lg text-[11.5px] text-[#55715E] hover:bg-[#F7F2E6] cursor-pointer text-left"
                            >
                              <Settings className="w-3.5 h-3.5 flex-shrink-0" /> 닉네임 · 계정 설정
                            </button>
                            <button
                              onClick={handleSignOut}
                              disabled={authBusy === 'signout'}
                              className="w-full flex items-center gap-2 px-2 py-2 rounded-lg text-[11.5px] text-[#857A6C] hover:bg-[#F7F2E6] hover:text-[#8C4B3A] cursor-pointer disabled:opacity-50 text-left"
                            >
                              {authBusy === 'signout' ? <Loader2 className="w-3.5 h-3.5 animate-spin flex-shrink-0" /> : <LogOut className="w-3.5 h-3.5 flex-shrink-0" />}
                              로그아웃
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <p className="text-[9px] tracking-[0.22em] text-[#9C9284]">GUEST · 이 기기에서만</p>
                          <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#6B6157]">
                            로그인 없이 체험 중이에요. 지금 쌓은 서재를 그대로 Google 계정으로 옮기려면 계정을 연결하세요.
                          </p>
                          <button
                            onClick={handleLinkGoogle}
                            disabled={!!authBusy}
                            className="mt-3 w-full h-10 rounded-xl bg-[#55715E] hover:bg-[#48624F] text-white text-[11.5px] font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                          >
                            {authBusy === 'link' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <GoogleMark className="w-3.5 h-3.5" />}
                            Google 계정 연결하기
                          </button>
                          <p className="mt-2 text-[9.5px] leading-relaxed text-[#9C9284]">연결하면 이 기기의 책과 기록이 그대로 이어집니다.</p>
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* '책등' 전환 — 3안 목업에서 트리 아이콘이 있던 자리 */}
              <button
                onClick={toggleSpineMode}
                aria-pressed={spineMode === 'real'}
                title={spineMode === 'real' ? '책등 실사 모드 — 다시 누르면 그래픽 책등' : '책등 그래픽 모드 — 누르면 실사 책등'}
                className={`flex items-center gap-1.5 h-8 pl-2 pr-2.5 rounded-full border text-[10.5px] font-semibold transition-all cursor-pointer ${spineMode === 'real'
                  ? 'bg-[#7B5E43] border-[#684D36] text-[#FDF9F0] shadow-[inset_0_2px_5px_rgba(46,30,16,0.5),inset_0_-1px_0_rgba(255,255,255,0.14)] translate-y-[0.5px]'
                  : 'bg-transparent border-[#CDBBA1] text-[#7B5E43] hover:bg-[#FCF5E4]'}`}
              >
                <HandSpineIcon className="w-[14px] h-[14px]" />
                <span className="tracking-tight">책등</span>
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full ${spineMode === 'real'
                    ? 'bg-[#E9C46A] shadow-[0_0_0_1px_rgba(233,196,106,0.45)]'
                    : 'bg-transparent border border-[#CDBBA1]'}`}
                />
              </button>

              <button
                onClick={() => setCurrentTab('settings')}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${currentTab === 'settings' ? 'bg-[#EBF1E6] text-[#55715E]' : 'text-[#857A6C] hover:bg-[#F5EFE2]'}`}
                title="설정"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 2행: 상단 탭 메뉴 (기존 하단바 자리) */}
          <div className="mt-2.5 flex items-stretch gap-2">
            <div className="flex-1 min-w-0 md:max-w-md grid grid-cols-4 gap-1 p-1 rounded-2xl bg-white border border-[#EAE0CE] shadow-[0_1px_2px_rgba(30,35,32,0.03)]">
              <TopTab
                icon={<HandShelfIcon />}
                label="내 서재"
                active={currentTab === 'tower'}
                onClick={() => setCurrentTab('tower')}
              />
              <TopTab
                icon={<HandOpenBookIcon />}
                label="내 책상"
                active={currentTab === 'desk'}
                badge={books.filter((b: any) => b.status === 'reading').length}
                onClick={() => setCurrentTab('desk')}
              />
              <TopTab
                icon={<HandBookmarkIcon />}
                label="읽을 책"
                active={currentTab === 'wishlist'}
                badge={books.filter((b: any) => b.status === 'wishlist').length}
                onClick={() => setCurrentTab('wishlist')}
              />
              <TopTab
                icon={<HandCalendarIcon />}
                label="독서통계"
                active={currentTab === 'record'}
                onClick={() => setCurrentTab('record')}
              />
            </div>
            <button
              onClick={() => { setAddIntent(currentTab === 'wishlist' ? 'wishlist' : 'reading'); setCurrentTab('search'); }}
              className={`flex-shrink-0 w-[52px] md:w-[58px] rounded-2xl flex flex-col items-center justify-center gap-1 text-white transition-all cursor-pointer shadow-[0_4px_12px_-6px_rgba(79,99,84,0.65)] active:scale-[0.97] ${currentTab === 'search' ? 'bg-[#48624F]' : 'bg-[#55715E] hover:bg-[#48624F]'}`}
              title="책 추가하기"
            >
              <Plus className="w-[17px] h-[17px] stroke-[2.4]" />
              <span className="text-[10px] font-semibold leading-none tracking-tight">추가</span>
            </button>
          </div>
        </div>
      </header>

      {/* 메인 영역 */}
      <main className="max-w-5xl mx-auto px-4 pt-5 pb-10">
        {authNotice && (
          <AuthNotice notice={authNotice} onDismiss={() => setAuthNotice(null)} className="mb-4" />
        )}
        {/* 서브 화면(검색·등록·상세) 상단의 서재로 돌아가기 — 헤더 제목이 가려지지 않도록 본문 최상단에 둔다 */}
        {(currentTab === 'search' || currentTab === 'addForm' || currentTab === 'detail') && (
          <div className="max-w-2xl mx-auto mb-3">
            <button
              onClick={() => setCurrentTab('tower')}
              className="text-[11px] text-[#55715E] bg-white hover:bg-[#F1F5EC] px-2.5 py-1.5 rounded-lg border border-[#EAE0CE] flex items-center gap-1 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> 서재로
            </button>
          </div>
        )}
        {currentTab === 'tower' && (
          <BookTowerView
            books={books}
            onSelect={(b: any) => { setSelectedBook(b); setCurrentTab('detail'); }}
            onAdd={() => { setAddIntent('reading'); setCurrentTab('search'); }}
            apiKey={apiKey}
            shelfPlate={shelfPlate}
            setTab={setCurrentTab}
            spineMode={spineMode}
          />
        )}
        {currentTab === 'desk' && (
          <DeskView
            books={books}
            onSelect={(b: any) => { setSelectedBook(b); setCurrentTab('detail'); }}
            user={user}
            setTab={setCurrentTab}
            onAdd={() => { setAddIntent('reading'); setCurrentTab('search'); }}
            notify={notifyApp}
          />
        )}
        {currentTab === 'wishlist' && (
          <WishlistView
            books={books}
            user={user}
            onSelect={(b: any) => { setSelectedBook(b); setCurrentTab('detail'); }}
            setTab={setCurrentTab}
            onAdd={() => { setAddIntent('wishlist'); setCurrentTab('search'); }}
          />
        )}
        {currentTab === 'search' && (
          <BookSearchView
            apiKey={apiKey}
            onSelectForAdd={handleSelectForAdd}
          />
        )}
        {currentTab === 'addForm' && (
          <BookAddFormView
            key={`${addIntent}_${selectedBook?.id || selectedBook?.title || 'add'}`}
            user={user}
            initialBook={selectedBook}
            defaultStatus={addIntent}
            onSaved={(book: any) => { setAddIntent('reading'); handleBookAddComplete(book); }}
          />
        )}
        {currentTab === 'detail' && selectedBook && (
          <BookDetailView
            key={selectedBook.id}
            user={user}
            book={selectedBook}
            apiKey={apiKey}
            nickname={displayNickname}
            onResumeReading={(resumed: any) => {
              // 상태가 'reading'으로 바뀐 책을 그대로 들고 '내 책상'으로 이동
              setSelectedBook((prev: any) => (prev ? { ...prev, ...resumed } : resumed));
              setCurrentTab('desk');
            }}
            onClose={() => setCurrentTab(
              selectedBook.status === 'reading' ? 'desk'
                : selectedBook.status === 'wishlist' ? 'wishlist'
                  : 'tower'
            )}
          />
        )}
        {currentTab === 'record' && (
          <RecordView
            books={books}
            onSelect={(b: any) => { setSelectedBook(b); setCurrentTab('detail'); }}
          />
        )}
        {currentTab === 'settings' && (
          <SettingsView
            apiKey={apiKey}
            saveKeys={saveKeys}
            user={user}
            isGoogleUser={isGoogleUser}
            accountLabel={accountLabel}
            accountInitial={accountInitial}
            ownerName={ownerName}
            defaultOwnerName={defaultOwnerName}
            shelfTitle={shelfTitle}
            saveOwnerName={saveOwnerName}
            onLinkGoogle={handleLinkGoogle}
            onSignOut={handleSignOut}
            authBusy={authBusy}
          />
        )}
      </main>

      {/* 서재 전체 안내 — 탭을 옮겨도 잠깐 떠 있다 사라진다 */}
      {appToast && (
        <div className="fixed left-1/2 -translate-x-1/2 bottom-6 z-50 pointer-events-none px-4 w-full max-w-md">
          <div className="mx-auto w-fit flex items-center gap-2 bg-[#2A2520]/93 text-[#FFFDF6] text-[11.5px] font-medium px-4 py-2.5 rounded-full shadow-lg backdrop-blur-sm">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#CBE0C4] flex-shrink-0" />
            {appToast}
          </div>
        </div>
      )}
      </>
      )}

    </div>
  );
}

// [0] 웰컴 · 로그인 화면 (아직 로그인하지 않았을 때)
const WelcomeView = ({ onGoogle, onAnonymous, busy, notice, onDismissNotice }: any) => (
  <div className="min-h-screen flex flex-col">
    <div className="flex-1 flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-[420px]">
        <div className="flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-2xl bg-[#FCF5E4] border border-[#EADFC9] flex items-center justify-center overflow-hidden shadow-[0_14px_32px_-20px_rgba(123,94,67,0.55)]">
            <img src={APP_LOGO} alt="서재 로고" className="w-[56px] h-[56px] object-contain select-none" draggable={false} />
          </div>
          <p className="mt-6 text-[9.5px] tracking-[0.34em] text-[#9C9284]">PRIVATE READING ARCHIVE</p>
          <h1 className="mt-2.5 text-[26px] tracking-tight text-[#2A2520]">나의 서재</h1>
          <p className="mt-3 text-[12.5px] leading-[1.85] text-[#6B6157]">
            한 권씩 쌓이는 나만의 서가.<br />
            읽는 중인 책과 형광펜 기록까지, 어디서든 이어서.
          </p>
        </div>

        <div className="mt-8 bg-white rounded-3xl border border-[#EAE0CE] p-6 shadow-[0_26px_54px_-32px_rgba(30,35,32,0.5)]">
          <button
            onClick={onGoogle}
            disabled={!!busy}
            className="w-full h-12 rounded-xl bg-[#55715E] hover:bg-[#48624F] text-white text-[13px] font-semibold flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60 active:scale-[0.995]"
          >
            {busy === 'google' ? <Loader2 className="w-4 h-4 animate-spin" /> : <GoogleMark className="w-[18px] h-[18px]" />}
            Google 계정으로 시작하기
          </button>
          <p className="mt-2.5 text-center text-[10.5px] text-[#9C9284] tracking-tight">폰 · 아이패드 · 노트북 실시간 동기화</p>

          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-[#EFECE5]" />
            <span className="text-[10px] text-[#B9BDB5]">또는</span>
            <span className="h-px flex-1 bg-[#EFECE5]" />
          </div>

          <button
            onClick={onAnonymous}
            disabled={!!busy}
            className="w-full h-10 rounded-xl border border-[#EAE0CE] bg-[#FFFCF4] hover:bg-[#F7F2E6] text-[11.5px] font-medium text-[#857A6C] hover:text-[#55715E] flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
          >
            {busy === 'anon' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
            로그인 없이 이 기기에서만 체험하기
          </button>
          <p className="mt-2 text-center text-[9.5px] leading-relaxed text-[#B0B4AC]">나중에 설정에서 Google 계정을 연결하면 체험 기록이 그대로 옮겨집니다.</p>
        </div>

        {notice && <AuthNotice notice={notice} onDismiss={onDismissNotice} className="mt-4" />}

        <div className="mt-8 rounded-2xl border border-[#EFECE5] bg-[#FFFCF4] px-5 py-4">
          <ul className="space-y-2.5">
            {[
              ['📚', '20단계 책탑 — 읽은 책이 높이가 됩니다'],
              ['✍️', '사진 한 장으로 형광펜 발췌 · 노트 정리'],
              ['🫖', 'Gemini와 나누는 독서 모임 대화'],
            ].map(([emoji, text]: any) => (
              <li key={text} className="flex items-start gap-2.5 text-[11px] text-[#6B6157] leading-relaxed">
                <span className="text-[12px] leading-none mt-[2px]">{emoji}</span>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
    <p className="pb-6 text-center text-[9.5px] text-[#B0B4AC] leading-relaxed">
      서재 기록은 내 Google 계정의 Firebase에만 저장됩니다.
    </p>
  </div>
);

// Google 로고 (브랜드 색상)
const GoogleMark = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

// 인증 안내 · 오류 배너
const AuthNotice = ({ notice, onDismiss, className = '' }: any) => {
  if (!notice) return null;
  const isError = notice.tone === 'error';
  return (
    <div className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-[11.5px] leading-relaxed ${isError ? 'bg-[#FBF3F1] border-[#EEDCD6] text-[#8C4B3A]' : 'bg-[#F1F5EC] border-[#D8E2D3] text-[#46604F]'} ${className}`}>
      {isError
        ? <AlertCircle className="w-3.5 h-3.5 mt-[1px] flex-shrink-0" />
        : <CheckCircle2 className="w-3.5 h-3.5 mt-[1px] flex-shrink-0" />}
      <p className="flex-1">{notice.text}</p>
      <button onClick={onDismiss} className="flex-shrink-0 opacity-60 hover:opacity-100 cursor-pointer" aria-label="안내 닫기">
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

// 상단 탭 메뉴 버튼
const TopTab = ({ icon, label, active, onClick, badge }: { icon: any, label: string, active: boolean, onClick: () => void, badge?: number }) => (
  <button
    onClick={onClick}
    className={`relative flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-xl transition-all cursor-pointer ${active
      ? 'bg-white text-[#C6604E] shadow-[inset_0_0_0_1.5px_rgba(198,96,78,0.45),0_1px_2px_rgba(123,94,67,0.06)]'
      : 'text-[#9C9182] hover:bg-[#F7F2E6] hover:text-[#6B6157]'}`}
  >
    <span className="relative leading-none">
      {icon}
      {badge && badge > 0 ? (
        <span className="absolute -top-1.5 -right-2 min-w-[14px] bg-[#C6604E] text-white text-[9px] font-semibold px-1 py-[1px] rounded-full leading-none text-center">
          {badge}
        </span>
      ) : null}
    </span>
    <span className={`text-[10.5px] leading-none tracking-tight whitespace-nowrap ${active ? 'font-semibold' : 'font-medium'}`}>{label}</span>
  </button>
);

// ── 손그림 아이콘 (미리캔버스·다이어리 감성 — 연필로 살짝 흔들며 그린 선) ──────
const handIconProps = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true
};

const HandShelfIcon = ({ className = 'w-[15px] h-[15px]' }: any) => (
  <svg viewBox="0 0 24 24" className={className} {...handIconProps}>
    <path d="M4.4 9.6c0-.4.3-.6.7-.6h3c.4 0 .7.2.7.6v9.2H4.4V9.6Z" />
    <path d="M9.5 7.7c0-.4.3-.6.7-.6h3.1c.4 0 .7.2.7.6v11.1H9.5V7.7Z" />
    <path d="M14.8 10c0-.4.3-.6.7-.6h3c.4 0 .7.2.7.6v8.8h-4.4V10Z" />
    <path d="M3.2 19.3c4.7-.6 9.5-.6 14.2-.2 1.2.1 2.4.2 3.6.4" strokeWidth={1.7} />
  </svg>
);

const HandOpenBookIcon = ({ className = 'w-[15px] h-[15px]' }: any) => (
  <svg viewBox="0 0 24 24" className={className} {...handIconProps}>
    <path d="M12 8c-1.8-1.1-3.9-1.5-6.1-1.3-.6.1-1 .5-1 1.1v8.7c0 .6.5 1 1.1.9 2.1-.2 4.2.2 6 1.2" />
    <path d="M12 8c1.8-1.1 3.9-1.5 6.1-1.3.6.1 1 .5 1 1.1v8.7c0 .6-.5 1-1.1.9-2.1-.2-4.2.2-6 1.2" />
    <path d="M12 8.1v10.5" strokeWidth={1.3} />
  </svg>
);

const HandBookmarkIcon = ({ className = 'w-[15px] h-[15px]' }: any) => (
  <svg viewBox="0 0 24 24" className={className} {...handIconProps}>
    <path d="M7.6 4.9h8.8c.4 0 .7.3.7.7v13.5l-5.1-3.3-5.1 3.3V5.6c0-.4.3-.7.7-.7Z" />
    <path d="M9.9 8.4c1.4-.2 2.8-.2 4.2 0" strokeWidth={1.2} />
  </svg>
);

const HandCalendarIcon = ({ className = 'w-[15px] h-[15px]' }: any) => (
  <svg viewBox="0 0 24 24" className={className} {...handIconProps}>
    <path d="M4.7 7.5c0-.7.5-1.2 1.2-1.2h12.2c.7 0 1.2.5 1.2 1.2v10.9c0 .7-.5 1.2-1.2 1.2H5.9c-.7 0-1.2-.5-1.2-1.2V7.5Z" />
    <path d="M5 10.5c4.5-.4 9.6-.4 14.1 0" strokeWidth={1.3} />
    <path d="M8.5 4.3v3.1M15.5 4.3v3.1" strokeWidth={1.4} />
    <path d="M8.6 13.7h.01M12 13.7h.01M15.4 13.7h.01" strokeWidth={2.1} />
  </svg>
);

const HandSpineIcon = ({ className = 'w-[15px] h-[15px]' }: any) => (
  <svg viewBox="0 0 24 24" className={className} {...handIconProps}>
    <path d="M4.8 7.7c0-.4.3-.7.7-.7h2.2c.4 0 .7.3.7.7v9.4H4.8V7.7Z" />
    <path d="M9.9 7.2l2.4-.6c.4-.1.7.1.8.5l2.1 9.1-2.9.7-2.4-9.7Z" />
    <path d="M16.1 8.4c.1-.4.4-.6.8-.5l1.8.5c.4.1.6.4.5.8l-1.7 7.8-2.5-.7 1.1-7.9Z" />
    <path d="M4.6 17.4c4.8-.5 9.6-.5 14.4 0" strokeWidth={1.6} />
  </svg>
);

const HandSprigIcon = ({ className = 'w-3 h-3' }: any) => (
  <svg viewBox="0 0 24 24" className={className} {...handIconProps}>
    <path d="M12 20.2c0-5 .1-9.4.4-13.8" />
    <path d="M12.4 9.6c-2.3-.2-4.1-1-5.4-2.4 2.1-.6 4.1-.2 5.7 1.2" />
    <path d="M12.4 13.4c2.3-.4 4.1-1.3 5.2-2.8-2.1-.5-4.1 0-5.6 1.5" />
  </svg>
);

// 선택 칩 (어디서 · 어떻게 읽을까요) — 여러 개 동시에 켜고 끌 수 있는 토글
const ChipGroup = ({ options, values, onToggle, ariaLabel }: { options: string[], values: string[], onToggle: (next: string) => void, ariaLabel?: string }) => (
  <div className="flex flex-wrap gap-1.5" role="group" aria-label={ariaLabel}>
    {options.map((option) => {
      const active = values.includes(option);
      return (
        <button
          key={option}
          type="button"
          aria-pressed={active}
          onClick={() => onToggle(option)}
          className={`px-3 py-1.5 rounded-full text-[11px] border transition-colors cursor-pointer ${active
            ? 'bg-[#55715E] border-[#55715E] text-white font-semibold'
            : 'bg-[#FFFCF4] border-[#EAE0CE] text-[#6B6157] font-medium hover:bg-[#F1F5EC]'}`}
        >
          {active && <span className="mr-1 text-[10px]">✓</span>}
          {option}
        </button>
      );
    })}
  </div>
);

// 날짜 값을 로컬 기준 'YYYY-MM-DD'(10자리)로 정규화 (UTC 변환으로 하루가 밀리는 것 방지)
const toLocalDateKey = (value: any): string => {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'string') {
    const m = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  }
  const d = value instanceof Date
    ? value
    : new Date(typeof value === 'number' ? value : Number(value) || String(value));
  if (isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const da = String(d.getDate()).padStart(2, '0');
  return `${y}-${mo}-${da}`;
};

// 오늘 날짜(로컬 KST 기준) — UTC로 변환하면 오전 9시 이전에 하루 전날이 되므로 toLocalDateKey를 쓴다
const todayLocalKey = (): string => toLocalDateKey(new Date());

// 별점은 0.5점 단위 — 저장·표시 전에 0~5 범위의 0.5 배수로 맞춘다
const normalizeRating = (value: any): number => {
  const n = Number(value);
  if (!isFinite(n)) return 0;
  return Math.round(Math.max(0, Math.min(5, n)) * 2) / 2;
};

// 4 → '4', 4.5 → '4.5'
const formatRatingValue = (value: any): string => {
  const n = normalizeRating(value);
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
};

// 화면용 별점 — 0.5점은 별을 반만 채워 보여준다
const StarRow = ({
  value,
  size = 13,
  className = '',
  emptyClassName = 'text-[#DED4C3]',
  fillClassName = 'text-[#7B5E43]'
}: any) => {
  const rating = normalizeRating(value);
  return (
    <span
      className={`inline-flex items-center gap-[1px] leading-none ${className}`}
      style={{ fontSize: `${size}px` }}
      role="img"
      aria-label={`별점 ${formatRatingValue(rating)}점`}
    >
      {[1, 2, 3, 4, 5].map(star => {
        const fill = Math.max(0, Math.min(1, rating - (star - 1)));
        return (
          <span key={star} className="relative inline-block leading-none">
            <span className={emptyClassName}>★</span>
            <span
              className={`absolute inset-y-0 left-0 overflow-hidden whitespace-nowrap leading-none ${fillClassName}`}
              style={{ width: `${fill * 100}%` }}
            >
              ★
            </span>
          </span>
        );
      })}
    </span>
  );
};

// 독서 노트(HTML)를 영수증에 담을 수 있는 평문으로 — 문단·줄바꿈을 살린다
const htmlToPlainText = (html: any): string => {
  if (!html) return '';
  let text = String(html);
  text = text.replace(/<\s*br\s*\/?>/gi, '\n');
  text = text.replace(/<\/(p|div|li|h[1-6]|blockquote|tr)>/gi, '\n');
  text = text.replace(/<[^>]*>/g, '');
  text = text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;/gi, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&amp;/gi, '&');
  return text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
};

// 책탑 정렬 기준 날짜: 완독일(endDate) 우선, 없으면 등록일(createdAt)의 로컬 날짜
const bookStackDateKey = (book: any): string => {
  return toLocalDateKey(book?.endDate) || toLocalDateKey(book?.createdAt);
};

// 'YYYY-MM-DD' → '2026. 12. 1.'
const formatReadableDate = (value: any): string => {
  const key = toLocalDateKey(value);
  if (!key) return '';
  const [y, m, d] = key.split('-');
  return `${y}. ${Number(m)}. ${Number(d)}.`;
};

// 영수증 날짜 — 완독일 우선, 없으면 시작일 · '읽는 중'
const receiptDateLabel = (book: any, endDate?: any, startDate?: any): string => {
  const end = formatReadableDate(endDate ?? book?.endDate);
  if (end) return end;
  const start = formatReadableDate(startDate ?? book?.startDate);
  if (book?.status === 'finished') return start ? `${start} ~ 완독` : '완독';
  if (book?.status === 'wishlist') return start ? `${start} ~` : '아직 읽지 않음';
  if (start) return `${start} ~ 읽는 중`;
  return '읽는 중';
};

// [1] 책탑 뷰 (서재 메인)

// 책탑의 책등 한 줄 — 실사 모드에서 책등 사진이 있는 책만 사진으로, 나머지는 그래픽 책등으로
const BookSpineRow = ({ book, spineMode, heightPx, widthPercent, zIndex, isAbandoned, pageNum, onSelect }: any) => {
  const [imageFailed, setImageFailed] = useState(false);
  const color = book.spineColor || '#55715E';
  const explicit = String(book.textColor || '').toUpperCase();
  const textColor = explicit && explicit !== '#FFFFFF' && explicit !== SPINE_TEXT_LIGHT
    ? explicit
    : spineTextColor(color);
  const usePhoto = spineMode === 'real' && !!book.spineImage && !imageFailed;

  return (
    <div
      onClick={() => onSelect(book)}
      className={`book-spine w-full cursor-pointer flex items-center justify-between px-4 text-xs font-semibold select-none overflow-hidden ${isAbandoned ? 'opacity-70' : ''}`}
      style={{
        backgroundColor: color,
        width: `${widthPercent}%`,
        height: `${heightPx}px`,
        zIndex
      }}
      title={`${book.title} (${pageNum}쪽)`}
    >
      {usePhoto ? (
        <>
          <img
            src={book.spineImage}
            alt={`${book.title} 책등`}
            onError={() => setImageFailed(true)}
            draggable={false}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <span className="absolute inset-0 bg-gradient-to-r from-black/12 via-transparent to-black/12" />
          <span className="relative z-10 ml-auto bg-[#FDF9F0]/85 text-[#5D5449] px-1.5 py-0.5 rounded text-[9.5px] font-medium tabular-nums border border-white/50">
            {isAbandoned ? `${book.currentPage}p 중단` : `${book.pageCount}p`}
          </span>
        </>
      ) : (
        <>
          <span className="truncate pr-3 tracking-tight" style={{ color: textColor }}>
            {book.displayTitle || book.title}
          </span>

          <div className="flex items-center gap-2 flex-shrink-0 text-[10px]" style={{ color: textColor }}>
            {isAbandoned ? (
              <span className="bg-white/20 px-1.5 py-0.5 rounded border border-white/25 font-normal">
                {book.currentPage}p 중단
              </span>
            ) : (
              <span className="opacity-70 font-normal tabular-nums">{book.pageCount}p</span>
            )}
          </div>
        </>
      )}
    </div>
  );
};

const BookTowerView = ({ books, onSelect, onAdd, apiKey, shelfPlate = 'YOUR BOOKSHELF', spineMode = 'graphic' }: any) => {
  const [periodFilter, setPeriodFilter] = useState<'all' | 'month' | 'year'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'finished' | 'abandoned'>('all');
  const [recommendModal, setRecommendModal] = useState(false);
  const [recommendText, setRecommendText] = useState('');
  const [isRecLoading, setIsRecLoading] = useState(false);
  const [showAllLevels, setShowAllLevels] = useState(false);

  // 책탑 대상: 완독 도서 + 읽다 만(중단) 도서
  const stackableBooks = books.filter((b: any) => b.status === 'finished' || b.status === 'abandoned');

  const filteredBooks = stackableBooks.filter((b: any) => {
    if (typeFilter !== 'all' && b.status !== typeFilter) return false;
    if (periodFilter === 'all') return true;
    const d = new Date(b.endDate || b.createdAt);
    const now = new Date();
    if (periodFilter === 'month') return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    if (periodFilter === 'year') return d.getFullYear() === now.getFullYear();
    return true;
  });

  // 시간순 정렬 (flex-col-reverse라서 배열의 마지막 책이 맨 위에 쌓임)
  // 1차: 기준 날짜(완독일 → 없으면 등록일)를 로컬 YYYY-MM-DD로 비교
  // 2차: 같은 날짜면 등록 시각(createdAt, 밀리초) 오름차순 → 같은 날 등록해도 순서가 뒤섞이지 않음
  filteredBooks.sort((a: any, b: any) => {
    const dateA = bookStackDateKey(a);
    const dateB = bookStackDateKey(b);
    if (dateA !== dateB) return dateA < dateB ? -1 : 1;
    return (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0);
  });

  // 총 읽은 페이지 수 합산 (중단 도서는 읽은 쪽수만 계산)
  const totalPages = filteredBooks.reduce((sum: number, b: any) => {
    if (b.status === 'abandoned') return sum + (Number(b.currentPage) || 0);
    return sum + (Number(b.pageCount) || 280);
  }, 0);

  const totalHeight = totalPages * PAGE_THICKNESS_CM;

  // 현재 등급 / 다음 등급 계산
  let milestoneIndex = 0;
  for (let i = 0; i < HEIGHT_MILESTONES.length; i++) {
    if (totalHeight >= HEIGHT_MILESTONES[i].at) milestoneIndex = i;
  }
  const currentMilestone = HEIGHT_MILESTONES[milestoneIndex];
  const nextMilestone = HEIGHT_MILESTONES[milestoneIndex + 1] || null;
  const bandStart = currentMilestone.at;
  const bandEnd = nextMilestone ? nextMilestone.at : currentMilestone.at;
  const progressPct = nextMilestone
    ? Math.max(0, Math.min(100, ((totalHeight - bandStart) / (bandEnd - bandStart)) * 100))
    : 100;
  const remainingCm = nextMilestone ? Math.max(0, nextMilestone.at - totalHeight) : 0;
  const remainingPages = nextMilestone ? Math.ceil(remainingCm / PAGE_THICKNESS_CM) : 0;

  const handleAiRecommend = async () => {
    if (!apiKey) return alert("설정 탭에서 Gemini API 키를 먼저 입력해 주세요!");
    setIsRecLoading(true);
    setRecommendModal(true);
    const titles = books.filter((b: any) => b.status === 'finished').map((b: any) => b.title).slice(-6).join(', ');
    const prompt = `사용자가 최근 읽은 책 목록: [${titles || '인문, 문학 등 다독가'}]. 이 독서 취향을 꿰뚫어 보고, 서재에 새로 꽂으면 좋을 도서 3권을 우아하고 다정한 서평과 함께 추천해줘.`;
    const res = await callGeminiAPI(prompt, apiKey);
    setRecommendText(res || "도서 추천을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.");
    setIsRecLoading(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* 좌측: 높이 통계 */}
      <div className="lg:col-span-5 space-y-4">
        <div className="bg-white p-6 rounded-2xl border border-[#EAE0CE] shadow-[0_1px_2px_rgba(30,35,32,0.03),0_12px_28px_-24px_rgba(30,35,32,0.25)]">
          <div className="flex items-center justify-between mb-5">
            <span className="text-[11px] font-medium text-[#857A6C] tracking-[0.12em] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#55715E]" /> 책탑 기록
            </span>
            <span className="text-[11px] text-[#6B6157] bg-[#F7F2E6] px-2.5 py-1 rounded-full border border-[#EAE0CE]">
              총 {filteredBooks.length}권
            </span>
          </div>

          <p className="text-[11px] text-[#857A6C] mb-1.5">지금까지 쌓아 올린 책 높이</p>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[42px] leading-none font-semibold tracking-tight text-[#2A2520] tabular-nums">
              {totalHeight.toFixed(2)}
            </span>
            <span className="text-sm font-medium text-[#55715E]">cm</span>
            <span className="text-[11px] text-[#9C9284] ml-1.5">{totalPages.toLocaleString()}쪽</span>
          </div>

          {/* 현재 등급 */}
          <div className="mt-5 pt-4 border-t border-[#F1E9DB] flex items-center gap-3">
            <div className="w-11 h-11 flex items-center justify-center text-xl bg-[#F3F6EE] rounded-xl border border-[#EAE0CE]">
              {currentMilestone.icon}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] text-[#9C9284] tracking-[0.1em]">현재 등급</p>
              <p className="text-[15px] font-semibold text-[#2A2520] truncate">{currentMilestone.name}</p>
            </div>
            <p className="ml-auto text-[11px] text-[#857A6C] text-right leading-snug max-w-[38%]">{currentMilestone.desc}</p>
          </div>

          {/* 다음 목표 */}
          <div className="mt-4 pt-4 border-t border-[#F1E9DB]">
            {nextMilestone ? (
              <>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] text-[#857A6C] flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-[#7B5E43]" /> 다음 등급
                  </span>
                  <span className="text-[11px] font-semibold text-[#7B5E43] tabular-nums">+{remainingCm.toFixed(2)}cm 남음</span>
                </div>
                <div className="flex items-center gap-2 mb-2.5">
                  <span className="text-base">{nextMilestone.icon}</span>
                  <span className="text-[13px] font-semibold text-[#2A2520]">{nextMilestone.name}</span>
                  <span className="text-[11px] text-[#9C9284] ml-auto tabular-nums">{nextMilestone.heightStr}</span>
                </div>
                <div className="w-full h-1.5 bg-[#F1E9DB] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#55715E] rounded-full transition-all duration-500"
                    style={{ width: `${Math.max(progressPct, totalHeight > 0 ? 2 : 0)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between mt-1.5">
                  <span className="text-[10px] text-[#9C9284] tabular-nums">{Math.round(progressPct)}% 진행</span>
                  <span className="text-[10px] text-[#9C9284]">약 {remainingPages.toLocaleString()}쪽 더 읽으면 도달</span>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-base">🏛️</span>
                <p className="text-[11px] text-[#6B6157]">최고 등급에 도달했어요. 이제 쌓는 만큼 모두 기록입니다.</p>
              </div>
            )}
          </div>

          <button
            onClick={() => setShowAllLevels(v => !v)}
            className="mt-4 w-full text-[11px] text-[#6B6157] hover:text-[#2A2520] py-2 rounded-lg bg-[#FDF9F0] border border-[#F1E9DB] transition-colors cursor-pointer"
          >
            {showAllLevels ? '등급표 접기' : `전체 ${HEIGHT_MILESTONES.length}단계 보기`}
          </button>

          {showAllLevels && (
            <div className="mt-2 max-h-64 overflow-y-auto soft-scroll pr-1 divide-y divide-[#F3ECDF]">
              {HEIGHT_MILESTONES.map((m, i) => {
                const reached = totalHeight >= m.at;
                const isCurrent = i === milestoneIndex;
                return (
                  <div
                    key={m.name}
                    className={`flex items-center gap-2.5 py-2 px-1 ${isCurrent ? 'bg-[#F3F6EE] rounded-lg' : ''}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${reached ? 'bg-[#55715E]' : 'bg-[#E4DAC8]'}`} />
                    <span className={`text-sm ${reached ? '' : 'grayscale opacity-50'}`}>{m.icon}</span>
                    <span className={`text-[12px] truncate ${isCurrent ? 'font-semibold text-[#2A2520]' : reached ? 'text-[#4E463C]' : 'text-[#9C9284]'}`}>
                      {m.name}
                    </span>
                    <span className="ml-auto text-[10px] text-[#9C9284] tabular-nums flex-shrink-0">{m.heightStr}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* AI 추천 배너 */}
        <div className="bg-white p-4 rounded-2xl border border-[#EAE0CE] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#F3F6EE] border border-[#EAE0CE] flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-4 h-4 text-[#7B5E43]" />
            </div>
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-[#2A2520] truncate">취향 맞춤 AI 도서 추천</p>
              <p className="text-[11px] text-[#857A6C] truncate">다 읽은 책을 분석해 새 책을 제안해요</p>
            </div>
          </div>
          <button
            onClick={handleAiRecommend}
            className="text-[11px] font-medium bg-[#2A2520] hover:bg-[#3B352E] text-white px-3 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            추천받기
          </button>
        </div>

        {/* 필터 */}
        <div className="bg-white p-2.5 rounded-2xl border border-[#EAE0CE] space-y-2">
          <div className="flex gap-1">
            {(['all', 'month', 'year'] as const).map(p => (
              <button
                key={p}
                onClick={() => setPeriodFilter(p)}
                className={`flex-1 py-1.5 text-[11px] rounded-lg transition-colors cursor-pointer ${periodFilter === p ? 'bg-[#55715E] text-[#FFFDF6] font-semibold shadow-[0_1px_2px_rgba(85,113,94,0.25)]' : 'text-[#6B6157] hover:bg-[#F7F2E6]'}`}
              >
                {p === 'all' ? '전체' : p === 'month' ? '이번 달' : '올해'}
              </button>
            ))}
          </div>
          <div className="flex gap-1 pt-1.5 border-t border-[#F3ECDF]">
            {(['all', 'finished', 'abandoned'] as const).map(t => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`flex-1 py-1.5 text-[11px] rounded-lg transition-colors cursor-pointer ${typeFilter === t ? 'bg-white text-[#C6604E] font-semibold border border-[#E9C9BF] shadow-[0_1px_2px_rgba(198,96,78,0.08)]' : 'text-[#857A6C] hover:bg-[#F7F2E6] border border-transparent'}`}
              >
                {t === 'all' ? '모두' : t === 'finished' ? '완독' : '읽다 만 책'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 우측: 책탑 */}
      <div className="lg:col-span-7 flex flex-col items-center">
        {filteredBooks.length === 0 ? (
          <div className="w-full text-center py-20 px-6 bg-white border border-dashed border-[#E4DAC8] rounded-2xl">
            <BookOpen className="w-10 h-10 text-[#C6BCAA] mx-auto mb-3" />
            <p className="text-sm font-semibold text-[#2A2520] mb-1">쌓인 책이 아직 없어요</p>
            <p className="text-[11px] text-[#857A6C] mb-5">책을 읽고 기록하면 서재에 책등이 차곡차곡 쌓여요.</p>
            <button
              onClick={onAdd}
              className="bg-[#55715E] text-white px-4 py-2.5 rounded-xl text-[11px] font-medium hover:bg-[#48624F] transition-colors cursor-pointer"
            >
              + 첫 번째 책 기록하기
            </button>
          </div>
        ) : (
          <div className="w-full flex flex-col items-center">
            <div className="w-full max-w-md flex flex-col-reverse items-center gap-1 pb-2 min-h-[380px] justify-start">
              {filteredBooks.map((book: any, idx: number) => {
                const isAbandoned = book.status === 'abandoned';
                const pageNum = isAbandoned ? (Number(book.currentPage) || 30) : (Number(book.pageCount) || 280);

                // 페이지 수에 비례한 책등 두께 (최소 26px ~ 최대 56px)
                const heightPx = Math.max(26, Math.min(56, Math.round(pageNum / 8.5)));
                // 자연스러운 책 크기 편차 (88% ~ 100%)
                const widthPercent = 88 + (book.id.charCodeAt(0) % 12);

                return (
                  <BookSpineRow
                    key={book.id}
                    book={book}
                    spineMode={spineMode}
                    heightPx={heightPx}
                    widthPercent={widthPercent}
                    zIndex={idx + 1}
                    isAbandoned={isAbandoned}
                    pageNum={pageNum}
                    onSelect={onSelect}
                  />
                );
              })}
            </div>

            {/* 자연 오크 선반 */}
            <div className="w-full max-w-lg wood-shelf h-6 rounded-[3px] flex items-center justify-center border-t border-white/60">
              <span className="text-[9px] tracking-[0.28em] text-[#8A6A48] font-medium">
                {shelfPlate}
              </span>
            </div>
            <div className="w-[94%] max-w-md h-2.5 bg-[#7B5E43]/10 blur-[3px] rounded-full -mt-1" />
          </div>
        )}
      </div>

      {/* AI 책 추천 모달 */}
      {recommendModal && (
        <div className="fixed inset-0 bg-[#2A2520]/35 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white max-w-lg w-full p-6 rounded-2xl border border-[#EAE0CE] shadow-2xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-[15px] flex items-center gap-2 text-[#2A2520]">
                <Sparkles className="w-4 h-4 text-[#7B5E43]" /> 서재지기의 맞춤 도서 추천
              </h3>
              <button onClick={() => setRecommendModal(false)} className="text-[#9C9284] hover:text-[#2A2520] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto text-[13px] leading-[1.7] whitespace-pre-wrap p-4 bg-[#FDF9F0] rounded-xl border border-[#F1E9DB] text-[#423B33] soft-scroll">
              {isRecLoading ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <Loader2 className="animate-spin text-[#55715E]" size={26} />
                  <p className="text-[11px] text-[#857A6C]">읽으신 책들의 결을 분석하고 있어요...</p>
                </div>
              ) : recommendText}
            </div>
            <button
              onClick={() => setRecommendModal(false)}
              className="mt-4 w-full bg-[#2A2520] hover:bg-[#3B352E] text-white py-3 rounded-xl text-[12px] font-medium cursor-pointer transition-colors"
            >
              닫기
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// [2] 내 책상 (읽고 있는 책 뷰)
const DeskView = ({ books, onSelect, user, setTab, onAdd, notify }: any) => {
  const readingBooks = books.filter((b: any) => b.status === 'reading');
  const [abandonModal, setAbandonModal] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState('');
  const [reason, setReason] = useState('');
  // 다 읽음 — 서재에 꽂기 전에 책등 색·제목을 고르는 모달
  const [finishModal, setFinishModal] = useState<any>(null);
  const [finishColor, setFinishColor] = useState('#55715E');
  const [finishTitle, setFinishTitle] = useState('');
  const [finishImage, setFinishImage] = useState('');
  const [isFinishing, setIsFinishing] = useState(false);

  // 잠시 덮어두기 (읽다 만 책 처리)
  const handleAbandon = async () => {
    if (!user || !abandonModal) return;
    const bookRef = doc(db, 'users', user.uid, 'books', abandonModal.id);
    await setDoc(bookRef, {
      status: 'abandoned',
      currentPage: Number(currentPage) || 0,
      abandonReason: reason || '잠시 덮어둠',
      endDate: todayLocalKey()
    }, { merge: true });
    setAbandonModal(null);
    setTab('tower');
  };

  // 완독 처리 입구 — 바로 저장하지 않고 책등 꾸미기 모달을 먼저 띄운다
  const openFinishModal = (book: any) => {
    setFinishModal(book);
    setFinishColor(book.spineColor || getRandomColor());
    setFinishTitle(book.displayTitle || book.title || '');
    setFinishImage(book.spineImage || '');
  };

  // 완독 확정 (책상 -> 서재로): 책등 색·제목 + 등장인물·스케치를 독서 노트에 합본
  const handleFinish = async () => {
    if (!user || !finishModal || isFinishing) return;
    setIsFinishing(true);
    try {
      const bookRef = doc(db, 'users', user.uid, 'books', finishModal.id);
      const characters = Array.isArray(finishModal.characters) ? finishModal.characters : [];
      const relations = Array.isArray(finishModal.relations) ? finishModal.relations : [];
      const charactersHtml = buildCharactersHtml(characters, relations);
      const sketchHtml = buildSketchHtml(finishModal.sketchImage);
      let mergedNote = String(finishModal.noteHtml || '');
      if (charactersHtml) mergedNote = mergeBlockIntoNote(mergedNote, CHARS_BLOCK_START, CHARS_BLOCK_END, charactersHtml);
      if (sketchHtml) mergedNote = mergeBlockIntoNote(mergedNote, SKETCH_BLOCK_START, SKETCH_BLOCK_END, sketchHtml);

      const patch: any = {
        status: 'finished',
        endDate: todayLocalKey(),
        spineColor: finishColor,
        displayTitle: finishTitle.trim() || finishModal.title
      };
      if (finishImage !== (finishModal.spineImage || '')) patch.spineImage = finishImage;
      if (charactersHtml || sketchHtml) {
        patch.noteHtml = mergedNote;
        patch.charactersMerged = true;
      }

      await setDoc(bookRef, patch, { merge: true });
      const pieces: string[] = [];
      if (charactersHtml) pieces.push(`등장인물 ${characters.length}명`);
      if (sketchHtml) pieces.push('스케치 메모');
      setFinishModal(null);
      setTab('tower');
      if (notify) {
        notify(pieces.length > 0
          ? `${pieces.join(' · ')}를 독서 노트에 함께 담아 서재에 꽂았어요`
          : '서재에 꽂았어요');
      }
    } catch (e) {
      console.error(e);
      alert('서재에 꽂지 못했어요. 잠시 후 다시 시도해 주세요.');
    }
    setIsFinishing(false);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <PageHeader
        icon={<Coffee className="w-4 h-4" />}
        title="내 책상"
        desc="지금 읽고 있는 책들을 책상 위에 펼쳐두었어요."
        action={
          <button
            onClick={onAdd}
            className="text-[11px] bg-[#55715E] text-white px-3.5 py-2 rounded-lg font-medium hover:bg-[#48624F] transition-colors cursor-pointer whitespace-nowrap"
          >
            + 책 꺼내기
          </button>
        }
      />

      {readingBooks.length === 0 ? (
        <div className="text-center py-16 px-6 bg-white border border-dashed border-[#E4DAC8] rounded-2xl">
          <BookOpen className="w-9 h-9 text-[#C6BCAA] mx-auto mb-3" />
          <p className="font-semibold text-[#2A2520] text-[13px]">지금 책상 위에 펼쳐진 책이 없어요.</p>
          <p className="text-[11px] text-[#857A6C] mt-1 mb-4">읽기 시작한 책을 추가해 진도를 기록해보세요.</p>
          <button
            onClick={onAdd}
            className="text-[11px] bg-[#F3F6EE] border border-[#D8E2D3] text-[#55715E] px-4 py-2 rounded-xl font-medium cursor-pointer hover:bg-[#EBF1E6] transition-colors"
          >
            새 책 등록하기
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {readingBooks.map((book: any) => {
            const pages = Number(book.pageCount) || 280;
            const cur = Number(book.currentPage) || 0;
            const progressPct = Math.min(100, Math.round((cur / pages) * 100));

            return (
              <div
                key={book.id}
                className="bg-white p-5 rounded-2xl border border-[#EAE0CE] shadow-[0_1px_2px_rgba(30,35,32,0.03)] hover:shadow-[0_8px_24px_-16px_rgba(30,35,32,0.3)] transition-shadow flex flex-col gap-4"
              >
                <div className="flex gap-4 cursor-pointer" onClick={() => onSelect(book)}>
                  {book.thumbnail ? (
                    <img src={book.thumbnail} alt="cover" className="w-16 h-24 object-cover rounded-md shadow-sm border border-[#EAE0CE] flex-shrink-0" />
                  ) : (
                    <div className="w-16 h-24 bg-[#F7F2E6] rounded-md flex items-center justify-center text-[10px] text-[#9C9284] flex-shrink-0 border border-[#EAE0CE]">
                      표지 없음
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-[14px] truncate mb-1 text-[#2A2520]">{book.title}</h3>
                    <p className="text-[11px] text-[#857A6C] truncate mb-2.5">{book.authors} · {book.publisher}</p>
                    {book.wishMemo && (
                      <p className="text-[10.5px] leading-relaxed text-[#7B5E43] bg-[#FCF6E9] border-l-2 border-[#E7D8C2] rounded-r-md pl-2.5 pr-2 py-1.5 mb-3 memo-clamp memo-clamp-2 whitespace-pre-line">
                        {book.wishMemo}
                      </p>
                    )}

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] text-[#857A6C]">
                        <span>진도율</span>
                        <span className="font-semibold text-[#2A2520] tabular-nums">{cur} / {pages}쪽 · {progressPct}%</span>
                      </div>
                      <div className="w-full bg-[#F1EADC] h-1.5 rounded-full overflow-hidden">
                        <div className="bg-[#55715E] h-full rounded-full transition-all" style={{ width: `${progressPct}%` }} />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-[#F3ECDF]">
                  <button
                    onClick={() => setAbandonModal(book)}
                    className="flex-1 py-2 text-[11px] font-medium text-[#857A6C] hover:bg-[#FDF9F0] rounded-lg transition-colors cursor-pointer border border-[#EAE0CE]"
                  >
                    잠시 덮어두기
                  </button>
                  <button
                    onClick={() => openFinishModal(book)}
                    className="flex-1 py-2 text-[11px] font-medium text-[#55715E] bg-[#F1F5EC] hover:bg-[#EBF1E6] rounded-lg transition-colors cursor-pointer border border-[#D8E2D3]"
                  >
                    다 읽었어요
                  </button>
                  <button
                    onClick={() => onSelect(book)}
                    className="flex-1 py-2 text-[11px] font-semibold text-white bg-[#2A2520] hover:bg-[#3B352E] rounded-lg transition-colors cursor-pointer"
                  >
                    기록하기
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 잠시 덮어두기 모달 */}
      {abandonModal && (
        <div className="fixed inset-0 bg-[#2A2520]/35 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white max-w-sm w-full p-6 rounded-2xl border border-[#EAE0CE] shadow-2xl">
            <h3 className="font-semibold text-[15px] mb-2 text-[#2A2520]">책 잠시 덮어두기</h3>
            <p className="text-[11px] text-[#857A6C] mb-4 leading-relaxed">
              언제든 서재에서 다시 펼칠 수 있어요. 서재의 책을 열면 <span className="font-semibold text-[#55715E]">'다시 읽기'</span>로 내 책상에 다시 꺼낼 수 있고, 지금까지 읽은 쪽수만큼 서재 책탑에 반영됩니다.
            </p>
            <div className="space-y-3 mb-5">
              <div>
                <label className="block text-[11px] font-medium mb-1 text-[#6B6157]">몇 쪽까지 읽으셨나요?</label>
                <input
                  type="number"
                  value={currentPage}
                  onChange={e => setCurrentPage(e.target.value)}
                  placeholder={`예: 85 (총 ${abandonModal.pageCount || 280}쪽)`}
                  className="w-full p-2.5 bg-[#FDF9F0] border border-[#EAE0CE] rounded-lg text-[13px] focus:outline-none focus:border-[#55715E] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium mb-1 text-[#6B6157]">덮어두는 이유 (선택)</label>
                <input
                  type="text"
                  value={reason}
                  onChange={e => setReason(e.target.value)}
                  placeholder="예: 문체가 안 맞아서, 나중에 다시 읽으려고"
                  className="w-full p-2.5 bg-[#FDF9F0] border border-[#EAE0CE] rounded-lg text-[13px] focus:outline-none focus:border-[#55715E] focus:bg-white"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setAbandonModal(null)}
                className="flex-1 py-2.5 bg-white border border-[#EAE0CE] rounded-xl text-[11px] font-medium text-[#6B6157] cursor-pointer hover:bg-[#FDF9F0]"
              >
                취소
              </button>
              <button
                onClick={handleAbandon}
                className="flex-1 py-2.5 bg-[#2A2520] text-white rounded-xl text-[11px] font-semibold hover:bg-[#3B352E] cursor-pointer"
              >
                서재로 보내기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 다 읽음 · 서재에 꽂기(책등 꾸미기) 모달 */}
      {finishModal && (
        <div className="fixed inset-0 bg-[#2A2520]/35 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full p-6 rounded-2xl border border-[#EAE0CE] shadow-2xl max-h-[88vh] overflow-y-auto soft-scroll">
            <p className="text-[10px] tracking-[0.14em] text-[#9C9284] mb-1">다 읽은 책</p>
            <h3 className="font-semibold text-[15px] mb-1 text-[#2A2520]">서재에 꽂기 · 책등 꾸미기</h3>
            <p className="text-[11px] text-[#857A6C] mb-4 leading-relaxed">
              <span className="font-semibold text-[#423B33]">{finishModal.title}</span> — 다 읽었어요. 서재 책탑에 꽂힐 책등 색과 제목을 정해 주세요.
            </p>
            <SpineStyleEditor
              title={finishTitle}
              fallbackTitle={finishModal.title}
              onTitleChange={setFinishTitle}
              color={finishColor}
              onColorChange={setFinishColor}
              coverUrl={finishModal.thumbnail || ''}
              spineImage={finishImage}
              onSpineImageChange={setFinishImage}
            />
            {((finishModal.characters || []).length > 0 || finishModal.sketchImage) && (
              <p className="mt-3 text-[10px] leading-relaxed text-[#857A6C] bg-[#FCF6E9] border border-[#F1E9DB] rounded-lg px-3 py-2">
                {[
                  (finishModal.characters || []).length > 0 ? `등장인물 ${finishModal.characters.length}명` : '',
                  finishModal.sketchImage ? '스케치 메모' : ''
                ].filter(Boolean).join('과 ')}를 독서 노트에 함께 정리합니다.
              </p>
            )}
            <div className="flex gap-2 mt-5">
              <button
                onClick={() => setFinishModal(null)}
                className="flex-1 py-2.5 bg-white border border-[#EAE0CE] rounded-xl text-[11px] font-medium text-[#6B6157] cursor-pointer hover:bg-[#FDF9F0]"
              >
                취소
              </button>
              <button
                onClick={handleFinish}
                disabled={isFinishing}
                className="flex-1 py-2.5 bg-[#2A2520] text-white rounded-xl text-[11px] font-semibold hover:bg-[#3B352E] cursor-pointer disabled:opacity-60 flex items-center justify-center gap-1.5"
              >
                {isFinishing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Bookmark className="w-3 h-3" />}
                서재에 꽂기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// [3] 도서 검색 뷰 (알라딘 우선 · Google Books 폴백)
const BookSearchView = ({ onSelectForAdd }: any) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [searchSource, setSearchSource] = useState<'' | 'aladin' | 'google'>('');
  const [selectingId, setSelectingId] = useState<string | null>(null);
  const [manualMode, setManualMode] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualAuthor, setManualAuthor] = useState('');
  const [manualPages, setManualPages] = useState(280);
  const requestSeq = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (query.trim()) performSearch(query.trim());
      else {
        setResults([]);
        setSearchSource('');
        setSearchError('');
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [query]);

  // Google Books 응답 → 앱 도서 형태로 변환
  const mapGoogleItems = (items: any[], prefix: string) =>
    items.map((item: any, idx: number) => ({
      id: `${prefix}_${Date.now()}_${idx}`,
      isbn: item.volumeInfo?.industryIdentifiers?.[0]?.identifier || '',
      title: item.volumeInfo?.title || '제목 없음',
      authors: item.volumeInfo?.authors?.join(', ') || '저자 미상',
      publisher: item.volumeInfo?.publisher || '',
      pubDate: (item.volumeInfo?.publishedDate || '').slice(0, 7),
      thumbnail: item.volumeInfo?.imageLinks?.thumbnail?.replace('http:', 'https:') || null,
      pageCount: item.volumeInfo?.pageCount || null,
      source: 'google'
    }));

  const fetchGoogleBooks = async (q: string, koreanOnly: boolean) => {
    const params = [
      `q=${encodeURIComponent(q)}`,
      `maxResults=${koreanOnly ? 20 : 10}`,
      'printType=books',
      koreanOnly ? 'langRestrict=ko' : ''
    ].filter(Boolean).join('&');
    const res = await fetch(`https://www.googleapis.com/books/v1/volumes?${params}`);
    const data = await res.json();
    return data.items && data.items.length > 0 ? mapGoogleItems(data.items, koreanOnly ? 'kok' : 'gen') : [];
  };

  const performSearch = async (q: string) => {
    const seq = ++requestSeq.current;
    setIsSearching(true);
    setSearchError('');
    try {
      // 1순위: 알라딘 함수 (한국 신간·구간까지 정확하게)
      let merged = await fetchAladinSearch(q);
      let source: '' | 'aladin' | 'google' = merged.length > 0 ? 'aladin' : '';

      // 2순위: 함수가 아직 배포 전이거나 오류·결과 없음 → Google Books 로 자연스럽게 폴백
      if (merged.length === 0) {
        try {
          merged = await fetchGoogleBooks(q, true);
          if (merged.length > 0) source = 'google';
        } catch (err) {
          console.warn('Korean-only search failed, falling back:', err);
        }

        if (merged.length < 8) {
          try {
            const generalResults = await fetchGoogleBooks(q, false);
            const seen = new Set(merged.map((b: any) => b.isbn || b.title));
            generalResults.forEach((b: any) => {
              const key = b.isbn || b.title;
              if (!seen.has(key)) {
                merged.push(b);
                seen.add(key);
              }
            });
          } catch (err) {
            console.warn('General search failed:', err);
          }
        }
      }

      if (seq !== requestSeq.current) return; // 늦게 도착한 이전 검색 결과는 버린다
      setResults(merged.slice(0, 15));
      setSearchSource(source);
      if (merged.length === 0) {
        setSearchError('검색 결과가 없어요. 직접 입력으로 등록해보세요.');
      }
    } catch (err) {
      console.error('Search error:', err);
      if (seq !== requestSeq.current) return;
      setResults([]);
      setSearchSource('');
      setSearchError('검색 중 문제가 생겼어요. 잠시 후 다시 시도하거나 직접 입력해 주세요.');
    } finally {
      if (seq === requestSeq.current) setIsSearching(false);
    }
  };

  const handleSelect = async (book: any) => {
    if (selectingId) return;
    setSelectingId(book.id);
    try {
      await onSelectForAdd(book);
    } finally {
      setSelectingId(null);
    }
  };

  const handleManualAdd = () => {
    if (!manualTitle.trim()) return alert('책 제목을 입력해주세요!');
    onSelectForAdd({
      title: manualTitle,
      authors: manualAuthor || '작자 미상',
      publisher: '직접 입력',
      thumbnail: null,
      pageCount: Number(manualPages) || 280
    });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <PageHeader
        icon={<Search className="w-4 h-4" />}
        title="서재에 책 등록하기"
        desc="책 제목이나 저자를 검색하세요. 한국어 도서를 먼저 찾아드려요."
        action={
          <button
            onClick={() => setManualMode(!manualMode)}
            className="text-[11px] text-[#55715E] bg-[#F1F5EC] border border-[#D8E2D3] px-3 py-1.5 rounded-lg hover:bg-[#EBF1E6] cursor-pointer whitespace-nowrap transition-colors"
          >
            {manualMode ? '검색 모드' : '직접 입력'}
          </button>
        }
      />

      {manualMode ? (
        <div className="bg-white p-6 rounded-2xl border border-[#EAE0CE] space-y-4">
          <h3 className="font-semibold text-[13px] text-[#2A2520]">도서 정보 직접 입력</h3>
          <div>
            <label className="block text-[11px] font-medium text-[#6B6157] mb-1">책 제목 *</label>
            <input
              type="text"
              value={manualTitle}
              onChange={e => setManualTitle(e.target.value)}
              placeholder="예: 참을 수 없는 존재의 가벼움"
              className="w-full p-2.5 bg-[#FDF9F0] border border-[#EAE0CE] rounded-lg text-[13px] focus:outline-none focus:border-[#55715E] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#6B6157] mb-1">저자</label>
            <input
              type="text"
              value={manualAuthor}
              onChange={e => setManualAuthor(e.target.value)}
              placeholder="예: 밀란 쿤데라"
              className="w-full p-2.5 bg-[#FDF9F0] border border-[#EAE0CE] rounded-lg text-[13px] focus:outline-none focus:border-[#55715E] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#6B6157] mb-1">총 페이지 수 (쪽수)</label>
            <input
              type="number"
              value={manualPages}
              onChange={e => setManualPages(Number(e.target.value))}
              className="w-full p-2.5 bg-[#FDF9F0] border border-[#EAE0CE] rounded-lg text-[13px] focus:outline-none focus:border-[#55715E] focus:bg-white tabular-nums"
            />
          </div>
          <button
            onClick={handleManualAdd}
            className="w-full py-3 bg-[#2A2520] text-white rounded-xl text-[12px] font-semibold hover:bg-[#3B352E] cursor-pointer transition-colors"
          >
            책 정보 작성으로 이동
          </button>
        </div>
      ) : (
        <>
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9C9284]" />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="책 제목 또는 저자를 입력해보세요"
              className="w-full bg-white border border-[#EAE0CE] focus:border-[#55715E] rounded-xl py-3 pl-10 pr-4 text-[13px] focus:outline-none shadow-[0_1px_2px_rgba(30,35,32,0.03)] transition-colors"
            />
          </div>

          {isSearching ? (
            <div className="flex flex-col items-center justify-center py-16 gap-2">
              <Loader2 className="animate-spin text-[#55715E]" size={26} />
              <p className="text-[11px] text-[#857A6C]">도서 정보를 찾고 있어요...</p>
            </div>
          ) : (
            <div className="space-y-2">
              {query.trim() && results.length > 0 && (
                <div className="flex items-center gap-1.5 px-1 py-0.5">
                  <span className="text-[9px] font-medium tracking-[0.14em] px-1.5 py-0.5 rounded bg-[#F5EFE2] text-[#857A6C] border border-[#EAE0CE]">
                    {searchSource === 'aladin' ? 'ALADIN' : 'GOOGLE BOOKS'}
                  </span>
                  <span className="text-[10.5px] text-[#9C9284]">{results.length}권 찾았어요</span>
                </div>
              )}
              {query.trim() && results.length === 0 && (
                <p className="text-center text-[11px] text-[#9C9284] py-10">
                  {searchError || '검색 결과가 없어요. 직접 입력으로 등록해보세요.'}
                </p>
              )}
              {results.map((book) => (
                <div key={book.id} className="bg-white p-3.5 rounded-xl border border-[#EAE0CE] flex items-center justify-between gap-3 hover:border-[#C9D2C8] transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    {book.thumbnail ? (
                      <img src={book.thumbnail} alt="cover" className="w-11 h-16 object-cover rounded shadow-sm border border-[#EAE0CE] flex-shrink-0" loading="lazy" />
                    ) : (
                      <div className="w-11 h-16 bg-[#F7F2E6] rounded flex items-center justify-center text-[9px] text-[#9C9284] flex-shrink-0 border border-[#EAE0CE]">
                        표지 없음
                      </div>
                    )}
                    <div className="min-w-0">
                      <h4 className="font-semibold text-[13px] truncate text-[#2A2520]">{book.title}</h4>
                      <p className="text-[11px] text-[#857A6C] truncate mt-0.5">
                        {[book.authors, book.publisher, book.pubDate ? String(book.pubDate).replace('-', '. ') : ''].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleSelect(book)}
                    disabled={!!selectingId}
                    className="bg-[#F3F6EE] hover:bg-[#EBF1E6] text-[#55715E] border border-[#D8E2D3] px-3.5 py-2 rounded-lg text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {selectingId === book.id ? <><Loader2 className="w-3 h-3 animate-spin" /> 확인</> : '선택'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

// [3-1] 읽을 책 (status: 'wishlist') — 어디서 · 어떻게 읽을지 정해두는 서가
const WishlistView = ({ books, user, onSelect, setTab, onAdd }: any) => {
  const wishlist = books.filter((b: any) => b.status === 'wishlist');
  const [editing, setEditing] = useState<any>(null);
  const [editSources, setEditSources] = useState<string[]>([]);
  const [editSourceCustom, setEditSourceCustom] = useState('');
  const [editFormats, setEditFormats] = useState<string[]>([]);
  const [editMemo, setEditMemo] = useState('');
  const [busyId, setBusyId] = useState<string>('');

  const toggleEditSource = (option: string) =>
    setEditSources(prev => prev.includes(option) ? prev.filter(v => v !== option) : [...prev, option]);
  const toggleEditFormat = (option: string) =>
    setEditFormats(prev => prev.includes(option) ? prev.filter(v => v !== option) : [...prev, option]);

  const openEdit = (book: any) => {
    const sourceParts = splitMultiValue(readSourceList(book), READ_SOURCE_OPTIONS);
    const formatParts = splitMultiValue(readFormatList(book), READ_FORMAT_OPTIONS);
    setEditing(book);
    setEditSources(sourceParts.selected);
    setEditSourceCustom(sourceParts.custom);
    setEditFormats(formatParts.selected);
    setEditMemo(wishMemoOf(book));
  };

  const saveEdit = async () => {
    if (!user || !editing) return;
    if (editSources.includes(CUSTOM_SOURCE_LABEL) && !editSourceCustom.trim()) {
      return alert('어디서 읽을지 직접 입력해 주세요!');
    }
    setBusyId(editing.id);
    try {
      await setDoc(doc(db, 'users', user.uid, 'books', editing.id), {
        readSource: composeMultiValue(editSources, editSourceCustom),
        readFormat: composeMultiValue(editFormats, ''),
        wishMemo: editMemo.trim().slice(0, WISH_MEMO_MAX)
      }, { merge: true });
      setEditing(null);
    } catch (e) {
      console.error(e);
      alert('저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
    }
    setBusyId('');
  };

  // 읽기 시작 → 내 책상으로 이동
  const startReading = async (book: any) => {
    if (!user) return;
    setBusyId(book.id);
    try {
      await setDoc(doc(db, 'users', user.uid, 'books', book.id), {
        status: 'reading',
        currentPage: 0,
        startDate: todayLocalKey()
      }, { merge: true });
      setTab('desk');
    } catch (e) {
      console.error(e);
      alert('읽기 시작으로 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.');
    }
    setBusyId('');
  };

  const removeBook = async (book: any) => {
    if (!user) return;
    if (!window.confirm(`'${book.title}'을(를) 읽을 책 목록에서 삭제할까요?`)) return;
    setBusyId(book.id);
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'books', book.id));
    } catch (e) {
      console.error(e);
      alert('삭제하지 못했어요. 잠시 후 다시 시도해 주세요.');
    }
    setBusyId('');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <PageHeader
        icon={<Bookmark className="w-4 h-4" />}
        title="읽을 책"
        desc="다음에 읽고 싶은 책을 모아두고, 왜 담아두었는지 한 줄 메모를 남겨보세요."
        action={
          <button
            onClick={onAdd}
            className="text-[11px] bg-[#55715E] text-white px-3.5 py-2 rounded-lg font-medium hover:bg-[#48624F] transition-colors cursor-pointer whitespace-nowrap"
          >
            + 읽을 책 추가
          </button>
        }
      />

      {wishlist.length === 0 ? (
        <div className="text-center py-16 px-6 bg-white border border-dashed border-[#E4DAC8] rounded-2xl">
          <Bookmark className="w-9 h-9 text-[#C6BCAA] mx-auto mb-3" />
          <p className="font-semibold text-[#2A2520] text-[13px]">아직 담아둔 책이 없어요.</p>
          <p className="text-[11px] text-[#857A6C] mt-1 mb-4 leading-relaxed">
            읽고 싶은 책을 담아두면, 그때그때 꺼내 읽기 시작할 수 있어요.
          </p>
          <button
            onClick={onAdd}
            className="text-[11px] bg-[#F3F6EE] border border-[#D8E2D3] text-[#55715E] px-4 py-2 rounded-xl font-medium cursor-pointer hover:bg-[#EBF1E6] transition-colors"
          >
            + 읽을 책 담기
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {wishlist.map((book: any) => {
            const sources = readSourceList(book);
            const formats = readFormatList(book);
            const hasPref = sources.length > 0 || formats.length > 0;
            const busy = busyId === book.id;
            return (
              <div key={book.id} className="bg-white p-4 rounded-2xl border border-[#EAE0CE] shadow-[0_1px_2px_rgba(30,35,32,0.03)]">
                <div className="flex gap-4 cursor-pointer" onClick={() => onSelect(book)}>
                  {book.thumbnail ? (
                    <img src={book.thumbnail} alt="cover" className="w-14 object-cover rounded-md shadow-sm border border-[#EAE0CE] flex-shrink-0" style={{ height: '84px' }} loading="lazy" />
                  ) : (
                    <div className="w-14 bg-[#F7F2E6] rounded-md flex items-center justify-center text-[9px] text-[#9C9284] flex-shrink-0 border border-[#EAE0CE]" style={{ height: '84px' }}>
                      표지 없음
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-[14px] truncate text-[#2A2520]">{book.title}</h3>
                    <p className="text-[11px] text-[#857A6C] truncate mt-0.5">{[book.authors, book.publisher].filter(Boolean).join(' · ')}</p>
                    {hasPref ? (
                      <div className="flex flex-wrap items-center gap-1 mt-2">
                        {sources.map((source: string) => (
                          <span key={`s-${source}`} className="inline-flex items-center gap-1 text-[10.5px] text-[#55715E] bg-[#F1F5EC] border border-[#D8E2D3] rounded-full px-2.5 py-1">
                            <Bookmark className="w-3 h-3 flex-shrink-0" />
                            {source}
                          </span>
                        ))}
                        {formats.map((format: string) => (
                          <span key={`f-${format}`} className="inline-flex items-center text-[10.5px] text-[#7B5E43] bg-[#FAF5EE] border border-[#E7D8C2] rounded-full px-2.5 py-1">
                            {format}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="inline-flex items-center mt-2 text-[10.5px] text-[#9C9284] bg-[#FDF9F0] border border-[#EFECE5] rounded-full px-2.5 py-1">
                        아직 읽는 방법을 정하지 않았어요
                      </span>
                    )}
                    {book.wishMemo && (
                      <p className="mt-2 text-[11.5px] leading-[1.7] text-[#5D5449] bg-[#FCF6E9] border-l-2 border-[#E3DCCE] rounded-r-md pl-2.5 pr-2.5 py-2 whitespace-pre-line memo-clamp memo-clamp-3">
                        {book.wishMemo}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 mt-3.5 pt-3 border-t border-[#F3ECDF]">
                  <button
                    onClick={() => startReading(book)}
                    disabled={busy}
                    className="flex-1 py-2 text-[11px] font-semibold text-white bg-[#55715E] hover:bg-[#48624F] rounded-lg transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                  >
                    {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
                    읽기 시작
                  </button>
                  <button
                    onClick={() => openEdit(book)}
                    disabled={busy}
                    className="py-2 px-3 text-[11px] font-medium text-[#6B6157] hover:bg-[#FDF9F0] rounded-lg transition-colors cursor-pointer border border-[#EAE0CE] flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Pencil className="w-3 h-3" /> 수정
                  </button>
                  <button
                    onClick={() => removeBook(book)}
                    disabled={busy}
                    className="py-2 px-2.5 text-[11px] font-medium text-[#9A5B5B] hover:bg-[#FBF6F5] rounded-lg transition-colors cursor-pointer border border-[#F0E2E0] disabled:opacity-50"
                    title="읽을 책에서 삭제"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 어디서 · 어떻게 수정 모달 */}
      {editing && (
        <div className="fixed inset-0 bg-[#2A2520]/35 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white max-w-sm w-full p-6 rounded-2xl border border-[#EAE0CE] shadow-2xl">
            <h3 className="font-semibold text-[15px] mb-1 text-[#2A2520]">읽을 책 메모 고치기</h3>
            <p className="text-[11px] text-[#857A6C] mb-4 truncate">“{editing.title}”</p>

            <div className="mb-4">
              <div className="flex items-baseline justify-between mb-1.5">
                <p className="text-[11px] font-medium text-[#6B6157]">
                  왜 이 책을 읽고 싶었나요? <span className="text-[#9C9284] font-normal">(선택)</span>
                </p>
                <span className="text-[9.5px] text-[#B3A899] tabular-nums">{editMemo.length}/{WISH_MEMO_MAX}</span>
              </div>
              <textarea
                value={editMemo}
                onChange={e => setEditMemo(e.target.value.slice(0, WISH_MEMO_MAX))}
                placeholder="예: 서점에서 첫 문장을 읽고 끌렸어요."
                maxLength={WISH_MEMO_MAX}
                rows={3}
                className="w-full p-3 bg-[#FDF9F0] border border-[#EAE0CE] rounded-lg text-[12.5px] leading-relaxed resize-none focus:outline-none focus:border-[#55715E] focus:bg-white placeholder:text-[#B3A899]"
              />
            </div>

            <p className="text-[11px] font-medium text-[#6B6157] mb-1.5">어디서 읽을까요? <span className="text-[#9C9284] font-normal">(여러 개 선택 가능)</span></p>
            <ChipGroup options={READ_SOURCE_OPTIONS} values={editSources} onToggle={toggleEditSource} ariaLabel="어디서 읽을지" />
            {editSources.includes(CUSTOM_SOURCE_LABEL) && (
              <input
                type="text"
                value={editSourceCustom}
                onChange={e => setEditSourceCustom(e.target.value)}
                placeholder="예: 회사 앞 작은 서점"
                maxLength={30}
                className="mt-2 w-full p-2.5 bg-[#FDF9F0] border border-[#EAE0CE] rounded-lg text-[12.5px] focus:outline-none focus:border-[#55715E] focus:bg-white"
              />
            )}

            <p className="text-[11px] font-medium text-[#6B6157] mb-1.5 mt-4">어떻게 읽을까요? <span className="text-[#9C9284] font-normal">(여러 개 선택 가능)</span></p>
            <ChipGroup options={READ_FORMAT_OPTIONS} values={editFormats} onToggle={toggleEditFormat} ariaLabel="어떻게 읽을지" />

            <div className="flex gap-2 mt-5">
              <button
                onClick={() => setEditing(null)}
                className="flex-1 py-2.5 bg-white border border-[#EAE0CE] rounded-xl text-[11px] font-medium text-[#6B6157] cursor-pointer hover:bg-[#FDF9F0]"
              >
                취소
              </button>
              <button
                onClick={saveEdit}
                disabled={busyId === editing.id}
                className="flex-1 py-2.5 bg-[#2A2520] text-white rounded-xl text-[11px] font-semibold hover:bg-[#3B352E] cursor-pointer disabled:opacity-60 flex items-center justify-center gap-1.5"
              >
                {busyId === editing.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                저장
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// 책등 꾸미기 — 미리보기 · 책등 표시 제목 · 배경색(팔레트 · 표지 색 · 유사 톤 추천 · 컬러 피커)
// 등록 폼 · 도서 상세 · 완독 모달이 같은 모양을 함께 쓴다.
const SpineStyleEditor = ({
  title, fallbackTitle, onTitleChange, color, onColorChange,
  textColor = '', onTextColorChange,
  coverUrl = '', spineImage = '', onSpineImageChange
}: any) => {
  const current = String(color || '#55715E');
  // 예전 기본값(#FFFFFF)은 '자동'으로 보고 밝기에 맞춰 글씨색을 정한다
  const explicitText = String(textColor || '').toUpperCase();
  const autoTextColor = spineTextColor(current);
  const previewTextColor = explicitText && explicitText !== '#FFFFFF' && explicitText !== SPINE_TEXT_LIGHT
    ? textColor
    : autoTextColor;
  const [coverColors, setCoverColors] = useState<string[]>([]);
  const [isImageBusy, setIsImageBusy] = useState(false);
  const [imageNotice, setImageNotice] = useState('');
  const spineFileRef = useRef<any>(null);
  const harmony = buildHarmonyPalette(current);

  // 표지에서 뽑은 색 — 캔버스를 못 읽으면(CORS) 조용히 기본 팔레트만 보여준다
  useEffect(() => {
    let alive = true;
    if (!coverUrl) {
      setCoverColors([]);
      return;
    }
    extractCoverPalette(coverUrl).then(colors => {
      if (alive) setCoverColors(colors);
    });
    return () => { alive = false; };
  }, [coverUrl]);

  const pickColor = (next: string) => {
    onColorChange(next);
    // 색을 새로 고르면 글자색도 그 색에 맞는 대비로 자동 조정
    if (!onTextColorChange) return;
    if (!textColor || textColor === '#FFFFFF' || textColor === '#FFFDF6' || textColor === '#2A2520') {
      onTextColorChange(spineTextColor(next));
    }
  };

  const handleSpineImageFile = async (e: any) => {
    const file = e.target.files?.[0];
    if (!file || !onSpineImageChange) return;
    if (!String(file.type).startsWith('image/')) {
      setImageNotice('사진 파일만 올릴 수 있어요.');
      return;
    }
    setIsImageBusy(true);
    setImageNotice('');
    try {
      // Firestore 문서 크기 제한(1MB)에 걸리지 않도록 긴 쪽 1000px·JPEG로 줄여 저장
      let dataUrl = await fileToCompressedDataUrl(file, 1000, 1000, 0.72);
      if (dataUrlKilobytes(dataUrl) > 320) {
        dataUrl = await fileToCompressedDataUrl(file, 900, 900, 0.55);
      }
      const sizeKb = dataUrlKilobytes(dataUrl);
      onSpineImageChange(dataUrl);
      setImageNotice(sizeKb > 320
        ? `사진을 저장했어요. (약 ${sizeKb}KB · 조금 큼)`
        : `책등 사진을 저장했어요. (약 ${sizeKb}KB)`);
    } catch {
      setImageNotice('사진을 읽지 못했어요. 다른 사진으로 다시 시도해 주세요.');
    }
    setIsImageBusy(false);
    if (spineFileRef.current) spineFileRef.current.value = '';
  };

  const PaletteRow = ({ colors, label, hint }: any) => {
    if (!colors || colors.length === 0) return null;
    return (
      <div className="mb-2.5">
        <p className="text-[9.5px] text-[#857A6C] mb-1">
          {label}
          {hint ? <span className="text-[#A79C8C]"> {hint}</span> : null}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {colors.map((c: string) => {
            const isActive = current.toLowerCase() === c.toLowerCase();
            return (
              <button
                key={`${label}-${c}`}
                type="button"
                aria-label={`책등 색 ${c}`}
                aria-pressed={isActive}
                onClick={() => pickColor(c)}
                className={`w-7 h-7 rounded-full cursor-pointer transition-all ${isActive
                  ? 'ring-2 ring-[#2A2520]/45 ring-offset-2 ring-offset-[#FDF9F0] scale-105'
                  : 'ring-1 ring-inset ring-black/10 hover:scale-110'}`}
                style={{ backgroundColor: c }}
              />
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col items-center justify-center p-5 bg-[#FDF9F0] rounded-xl border border-[#F1E9DB] gap-3">
        <span className="text-[10px] tracking-[0.12em] text-[#9C9284]">서재에 꽂힐 책등 미리보기</span>
        <div
          className="book-spine w-full max-w-xs h-10 flex items-center justify-center px-4 overflow-hidden"
          style={{ backgroundColor: current }}
        >
          {spineImage ? (
            <>
              <img src={spineImage} alt="책등 실사 미리보기" className="absolute inset-0 w-full h-full object-cover" />
              <span className="relative z-10 text-[10px] text-[#FFFDF6] spine-photo-text tracking-[0.08em]">실사 책등</span>
            </>
          ) : (
            <span className="font-semibold text-[13px] truncate" style={{ color: previewTextColor }}>
              {title || fallbackTitle || '책등 제목'}
            </span>
          )}
        </div>
        <span className="text-[9.5px] text-[#A79C8C] tabular-nums tracking-[0.06em]">{current.toUpperCase()}</span>
      </div>

      <div>
        <label className="block text-[11px] font-medium text-[#6B6157] mb-1">책등 표시 제목 (길면 줄여주세요)</label>
        <input
          type="text"
          value={title}
          maxLength={40}
          onChange={e => onTitleChange(e.target.value)}
          className="w-full p-2.5 bg-[#FDF9F0] border border-[#EAE0CE] rounded-lg text-[13px] focus:outline-none focus:border-[#55715E] focus:bg-white"
        />
      </div>

      <div>
        <label className="block text-[11px] font-medium text-[#6B6157] mb-1.5">책등 배경색</label>
        <PaletteRow colors={SPINE_COLORS} label="기본 팔레트" />
        <PaletteRow colors={coverColors} label="표지에서 뽑은 색" hint="(표지 이미지를 읽은 색이에요)" />
        <PaletteRow colors={harmony} label="지금 색에서 나온 추천" hint="(명도·채도·유사 색조)" />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] text-[#857A6C] mb-1">직접 고르기</label>
            <input
              type="color"
              value={current}
              aria-label="책등 배경색 직접 고르기"
              onChange={e => pickColor(e.target.value)}
              className="w-full h-10 bg-white border border-[#EAE0CE] rounded-lg p-1 cursor-pointer"
            />
            <span className="block text-[9.5px] text-[#9C9284] mt-1 tabular-nums tracking-[0.06em]">{current.toUpperCase()}</span>
          </div>
          <div>
            <label className="block text-[10px] text-[#857A6C] mb-1">글자색</label>
            {onTextColorChange ? (
              <>
                <input
                  type="color"
                  value={previewTextColor}
                  aria-label="책등 글자색"
                  onChange={e => onTextColorChange(e.target.value)}
                  className="w-full h-10 bg-white border border-[#EAE0CE] rounded-lg p-1 cursor-pointer"
                />
                <span className="block text-[9.5px] text-[#9C9284] mt-1 tabular-nums tracking-[0.06em]">{String(previewTextColor).toUpperCase()}</span>
              </>
            ) : (
              <>
                <div
                  className="w-full h-10 rounded-lg border border-[#EAE0CE] flex items-center justify-center text-[10px] font-semibold"
                  style={{ backgroundColor: current, color: previewTextColor }}
                >
                  자동
                </div>
                <span className="block text-[9.5px] text-[#9C9284] mt-1">밝기에 맞춰 자동 선택</span>
              </>
            )}
          </div>
        </div>
        <p className="text-[9.5px] leading-relaxed text-[#A79C8C] mt-1.5">
          밝은 책등에는 어두운 글씨가 자동으로 붙어 잘 보여요.
        </p>
      </div>

      {onSpineImageChange && (
        <div className="pt-3 border-t border-[#F3ECDF]">
          <label className="block text-[11px] font-medium text-[#6B6157] mb-1.5">
            책등 실사 사진 <span className="text-[#9C9284] font-normal">(선택)</span>
          </label>
          {spineImage ? (
            <div className="flex items-center gap-2.5">
              <img
                src={spineImage}
                alt="책등 실사 사진"
                className="h-12 w-24 object-cover rounded-md border border-[#EAE0CE] bg-white flex-shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] text-[#6B6157]">책등 사진이 등록되어 있어요.</p>
                <p className="text-[9.5px] text-[#A79C8C] tabular-nums mt-0.5">약 {dataUrlKilobytes(spineImage)}KB</p>
              </div>
              <button
                type="button"
                onClick={() => { onSpineImageChange(''); setImageNotice(''); }}
                className="flex-shrink-0 text-[10px] text-[#9A5B5B] bg-[#FBF5EF] border border-[#F0E2E0] rounded-lg px-2.5 py-1.5 cursor-pointer hover:bg-[#F7EDEC] transition-colors"
              >
                삭제
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => spineFileRef.current?.click()}
              disabled={isImageBusy}
              className="w-full py-2.5 rounded-xl border border-dashed border-[#DED4C3] bg-[#FCF6E9] text-[11px] text-[#7B5E43] font-medium cursor-pointer hover:bg-[#FCF5E4] transition-colors disabled:opacity-60 flex items-center justify-center gap-1.5"
            >
              {isImageBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
              책등 사진 올리기
            </button>
          )}
          <input
            type="file"
            accept="image/*"
            ref={spineFileRef}
            className="hidden"
            onChange={handleSpineImageFile}
          />
          <p className="text-[9.5px] leading-relaxed text-[#A79C8C] mt-1.5">
            상단의 ‘책등’ 버튼을 실사로 두면 사진이 있는 책만 실사 책등으로 보여요. 사진은 자동으로 줄여 저장합니다.
          </p>
          {imageNotice && <p className="text-[9.5px] text-[#7B5E43] mt-1">{imageNotice}</p>}
        </div>
      )}
    </div>
  );
};

// [4] 책 정보 작성 뷰 (상태 선택 · 책등 컬러 · 읽을 책 필드)
const BookAddFormView = ({ user, initialBook, defaultStatus = 'reading', onSaved }: any) => {
  const [status, setStatus] = useState<'finished' | 'reading' | 'wishlist'>(defaultStatus);
  const [bookData, setBookData] = useState({
    title: initialBook?.title || '',
    displayTitle: initialBook?.title || '',
    authors: initialBook?.authors || '',
    publisher: initialBook?.publisher || '',
    isbn: initialBook?.isbn || '',
    pageCount: initialBook?.pageCount || 280,
    spineColor: getRandomColor(),
    textColor: '#FFFFFF',
    spineImage: '',
    startDate: todayLocalKey(),
    endDate: todayLocalKey(),
    thumbnail: initialBook?.thumbnail || null
  });

  const [readSources, setReadSources] = useState<string[]>([]);
  const [customSource, setCustomSource] = useState('');
  const [readFormats, setReadFormats] = useState<string[]>([]);
  const [wishMemo, setWishMemo] = useState(wishMemoOf(initialBook));
  const [isSaving, setIsSaving] = useState(false);

  const toggleReadSource = (option: string) =>
    setReadSources(prev => prev.includes(option) ? prev.filter(v => v !== option) : [...prev, option]);
  const toggleReadFormat = (option: string) =>
    setReadFormats(prev => prev.includes(option) ? prev.filter(v => v !== option) : [...prev, option]);

  const resolvedSources = composeMultiValue(readSources, customSource);

  const handleSave = async () => {
    if (!user) return alert("로그인 정보를 확인해주세요.");
    if (status === 'wishlist' && readSources.includes(CUSTOM_SOURCE_LABEL) && !customSource.trim()) {
      return alert('어디서 읽을지 직접 입력해 주세요!');
    }
    if (status === 'finished' && bookData.startDate && bookData.endDate && bookData.endDate < bookData.startDate) {
      return alert('다 읽은 날이 읽기 시작한 날보다 빨라요. 날짜를 한 번만 확인해 주세요.');
    }
    setIsSaving(true);
    try {
      const newBookRef = doc(collection(db, 'users', user.uid, 'books'));
      const today = todayLocalKey();
      const base: any = {
        ...bookData,
        id: newBookRef.id,
        status,
        rating: 0,
        review: '',
        noteHtml: '',
        createdAt: Date.now()
      };

      const formats = composeMultiValue(readFormats, '');
      let finalBook: any;
      if (status === 'wishlist') {
        finalBook = {
          ...base,
          currentPage: 0,
          startDate: '',
          endDate: '',
          readSource: resolvedSources,
          readFormat: formats,
          wishMemo: wishMemo.trim()
        };
      } else if (status === 'reading') {
        finalBook = { ...base, currentPage: 0, startDate: bookData.startDate || today, endDate: '', readFormat: formats };
      } else {
        finalBook = {
          ...base,
          currentPage: bookData.pageCount,
          startDate: bookData.startDate || '',
          endDate: bookData.endDate || today,
          readFormat: formats
        };
      }

      await setDoc(newBookRef, finalBook);
      onSaved(finalBook);
    } catch (e) {
      console.error(e);
      alert("도서 저장에 실패했습니다.");
    }
    setIsSaving(false);
  };

  const saveLabel =
    status === 'finished' ? '다 읽은 책으로 꽂기'
      : status === 'reading' ? '지금 읽기 시작하기 (내 책상으로)'
        : '읽을 책으로 담기';

  return (
    <div className="max-w-md mx-auto space-y-5">
      <PageHeader
        icon={<BookKey className="w-4 h-4" />}
        title="서재 등록 정보"
        desc="어디에 꽂을지 정하고, 읽은 기간과 책등 색상을 함께 적어 두세요."
      />

      <div className="bg-white p-6 rounded-2xl border border-[#EAE0CE] space-y-5">
        {/* 상태 선택 */}
        <div>
          <label className="block text-[11px] font-medium text-[#6B6157] mb-1.5">어디에 담을까요?</label>
          <div className="grid grid-cols-3 gap-1.5">
            {([
              { key: 'finished', label: '다 읽은 책' },
              { key: 'reading', label: '읽는 중' },
              { key: 'wishlist', label: '읽을 책' }
            ] as const).map(opt => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setStatus(opt.key)}
                className={`py-2.5 rounded-xl text-[11px] transition-colors cursor-pointer border ${status === opt.key
                  ? 'bg-[#EBF1E6] border-[#D8E2D3] text-[#3E5546] font-semibold shadow-[inset_0_0_0_1px_rgba(79,99,84,0.12)]'
                  : 'bg-[#FFFCF4] border-[#EAE0CE] text-[#857A6C] font-medium hover:bg-[#F7F2E6]'}`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {status === 'wishlist' ? (
          <div className="flex items-center gap-3.5 p-4 bg-[#FDF9F0] rounded-xl border border-[#F1E9DB]">
            {bookData.thumbnail ? (
              <img src={bookData.thumbnail} alt="cover" className="w-14 object-cover rounded shadow-sm border border-[#EAE0CE] flex-shrink-0" style={{ height: '84px' }} />
            ) : (
              <div className="w-14 bg-white rounded flex items-center justify-center text-[9px] text-[#9C9284] flex-shrink-0 border border-[#EAE0CE]" style={{ height: '84px' }}>
                표지 없음
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[12.5px] font-semibold text-[#2A2520] line-clamp-2 leading-snug">{bookData.title}</p>
              <p className="text-[10.5px] text-[#857A6C] truncate mt-1">{[bookData.authors, bookData.publisher].filter(Boolean).join(' · ')}</p>
            </div>
          </div>
        ) : (
          <>
            {/* 책등 미리보기 · 표시 제목 · 배경색(팔레트 + 컬러 피커) */}
            <SpineStyleEditor
              title={bookData.displayTitle}
              fallbackTitle={bookData.title}
              onTitleChange={(v: string) => setBookData((prev: any) => ({ ...prev, displayTitle: v }))}
              color={bookData.spineColor}
              onColorChange={(v: string) => setBookData((prev: any) => ({ ...prev, spineColor: v }))}
              textColor={bookData.textColor}
              onTextColorChange={(v: string) => setBookData((prev: any) => ({ ...prev, textColor: v }))}
              coverUrl={bookData.thumbnail || ''}
              spineImage={bookData.spineImage}
              onSpineImageChange={(v: string) => setBookData((prev: any) => ({ ...prev, spineImage: v }))}
            />
          </>
        )}

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-[11px] font-medium text-[#6B6157]">총 페이지 수 (쪽수)</label>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setBookData(p => ({ ...p, pageCount: Math.max(10, p.pageCount - 10) }))}
                className="text-[10px] bg-[#F7F2E6] text-[#6B6157] px-2 py-1 rounded-md border border-[#EAE0CE] cursor-pointer hover:bg-[#F1E9DB]"
              >
                -10
              </button>
              <button
                type="button"
                onClick={() => setBookData(p => ({ ...p, pageCount: p.pageCount + 10 }))}
                className="text-[10px] bg-[#F7F2E6] text-[#6B6157] px-2 py-1 rounded-md border border-[#EAE0CE] cursor-pointer hover:bg-[#F1E9DB]"
              >
                +10
              </button>
            </div>
          </div>
          <input
            type="number"
            value={bookData.pageCount}
            onChange={e => setBookData({ ...bookData, pageCount: Number(e.target.value) })}
            className="w-full p-2.5 bg-[#FDF9F0] border border-[#EAE0CE] rounded-lg text-[13px] font-semibold tabular-nums focus:outline-none focus:border-[#55715E] focus:bg-white"
          />
        </div>

        {/* 읽은 기간 — 한 화면에서 바로 적는다 */}
        {status !== 'wishlist' && (
          <div className="pt-4 border-t border-[#F3ECDF]">
            <p className="text-[11px] font-medium text-[#6B6157] mb-2">
              읽은 기간 <span className="text-[#9C9284] font-normal">(나중에 고쳐도 돼요)</span>
            </p>
            <div className={`grid gap-3 ${status === 'finished' ? 'grid-cols-2' : 'grid-cols-1'}`}>
              <div>
                <label className="block text-[10.5px] text-[#857A6C] mb-1">읽기 시작한 날</label>
                <input
                  type="date"
                  value={bookData.startDate}
                  onChange={e => setBookData({ ...bookData, startDate: e.target.value })}
                  className="w-full p-2.5 bg-[#FDF9F0] border border-[#EAE0CE] rounded-lg text-[12px] focus:outline-none focus:border-[#55715E] focus:bg-white"
                />
              </div>
              {status === 'finished' && (
                <div>
                  <label className="block text-[10.5px] text-[#857A6C] mb-1">다 읽은 날</label>
                  <input
                    type="date"
                    value={bookData.endDate}
                    onChange={e => {
                      const value = e.target.value;
                      // 완독일을 시작일보다 앞당기면 시작일도 함께 맞춘다 (하루에 읽은 책이 흔하다)
                      setBookData(prev => ({
                        ...prev,
                        endDate: value,
                        startDate: (!prev.startDate || (value && prev.startDate > value)) ? value : prev.startDate
                      }));
                    }}
                    className="w-full p-2.5 bg-[#FDF9F0] border border-[#EAE0CE] rounded-lg text-[12px] focus:outline-none focus:border-[#55715E] focus:bg-white"
                  />
                </div>
              )}
            </div>
            <p className="text-[10px] text-[#9C9284] mt-2 leading-relaxed">
              다 읽은 날을 기준으로 독서통계의 ‘이번 달 읽은 책’이 정해지고, 영수증 날짜에도 이 날이 찍혀요.
            </p>
          </div>
        )}

        {/* 읽기 방식(소스) — 모든 상태에서 선택 사항 */}
        <div className="pt-4 border-t border-[#F3ECDF]">
          <p className="text-[11px] font-medium text-[#6B6157] mb-1.5">
            어떻게 읽었나요? <span className="text-[#9C9284] font-normal">(선택 · 영수증 SOURCE에 표시)</span>
          </p>
          <ChipGroup options={READ_FORMAT_OPTIONS} values={readFormats} onToggle={toggleReadFormat} ariaLabel="읽기 방식" />
        </div>

        {/* 읽을 책 전용 필드 */}
        {status === 'wishlist' && (
          <div className="pt-4 border-t border-[#F3ECDF] space-y-4">
            {/* 왜 담아두었는지 — 나중에 펼칠 때 마음이 이어지도록 */}
            <div>
              <div className="flex items-baseline justify-between mb-1.5">
                <p className="text-[11px] font-medium text-[#6B6157]">
                  왜 이 책을 읽고 싶었나요? <span className="text-[#9C9284] font-normal">(선택)</span>
                </p>
                <span className="text-[9.5px] text-[#B3A899] tabular-nums">{wishMemo.length}/{WISH_MEMO_MAX}</span>
              </div>
              <textarea
                value={wishMemo}
                onChange={e => setWishMemo(e.target.value.slice(0, WISH_MEMO_MAX))}
                placeholder="예: 서점에서 첫 문장을 읽고 끌렸어요. 친구가 두 번이나 추천해 줬어요."
                maxLength={WISH_MEMO_MAX}
                rows={3}
                className="w-full p-3 bg-[#FDF9F0] border border-[#EAE0CE] rounded-lg text-[12.5px] leading-relaxed resize-none focus:outline-none focus:border-[#55715E] focus:bg-white placeholder:text-[#B3A899]"
              />
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#6B6157] mb-1.5">어디서 읽을까요? <span className="text-[#9C9284] font-normal">(여러 개 선택 가능)</span></p>
              <ChipGroup options={READ_SOURCE_OPTIONS} values={readSources} onToggle={toggleReadSource} ariaLabel="어디서 읽을지" />
              {readSources.includes(CUSTOM_SOURCE_LABEL) && (
                <input
                  type="text"
                  value={customSource}
                  onChange={e => setCustomSource(e.target.value)}
                  placeholder="예: 회사 앞 작은 서점"
                  maxLength={30}
                  className="mt-2 w-full p-2.5 bg-[#FDF9F0] border border-[#EAE0CE] rounded-lg text-[12.5px] focus:outline-none focus:border-[#55715E] focus:bg-white"
                />
              )}
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-[#F3ECDF] space-y-2">
          <button
            onClick={handleSave}
            disabled={isSaving}
            className={`w-full py-3.5 rounded-xl font-semibold text-[12px] cursor-pointer flex items-center justify-center gap-2 transition-colors ${status === 'finished'
              ? 'bg-[#55715E] hover:bg-[#48624F] text-white shadow-[0_4px_12px_-6px_rgba(79,99,84,0.6)]'
              : status === 'wishlist'
                ? 'bg-[#7B5E43] hover:bg-[#6B5139] text-white shadow-[0_4px_12px_-6px_rgba(123,94,67,0.55)]'
                : 'bg-[#2A2520] hover:bg-[#3B352E] text-white'}`}
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : status === 'wishlist' ? <Bookmark className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            {saveLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── 영수증 PNG 저장 ───────────────────────────────────────────────────────
const RECEIPT_FONT = "'Pretendard', 'Apple SD Gothic Neo', -apple-system, BlinkMacSystemFont, sans-serif";

// 외부 표지 이미지는 CORS가 막혀 있으면 null을 돌려준다 → 표지 없이 그려 캔버스 오염을 피한다
const loadCoverForCanvas = (url?: string | null): Promise<HTMLImageElement | null> => {
  if (!url) return Promise.resolve(null);
  return new Promise(resolve => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    let settled = false;
    const finish = (value: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    const timer = setTimeout(() => finish(null), 5000);
    img.onload = () => { clearTimeout(timer); finish(img.naturalWidth > 0 ? img : null); };
    img.onerror = () => { clearTimeout(timer); finish(null); };
    img.src = url;
  });
};

const wrapCanvasText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] => {
  const lines: string[] = [];
  String(text || '').split(/\n/).forEach(paragraph => {
    let line = '';
    Array.from(paragraph).forEach(ch => {
      const next = line + ch;
      if (line && ctx.measureText(next).width > maxWidth) {
        lines.push(line);
        line = ch;
      } else {
        line = next;
      }
    });
    lines.push(line);
  });
  return lines;
};

type ReceiptCanvasInput = {
  book: any;
  rating: number;
  review: string;
  noteText?: string;
  dateLabel: string;
  formats: string[];
  cover: HTMLImageElement | null;
};

// 영수증을 화면과 같은 내용으로 캔버스에 직접 그린다 (DOM 캡처 라이브러리 없이 동작)
const buildReceiptCanvas = ({ book, rating, review, noteText = '', dateLabel, formats, cover }: ReceiptCanvasInput): HTMLCanvasElement => {
  const W = 760;
  const PAD = 56;
  const innerW = W - PAD * 2;
  const coverW = 150;
  const coverH = 214;
  const WORK_H = 2600;
  const work = document.createElement('canvas');
  work.width = W * 2;
  work.height = WORK_H * 2;
  const ctx = work.getContext('2d') as CanvasRenderingContext2D;
  ctx.scale(2, 2);
  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(0, 0, W, WORK_H);

  const setFont = (size: number, weight = '400') => {
    ctx.font = `${weight} ${size}px ${RECEIPT_FONT}`;
  };
  const dashed = (y: number) => {
    ctx.strokeStyle = '#E4DACB';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(PAD, y);
    ctx.lineTo(W - PAD, y);
    ctx.stroke();
    ctx.setLineDash([]);
  };

  setFont(23, '600');
  const titleLines = wrapCanvasText(ctx, book?.title || '제목 없음', innerW - 16).slice(0, 3);
  setFont(13.5);
  const authorLines = wrapCanvasText(ctx, book?.authors || '저자 미상', innerW).slice(0, 2);
  const reviewText = (review || '').trim();
  setFont(14);
  const reviewLines = reviewText ? wrapCanvasText(ctx, `“${reviewText}”`, innerW - 40).slice(0, 14) : [];
  // 독서 노트 — 길면 30줄까지 담고 넘치면 말줄임
  const notePlain = (noteText || '').trim();
  setFont(13);
  const noteWrapAll = notePlain ? wrapCanvasText(ctx, notePlain, innerW - 40) : [];
  const NOTE_MAX_LINES = 30;
  const noteLines = noteWrapAll.length > NOTE_MAX_LINES
    ? [...noteWrapAll.slice(0, NOTE_MAX_LINES - 1), `${noteWrapAll[NOTE_MAX_LINES - 1]} …`]
    : noteWrapAll;
  const sourceText = formats.length > 0 ? formats.join(' · ') : '—';
  setFont(13.5, '500');
  const sourceLines = wrapCanvasText(ctx, sourceText, innerW - 120).slice(0, 2);

  let y = 48;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2A2520';
  setFont(13, '600');
  (ctx as any).letterSpacing = '4px';
  ctx.fillText('READING RECEIPT', W / 2, y);
  (ctx as any).letterSpacing = '0px';
  y += 22;
  setFont(12);
  ctx.fillStyle = '#9C9284';
  ctx.fillText(dateLabel, W / 2, y);
  y += 14;
  dashed(y);
  y += 30;

  // 표지
  const coverX = (W - coverW) / 2;
  if (cover) {
    ctx.save();
    const r = 4;
    ctx.beginPath();
    ctx.moveTo(coverX + r, y);
    ctx.arcTo(coverX + coverW, y, coverX + coverW, y + coverH, r);
    ctx.arcTo(coverX + coverW, y + coverH, coverX, y + coverH, r);
    ctx.arcTo(coverX, y + coverH, coverX, y, r);
    ctx.arcTo(coverX, y, coverX + coverW, y, r);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(cover, coverX, y, coverW, coverH);
    ctx.restore();
    ctx.strokeStyle = '#EAE0CE';
    ctx.lineWidth = 1;
    ctx.strokeRect(coverX + 0.5, y + 0.5, coverW - 1, coverH - 1);
  } else {
    ctx.fillStyle = '#F8F2E4';
    ctx.fillRect(coverX, y, coverW, coverH);
    ctx.strokeStyle = '#E7D8C2';
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(coverX + 0.5, y + 0.5, coverW - 1, coverH - 1);
    ctx.setLineDash([]);
    ctx.fillStyle = '#A8977E';
    setFont(12);
    ctx.fillText('표지 없음', W / 2, y + coverH / 2 + 4);
  }
  y += coverH + 34;

  // 제목 · 저자 · 쪽수
  ctx.fillStyle = '#2A2520';
  setFont(23, '600');
  titleLines.forEach(line => { ctx.fillText(line, W / 2, y); y += 31; });
  y += 6;
  ctx.fillStyle = '#857A6C';
  setFont(13.5);
  authorLines.forEach(line => { ctx.fillText(line, W / 2, y); y += 19; });
  y += 12;
  const totalPages = Number(book?.pageCount) || 0;
  ctx.fillText(book?.status === 'finished' ? `총 ${totalPages}쪽 완독` : `총 ${totalPages}쪽`, W / 2, y);
  y += 14;
  dashed(y);
  y += 30;

  // SOURCE · RATING
  const safeRating = normalizeRating(rating);
  ctx.textAlign = 'left';
  setFont(11, '500');
  ctx.fillStyle = '#857A6C';
  ctx.fillText('SOURCE', PAD, y);
  ctx.textAlign = 'right';
  setFont(13.5, '500');
  ctx.fillStyle = '#423B33';
  sourceLines.forEach((line, i) => ctx.fillText(line, W - PAD, y + i * 18));
  y += 26;
  ctx.textAlign = 'left';
  setFont(11, '500');
  ctx.fillStyle = '#857A6C';
  ctx.fillText('RATING', PAD, y);
  if (safeRating > 0) {
    const labelW = ctx.measureText('RATING').width;
    setFont(11, '600');
    ctx.fillStyle = '#7B5E43';
    ctx.fillText(`${formatRatingValue(safeRating)}점`, PAD + labelW + 7, y);
  }
  // 별 5개 — 0.5점은 별을 반만 칠해 화면과 같게 그린다
  setFont(15, '600');
  const starW = ctx.measureText('★').width;
  const starGap = 2.5;
  const starTotalW = starW * 5 + starGap * 4;
  let starX = W - PAD - starTotalW;
  ctx.textAlign = 'left';
  for (let star = 1; star <= 5; star++) {
    const fill = Math.max(0, Math.min(1, safeRating - (star - 1)));
    ctx.fillStyle = '#DED4C3';
    ctx.fillText('★', starX, y + 1);
    if (fill > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(starX, y - 16, starW * fill + 0.4, 22);
      ctx.clip();
      ctx.fillStyle = '#7B5E43';
      ctx.fillText('★', starX, y + 1);
      ctx.restore();
    }
    starX += starW + starGap;
  }
  y += 26;

  // 한줄평 — 줄바꿈을 살리고 가운데로 모아 그린다
  if (reviewLines.length > 0) {
    dashed(y);
    y += 26;
    ctx.textAlign = 'left';
    setFont(10, '500');
    ctx.fillStyle = '#9C9284';
    ctx.fillText('ONE-LINE REVIEW', PAD, y);
    y += 12;
    const boxHeight = reviewLines.length * 22 + 22;
    ctx.fillStyle = '#F8F6F0';
    ctx.fillRect(PAD, y, innerW, boxHeight);
    ctx.fillStyle = '#423B33';
    setFont(14);
    ctx.textAlign = 'center';
    reviewLines.forEach((line, i) => ctx.fillText(line, W / 2, y + 25 + i * 22));
    y += boxHeight + 26;
  }

  // 독서 노트(AI 정리·내 기록) — 켰을 때만 담긴다
  if (noteLines.length > 0) {
    dashed(y);
    y += 26;
    ctx.textAlign = 'left';
    setFont(10, '500');
    ctx.fillStyle = '#9C9284';
    ctx.fillText('READING NOTE', PAD, y);
    y += 12;
    const noteBoxHeight = noteLines.length * 20 + 22;
    ctx.fillStyle = '#F8F6F0';
    ctx.fillRect(PAD, y, innerW, noteBoxHeight);
    ctx.fillStyle = '#423B33';
    setFont(13);
    noteLines.forEach((line, i) => ctx.fillText(line, PAD + 18, y + 24 + i * 20));
    y += noteBoxHeight + 26;
  }

  // 푸터
  dashed(y);
  y += 26;
  ctx.textAlign = 'center';
  setFont(9.5, '500');
  ctx.fillStyle = '#9C9284';
  (ctx as any).letterSpacing = '3px';
  ctx.fillText('THANK YOU FOR READING', W / 2, y);
  (ctx as any).letterSpacing = '0px';
  y += 12;

  // 그린 만큼만 잘라내고 점선 테두리를 두른다
  const finalHeight = Math.ceil(y + 30);
  const out = document.createElement('canvas');
  out.width = W * 2;
  out.height = finalHeight * 2;
  const octx = out.getContext('2d') as CanvasRenderingContext2D;
  octx.drawImage(work, 0, 0);
  octx.scale(2, 2);
  octx.strokeStyle = '#DED4C3';
  octx.lineWidth = 1.5;
  octx.setLineDash([6, 6]);
  octx.strokeRect(14, 14, W - 28, finalHeight - 28);
  return out;
};

const canvasToPngBlob = (canvas: HTMLCanvasElement): Promise<Blob | null> => new Promise(resolve => {
  try {
    canvas.toBlob(blob => resolve(blob), 'image/png');
  } catch (e) {
    // 표지 이미지가 캔버스를 오염시킨 경우(SecurityError) — 호출한 쪽에서 표지 없이 다시 시도한다
    console.warn('영수증 PNG 변환에 실패했습니다.', e);
    resolve(null);
  }
});

const downloadBlobFile = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
};

// ── 등장인물 정리 · 관계도 (읽는 중인 책) ─────────────────────────────
const newId = (prefix: string) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

const characterTagLabel = (person: any): string => {
  const value = String(person?.tag || '').trim();
  return value;
};

const RelationshipGraph = ({ characters, relations, onClose }: any) => {
  const people = (Array.isArray(characters) ? characters : []).filter((p: any) => String(p?.name || '').trim());
  const nodes = people.map((person: any, index: number) => {
    const total = Math.max(people.length, 1);
    const angle = (Math.PI * 2 * index) / total - Math.PI / 2;
    const radius = total <= 4 ? 78 : total <= 7 ? 96 : 112;
    return {
      ...person,
      x: 160 + radius * Math.cos(angle),
      y: 168 + radius * Math.sin(angle)
    };
  });
  const byId = new Map(nodes.map((n: any) => [n.id, n]));
  const edges = (Array.isArray(relations) ? relations : [])
    .map((rel: any) => ({ ...rel, from: byId.get(rel.from), to: byId.get(rel.to) }))
    .filter((rel: any) => rel.from && rel.to);

  return (
    <div className="fixed inset-0 bg-[#2A2520]/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#FDF9F0] w-full max-w-md rounded-2xl border border-[#EAE0CE] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#F1E9DB] bg-white">
          <div>
            <p className="text-[9.5px] tracking-[0.2em] text-[#A79C8C]">CHARACTER MAP</p>
            <p className="text-[13px] font-semibold text-[#2A2520]">관계도 · {nodes.length}명</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-[#857A6C] hover:bg-[#F7F2E6] cursor-pointer" aria-label="관계도 닫기">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-2">
          {nodes.length === 0 ? (
            <div className="py-16 text-center text-[11.5px] text-[#857A6C]">
              등장인물을 먼저 추가하면 관계도를 그려 드려요.
            </div>
          ) : (
            <svg viewBox="0 0 320 336" className="w-full h-auto">
              {edges.map((edge: any, index: number) => {
                const mx = (edge.from.x + edge.to.x) / 2;
                const my = (edge.from.y + edge.to.y) / 2;
                return (
                  <g key={`edge-${index}`}>
                    <line
                      x1={edge.from.x} y1={edge.from.y}
                      x2={edge.to.x} y2={edge.to.y}
                      stroke="#CDBBA1" strokeWidth="1.2" strokeDasharray="4 3"
                    />
                    {edge.label ? (
                      <text
                        x={mx} y={my - 3}
                        textAnchor="middle"
                        fontSize="7.5"
                        fill="#857A6C"
                        stroke="#FDF9F0"
                        strokeWidth="3"
                        paintOrder="stroke"
                      >
                        {String(edge.label).slice(0, 8)}
                      </text>
                    ) : null}
                  </g>
                );
              })}
              {nodes.map((node: any) => (
                <g key={`node-${node.id}`}>
                  <rect
                    x={node.x - 40} y={node.y - 13}
                    width="80" height="26" rx="9"
                    fill="#FFFFFF" stroke="#D8E2D3" strokeWidth="1.2"
                  />
                  <text x={node.x} y={node.y + 3.5} textAnchor="middle" fontSize="9.5" fill="#3E5546" fontWeight="600">
                    {String(node.name).slice(0, 7)}
                  </text>
                </g>
              ))}
            </svg>
          )}
        </div>
        <div className="px-4 py-3 border-t border-[#F1E9DB] bg-white">
          <p className="text-[10px] leading-relaxed text-[#857A6C]">
            {edges.length > 0
              ? `관계 ${edges.length}개 — 점선 위의 글자가 두 인물 사이의 관계예요.`
              : '아래에서 두 인물을 골라 관계를 적으면 관계도에 선이 그려져요.'}
          </p>
        </div>
      </div>
    </div>
  );
};

const CharactersPanel = ({ characters, relations, onChange }: any) => {
  const list = Array.isArray(characters) ? characters : [];
  const relList = Array.isArray(relations) ? relations : [];
  const [draft, setDraft] = useState<any>(null);
  const [relationDraft, setRelationDraft] = useState({ from: '', to: '', label: '' });
  const [graphOpen, setGraphOpen] = useState(false);

  const startNew = () => setDraft({ id: '', name: '', desc: '', memo: '', tagKind: 'page', tagValue: '' });
  const startEdit = (person: any) => {
    const tag = String(person.tag || '');
    const isPage = tag.startsWith('p.');
    setDraft({
      id: person.id,
      name: person.name || '',
      desc: person.desc || '',
      memo: person.memo || '',
      tagKind: isPage ? 'page' : (tag ? 'chapter' : 'page'),
      tagValue: tag ? tag.replace(/^p\.|^ch\./, '') : ''
    });
  };

  const saveDraft = () => {
    if (!draft) return;
    const name = String(draft.name || '').trim();
    if (!name) return alert('등장인물 이름을 적어 주세요.');
    const tagValue = String(draft.tagValue || '').trim();
    const tag = tagValue ? `${draft.tagKind === 'chapter' ? 'ch.' : 'p.'}${tagValue}` : '';
    const person = {
      id: draft.id || newId('char'),
      name,
      desc: String(draft.desc || '').trim(),
      memo: String(draft.memo || '').trim(),
      tag
    };
    const next = draft.id ? list.map((p: any) => (p.id === draft.id ? person : p)) : [...list, person];
    onChange({ characters: next });
    setDraft(null);
  };

  const removePerson = (person: any) => {
    if (!window.confirm(`'${person.name}'을(를) 등장인물 목록에서 지울까요?`)) return;
    const next = list.filter((p: any) => p.id !== person.id);
    const nextRelations = relList.filter((rel: any) => rel.from !== person.id && rel.to !== person.id);
    onChange({ characters: next, relations: nextRelations });
  };

  const addRelation = () => {
    if (!relationDraft.from || !relationDraft.to) return alert('두 인물을 골라 주세요.');
    if (relationDraft.from === relationDraft.to) return alert('서로 다른 두 인물을 골라 주세요.');
    const next = [...relList, {
      id: newId('rel'),
      from: relationDraft.from,
      to: relationDraft.to,
      label: String(relationDraft.label || '').trim()
    }];
    onChange({ relations: next });
    setRelationDraft({ from: '', to: '', label: '' });
  };

  const removeRelation = (id: string) => onChange({ relations: relList.filter((rel: any) => rel.id !== id) });

  return (
    <div className="space-y-3">
      <div className="bg-white rounded-2xl border border-[#EAE0CE] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#423B33] flex items-center gap-1.5">
              <HandBookmarkIcon className="w-3.5 h-3.5 text-[#C6604E]" />
              등장인물 <span className="text-[10px] font-medium text-[#857A6C]">{list.length}명</span>
            </p>
            <p className="text-[10px] text-[#9C9284] mt-0.5">이름·한줄 설명·페이지/챕터를 적어 두면 완독할 때 독서 노트에 함께 정리돼요.</p>
          </div>
          <button
            type="button"
            onClick={() => setGraphOpen(true)}
            className="flex-shrink-0 text-[10px] font-semibold text-[#55715E] bg-[#F1F5EC] border border-[#D8E2D3] rounded-full px-2.5 py-1.5 cursor-pointer hover:bg-[#E8F0E3] transition-colors"
          >
            관계도 보기
          </button>
        </div>

        {list.length === 0 ? (
          <div className="py-6 text-center rounded-xl bg-[#FDF9F0] border border-dashed border-[#E4DAC8]">
            <p className="text-[11.5px] text-[#6B6157]">아직 정리한 등장인물이 없어요.</p>
            <p className="text-[10px] text-[#9C9284] mt-1">이름이 헷갈릴 때 하나씩 적어 두면 책을 덮어도 기억에 남아요.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {list.map((person: any) => (
              <div key={person.id} className="rounded-xl border border-[#F1E9DB] bg-[#FFFCF4] px-3 py-2.5">
                <div className="flex items-start gap-2.5">
                  <span className="w-7 h-7 rounded-full bg-[#F1F5EC] border border-[#D8E2D3] text-[#55715E] text-[11px] font-semibold flex items-center justify-center flex-shrink-0">
                    {String(person.name || '?').trim().charAt(0)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-1.5">
                      <p className="text-[12.5px] font-semibold text-[#2A2520]">{person.name}</p>
                      {person.desc && <p className="text-[10.5px] text-[#857A6C] truncate">{person.desc}</p>}
                    </div>
                    {person.memo && (
                      <p className="text-[11px] text-[#5D5449] leading-[1.65] mt-1 whitespace-pre-line">{person.memo}</p>
                    )}
                    {characterTagLabel(person) && (
                      <span className="inline-block mt-1.5 text-[9.5px] text-[#7B5E43] bg-[#FCF5E4] border border-[#EADFC9] rounded-full px-2 py-0.5 tabular-nums">
                        {characterTagLabel(person)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-0.5 flex-shrink-0">
                    <button type="button" onClick={() => startEdit(person)} className="p-1.5 rounded-md text-[#857A6C] hover:bg-[#F5EFE2] cursor-pointer" aria-label={`${person.name} 수정`}>
                      <Pencil className="w-3 h-3" />
                    </button>
                    <button type="button" onClick={() => removePerson(person)} className="p-1.5 rounded-md text-[#9C9284] hover:bg-[#FBF5EF] hover:text-[#9A5B5B] cursor-pointer" aria-label={`${person.name} 삭제`}>
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {draft ? (
          <div className="rounded-xl border border-[#D8E2D3] bg-[#F8FBF4] p-3 space-y-2.5">
            <p className="text-[10px] font-semibold text-[#55715E]">{draft.id ? '등장인물 수정' : '등장인물 추가'}</p>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={draft.name}
                onChange={e => setDraft({ ...draft, name: e.target.value })}
                placeholder="이름 (예: 히스클리프)"
                className="col-span-1 p-2 bg-white border border-[#EAE0CE] rounded-lg text-[12px] focus:outline-none focus:border-[#55715E]"
              />
              <input
                type="text"
                value={draft.desc}
                onChange={e => setDraft({ ...draft, desc: e.target.value })}
                placeholder="한줄 설명 (예: 장원의 주인)"
                className="col-span-1 p-2 bg-white border border-[#EAE0CE] rounded-lg text-[12px] focus:outline-none focus:border-[#55715E]"
              />
            </div>
            <textarea
              value={draft.memo}
              onChange={e => setDraft({ ...draft, memo: e.target.value })}
              placeholder="기억하고 싶은 코멘트 (예: 처음엔 무심해 보이는데 뒤에서…) "
              rows={2}
              className="w-full p-2 bg-white border border-[#EAE0CE] rounded-lg text-[12px] leading-relaxed resize-none focus:outline-none focus:border-[#55715E]"
            />
            <div className="flex items-center gap-2">
              <div className="flex gap-1 bg-white border border-[#EAE0CE] rounded-lg p-0.5">
                {[{ k: 'page', label: '페이지' }, { k: 'chapter', label: '챕터' }].map(kind => (
                  <button
                    key={kind.k}
                    type="button"
                    onClick={() => setDraft({ ...draft, tagKind: kind.k })}
                    className={`px-2 py-1 rounded-md text-[10px] cursor-pointer transition-colors ${draft.tagKind === kind.k ? 'bg-[#55715E] text-[#FFFDF6] font-semibold' : 'text-[#857A6C] hover:bg-[#F7F2E6]'}`}
                  >
                    {kind.label}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={draft.tagValue}
                onChange={e => setDraft({ ...draft, tagValue: e.target.value })}
                placeholder={draft.tagKind === 'page' ? '12' : '3'}
                className="w-20 p-2 bg-white border border-[#EAE0CE] rounded-lg text-[12px] tabular-nums text-center focus:outline-none focus:border-[#55715E]"
              />
              <div className="ml-auto flex gap-1.5">
                <button type="button" onClick={() => setDraft(null)} className="text-[10.5px] text-[#6B6157] px-2.5 py-1.5 rounded-lg border border-[#EAE0CE] bg-white cursor-pointer hover:bg-[#F7F2E6]">
                  취소
                </button>
                <button type="button" onClick={saveDraft} className="text-[10.5px] font-semibold text-white bg-[#55715E] px-3 py-1.5 rounded-lg cursor-pointer hover:bg-[#48624F]">
                  {draft.id ? '수정' : '추가'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={startNew}
            className="w-full py-2.5 rounded-xl border border-dashed border-[#D8E2D3] bg-[#F8FBF4] text-[11px] text-[#55715E] font-medium cursor-pointer hover:bg-[#F1F5EC] transition-colors flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> 등장인물 추가
          </button>
        )}
      </div>

      {/* 관계 정리 */}
      <div className="bg-white rounded-2xl border border-[#EAE0CE] p-4 space-y-3">
        <div>
          <p className="text-[11px] font-semibold text-[#423B33] flex items-center gap-1.5">
            <Link2 className="w-3.5 h-3.5 text-[#7B5E43]" />
            인물 사이 관계 <span className="text-[10px] font-medium text-[#857A6C]">{relList.length}개</span>
          </p>
          <p className="text-[10px] text-[#9C9284] mt-0.5">관계를 적으면 관계도에 점선으로 이어져요.</p>
        </div>

        {relList.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {relList.map((rel: any) => {
              const from = list.find((p: any) => p.id === rel.from)?.name || '?';
              const to = list.find((p: any) => p.id === rel.to)?.name || '?';
              return (
                <span key={rel.id} className="inline-flex items-center gap-1 text-[10.5px] text-[#423B33] bg-[#FFFCF4] border border-[#F1E9DB] rounded-full pl-2.5 pr-1 py-1">
                  {from}{rel.label ? ` — ${rel.label}` : ' —'} {to}
                  <button
                    type="button"
                    onClick={() => removeRelation(rel.id)}
                    className="p-0.5 rounded-full text-[#A79C8C] hover:text-[#9A5B5B] cursor-pointer"
                    aria-label="관계 지우기"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </span>
              );
            })}
          </div>
        )}

        {list.length >= 2 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <select
              value={relationDraft.from}
              onChange={e => setRelationDraft({ ...relationDraft, from: e.target.value })}
              className="flex-1 min-w-[88px] p-2 bg-[#FDF9F0] border border-[#EAE0CE] rounded-lg text-[11.5px] focus:outline-none focus:border-[#55715E]"
              aria-label="관계의 첫 인물"
            >
              <option value="">인물</option>
              {list.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <input
              type="text"
              value={relationDraft.label}
              onChange={e => setRelationDraft({ ...relationDraft, label: e.target.value })}
              placeholder="관계 (예: 애증)"
              className="flex-1 min-w-[92px] p-2 bg-[#FDF9F0] border border-[#EAE0CE] rounded-lg text-[11.5px] focus:outline-none focus:border-[#55715E]"
            />
            <select
              value={relationDraft.to}
              onChange={e => setRelationDraft({ ...relationDraft, to: e.target.value })}
              className="flex-1 min-w-[88px] p-2 bg-[#FDF9F0] border border-[#EAE0CE] rounded-lg text-[11.5px] focus:outline-none focus:border-[#55715E]"
              aria-label="관계의 두 번째 인물"
            >
              <option value="">인물</option>
              {list.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <button
              type="button"
              onClick={addRelation}
              className="text-[10.5px] font-semibold text-white bg-[#7B5E43] px-3 py-2 rounded-lg cursor-pointer hover:bg-[#6A4F37] transition-colors"
            >
              잇기
            </button>
          </div>
        ) : (
          <p className="text-[10px] text-[#A79C8C]">등장인물을 두 명 이상 추가하면 관계를 이어 줄 수 있어요.</p>
        )}
      </div>

      {graphOpen && (
        <RelationshipGraph characters={list} relations={relList} onClose={() => setGraphOpen(false)} />
      )}
    </div>
  );
};

// ── 스케치 메모 (아이패드 Apple Pencil · 터치 · 마우스) ─────────────────
const SKETCH_COLORS = ['#2A2520', '#55715E', '#C6604E', '#E9C46A', '#8FA6B8'];

const SketchPad = ({ book, user, onInsertToNote, onNotify, onSaved, savedImage = '' }: any) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [open, setOpen] = useState(false);
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [penColor, setPenColor] = useState(SKETCH_COLORS[0]);
  const [penWidth, setPenWidth] = useState(3);
  const [isSaving, setIsSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const drawing = useRef(false);
  const lastPoint = useRef<{ x: number; y: number } | null>(null);

  const paintSaved = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (savedImage) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      img.src = savedImage;
    }
  };

  useEffect(() => {
    if (open) paintSaved();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const pointOf = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / Math.max(rect.width, 1)) * canvas.width,
      y: ((event.clientY - rect.top) / Math.max(rect.height, 1)) * canvas.height
    };
  };

  const strokeTo = (point: { x: number; y: number }) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.strokeStyle = tool === 'eraser' ? '#FFFFFF' : penColor;
    ctx.lineWidth = tool === 'eraser' ? penWidth * 4 : penWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const from = lastPoint.current || point;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
    lastPoint.current = point;
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    event.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    try { canvas.setPointerCapture(event.pointerId); } catch { /* 캡처 못 해도 그리기 계속 */ }
    drawing.current = true;
    lastPoint.current = null;
    const point = pointOf(event);
    // 손가락으로 톡 찍은 점도 남게 (점·받침 등)
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.beginPath();
      ctx.fillStyle = tool === 'eraser' ? '#FFFFFF' : penColor;
      ctx.arc(point.x, point.y, (tool === 'eraser' ? penWidth * 4 : penWidth) / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    lastPoint.current = point;
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    event.preventDefault();
    strokeTo(pointOf(event));
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    event.preventDefault();
    drawing.current = false;
    lastPoint.current = null;
    const canvas = canvasRef.current;
    if (canvas) {
      try { canvas.releasePointerCapture(event.pointerId); } catch { /* 이미 풀렸으면 무시 */ }
    }
  };

  const exportSketch = (): string => {
    const canvas = canvasRef.current;
    if (!canvas) return '';
    const first = canvas.toDataURL('image/jpeg', 0.75);
    if (dataUrlKilobytes(first) <= 300) return first;
    return canvas.toDataURL('image/jpeg', 0.55);
  };

  const handleSaveSketch = async () => {
    if (!user || !book?.id || isSaving) return;
    setIsSaving(true);
    setNotice('');
    try {
      const dataUrl = exportSketch();
      await setDoc(doc(db, 'users', user.uid, 'books', book.id), { sketchImage: dataUrl, sketchUpdatedAt: Date.now() }, { merge: true });
      setNotice(`스케치를 저장했어요. (약 ${dataUrlKilobytes(dataUrl)}KB)`);
      if (onSaved) onSaved(dataUrl);
      if (onNotify) onNotify('스케치 메모를 저장했어요');
    } catch (e) {
      console.error(e);
      setNotice('스케치를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
    }
    setIsSaving(false);
  };

  const handleClearSketch = () => {
    if (!window.confirm('지금 캔버스를 모두 지울까요? 저장하기 전에는 되돌릴 수 없어요.')) return;
    paintSaved();
    setNotice('');
  };

  const handleDeleteSaved = async () => {
    if (!user || !book?.id) return;
    if (!window.confirm('저장해 둔 스케치를 지울까요? 독서 노트에 넣은 그림은 그대로 남아요.')) return;
    try {
      await setDoc(doc(db, 'users', user.uid, 'books', book.id), { sketchImage: '' }, { merge: true });
      if (onSaved) onSaved('');
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      setNotice('저장해 둔 스케치를 지웠어요.');
    } catch (e) {
      console.error(e);
      setNotice('스케치를 지우지 못했어요.');
    }
  };

  const handleInsertToNote = async () => {
    if (!onInsertToNote) return;
    const dataUrl = savedImage || exportSketch();
    if (!dataUrl) return;
    onInsertToNote(buildSketchHtml(dataUrl));
    if (!savedImage) await handleSaveSketch();
    else if (onNotify) onNotify('스케치를 독서 노트에 넣었어요');
  };

  return (
    <div className="bg-white rounded-2xl border border-[#EAE0CE] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="w-full px-4 py-3 flex items-center justify-between gap-2 cursor-pointer hover:bg-[#FCF6E9] transition-colors"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2 min-w-0">
          <span className="w-6 h-6 rounded-md bg-[#FCF5E4] border border-[#EADFC9] flex items-center justify-center text-[#7B5E43] flex-shrink-0">
            <Feather className="w-3.5 h-3.5" />
          </span>
          <span className="text-[11.5px] font-semibold text-[#2A2520]">스케치 메모</span>
          <span className="text-[10px] text-[#9C9284] truncate">
            {savedImage ? '저장된 그림이 있어요' : '아이패드 펜슬로 그려 두기'}
          </span>
        </span>
        <ChevronLeft className={`w-4 h-4 text-[#A79C8C] transition-transform ${open ? '-rotate-90' : 'rotate-180'}`} />
      </button>

      {open && (
        <div className="px-3 pb-3 space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex gap-1 bg-[#FDF9F0] border border-[#EAE0CE] rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setTool('pen')}
                className={`px-2 py-1 rounded-md text-[10px] cursor-pointer ${tool === 'pen' ? 'bg-[#55715E] text-white font-semibold' : 'text-[#857A6C]'}`}
              >
                펜
              </button>
              <button
                type="button"
                onClick={() => setTool('eraser')}
                className={`px-2 py-1 rounded-md text-[10px] cursor-pointer ${tool === 'eraser' ? 'bg-[#7B5E43] text-white font-semibold' : 'text-[#857A6C]'}`}
              >
                지우개
              </button>
            </div>
            {SKETCH_COLORS.map(color => (
              <button
                key={color}
                type="button"
                onClick={() => { setPenColor(color); setTool('pen'); }}
                aria-label={`스케치 색 ${color}`}
                aria-pressed={penColor === color && tool === 'pen'}
                className={`w-5 h-5 rounded-full cursor-pointer transition-transform ${penColor === color && tool === 'pen' ? 'ring-2 ring-[#2A2520]/40 ring-offset-1 scale-110' : 'ring-1 ring-inset ring-black/10'}`}
                style={{ backgroundColor: color }}
              />
            ))}
            <div className="flex gap-1 ml-auto">
              {[2, 3, 6].map(width => (
                <button
                  key={width}
                  type="button"
                  onClick={() => setPenWidth(width)}
                  className={`w-7 h-7 rounded-md border text-[10px] cursor-pointer ${penWidth === width ? 'border-[#55715E] bg-[#F1F5EC] text-[#55715E] font-semibold' : 'border-[#EAE0CE] text-[#857A6C] bg-white'}`}
                  aria-label={`펜 굵기 ${width}`}
                >
                  {width}
                </button>
              ))}
            </div>
          </div>

          <canvas
            ref={canvasRef}
            width={1200}
            height={720}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className="sketch-canvas w-full h-auto rounded-xl border border-[#EAE0CE] bg-white shadow-[inset_0_1px_3px_rgba(123,94,67,0.08)]"
          />

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleSaveSketch}
              disabled={isSaving}
              className="text-[10.5px] font-semibold text-white bg-[#55715E] px-3 py-2 rounded-lg cursor-pointer hover:bg-[#48624F] disabled:opacity-60 flex items-center gap-1.5"
            >
              {isSaving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
              스케치 저장
            </button>
            <button
              type="button"
              onClick={handleInsertToNote}
              className="text-[10.5px] font-medium text-[#7B5E43] bg-[#FCF5E4] border border-[#EADFC9] px-3 py-2 rounded-lg cursor-pointer hover:bg-[#F8EFD9] flex items-center gap-1.5"
            >
              <BookOpen className="w-3 h-3" /> 노트에 넣기
            </button>
            <button
              type="button"
              onClick={handleClearSketch}
              className="text-[10.5px] text-[#6B6157] bg-white border border-[#EAE0CE] px-3 py-2 rounded-lg cursor-pointer hover:bg-[#F7F2E6]"
            >
              캔버스 비우기
            </button>
            {savedImage && (
              <button
                type="button"
                onClick={handleDeleteSaved}
                className="ml-auto text-[10.5px] text-[#9A5B5B] bg-[#FBF5EF] border border-[#F0E2E0] px-3 py-2 rounded-lg cursor-pointer hover:bg-[#F7EDEC]"
              >
                저장된 그림 지우기
              </button>
            )}
          </div>
          <p className="text-[9.5px] leading-relaxed text-[#A79C8C]">
            {notice || '손글씨·드로잉 그대로 저장되고, 완독할 때 독서 노트에 함께 들어가요. 그림은 자동으로 줄여 저장해요.'}
          </p>
        </div>
      )}
    </div>
  );
};

// [5] 도서 상세 뷰 (독서노트, AI 대화 요약 연동, 감성 영수증)
const BookDetailView = ({ user, book, apiKey, nickname, onClose, onResumeReading }: any) => {
  const [activeTab, setActiveTab] = useState<'note' | 'info' | 'aiChat' | 'characters' | 'receipt'>('note');
  const [noteHtml, setNoteHtml] = useState(book.noteHtml || '');
  const [rating, setRating] = useState(book.rating || 0);
  const [review, setReview] = useState(book.review || '');
  const [startDate, setStartDate] = useState(book.startDate || '');
  const [endDate, setEndDate] = useState(book.endDate || '');
  const [readFormats, setReadFormats] = useState<string[]>(readFormatList(book));
  // 책등 색·표시 제목은 언제든 바꿀 수 있다
  const [spineColor, setSpineColor] = useState(book.spineColor || '#55715E');
  const [spineImage, setSpineImage] = useState(book.spineImage || '');
  const [displayTitle, setDisplayTitle] = useState(book.displayTitle || book.title || '');
  // 등장인물 정리 · 관계도 — 적는 즉시 이 책에 저장해 둔다
  const [characters, setCharacters] = useState<any[]>(Array.isArray(book.characters) ? book.characters : []);
  const [relations, setRelations] = useState<any[]>(Array.isArray(book.relations) ? book.relations : []);
  const [sketchImage, setSketchImage] = useState(String(book.sketchImage || ''));
  // '읽을 책'에서 적어둔 메모 — 읽는 중·완독한 뒤에도 남는 기록
  const [wishMemo, setWishMemo] = useState(wishMemoOf(book));
  const [isSaved, setIsSaved] = useState(false);
  const [isResuming, setIsResuming] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);
  const [isSavingImage, setIsSavingImage] = useState(false);
  const [imageNotice, setImageNotice] = useState('');
  const editorRef = useRef<HTMLDivElement>(null);
  const isAbandoned = book.status === 'abandoned';
  const receiptRating = normalizeRating(rating);
  // 영수증에 담을 요소 — 한줄평/독서 노트를 켜고 끌 수 있다(선택은 이 기기에 기억)
  const [includeReview, setIncludeReview] = useState(() => localStorage.getItem('receipt_include_review') !== '0');
  const [includeNote, setIncludeNote] = useState(() => localStorage.getItem('receipt_include_note') === '1');
  const [toast, setToast] = useState('');
  const toastTimer = useRef<any>(null);
  // 독서 노트(AI 정리·내 기록) 평문 — 노트 에디터의 현재 내용을 우선한다
  const noteText = htmlToPlainText(noteHtml);

  const toggleReceiptPart = (part: 'review' | 'note') => {
    if (part === 'review') {
      setIncludeReview(prev => {
        localStorage.setItem('receipt_include_review', prev ? '0' : '1');
        return !prev;
      });
    } else {
      setIncludeNote(prev => {
        localStorage.setItem('receipt_include_note', prev ? '0' : '1');
        return !prev;
      });
    }
  };

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2200);
  };

  // 등장인물·관계 변경 → 화면 + Firestore에 바로 저장
  const saveCharacterSheet = async (patch: { characters?: any[]; relations?: any[] }) => {
    if (patch.characters) setCharacters(patch.characters);
    if (patch.relations) setRelations(patch.relations);
    if (!user || !book?.id) return;
    try {
      await setDoc(doc(db, 'users', user.uid, 'books', book.id), patch, { merge: true });
    } catch (e) {
      console.error(e);
      showToast('등장인물을 저장하지 못했어요');
    }
  };

  // 완독한 책: 등장인물·스케치를 지금 독서 노트에 합본한다 (이미 합본된 블록은 새 내용으로 교체)
  const handleMergeIntoNote = () => {
    const charactersHtml = buildCharactersHtml(characters, relations);
    const sketchHtml = buildSketchHtml(sketchImage);
    let merged = editorRef.current ? editorRef.current.innerHTML : noteHtml;
    if (charactersHtml) merged = mergeBlockIntoNote(merged, CHARS_BLOCK_START, CHARS_BLOCK_END, charactersHtml);
    if (sketchHtml) merged = mergeBlockIntoNote(merged, SKETCH_BLOCK_START, SKETCH_BLOCK_END, sketchHtml);
    setNoteHtml(merged);
    if (editorRef.current) editorRef.current.innerHTML = merged;
    showToast('등장인물을 독서 노트에 담았어요');
  };

  const toggleReadFormat = (option: string) =>
    setReadFormats(prev => prev.includes(option) ? prev.filter(v => v !== option) : [...prev, option]);

  // 덮어둔 책을 다시 '내 책상'으로 꺼내기 — 진도·노트·시작일은 그대로 두고 완독일만 비운다
  const handleResumeReading = async () => {
    if (!user || !book || isResuming) return;
    setIsResuming(true);
    try {
      const currentHtml = editorRef.current ? editorRef.current.innerHTML : noteHtml;
      await setDoc(doc(db, 'users', user.uid, 'books', book.id), {
        noteHtml: currentHtml, rating: normalizeRating(rating), review, startDate,
        status: 'reading', endDate: ''
      }, { merge: true });
      setNoteHtml(currentHtml);
      setEndDate('');
      setIsResuming(false);
      if (onResumeReading) {
        onResumeReading({ noteHtml: currentHtml, rating, review, startDate, status: 'reading', endDate: '' });
      }
    } catch (e) {
      console.error(e);
      setIsResuming(false);
      alert('다시 읽기로 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.');
    }
  };

  const handleSaveAll = async () => {
    if (!user || !book) return;
    try {
      if (book.status === 'finished' && startDate && endDate && endDate < startDate) {
        return alert('다 읽은 날이 읽기 시작한 날보다 빨라요. 날짜를 한 번만 확인해 주세요.');
      }
      const currentHtml = editorRef.current ? editorRef.current.innerHTML : noteHtml;
      const bookRef = doc(db, 'users', user.uid, 'books', book.id);
      await setDoc(bookRef, {
        noteHtml: currentHtml, rating: normalizeRating(rating), review, startDate, endDate, readFormat: readFormats,
        wishMemo: wishMemo.trim().slice(0, WISH_MEMO_MAX),
        spineColor,
        spineImage,
        displayTitle: displayTitle.trim() || book.title
      }, { merge: true });

      setNoteHtml(currentHtml);
      setIsSaved(true);
      // 저장해도 보던 화면에 그대로 머문다 — 완료 안내만 잠깐 보여준다
      showToast('기록을 저장했어요');
      setTimeout(() => setIsSaved(false), 1800);
    } catch (e) {
      console.error(e);
      alert("기록 저장 중 오류가 발생했습니다.");
    }
  };

  // 영수증을 PNG로 저장 — 표지를 불러오지 못하거나 캔버스가 잠기면 표지 없이 다시 그려 반드시 저장한다
  const handleSaveReceiptImage = async () => {
    if (isSavingImage) return;
    setIsSavingImage(true);
    setImageNotice('');
    try {
      const dateLabel = receiptDateLabel(book, endDate, startDate);
      const cover = coverFailed ? null : await loadCoverForCanvas(book.thumbnail);
      const draw = (withCover: HTMLImageElement | null) => buildReceiptCanvas({
        book,
        rating: receiptRating,
        review: includeReview ? review : '',
        noteText: includeNote ? noteText : '',
        dateLabel,
        formats: readFormats,
        cover: withCover
      });

      let blob = await canvasToPngBlob(draw(cover));
      if (!blob && cover) blob = await canvasToPngBlob(draw(null));
      if (!blob) throw new Error('PNG 변환 실패');

      const safeTitle = String(book.title || 'book').replace(/[\\/:*?"<>|]/g, ' ').trim().slice(0, 40) || 'book';
      downloadBlobFile(blob, `영수증_${safeTitle}.png`);
      setImageNotice(cover ? '영수증을 PNG 이미지로 저장했어요.' : '표지를 불러오지 못해 표지 없이 저장했어요.');
    } catch (e) {
      console.error(e);
      setImageNotice('이미지를 저장하지 못했어요. 화면을 캡처해 보관해 주세요.');
    }
    setIsSavingImage(false);
  };

  const handleDelete = async () => {
    if (window.confirm("이 책의 모든 독서 기록을 서재에서 삭제할까요?")) {
      await deleteDoc(doc(db, 'users', user.uid, 'books', book.id));
      onClose();
    }
  };

  const tabItems: { key: 'note' | 'aiChat' | 'characters' | 'info' | 'receipt', label: string }[] = [
    { key: 'note', label: '독서 노트' },
    { key: 'aiChat', label: 'AI 독서 모임' },
    { key: 'characters', label: '등장인물' },
    { key: 'info', label: '평가·일자' },
    { key: 'receipt', label: '영수증' }
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex items-center justify-between gap-3 pb-1">
        <div className="min-w-0">
          <p className="text-[10px] tracking-[0.14em] text-[#9C9284] mb-1">READING NOTE</p>
          <h2 className="font-semibold text-[17px] text-[#2A2520] truncate">
            {book.title}
          </h2>
        </div>
        <button
          onClick={handleSaveAll}
          className="bg-[#2A2520] hover:bg-[#3B352E] text-white px-4 py-2 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer flex-shrink-0 transition-colors"
        >
          {isSaved ? "저장 완료" : <><Save className="w-3.5 h-3.5" /> 기록 저장</>}
        </button>
      </div>

      {/* 덮어둔 책 안내 + 다시 읽기 */}
      {isAbandoned && (
        <div className="bg-white border border-[#EAE0CE] rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3 shadow-[0_1px_2px_rgba(30,35,32,0.03)]">
          <div className="min-w-0">
            <p className="text-[10px] tracking-[0.12em] text-[#9C9284] mb-1">잠시 덮어둔 책</p>
            <p className="text-[11.5px] text-[#423B33] leading-relaxed">
              {Number(book.currentPage) > 0 && <>{Number(book.currentPage)}쪽까지 읽었어요. </>}
              {book.abandonReason ? `‘${book.abandonReason}’ — ` : ''}다시 펼치면 그 자리에서 이어 읽을 수 있어요.
            </p>
          </div>
          <button
            onClick={handleResumeReading}
            disabled={isResuming}
            className="flex-shrink-0 bg-[#55715E] hover:bg-[#48624F] disabled:opacity-60 text-white px-3.5 py-2 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            {isResuming ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            다시 읽기
          </button>
        </div>
      )}

      {/* 세그먼트 탭 */}
      <div className="flex gap-1 bg-[#F3ECDF] p-1 rounded-xl overflow-x-auto soft-scroll">
        {tabItems.map(t => (
          <button
            key={t.key}
            onClick={() => {
              // 노트 탭을 떠날 때 적던 내용을 노트 상태에 반영 — 영수증·AI가 최신 노트를 쓴다
              if (activeTab === 'note' && editorRef.current) {
                setNoteHtml(editorRef.current.innerHTML);
              }
              setActiveTab(t.key);
            }}
            className={`flex-1 min-w-0 py-2 px-1 text-[10.5px] rounded-lg transition-all cursor-pointer whitespace-nowrap ${activeTab === t.key ? 'bg-white text-[#2A2520] font-semibold shadow-[0_1px_2px_rgba(42,37,32,0.08)]' : 'text-[#857A6C] font-medium hover:text-[#6B6157]'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="min-h-[420px]">
        {activeTab === 'note' && (
          <div className="space-y-3">
            <NoteEditor
              apiKey={apiKey}
              initialHtml={noteHtml}
              editorRef={editorRef}
            />
            <SketchPad
              book={book}
              user={user}
              savedImage={sketchImage}
              onNotify={showToast}
              onSaved={setSketchImage}
              onInsertToNote={(blockHtml: string) => {
                const currentHtml = editorRef.current ? editorRef.current.innerHTML : noteHtml;
                const merged = mergeBlockIntoNote(currentHtml, SKETCH_BLOCK_START, SKETCH_BLOCK_END, blockHtml);
                setNoteHtml(merged);
                if (editorRef.current) editorRef.current.innerHTML = merged;
                showToast('스케치를 독서 노트에 넣었어요');
              }}
            />
          </div>
        )}

        {activeTab === 'aiChat' && (
          <AIChatView
            apiKey={apiKey}
            book={book}
            noteHtml={noteHtml}
            review={review}
            nickname={nickname}
            userId={user?.uid}
            onNotify={showToast}
            onApplyToNote={(summaryText: string) => {
              const summaryBlock = `<br><div style="border-left: 3px solid #55715E; padding: 10px 14px; background: #F3F6EE; border-radius: 4px; margin: 12px 0;"><strong style="font-size: 0.85em; color: #55715E; letter-spacing: 0.06em;">[AI 독서 모임 정리]</strong><br>${summaryText.replace(/\n/g, '<br>')}</div><br>`;
              const currentHtml = editorRef.current ? editorRef.current.innerHTML : noteHtml;
              const mergedHtml = `${currentHtml || ''}${summaryBlock}`;
              setNoteHtml(mergedHtml);
              if (editorRef.current) editorRef.current.innerHTML = mergedHtml;
              setActiveTab('note');
              showToast('대화 요약을 독서 노트에 담았어요');
            }}
          />
        )}

        {activeTab === 'characters' && (
          <div className="space-y-3">
            <CharactersPanel
              characters={characters}
              relations={relations}
              onChange={saveCharacterSheet}
            />
            <div className="bg-[#FCF6E9] border border-[#F1E9DB] rounded-2xl px-4 py-3.5">
              <p className="text-[10.5px] leading-relaxed text-[#5D5449]">
                다 읽고 <span className="font-semibold text-[#7B5E43]">‘다 읽었어요’</span>를 누르면 여기 적어 둔 등장인물과 관계가 독서 노트에 깔끔하게 합쳐져요. 건너뛰었을 때는 아래 버튼으로 바로 넣을 수 있어요.
              </p>
              <button
                type="button"
                onClick={handleMergeIntoNote}
                disabled={characters.length === 0 && !sketchImage}
                className="mt-2.5 w-full py-2.5 rounded-xl text-[11px] font-semibold text-[#7B5E43] bg-white border border-[#EADFC9] hover:bg-[#FCF5E4] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors flex items-center justify-center gap-1.5"
              >
                <BookOpen className="w-3.5 h-3.5" /> 지금 독서 노트에 합본하기
              </button>
            </div>
          </div>
        )}

        {activeTab === 'info' && (
          <div className="bg-white p-6 rounded-2xl border border-[#EAE0CE] space-y-5">
            <div>
              <div className="flex items-baseline justify-between mb-2">
                <label className="block text-[11px] font-medium text-[#6B6157]">
                  별점 <span className="text-[#9C9284] font-normal">(별의 왼쪽 절반을 누르면 0.5점)</span>
                </label>
                {rating > 0 && (
                  <button
                    type="button"
                    onClick={() => setRating(0)}
                    className="text-[10px] text-[#9C9284] hover:text-[#6B6157] underline underline-offset-2 cursor-pointer transition-colors"
                  >
                    지우기
                  </button>
                )}
              </div>
              <div className="flex gap-0.5 items-center">
                {[1, 2, 3, 4, 5].map((star) => {
                  const fill = Math.max(0, Math.min(1, normalizeRating(rating) - (star - 1)));
                  return (
                    <span key={star} className="relative inline-block text-2xl leading-none select-none">
                      <span className="text-[#DED4C3]">★</span>
                      <span
                        className="absolute inset-y-0 left-0 overflow-hidden whitespace-nowrap text-[#7B5E43]"
                        style={{ width: `${fill * 100}%` }}
                      >
                        ★
                      </span>
                      <button
                        type="button"
                        aria-label={`${star - 0.5}점`}
                        onClick={() => setRating(star - 0.5)}
                        className="absolute inset-y-0 left-0 w-1/2 cursor-pointer focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={`${star}점`}
                        onClick={() => setRating(star)}
                        className="absolute inset-y-0 right-0 w-1/2 cursor-pointer focus:outline-none"
                      />
                    </span>
                  );
                })}
                <span className="ml-2 text-[11px] font-semibold text-[#6B6157] tabular-nums">{formatRatingValue(rating)}점</span>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#6B6157] mb-2">
                한줄평 <span className="text-[#9C9284] font-normal">(영수증에 그대로 담겨요 · 여러 줄 가능)</span>
              </label>
              <textarea
                value={review}
                onChange={e => setReview(e.target.value)}
                placeholder="이 책을 한 줄로 요약한다면?"
                rows={3}
                maxLength={600}
                className="w-full p-3 bg-[#FDF9F0] border border-[#EAE0CE] rounded-lg text-[13px] leading-relaxed resize-y focus:outline-none focus:border-[#55715E] focus:bg-white placeholder:text-[#B3A899]"
              />
            </div>

            <div>
              <p className="text-[11px] font-medium text-[#6B6157] mb-1.5">
                읽기 방식 <span className="text-[#9C9284] font-normal">(선택 · 복수 선택 · 영수증 SOURCE에 표시)</span>
              </p>
              <ChipGroup options={READ_FORMAT_OPTIONS} values={readFormats} onToggle={toggleReadFormat} ariaLabel="읽기 방식" />
            </div>

            {book.status === 'wishlist' && (
              <div>
                <div className="flex items-baseline justify-between mb-1.5">
                  <label className="text-[11px] font-medium text-[#6B6157]">
                    왜 이 책을 읽고 싶었나요? <span className="text-[#9C9284] font-normal">(선택)</span>
                  </label>
                  <span className="text-[9.5px] text-[#B3A899] tabular-nums">{wishMemo.length}/{WISH_MEMO_MAX}</span>
                </div>
                <textarea
                  value={wishMemo}
                  onChange={e => setWishMemo(e.target.value.slice(0, WISH_MEMO_MAX))}
                  placeholder="예: 서점에서 첫 문장을 읽고 끌렸어요."
                  maxLength={WISH_MEMO_MAX}
                  rows={3}
                  className="w-full p-3 bg-[#FDF9F0] border border-[#EAE0CE] rounded-lg text-[12.5px] leading-relaxed resize-none focus:outline-none focus:border-[#55715E] focus:bg-white placeholder:text-[#B3A899]"
                />
                <p className="text-[10px] text-[#9C9284] mt-1.5 leading-relaxed">
                  한 줄 적어두면 나중에 펼칠 때 마음이 이어져요. 위의 ‘기록 저장’을 누르면 함께 저장됩니다.
                </p>
              </div>
            )}

            {book.status !== 'wishlist' && wishMemoOf(book) && (
              <div className="rounded-xl bg-[#FCF6E9] border border-[#F1E9DB] px-3.5 py-3">
                <p className="text-[10px] tracking-[0.1em] text-[#9C9284] mb-1.5">읽고 싶었던 이유</p>
                <p className="text-[12px] leading-[1.75] text-[#5D5449] whitespace-pre-line">{wishMemoOf(book)}</p>
              </div>
            )}

            {book.status === 'wishlist' && (readSourceList(book).length > 0 || readFormats.length > 0) && (
              <div className="rounded-xl bg-[#FDF9F0] border border-[#F1E9DB] px-3.5 py-3">
                <p className="text-[10px] tracking-[0.1em] text-[#9C9284] mb-1.5">어디서 · 어떻게 읽을까요</p>
                <div className="flex flex-wrap gap-1.5">
                  {readSourceList(book).map((source: string) => (
                    <span key={`s-${source}`} className="text-[11px] text-[#55715E] bg-white border border-[#D8E2D3] rounded-full px-2.5 py-1">{source}</span>
                  ))}
                  {readFormats.map((format: string) => (
                    <span key={`f-${format}`} className="text-[11px] text-[#7B5E43] bg-white border border-[#E7D8C2] rounded-full px-2.5 py-1">{format}</span>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[#6B6157] mb-1">읽기 시작한 날</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={e => setStartDate(e.target.value)}
                  className="w-full p-2.5 bg-[#FDF9F0] border border-[#EAE0CE] rounded-lg text-[12px] focus:outline-none focus:border-[#55715E] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#6B6157] mb-1">다 읽은 날</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={e => setEndDate(e.target.value)}
                  className="w-full p-2.5 bg-[#FDF9F0] border border-[#EAE0CE] rounded-lg text-[12px] focus:outline-none focus:border-[#55715E] focus:bg-white"
                />
              </div>
            </div>

            {/* 책등 색·표시 제목은 언제든 바꿀 수 있다 (한 번 지정한 색도 다시 고르기) */}
            <div className="pt-4 border-t border-[#F3ECDF]">
              <div className="flex items-center justify-between gap-2 mb-1">
                <p className="text-[11px] font-semibold text-[#423B33]">책등 꾸미기</p>
                <button
                  type="button"
                  onClick={handleSaveAll}
                  className="text-[10px] font-semibold text-[#55715E] bg-[#F1F5EC] border border-[#D8E2D3] rounded-full px-2.5 py-1 cursor-pointer hover:bg-[#EBF1E6] transition-colors"
                >
                  책등 저장
                </button>
              </div>
              <p className="text-[10px] text-[#9C9284] mb-3 leading-relaxed">한 번 정한 책등 색도 언제든 바꿀 수 있어요. 위의 ‘기록 저장’을 눌러도 함께 저장됩니다.</p>
              <SpineStyleEditor
                title={displayTitle}
                fallbackTitle={book.title}
                onTitleChange={setDisplayTitle}
                color={spineColor}
                onColorChange={setSpineColor}
                coverUrl={book.thumbnail || ''}
                spineImage={spineImage}
                onSpineImageChange={setSpineImage}
              />
            </div>

            {isAbandoned && (
              <div className="pt-4 border-t border-[#F3ECDF]">
                <button
                  onClick={handleResumeReading}
                  disabled={isResuming}
                  className="w-full py-3 rounded-xl text-[11px] font-semibold text-white bg-[#55715E] hover:bg-[#48624F] disabled:opacity-60 cursor-pointer transition-colors flex items-center justify-center gap-1.5"
                >
                  {isResuming ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                  내 책상으로 꺼내 다시 읽기
                </button>
                <p className="text-[10px] text-[#9C9284] mt-2 text-center">읽던 쪽수와 독서 노트는 그대로 두고 '내 책상'으로 옮겨요.</p>
              </div>
            )}

            <div className="pt-4 border-t border-[#F3ECDF]">
              <button
                onClick={handleDelete}
                className="w-full py-2.5 text-[11px] text-[#9A5B5B] bg-[#FBF6F5] hover:bg-[#F7EDEC] rounded-lg font-semibold border border-[#F0E2E0] cursor-pointer transition-colors"
              >
                이 책 기록 삭제하기
              </button>
            </div>
          </div>
        )}

        {activeTab === 'receipt' && (
          <div className="space-y-3">
            {/* 영수증에 담을 요소 고르기 */}
            <div className="max-w-sm mx-auto bg-white border border-[#EAE0CE] rounded-xl px-4 py-3 space-y-2">
              <p className="text-[10px] tracking-[0.1em] text-[#9C9284]">영수증에 담을 항목</p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => toggleReceiptPart('review')}
                  aria-pressed={includeReview}
                  className={`text-[11px] px-3 py-1.5 rounded-full border transition-colors cursor-pointer ${includeReview ? 'bg-[#F1F5EC] border-[#C9D2C8] text-[#55715E] font-semibold' : 'bg-white border-[#EAE0CE] text-[#9C9284]'}`}
                >
                  {includeReview ? '✓ ' : ''}한줄평
                </button>
                <button
                  type="button"
                  onClick={() => toggleReceiptPart('note')}
                  aria-pressed={includeNote}
                  disabled={!noteText}
                  title={noteText ? undefined : '독서 노트가 비어 있어요'}
                  className={`text-[11px] px-3 py-1.5 rounded-full border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${includeNote ? 'bg-[#FCF6E9] border-[#E7D8C2] text-[#7B5E43] font-semibold' : 'bg-white border-[#EAE0CE] text-[#9C9284]'}`}
                >
                  {includeNote ? '✓ ' : ''}독서 노트
                </button>
              </div>
              <p className="text-[10px] text-[#9C9284] leading-relaxed">
                {noteText
                  ? '고른 항목이 영수증 화면과 PNG 이미지에 함께 담겨요.'
                  : '독서 노트를 적어 두면 영수증에 함께 담을 수 있어요.'}
              </p>
            </div>

            <div className="bg-white p-6 max-w-sm mx-auto rounded-xl border border-dashed border-[#DED4C3] text-[11px] space-y-3 tabular-nums shadow-[0_1px_2px_rgba(30,35,32,0.03)]">
              <div className="text-center border-b border-dashed border-[#DED4C3] pb-3">
                <h4 className="font-semibold text-[12px] tracking-[0.18em] text-[#2A2520]">READING RECEIPT</h4>
                <p className="text-[10px] text-[#9C9284] mt-1">{receiptDateLabel(book, endDate, startDate)}</p>
              </div>

              {/* 책 표지 */}
              <div className="flex justify-center pt-1">
                {book.thumbnail && !coverFailed ? (
                  <img
                    src={book.thumbnail}
                    alt="책 표지"
                    crossOrigin="anonymous"
                    referrerPolicy="no-referrer"
                    onError={() => setCoverFailed(true)}
                    className="w-[92px] h-[132px] object-cover rounded-[3px] border border-[#EAE0CE] shadow-[0_8px_18px_-10px_rgba(30,35,32,0.55)]"
                  />
                ) : (
                  <div className="w-[92px] h-[132px] rounded-[3px] bg-[#F8F2E4] border border-dashed border-[#E7D8C2] flex flex-col items-center justify-center gap-1.5 text-[9px] text-[#A8977E]">
                    <BookOpen className="w-5 h-5" />
                    표지 없음
                  </div>
                )}
              </div>

              <div className="text-center">
                <p className="font-semibold text-[13px] text-[#2A2520] leading-snug">{book.title}</p>
                <p className="text-[#857A6C] mt-1">{book.authors}</p>
                <p className="text-[#857A6C]">
                  {book.status === 'finished' ? `총 ${book.pageCount}쪽 완독` : `총 ${book.pageCount}쪽`}
                </p>
              </div>

              <div className="border-t border-dashed border-[#E4DACB] pt-2 flex justify-between items-start gap-3">
                <span className="tracking-[0.1em] text-[#6B6157] shrink-0">SOURCE</span>
                <span className="text-[#423B33] font-medium text-right">
                  {readFormats.length > 0 ? readFormats.join(' · ') : '—'}
                </span>
              </div>

              <div className="border-t border-dashed border-[#E4DACB] pt-2 flex justify-between items-center font-semibold text-[#2A2520]">
                <span className="tracking-[0.1em]">RATING</span>
                <span className="flex items-center gap-1.5">
                  {receiptRating > 0 && <span className="text-[10px] text-[#857A6C] tabular-nums">{formatRatingValue(receiptRating)}점</span>}
                  <StarRow value={receiptRating} size={14} />
                </span>
              </div>

              {includeReview && review.trim() && (
                <div className="border-t border-dashed border-[#E4DACB] pt-2">
                  <span className="text-[9px] text-[#9C9284] block mb-1 tracking-[0.1em]">ONE-LINE REVIEW</span>
                  <p className="italic bg-[#FDF9F0] p-2 rounded text-[#423B33] text-center whitespace-pre-line leading-relaxed">
                    {review.trim()}
                  </p>
                </div>
              )}

              {includeNote && noteText && (
                <div className="border-t border-dashed border-[#E4DACB] pt-2">
                  <span className="text-[9px] text-[#9C9284] block mb-1 tracking-[0.1em]">READING NOTE</span>
                  <p className="bg-[#FDF9F0] p-2 rounded text-[#423B33] whitespace-pre-line leading-[1.75]">
                    {noteText}
                  </p>
                </div>
              )}

              <div className="text-center pt-3 border-t border-dashed border-[#DED4C3] text-[9px] text-[#9C9284] tracking-[0.14em]">
                THANK YOU FOR READING
              </div>
            </div>

            <div className="max-w-sm mx-auto space-y-2">
              <button
                onClick={handleSaveReceiptImage}
                disabled={isSavingImage}
                className="w-full py-3 rounded-xl bg-[#2A2520] hover:bg-[#3B352E] text-white text-[11.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
              >
                {isSavingImage ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                이미지로 저장 (PNG)
              </button>
              <p className="text-[10px] text-[#9C9284] text-center leading-relaxed">
                {imageNotice || '표지 이미지를 불러올 수 없으면 표지 없이 저장돼요.'}
              </p>
              <p className="text-[10px] text-[#9C9284] text-center leading-relaxed">
                긴 노트는 이미지에 30줄까지 담기고, 넘는 부분은 말줄임돼요.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* 저장 완료 안내 — 화면을 옮기지 않고 잠깐 떠 있었다 사라진다 */}
      {toast && (
        <div className="fixed left-1/2 -translate-x-1/2 bottom-6 z-50 pointer-events-none">
          <div className="flex items-center gap-2 bg-[#2A2520]/92 text-white text-[11.5px] font-medium px-4 py-2.5 rounded-full shadow-lg backdrop-blur-sm">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#CBE0C4]" />
            {toast}
          </div>
        </div>
      )}
    </div>
  );
};

// [6] AI 독서 모임 뷰 (대화 이어 두기 · 책 이야기로 시작 · 노트 정리)
// API 키가 없거나 잠깐 실패해도 모임이 끊기지 않도록, 책·독서에 관한 짧은 이야기 몇 개를 준비해 둔다.
const AI_TRIVIA_FALLBACK = [
  '책의 ‘속표지’를 프랑스어로는 faux-titre, 곧 ‘가짜 제목’이라고 불러요. 본표지 앞에 제목만 살짝 적어 두는 페이지라 그런 이름이 붙었어요.',
  '오래된 종이책에서 은은한 바닐라 향이 나는 건 종이 속 리그닌이 천천히 분해되면서 생기는 성분 때문이에요.',
  '책등을 뜻하는 영어 spine은 라틴어 spina(척추)에서 왔어요. 책을 세워 두면 척추처럼 보인다고 해서 붙은 이름이에요.',
  '독일어로 책벌레를 Leseratte라고 해요. ‘독서 너구리’라는 뜻으로, 밤새 책을 읽는 사람을 다정하게 부르는 말이에요.',
  '활자 인쇄가 널리 퍼지기 전에는 책 한 권을 필경사가 몇 달에 걸쳐 손으로 옮겨 적었어요. 그래서 책값이 집 한 채와 견줄 만큼 비쌌다고 해요.',
  '세계에서 가장 오래된 현존 인쇄본 가운데 하나는 8세기 무렵의 《금강반야바라밀경》이에요. 우리나라에서 인쇄된 것으로 알려져 있어요.',
  '책갈피를 영어로 bookmark라 부르기 시작한 건 19세기 후반이에요. 그 전에는 리본이나 끈을 끼워 두는 방식이 흔했어요.'
];

const aiChatStorageKey = (userId: any, bookId: any) =>
  `ai_chat:${String(userId || 'guest')}:${String(bookId || 'book')}`;

const pickTriviaFallback = (seed: string): string => {
  const value = String(seed || 'book');
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) % 9973;
  return AI_TRIVIA_FALLBACK[hash % AI_TRIVIA_FALLBACK.length];
};

const AIChatView = ({ apiKey, book, noteHtml, review, nickname, onApplyToNote, userId, onNotify }: any) => {
  const readerName = (nickname || '').trim() || NEUTRAL_NICKNAME;
  const readerCall = honorificName(readerName);
  const savedNote = htmlToPlainText(noteHtml);
  const savedReview = String(review || '').replace(/\s+/g, ' ').trim();
  // 첫 질문 — 적어둔 문장이 있으면 그 문장에서, 없으면 한줄평에서, 둘 다 없으면 부담 없는 한마디로 시작
  const openingMessage = (() => {
    const head = `안녕하세요! ${readerName}의 서재지기예요. "${book.title}"에 대해 도란도란 이야기를 나눠볼까요? `;
    if (savedNote) return `${head}적어 둔 문장 중에 가장 마음에 남은 구절이 있나요? 어느 대목이 끌리셨는지 들려주세요.`;
    if (savedReview) {
      const shortReview = savedReview.length > 60 ? `${savedReview.slice(0, 60)}…` : savedReview;
      return `${head}한줄평에 ‘${shortReview}’라고 남겨 주셨어요. 그렇게 느끼신 까닭이 궁금해요. 어떤 장면이 그 마음을 남겼어요?`;
    }
    return `${head}어떤 생각을 하셨어요? 한 문장이어도 좋으니 편하게 들려주세요.`;
  })();

  const storageKey = aiChatStorageKey(userId, book?.id);
  // 창을 닫거나 새로고침해도 '노트로 정리' 전까지는 대화가 그대로 이어진다
  const [messages, setMessages] = useState<any[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const clean = parsed.filter(m => m && typeof m.content === 'string' && (m.role === 'user' || m.role === 'model'));
          if (clean.length > 0) return clean;
        }
      }
    } catch { /* 저장된 대화가 깨졌으면 새로 시작 */ }
    return [{ role: 'model', content: openingMessage }];
  });
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isTriviaLoading, setIsTriviaLoading] = useState(false);
  const [summaryDone, setSummaryDone] = useState(false);
  const [meetingSeed, setMeetingSeed] = useState(0);
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const triviaRequested = useRef(false);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, isTriviaLoading]);

  // 대화 내역을 이 기기에 저장 (책마다 따로 · 노트로 정리하면 비운다)
  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(messages)); } catch { /* 저장 실패해도 대화는 계속 */ }
  }, [messages, storageKey]);

  // 모임을 처음 열면 책·작가·배경에 관한 가벼운 이야기를 먼저 건넨다
  useEffect(() => {
    if (triviaRequested.current) return;
    if (messages.length !== 1 || messages[0]?.role !== 'model') return;
    triviaRequested.current = true;
    let alive = true;
    const run = async () => {
      setIsTriviaLoading(true);
      let text = '';
      if (apiKey) {
        const prompt = [
          `"${book.title}" (저자: ${book.authors || '미상'})로 독서 모임을 열려고 해요.`,
          '이 책이나 작가, 책의 배경 도시·시대에 관한 흥미로운 정보나 비하인드를 한 가지 골라 2~3문장으로 들려주세요.',
          '확실하지 않은 내용은 지어내지 말고, 잘 모르면 책을 읽는 즐거움에 관한 짧은 이야기로 대신해 주세요.',
          '인사말이나 머리말 없이 본문만, 다정한 해요체로 써 주세요.'
        ].join('\n');
        const res = await callGeminiAPI(prompt, apiKey);
        text = String(res || '').trim();
      }
      if (!text) text = pickTriviaFallback(`${book.title}|${book.authors || ''}|${meetingSeed}`);
      if (alive && text) {
        setMessages(prev => (prev.length === 1 && prev[0]?.role === 'model'
          ? [...prev, { role: 'model', kind: 'trivia', content: text }]
          : prev));
      }
      if (alive) setIsTriviaLoading(false);
    };
    run();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKey, book.id, meetingSeed]);

  const handleSend = async () => {
    if (!input.trim() || !apiKey) return;
    const userMsg = { role: 'user', content: input };
    const history = messages;
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setSummaryDone(false);
    setIsTyping(true);

    const contextPrompt = [
      `너는 ${readerName}의 서재지기로서 "${book.title}" (저자: ${book.authors})로 따뜻하고 깊이 있는 독서 모임을 진행하는 파트너야. 상대는 '${readerCall}'이라고 부르고, 매 문장마다 이름을 되풀이하지는 마.`,
      `상대가 적어둔 독서 노트: "${savedNote}", 한줄평: "${savedReview}".`,
      `[말투 — 반드시 지킬 것] 상대가 반말로 말해도 너는 언제나 다정한 존댓말(해요체)만 써. '~야', '~지', '~해', '~잖아', '~거든' 같은 반말 어미는 절대 쓰지 말고 '~예요', '~요', '~까요', '~네요'로 문장을 맺어. 상대 말투를 따라가지 말고 존댓말을 유지해.`,
      `[답변 태도 — 반드시 지킬 것] 상대가 물으면 되묻거나 얼버무리지 말고, 먼저 그 질문에 대한 분명한 답과 너 자신의 구체적인 생각·근거를 2~3문장으로 또박또박 말해. 답을 다 말한 다음에 자연스럽게 대화를 이어 가며, 필요하면 한 가지만 가볍게 물어봐. 작품에 없는 사실을 지어내지 말고, 확실하지 않으면 "제가 알기로는"처럼 밝혀.`,
      `[분량] 3~5문장. 문단을 나누지 말고 한 덩어리로 써. 상대의 말: ${input}`
    ].join('\n');

    const res = await callGeminiAPI(contextPrompt, apiKey, null, history);
    setMessages(prev => [...prev, {
      role: 'model',
      content: String(res || '').trim() || '잠시 연결이 끊긴 것 같아요. 다시 한 번 말씀해 주시면 이어서 이야기할게요.'
    }]);
    setIsTyping(false);
  };

  const handleSummarizeToNote = async () => {
    if (!apiKey || messages.length < 2) return alert('대화를 먼저 한두 마디 나누어 주세요!');
    setIsSummarizing(true);
    const chatTranscript = messages.filter(m => m.kind !== 'trivia').map(m => `${m.role === 'user' ? '나' : '파트너'}: ${m.content}`).join('\n');
    const prompt = `우리가 나눈 "${book.title}" 독서 대화 내용이야:\n${chatTranscript}\n\n이 대화에서 내가 느낀 핵심 감상과 사유를 우아한 문장의 독서 노트(3~4줄 내외)로 깔끔하게 정리해줘.`;

    const summary = await callGeminiAPI(prompt, apiKey);
    setIsSummarizing(false);
    if (summary) {
      onApplyToNote(summary);
      setSummaryDone(true);
    } else {
      alert('정리하지 못했어요. 잠시 후 다시 시도해 주세요.');
    }
  };

  const handleNewMeeting = () => {
    if (messages.length > 1 && !window.confirm('이 책의 AI 대화를 비우고 새 모임을 시작할까요? 노트에 정리하지 않은 대화는 사라져요.')) return;
    try { localStorage.removeItem(storageKey); } catch { /* 저장소를 못 비워도 화면은 새로 시작 */ }
    triviaRequested.current = false;
    setSummaryDone(false);
    setMessages([{ role: 'model', content: openingMessage }]);
    setMeetingSeed(seed => seed + 1);
    if (onNotify) onNotify('새 독서 모임을 시작했어요');
  };

  return (
    <div className="flex flex-col h-[480px] bg-white rounded-2xl border border-[#EAE0CE] overflow-hidden">
      <div className="bg-[#FDF9F0] px-4 py-3 border-b border-[#F1E9DB] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <MessageSquare className="w-4 h-4 text-[#55715E] flex-shrink-0" />
          <span className="text-[11px] font-semibold text-[#2A2520] truncate">서재지기 AI와의 독서 살롱</span>
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <button
            onClick={handleNewMeeting}
            className="text-[9.5px] text-[#857A6C] hover:text-[#5D5449] px-2 py-1.5 rounded-lg hover:bg-[#F5EFE2] cursor-pointer whitespace-nowrap"
            title="이 책의 AI 대화를 비우고 새로 시작"
          >
            새로 시작
          </button>
          <button
            onClick={handleSummarizeToNote}
            disabled={isSummarizing || !apiKey}
            className="text-[10px] bg-[#55715E] hover:bg-[#48624F] text-white font-semibold px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1 disabled:opacity-40 whitespace-nowrap"
          >
            {isSummarizing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
            노트로 정리
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 text-[13px] soft-scroll">
        {messages.map((m, idx) => (
          <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {m.kind === 'trivia' ? (
              <div className="max-w-[86%] rounded-2xl rounded-tl-md border border-[#EADFC9] bg-[#FCF5E4] p-3 leading-relaxed text-[#5D5449]">
                <span className="mb-1 flex items-center gap-1 text-[9px] font-semibold tracking-[0.12em] text-[#A47B3F]">
                  <HandSprigIcon className="w-2.5 h-2.5" /> 오늘의 책 이야기
                </span>
                {m.content}
              </div>
            ) : (
              <div className={`max-w-[82%] p-3 leading-relaxed ${m.role === 'user'
                ? 'bg-[#55715E] text-[#FFFDF6] rounded-2xl rounded-tr-md'
                : 'bg-[#F7F2E6] text-[#423B33] border border-[#F1E9DB] rounded-2xl rounded-tl-md'}`}>
                {m.content}
              </div>
            )}
          </div>
        ))}
        {isTriviaLoading && (
          <div className="flex justify-start">
            <div className="bg-[#FCF5E4] p-3 rounded-2xl border border-[#EADFC9] text-[11px] text-[#A47B3F] flex items-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> 책 이야기를 꺼내는 중...
            </div>
          </div>
        )}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-[#F7F2E6] p-3 rounded-2xl border border-[#F1E9DB] text-[11px] text-[#857A6C] flex items-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> 생각을 가다듬는 중...
            </div>
          </div>
        )}
        <div ref={chatBottomRef} />
      </div>

      {summaryDone && (
        <div className="px-3 py-2 bg-[#F3F6EE] border-t border-[#D8E2D3] flex items-center gap-2">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#55715E] flex-shrink-0" />
          <p className="text-[10px] text-[#3E5546] leading-relaxed flex-1">
            대화를 정리해 독서 노트에 담았어요. 계속 이야기해도 되고, <button onClick={handleNewMeeting} className="underline underline-offset-2 font-semibold cursor-pointer">새 모임</button>으로 시작해도 돼요.
          </p>
        </div>
      )}

      <div className="p-3 border-t border-[#F1E9DB] bg-[#FDF9F0] flex gap-2">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSend()}
          placeholder={apiKey ? "책에 대한 감상을 나눠보세요" : "설정에서 Gemini API 키를 먼저 입력해주세요"}
          className="flex-1 p-2.5 bg-white border border-[#EAE0CE] rounded-xl text-[13px] focus:outline-none focus:border-[#55715E]"
          disabled={!apiKey || isTyping}
        />
        <button
          onClick={handleSend}
          disabled={!input.trim() || !apiKey || isTyping}
          className="bg-[#2A2520] text-white px-4 rounded-xl text-[11px] font-semibold cursor-pointer disabled:opacity-40 hover:bg-[#3B352E] transition-colors"
        >
          전송
        </button>
      </div>
    </div>
  );
};

// [7] 독서 노트 에디터 (사진 속 형광펜/밑줄 감지 멀티모달 OCR)
const NoteEditor = ({ apiKey, initialHtml, editorRef }: any) => {
  const fileInputRef = useRef<any>(null);
  const [isOcrLoading, setIsOcrLoading] = useState(false);

  useEffect(() => {
    if (editorRef.current && initialHtml && editorRef.current.innerHTML === '') {
      editorRef.current.innerHTML = initialHtml;
    }
  }, [initialHtml]);

  const exec = (cmd: string, val: any = null) => {
    document.execCommand(cmd, false, val);
    editorRef.current?.focus();
  };

  // 사진 속 형광펜 / 밑줄 친 문장 정밀 추출 OCR
  const handleHighlighterOcr = (e: any) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!apiKey) return alert("설정 탭에서 Gemini API 키를 먼저 입력해 주세요!");

    setIsOcrLoading(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = reader.result as string;
      const prompt = `이 책 페이지 사진에서 노란색/연두색 등 형광펜이 칠해져 있거나 손으로 그은 밑줄이 있는 문장만 찾아내서 텍스트로 정확히 추출해줘. 주변의 강조되지 않은 글자는 모두 배제하고, 오직 강조된 핵심 구절만 인용문 형태로 출력해줘. 밑줄이나 형광펜이 안 보인다면 사진 속 가장 중심 문단을 추출해줘. 앞뒤 설명이나 부연 없이 오직 추출된 본문만 출력해.`;

      const text = await callGeminiAPI(prompt, apiKey, base64);
      if (text && editorRef.current) {
        const quoteHtml = `
          <br>
          <div style="border-left: 3px solid #B98455; padding: 10px 14px; background: #FCF6E8; border-radius: 4px; margin: 12px 0;">
            <span style="font-size: 0.78em; color: #8A6A48; font-weight: 600; letter-spacing: 0.06em; display: block; margin-bottom: 6px;">발췌한 구절</span>
            <span style="background: rgba(236, 226, 196, 0.55); padding: 1px 3px;">"${text.replace(/\n/g, '<br>')}"</span>
          </div>
          <br>
        `;
        editorRef.current.innerHTML += quoteHtml;
      } else {
        alert("형광펜 문장을 인식하지 못했습니다. 조명이 밝은 곳에서 다시 촬영해 주세요.");
      }
      setIsOcrLoading(false);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="bg-white rounded-2xl border border-[#EAE0CE] overflow-hidden flex flex-col h-[480px]">
      <div className="bg-[#FDF9F0] px-3 py-2.5 border-b border-[#F1E9DB] flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          <button onClick={() => exec('bold')} className="w-8 h-7 bg-white border border-[#EAE0CE] rounded-md text-[11px] font-bold text-[#423B33] hover:bg-[#F7F2E6] cursor-pointer">B</button>
          <button onClick={() => exec('hiliteColor', '#F6E7C2')} className="px-2 h-7 bg-white border border-[#EAE0CE] rounded-md text-[10px] text-[#423B33] hover:bg-[#F7F2E6] cursor-pointer">형광펜</button>
          <button onClick={() => exec('insertUnorderedList')} className="px-2 h-7 bg-white border border-[#EAE0CE] rounded-md text-[10px] text-[#423B33] hover:bg-[#F7F2E6] cursor-pointer">• 목록</button>
        </div>

        <div>
          <input type="file" accept="image/*" ref={fileInputRef} className="hidden" onChange={handleHighlighterOcr} />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isOcrLoading}
            className="flex items-center gap-1.5 bg-[#2A2520] hover:bg-[#3B352E] text-white px-3 py-1.5 rounded-lg text-[10px] font-medium cursor-pointer disabled:opacity-40 transition-colors"
          >
            {isOcrLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
            사진 형광펜 발췌
          </button>
        </div>
      </div>

      <div
        ref={editorRef}
        contentEditable
        className="editor-placeholder editor-body flex-1 p-5 overflow-y-auto text-[13px] leading-[1.85] text-[#322C26] soft-scroll"
        data-placeholder="이 책에서 느낀 감상이나 좋은 문장을 자유롭게 기록해보세요..."
      />
    </div>
  );
};

// [8] 독서 통계 및 기간별 읽은 책 목록
const RecordView = ({ books, onSelect }: any) => {
  const [period, setPeriod] = useState<'all' | 'month' | 'lastMonth' | 'year'>('all');
  const finished = books.filter((b: any) => b.status === 'finished');
  const abandoned = books.filter((b: any) => b.status === 'abandoned');
  const reading = books.filter((b: any) => b.status === 'reading');
  const wishlist = books.filter((b: any) => b.status === 'wishlist');

  const statusLabel = (status: string) =>
    status === 'finished' ? '완독'
      : status === 'reading' ? '읽는 중'
        : status === 'wishlist' ? '읽을 책'
          : '중단';

  const totalPagesRead = books.reduce((sum: number, b: any) => {
    if (b.status === 'finished') return sum + (Number(b.pageCount) || 280);
    if (b.status === 'abandoned') return sum + (Number(b.currentPage) || 0);
    if (b.status === 'reading') return sum + (Number(b.currentPage) || 0);
    return sum;
  }, 0);

  // 기간별 읽은 책 — 완독일(endDate) 기준으로 고른다
  const now = new Date();
  const monthStartKey = toLocalDateKey(new Date(now.getFullYear(), now.getMonth(), 1));
  const lastMonthStartKey = toLocalDateKey(new Date(now.getFullYear(), now.getMonth() - 1, 1));
  const yearStartKey = toLocalDateKey(new Date(now.getFullYear(), 0, 1));

  const inPeriod = (dateKey: string) => {
    if (period === 'all') return true;
    if (!dateKey) return false;
    if (period === 'year') return dateKey >= yearStartKey;
    if (period === 'month') return dateKey >= monthStartKey;
    return dateKey >= lastMonthStartKey && dateKey < monthStartKey;
  };

  const periodBooks = books
    .filter((b: any) => b.status === 'finished' || b.status === 'abandoned')
    .filter((b: any) => inPeriod(toLocalDateKey(b.endDate)))
    .sort((a: any, b: any) => {
      const keyA = toLocalDateKey(a.endDate) || '';
      const keyB = toLocalDateKey(b.endDate) || '';
      if (keyA !== keyB) return keyA < keyB ? 1 : -1;
      return (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0);
    });

  const periodPages = periodBooks.reduce((sum: number, b: any) => {
    if (b.status === 'abandoned') return sum + (Number(b.currentPage) || 0);
    return sum + (Number(b.pageCount) || 280);
  }, 0);

  // 평균 별점 — 별점을 남긴 완독·중단 책만 기준(0.5점 단위 그대로 평균)
  const ratedBooks = books.filter((b: any) =>
    (b.status === 'finished' || b.status === 'abandoned') && normalizeRating(b.rating) > 0
  );
  const averageRating = ratedBooks.length > 0
    ? ratedBooks.reduce((sum: number, b: any) => sum + normalizeRating(b.rating), 0) / ratedBooks.length
    : 0;

  const periodOptions: { key: 'all' | 'month' | 'lastMonth' | 'year'; label: string }[] = [
    { key: 'all', label: '전체' },
    { key: 'month', label: '이번 달' },
    { key: 'lastMonth', label: '지난달' },
    { key: 'year', label: '올해' }
  ];
  const periodTitle = period === 'all'
    ? '전체'
    : period === 'year'
      ? `${now.getFullYear()}년`
      : period === 'month'
        ? `${now.getMonth() + 1}월`
        : `${new Date(now.getFullYear(), now.getMonth() - 1, 1).getMonth() + 1}월`;

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <PageHeader
        icon={<Calendar className="w-4 h-4" />}
        title="서재 통계"
        desc="기간을 골라 그동안 읽은 책을 한눈에 모아 볼 수 있어요."
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="bg-white p-4 rounded-xl border border-[#EAE0CE] text-center">
          <span className="text-[10px] text-[#9C9284]">완독한 책</span>
          <p className="font-semibold text-[22px] text-[#55715E] mt-1 tabular-nums">{finished.length}권</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#EAE0CE] text-center">
          <span className="text-[10px] text-[#9C9284]">읽는 중</span>
          <p className="font-semibold text-[22px] text-[#7B5E43] mt-1 tabular-nums">{reading.length}권</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#EAE0CE] text-center">
          <span className="text-[10px] text-[#9C9284]">읽을 책</span>
          <p className="font-semibold text-[22px] text-[#7B5E43] mt-1 tabular-nums">{wishlist.length}권</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#EAE0CE] text-center">
          <span className="text-[10px] text-[#9C9284]">읽다 만 책</span>
          <p className="font-semibold text-[22px] text-[#9C9182] mt-1 tabular-nums">{abandoned.length}권</p>
        </div>
      </div>

      <div className="bg-white p-5 rounded-xl border border-[#EAE0CE] grid grid-cols-3 gap-3 items-start">
        <div>
          <p className="text-[10px] text-[#9C9284] tracking-[0.1em]">서재 전체 누적 독서량</p>
          <p className="text-[20px] font-semibold text-[#2A2520] mt-1 tabular-nums">
            {totalPagesRead.toLocaleString()}쪽
          </p>
        </div>
        <div className="text-center">
          <p className="text-[10px] text-[#9C9284] tracking-[0.1em]">평균 별점</p>
          {ratedBooks.length > 0 ? (
            <div className="mt-1 flex flex-col items-center gap-1">
              <p className="text-[16px] font-semibold text-[#7B5E43] tabular-nums leading-none">
                {averageRating.toFixed(1)}점
              </p>
              <StarRow value={Math.round(averageRating * 2) / 2} size={11} />
              <p className="text-[9.5px] text-[#9C9284] tabular-nums">{ratedBooks.length}권 기준</p>
            </div>
          ) : (
            <p className="text-[16px] font-semibold text-[#B3A899] mt-1">—</p>
          )}
        </div>
        <div className="text-right">
          <p className="text-[10px] text-[#9C9284] tracking-[0.1em]">책탑 높이</p>
          <p className="text-[16px] font-semibold text-[#55715E] mt-1 tabular-nums">
            {(totalPagesRead * PAGE_THICKNESS_CM).toFixed(1)} cm
          </p>
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-1">
          <h3 className="font-semibold text-[12px] text-[#6B6157]">{periodTitle} 읽은 책</h3>
          <span className="text-[10.5px] text-[#6B6157] bg-[#F7F2E6] border border-[#EAE0CE] rounded-full px-2.5 py-1 tabular-nums">
            {periodBooks.length}권 · {periodPages.toLocaleString()}쪽
          </span>
        </div>

        {/* 기간 선택 */}
        <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#F3ECDF] p-1">
          {periodOptions.map(option => (
            <button
              key={option.key}
              onClick={() => setPeriod(option.key)}
              className={`py-1.5 text-[11px] rounded-lg transition-all cursor-pointer ${period === option.key
                ? 'bg-white text-[#2A2520] font-semibold shadow-[0_1px_2px_rgba(30,35,32,0.08)]'
                : 'text-[#857A6C] font-medium hover:text-[#6B6157]'}`}
            >
              {option.label}
            </button>
          ))}
        </div>

        {periodBooks.length === 0 ? (
          <div className="text-center py-10 px-6 bg-white border border-dashed border-[#E4DAC8] rounded-xl">
            <BookOpen className="w-8 h-8 text-[#C6BCAA] mx-auto mb-2.5" />
            <p className="text-[12px] font-semibold text-[#2A2520]">이 기간에 완독한 책이 아직 없어요.</p>
            <p className="text-[11px] text-[#857A6C] mt-1">완독일을 기록해 두면 여기에 차곡차곡 쌓여요.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {periodBooks.map((b: any) => {
              const dateLabel = formatReadableDate(b.endDate);
              return (
                <button
                  key={b.id}
                  onClick={() => onSelect && onSelect(b)}
                  className="w-full text-left bg-white px-3.5 py-3 rounded-xl border border-[#EAE0CE] flex items-center gap-3 hover:border-[#C9D2C8] transition-colors cursor-pointer"
                >
                  {b.thumbnail ? (
                    <img src={b.thumbnail} alt="cover" loading="lazy" className="w-10 h-14 object-cover rounded-[3px] border border-[#EAE0CE] flex-shrink-0" />
                  ) : (
                    <div className="w-10 h-14 rounded-[3px] bg-[#F8F2E4] border border-[#E7D8C2] flex items-center justify-center flex-shrink-0">
                      <BookOpen className="w-4 h-4 text-[#C2B59E]" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <span className="block font-semibold text-[12.5px] text-[#2A2520] truncate">{b.title}</span>
                    <span className="block text-[10.5px] text-[#9C9284] mt-0.5 truncate">
                      {[b.authors, b.pageCount ? `${b.pageCount}쪽` : '', dateLabel].filter(Boolean).join(' · ')}
                    </span>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <span className={`text-[9.5px] font-semibold px-2 py-0.5 rounded-md whitespace-nowrap ${b.status === 'finished' ? 'bg-[#F1F5EC] text-[#55715E]' : 'bg-[#F7F2E6] text-[#9C9182]'}`}>
                      {statusLabel(b.status)}
                    </span>
                    {normalizeRating(b.rating) > 0 && (
                      <span className="flex items-center gap-1">
                        <StarRow value={b.rating} size={9.5} />
                        <span className="text-[9px] text-[#9C9284] tabular-nums">{formatRatingValue(b.rating)}</span>
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

// [9] 설정 뷰 (서재 이름 · 계정 · Gemini API 키)
const SettingsView = ({
  apiKey, saveKeys, user, isGoogleUser, accountLabel, accountInitial,
  ownerName, defaultOwnerName, shelfTitle, saveOwnerName,
  onLinkGoogle, onSignOut, authBusy
}: any) => {
  const [gKey, setGKey] = useState(apiKey || '');
  const [isSaved, setIsSaved] = useState(false);
  const [nameDraft, setNameDraft] = useState(ownerName || '');
  const [isNameSaved, setIsNameSaved] = useState(false);
  const [guideOpen, setGuideOpen] = useState(true);

  // Firestore에서 키가 비동기로 도착해도 입력칸이 최신 키를 보여주도록 동기화
  useEffect(() => { setGKey(apiKey || ''); }, [apiKey]);

  useEffect(() => { setNameDraft(ownerName || ''); }, [ownerName]);

  const handleSave = () => {
    saveKeys(gKey);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  const handleSaveName = () => {
    saveOwnerName(nameDraft);
    setIsNameSaved(true);
    setTimeout(() => setIsNameSaved(false), 2000);
  };

  const guideSteps = [
    <><a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-[#55715E] underline underline-offset-2 hover:text-[#48624F]">Google AI Studio 바로가기</a>를 눌러 구글 계정으로 로그인해요.</>,
    <><b className="text-[#2A2520] font-semibold">‘API 키 만들기 (Create API key)’</b> 버튼을 클릭해요.</>,
    <>프로젝트를 선택한 뒤 키를 생성해요. (프로젝트가 없으면 새 프로젝트를 선택)</>,
    <><span className="font-mono text-[10px] bg-[#F1F5EC] border border-[#E4E9E2] rounded px-1 py-0.5">AQ.</span>로 시작하는 53자 키를 복사해 위 입력칸에 붙여넣고 <b className="text-[#2A2520] font-semibold">저장</b>을 클릭해요. 목록에 보이는 짧은 글자가 아니라, 키 상세 창의 <b className="text-[#2A2520] font-semibold">‘Copy key(키 복사)’</b> 버튼을 눌러야 전체 키가 복사돼요.</>,
  ];

  return (
    <div className="max-w-md mx-auto space-y-5">
      <PageHeader
        icon={<Settings className="w-4 h-4" />}
        title="서재 설정"
        desc="닉네임 · 계정 · AI 독서 기능을 관리합니다."
      />

      {/* 닉네임 — 서재 제목과 AI 호칭의 기준 */}
      <div className="bg-white p-6 rounded-2xl border border-[#EAE0CE] space-y-4">
        <div>
          <label htmlFor="owner-name" className="block text-[11px] font-medium text-[#6B6157] mb-1.5">
            닉네임 <span className="text-[#9C9284] font-normal">(AI가 ‘{'{닉네임}님'}’이라고 불러요)</span>
          </label>
          <input
            id="owner-name"
            value={nameDraft}
            onChange={e => setNameDraft(e.target.value)}
            placeholder={defaultOwnerName}
            maxLength={20}
            className="w-full p-2.5 bg-[#FDF9F0] border border-[#EAE0CE] rounded-lg text-[12px] focus:outline-none focus:border-[#55715E] focus:bg-white transition-colors"
          />
          <p className="text-[10px] text-[#9C9284] mt-2 leading-relaxed">
            이름이나 애칭을 넣으면 상단 제목이 ‘{'{닉네임}의 서재'}’로 바뀌고, AI 독서 모임이 ‘{'{닉네임}님'}’이라고 불러드려요.
            비워 두면 기본값을 그대로 쓰고, 같은 계정으로 로그인한 다른 기기에도 함께 적용됩니다.
          </p>
        </div>
        <div className="rounded-lg bg-[#FFFCF4] border border-[#EFECE5] px-3 py-2.5 space-y-1">
          <div className="flex items-center gap-2">
            <Feather className="w-3.5 h-3.5 text-[#55715E] flex-shrink-0" />
            <span className="text-[11px] text-[#6B6157] truncate">상단 미리보기 · {(nameDraft.trim() || defaultOwnerName)}의 서재</span>
          </div>
          <div className="flex items-center gap-2 pl-[22px]">
            <span className="text-[10.5px] text-[#9C9284] truncate">AI 호칭 · {honorificName(nameDraft.trim() || defaultOwnerName)}</span>
          </div>
        </div>
        <button
          onClick={handleSaveName}
          className="w-full py-3 bg-[#2A2520] hover:bg-[#3B352E] text-white rounded-xl text-[12px] font-semibold cursor-pointer transition-colors"
        >
          {isNameSaved ? '저장 완료' : '닉네임 저장하기'}
        </button>
      </div>

      {/* 계정 · 동기화 */}
      <div className="bg-white p-6 rounded-2xl border border-[#EAE0CE] space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] tracking-[0.2em] text-[#9C9284]">ACCOUNT</p>
            <p className="mt-1 text-[13px] font-semibold text-[#2A2520] truncate">
              {isGoogleUser ? (user?.displayName || accountLabel || 'Google 계정') : '게스트 모드'}
            </p>
            <p className="text-[11px] text-[#857A6C] truncate mt-0.5">
              {isGoogleUser ? user?.email : '로그인 없이 이 기기에서만 사용 중'}
            </p>
          </div>
          {isGoogleUser ? (
            <span className="w-10 h-10 rounded-full bg-[#55715E] text-white text-[14px] font-semibold flex items-center justify-center flex-shrink-0">{accountInitial}</span>
          ) : (
            <span className="w-10 h-10 rounded-full bg-[#FAF5EE] border border-[#E7D8C2] text-[#7B5E43] flex items-center justify-center flex-shrink-0"><Link2 className="w-4 h-4" /></span>
          )}
        </div>

        {isGoogleUser ? (
          <>
            <div className="flex items-center gap-1.5 text-[10.5px] text-[#55715E] bg-[#F1F5EC] border border-[#D8E2D3] rounded-lg px-2.5 py-2">
              <Cloud className="w-3.5 h-3.5 flex-shrink-0" /> 폰 · 아이패드 · 노트북과 실시간 동기화 중
            </div>
            <button
              onClick={onSignOut}
              disabled={authBusy === 'signout'}
              className="w-full h-10 rounded-xl border border-[#EAE0CE] bg-[#FFFCF4] hover:bg-[#F7F2E6] text-[11.5px] font-medium text-[#857A6C] hover:text-[#8C4B3A] flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              {authBusy === 'signout' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LogOut className="w-3.5 h-3.5" />} 로그아웃
            </button>
          </>
        ) : (
          <>
            <p className="text-[10.5px] text-[#857A6C] leading-relaxed">
              이 기기에만 저장돼 있어요. Google 계정을 연결하면 지금의 책과 기록을 그대로 옮겨 폰·아이패드·노트북에서도 이어서 볼 수 있어요.
            </p>
            <button
              onClick={onLinkGoogle}
              disabled={!!authBusy}
              className="w-full h-11 rounded-xl bg-[#55715E] hover:bg-[#48624F] text-white text-[11.5px] font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              {authBusy === 'link' ? <Loader2 className="w-4 h-4 animate-spin" /> : <GoogleMark className="w-4 h-4" />} Google 계정 연결하기
            </button>
          </>
        )}
      </div>

      {/* Gemini API 키 */}
      <div className="bg-white p-6 rounded-2xl border border-[#EAE0CE] space-y-4">
        <div>
          <label className="block text-[11px] font-medium text-[#6B6157] mb-1.5">
            Gemini API 키
          </label>
          <input
            type="password"
            value={gKey}
            onChange={e => setGKey(e.target.value)}
            placeholder="AI Studio에서 발급받은 Gemini API 키"
            className="w-full p-2.5 bg-[#FDF9F0] border border-[#EAE0CE] rounded-lg text-[12px] font-mono focus:outline-none focus:border-[#55715E] focus:bg-white"
          />
          <p className="text-[10px] text-[#9C9284] mt-2 leading-relaxed">
            독서 모임 대화 · 쪽수 추론 · 사진 형광펜 발췌에 사용돼요.
          </p>
        </div>

        <button
          onClick={handleSave}
          className="w-full py-3 bg-[#2A2520] hover:bg-[#3B352E] text-white rounded-xl text-[12px] font-semibold cursor-pointer transition-colors"
        >
          {isSaved ? '저장 완료' : '키 저장하기'}
        </button>

        {/* 무료 키 발급 가이드 */}
        <div className="pt-4 border-t border-[#F1E9DB]">
          <button
            onClick={() => setGuideOpen(v => !v)}
            className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
          >
            <span className="text-[11.5px] font-semibold text-[#55715E]">
              🔑 무료 Gemini API 키 발급받는 법 <span className="text-[#9C9284] font-normal">(1분 컷)</span>
            </span>
            <ChevronLeft className={`w-3.5 h-3.5 text-[#9C9284] flex-shrink-0 transition-transform ${guideOpen ? 'rotate-90' : '-rotate-90'}`} />
          </button>

          {guideOpen && (
            <ol className="mt-3 space-y-2.5">
              {guideSteps.map((step, i) => (
                <li key={i} className="flex items-start gap-2 text-[10.5px] leading-relaxed text-[#6B6157]">
                  <span className="w-4 h-4 rounded-full bg-[#F1F5EC] border border-[#D8E2D3] text-[#55715E] text-[9px] font-semibold flex items-center justify-center flex-shrink-0 mt-[1px]">{i + 1}</span>
                  <span className="flex-1">{step}</span>
                </li>
              ))}
            </ol>
          )}

          <p className="mt-3 rounded-lg bg-[#FAF5EE] border border-[#E7D8C2] px-3 py-2 text-[10px] leading-relaxed text-[#7B5E43]">
            키가 없어도 책 검색 · 책탑 쌓기 · 독서 노트는 모두 정상 작동해요. 키는 AI 독서 모임 대화 · 쪽수 자동 추론 · 형광펜 사진 OCR에만 사용됩니다.
          </p>
        </div>
      </div>

      <p className="text-center text-[10px] text-[#9C9284] leading-relaxed">
        {shelfTitle} v2.2<br />
        모든 독서 데이터는 Firebase Firestore에 안전하게 보관됩니다.
      </p>
    </div>
  );
};

// 공통 페이지 헤더
const PageHeader = ({ icon, title, desc, action }: { icon: any, title: string, desc?: string, action?: any }) => (
  <div className="flex items-end justify-between gap-3 border-b border-[#EAE0CE] pb-3">
    <div className="min-w-0">
      <h2 className="font-semibold text-[16px] text-[#2A2520] flex items-center gap-2">
        <span className="w-6 h-6 rounded-md bg-[#F1F5EC] border border-[#D8E2D3] flex items-center justify-center text-[#55715E] flex-shrink-0">
          {icon}
        </span>
        {title}
      </h2>
      {desc && <p className="text-[11px] text-[#857A6C] mt-1">{desc}</p>}
    </div>
    {action}
  </div>
);
