// import-listing — reads ONE listing page that a signed-in user pasted, and returns its fields.
// Layered so a site redesign degrades gracefully instead of breaking:
//   1. JSON-LD (Product / Thing / BreadcrumbList)   2. OpenGraph / meta tags
//   3. small per-site hints (Haraj city, price)       4. visible page text (client parses it like «الصق إعلان»)
// The client never shows an error: whatever is missing it asks for, and if nothing came back it opens the paste box.
// Deploy: supabase functions deploy import-listing   (needs supabase/009_import.sql first)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.95.0';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const DAILY_LIMIT = 15;
// desktop browser: sites give it the full page (mobile UAs often get a lighter one)
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const UA_MOBILE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
let selftests = 0;
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });

// ── SSRF guard: public http(s) hosts only ──
const PRIVATE = [/^127\./, /^10\./, /^192\.168\./, /^172\.(1[6-9]|2\d|3[01])\./, /^169\.254\./, /^0\./, /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./, /^::1$/, /^f[cd]/i, /^fe80/i];
async function safeUrl(raw: string): Promise<URL | null> {
  let u: URL; try { u = new URL(raw.trim()); } catch { return null; }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password) return null;
  if (u.port && !['80', '443'].includes(u.port)) return null;
  const h = u.hostname;
  if (/^[\d.]+$/.test(h) || h.includes(':') || /(^|\.)(localhost|local|internal)$/i.test(h)) return null;
  try {
    const ips = [...await Deno.resolveDns(h, 'A').catch(() => []), ...await Deno.resolveDns(h, 'AAAA').catch(() => [])];
    if (!ips.length || ips.some(ip => PRIVATE.some(r => r.test(ip)))) return null;
  } catch { return null; }
  return u;
}

const NAMED: Record<string, string> = { nbsp: ' ', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…', laquo: '«', raquo: '»', times: '×' };
const decode = (s: string) => s.replace(/&(nbsp|ndash|mdash|rsquo|lsquo|rdquo|ldquo|hellip|laquo|raquo|times);/g, (_, k) => NAMED[k]).replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, '&');
const metaAll = (h: string, key: string) => [...h.matchAll(new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*>`, 'gi'))]
  .map(m => decode((m[0].match(/content=["']([^"']*)["']/i) || [])[1] || '')).filter(Boolean);
const meta = (h: string, key: string) => metaAll(h, key)[0] || '';
const cleanTitle = (t: string) => t.replace(/\s+\|\s+[^|]{2,30}$/, '').trim();   // only a « | Site name» suffix
const toNum = (v: unknown) => { const n = +String(v ?? '').replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[^\d.]/g, ''); return n > 0 ? Math.round(n) : 0; };

// The same text, uncut: look for the short description's first words in the page (plain, JSON-escaped once or
// twice as in React/Next payloads) and read to that string's end. Only a longer copy that starts the same way wins.
function fullText(html: string, short: string): string {
  const s = short.trim(), ns = (x: string) => x.replace(/\s+/g, '');
  const pre = s.split('\n')[0].slice(0, 30); if (pre.length < 12 || s.length < 120) return short;
  const esc = (x: string) => JSON.stringify(x).slice(1, -1);
  const head = ns(s).slice(0, Math.min(200, ns(s).length - 5));
  let best = short;
  for (const [L, p] of [[0, pre], [1, esc(pre)], [2, esc(esc(pre))]] as [number, string][]) {
    let i = -1, guard = 0;
    while ((i = html.indexOf(p, i + 1)) > -1 && guard++ < 40) {
      let k = i, raw = '';
      while (k < html.length && k - i < 30000) {
        const c = html[k];
        if (L === 0 && c === '<' && /^<br\s*\/?>/i.test(html.slice(k, k + 8))) { raw += '\n'; k = html.indexOf('>', k) + 1; continue; }   // line breaks inside the text
        if (L === 0 && c === '<') {
          const tag = html.slice(k, k + 300).match(/^<(\/?)(span|b|strong|i|em|a|u|font|bdi|mark)\b[^>]*>/i);
          if (!tag) break;                                   // a block ends the text
          // the site's own «tap to show the number» button inside the text is not the seller's words
          if (!tag[1] && /placeholder|phone_key|show-?phone/i.test(tag[0])) { const end = html.indexOf('</' + tag[2], k); if (end < 0) break; k = html.indexOf('>', end) + 1; continue; }
          k += tag[0].length; continue;                     // inline formatting: keep its text
        }
        if (L > 0 && c === '"') { let b = 0, q = k - 1; while (html[q] === '\\') { b++; q--; } if (b === (L === 2 ? 1 : 0)) { if (L === 2) raw = raw.slice(0, -1); break; } }
        raw += c; k++;
      }
      if (L === 0) raw = raw.split(/"\s*\/?>|"\s+[a-z-]+="/i)[0];   // ran out of an attribute (content="…"/>) — text may hold quotes itself
      let t = raw; try { for (let n = 0; n < L; n++) t = JSON.parse('"' + t + '"'); } catch { continue; }
      t = decode(t).replace(/<br\s*\/?>/gi, '\n').replace(/<span[^>]*(?:placeholder|phone_key)[^>]*>[\s\S]*?<\/span>/gi, '').replace(/<\/?[a-z][^>]*(?:>|$)/gi, '').trim();   // markup that came along in a JSON copy
      if (/[{}]|=>|;\s*\n/.test(t.slice(s.length))) continue;   // ran into code, not text
      if (t.length > best.length && ns(t).startsWith(head)) best = t;
    }
  }
  return best;
}

function extract(html: string, url: URL) {
  const out: Record<string, unknown> = { title: '', desc: '', price: 0, city: '', crumbs: [] as string[], images: [] as string[], layers: [] as string[] };
  const layers = out.layers as string[];
  // 1) JSON-LD
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let data: any; try { data = JSON.parse(m[1]); } catch { continue; }
    // nested shapes too (WebPage.mainEntity, Offer.itemOffered, @graph); only the FIRST product is the ad — later ones are «related ads»
    const nodes: any[] = []; const walk = (x: any, d = 0) => { if (!x || typeof x !== 'object' || d > 4) return; if (Array.isArray(x)) return x.forEach(y => walk(y, d + 1)); nodes.push(x); ['@graph', 'mainEntity', 'itemOffered'].forEach(k => x[k] && walk(x[k], d + 1)); };
    walk(data);
    for (const n of nodes) {
      const t = String(n?.['@type'] || '');
      if (/Product|Thing|Vehicle|Car|Residence|Accommodation|Article|Offer/i.test(t) && n.name && !layers.includes('jsonld')) {
        out.title ||= String(n.name); out.desc ||= String(n.description || '');
        const of = Array.isArray(n.offers) ? n.offers[0] : n.offers; out.price ||= toNum(of?.price ?? of?.lowPrice);
        const im = n.image; if (im) (out.images as string[]).push(...(Array.isArray(im) ? im : [im]).map((x: any) => x?.url || x?.contentUrl || x).filter((x: any) => typeof x === 'string'));
        if (n.category && !(out.crumbs as string[]).length) out.crumbs = String(n.category).split(/[\/>›|]/).map(s => s.trim()).filter(Boolean);
        // cars described the schema.org way (OpenSooq and others): year, mileage, gear, new/used — the site's own fields
        if (/Car|Vehicle/i.test(t)) { const yr = parseInt(String(n.vehicleModelDate || n.modelDate || n.productionDate || '')); const cond = String(n.itemCondition || of?.itemCondition || ''); out.car = { year: yr > 1950 && yr < 2100 ? yr : null, mileage: toNum(n.mileageFromOdometer?.value), fuel: n.fuelType || null, gear: n.vehicleTransmission || null, condition: /New/i.test(cond) ? 'NEW' : /Used/i.test(cond) ? 'USED' : null }; }
        layers.push('jsonld');
      }
      if (/BreadcrumbList/i.test(t)) out.crumbs = (n.itemListElement || []).map((x: any) => x?.item?.name || x?.name).filter(Boolean);
    }
  }
  // 2) OpenGraph / meta
  const ogT = meta(html, 'og:title') || meta(html, 'twitter:title') || decode((html.match(/<title[^>]*>([^<]*)/i) || [])[1] || '');
  const ogD = meta(html, 'og:description') || meta(html, 'description');
  if (!out.title && ogT) { out.title = ogT; layers.push('og'); }
  if (!out.desc && ogD) { out.desc = ogD; layers.push('og'); }
  out.title = cleanTitle(String(out.title));
  out.price ||= toNum(meta(html, 'product:price:amount') || meta(html, 'og:price:amount'));
  (out.images as string[]).push(...metaAll(html, 'og:image'), ...metaAll(html, 'twitter:image'));
  // 2b) any site: JSON-LD/meta descriptions are often cut (150–300 chars). The seller's full text is usually
  // further down the same page (HTML or the app's JSON payload) — find it by its opening words and take it whole.
  out.desc = fullText(html, String(out.desc || ''));
  // OpenSooq: the ad's own photo list (JSON-LD only carries the first one)
  if (/(^|\.)opensooq\.com$/.test(url.hostname)) {
    const g = html.match(/\\*"gallery\\*":\{[\s\S]{0,400}?\\*"media\\*":\[([\s\S]*?)\]/);
    if (g) { const ims = [...new Set([...g[1].matchAll(/\\*"uri\\*":\\*"([^"\\]+)/g)].map(x => x[1]))].map(u => 'https://opensooq-imagesv2.os-cdn.com/previews/1024x0/' + u + '.webp'); if (ims.length) { out.images = ims; layers.push('site'); } }
  }
  // 3) per-site hints (optional; a miss just means the client asks)
  if (/haraj\.com\.sa$/.test(url.hostname)) {
    const strip = (s: string) => decode(s.replace(/<br\s*\/?>|<\/(p|div|li)>/gi, '\n').replace(/<[^>]+>/g, '')).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();   // keeps the seller's line breaks
    const block = (k: string) => { const i = html.indexOf(`data-testid="${k}"`); if (i < 0) return ''; const s = html.indexOf('>', i) + 1; const e = html.indexOf('data-testid=', s); return strip(html.slice(s, e < 0 ? s + 6000 : html.lastIndexOf('<', e))); };
    // LITERAL copy: the seller's title box → title, the seller's text → description. No rewording.
    const t = block('post_title'); if (t) { out.title = t; layers.push('site'); }
    // the article is: [Haraj's generated summary] <!-- --><!-- --> [what the seller typed] <!-- --><!-- --> [spec list]
    const ai = html.indexOf('data-testid="post-article"');
    if (ai > -1) {
      const s = html.indexOf('>', ai) + 1, e = html.indexOf('</article>', s);
      const parts = html.slice(s, e < 0 ? s + 20000 : e).split(/<!--\s*-->\s*<!--\s*-->/).map(strip).filter(Boolean);
      // part 0 is Haraj's own generated line whenever a separator exists; the seller's text is part 1 (key: value lines included)
      const own = parts.length >= 2 ? parts[1] : parts[0];
      if (own) { out.desc = own; layers.push('site'); }
      if (parts.length >= 3) out.specs = parts[2];
    }
    out.city ||= block('post-city');
    out.tags = [...html.matchAll(/data-testid="post-tag-([^"]+)"/g)].map(m => decode(m[1]));
    // car data lives in the page's serialized state as "key",value pairs
    const num = (k: string) => +((html.match(new RegExp(`\\\\?"${k}\\\\?",(\\d+)`)) || [])[1] || 0);
    const str = (k: string) => (html.match(new RegExp(`\\\\?"${k}\\\\?",\\\\?"([A-Z_]+)`)) || [])[1] || '';
    const isCar = /carOrRelated\\?",\\?"CAR/.test(html) && /\\?"(?:gear|mileage)\\?",/.test(html);   // a real car, not parts or plates
    if (isCar) {
      out.car = { year: num('model'), mileage: num('mileage'), fuel: str('fuel'), gear: str('gear'), condition: str('condition') };
      // Haraj stores car prices in thousands (18 = 18,000) — same value, just the unit
      const p = +(out.price as number) || 0;
      if (p > 0 && p < 2000) out.price = p * 1000;
    }
  }
  // 4) visible text — only when the page gave nothing structured at all
  if (!out.desc && !out.title) {
    const body = (html.match(/<(?:main|article)[\s\S]*<\/(?:main|article)>/i) || html.match(/<body[\s\S]*<\/body>/i) || [html])[0]
      .replace(/<(script|style|noscript|svg|header|footer|nav)[\s\S]*?<\/\1>/gi, ' ').replace(/<br\s*\/?>|<\/(p|div|li|h\d)>/gi, '\n').replace(/<[^>]+>/g, ' ');
    const text = decode(body).replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
    if (text.length > 30) { out.desc = String(out.desc || '') + (out.desc ? '\n' : '') + text.slice(0, 1500); layers.push('text'); }
  }
  out.desc = String(out.desc).slice(0, 6000);
  out.images = [...new Set((out.images as string[]).map(s => { try { return new URL(s, url).href; } catch { return ''; } }))]
    .filter(s => /^https:/.test(s) && !/logo|icon|avatar|sprite/i.test(s)).slice(0, 30);
  if (/معلومات العقار حسب الرخصة|تاريخ انتهاء رخصة الإعلان/.test(html)) out.realestate = true;
  if (/العرض محذوف او قديم|هذا الإعلان (?:غير متوفر|محذوف)|listing (?:is )?(?:no longer|not) available/i.test(html)) out.gone = true;
  // a bot-check / blocked page is never an ad
  if (/^(Just a moment|Attention Required|Access denied|Please wait|Security check|One more step)/i.test(String(out.title)) || /challenge-platform|cf-chl-|captcha-delivery/i.test(html.slice(0, 20000))) out.blocked = true;
  return out;
}

async function fetchImage(src: string, retry = 1): Promise<string> {
  const u = await safeUrl(src); if (!u) return '';
  try {
    const r = await fetch(u, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(6000) });
    const type = r.headers.get('content-type') || ''; if (!r.ok || !type.startsWith('image/')) return '';
    const buf = new Uint8Array(await r.arrayBuffer()); if (buf.length > 3_000_000) return '';
    let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return `data:${type.split(';')[0]};base64,${btoa(bin)}`;
  } catch { return retry ? fetchImage(src, 0) : ''; }
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ ok: false, reason: 'method' }, 405);
  const body = await req.json().catch(() => ({}));
  // self-test: public listing pages, nothing stored, photos only counted, capped per instance — used to measure accuracy
  if (body.selftest) {
    const u = await safeUrl(String(body.url || ''));
    if (!u) return json({ ok: false, reason: 'url' });
    if (++selftests > 400) return json({ ok: false, reason: 'limit' });
    try {
      const r = await fetch(u, { headers: { 'User-Agent': body.ua === 'mobile' ? UA_MOBILE : UA, 'Accept-Language': 'ar,en;q=0.8', Accept: 'text/html' }, redirect: 'follow', signal: AbortSignal.timeout(9000) });
      const html = await r.text(), res = extract(html, new URL(r.url || u.href));
      return json({ ok: true, status: r.status, len: html.length, hasArticle: html.includes('post-article'), title: res.title, desc: res.desc,
        images: (res.images as string[]).length, price: res.price, city: res.city, car: res.car || null, tags: res.tags || [], crumbs: res.crumbs, layers: res.layers, realestate: !!res.realestate, blocked: !!res.blocked, gone: !!res.gone,
        ...(body.photos ? await (async () => { const t = Date.now(), ph = (await Promise.all((res.images as string[]).map(s => fetchImage(s)))).filter(Boolean); return { photosOk: ph.length, photoKB: Math.round(ph.reduce((a, p) => a + p.length, 0) / 1024), photoMs: Date.now() - t }; })() : {}),
        ...(body.db ? await (async () => { const k = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || (() => { try { return String(Object.values(JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}'))[0] || ''); } catch { return ''; } })(); const { count, error } = await createClient(Deno.env.get('SUPABASE_URL')!, k).from('import_log').select('id', { count: 'exact', head: true }); return { db: error ? 'ERR ' + JSON.stringify(error).slice(0, 200) : 'ok ' + count, keyKind: k.slice(0, 7), hasLegacy: !!Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') }; })() : {}) });
    } catch (e) { return json({ ok: false, reason: 'fetch', error: String((e as Error).message || e).slice(0, 120) }); }
  }
  const key =Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || (() => { try { return String(Object.values(JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}'))[0] || ''); } catch { return ''; } })();
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, key);
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: { user } } = await admin.auth.getUser(jwt);
  if (!user) return json({ ok: false, reason: 'auth' }, 401);

  const raw = body.url;
  const url = await safeUrl(String(raw || ''));
  if (!url) return json({ ok: false, reason: 'url' });

  const since = new Date(Date.now() - 864e5).toISOString();
  const { count } = await admin.from('import_log').select('id', { count: 'exact', head: true }).eq('user_id', user.id).gte('created_at', since);
  if ((count || 0) >= DAILY_LIMIT) return json({ ok: false, reason: 'limit' });
  const { count: dup } = await admin.from('import_log').select('id', { count: 'exact', head: true }).eq('url', url.href).eq('ok', true).neq('user_id', user.id);

  let res: Record<string, unknown> = {}, ok = false, err = '';
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'ar,en;q=0.8', Accept: 'text/html' }, redirect: 'follow', signal: AbortSignal.timeout(9000) });
    if (!r.ok) throw new Error('http ' + r.status);
    const html = (await r.text()).slice(0, 1_500_000);
    res = extract(html, new URL(r.url || url.href));
    ok = !!(res.title || String(res.desc || '').length > 30);
    if (res.realestate) { ok = false; err = 'realestate'; }
    if (res.blocked) { ok = false; err = 'blocked'; }
    if (ok) res.photos = (await Promise.all((res.images as string[]).map(fetchImage))).filter(Boolean);
  } catch (e) { err = String((e as Error).message || e).slice(0, 120); }

  const missing = ['title', 'price', 'desc', 'city'].filter(k => !res[k]).concat((res.photos as string[] || []).length ? [] : ['photos']);
  await admin.from('import_log').insert({ user_id: user.id, host: url.hostname, url: url.href, ok, layers: res.layers || [], missing, error: err || null });

  // health: many failures for one site in 24h → tell the admin once a day
  if (!ok) {
    const { data: h } = await admin.from('import_log').select('ok').eq('host', url.hostname).gte('created_at', since).limit(200);
    const fails = (h || []).filter(x => !x.ok).length;
    if (fails >= 5 && fails / Math.max(1, (h || []).length) >= 0.5) {
      const { data: first } = await admin.rpc('import_alert_once', { site: url.hostname });
      if (first) await admin.rpc('notify_admin', { msg: `⚠️ سوق: نقل الإعلانات من ${url.hostname} يفشل (${fails} مرات اليوم). غالباً الموقع غيّر صفحته — الناس تتحول تلقائياً للصق النص.` });
    }
  }
  if (/^http (401|403|429|503)/.test(err)) err = 'blocked';   // the site turned us away (bot check)
  if (/^http (404|410)/.test(err) || res.gone) err = 'gone';      // the ad was removed on the site
  if (err === 'realestate' || err === 'blocked' || err === 'gone') return json({ ok: false, reason: err });
  if (!ok) return json({ ok: false, reason: 'read' });
  res.imagesTotal = (res.images as string[] || []).length;
  delete res.images;
  return json({ ok: true, dup: (dup || 0) > 0, source: url.hostname, ...res });
});
