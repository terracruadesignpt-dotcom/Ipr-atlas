/* nt1130: carrega o nt1130-rever.js da mesma origem */
(function(){try{var c=document.currentScript&&document.currentScript.src;if(!c||window.__iprRv1130Load)return;window.__iprRv1130Load=1;var s=document.createElement("script");s.src=c.replace(/nt1128-procurar-etiquetas\.js.*$/,"nt1130-rever.js");s.defer=true;document.head.appendChild(s);}catch(e){}})();
/* IPR Atlas · procurar sem picuinhices, botão «Ir», artigo e secção no mapa, e nunca sair do Atlas (Nuno, 28/11/2026, 20h04 a 20h08).
 *
 *  1. Etiqueta em cada parcela do cadastro (zoom 15,5 para cima): «art. 208 · sec. O» quando a freguesia já tem as secções
 *     conhecidas (as mesmas bases do conversor NIC ⇄ artigo, /wp-content/uploads/tcd/nic-bases.json); senão o NIC.
 *     A camada chama-se iprv-cad-etq: liga e desliga com o «Cadastro predial».
 *  2. Procurar «artigo 208 secção O», «208 O», «208-O» ou «020205 O 208» (freguesia, secção, artigo) em qualquer caixa de
 *     pesquisa do Atlas. Dá prioridade às freguesias que estão no ecrã; se houver várias, mostra a lista.
 *  3. Pesquisa tolerante: quando o Nominatim não encontra («São Martinho dos Amoreiras»), tenta o Photon, que aceita erros,
 *     e variantes (das/dos, da/do, sem acentos). Diz o que encontrou: «Mostramos São Martinho das Amoreiras».
 *  4. Botão «Ir» ao lado de cada caixa de pesquisa que não tenha botão.
 *  5. Nunca sair do Atlas: ficheiros, documentos, páginas de fora e outras páginas do site abrem noutra janela.
 *     O «Entrar» (/conta/) fica na mesma janela, porque volta ao Atlas.
 *  6. «Instalar app» em todas as versões do Atlas (Explorer, completo, versões de fora), escondido dentro da app instalada.
 *  9. (20h24) Encomenda «Artigo matricial ou caderneta»: em vez de um campo para tudo, cinco campos separados
 *     (Concelho, Freguesia, Artigo, Secção, NIC) e «Localizar no mapa». Os dois campos antigos (#ipe-local, #ipe-artigo)
 *     continuam no formulário, escondidos, e são preenchidos a partir dos novos, para a encomenda seguir igual.
 * 10. (20h34) Autocompletar em todos os campos de formulário sobre lugares (local, concelho, freguesia, morada, lugar,
 *     sítio, localidade, cidade): ao escrever «Garv» aparece «Garvão · Ourique, Beja». Aceita erros (Photon, só Portugal).
 *     Ao escolher uma freguesia, o campo do concelho ao lado enche-se sozinho se estiver vazio.
 * 11. (20h34) «Ir» também no NIC, no conversor NIC ⇄ artigo e nos campos do artigo: os botões «Localizar», «Converter» e
 *     «Localizar no mapa» passam a «Ir», verdes como o da pesquisa, e Enter em qualquer desses campos carrega no «Ir».
 * 12. (20h40) ERRO GRAVE da ficha: terreno dentro da REN dado como «fora da REN». Causa: o mapa mostra a REN a partir da
 *     nossa cópia (PMTiles da DGT, dgt-proprio.js), mas o cálculo da ficha (IPRDiag em app.js, nt1111-ficha-niveis,
 *     pergunte-atlas, intervencao) pedia os mosaicos directamente à OGC API da DGT, que desde as regras de 27/11 recusa
 *     ou corta pedidos. O pedido falhava, o valor ficava vazio (null) e a ficha escrevia «—» com a frase «fora da REN»:
 *     falta de dados lida como ausência de restrição. Duas correcções:
 *     a) todos os pedidos de mosaicos da OGC API da DGT feitos com fetch passam pela mesma cadeia do mapa: PMTiles nossa
 *        (as mesmas colecções do dgt-proprio.js), depois o depósito R2, depois o Worker, e só no fim a DGT;
 *     b) qualquer cartão de condicionante sem valor («—») deixa de dizer «fora da REN/RAN/Rede Natura» e passa a dizer
 *        «sem dados agora: não confirma que esteja fora».
 *  8. (20h23) Botão «Actualizar» (↻) na barra de topo, no site e na app instalada, que não tem o recarregar do navegador.
 *  7. No telemóvel, à entrada (uma vez por visita): o Atlas está optimizado para computador e tablet; «Continuar» ou «Instalar a app».
 * Desliga-se com ?procura=0. Terracrua Design. */
(function () {
  "use strict";
  var W = window, D = document;
  if (/[?&]procura=0\b/.test(location.search) || W.__iprNt1128) return;
  W.__iprNt1128 = 1;

  var EN = function () { return (D.documentElement.lang || "").indexOf("en") === 0; };
  var WFS = "https://snicws.dgterritorio.gov.pt/geoserver/inspire/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=inspire:cadastralparcel&outputFormat=application/json&srsName=EPSG:4326";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function mapa() { var i = W.__ipe; return (i && i.mapa) || W.IPR_MAPA || null; }

  // ───────── aviso pequeno ─────────
  var tt = 0;
  function aviso(html, ms) {
    var t = D.getElementById("ipr-nt1128-av");
    if (!t) {
      t = D.createElement("div"); t.id = "ipr-nt1128-av"; t.setAttribute("role", "status");
      t.style.cssText = "position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:100000;max-width:min(92vw,460px);background:#1B1C19;color:#F5F4EE;border:1px solid #383A33;border-radius:10px;padding:9px 13px;font:13px/1.45 Geist,Inter,system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35)";
      D.body.appendChild(t);
    }
    t.innerHTML = html; t.hidden = false; clearTimeout(tt);
    if (ms !== 0) tt = setTimeout(function () { t.hidden = true; }, ms || 6000);
    return t;
  }

  // ───────── bases NIC por freguesia e secção ─────────
  var IDX = null, idxN = -1;
  // Bases confirmadas aqui, enquanto não entram no tcd_nic_bases do servidor (só se juntam se faltarem lá).
  var BASES_EXTRA = {
    "021107|R": 1467147 // 28/11/2026: Ficha de Prédio DGT 204600/2026 (Tamar), São Martinho das Amoreiras, R prédio 40 = AAA001467187, 2016 m²
  };
  function bases() {
    var B = W.TCD_NIC_BASES = W.TCD_NIC_BASES || {};
    Object.keys(BASES_EXTRA).forEach(function (k) { if (typeof B[k] !== "number") B[k] = BASES_EXTRA[k]; });
    return B;
  }
  (function () {
    if (Object.keys(bases()).length) return;
    try {
      fetch((W.TCD_NIC_BASES_URL || "/wp-content/uploads/tcd/nic-bases.json") + "?t=" + Math.floor(Date.now() / 600000), { credentials: "omit" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { if (!j) return; var B = W.TCD_NIC_BASES = W.TCD_NIC_BASES || {}; Object.keys(j).forEach(function (k) { if (typeof j[k] === "number" && !(k in B)) B[k] = j[k]; }); IDX = null; })
        .catch(function () {});
    } catch (e) {}
  })();
  function indice() {
    var B = bases(), ks = Object.keys(B);
    if (IDX && idxN === ks.length) return IDX;
    IDX = {}; idxN = ks.length;
    ks.forEach(function (k) { var p = k.split("|"); (IDX[p[0]] = IDX[p[0]] || []).push({ b: B[k], sec: p[1] }); });
    Object.keys(IDX).forEach(function (d) { IDX[d].sort(function (a, b) { return a.b - b.b; }); });
    return IDX;
  }
  function artigoDe(nic, dic) { // o mesmo raciocínio do conversor: NIC = base(freguesia, secção) + artigo
    var L = indice()[String(dic || "")]; if (!L) return null;
    var n = parseInt(String(nic).replace(/\D/g, ""), 10); if (!n) return null;
    var lo = 0, hi = L.length - 1, m = -1;
    while (lo <= hi) { var c = (lo + hi) >> 1; if (L[c].b < n) { m = c; lo = c + 1; } else hi = c - 1; }
    if (m < 0) return null;
    return { artigo: n - L[m].b, seccao: L[m].sec, certo: m < L.length - 1 };
  }

  W.__iprArtigoDe = artigoDe;

  // ───────── 1. etiquetas no cadastro ─────────
  var ETQ_S = "iprv-cad-etq-src", ETQ_L = "iprv-cad-etq";
  function cadVisivel(m) {
    var ls = ((m.getStyle() || {}).layers || []).filter(function (l) { return l.id.indexOf("iprv-cad-") === 0 && l.id !== ETQ_L && l.source === "iprv-cad"; });
    if (!ls.length) return null;
    var vis = ls.some(function (l) { return (m.getLayoutProperty(l.id, "visibility") || "visible") !== "none"; });
    return vis ? ls[0]["source-layer"] : null;
  }
  function areaBbox(g) {
    var x0 = 180, y0 = 90, x1 = -180, y1 = -90;
    JSON.stringify(g.coordinates).replace(/\[(-?\d+\.?\d*(?:e-?\d+)?),(-?\d+\.?\d*(?:e-?\d+)?)\]/g, function (z, x, y) { x = +x; y = +y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; return z; });
    return (x1 - x0) * (y1 - y0);
  }
  function texto(p) {
    var nic = p.nationalcadastralreference || p.nationalCadastralReference || "";
    var r = nic ? artigoDe(nic, p.administrativeunit) : null;
    if (r) return (EN() ? "art. " : "art. ") + r.artigo + " · " + (EN() ? "sec. " : "sec. ") + r.seccao + (r.certo ? "" : " ≈");
    if (p.label && p.label !== nic) return String(p.label);
    return nic;
  }
  var tEtq = 0;
  function etiquetar() {
    var m = mapa(); if (!m || !m.isStyleLoaded || !m.getSource) return;
    var srcL = m.getSource("iprv-cad") ? cadVisivel(m) : null;
    var on = srcL && m.getZoom() >= 15.5;
    if (!on) { if (m.getLayer(ETQ_L)) m.setLayoutProperty(ETQ_L, "visibility", "none"); return; }
    var fs; try { fs = m.querySourceFeatures("iprv-cad", { sourceLayer: srcL }); } catch (e) { return; }
    var por = {};
    fs.forEach(function (f) {
      if (!f.geometry || !/Polygon/.test(f.geometry.type)) return;
      var p = f.properties || {}, k = p.nationalcadastralreference || p.nationalCadastralReference || p.label || f.id; if (!k) return;
      var a = areaBbox(f.geometry);
      if (!por[k] || por[k].a < a) por[k] = { a: a, f: { type: "Feature", properties: { t: texto(p) }, geometry: f.geometry } };
    });
    var fc = { type: "FeatureCollection", features: Object.keys(por).map(function (k) { return por[k].f; }).filter(function (f) { return f.properties.t; }) };
    try {
      if (m.getSource(ETQ_S)) m.getSource(ETQ_S).setData(fc);
      else m.addSource(ETQ_S, { type: "geojson", data: fc });
      if (!m.getLayer(ETQ_L)) {
        m.addLayer({ id: ETQ_L, type: "symbol", source: ETQ_S, minzoom: 15.5,
          layout: { "text-field": ["get", "t"], "text-font": ["Noto Sans Regular"], "text-size": ["interpolate", ["linear"], ["zoom"], 15.5, 10, 18, 13],
            "text-max-width": 8, "text-padding": 3, "symbol-placement": "point", "text-allow-overlap": false },
          paint: { "text-color": "#F5F4EE", "text-halo-color": "rgba(13,17,11,.68)", "text-halo-width": 1.6 } });
      } else m.setLayoutProperty(ETQ_L, "visibility", "visible");
    } catch (e) {}
  }
  (function prender() {
    var m = mapa(); if (!m || !m.on) { setTimeout(prender, 800); return; }
    m.on("idle", function () { clearTimeout(tEtq); tEtq = setTimeout(etiquetar, 120); });
    m.on("styledata", function () { clearTimeout(tEtq); tEtq = setTimeout(etiquetar, 400); });
  })();

  // ───────── 2. artigo e secção ─────────
  function lerArtigo(q) {
    var s = String(q || "").trim().toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    var m;
    if ((m = s.match(/^(\d{6})\s+([A-Z]{1,4})\s+(\d{1,6})$/))) return { dic: m[1], sec: m[2], art: +m[3] };
    if ((m = s.match(/^ART(?:IGO)?\.?\s*(?:N\.?\s*O?\.?\s*)?(\d{1,6})\s*[,;\-\/]?\s*(?:SEC(?:CAO)?\.?|S\.)\s*([A-Z]{1,4})\b(?:\s*[,;\-]?\s*(.*))?$/))) return { art: +m[1], sec: m[2], resto: (m[3] || "").trim() };
    if ((m = s.match(/^SEC(?:CAO)?\.?\s*([A-Z]{1,4})\s*[,;\-\/]?\s*ART(?:IGO)?\.?\s*(\d{1,6})\b(?:\s*[,;\-]?\s*(.*))?$/))) return { art: +m[2], sec: m[1], resto: (m[3] || "").trim() };
    if ((m = s.match(/^(\d{1,6})\s*[\-\/ ]\s*([A-Z]{1,3})$/))) return { art: +m[1], sec: m[2] };
    return null;
  }
  function freguesiasNoEcra() {
    var m = mapa(), out = {}; if (!m) return out;
    try {
      var srcL = cadVisivel(m) || "cadastralparcel";
      if (m.getSource("iprv-cad")) m.querySourceFeatures("iprv-cad", { sourceLayer: srcL }).forEach(function (f) { var d = f.properties && f.properties.administrativeunit; if (d) out[d] = (out[d] || 0) + 1; });
      if (m.getSource("ipe-cadv")) m.querySourceFeatures("ipe-cadv").forEach(function (f) { var d = f.properties && f.properties.dicofre; if (d) out[d] = (out[d] || 0) + 1; });
    } catch (e) {}
    return out;
  }
  function irNic(nic, form) {
    var i = D.getElementById("ipe-q"), f = D.getElementById("ipe-busca");
    if (i && f) { i.value = nic; try { W.__iprNt1128Livre = 1; f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true })); } finally { W.__iprNt1128Livre = 0; } return; }
    if (form) { var inp = campo(form); if (inp) { inp.value = nic; W.__iprNt1128Livre = 1; try { form.requestSubmit(); } finally { W.__iprNt1128Livre = 0; } } }
  }
  function procurarArtigo(a, form) {
    var I = indice(), cands = [];
    Object.keys(I).forEach(function (dic) {
      if (a.dic && dic !== a.dic) return;
      I[dic].forEach(function (x, i) {
        if (x.sec !== a.sec) return;
        var prox = I[dic][i + 1];
        if (prox && x.b + a.art >= prox.b) return; // o artigo não cabe nesta secção
        cands.push({ dic: dic, nic: "AAA" + String(x.b + a.art).padStart(9, "0") });
      });
    });
    if (!cands.length) {
      aviso(EN() ? "We don't know section " + esc(a.sec) + " yet for that parish. Search the place first, or use the NIC from the deed." :
        "Ainda não conhecemos a secção <b>" + esc(a.sec) + "</b>" + (a.dic ? " na freguesia " + esc(a.dic) : "") + ". Procure primeiro o lugar ou use o NIC da caderneta.", 8000);
      return;
    }
    var vis = freguesiasNoEcra();
    cands.sort(function (x, y) { return (vis[y.dic] || 0) - (vis[x.dic] || 0); });
    if (cands.some(function (c) { return vis[c.dic]; })) cands = cands.filter(function (c) { return vis[c.dic]; }); // a freguesia no ecrã manda
    if (a.resto && /^\d{6}$/.test(a.resto)) cands = cands.filter(function (c) { return c.dic === a.resto; });
    cands = cands.slice(0, 8);
    aviso(EN() ? "Looking for article " + a.art + ", section " + esc(a.sec) + "…" : "A procurar o artigo " + a.art + ", secção " + esc(a.sec) + "…", 0);
    Promise.all(cands.map(function (c) {
      return fetch(WFS + "&count=1&CQL_FILTER=" + encodeURIComponent("nationalcadastralreference='" + c.nic + "'")).then(function (r) { return r.json(); })
        .then(function (j) { var f = j && j.features && j.features[0]; if (f) { c.ha = Math.round((f.properties.areavalue || 0) / 100) / 100; return c; } return null; })
        .catch(function () { return null; });
    })).then(function (rs) {
      rs = rs.filter(Boolean);
      if (!rs.length) { aviso(EN() ? "That article is not in the geometric cadastre. Draw the land or use the deed." : "Esse artigo não aparece no cadastro geométrico. Desenhe o terreno ou use a caderneta.", 8000); return; }
      if (rs.length === 1) { var av = D.getElementById("ipr-nt1128-av"); if (av) av.hidden = true; irNic(rs[0].nic, form); return; }
      var t = aviso('<b>' + (EN() ? "Several parishes have article " : "Várias freguesias têm o artigo ") + a.art + (EN() ? ", section " : ", secção ") + esc(a.sec) + '</b>' +
        '<ul style="list-style:none;margin:6px 0 0;padding:0">' + rs.map(function (r, i) {
          return '<li><button type="button" data-n="' + i + '" style="all:unset;cursor:pointer;display:block;padding:5px 0;border-top:1px solid #383A33">' +
            (vis[r.dic] ? "● " : "") + (EN() ? "Parish " : "Freguesia ") + esc(r.dic) + " · " + esc(r.nic) + " · " + String(r.ha).replace(".", ",") + " ha</button></li>";
        }).join("") + "</ul>", 0);
      t.onclick = function (e) { var b = e.target.closest("[data-n]"); if (!b) return; t.hidden = true; irNic(rs[+b.getAttribute("data-n")].nic, form); };
    });
  }

  // ───────── 3. pesquisa tolerante (por baixo de todas as caixas que usam o Nominatim) ─────────
  function semAcentos(s) { return s.normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function variantes(q) {
    var v = [], troca = { das: "dos", dos: "das", da: "do", do: "da", de: "da" };
    var t = q.replace(/\b(das|dos|da|do|de)\b/gi, function (w) { var r = troca[w.toLowerCase()]; return w[0] === w[0].toUpperCase() ? r[0].toUpperCase() + r.slice(1) : r; });
    if (t !== q) v.push(t);
    var s = semAcentos(q); if (s !== q) v.push(s);
    var c = q.replace(/\b(rua|r\.|avenida|av\.|travessa|largo|estrada|lugar|sitio|sítio|herdade|quinta|monte)\b\.?\s*/gi, ""); if (c !== q && c.trim().length > 2) v.push(c.trim());
    return v;
  }
  var fetchOrig = W.fetch;
  function pausa(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  // 29/11: o Photon dava primeiro montes e quintas («Montinho dos Nascedios, São Martinho das Amoreiras») em vez da
  // freguesia. Pede-se primeiro só lugares e limites administrativos; só se não houver nada, tudo.
  function photon(q, pt) {
    return photon1(q, pt, "&osm_tag=place&osm_tag=boundary:administrative").then(function (r) { return r.length ? r : photon1(q, pt, ""); });
  }
  function photon1(q, pt, tags) {
    return fetchOrig("https://photon.komoot.io/api/?limit=6&lang=default" + tags + (pt ? "&bbox=-31.6,32.3,-6.1,42.2" : "") + "&q=" + encodeURIComponent(q))
      .then(function (r) { return r.json(); })
      .then(function (j) {
        return (j.features || []).filter(function (x) { return !pt || (x.properties && x.properties.countrycode === "PT"); }).map(function (x) {
          var p = x.properties || {}, c = x.geometry.coordinates, e = p.extent, nome = p.name || [p.street, p.housenumber].filter(Boolean).join(" ");
          var bb = e ? [String(e[3]), String(e[1]), String(e[0]), String(e[2])] : [String(c[1] - .01), String(c[1] + .01), String(c[0] - .01), String(c[0] + .01)];
          return { lat: String(c[1]), lon: String(c[0]), boundingbox: bb, display_name: [nome, p.district, p.city, p.county, p.state, "Portugal"].filter(Boolean).join(", "),
            addresstype: p.osm_value || "", type: p.osm_value || "", name: nome, _photon: 1 };
        }).filter(function (r) { return r.name; });
      });
  }
  function resposta(arr) { return new Response(JSON.stringify(arr), { status: 200, headers: { "Content-Type": "application/json" } }); }
  if (fetchOrig) W.fetch = function (u, o) {
    var url = typeof u === "string" ? u : (u && u.url) || "";
    if (!/^https:\/\/nominatim\.openstreetmap\.org\/search\?/.test(url) || /[?&]format=(?!json)/.test(url) && !/format=jsonv2/.test(url)) return fetchOrig.apply(this, arguments);
    var q = decodeURIComponent((url.match(/[?&]q=([^&]*)/) || [])[1] || "").replace(/\+/g, " "), pt = /countrycodes=[^&]*pt/i.test(url);
    return fetchOrig.apply(this, arguments).then(function (r) {
      if (!r.ok) return r;
      return r.clone().json().then(function (a) {
        if (a && a.length) return r;
        // nada: primeiro as variantes no Nominatim (das/dos, sem acentos), que dão o sítio certo quando o erro é só esse;
        // depois o Photon, que aceita erros maiores. Com a pausa que o Nominatim pede entre pedidos.
        var vs = variantes(q), i = 0;
        function viaPhoton() {
          return photon(q, pt).catch(function () { return []; }).then(function (ph) {
            if (ph.length) { dizer(q, ph[0].name); return resposta(ph); }
            return resposta([]);
          });
        }
        return (function () {
          function proxima() {
            if (i >= vs.length) return viaPhoton();
            var v = vs[i++];
            return pausa(1100).then(function () { return fetchOrig(url.replace(/([?&]q=)[^&]*/, "$1" + encodeURIComponent(v))); })
              .then(function (r2) { return r2.ok ? r2.json() : []; })
              .then(function (a2) { if (a2 && a2.length) { dizer(q, String(a2[0].display_name || v).split(",")[0]); return resposta(a2); } return proxima(); })
              .catch(proxima);
          }
          return proxima();
        })();
      }).catch(function () { return r; });
    });
  };
  function dizer(q, achado) {
    if (!achado || semAcentos(achado).toLowerCase() === semAcentos(q).toLowerCase()) return;
    setTimeout(function () { aviso((EN() ? "Showing " : "Mostramos ") + "<b>" + esc(achado) + "</b>" + (EN() ? " (you wrote «" : " (escreveu «") + esc(q) + "»)", 6000); }, 50);
  }

  // ───────── 4. botão «Ir» e intercepção do artigo ─────────
  function campo(f) { return f && f.querySelector('input[type="search"], input#ipe-q, input[id$="-q"], input[name="q"]'); }
  D.addEventListener("submit", function (e) {
    if (W.__iprNt1128Livre) return;
    var f = e.target, i = campo(f); if (!i) return;
    var a = lerArtigo(i.value); if (!a) return;
    e.preventDefault(); e.stopImmediatePropagation();
    procurarArtigo(a, f);
  }, true);
  D.addEventListener("keydown", function (e) { // caixas de pesquisa sem <form>: Enter também conta
    if (e.key !== "Enter" || W.__iprNt1128Livre) return;
    var i = e.target; if (!i || i.tagName !== "INPUT" || i.form || i.type !== "search") return;
    var a = lerArtigo(i.value); if (!a) return;
    e.preventDefault(); e.stopImmediatePropagation(); procurarArtigo(a, null);
  }, true);

  var css = D.createElement("style");
  css.textContent = ".ipr-ir{flex:none;border:0;border-radius:999px;background:#94BE39;color:#0B0C0A;font:600 13px/1 Geist,Inter,system-ui,sans-serif;padding:7px 11px;margin-left:4px;cursor:pointer;align-self:center}" +
    ".ipr-ir:hover{filter:brightness(1.08)}.ipr-ir:focus-visible{outline:2px solid #F5F4EE;outline-offset:2px}";
  D.head.appendChild(css);
  function botoes() {
    [].forEach.call(D.querySelectorAll("form"), function (f) {
      var i = campo(f); if (!i || f.__iprIr || f.querySelector('button[type="submit"], input[type="submit"], .ipr-ir')) return;
      if (f.querySelector("button:not([type]), button[type=submit]")) return;
      f.__iprIr = 1;
      var b = D.createElement("button"); b.type = "submit"; b.className = "ipr-ir"; b.textContent = EN() ? "Go" : "Ir"; b.setAttribute("aria-label", EN() ? "Search" : "Procurar");
      var k = f.querySelector("kbd"); if (k) k.style.display = "none";
      i.insertAdjacentElement("afterend", b);
    });
  }
  botoes();
  new MutationObserver(function () { clearTimeout(botoes.t); botoes.t = setTimeout(botoes, 200); }).observe(D.documentElement, { childList: true, subtree: true });

  // ───────── 5. nunca sair do Atlas ─────────
  var FICH = /\.(pdf|zip|gpkg|kmz|kml|geojson|gpx|tiff?|png|jpe?g|webp|dxf|dwg|qgz|qgs|csv|xlsx?|docx?|pptx?|txt|las|laz)(\?|#|$)/i;
  D.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var a = e.target.closest && e.target.closest("a[href]"); if (!a || a.target === "_blank") return;
    var h = a.getAttribute("href") || ""; if (!h || h[0] === "#" || /^(javascript|mailto|tel|blob|data):/i.test(h)) return;
    var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
    var aqui = u.origin === location.origin && u.pathname === location.pathname;
    if (aqui) return;                                                   // o próprio Atlas (?mapa=, ?ficha=…)
    if (u.origin === location.origin && /^\/conta\/?$/.test(u.pathname) && /redirect_to=/.test(u.search)) return; // entrar e voltar
    if (u.origin === location.origin && /^\/(atlas|cartografia\/atlas)\/?$/.test(u.pathname)) return;
    var ficheiro = FICH.test(u.pathname) || /\/wp-json\/tcd\/v1\/mapa-ficheiro|\/wp-content\/uploads\/|download_file=/.test(u.href);
    if (a.hasAttribute("download") && u.origin === location.origin && !ficheiro) return;
    a.target = "_blank"; a.rel = ((a.rel || "") + " noopener").trim();
  }, true);

  // ───────── 6. instalar a app, em todas as versões do Atlas ─────────
  // O botão do ajustes.js (#ipr-app-b) só existe no Atlas completo e o limpo.js esconde-o; no Explorer e nas versões de fora
  // não havia nenhum. Aqui: se não houver botão de instalar à vista, aparece um, discreto, em baixo à esquerda.
  var pedido = null;
  W.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); pedido = e; });
  function naApp() { return (W.matchMedia && W.matchMedia("(display-mode: standalone)").matches) || W.navigator.standalone === true; }
  function passosApp() {
    var ua = navigator.userAgent || "", ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    if (ios) return EN() ? "In Safari: Share › Add to Home Screen › Add." : "No Safari: <b>Partilhar</b> › «Adicionar ao ecrã principal» › «Adicionar».";
    if (/Android/.test(ua)) return EN() ? "Chrome menu ⋮ › Install app." : "Menu ⋮ do Chrome › «Instalar aplicação».";
    if (/Firefox\//.test(ua)) return EN() ? "Firefox does not install apps: open the Atlas in Chrome, Edge or Safari." : "O Firefox não instala apps: abra o Atlas no Chrome, no Edge ou no Safari.";
    return EN() ? "Click the install icon in the address bar (a screen with an arrow)." : "Carregue no ícone de instalar na barra de endereço (um ecrã com uma seta).";
  }
  function instalar() {
    if (pedido) { var p = pedido; pedido = null; p.prompt(); return; }
    if (typeof W.__iprAppAbrir === "function" && D.getElementById("ipr-app-b")) { try { W.__iprAppAbrir(); return; } catch (e) {} }
    aviso("<b>" + (EN() ? "Install the IPR Atlas" : "Instalar o IPR Atlas") + "</b><br>" + passosApp(), 12000);
  }
  W.__iprInstalar = instalar;
  function visivel(el) { return el && el.offsetParent !== null && getComputedStyle(el).visibility !== "hidden"; }
  function botaoApp() {
    var b = D.getElementById("ipr-app-flut");
    if (naApp()) { if (b) b.remove(); return; }
    var outro = visivel(D.getElementById("ipr-app-b"));
    if (outro) { if (b) b.hidden = true; return; }
    if (!b) {
      b = D.createElement("button"); b.type = "button"; b.id = "ipr-app-flut";
      b.style.cssText = "position:fixed;left:12px;bottom:calc(46px + env(safe-area-inset-bottom,0px));z-index:9990;display:inline-flex;align-items:center;gap:6px;border:1px solid #383A33;border-radius:18px;background:#1B1C19;color:#F5F4EE;font:600 12px/1 Geist,Inter,system-ui,sans-serif;padding:8px 12px;cursor:pointer;box-shadow:0 3px 12px rgba(0,0,0,.3)";
      b.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M12 7v7M9 11l3 3 3-3"/></svg><span>' + (EN() ? "Install app" : "Instalar app") + "</span>";
      b.addEventListener("click", instalar);
      D.body.appendChild(b);
    }
    b.hidden = false;
  }
  W.addEventListener("appinstalled", function () { var b = D.getElementById("ipr-app-flut"); if (b) b.remove(); });
  setTimeout(botaoApp, 2500); setInterval(botaoApp, 5000);

  // ───────── 9. artigo, secção, freguesia, concelho e NIC em campos separados ─────────
  function camposArtigo() {
    var mp = D.querySelector('.ipe-mp[data-mp="artigo"]'), loc = D.getElementById("ipe-local"), art = D.getElementById("ipe-artigo");
    if (!mp || !loc || !art || D.getElementById("ipr-art5")) return;
    var box = D.createElement("div"); box.id = "ipr-art5";
    box.innerHTML = '<style>#ipr-art5{display:grid;grid-template-columns:1fr 1fr;gap:8px 8px;margin:0 0 10px}#ipr-art5 label{display:flex;flex-direction:column;gap:3px;font-size:12px;margin:0}#ipr-art5 .w{grid-column:1/-1}#ipr-art5 .ac{grid-column:1/-1;display:flex;gap:8px;align-items:center}#ipr-art5 small{grid-column:1/-1}</style>' +
      '<label>' + (EN() ? "Municipality *" : "Concelho *") + '<input class="ipe-in" data-k="conc" placeholder="' + (EN() ? "e.g. Odemira" : "Ex.: Odemira") + '" autocomplete="off"></label>' +
      '<label>' + (EN() ? "Parish *" : "Freguesia *") + '<input class="ipe-in" data-k="freg" placeholder="' + (EN() ? "e.g. São Martinho das Amoreiras" : "Ex.: São Martinho das Amoreiras") + '" autocomplete="off"></label>' +
      '<label>' + (EN() ? "Tax article" : "Artigo matricial") + '<input class="ipe-in" data-k="art" inputmode="numeric" placeholder="' + (EN() ? "e.g. 208" : "Ex.: 208") + '" autocomplete="off"></label>' +
      '<label>' + (EN() ? "Section" : "Secção") + '<input class="ipe-in" data-k="sec" placeholder="' + (EN() ? "e.g. O" : "Ex.: O") + '" autocomplete="off" style="text-transform:uppercase"></label>' +
      '<label class="w">NIC <span style="opacity:.7">' + (EN() ? "(optional, from the deed or the cadastre)" : "(opcional, da caderneta ou do cadastro)") + '</span><input class="ipe-in" data-k="nic" placeholder="AAA000745123" autocomplete="off" style="text-transform:uppercase"></label>' +
      '<div class="ac"><button type="button" class="ipe-b ipe-b--s ipe-b--ac" data-ir>' + (EN() ? "Find on the map" : "Localizar no mapa") + '</button></div>' +
      '<small class="ipe-small" data-msg aria-live="polite"></small>';
    mp.insertBefore(box, mp.firstChild);
    [loc, art].forEach(function (x) { x.style.display = "none"; var l = mp.querySelector('label[for="' + x.id + '"]'); if (l) l.style.display = "none"; });
    function c(k) { return box.querySelector('[data-k="' + k + '"]'); }
    function v(k) { return (c(k).value || "").trim(); }
    function compor() {
      loc.value = [v("conc"), v("freg")].filter(Boolean).join(", ");
      var a = v("art") ? "artigo " + v("art") + (v("sec") ? ", secção " + v("sec").toUpperCase() : "") : "";
      art.value = [a, v("nic") ? "NIC " + v("nic").toUpperCase().replace(/\s+/g, "") : ""].filter(Boolean).join(" · ");
      ultimo = loc.value + "|" + art.value;
      try { loc.dispatchEvent(new Event("input", { bubbles: true })); art.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) {}
    }
    var ultimo = "";
    function lerAntigos() { // a caderneta (ajustes.js) escreve nos campos antigos: passa para os novos
      var agora = loc.value + "|" + art.value; if (agora === ultimo) return; ultimo = agora;
      var p = loc.value.split(","); if (loc.value && !v("conc") && !v("freg")) { c("conc").value = (p[0] || "").trim(); c("freg").value = p.slice(1).join(",").trim(); }
      var m = art.value.match(/(\d{1,6})/), sc = art.value.match(/sec[çc][ãa]o\s*([A-Z0-9]{1,4})/i), nc = art.value.match(/AAA\s?\d{9}/i);
      if (m && !v("art")) c("art").value = m[1]; if (sc && !v("sec")) c("sec").value = sc[1].toUpperCase(); if (nc && !v("nic")) c("nic").value = nc[0].toUpperCase().replace(/\s+/g, "");
    }
    lerAntigos(); setInterval(lerAntigos, 1200);
    box.addEventListener("input", compor);
    var msg = box.querySelector("[data-msg]");
    box.querySelector("[data-ir]").addEventListener("click", function () {
      compor();
      var nic = v("nic").toUpperCase().replace(/\s+/g, "");
      if (/^[A-Z]{3}\d{9}$/.test(nic)) { msg.textContent = ""; irNic(nic, null); return; }
      var a = v("art") ? { art: +v("art").replace(/\D/g, ""), sec: v("sec").toUpperCase() } : null;
      var onde = [v("freg"), v("conc")].filter(Boolean).join(", ");
      if (!onde && !a) { msg.textContent = EN() ? "Fill in the parish and municipality, or the NIC." : "Preencha a freguesia e o concelho, ou o NIC."; return; }
      msg.textContent = EN() ? "Looking…" : "A procurar…";
      var m = mapa();
      fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=pt&accept-language=pt&q=" + encodeURIComponent(onde || "Portugal"))
        .then(function (r) { return r.json(); })
        .then(function (r) {
          var x = r && r[0];
          if (x && m) { var bb = x.boundingbox.map(Number); m.fitBounds([[bb[2], bb[0]], [bb[3], bb[1]]], { padding: 40, maxZoom: 15, duration: 800 }); }
          if (!a || !a.sec) { msg.textContent = x ? (EN() ? "Parish on the map. Zoom in and pick the parcels." : "A freguesia está no mapa. Aproxime e escolha as parcelas.") : (EN() ? "Parish not found; check the name." : "Não encontrámos a freguesia; confirme o nome."); return; }
          setTimeout(function () { msg.textContent = ""; procurarArtigo(a, null); }, x ? 2500 : 0);
        })
        .catch(function () { msg.textContent = EN() ? "Search did not respond. Try again." : "A pesquisa não respondeu. Tente de novo."; });
    });
  }
  setTimeout(camposArtigo, 1500); setInterval(camposArtigo, 4000);

  // ───────── 10. autocompletar lugares nos formulários ─────────
  var RE_LUGAR = /(local|concelho|munic|freguesia|parish|morada|endere|address|lugar|s[ií]tio|localidade|cidade|city|town|location)/i;
  function tipoCampo(i) {
    var k = (i.getAttribute("data-k") || "") + " " + (i.id || "") + " " + (i.name || "") + " " + (i.placeholder || "") + " " + (i.getAttribute("aria-label") || "");
    var l = i.labels && i.labels[0] ? i.labels[0].textContent : (i.closest("label") ? i.closest("label").textContent : "");
    var t = k + " " + l;
    if (/conc|munic/i.test(t)) return "conc";
    if (/freg|parish/i.test(t)) return "freg";
    if (RE_LUGAR.test(t)) return "lugar";
    return "";
  }
  function serveAuto(i) {
    if (!i || i.tagName !== "INPUT" || i.__iprAuto === 0) return false;
    if (!/^(text|)$/.test(i.type || "text") || i.type === "search" || i.id === "ipe-q" || i.readOnly || i.disabled) return false;
    if (i.closest("#ipe-busca,.ipr-exd-sug,[role=search]") || i.getAttribute("aria-autocomplete")) return false;
    return !!tipoCampo(i);
  }
  var AU = { ul: null, inp: null, lista: [], act: -1, tmo: 0, ctl: null };
  function auFechar() { if (AU.ul) AU.ul.hidden = true; AU.act = -1; }
  function auPor() {
    if (!AU.ul) {
      AU.ul = D.createElement("ul"); AU.ul.id = "ipr-auto"; AU.ul.setAttribute("role", "listbox");
      AU.ul.style.cssText = "position:fixed;z-index:2147483300;list-style:none;margin:0;padding:4px;background:#1B1C19;border:1px solid #383A33;border-radius:9px;box-shadow:0 10px 30px rgba(0,0,0,.45);max-height:260px;overflow:auto;font:14px/1.3 Geist,Inter,system-ui,sans-serif;color:#F5F4EE";
      AU.ul.addEventListener("mousedown", function (e) { e.preventDefault(); });
      AU.ul.addEventListener("click", function (e) { var li = e.target.closest("[data-i]"); if (li) auEscolher(+li.getAttribute("data-i")); });
      D.body.appendChild(AU.ul);
    }
    var b = AU.inp.getBoundingClientRect();
    AU.ul.style.left = Math.round(b.left) + "px"; AU.ul.style.top = Math.round(b.bottom + 3) + "px"; AU.ul.style.width = Math.max(220, Math.round(b.width)) + "px";
  }
  function auMostrar() {
    if (!AU.lista.length || !AU.inp) { auFechar(); return; }
    auPor();
    AU.ul.innerHTML = AU.lista.map(function (r, i) {
      return '<li role="option" data-i="' + i + '" style="padding:8px 9px;border-radius:6px;cursor:pointer' + (i === AU.act ? ";background:rgba(148,190,57,.14)" : "") + '"><b style="font-weight:600">' + esc(r.nome) + '</b>' + (r.onde ? '<small style="display:block;color:#C3C5BC;font-size:12px;margin-top:2px">' + esc(r.onde) + "</small>" : "") + "</li>";
    }).join("");
    AU.ul.hidden = false;
  }
  function auEscolher(i) {
    var r = AU.lista[i], inp = AU.inp; if (!r || !inp) return;
    inp.value = r.nome;
    try { inp.dispatchEvent(new Event("input", { bubbles: true })); inp.dispatchEvent(new Event("change", { bubbles: true })); } catch (e) {}
    if (tipoCampo(inp) === "freg" && r.conc) { // enche o concelho ao lado, se estiver vazio
      var f = inp.form || inp.closest("#ipr-art5,.ipe-mp,form,div");
      var cc = f && [].filter.call(f.querySelectorAll("input"), function (x) { return x !== inp && tipoCampo(x) === "conc"; })[0];
      if (cc && !cc.value.trim()) { cc.value = r.conc; try { cc.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) {} }
    }
    auFechar();
  }
  function auPedir(q, tipo) {
    if (AU.ctl) try { AU.ctl.abort(); } catch (e) {}
    AU.ctl = W.AbortController ? new AbortController() : null;
    var extra = tipo === "conc" ? "&osm_tag=boundary:administrative&osm_tag=place:town&osm_tag=place:city&osm_tag=place:municipality" : tipo === "freg" ? "&osm_tag=boundary:administrative&osm_tag=place" : "";
    fetchOrig("https://photon.komoot.io/api/?limit=8&lang=default&bbox=-31.6,32.3,-6.1,42.2" + extra + "&q=" + encodeURIComponent(q), AU.ctl ? { signal: AU.ctl.signal } : {})
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!AU.inp || AU.inp.value.trim() !== q) return;
        var vistos = {};
        AU.lista = (j.features || []).filter(function (x) { return x.properties && x.properties.countrycode === "PT"; }).map(function (x) {
          var p = x.properties, nome = p.name || [p.street, p.housenumber].filter(Boolean).join(" ") || "";
          if (tipo === "lugar" && p.street && p.name && p.osm_key !== "highway") nome = p.name;
          var conc = p.county || p.city || "";
          var onde = [p.city && p.city !== nome ? p.city : "", p.county && p.county !== nome && p.county !== p.city ? p.county : "", p.state && p.state !== nome ? p.state : ""].filter(Boolean).slice(0, 3).join(", ");
          return { nome: nome, onde: onde, conc: conc !== nome ? conc : "" };
        }).filter(function (r) { var k = (r.nome + "|" + r.onde).toLowerCase(); if (!r.nome || vistos[k]) return false; vistos[k] = 1; return true; }).slice(0, 7);
        AU.act = -1; auMostrar();
      }).catch(function () {});
  }
  D.addEventListener("input", function (e) {
    var i = e.target; if (!serveAuto(i) || !e.isTrusted) return;
    AU.inp = i; var q = i.value.trim(); clearTimeout(AU.tmo);
    if (q.length < 2) { auFechar(); return; }
    AU.tmo = setTimeout(function () { auPedir(q, tipoCampo(i)); }, 220);
  }, true);
  D.addEventListener("keydown", function (e) {
    if (!AU.ul || AU.ul.hidden || e.target !== AU.inp) return;
    if (e.key === "ArrowDown") { e.preventDefault(); AU.act = Math.min(AU.lista.length - 1, AU.act + 1); auMostrar(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); AU.act = Math.max(0, AU.act - 1); auMostrar(); }
    else if (e.key === "Enter" && AU.act >= 0) { e.preventDefault(); e.stopPropagation(); auEscolher(AU.act); }
    else if (e.key === "Escape") auFechar();
  }, true);
  D.addEventListener("focusout", function (e) { if (e.target === AU.inp) setTimeout(auFechar, 180); }, true);
  W.addEventListener("scroll", function () { if (AU.ul && !AU.ul.hidden && AU.inp) auPor(); }, true);
  D.addEventListener("focusin", function (e) { var i = e.target; if (serveAuto(i) && i.getAttribute("autocomplete") !== "off") i.setAttribute("autocomplete", "off"); }, true);

  // ───────── 11. «Ir» no NIC, no conversor e no artigo ─────────
  var PARES = [["ipe-nic", "#ipe-nic-ir"], ["tcd-conv-in", "#tcd-conv-ir"]];
  function botaoDe(i) {
    for (var k = 0; k < PARES.length; k++) if (i.id === PARES[k][0]) return D.querySelector(PARES[k][1]);
    var a5 = i.closest && i.closest("#ipr-art5"); if (a5) return a5.querySelector("[data-ir]");
    return null;
  }
  function irVerde() {
    ["#ipe-nic-ir", "#tcd-conv-ir", "#ipr-art5 [data-ir]"].forEach(function (q) {
      var b = D.querySelector(q); if (!b || b.__iprIr) return; b.__iprIr = 1;
      b.setAttribute("title", b.textContent.trim()); b.textContent = EN() ? "Go" : "Ir"; b.classList.add("ipr-ir");
    });
  }
  setInterval(irVerde, 2000); setTimeout(irVerde, 1200);
  D.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" || (AU.ul && !AU.ul.hidden && AU.act >= 0)) return;
    var i = e.target; if (!i || i.tagName !== "INPUT") return;
    var b = botaoDe(i); if (!b) return;
    e.preventDefault(); e.stopPropagation(); b.click();
  }, true);

  // ───────── 12. condicionantes: os mesmos dados do mapa, e nunca «fora» sem dados ─────────
  var PMT_COL = { srup_ren_areal: 1, srup_ren_linear: 1, srup_ran: 1, srup_albufeiras: 1, srup_rede_eletrica: 1, srup_zec: 1, srup_zpe: 1,
    srup_areas_protegidas: 1, srup_aquiferos: 1, srup_defesa_militar_zonas: 1, srup_aeronautica: 1, linhas_agua: 1, crus: 1, cos2023v1: 1,
    sgifr_linhas: 1, srup_rede_viaria: 1, srup_rede_ferroviaria: 1, srup_marcos_geod: 1, srup_arvores_point: 1, srup_defesa_militar: 1 };
  var PMT_BASE = "https://camadas.terracruadesign.pt/pmtiles/dgt/", DEP = "https://camadas.terracruadesign.pt/mvt/", WK = "https://terracruadesign.pt/ipr-mvt/";
  var pmtLib = null, pmtArq = {};
  function libPmt() {
    if (W.pmtiles && W.pmtiles.PMTiles) return Promise.resolve(W.pmtiles);
    if (pmtLib) return pmtLib;
    pmtLib = new Promise(function (ok, mal) {
      var sc = D.createElement("script"); sc.src = "https://cdn.jsdelivr.net/npm/pmtiles@3.2.1/dist/pmtiles.js";
      sc.onload = function () { W.pmtiles ? ok(W.pmtiles) : mal(new Error("pmtiles")); }; sc.onerror = mal; D.head.appendChild(sc);
    });
    return pmtLib;
  }
  function doPmt(col, z, x, y) {
    return libPmt().then(function (P) {
      var a = pmtArq[col] || (pmtArq[col] = new P.PMTiles(PMT_BASE + col + ".pmtiles"));
      return a.getHeader().then(function (h) {
        if (z > h.maxZoom || z < h.minZoom) throw new Error("zoom fora da PMTiles");
        return a.getZxy(z, x, y).then(function (t) { return t && t.data ? t.data : new ArrayBuffer(0); }); // sem mosaico = sem elementos
      });
    });
  }
  function bin(u) { return fetchOrig(u, { credentials: "omit" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }); }
  function respostaBin(buf) { return new Response(buf, { status: 200, headers: { "Content-Type": "application/vnd.mapbox-vector-tile" } }); }
  var RE_OGC = /^https:\/\/ogcapi\.dgterritorio\.gov\.pt\/collections\/([a-z0-9_]+)\/tiles\/WebMercatorQuad\/(\d+)\/(\d+)\/(\d+)\?f=mvt/;
  var fetchAntes = W.fetch;
  W.__iprMvtEstado = { pmt: 0, deposito: 0, worker: 0, dgt: 0, falhas: 0 };
  if (fetchAntes) W.fetch = function (u, o) {
    var url = typeof u === "string" ? u : (u && u.url) || "", m = url.match(RE_OGC);
    if (!m) return fetchAntes.apply(this, arguments);
    var col = m[1], z = +m[2], y = +m[3], x = +m[4], E = W.__iprMvtEstado, self = this, args = arguments; // OGC: z/linha/coluna
    var p = PMT_COL[col] ? doPmt(col, z, x, y).then(function (d) { E.pmt++; return d; }) : Promise.reject(new Error("sem PMTiles"));
    return p
      .catch(function () { return bin(DEP + col + "/" + z + "/" + x + "/" + y + ".pbf").then(function (d) { E.deposito++; return d; }); })
      .catch(function () { return bin(WK + col + "/" + z + "/" + x + "/" + y).then(function (d) { E.worker++; return d; }); })
      .then(respostaBin)
      .catch(function () { return fetchAntes.apply(self, args).then(function (r) { if (r.ok) E.dgt++; else E.falhas++; return r; }); });
  };
  var SEM = /^\s*fora d[ao]s?\s+(REN|RAN|Rede Natura|dom[ií]nio h[ií]drico)/i, SEM_EN = /^\s*(outside|not in)\s+(the\s+)?(REN|RAN|Natura)/i;
  function corrigirFichas() {
    [].forEach.call(D.querySelectorAll("div,li,section,article"), function (el) {
      if (el.children.length > 8 || el.__iprSemDados) return;
      var t = el.textContent || ""; if (t.length > 160 || t.indexOf("—") < 0) return;
      var alvo = [].filter.call(el.querySelectorAll("*"), function (k) { return !k.children.length && (SEM.test(k.textContent) || SEM_EN.test(k.textContent)); })[0];
      if (!alvo) return;
      var temValor = [].some.call(el.querySelectorAll("*"), function (k) { return !k.children.length && /\d\s*%/.test(k.textContent); });
      if (temValor) return;
      el.__iprSemDados = 1;
      alvo.textContent = EN() ? "no data right now: this does not confirm it is outside" : "sem dados agora: não confirma que esteja fora";
      alvo.style.color = "#B8A83A";
    });
  }
  new MutationObserver(function () { clearTimeout(corrigirFichas.t); corrigirFichas.t = setTimeout(corrigirFichas, 120); }).observe(D.documentElement, { childList: true, subtree: true });

  // ───────── 8. botão «Actualizar» ─────────
  function refrescar() {
    if (D.getElementById("ipr-refresh")) return;
    var tr = D.querySelector(".ipe-top .ipe-tr") || D.querySelector(".ipr-exd-ui header, #ipr-exd-topo, .ipr-tx");
    var b = D.createElement("button"); b.type = "button"; b.id = "ipr-refresh";
    b.title = EN() ? "Refresh" : "Actualizar"; b.setAttribute("aria-label", b.title);
    b.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>';
    b.addEventListener("click", function () { b.disabled = true; b.style.opacity = ".5"; location.reload(); });
    if (tr) {
      b.style.cssText = "display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:9px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);color:#F5F4EE;cursor:pointer;flex:0 0 auto;padding:0";
      tr.insertBefore(b, tr.firstChild);
    } else {
      b.style.cssText = "position:fixed;right:12px;top:calc(12px + env(safe-area-inset-top,0px));z-index:9991;width:36px;height:36px;border-radius:10px;border:1px solid #383A33;background:#1B1C19;color:#F5F4EE;cursor:pointer;padding:0";
      D.body.appendChild(b);
    }
  }
  (function esperar(n) { if (D.querySelector(".ipe-top .ipe-tr") || n > 10) { refrescar(); return; } setTimeout(function () { esperar(n + 1); }, 800); })(0);

  // ───────── 7. aviso no telemóvel, à entrada ─────────
  (function avisoTelemovel() {
    var ua = navigator.userAgent || "";
    var tablet = /iPad|Tablet/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) || (/Android/.test(ua) && !/Mobile/.test(ua));
    var telefone = !tablet && (/iPhone|iPod|Android.*Mobile|Mobile/.test(ua) || Math.min(screen.width, screen.height) < 600);
    if (!telefone) return;
    try { if (sessionStorage.getItem("ipr_aviso_movel") === "1") return; sessionStorage.setItem("ipr_aviso_movel", "1"); } catch (e) {}
    function mostrar() {
      if (!D.body) { setTimeout(mostrar, 300); return; }
      var f = D.createElement("div"); f.id = "ipr-aviso-movel"; f.setAttribute("role", "dialog"); f.setAttribute("aria-modal", "true");
      f.style.cssText = "position:fixed;inset:0;z-index:2147483600;background:rgba(20,22,16,.72);display:flex;align-items:flex-end;justify-content:center;padding:16px";
      f.innerHTML = '<div style="background:#1B1C19;color:#F5F4EE;border:1px solid #383A33;border-radius:14px;max-width:420px;width:100%;padding:18px 18px 14px;font:14px/1.5 Geist,Inter,system-ui,sans-serif;margin-bottom:env(safe-area-inset-bottom,0px)">' +
        '<b style="display:block;font-size:16px;margin-bottom:6px;color:#94BE39">' + (EN() ? "Best on a computer or tablet" : "Melhor no computador ou no tablet") + "</b>" +
        (EN() ? "The IPR Atlas is optimised for computers and tablets (iPad). On a phone it works, but maps, tables and tools get cramped." :
          "O IPR Atlas está optimizado para computador e tablet (iPad). No telemóvel funciona, mas o mapa, as fichas e as ferramentas ficam apertados.") +
        '<div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">' +
        '<button type="button" data-a="ok" style="flex:1;border:0;border-radius:9px;background:#94BE39;color:#1B1C19;font:700 14px Geist,Inter,system-ui,sans-serif;padding:11px">' + (EN() ? "Continue" : "Continuar") + "</button>" +
        (naApp() ? "" : '<button type="button" data-a="app" style="flex:1;border:1px solid #383A33;border-radius:9px;background:none;color:#F5F4EE;font:600 14px Geist,Inter,system-ui,sans-serif;padding:11px">' + (EN() ? "Install the app" : "Instalar a app") + "</button>") +
        "</div></div>";
      f.addEventListener("click", function (e) {
        var b = e.target.closest("[data-a]"); if (!b && e.target !== f) return;
        f.remove(); if (b && b.getAttribute("data-a") === "app") instalar();
      });
      D.body.appendChild(f);
    }
    setTimeout(mostrar, 900);
  })();
})();
