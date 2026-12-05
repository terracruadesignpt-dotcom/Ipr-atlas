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
  if (!ld && nd) {
    try {
      const ad = JSON.parse(nd[1]).props?.pageProps?.ad;
      if (ad) {
        const a = ad.location?.address || {};
        const nm = x => (x && (x.name || x.code)) || '';
        const areaM2 = +(ad.target?.Area || ad.target?.Terrain_area || 0);
        ld = {
          name: ad.title, description: ad.description || '',
          offers: { price: ad.target?.Price || ad.price?.value || null },
          _local: [nm(a.municipality) || nm(a.county), nm(a.city) || nm(a.subdistrict)],
          _ha: areaM2 >= 1000 ? Math.round(areaM2 / 100) / 100 : null,
          _ref: ad.referenceId || ''
        };
        if (!ld._local[0]) {
          const tt = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '';
          const m = tt.match(/-\s*([^,-]+),\s*([^,-]+),\s*([^,-]+)\s*-\s*\d+/);
          if (m) ld._local = [m[2].trim(), m[1].trim()];
        }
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
  if (kw.length >= 4 && !/http/.test(kw.join(''))) { concelho = kw[2]; freguesia = kw.slice(3).join(', '); }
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
  let ha = null;
  const a = tudo.match(/(\d{1,3}(?:[.\s]\d{3})*(?:,\d+)?|\d+(?:[.,]\d+)?)\s*(?:ha\b|hectares?)/i);
  if (a) ha = num(a[1]);
  else {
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
    agencia: alvo.hostname.replace(/^www\./, ''),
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

const APP = `<!DOCTYPE html><html lang="pt-PT"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Extrema</title><style>${ESTILO}
.busca{display:grid;grid-template-columns:1fr auto;gap:10px}@media(max-width:560px){.busca{grid-template-columns:1fr}}
.prog{margin:28px 0 0;display:none}.prog.on{display:block}
.barra{height:10px;background:#EEE9DC;border-radius:99px;overflow:hidden}.barra i{display:block;height:100%;width:0;background:var(--azul);transition:width .6s}
.passos{list-style:none;padding:0;margin:14px 0 0;display:grid;gap:6px;font-size:15px;color:var(--cinza)}
.passos li::before{content:"○";display:inline-block;width:22px;color:#BDB6A3}.passos li.feito{color:var(--tinta)}.passos li.feito::before{content:"●";color:var(--azul)}
.passos li.agora::before{content:"◐";color:var(--ocre)}
.res{display:none;margin-top:30px}.res.on{display:block}
.estado{border-radius:14px;padding:16px 18px;margin-bottom:18px;font-weight:600}
.estado.alto{background:#E7EFF9;color:#123E75}.estado.medio{background:#FBF1D6;color:#6B4E07}.estado.baixo,.estado.nao{background:#F3E6DE;color:#6E3518}
.ficha{background:#fff;border:1px solid var(--linha);border-radius:16px;padding:20px 22px}
.ficha h2{font-size:22px;margin:0 0 4px}.ficha .ag{color:var(--cinza);font-size:14px;margin:0 0 16px}
.nums{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:0 0 16px}
.nums div{border-left:3px solid var(--ocre);padding:2px 12px}.nums b{display:block;font-size:22px}.nums span{font-size:13px;color:var(--cinza)}
.etq{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px}.etq span{background:#F2EEE3;border-radius:99px;padding:4px 10px;font-size:14px}
.resumo{color:var(--cinza);font-size:15px;max-height:9.5em;overflow:hidden;position:relative}
.resumo.aberto{max-height:none}.mais{background:none;color:var(--azul);padding:4px 0;min-height:0;font-weight:600}
.mais:hover{background:none;color:var(--tinta)}
.prod{display:grid;gap:12px;margin-top:24px}
.prod article{background:#fff;border:1px solid var(--linha);border-top:4px solid var(--azul);border-radius:14px;padding:16px 18px}
.prod article:nth-child(2){border-top-color:var(--ocre)}.prod article:nth-child(3){border-top-color:var(--terra)}
.prod h3{margin:0 0 4px;font-size:19px}.prod p{margin:0 0 10px;color:var(--cinza);font-size:15px}
.prod a.b{display:inline-block;background:var(--tinta);color:#fff;text-decoration:none;border-radius:999px;padding:9px 18px;font-weight:700;font-size:15px}
.erro{color:#A33;margin-top:14px}
</style></head><body><main>
<h1>Extrema</h1><p class="sub">Do anúncio ao terreno.</p>
<form class="busca" id="f"><input id="u" type="url" placeholder="Cole aqui o link do anúncio" required autocomplete="off"><button id="go" type="submit">Procurar</button></form>
<p class="erro" id="err" hidden></p>
<section class="prog" id="prog" aria-live="polite"><div class="barra"><i id="bar"></i></div>
<ol class="passos" id="passos"><li>A ler o anúncio</li><li>A identificar a freguesia e a área</li><li>Cadastro: em construção</li><li>A preparar a ficha</li></ol></section>
<section class="res" id="res"></section>
<div class="pe"><span>IPR · Instituto de Planeamento Regenerativo</span><a href="/sair">Sair</a></div>
</main>
<script>{
const $=s=>document.querySelector(s);const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const LIS=[...document.querySelectorAll('#passos li')];
function passo(n){LIS.forEach((li,i)=>{li.className=i<n?'feito':i===n?'agora':''});$('#bar').style.width=Math.min(100,n*25)+'%'}
const espera=ms=>new Promise(r=>setTimeout(r,ms));
const fmt=n=>n==null?'':n.toLocaleString('pt-PT',{maximumFractionDigits:2});
$('#f').addEventListener('submit',async e=>{e.preventDefault();const url=$('#u').value.trim();if(!url)return;
 $('#err').hidden=true;$('#res').className='res';$('#res').innerHTML='';$('#prog').className='prog on';$('#go').disabled=true;passo(0);
 let d;try{const r=await fetch('/api/anuncio?url='+encodeURIComponent(url));d=await r.json();if(!r.ok)throw new Error(d.erro||'Erro.');}
 catch(x){$('#err').textContent=x.message||'Não foi possível ler o anúncio.';$('#err').hidden=false;$('#prog').className='prog';$('#go').disabled=false;return}
 passo(1);await espera(500);passo(2);await espera(500);LIS[2].className='';LIS[2].style.opacity='.55';passo(3);LIS[2].className='';await espera(400);passo(4);LIS[2].className='';
 mostrar(d);$('#go').disabled=false});
function mostrar(d){
 let est,cls;
 if(d.urbano){est='Este anúncio parece ser de um imóvel urbano. A Extrema trabalha só com terra rural: rústicos e mistos.';cls='nao'}
 else if(d.grau==='alto'){est='Boas pistas: freguesia, área e elementos raros. A equipa consegue fechar o prédio com segurança.';cls='alto'}
 else if(d.grau==='médio'){est='Pistas suficientes para uma zona provável. O fecho depende das fotografias.';cls='medio'}
 else{est='Poucas pistas no anúncio: sem freguesia ou sem área. Vai ser difícil encontrar o prédio.';cls='baixo'}
 const nums=[d.ha!=null?['<b>'+fmt(d.ha)+' ha</b><span>Área anunciada</span>']:null,d.freguesia?['<b>'+esc(d.freguesia)+'</b><span>Freguesia'+(d.concelho?', '+esc(d.concelho):'')+'</span>']:null,d.preco?['<b>'+fmt(d.preco)+' €</b><span>Preço</span>']:null,d.ha&&d.preco?['<b>'+fmt(Math.round(d.preco/d.ha))+' €/ha</b><span>Preço por hectare</span>']:null,d.artigos?['<b>'+d.artigos+'</b><span>Artigos</span>']:null].filter(Boolean).map(x=>'<div>'+x+'</div>').join('');
 $('#res').innerHTML='<div class="estado '+cls+'">'+est+'</div>'+
 '<article class="ficha"><h2>'+esc(d.titulo||'Propriedade')+'</h2><p class="ag">'+esc(d.agencia)+(d.ref?' · Ref. '+esc(d.ref):'')+'</p>'+
 '<div class="nums">'+nums+'</div>'+(d.pistas.length?'<div class="etq">'+d.pistas.map(p=>'<span>'+esc(p)+'</span>').join('')+'</div>':'')+
 (d.resumo?'<div class="resumo" id="rs">'+esc(d.resumo)+'</div><button class="mais" id="rm" type="button">Ler mais</button>':'')+'</article>'+
 '<p style="color:var(--cinza);font-size:14px;margin:14px 0 0">A ligação automática ao cadastro está em construção. Para já, a equipa fecha o prédio a partir destas pistas.</p>'+
 '<div class="prod">'+
 '<article><h3>Planta de localização</h3><p>Os prédios desta propriedade no cadastro, com o grau de certeza e o sítio de cada fotografia do anúncio.</p><a class="b" href="'+mail('Planta de localização',d)+'">Pedir à equipa</a></article>'+
 '<article><h3>Leitura territorial</h3><p>O que o terreno tem e o que pode dar: água, relevo, solo, vegetação e condicionantes, explicado em linguagem simples.</p><a class="b" href="'+mail('Leitura territorial',d)+'">Pedir à equipa</a></article>'+
 '<article><h3>Base cartográfica</h3><p>O relevo ao pormenor, a partir do LiDAR: linhas de água, cumeadas, declives e curvas de nível, pronto para desenhar.</p><a class="b" href="'+mail('Base cartográfica',d)+'">Pedir à equipa</a></article></div>';
 $('#res').className='res on';const rm=$('#rm');if(rm)rm.onclick=()=>{$('#rs').classList.toggle('aberto');rm.textContent=$('#rs').classList.contains('aberto')?'Ler menos':'Ler mais'};
 $('#res').scrollIntoView({behavior:'smooth',block:'start'})}
function mail(prod,d){return 'mailto:nuno@regenerativo.pt?subject='+encodeURIComponent('Extrema · '+prod+' · '+(d.titulo||''))+'&body='+encodeURIComponent('Anúncio: '+$('#u').value+'\\nFreguesia: '+(d.freguesia||'?')+'\\nÁrea: '+(d.ha??'?')+' ha\\n')}
}</script></body></html>`;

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
