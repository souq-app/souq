// import-listing — reads ONE listing page that a signed-in user pasted, and returns its fields.
// Layered so a site redesign degrades gracefully instead of breaking:
//   1. JSON-LD (Product / Thing / BreadcrumbList)   2. OpenGraph / meta tags
//   3. small per-site hints (Haraj city, price)       4. visible page text (client parses it like «الصق إعلان»)
// The client never shows an error: whatever is missing it asks for, and if nothing came back it opens the paste box.
// Deploy: supabase functions deploy import-listing   (needs supabase/009_import.sql first)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const DAILY_LIMIT = 15;
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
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
const cleanTitle = (t: string) => t.replace(/\s*[|\-–—]\s*(موقع\s+)?[^|\-–—]{2,25}$/, '').trim();
const toNum = (v: unknown) => { const n = +String(v ?? '').replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[^\d.]/g, ''); return n > 0 ? Math.round(n) : 0; };

function extract(html: string, url: URL) {
  const out: Record<string, unknown> = { title: '', desc: '', price: 0, city: '', crumbs: [] as string[], images: [] as string[], layers: [] as string[] };
  const layers = out.layers as string[];
  // 1) JSON-LD
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let data: any; try { data = JSON.parse(m[1]); } catch { continue; }
    for (const n of (Array.isArray(data) ? data : data['@graph'] || [data])) {
      const t = String(n?.['@type'] || '');
      if (/Product|Thing|Offer|Vehicle|Car|Residence|Accommodation|Article/i.test(t) && n.name) {
        out.title ||= String(n.name); out.desc ||= String(n.description || '');
        const of = Array.isArray(n.offers) ? n.offers[0] : n.offers; out.price ||= toNum(of?.price ?? of?.lowPrice);
        const im = n.image; if (im) (out.images as string[]).push(...(Array.isArray(im) ? im : [im]).map((x: any) => x?.url || x).filter((x: any) => typeof x === 'string'));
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
  // 3) per-site hints (optional; a miss just means the client asks)
  if (/haraj\.com\.sa$/.test(url.hostname)) {
    const strip = (s: string) => decode(s.replace(/<br\s*\/?>|<\/(p|div|li)>/gi, '\n').replace(/<[^>]+>/g, '')).replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
    const block = (k: string) => { const i = html.indexOf(`data-testid="${k}"`); if (i < 0) return ''; const s = html.indexOf('>', i) + 1; const e = html.indexOf('data-testid=', s); return strip(html.slice(s, e < 0 ? s + 6000 : html.lastIndexOf('<', e))); };
    const t = block('post_title'); if (t) { out.title = t; layers.push('site'); }
    const art = block('post-article'); if (art.length > String(out.desc).length * 0.8) out.desc = art;   // full text, not the SEO excerpt
    out.city ||= block('post-city');
    out.tags = [...html.matchAll(/data-testid="post-tag-([^"]+)"/g)].map(m => decode(m[1]));
    // car data lives in the page's serialized state as "key",value pairs
    const num = (k: string) => +((html.match(new RegExp(`\\\\?"${k}\\\\?",(\\d+)`)) || [])[1] || 0);
    const str = (k: string) => (html.match(new RegExp(`\\\\?"${k}\\\\?",\\\\?"([A-Z_]+)`)) || [])[1] || '';
    const isCar = /carOrRelated\\?",\\?"CAR/.test(html) && /\\?"(?:gear|mileage)\\?",/.test(html);   // a real car, not parts or plates
    if (isCar) {
      out.car = { year: num('model'), mileage: num('mileage'), fuel: str('fuel'), gear: str('gear'), condition: str('condition') };
      // Haraj takes car prices in thousands (18 = 18,000)
      const p = +(out.price as number) || 0;
      out.price = p > 0 && p <= 3 ? 0 : p > 3 && p < 2000 ? p * 1000 : p;   // 1 = «no price» placeholder
    }
    // Haraj prefixes the text with generated lines: enum codes (WHITE, DEDICATED) and the category path — drop them
    const tg = out.tags as string[], tagTxt = tg.join(' ');
    const lines = String(out.desc).split('\n').filter(l => !/^[A-Z0-9_ ]+$/.test(l.trim()));
    if (lines.length > 1 && !isCar && lines[0].length < 60 && lines[0].split(/\s+/).every(w => tagTxt.includes(w))) lines.shift();
    out.desc = lines.join('\n');
    // cars: a clean title from the structured data — «تويوتا كامري 2019» instead of «كامري2019»
    const yr = (out.car as any)?.year;
    if (isCar && yr && tg[1] && tg[2]) {
      const brand = tg[1].replace(/\s*[A-Za-z].*$/, '') || tg[1];
      let model = tg[2].replace(tg[1], '').trim() || tg[2];
      const trim = ((tg.find(x => x.includes(',')) || '').split(',')[1] || '').trim();
      if (trim && trim.length <= 10 && trim.toUpperCase().startsWith(model.toUpperCase())) model = trim;
      else if (trim && trim.length <= 10) model += ' ' + trim;
      const extra = /ايجار|إيجار|تنازل|مصدوم|تشليح|اقساط|أقساط|قطع غيار/.exec(String(out.title));
      out.title = `${brand} ${model} ${yr}`.replace(/\s+/g, ' ').trim() + (extra ? ' — ' + extra[0] : '');
    }
  }
  out.title = String(out.title).replace(/^للبيع\s*[:：\-]?\s+(?=\S{2,})/, '').replace(/\s+للبيع(?:\s+(?:المستعجل|مستعجل|عاجل))?$/, '').replace(/([؀-ۿ])(\d)/g, '$1 $2').replace(/(\d)([؀-ۿ])/g, '$1 $2').trim();
  // never hand back a description that just repeats the title
  { const norm = (s: string) => s.replace(/[\s\p{P}]+/gu, '');
    const dl = String(out.desc).split('\n'); if (dl.length > 1 && norm(dl[0]) === norm(String(out.title))) dl.shift();
    out.desc = norm(dl.join('')) === norm(String(out.title)) ? '' : dl.join('\n'); }
  // a price written in the text («السعر: 18,000») beats a missing or tiny structured one
  const pm = String(out.desc).match(/(?:السعر|سعر|بسعر|المطلوب|price)\s*[:：\-]?\s*([\d٠-٩][\d٠-٩,٬.]*)\s*(ألف|الف|k)?/i) || [];
  const said = toNum(pm[1]) * (pm[2] ? 1000 : 1);
  if ((out.price as number) > 0 && (out.price as number) <= 10) out.price = 0;
  if (said >= 50 && (!out.price || (out.price as number) < said / 50)) out.price = said;
  // 4) visible text — only when the page gave nothing structured at all
  if (!out.desc && !out.title) {
    const body = (html.match(/<(?:main|article)[\s\S]*<\/(?:main|article)>/i) || html.match(/<body[\s\S]*<\/body>/i) || [html])[0]
      .replace(/<(script|style|noscript|svg|header|footer|nav)[\s\S]*?<\/\1>/gi, ' ').replace(/<br\s*\/?>|<\/(p|div|li|h\d)>/gi, '\n').replace(/<[^>]+>/g, ' ');
    const text = decode(body).replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
    if (text.length > 30) { out.desc = String(out.desc || '') + (out.desc ? '\n' : '') + text.slice(0, 1500); layers.push('text'); }
  }
  out.desc = String(out.desc).slice(0, 2000);
  out.images = [...new Set((out.images as string[]).map(s => { try { return new URL(s, url).href; } catch { return ''; } }))]
    .filter(s => /^https:/.test(s) && !/logo|icon|avatar|sprite/i.test(s)).slice(0, 6);
  return out;
}

async function fetchImage(src: string): Promise<string> {
  const u = await safeUrl(src); if (!u) return '';
  try {
    const r = await fetch(u, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(6000) });
    const type = r.headers.get('content-type') || ''; if (!r.ok || !type.startsWith('image/')) return '';
    const buf = new Uint8Array(await r.arrayBuffer()); if (buf.length > 3_000_000) return '';
    let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return `data:${type.split(';')[0]};base64,${btoa(bin)}`;
  } catch { return ''; }
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ ok: false, reason: 'method' }, 405);
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || (() => { try { return String(Object.values(JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}'))[0] || ''); } catch { return ''; } })();
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, key);
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: { user } } = await admin.auth.getUser(jwt);
  if (!user) return json({ ok: false, reason: 'auth' }, 401);

  const { url: raw } = await req.json().catch(() => ({}));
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
  if (!ok) return json({ ok: false, reason: 'read' });
  delete res.images;
  return json({ ok: true, dup: (dup || 0) > 0, source: url.hostname, ...res });
});
