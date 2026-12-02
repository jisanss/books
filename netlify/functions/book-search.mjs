// 알라딘 도서 검색 · 상품 상세(쪽수/ISBN) 조회 Netlify Function
//
//   GET /.netlify/functions/book-search?q=검색어      → 도서 목록 (최대 12권)
//   GET /.netlify/functions/book-search?itemId=12345  → 상품 상세 (쪽수 · ISBN)
//
// package.json 이 "type": "module" 이므로 ESM 기본 내보내기(export default) 형식입니다.

const ALADIN_SEARCH = 'https://www.aladin.co.kr/search/wsearchresult.aspx';
const ALADIN_PRODUCT = 'https://www.aladin.co.kr/shop/wproduct.aspx';

// 알라딘이 봇 차단 페이지를 돌려주지 않도록 일반 브라우저와 같은 헤더를 보냅니다.
const REQUEST_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'ko-KR,ko;q=0.9,en;q=0.8',
  Referer: 'https://www.aladin.co.kr/',
};

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const MAX_BOOKS = 12;
const FETCH_TIMEOUT_MS = 9000;

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
      ...CORS_HEADERS,
    },
  });

const NAMED_ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  middot: '·', hellip: '…', mdash: '—', ndash: '–',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”',
  times: '×', copy: '©', reg: '®', trade: '™', deg: '°',
};

const decodeEntities = (value = '') =>
  String(value)
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      try { return String.fromCodePoint(parseInt(hex, 16)); } catch { return ''; }
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      try { return String.fromCodePoint(parseInt(dec, 10)); } catch { return ''; }
    })
    .replace(/&([a-zA-Z]+);/g, (whole, name) => {
      const key = name.toLowerCase();
      return Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, key) ? NAMED_ENTITIES[key] : whole;
    });

const stripHtml = (value = '') =>
  decodeEntities(String(value).replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();

const normalizeImageUrl = (url) => {
  if (!url) return null;
  let out = url.trim().replace(/&amp;/g, '&');
  if (out.startsWith('//')) out = `https:${out}`;
  else if (out.startsWith('http://')) out = `https://${out.slice(7)}`;
  return out;
};

async function fetchHtml(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: REQUEST_HEADERS,
      redirect: 'follow',
      signal: controller.signal,
    });
    if (!res.ok) {
      const err = new Error(`aladin_http_${res.status}`);
      err.status = res.status;
      throw err;
    }
    const buffer = await res.arrayBuffer();
    return new TextDecoder('utf-8').decode(buffer);
  } finally {
    clearTimeout(timer);
  }
}

// 표지 이미지 후보 중 가장 큰 해상도(cover500 > cover200 > cover)를 고릅니다.
function pickThumbnail(block) {
  const pattern = /(?:https?:)?\/\/image\.aladin\.co\.kr\/product\/\d+\/\d+\/(cover(\d+)?|SpineShelf)\/[^"'\s>]+?\.(?:jpg|jpeg|png|gif)/gi;
  const found = [...block.matchAll(pattern)].map((m) => ({
    url: normalizeImageUrl(m[0]),
    kind: (m[1] || '').toLowerCase(),
    size: m[2] ? Number(m[2]) : 0,
  }));
  if (found.length === 0) return null;

  const covers = found.filter((f) => f.kind.startsWith('cover'));
  const pool = covers.length > 0 ? covers : found;
  pool.sort((a, b) => b.size - a.size);
  return pool[0].url;
}

// 알라딘 상품 상세 페이지 → 쪽수 · ISBN
export function parseBookDetail(html = '') {
  // 상품 기본정보 블록(쪽수·크기·무게·ISBN)을 먼저 보고, 없으면 문서 전체에서 찾습니다.
  const infoMatch = html.match(/class=["']conts_info_list1["'][^>]*>([\s\S]{0,800}?)<\/div>/i);
  const infoScope = infoMatch ? infoMatch[1] : '';

  const pageMatch = infoScope.match(/(\d{1,4})\s*쪽/) || html.match(/(\d{1,4})\s*쪽/);
  let pageCount = pageMatch ? Number(pageMatch[1]) : null;
  if (pageCount !== null && (pageCount < 10 || pageCount > 9999)) pageCount = null;

  const isbnMatch =
    infoScope.match(/ISBN\s*[:：]?\s*((?:97[89][-\s]?)?\d{9,12}[\dXx])/) ||
    html.match(/ISBN\s*[:：]?\s*((?:97[89][-\s]?)?\d{9,12}[\dXx])/) ||
    html.match(/ISBN\s*(?:13)?\s*[:：=]?\s*"?([\dXx-]{10,17})/);
  const isbn = isbnMatch ? isbnMatch[1].replace(/\s/g, '') : null;

  const titleMatch =
    html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/class=["']Ere_bo_title["'][^>]*>([\s\S]*?)<\/a>/i);
  const title = titleMatch ? stripHtml(titleMatch[1]) : null;

  const publisherMatch = html.match(/PublisherSearch=[^"']*["'][^>]*>([\s\S]*?)<\/a>/i);
  const publisher = publisherMatch ? stripHtml(publisherMatch[1]) : null;

  return { pageCount, isbn, title, publisher };
}

// 알라딘 검색 결과 HTML → 도서 목록
export function parseSearchResults(html = '', limit = MAX_BOOKS) {
  const marker = '<div class="ss_book_box"';
  const chunks = String(html).split(marker).slice(1);
  const books = [];

  for (const raw of chunks) {
    const block = raw;
    const idMatch = block.match(/^\s*itemId=["'](\d+)["']/i) || block.match(/ItemId=(\d+)/i);
    if (!idMatch) continue;
    const itemId = idMatch[1];

    const titleMatch = block.match(/<a\b[^>]*class=["'][^"']*\bbo3\b[^"']*["'][^>]*>([\s\S]*?)<\/a>/i);
    if (!titleMatch) continue;
    const title = stripHtml(titleMatch[1]);
    if (!title) continue;

    if (books.some((b) => b.itemId === itemId)) continue;

    const subtitleMatch = block.match(/<span class=["']ss_f_g2["']>([\s\S]*?)<\/span>/i);
    const subtitle = subtitleMatch
      ? stripHtml(subtitleMatch[1]).replace(/^[-–:]\s*/, '')
      : '';

    const authors = [...block.matchAll(/href=["'][^"']*AuthorSearch=[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi)]
      .map((m) => stripHtml(m[1]))
      .filter(Boolean)
      .filter((name, i, arr) => arr.indexOf(name) === i)
      .join(', ');

    const publisherMatch = block.match(/href=["'][^"']*PublisherSearch=[^"']*["'][^>]*>([\s\S]*?)<\/a>/i);
    const publisher = publisherMatch ? stripHtml(publisherMatch[1]) : '';

    const dateMatch = block.match(/(\d{4})년\s*(\d{1,2})월/);
    const pubDate = dateMatch ? `${dateMatch[1]}-${String(dateMatch[2]).padStart(2, '0')}` : '';

    const categoryMatch = block.match(/<span class=["']tit_category["']>([\s\S]*?)<\/span>/i);
    const category = categoryMatch ? stripHtml(categoryMatch[1]).replace(/^\[|\]$/g, '') : '';

    // 판매가 (있으면) — 표지 옆 카드에 함께 보여줄 수 있도록 숫자만 담습니다.
    const priceMatch = block.match(/class=["']ss_p2["'][^>]*>\s*<em>\s*([\d,]+)\s*원/i);
    const price = priceMatch ? Number(priceMatch[1].replace(/,/g, '')) : null;

    books.push({
      itemId,
      title,
      subtitle,
      authors: authors || '저자 미상',
      publisher: publisher || '',
      pubDate,
      category,
      price,
      thumbnail: pickThumbnail(block),
      link: `${ALADIN_PRODUCT}?ItemId=${itemId}`,
    });

    if (books.length >= limit) break;
  }

  return books;
}

export default async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return jsonResponse({ ok: false, error: 'method_not_allowed' }, 405);
  }

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return jsonResponse({ ok: false, error: 'bad_request' }, 400);
  }

  const itemId = (url.searchParams.get('itemId') || '').trim();
  const query = (url.searchParams.get('q') || '').trim();

  // 1) 상품 상세: 쪽수 · ISBN
  if (itemId) {
    if (!/^\d{1,12}$/.test(itemId)) {
      return jsonResponse({ ok: false, error: 'invalid_item_id' }, 400);
    }
    try {
      const html = await fetchHtml(`${ALADIN_PRODUCT}?ItemId=${encodeURIComponent(itemId)}`);
      const detail = parseBookDetail(html);
      return jsonResponse({
        ok: true,
        source: 'aladin',
        itemId,
        pageCount: detail.pageCount,
        isbn: detail.isbn,
        title: detail.title,
        publisher: detail.publisher,
        link: `${ALADIN_PRODUCT}?ItemId=${itemId}`,
      });
    } catch (error) {
      return jsonResponse(
        {
          ok: false,
          error: 'detail_fetch_failed',
          itemId,
          message: error?.name === 'AbortError' ? 'timeout' : String(error?.message || error),
        },
        502,
      );
    }
  }

  // 2) 도서 검색
  if (!query) {
    return jsonResponse({ ok: false, error: 'query_required' }, 400);
  }
  if (query.length > 120) {
    return jsonResponse({ ok: false, error: 'query_too_long' }, 400);
  }

  const searchUrl = `${ALADIN_SEARCH}?SearchTarget=Book&SearchWord=${encodeURIComponent(query)}`;

  try {
    const html = await fetchHtml(searchUrl);
    const books = parseSearchResults(html, MAX_BOOKS);
    return jsonResponse({
      ok: true,
      source: 'aladin',
      query,
      count: books.length,
      books,
    });
  } catch (error) {
    return jsonResponse(
      {
        ok: false,
        error: 'search_fetch_failed',
        query,
        message: error?.name === 'AbortError' ? 'timeout' : String(error?.message || error),
      },
      502,
    );
  }
};
