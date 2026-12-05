// Extrema · servidor (Cloudflare Pages, modo avançado). Uso interno da equipa, com palavra-passe.
// Rotas: GET / (entrada ou aplicação), POST /entrar, GET /sair, GET /api/anuncio?url=…
const SENHA = 'extrema';
const COOKIE = 'ext_s';

async function sha(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, '0')).join('');
}
async function ficha() { return (await sha('extrema-ipr-' + SENHA)).slice(0, 40); }
function cookieDe(req) {
  const c = req.headers.get('cookie') || '';
  const m = c.match(new RegExp('(?:^|; )' + COOKIE + '=([^;]+)'));
  return m ? m[1] : '';
}
const H = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' };

export default {
  async fetch(req) {
    const u = new URL(req.url);
    const ok = cookieDe(req) === await ficha();

    if (u.pathname === '/robots.txt') return new Response('User-agent: *\nDisallow: /\n', { headers: { 'content-type': 'text/plain' } });

    if (u.pathname === '/entrar' && req.method === 'POST') {
      const f = await req.formData();
      if ((f.get('senha') || '').toString().trim().toLowerCase() === SENHA) {
        return new Response(null, { status: 303, headers: { location: '/', 'set-cookie': `${COOKIE}=${await ficha()}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000` } });
      }
      return new Response(paginaEntrada(true), { status: 401, headers: H });
    }
    if (u.pathname === '/sair') {
      return new Response(null, { status: 303, headers: { location: '/', 'set-cookie': `${COOKIE}=; Path=/; Max-Age=0` } });
    }
    if (!ok) {
      if (u.pathname.startsWith('/api/')) return Response.json({ erro: 'sem sessão' }, { status: 401 });
      return new Response(paginaEntrada(false), { headers: H });
    }
    if (u.pathname === '/api/descobrir') {
      try { return await descobrir(u.searchParams.get('site') || ''); }
      catch (e) { return Response.json({ erro: String(e && e.message || e) }, { status: 500 }); }
    }
    if (u.pathname === '/api/ensaio-imovirtual') {
      // Ensaio interno: uma página da listagem de terrenos ≥ 5 ha do Imovirtual, só com o que interessa.
      try {
        const p = Math.max(1, Math.min(60, +u.searchParams.get('p') || 1));
        const r = await fetch('https://www.imovirtual.com/pt/resultados/comprar/terreno/todo-o-pais?limit=72&areaMin=50000&page=' + p, { headers: UA });
        const t = await r.text();
        const m = t.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
        if (!m) return Response.json({ erro: 'sem dados', st: r.status }, { status: 502 });
        const sa = JSON.parse(m[1]).props.pageProps.data.searchAds;
        return Response.json({ total: sa.pagination.totalPages, itens: sa.items.filter(x => x.agency).map(x => ({ ag: x.agency.name, agid: x.agency.id, slug: x.slug, ha: (x.areaInSquareMeters || 0) / 1e4 })) });
      } catch (e) { return Response.json({ erro: String(e && e.message || e) }, { status: 500 }); }
    }
    if (u.pathname === '/api/anuncio') {
      try { return await lerAnuncio(u.searchParams.get('url') || ''); }
      catch (e) { return Response.json({ erro: 'Não foi possível ler este anúncio (' + (e && e.message || 'erro') + ').' }, { status: 500 }); }
    }
    return new Response(APP, { headers: H });
  }
};

// ---------- leitura do anúncio ----------
const PISTAS = [
  ['barragem|albufeira|lago|alqueva|charca|açude|represa', 'água parada (barragem, lago ou charca)'],
  ['\\brio\\b|ribeira|ribeiro|riacho|guadiana|tejo|zêzere|sado|douro', 'rio ou ribeira'],
  ['nascente|furo|poço|regadio|edia', 'água de rega ou nascente'],
  ['montado|sobreir|sobro|azinh', 'montado'],
  ['olival|oliveira', 'olival'],
  ['vinha', 'vinha'],
  ['eucalipt|pinhal|pinheir', 'pinhal ou eucaliptal'],
  ['ruína|ruina', 'ruínas'],
  ['monte alentejano|\\bmonte\\b', 'monte'],
  ['capela|solar|palácio|palacete|convento|castelo|torre|moinho', 'património (capela, solar, moinho)'],
  ['piscina', 'piscina'],
  ['aeródromo|pista', 'pista ou aeródromo'],
  ['serra|parque natural|reserva natural', 'serra ou área protegida'],
  ['plana|planície', 'relevo plano'],
  ['ondulad|dobrad|declive|encosta|vale|cumeada|acidentad', 'relevo ondulado ou dobrado'],
];
function limpar(html) {
  return html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|h\d|dt|dd|tr|td|th|label)>/gi, '\n').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&#039;/g, "'").replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
}
function meta(html, nome) {
  const m = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${nome}["'][^>]+content=["']([^"']*)["']`, 'i'))
    || html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']${nome}["']`, 'i'));
  return m ? limpar(m[1]) : '';
}
function num(s) { return parseFloat(s.replace(/\s/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.')); }

async function lerAnuncio(url) {
  let alvo;
  try { alvo = new URL(url); } catch { return Response.json({ erro: 'O link não parece um endereço válido.' }, { status: 400 }); }
  if (!/^https?:$/.test(alvo.protocol)) return Response.json({ erro: 'O link tem de começar por http ou https.' }, { status: 400 });
  let html;
  try {
    const r = await fetch(alvo.toString(), { headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36', 'accept-language': 'pt-PT,pt;q=0.9' }, redirect: 'follow' });
    if (r.status === 403 || r.status === 429) return Response.json({ erro: 'Este portal não deixa ler o anúncio automaticamente. Experimente o link do mesmo imóvel no site da agência.' }, { status: 422 });
    if (!r.ok) return Response.json({ erro: `A página do anúncio respondeu com o código ${r.status}.` }, { status: 422 });
    html = (await r.text()).slice(0, 700000);
  } catch (e) { return Response.json({ erro: 'Não foi possível abrir o anúncio.' }, { status: 502 }); }

  // 1.º os dados estruturados (schema.org RealEstateListing, usados pela eGO e por muitos portais)
  let ld = null;
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const j = JSON.parse(m[1]);
      const lista = Array.isArray(j) ? j : (j['@graph'] || [j]);
      ld = lista.find(x => /RealEstateListing|Product|Offer|House|Residence|Place/i.test(String(x['@type']))) || ld;
    } catch {}
  }
  // 2.º Next.js (Imovirtual e outros portais OLX): dados do anúncio em __NEXT_DATA__
  const nd = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  let nx = null;
  if (nd) {
    try {
      const ad = JSON.parse(nd[1]).props?.pageProps?.ad;
      if (ad) {
        const a = ad.location?.address || {};
        const nm = x => (x && (x.name || x.code)) || '';
        const areaM2 = +(ad.target?.Area || ad.target?.Terrain_area || 0);
        nx = {
          name: ad.title, description: ad.description || '',
          offers: { price: ad.target?.Price || ad.price?.value || null },
          _local: (() => {
            const rg = ad.location?.reverseGeocoding?.locations || [];
            const lv = k => (rg.find(x => x.locationLevel === k) || {}).name || '';
            if (lv('council')) return [lv('council'), lv('parish')];
            return [nm(a.municipality) || nm(a.county), nm(a.city) || nm(a.subdistrict)];
          })(),
          _coord: ad.location?.coordinates ? [ad.location.coordinates.longitude, ad.location.coordinates.latitude, ad.location.mapDetails?.radius || null] : null,
          _ha: areaM2 >= 1000 ? Math.round(areaM2 / 100) / 100 : null,
          _ref: ad.referenceId || ''
        };
        if (!nx._local[0]) {
          const tt = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '';
          const m = tt.match(/-\s*([^,-]+),\s*([^,-]+),\s*([^,-]+)\s*-\s*\d+/);
          if (m) nx._local = [m[2].trim(), m[1].trim()];
        }
        if (!ld) ld = nx;
        else { ld._local = nx._local; ld._ha = nx._ha; ld._coord = nx._coord; ld._ref = ld._ref || nx._ref; }
      }
    } catch {}
  }
  const titulo = (ld && ld.name) || meta(html, 'og:title') || limpar((html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '');
  let _t = null;
  const T = () => (_t ??= limpar(html.slice(0, 350000)));
  let desc = ld && ld.description ? limpar(ld.description) : '';
  if (desc.length < 120) {
    const i = T().search(/Descrição do Imóvel|Descrição|Description/i);
    if (i >= 0) desc = T().slice(i, i + 4000).replace(/^(Descrição do Imóvel|Descrição|Description)\s*/i, '');
  }
  if (desc.length < 120) desc = meta(html, 'og:description') || meta(html, 'description') || desc;
  const tudo = (titulo + '\n' + desc).slice(0, 8000);

  // local: palavras-chave da eGO («Tipo,Estado,Concelho,Freguesia…»), morada estruturada, ou «Concelho > Freguesia»
  let concelho = '', freguesia = '';
  const kw = meta(html, 'keywords').split(',').map(s => s.trim()).filter(Boolean);
  if (nx && nx._local && nx._local[0]) { concelho = nx._local[0]; freguesia = nx._local[1] || ''; }
  if (!concelho && kw.length >= 4 && !/http/.test(kw.join(''))) { concelho = kw[2]; freguesia = kw.slice(3).join(', '); }
  if (!concelho && ld && ld._local && ld._local[0]) { concelho = ld._local[0]; freguesia = ld._local[1] || ''; }
  const ad = ld && (ld.address || (ld.about && ld.about.address) || (ld.itemOffered && ld.itemOffered.address));
  if (!concelho && ad) { concelho = ad.addressLocality || ad.addressRegion || ''; freguesia = ad.streetAddress || ''; }
  if (!concelho || !freguesia) {
    const rot = re => { const m = T().match(re); return m ? m[1].trim().replace(/\s+/g, ' ') : ''; };
    const c = rot(/\n\s*(?:Concelho|Município|Municipality)\s*:?\s*\n?\s*([A-ZÀ-Ý][^\n]{1,60})\n/);
    const f = rot(/\n\s*(?:Freguesia|Parish)\s*:?\s*\n?\s*([A-ZÀ-Ý][^\n]{1,90})\n/);
    if (c && !concelho) concelho = c;
    if (f && !freguesia) freguesia = f;
  }
  if (!concelho) {
    const d = (desc || '').match(/freguesia(?: e concelho)? de ([A-ZÀ-Ý][\wÀ-ÿ' -]{2,50}?)(?:,| no | do | distrito|\.)/i);
    const k = (desc || '').match(/concelho de ([A-ZÀ-Ý][\wÀ-ÿ' -]{2,40}?)(?:,| no | do | distrito|\.)/i);
    if (k) concelho = k[1].trim();
    if (d) freguesia = d[1].trim();
  }
  if (!concelho) {
    const g = T().match(/\n\s*([A-ZÀ-Ý][\wÀ-ÿ' .-]{2,40}?)\s*>\s*([A-ZÀ-Ý][^\n>]{2,90})\n/);
    if (g) { concelho = g[1].trim(); freguesia = g[2].trim(); }
  }
  // área
  let ha = ld && ld._ha ? ld._ha : null;
  const a = ha ? null : tudo.match(/(\d{1,3}(?:[.\s]\d{3})*(?:,\d+)?|\d+(?:[.,]\d+)?)\s*(?:ha\b|hectares?)/i);
  if (a) ha = num(a[1]);
  else if (!ha) {
    const m2 = tudo.match(/(\d{1,3}(?:[.\s]\d{3})+|\d{4,8})\s*m(?:2|²)/i);
    if (m2) { const n = num(m2[1]); if (n >= 1000) ha = Math.round(n / 100) / 100; }
  }
  if (!ha && ld && ld._ha) ha = ld._ha;
  if (!ha) {
    const m = T().match(/\n\s*Área(?: do)? (?:Terreno|Total|Bruta do Terreno|de Terreno)\s*:?\s*\n?\s*([\d.,\s]+)\s*(ha|hectares?|m2|m²)/i);
    if (m) { const n = num(m[1]); ha = /h/i.test(m[2]) ? n : (n >= 500 ? Math.round(n / 100) / 100 : null); }
  }
  if (!ha) {
    const m = T().match(/([\d.,\s]{3,})\s*(ha|m2|m²)\s*\n?\s*Área(?: do)? (?:Terreno|Total|de Terreno)/i);
    if (m) { const n = num(m[1]); ha = /h/i.test(m[2]) ? n : (n >= 500 ? Math.round(n / 100) / 100 : null); }
  }
  if (!ha) {
    const i = T().search(/Descrição|Description/i);
    const m = i >= 0 ? T().slice(i, i + 5000).match(/(\d+(?:[.,]\d+)?)\s*(?:ha\b|hectares?)/i) : null;
    if (m) ha = num(m[1]);
  }
  if (ha && ha > 20000) ha = null;
  const of = ld && (Array.isArray(ld.offers) ? ld.offers[0] : ld.offers);
  let preco = of && of.price ? +of.price : null;
  if (!preco) { const p = T().match(/(\d{1,3}(?:[ .]\d{3})+)\s*€/); preco = p ? num(p[1]) : null; }
  const ref = (ld && ld._ref) || (tudo.match(/(?:N\/\s*)?Ref(?:erência|rª|ª|\.)?\s*\.?\s*:?\s*([A-Z0-9][\w-]{1,20})/i) || [])[1] || '';
  const artigos = (tudo.match(/(\d+)\s*(?:artigos|prédios|parcelas)/i) || [])[1] || '';
  const baixo = tudo.toLowerCase();
  const pistas = PISTAS.filter(([re]) => new RegExp(re, 'i').test(baixo)).map(x => x[1]);
  const urbano = /apartamento|prédio urbano|loja|escritório|armazém|\bt[0-6]\b(?!.*(quinta|herdade|monte))/i.test(titulo) && !(ha && ha >= 1);

  let grau = 'baixo';
  if (freguesia && ha) grau = 'médio';
  if (freguesia && ha && (ha >= 20 || pistas.some(x => /água|rio|património|pista|serra/.test(x)))) grau = 'alto';

  return Response.json({
    titulo, ref, concelho, freguesia, ha, preco, artigos: artigos ? +artigos : null, pistas, urbano, grau,
    coord: (ld && ld._coord) || null, agencia: alvo.hostname.replace(/^www\./, ''),
    resumo: desc.slice(0, 900)
  }, { headers: { 'cache-control': 'no-store' } });
}

// ---------- páginas ----------
const ESTILO = `:root{--cal:#FBFAF6;--tinta:#22251E;--cinza:#5E6155;--azul:#1F5AA6;--ocre:#D9A21B;--terra:#B5653A;--linha:#E4E0D4}
*{box-sizing:border-box;min-width:0}html,body{margin:0;background:var(--cal);color:var(--tinta);font:17px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:760px;margin:0 auto;padding:clamp(24px,6vw,64px) 20px}a{color:var(--azul)}
h1{font-size:clamp(40px,8vw,60px);line-height:1;margin:0 0 4px}.sub{color:var(--azul);font-weight:600;font-size:19px;margin:0 0 26px}
input,button{font:inherit}input[type=url],input[type=password]{width:100%;padding:14px 16px;border:1px solid #CFC9B8;border-radius:12px;background:#fff;font-size:17px}
input:focus{outline:2px solid var(--azul);outline-offset:1px}
button{background:var(--azul);color:#fff;border:0;border-radius:999px;padding:13px 24px;font-weight:700;cursor:pointer;min-height:46px}
button:hover,button:focus-visible{background:var(--tinta)}button:disabled{opacity:.5;cursor:default}
.pe{color:var(--cinza);font-size:13px;border-top:1px solid var(--linha);margin-top:56px;padding-top:14px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}`;

function paginaEntrada(erro) {
  return `<!DOCTYPE html><html lang="pt-PT"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Extrema</title><style>${ESTILO}
form{display:grid;gap:12px;max-width:380px}.erro{color:#A33}</style></head><body><main>
<h1>Extrema</h1><p class="sub">Do anúncio ao terreno.</p>
<form method="post" action="/entrar"><label for="s">Palavra-passe da equipa</label><input id="s" name="senha" type="password" autocomplete="current-password" required autofocus>
${erro ? '<span class="erro">Palavra-passe errada.</span>' : ''}<button type="submit">Entrar</button></form>
<div class="pe"><span>IPR · Instituto de Planeamento Regenerativo</span></div></main></body></html>`;
}

const APP = "<!DOCTYPE html>\n<html lang=\"pt-PT\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<meta name=\"robots\" content=\"noindex\">\n<title>Extrema</title>\n<style>\n:root{--cal:#FBFAF6;--tinta:#22251E;--cinza:#5E6155;--azul:#1F5AA6;--ocre:#D9A21B;--terra:#B5653A;--linha:#E4E0D4}\n*{box-sizing:border-box;min-width:0}\nhtml,body{margin:0;background:var(--cal);color:var(--tinta);font:17px/1.55 system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif}\nmain{max-width:760px;margin:0 auto;padding:clamp(24px,6vw,64px) 20px}\na{color:var(--azul)}\nh1{font-size:clamp(40px,8vw,60px);line-height:1;margin:0 0 4px}\n.sub{color:var(--azul);font-weight:600;font-size:19px;margin:0 0 26px}\ninput,button{font:inherit}\ninput[type=url]{width:100%;padding:14px 16px;border:1px solid #CFC9B8;border-radius:12px;background:#fff;font-size:17px}\ninput:focus{outline:2px solid var(--azul);outline-offset:1px}\nbutton{background:var(--azul);color:#fff;border:0;border-radius:999px;padding:13px 24px;font-weight:700;cursor:pointer;min-height:46px}\nbutton:hover,button:focus-visible{background:var(--tinta)}\nbutton:disabled{opacity:.5;cursor:default}\n.busca{display:grid;grid-template-columns:1fr auto;gap:10px}\n@media(max-width:560px){.busca{grid-template-columns:1fr}}\n.prog{margin:26px 0 0;display:none}.prog.on{display:block}\n.barra{height:10px;background:#EEE9DC;border-radius:99px;overflow:hidden}\n.barra i{display:block;height:100%;width:0;background:var(--azul);transition:width .5s}\n.passos{list-style:none;padding:0;margin:14px 0 0;display:grid;gap:6px;font-size:15px;color:var(--cinza)}\n.passos li::before{content:\"○\";display:inline-block;width:22px;color:#BDB6A3}\n.passos li.feito{color:var(--tinta)}.passos li.feito::before{content:\"●\";color:var(--azul)}\n.passos li.agora::before{content:\"◐\";color:var(--ocre)}\n.passos li.falhou::before{content:\"✕\";color:var(--terra)}\n.passos small{color:var(--cinza);margin-left:6px}\n.res{display:none;margin-top:28px}.res.on{display:block}\n.estado{border-radius:14px;padding:16px 18px;margin-bottom:18px;font-weight:600}\n.estado.alto{background:#E7EFF9;color:#123E75}.estado.medio{background:#FBF1D6;color:#6B4E07}.estado.baixo{background:#F3E6DE;color:#6E3518}\n.ficha{background:#fff;border:1px solid var(--linha);border-radius:16px;padding:20px 22px;margin-bottom:14px}\n.ficha h2{font-size:22px;margin:0 0 4px}.ficha h3{font-size:17px;margin:20px 0 8px}\n.ag{color:var(--cinza);font-size:14px;margin:0 0 16px}\n.nums{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px}\n.nums div{border-left:3px solid var(--ocre);padding:2px 12px}.nums b{display:block;font-size:21px}.nums span{font-size:13px;color:var(--cinza)}\n.etq{display:flex;flex-wrap:wrap;gap:6px;margin:14px 0 0}.etq span{background:#F2EEE3;border-radius:99px;padding:4px 10px;font-size:14px}\n.barras{display:grid;gap:6px}\n.barras div{display:grid;grid-template-columns:1fr auto;gap:2px 10px;font-size:14px}\n.barras i{grid-column:1/3;height:8px;border-radius:99px;display:block}\ndl.lista{display:grid;grid-template-columns:auto 1fr;gap:4px 14px;margin:0;font-size:15px}\ndl.lista dt{color:var(--cinza)}dl.lista dd{margin:0}\n.espera{color:var(--cinza);font-size:14px}\n.nota{color:var(--cinza);font-size:13px;margin:14px 0 0}\n.resumo{color:var(--cinza);font-size:15px;max-height:7.5em;overflow:hidden;margin-top:12px}.resumo.aberto{max-height:none}\n.mais{background:none;color:var(--azul);padding:4px 0;min-height:0;font-weight:600}.mais:hover{background:none;color:var(--tinta)}\ndetails.equipa{background:#F6F3EA;border-radius:12px;padding:12px 16px;margin-top:6px;font-size:14px}\ndetails.equipa summary{cursor:pointer;font-weight:600}\ndetails.equipa table{width:100%;border-collapse:collapse;margin-top:8px}\ndetails.equipa td,details.equipa th{text-align:left;padding:4px 6px;border-bottom:1px solid var(--linha);vertical-align:top}\ndetails.equipa td.n{text-align:right;white-space:nowrap}\n.prod{display:grid;gap:12px;margin-top:18px}\n.prod article{background:#fff;border:1px solid var(--linha);border-top:4px solid var(--azul);border-radius:14px;padding:16px 18px}\n.prod article:nth-child(2){border-top-color:var(--ocre)}.prod article:nth-child(3){border-top-color:var(--terra)}\n.prod h3{margin:0 0 4px;font-size:19px}.prod p{margin:0 0 10px;color:var(--cinza);font-size:15px}\n.prod a.b{display:inline-block;background:var(--tinta);color:#fff;text-decoration:none;border-radius:999px;padding:9px 18px;font-weight:700;font-size:15px}\n.erro{color:#A33;margin-top:14px}\n.pe{color:var(--cinza);font-size:13px;border-top:1px solid var(--linha);margin-top:56px;padding-top:14px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}\n</style>\n</head>\n<body>\n<main>\n  <h1>Extrema</h1>\n  <p class=\"sub\">Do anúncio ao terreno.</p>\n  <form class=\"busca\" id=\"f\"><input id=\"u\" type=\"url\" placeholder=\"Cole aqui o link do anúncio\" required autocomplete=\"off\"><button id=\"go\" type=\"submit\">Procurar</button></form>\n  <p class=\"erro\" id=\"err\" hidden></p>\n  <section class=\"prog\" id=\"prog\" aria-live=\"polite\">\n    <div class=\"barra\"><i id=\"bar\"></i></div>\n    <ol class=\"passos\" id=\"passos\">\n      <li>A ler o anúncio<small></small></li>\n      <li>A localizar a freguesia<small></small></li>\n      <li>A ler o cadastro da DGT<small></small></li>\n      <li>A procurar os prédios que somam a área<small></small></li>\n      <li>A ler o terreno<small></small></li>\n    </ol>\n  </section>\n  <section class=\"res\" id=\"res\"></section>\n  <div class=\"pe\"><span>IPR · Instituto de Planeamento Regenerativo</span><a href=\"/sair\">Sair</a></div>\n</main>\n<script>\n{\nconst O = 'https://ogcapi.dgterritorio.gov.pt/collections/';\nconst ICNF = 'https://sigservices.icnf.pt/server/rest/services/BDG/';\nconst APA = 'https://sniambgeoogc.apambiente.pt/getogc/rest/services/';\nconst COS1 = {\"1\":[\"Territórios artificializados\",\"#c0504d\"],\"2\":[\"Agricultura\",\"#e8c15a\"],\"3\":[\"Pastagens\",\"#c9d77a\"],\"4\":[\"Sistemas agroflorestais\",\"#a9b88a\"],\"5\":[\"Florestas\",\"#3f7d3a\"],\"6\":[\"Matos\",\"#8a9a5b\"],\"7\":[\"Espaços descobertos\",\"#d9d2c3\"],\"8\":[\"Zonas húmidas\",\"#7fd6c0\"],\"9\":[\"Massas de água\",\"#5fa8d3\"]};\nconst $ = s => document.querySelector(s);\nconst esc = s => String(s ?? '').replace(/[&<>\"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',\"'\":'&#39;'})[c]);\nconst fmt = (n, d) => n == null ? '' : n.toLocaleString('pt-PT', { maximumFractionDigits: d ?? 2 });\nconst LIS = [...document.querySelectorAll('#passos li')];\nfunction passo(n, nota, falhou) {\n  LIS.forEach((li, i) => { li.className = i < n ? 'feito' : i === n ? (falhou ? 'falhou' : 'agora') : ''; });\n  if (nota != null && LIS[n]) LIS[n].querySelector('small').textContent = nota;\n  $('#bar').style.width = Math.min(100, n * 20) + '%';\n}\nfunction notaPasso(n, t) { if (LIS[n]) LIS[n].querySelector('small').textContent = t; }\nasync function jget(u, t) {\n  t = t || 0;\n  try { const r = await fetch(u); if (r.status === 429 || r.status >= 500) throw new Error('DGT ' + r.status); if (!r.ok) throw Object.assign(new Error('DGT respondeu ' + r.status), { fim: 1 }); return await r.json(); }\n  catch (e) { if (e.fim || t >= 5) throw e; await new Promise(r => setTimeout(r, 400 * 2 ** t)); return jget(u, t + 1); }\n}\nfunction norm(s) {\n  return (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()\n    .replace(/[^a-z0-9]+/g, ' ').replace(/\\b(e|de|do|da|dos|das|uniao|freguesias|freguesia|uf|s|n|sra|senhora|nossa)\\b/g, ' ').replace(/\\s+/g, ' ').trim();\n}\n\n// ---------- freguesias (uma vez por sessão: lista leve de todo o país) ----------\nlet FREGS = null;\nconst DISTRITOS = ['Aveiro','Beja','Braga','Bragança','Castelo Branco','Coimbra','Évora','Faro','Guarda','Leiria','Lisboa','Portalegre','Porto','Santarém','Setúbal','Viana do Castelo','Vila Real','Viseu'];\nasync function paginas(base, tot) { // a OGC API da DGT dá 100 de cada vez e não passa do deslocamento 1000\n  const offs = []; for (let o = 0; o < Math.min(tot, 1000); o += 100) offs.push(o);\n  const out = [];\n  for (let i = 0; i < offs.length; i += 4) { const R = await Promise.all(offs.slice(i, i + 4).map(o => jget(base + '&offset=' + o))); R.forEach(j => out.push(...(j.features || []))); }\n  return out;\n}\nasync function todasFreguesias() {\n  if (FREGS) return FREGS;\n  try { const c = sessionStorage.getItem('ext_fregs4'); if (c) return (FREGS = JSON.parse(c)); } catch (e) {}\n  const out = [];\n  for (let i = 0; i < DISTRITOS.length; i += 3) {\n    const R = await Promise.all(DISTRITOS.slice(i, i + 3).map(async d => {\n      const base = O + 'freguesias/items?f=json&limit=100&skipGeometry=true&properties=freguesia,municipio,dtmnfr,area_ha&distrito_ilha=' + encodeURIComponent(d);\n      const j0 = await jget(base + '&offset=0');\n      return (j0.numberMatched || 0) > 100 ? paginas(base, j0.numberMatched) : (j0.features || []);\n    }));\n    R.forEach(x => out.push(...x));\n  }\n  FREGS = out.map(f => ({ n: f.properties.freguesia, m: f.properties.municipio, c: f.properties.dtmnfr, ha: f.properties.area_ha }));\n  try { sessionStorage.setItem('ext_fregs4', JSON.stringify(FREGS)); } catch (e) {}\n  return FREGS;\n}\nfunction sobrepoe(a, b) { const A = a.split(' ').filter(x => x.length > 2), B = new Set(b.split(' ')); return A.filter(x => B.has(x)).length; }\nasync function escolherFreguesias(d) {\n  const F = await todasFreguesias();\n  const nc = norm(d.concelho), nf = norm(d.freguesia);\n  let mun = F.filter(f => norm(f.m) === nc);\n  if (!mun.length && nc) {\n    // o «concelho» pode ser afinal uma freguesia (Imovirtual) ou vir com outro nome\n    const comoFreg = F.filter(f => norm(f.n) === nc || (nc.length > 4 && norm(f.n).includes(nc)));\n    if (comoFreg.length) return { lista: comoFreg, como: 'freguesia' };\n    mun = F.filter(f => nc.length > 4 && norm(f.m).includes(nc));\n  }\n  if (!mun.length && nf) { const x = F.filter(f => norm(f.n) === nf); if (x.length) return { lista: x, como: 'freguesia' }; }\n  if (!mun.length) return { lista: [], como: '' };\n  if (!nf) return { lista: mun, como: 'concelho' };\n  const exacta = mun.filter(f => norm(f.n) === nf);\n  if (exacta.length) return { lista: exacta, como: 'freguesia' };\n  // uniões de freguesias: «Almodôvar e Graça dos Padrões» → as duas\n  const parc = mun.filter(f => sobrepoe(norm(f.n), nf) > 0 || sobrepoe(nf, norm(f.n)) > 0);\n  if (parc.length) return { lista: parc, como: 'freguesia' };\n  return { lista: mun, como: 'concelho' };\n}\n\n// ---------- cadastro ----------\nasync function predios(cods, cb) {\n  const vistos = new Map();\n  const juntar = fs => { fs.forEach(f => vistos.set(f.id ?? f.properties.inspireid ?? f.properties.label, f)); cb(vistos.size); };\n  for (const c of cods) {\n    const q = O + 'cadastro/items?f=json&limit=100&administrativeunit=' + c;\n    const j0 = await jget(q + '&offset=0'); const tot = j0.numberMatched || 0;\n    if (tot > 0 && tot <= 1000) { juntar(tot > 100 ? await paginas(q, tot) : (j0.features || [])); continue; }\n    // mais de 1000 prédios, ou código de freguesia diferente no cadastro (freguesias desagregadas em 2025):\n    // ler por quadrados dentro da freguesia e ficar com os prédios cujo centro cai dentro dela\n    const fg = await jget(O + 'freguesias/items?f=json&limit=1&dtmnfr=' + c);\n    const geo = (fg.features || [])[0]; if (!geo) continue;\n    const base = tot > 0 ? q : O + 'cadastro/items?f=json&limit=100';\n    const pilha = [caixa([geo])]; let n = 0; const dentroFreg = [];\n    while (pilha.length && n++ < 120) {\n      const bb = pilha.pop(), qb = base + '&bbox=' + bb.join(',');\n      const j = await jget(qb + '&offset=0'), t = j.numberMatched || 0;\n      if (t > 1000) { const mx = (bb[0] + bb[2]) / 2, my = (bb[1] + bb[3]) / 2; pilha.push([bb[0], bb[1], mx, my], [mx, bb[1], bb[2], my], [bb[0], my, mx, bb[3]], [mx, my, bb[2], bb[3]]); }\n      else { const fs = t > 100 ? await paginas(qb, t) : (j.features || []); juntar(tot > 0 ? fs : fs.filter(f => f.geometry && dentro(centro(f), geo.geometry))); }\n    }\n  }\n  return [...vistos.values()];\n}\nfunction vizinhos(P) {\n  const mapa = new Map();\n  P.forEach((f, i) => {\n    const g = f.geometry; if (!g) return;\n    const R = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];\n    const vistos = new Set();\n    R.forEach(pl => pl.forEach(a => a.forEach(p => { const k = p[0].toFixed(6) + ',' + p[1].toFixed(6); if (vistos.has(k)) return; vistos.add(k); const l = mapa.get(k); if (l) l.push(i); else mapa.set(k, [i]); })));\n  });\n  const cont = P.map(() => new Map());\n  for (const l of mapa.values()) if (l.length > 1) for (const a of l) for (const b of l) if (a !== b) cont[a].set(b, (cont[a].get(b) || 0) + 1);\n  return cont.map(m => [...m].filter(([, n]) => n >= 2).map(([j]) => j));\n}\nfunction combinacoes(P, viz, A, artigos, frac) {\n  const ha = P.map(f => (f.properties.areavalue || 0) / 10000);\n  const tol = Math.max((frac || 0.025) * A, 0.15), max = A + tol, res = new Map();\n  let passos = 0; const LIM = 150000, MAXN = artigos ? Math.min(8, Math.max(artigos, 2)) : 6;\n  function dfs(sel, soma, ancora) {\n    if (++passos > LIM) return;\n    if (Math.abs(soma - A) <= tol) { const k = [...sel].sort((a, b) => a - b).join(','); if (!res.has(k)) res.set(k, { ids: [...sel], soma }); }\n    if (sel.length >= MAXN) return;\n    const front = new Set(); sel.forEach(i => viz[i].forEach(j => { if (j > ancora && !sel.includes(j)) front.add(j); }));\n    for (const j of front) if (soma + ha[j] <= max) { sel.push(j); dfs(sel, soma + ha[j], ancora); sel.pop(); }\n  }\n  for (let i = 0; i < P.length && passos <= LIM; i++) if (ha[i] <= max) dfs([i], ha[i], i);\n  const L = [...res.values()].map(c => ({ ...c, desvio: Math.abs(c.soma - A) / A }));\n  L.sort((a, b) => (artigos ? (Math.abs(a.ids.length - artigos) - Math.abs(b.ids.length - artigos)) : 0) || (a.ids.length - b.ids.length) || (a.desvio - b.desvio));\n  return { lista: L, esgotou: passos > LIM };\n}\n\n// ---------- ficha do terreno ----------\nfunction dentro(pt, g) {\n  const P = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];\n  return P.some(rings => { let c = false; rings.forEach(r => { for (let i = 0, k = r.length - 1; i < r.length; k = i++) { const a = r[i], b = r[k]; if ((a[1] > pt[1]) !== (b[1] > pt[1]) && pt[0] < (b[0] - a[0]) * (pt[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } }); return c; });\n}\nfunction caixa(fs) {\n  const x = [180, 90, -180, -90];\n  fs.forEach(f => JSON.stringify(f.geometry.coordinates).replace(/-?\\d+\\.\\d+,-?\\d+\\.\\d+/g, p => { const c = p.split(',').map(Number); x[0] = Math.min(x[0], c[0]); x[1] = Math.min(x[1], c[1]); x[2] = Math.max(x[2], c[0]); x[3] = Math.max(x[3], c[1]); return p; }));\n  return x;\n}\nfunction centro(f) { const b = caixa([f]); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; }\nfunction amostras(fs, n) {\n  const bb = caixa(fs), w = bb[2] - bb[0], h = bb[3] - bb[1], k = Math.cos((bb[1] + bb[3]) / 2 * Math.PI / 180), step = Math.sqrt(w * k * h / n) || 1e-4, pts = [];\n  for (let y = bb[1] + step / 2; y < bb[3]; y += step) for (let x = bb[0] + step / (2 * k); x < bb[2]; x += step / k) { const p = [x, y]; if (fs.some(f => dentro(p, f.geometry))) pts.push(p); }\n  return { pts, bb };\n}\nfunction barras(l) { return '<div class=\"barras\">' + l.map(x => '<div><span>' + esc(x[0]) + '</span><b>' + x[1] + ' %</b><i style=\"width:' + Math.max(2, x[1]) + '%;background:' + x[2] + '\"></i></div>').join('') + '</div>'; }\nasync function cos(A) {\n  const j = await jget(O + 'cos2023v1/items?f=json&limit=1000&bbox=' + A.bb.join(','));\n  const F = j.features || [], c4 = {}, cor = {}; let n = 0;\n  A.pts.forEach(p => { for (const f of F) if (dentro(p, f.geometry)) { const pr = f.properties; c4[pr.cos23_n4_l] = (c4[pr.cos23_n4_l] || 0) + 1; cor[pr.cos23_n4_l] = (COS1[String(pr.cos23_n4_c)[0]] || ['', '#888'])[1]; n++; return; } });\n  if (!n) return '<span class=\"espera\">Sem dados da COS2023 aqui.</span>';\n  return barras(Object.keys(c4).sort((a, b) => c4[b] - c4[a]).filter(k => c4[k] / n >= .02).slice(0, 6).map(k => [k, Math.round(100 * c4[k] / n), cor[k]]));\n}\nconst telhas = {};\nfunction telha(z, x, y) {\n  const k = z + '/' + x + '/' + y;\n  if (!telhas[k]) telhas[k] = fetch('https://tiles.mapterhorn.com/' + k + '.webp').then(r => { if (!r.ok) throw r.status; return r.blob(); }).then(createImageBitmap).then(b => { const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); return { w: b.width, d: g.getImageData(0, 0, b.width, b.height).data }; });\n  return telhas[k];\n}\nasync function relevo(A) {\n  const bb = A.bb; let z = 14; while (z > 8 && (Math.floor((bb[2] + 180) / 360 * 2 ** z) - Math.floor((bb[0] + 180) / 360 * 2 ** z)) > 2) z--;\n  const gx = l => (l + 180) / 360 * 2 ** z, gy = a => { const r = a * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z; };\n  const X0 = Math.floor(gx(bb[0])), X1 = Math.floor(gx(bb[2])), Y0 = Math.floor(gy(bb[3])), Y1 = Math.floor(gy(bb[1])), pend = [];\n  for (let x = X0; x <= X1; x++) for (let y = Y0; y <= Y1; y++) pend.push(telha(z, x, y).then(t => [x, y, t]));\n  const T = await Promise.all(pend), M = {}; T.forEach(t => M[t[0] + ',' + t[1]] = t[2]); const S = T[0][2].w;\n  const alt = (px, py) => { const tx = Math.floor(px / S), ty = Math.floor(py / S), t = M[tx + ',' + ty]; if (!t) return null; const i = ((py - ty * S) * S + (px - tx * S)) * 4, d = t.d; return d[i] * 256 + d[i + 1] + d[i + 2] / 256 - 32768; };\n  const R = { min: 1e9, max: -1e9, d: [], a: [] };\n  A.pts.forEach(p => {\n    const px = Math.floor(gx(p[0]) * S), py = Math.floor(gy(p[1]) * S), e = alt(px, py); if (e === null) return;\n    R.min = Math.min(R.min, e); R.max = Math.max(R.max, e);\n    const mp = 40075016.686 * Math.cos(p[1] * Math.PI / 180) / (2 ** z * S), K = Math.max(1, Math.round(10 / mp)), m = K * mp, v = [];\n    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = alt(px + i * K, py + j * K); v.push(q === null ? e : q); }\n    const dx = ((v[2] + 2 * v[5] + v[8]) - (v[0] + 2 * v[3] + v[6])) / (8 * m), dy = ((v[6] + 2 * v[7] + v[8]) - (v[0] + 2 * v[1] + v[2])) / (8 * m), s = Math.sqrt(dx * dx + dy * dy);\n    R.d.push(100 * s); R.a.push(s < 0.02 ? null : (Math.atan2(-dx, dy) * 180 / Math.PI + 360) % 360);\n  });\n  if (!R.d.length) throw new Error('sem relevo');\n  const cls = [['Plano, até 5 %', 0, '#C9CFBC'], ['Suave, 5 a 15 %', 0, '#A9B88A'], ['Forte, 15 a 25 %', 0, '#64703F'], ['Muito forte, mais de 25 %', 0, '#e8c15a']];\n  R.d.forEach(d => cls[d < 5 ? 0 : d < 15 ? 1 : d < 25 ? 2 : 3][1]++); cls.forEach(c => c[1] = Math.round(100 * c[1] / R.d.length));\n  const ex = { N: 0, E: 0, S: 0, O: 0 }; R.a.forEach(a => { if (a === null) return; ex[a < 45 || a >= 315 ? 'N' : a < 135 ? 'E' : a < 225 ? 'S' : 'O']++; }); const tot = ex.N + ex.E + ex.S + ex.O || 1;\n  const dm = R.d.reduce((s, x) => s + x, 0) / R.d.length;\n  return '<dl class=\"lista\"><dt>Altitude</dt><dd>' + Math.round(R.min) + ' a ' + Math.round(R.max) + ' m</dd><dt>Declive médio</dt><dd>' + dm.toFixed(0) + ' %</dd><dt>Exposição</dt><dd>' + ['N', 'E', 'S', 'O'].map(k => k + ' ' + Math.round(100 * ex[k] / tot) + ' %').join(' · ') + '</dd></dl><div style=\"margin-top:10px\">' + barras(cls.filter(c => c[1] > 0)) + '</div>';\n}\nfunction aneis(fs) { const r = []; fs.forEach(f => { const g = f.geometry, P = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []; P.forEach(pl => pl.forEach(a => { const k = Math.max(1, Math.ceil(a.length / 300)), s = a.filter((_, i) => i % k === 0); s.push(a[a.length - 1]); r.push(s); })); }); return r; }\nasync function consulta(base, camada, fs, campos) {\n  const b = new URLSearchParams({ geometry: JSON.stringify({ rings: aneis(fs), spatialReference: { wkid: 4326 } }), geometryType: 'esriGeometryPolygon', inSR: '4326', spatialRel: 'esriSpatialRelIntersects', outFields: campos || '*', returnGeometry: 'false', f: 'json' });\n  const r = await fetch(base + '/' + camada + '/query', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: b }); const j = await r.json(); if (j.error) throw j.error; return (j.features || []).map(f => f.attributes);\n}\nasync function condicionantes(fs) {\n  const L = [\n    ['Rede Natura 2000 · ZEC', consulta(ICNF + 'RN2000/MapServer', 1, fs, 'site_name,site_code'), a => a.site_name + ' (' + a.site_code + ')'],\n    ['Rede Natura 2000 · ZPE', consulta(ICNF + 'RN2000/MapServer', 0, fs, 'site_name,site_code'), a => a.site_name + ' (' + a.site_code + ')'],\n    ['Área protegida', consulta(ICNF + 'RNAP/MapServer', 0, fs, 'nome_ap,classifica'), a => a.classifica + ' ' + a.nome_ap],\n    ['Zona adjacente (cheias)', consulta(APA + 'SNIAmb/ZonasAdjacentes_PubDR/MapServer', 0, fs), () => 'abrangido'],\n    ['Linhas de água', consulta(APA + 'SNIAmb/RdHidrografica_GeoCodificada/MapServer', 0, fs, 'streamorder_order'), null]\n  ];\n  const R = await Promise.all(L.map(l => l[1].then(r => r, () => null)));\n  return '<dl class=\"lista\">' + R.map((r, i) => {\n    let v; if (r === null) v = '<span class=\"espera\">sem resposta do serviço</span>';\n    else if (!r.length) v = i === 4 ? 'nenhuma cartografada' : 'não';\n    else if (i === 4) v = r.length + (r.length > 1 ? ' troços' : ' troço') + ', ordem de Strahler até ' + Math.max(...r.map(a => +a.streamorder_order || 0));\n    else { const n = [...new Set(r.map(L[i][2]).filter(Boolean))]; v = esc(n.join('; ')); }\n    return '<dt>' + L[i][0] + '</dt><dd>' + v + '</dd>';\n  }).join('') + '</dl>';\n}\n\n// ---------- fluxo ----------\nconst espera = ms => new Promise(r => setTimeout(r, ms));\n$('#f').addEventListener('submit', async e => {\n  e.preventDefault(); const url = $('#u').value.trim(); if (!url) return;\n  $('#err').hidden = true; $('#res').className = 'res'; $('#res').innerHTML = ''; $('#prog').className = 'prog on'; $('#go').disabled = true;\n  LIS.forEach(li => li.querySelector('small').textContent = ''); passo(0);\n  try { await correr(url); } catch (x) { $('#err').textContent = x.message || 'Algo falhou.'; $('#err').hidden = false; }\n  $('#go').disabled = false;\n});\nasync function correr(url) {\n  const r = await fetch('/api/anuncio?url=' + encodeURIComponent(url)); const d = await r.json();\n  if (!r.ok) { passo(0, '', true); throw new Error(d.erro || 'Não foi possível ler o anúncio.'); }\n  passo(1, (d.ha != null ? fmt(d.ha) + ' ha' : 'sem área') + (d.concelho ? ' · ' + d.concelho : ''));\n  if (d.urbano) return mostrar(d, null, 'Este anúncio parece ser de um imóvel urbano. A Extrema trabalha só com terra rural.', 'baixo');\n  let F; try { F = await escolherFreguesias(d); } catch (x) { passo(1, 'o serviço de freguesias da DGT não respondeu', true); return mostrar(d, null, 'Não foi possível consultar as freguesias na DGT. Tente de novo daqui a pouco.', 'baixo'); }\n  if (!F.lista.length) { passo(1, 'local não reconhecido', true); return mostrar(d, null, 'O anúncio não diz a freguesia nem o concelho de forma reconhecível. Sem isso não dá para procurar no cadastro.', 'baixo'); }\n  passo(2, F.lista.map(f => f.n).slice(0, 3).join(', ') + (F.lista.length > 3 ? ' e mais ' + (F.lista.length - 3) : '') + (F.como === 'concelho' ? ' (concelho inteiro)' : ''));\n  let P; try { P = await predios(F.lista.map(f => f.c), n => notaPasso(2, fmt(n, 0) + ' prédios')); } catch (x) { passo(2, 'o cadastro da DGT não respondeu', true); return mostrar(d, null, 'O serviço do cadastro da DGT não respondeu. Tente de novo.', 'baixo'); }\n  P = P.filter(f => f.geometry);\n  if (!P.length) { passo(2, 'sem cadastro geométrico', true); return mostrar(d, null, 'Esta zona não tem cadastro geométrico da DGT. Fica para a equipa, pelo BUPi e pelas fotografias.', 'medio'); }\n  passo(3, fmt(P.length, 0) + ' prédios lidos');\n  const haCad = P.reduce((t, f) => t + (f.properties.areavalue || 0), 0) / 1e4;\n  if (d.ha != null && (haCad < d.ha * 1.5 || P.length < 40)) return mostrar(d, null, 'O cadastro geométrico da DGT só tem ' + fmt(P.length, 0) + ' prédios nesta zona (' + fmt(haCad, 0) + ' ha), menos do que é preciso para ' + fmt(d.ha) + ' ha. O resto do território não está nesse cadastro; fica para a equipa, pelo BUPi e pelas fotografias.', 'medio');\n  if (d.ha == null) return mostrar(d, null, 'O anúncio não diz a área, por isso não dá para somar prédios. A equipa pode procurar pelas fotografias.', 'medio');\n  await espera(30);\n  const viz = vizinhos(P); let C = combinacoes(P, viz, d.ha, d.artigos, 0.025);\n  if (!C.lista.length) C = combinacoes(P, viz, d.ha, d.artigos, 0.07);\n  const L = C.lista;\n  // ponto do anúncio (Imovirtual traz coordenadas; com raio ≤ 500 m é o alfinete do anunciante)\n  let perto = 0;\n  if (L.length && d.coord && d.coord[2] && d.coord[2] <= 500) {\n    const pt = [d.coord[0], d.coord[1]], k = Math.cos(pt[1] * Math.PI / 180) * 111320;\n    const dist = f => { if (dentro(pt, f.geometry)) return 0; const b = caixa([f]); const dx = Math.max(b[0] - pt[0], 0, pt[0] - b[2]) * k, dy = Math.max(b[1] - pt[1], 0, pt[1] - b[3]) * 110540; return Math.hypot(dx, dy); };\n    const cache = new Map(), dP = i => { if (!cache.has(i)) cache.set(i, dist(P[i])); return cache.get(i); };\n    L.forEach(h => { h.dist = Math.min(...h.ids.map(dP)); });\n    const lim = d.coord[2] + 150;\n    L.sort((a, b) => ((a.dist > lim) - (b.dist > lim)) || (a.dist > lim ? a.dist - b.dist : 0));\n    perto = L.filter(h => h.dist <= lim).length;\n  }\n  passo(4,L.length ? L.length + (L.length === 1 ? ' hipótese' : ' hipóteses') : 'nenhuma combinação bate com a área');\n  const pequenos = P.filter(f => (f.properties.areavalue || 0) < 20000).length / P.length > 0.7;\n  if (!L.length) return mostrar(d, { P, L, F }, pequenos ? 'Nesta zona os prédios são pequenos e a área de ' + fmt(d.ha) + ' ha junta muitos deles: a soma automática não chega. Fica para a equipa, pelas fotografias.' : 'Nenhum conjunto de prédios contíguos soma ' + fmt(d.ha) + ' ha nesta zona. A área do anúncio pode ser a da matriz, ou o prédio estar noutra freguesia. Fica para a equipa.', 'medio');\n  const melhor = L[0];\n  const amb = L.length > 10 && (perto === 0 || perto > 10);\n  const fs = amb ? [...new Set(L.slice(0, 10).flatMap(h => h.ids))].map(i => P[i]) : melhor.ids.map(i => P[i]);\n  const unico = L.length === 1 || perto === 1 || (!perto && L[1].ids.length > melhor.ids.length && melhor.desvio < 0.01);\n  const est = amb\n    ? 'A área do anúncio bate com ' + fmt(L.length, 0) + ' conjuntos de prédios nesta freguesia e o anúncio não traz pistas para escolher entre eles. A ficha abaixo descreve a zona onde estão os mais prováveis; o sítio exacto fecha-o a equipa pelas fotografias.'\n    : perto === 1 && L.length > 1\n    ? 'Entre ' + L.length + ' conjuntos que batem com a área, só um fica junto ao ponto marcado no anúncio: ' + melhor.ids.length + (melhor.ids.length > 1 ? ' prédios contíguos' : ' prédio') + ' com ' + fmt(melhor.soma) + ' ha. Falta confirmar pelas fotografias.'\n    : perto > 1\n    ? 'Há ' + perto + ' conjuntos de prédios junto ao ponto do anúncio que batem com a área. A ficha abaixo é do mais provável; a confirmação pelas fotografias escolhe entre eles.'\n    : unico\n    ?'Encontrámos um conjunto de ' + melhor.ids.length + (melhor.ids.length > 1 ? ' prédios contíguos' : ' prédio') + ' com ' + fmt(melhor.soma) + ' ha, a área do anúncio. Falta confirmar pelas fotografias.'\n    : 'Há ' + L.length + ' conjuntos de prédios que batem com a área. A ficha abaixo é do mais provável; a confirmação pelas fotografias escolhe entre eles.';\n  mostrar(d, { P, L, F, fs, amb }, est, amb ? 'baixo' : unico ? 'alto' : 'medio');\n  const A = amostras(fs, 1200);\n  const ok = (sel, p) => p.then(h => { const el = $(sel); if (el) el.innerHTML = h; }, () => { const el = $(sel); if (el) el.innerHTML = '<span class=\"espera\">a fonte não respondeu</span>'; });\n  await Promise.all([ok('#t-cos', cos(A)), ok('#t-rel', relevo(A)), ok('#t-cond', condicionantes(fs))]);\n  passo(5); notaPasso(4, '');\n}\nfunction mostrar(d, c, est, cls) {\n  const ag = esc(d.agencia) + (d.ref ? ' · Ref. ' + esc(d.ref) : '');\n  const nums = [\n    d.ha != null ? '<b>' + fmt(d.ha) + ' ha</b><span>Área anunciada</span>' : null,\n    c && c.fs && !c.amb ? '<b>' + fmt(c.L[0].soma) + ' ha</b><span>Área no cadastro</span>' : null,\n    d.preco ? '<b>' + fmt(d.preco, 0) + ' €</b><span>Preço</span>' : null,\n    d.ha && d.preco ? '<b>' + fmt(Math.round(d.preco / d.ha), 0) + ' €/ha</b><span>Preço por hectare</span>' : null,\n    d.concelho ? '<b>' + esc(d.concelho) + '</b><span>Concelho</span>' : null\n  ].filter(Boolean).map(x => '<div>' + x + '</div>').join('');\n  let h = '<div class=\"estado ' + cls + '\">' + esc(est) + '</div>';\n  h += '<article class=\"ficha\"><h2>' + esc(d.titulo || 'Propriedade') + '</h2><p class=\"ag\">' + ag + '</p><div class=\"nums\">' + nums + '</div>' +\n    (d.pistas && d.pistas.length ? '<div class=\"etq\">' + d.pistas.map(p => '<span>' + esc(p) + '</span>').join('') + '</div>' : '') +\n    (d.resumo ? '<div class=\"resumo\" id=\"rs\">' + esc(d.resumo) + '</div><button class=\"mais\" id=\"rm\" type=\"button\">Ler mais</button>' : '') + '</article>';\n  if (c && c.fs) {\n    h += '<article class=\"ficha\"><h2>' + (c.amb ? 'A zona' : 'O terreno') + '</h2><p class=\"ag\">' + (c.amb ? c.fs.length + ' prédios das hipóteses mais prováveis' : c.fs.length + (c.fs.length > 1 ? ' prédios' : ' prédio') + ' · ' + fmt(c.L[0].soma) + ' ha') + '</p>' +\n      '<h3>Ocupação do solo</h3><div id=\"t-cos\" class=\"espera\">a ler…</div>' +\n      '<h3>Relevo</h3><div id=\"t-rel\" class=\"espera\">a ler…</div>' +\n      '<h3>Condicionantes</h3><div id=\"t-cond\" class=\"espera\">a ler…</div>' +\n      '<p class=\"nota\">Fontes: cadastro predial e COS2023 da DGT; relevo sobre LiDAR da DGT; Rede Natura e áreas protegidas do ICNF; cheias e rede hidrográfica da Agência Portuguesa do Ambiente. Valores por amostragem; não substituem a certidão matricial nem o registo predial.</p></article>';\n  }\n  if (c && c.L && c.L.length) {\n    h += '<details class=\"equipa\"><summary>Para a equipa: ' + c.L.length + (c.L.length > 1 ? ' hipóteses' : ' hipótese') + ' no cadastro</summary><table><tr><th>#</th><th>Prédios</th><th>Área</th><th>Desvio</th></tr>' +\n      c.L.slice(0, 8).map((x, i) => '<tr><td>' + (i + 1) + '</td><td>' + x.ids.map(j => esc(c.P[j].properties.label)).join('<br>') + '</td><td class=\"n\">' + fmt(x.soma) + ' ha</td><td class=\"n\">' + fmt(100 * x.desvio, 1) + ' %</td></tr>').join('') + '</table></details>';\n  }\n  h += '<div class=\"prod\">' +\n    '<article><h3>Planta de localização</h3><p>Os prédios desta propriedade no cadastro, com o grau de certeza e o sítio de cada fotografia do anúncio.</p><a class=\"b\" href=\"' + mail('Planta de localização', d, c) + '\">Pedir à equipa</a></article>' +\n    '<article><h3>Leitura territorial</h3><p>O que o terreno tem e o que pode dar: água, relevo, solo, vegetação e condicionantes, explicado em linguagem simples.</p><a class=\"b\" href=\"' + mail('Leitura territorial', d, c) + '\">Pedir à equipa</a></article>' +\n    '<article><h3>Base cartográfica</h3><p>O relevo ao pormenor, a partir do LiDAR: linhas de água, cumeadas, declives e curvas de nível, pronto para desenhar.</p><a class=\"b\" href=\"' + mail('Base cartográfica', d, c) + '\">Pedir à equipa</a></article></div>';\n  $('#res').innerHTML = h; $('#res').className = 'res on';\n  const rm = $('#rm'); if (rm) rm.onclick = () => { $('#rs').classList.toggle('aberto'); rm.textContent = $('#rs').classList.contains('aberto') ? 'Ler menos' : 'Ler mais'; };\n}\nfunction mail(prod, d, c) {\n  const refs = c && c.fs ? c.fs.map(f => f.properties.label).join(', ') : '';\n  return 'mailto:nuno@regenerativo.pt?subject=' + encodeURIComponent('Extrema · ' + prod + ' · ' + (d.titulo || '')) + '&body=' + encodeURIComponent('Anúncio: ' + $('#u').value + '\\nConcelho: ' + (d.concelho || '?') + '\\nFreguesia: ' + (d.freguesia || '?') + '\\nÁrea: ' + (d.ha ?? '?') + ' ha\\n' + (refs ? 'Prédios prováveis: ' + refs + '\\n' : ''));\n}\n}\n</script>\n</body>\n</html>\n";

// ---------- ensaio interno: encontrar anúncios rurais no site de uma agência ----------
const UA = { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36', 'accept-language': 'pt-PT,pt;q=0.9' };
const DETALHE = /\/(imovel|imoveis|propriedade|propriedades|property|properties|anuncio|listing|listings|detalhe|detalhes|ficha|herdade|quinta|terreno|venda|comprar|buy|for-sale|immobilier|imoveis-venda)\/[^?#]*?(\d{3,}|[a-z0-9-]{12,})/i;
const RURAL = /quinta|herdade|terreno|r[uú]stic|monte|propriedade|farm|estate|rural|hectar|\bha\b|olival|vinha|montado/i;
const LISTA = /imoveis|im[oó]veis|comprar|venda|propriedades|properties|listings|buy|portfolio|rustic|herdades|quintas|terrenos/i;
function linksDe(html, base) {
  const out = [];
  for (const m of html.matchAll(/href=["']([^"'#]+)["']/gi)) {
    try { const u = new URL(m[1], base); if (u.hostname.replace(/^www\./, '') === base.hostname.replace(/^www\./, '')) out.push(u.toString()); } catch {}
  }
  return [...new Set(out)];
}
async function descobrir(site) {
  let base; try { base = new URL(/^https?:/.test(site) ? site : 'https://' + site); } catch { return Response.json({ erro: 'site inválido' }, { status: 400 }); }
  const ler = async u => { const r = await fetch(u, { headers: UA, redirect: 'follow' }); return { ok: r.ok, st: r.status, url: r.url, html: r.ok ? (await r.text()).slice(0, 600000) : '' }; };
  let p = await ler(base.toString());
  if (!p.ok) return Response.json({ erro: 'site respondeu ' + p.st }, { status: 200 });
  base = new URL(p.url);
  const plataforma = /egorealestate/i.test(p.html) ? 'eGO' : /wp-content/i.test(p.html) ? 'WordPress' : /__NEXT_DATA__|_next\//.test(p.html) ? 'Next.js' : /remax/i.test(base.hostname) ? 'RE/MAX' : 'outra';
  let ls = linksDe(p.html, base);
  let det = ls.filter(l => DETALHE.test(new URL(l).pathname));
  if (det.filter(l => RURAL.test(l)).length < 2) {
    const listas = ls.filter(l => LISTA.test(new URL(l).pathname) && !DETALHE.test(new URL(l).pathname)).sort((a, b) => (RURAL.test(b) ? 1 : 0) - (RURAL.test(a) ? 1 : 0)).slice(0, 2);
    for (const l of listas) {
      const q = await ler(l);
      if (q.ok) { const ls2 = linksDe(q.html, base); det = [...new Set([...det, ...ls2.filter(x => DETALHE.test(new URL(x).pathname))])]; }
      if (det.filter(l => RURAL.test(l)).length >= 2) break;
    }
  }
  const rurais = det.filter(l => RURAL.test(l));
  return Response.json({ site: base.hostname, plataforma, n: det.length, links: (rurais.length ? rurais : det).slice(0, 3) });
}
