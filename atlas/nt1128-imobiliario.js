/* IPR Atlas · Perfil imobiliário (m112802), 28/11/2026. Terracrua Design.
   Carregado pelo módulo m112802 do Núcleo só para quem tem tcd_papel = imobiliario (window.TCD_IMOB). Ver o cabeçalho do módulo.
   Desligar: ?imob=0. */
(function () {
  "use strict";
  var W = window, D = document, H = D.documentElement, C = W.TCD_IMOB;
  if (!C || W.__iprImob) return; W.__iprImob = 1;
  H.classList.add("ipr-imob");
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]; }); }
  function mapa() { return W.__ipe && W.__ipe.mapa; }
  function api(c, o) {
    o = o || {}; o.credentials = "same-origin"; o.headers = Object.assign({ "X-WP-Nonce": C.nonce }, o.headers || {});
    return fetch(C.rest + c, o).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j && j.message || "Erro " + r.status); return j; }); });
  }
  function ha(v) { v = +v || 0; return v <= 0 ? "" : v < 1 ? Math.round(v * 10000).toLocaleString("pt-PT") + " m²" : (v >= 10 ? Math.round(v) : Math.round(v * 10) / 10).toString().replace(".", ",") + " ha"; }
  var EST = {}, TIPOS = {}, PROPS = [], ERRO = "";

  var CSS =
    /* só «O meu Atlas» à direita; sem compras, modos, simuladores, temas nem locais à esquerda */
    "html.ipr-imob #ipe-tabs [data-tab]:not([data-tab=proj]){display:none!important}" +
    "html.ipr-imob #ipr-modos,html.ipr-imob #ipr-modos-acc,html.ipr-imob #ipr-terra-topo,html.ipr-imob #ipr-be-p,html.ipr-imob #ipr-be-pm,html.ipr-imob #ipr-be-pm-b,html.ipr-imob #ipr-t62,html.ipr-imob #ipc-loc,html.ipr-imob #ipr-pd,html.ipr-imob #ipr-ent-esq{display:none!important}" +
    "html.ipr-imob [data-pane=proj]>*:not(#ipr-imob){display:none!important}" +
    "#ipr-imob{font:13px/1.45 Inter,system-ui,sans-serif;color:#e9e6da;padding:2px 0 24px}" +
    "#ipr-imob .cab{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 10px}#ipr-imob h4{margin:0;font:600 11px 'IBM Plex Mono',monospace;letter-spacing:.08em;text-transform:uppercase;color:#cfe3a0}" +
    "#ipr-imob .nova{border:1px solid #94BE39;background:rgba(148,190,57,.16);color:#e9f2cf;border-radius:9px;padding:7px 12px;font:600 13px Inter,sans-serif;cursor:pointer}" +
    "#ipr-imob .proc{width:100%;box-sizing:border-box;margin:0 0 10px;padding:8px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);color:#e9e6da;font:13px Inter,sans-serif}" +
    "#ipr-imob .ct{border:1px solid rgba(255,255,255,.1);border-radius:12px;background:rgba(20,26,16,.55);margin:0 0 10px;overflow:hidden}" +
    "#ipr-imob .ct.on{border-color:#94BE39}" +
    "#ipr-imob .im{position:relative;aspect-ratio:16/9;background:#1b2016 center/cover;cursor:pointer}#ipr-imob .im.vazio{aspect-ratio:auto;height:34px;display:flex;align-items:center;cursor:default}#ipr-imob .im.vazio .sl{position:static;padding:0 12px;font-size:12px;opacity:.7}#ipr-imob .im img,#ipr-imob .im svg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}" +
    "#ipr-imob .im .sl{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#9a9e8a;font-size:12px;text-align:center;padding:10px}" +
    "#ipr-imob .tx{padding:9px 11px 11px}#ipr-imob .tx b{display:block;font-size:14px;font-weight:600;color:#f1ece4}#ipr-imob .tx small{display:block;color:#a6aa95;font-size:12px;margin:2px 0 0}" +
    "#ipr-imob .et{display:inline-block;margin:6px 6px 0 0;padding:1px 7px;border-radius:10px;font-size:11px;background:rgba(148,190,57,.16);color:#cfe3a0}#ipr-imob .et.av{background:rgba(242,177,52,.16);color:#f2c46b}" +
    "#ipr-imob .dc{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:10px 0 0}" +
    "#ipr-imob .dc>div{display:flex;flex-direction:column;gap:4px;padding:7px 8px;border-radius:8px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.03)}" +
    "#ipr-imob .dc>div>span{font-size:11.5px;color:#a6aa95}#ipr-imob .dc .bb{display:flex;gap:4px;flex-wrap:wrap}" +
    "#ipr-imob button.b,#ipr-imob a.b{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-height:30px;padding:0 9px;border-radius:7px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);color:#e9e6da;font:600 12px Inter,sans-serif;text-decoration:none;cursor:pointer}" +
    "#ipr-imob .b.p{border-color:#94BE39;background:rgba(148,190,57,.16)}#ipr-imob .b.wa{border-color:#25d366;color:#bff3d2}#ipr-imob .b.tg{border-color:#2aabee;color:#c4e8fb}" +
    "#ipr-imob .b[disabled]{opacity:.45;cursor:default}" +
    "#ipr-imob .lk{display:flex;flex-wrap:wrap;gap:10px;margin:8px 0 0;font-size:12px}#ipr-imob .lk a{color:#94BE39;text-decoration:none}" +
    "#ipr-imob .vz,#ipr-imob .er{padding:12px;border-radius:10px;background:rgba(255,255,255,.04);color:#c9cbb8}#ipr-imob .er{color:#f2a08a}" +
    "#ipr-imob-pop{position:fixed;z-index:2147483000;left:50%;top:50%;transform:translate(-50%,-50%);width:min(420px,calc(100vw - 24px));max-height:calc(100vh - 40px);overflow:auto;background:#161a12;border:1px solid #94BE39;border-radius:14px;padding:16px;color:#e9e6da;font:14px/1.45 Inter,system-ui,sans-serif;box-shadow:0 20px 60px rgba(0,0,0,.6)}" +
    "#ipr-imob-pop h5{margin:0 0 10px;font:600 15px Inter,sans-serif}#ipr-imob-pop p{margin:0 0 10px;color:#c9cbb8;font-size:13px}" +
    "#ipr-imob-pop label{display:block;font-size:12px;color:#a6aa95;margin:0 0 8px}#ipr-imob-pop input,#ipr-imob-pop select{width:100%;box-sizing:border-box;margin-top:3px;padding:9px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.18);background:#0f120c;color:#e9e6da;font:16px Inter,sans-serif}" +
    "#ipr-imob-pop .g2{display:grid;grid-template-columns:1fr 1fr;gap:0 8px}#ipr-imob-pop .ac{display:flex;flex-direction:column;gap:6px;margin:6px 0 0}" +
    "#ipr-imob-pop .ac button,#ipr-imob-pop .ac a{display:block;text-align:center;padding:11px;border-radius:9px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.05);color:#e9e6da;font:600 14px Inter,sans-serif;text-decoration:none;cursor:pointer}" +
    "#ipr-imob-pop .ac .p{border-color:#94BE39;background:rgba(148,190,57,.2)}#ipr-imob-pop .x{position:absolute;right:10px;top:8px;border:0;background:none;color:#a6aa95;font-size:22px;cursor:pointer}" +
    "#ipr-imob-pop .msg{min-height:18px;font-size:13px;color:#f2a08a;margin:8px 0 0}#ipr-imob-pop .ok{color:#bfe39a}" +
    "#ipr-imob-fundo{position:fixed;inset:0;z-index:2147482999;background:rgba(0,0,0,.45)}";

  /* --- geometria --- */
  function aneis(g) {
    if (!g) return [];
    if (typeof g === "string") { try { g = JSON.parse(g); } catch (e) { return []; } }
    var fs = g.type === "FeatureCollection" ? g.features : g.type === "Feature" ? [g] : [{ geometry: g }], a = [];
    (fs || []).forEach(function (f) { var x = f && f.geometry; if (!x) return; if (x.type === "Polygon") a.push(x.coordinates[0]); else if (x.type === "MultiPolygon") x.coordinates.forEach(function (p) { a.push(p[0]); }); });
    return a.filter(function (r) { return r && r.length > 2; });
  }
  function caixa(p) {
    var A = aneis(p.geo);
    if (!A.length) return p.ponto ? { aneis: [], b: [p.ponto[0] - .004, p.ponto[1] - .003, p.ponto[0] + .004, p.ponto[1] + .003], pt: p.ponto } : null;
    var b = [180, 90, -180, -90]; A.forEach(function (r) { r.forEach(function (q) { b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[0]); b[3] = Math.max(b[3], q[1]); }); });
    return { aneis: A, b: b };
  }
  function merc(p) { var R = 6378137; return [R * p[0] * Math.PI / 180, R * Math.log(Math.tan(Math.PI / 4 + p[1] * Math.PI / 360))]; }
  function imagem(g) {
    var a = merc([g.b[0], g.b[1]]), c = merc([g.b[2], g.b[3]]);
    var w = Math.max((c[0] - a[0]) * 1.35, 200), h = Math.max((c[1] - a[1]) * 1.35, 120), cx = (a[0] + c[0]) / 2, cy = (a[1] + c[1]) / 2;
    if (w / h > 16 / 9) h = w * 9 / 16; else w = h * 16 / 9;
    var x0 = cx - w / 2, y0 = cy - h / 2, x1 = cx + w / 2, y1 = cy + h / 2;
    var url = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=" + [x0, y0, x1, y1].map(function (v) { return v.toFixed(1); }).join(",") + "&bboxSR=3857&imageSR=3857&size=640,360&format=jpg&f=image";
    function xy(p) { var m = merc(p); return [((m[0] - x0) / w) * 640, ((y1 - m[1]) / h) * 360]; }
    var s = g.aneis.map(function (r) { return '<polygon points="' + r.map(function (p) { var q = xy(p); return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" ") + '" fill="rgba(148,190,57,.14)" stroke="#c6e86f" stroke-width="2.5" stroke-linejoin="round"/>'; }).join("");
    if (g.pt) { var q = xy(g.pt); s += '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="9" fill="rgba(242,177,52,.35)" stroke="#f2b134" stroke-width="3"/>'; }
    return '<img loading="lazy" alt="" src="' + url + '"><svg viewBox="0 0 640 360" preserveAspectRatio="none" aria-hidden="true">' + s + "</svg>";
  }
  function fichaUrl(g) {
    var r = g.aneis[0], passo = Math.max(1, Math.ceil(r.length / 400)), t = [];
    for (var i = 0; i < r.length; i += passo) t.push(r[i][0].toFixed(6) + "," + r[i][1].toFixed(6));
    try { return location.origin + "/atlas/?ficha=" + encodeURIComponent(btoa(t.join(" "))); } catch (e) { return ""; }
  }
  function margem() {
    var e = D.getElementById("ipe-esq"), d = D.getElementById("ipe-dir"), pq = W.innerWidth < 700;
    return { top: pq ? 80 : 140, bottom: pq ? Math.round(W.innerHeight * .45) : 80, left: pq ? 30 : e ? Math.round(e.getBoundingClientRect().right) + 40 : 60, right: pq ? 30 : d ? Math.round(W.innerWidth - d.getBoundingClientRect().left) + 40 : 60 };
  }
  function voar(g) { var M = mapa(); if (!M || !g) return; try { M.fitBounds([[g.b[0], g.b[1]], [g.b[2], g.b[3]]], { padding: margem(), maxZoom: g.pt && !g.aneis.length ? 15 : 17, duration: 900 }); } catch (e) {} }
  function desenho() { var M = mapa(), cs = M && M._controls || []; for (var i = 0; i < cs.length; i++) if (cs[i] && typeof cs[i].getAll === "function") return cs[i]; return null; }
  function escolhido() {
    var c = desenho(); if (!c) return null; var a; try { a = c.getAll(); } catch (e) { return null; }
    var fs = (a && a.features || []).filter(function (f) { return f.geometry && /Polygon/.test(f.geometry.type); });
    return fs.length ? { type: "FeatureCollection", features: fs } : null;
  }
  /* põe o limite no desenho do Atlas, para a Planta, a Leitura e a Base usarem este terreno */
  function escolher(p) {
    var c = desenho(), A = aneis(p.geo); if (!c || !A.length) return false;
    try { if (c.deleteAll) c.deleteAll(); c.add({ type: "FeatureCollection", features: A.map(function (r) { return { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [r] } }; }) }); return true; } catch (e) { return false; }
  }

  /* --- camada das propriedades no mapa --- */
  var SRC = "ipr-imob", ULT = "";
  function camada() {
    var M = mapa(); if (!M) return;
    if (!M.isStyleLoaded || !M.isStyleLoaded()) { if (!camada.espera) { camada.espera = 1; M.once("idle", function () { camada.espera = 0; camada(); }); } return; }
    var fs = [];
    PROPS.forEach(function (p) {
      aneis(p.geo).forEach(function (r) { fs.push({ type: "Feature", properties: { k: p.k, n: p.nome }, geometry: { type: "Polygon", coordinates: [r] } }); });
      if (!aneis(p.geo).length && p.ponto) fs.push({ type: "Feature", properties: { k: p.k, n: p.nome }, geometry: { type: "Point", coordinates: p.ponto } });
    });
    var gj = { type: "FeatureCollection", features: fs }, ch = String(fs.length) + JSON.stringify(PROPS.map(function (p) { return p.k + p.modificado; }));
    try {
      var s = M.getSource(SRC);
      if (!s) {
        M.addSource(SRC, { type: "geojson", data: gj });
        M.addLayer({ id: SRC + "-f", type: "fill", source: SRC, filter: ["==", "$type", "Polygon"], paint: { "fill-color": "#94BE39", "fill-opacity": 0.12 } });
        M.addLayer({ id: SRC + "-l", type: "line", source: SRC, filter: ["==", "$type", "Polygon"], paint: { "line-color": "#c6e86f", "line-width": 2.2 } });
        M.addLayer({ id: SRC + "-p", type: "circle", source: SRC, filter: ["==", "$type", "Point"], paint: { "circle-radius": 7, "circle-color": "rgba(242,177,52,.35)", "circle-stroke-color": "#f2b134", "circle-stroke-width": 2.5 } });
        if (!camada.cl) { camada.cl = 1; [SRC + "-f", SRC + "-p"].forEach(function (l) { M.on("click", l, function (e) { var k = e.features && e.features[0] && e.features[0].properties.k; if (k) abrirCartao(k); }); }); }
        ULT = ch;
      } else if (ch !== ULT) { s.setData(gj); ULT = ch; }
    } catch (e) {}
  }

  /* --- O meu Atlas --- */
  var FILTRO = "", ABERTO = "", PRONTO = false;
  function caixaPane() {
    var pane = D.querySelector('#ipe-corpo>[data-pane="proj"]'); if (!pane) return null;
    var box = D.getElementById("ipr-imob");
    if (!box) { box = D.createElement("div"); box.id = "ipr-imob"; pane.insertBefore(box, pane.firstChild); box.addEventListener("click", clique); box.addEventListener("input", function (e) { if (e.target.classList.contains("proc")) { FILTRO = e.target.value; lista(true); } }); }
    else if (box.parentNode !== pane) pane.insertBefore(box, pane.firstChild);
    return box;
  }
  function docsDe(p, t) { return (p.docs || []).filter(function (d) { return d.tipo === t; }); }
  function bloco(p, t, rot, g) {
    var ds = docsDe(p, t), h = '<div><span>' + rot + "</span><div class=\"bb\">";
    if (ds.length) {
      var d = ds[ds.length - 1];
      h += '<a class="b" href="' + esc(d.url) + '" target="_blank" rel="noopener">Abrir</a><button type="button" class="b wa" data-im-sh="doc" data-k="' + esc(p.k) + '" data-d="' + d.i + '">Partilhar</button>';
    } else if (t === "ficha") {
      h += g && g.aneis.length ? '<a class="b" href="' + esc(fichaUrl(g)) + '">Abrir</a><button type="button" class="b wa" data-im-sh="ficha" data-k="' + esc(p.k) + '">Partilhar</button>' : '<button type="button" class="b" disabled>Falta o limite</button>';
    } else if (t === "base" && p.base) {
      h += '<a class="b" href="' + esc(p.base) + '">Abrir no mapa</a>';
    } else {
      h += '<button type="button" class="b"' + (g && g.aneis.length ? "" : " disabled") + ' data-im-fazer="' + t + '" data-k="' + esc(p.k) + '">' + (t === "planta" ? "Fazer" : "Pedir") + "</button>";
    }
    return h + "</div></div>";
  }
  function cartao(p) {
    var g = caixa(p), loc = g && g.aneis.length, est = EST[p.estado] || "";
    var h = '<div class="ct' + (ABERTO === p.k ? " on" : "") + '" data-im="' + esc(p.k) + '"><div class="im' + (g ? "" : " vazio") + '" data-im-ir="' + esc(p.k) + '" title="' + (g ? "Ver no mapa" : "") + '">' +
      (g ? imagem(g) : '<div class="sl">Ainda sem localização no mapa</div>') + "</div><div class=\"tx\"><b>" + esc(p.nome) + "</b><small>" +
      esc([p.local, ha(p.area_ha), p.ref].filter(Boolean).join(" · ")) + "</small>" +
      (est ? '<span class="et">' + esc(est) + "</span>" : "") + (p.tipo === "atlas" ? '<span class="et">Projecto do Atlas</span>' : "") +
      (!loc ? '<span class="et av">' + (p.ponto ? "Só o ponto aproximado: falta o limite" : "Por localizar") + "</span>" : "");
    if (p.tipo === "imovel") {
      h += '<div class="dc">' + bloco(p, "ficha", "Ficha do terreno", g) + bloco(p, "planta", "Planta de Localização", g) + bloco(p, "leitura", "Leitura Territorial", g) + bloco(p, "base", "Base Cartográfica", g) + "</div>";
      var outros = (p.docs || []).filter(function (d) { return ["ficha", "planta", "leitura", "base"].indexOf(d.tipo) < 0; });
      if (outros.length) h += '<div class="dc">' + outros.map(function (d) { return '<div><span>' + esc(TIPOS[d.tipo] || "Documento") + " · " + esc(d.nome) + '</span><div class="bb"><a class="b" href="' + esc(d.url) + '" target="_blank" rel="noopener">Abrir</a><button type="button" class="b wa" data-im-sh="doc" data-k="' + esc(p.k) + '" data-d="' + d.i + '">Partilhar</button></div></div>'; }).join("") + "</div>";
      h += '<div class="lk">' + (loc ? '<a href="#" data-im-sh="mapa" data-k="' + esc(p.k) + '">Partilhar o terreno no mapa</a>' : '<a href="#" data-im-loc="' + esc(p.k) + '">Localizar o terreno</a>') +
        '<a href="#" data-im-up="' + esc(p.k) + '">Juntar documento</a>' + (p.anuncio ? '<a href="' + esc(p.anuncio.url) + '" target="_blank" rel="noopener">Anúncio no site</a>' : "") +
        (p.anuncio_ext ? '<a href="' + esc(p.anuncio_ext) + '" target="_blank" rel="noopener">Anúncio</a>' : "") + (p.drive ? '<a href="' + esc(p.drive) + '" target="_blank" rel="noopener">Pasta no Drive</a>' : "") + "</div>";
    } else {
      h += '<div class="lk">' + (loc ? '<a href="' + esc(fichaUrl(g)) + '">Ficha do terreno</a>' : "") + '<a href="#" data-im-passar="' + esc(p.k) + '">Passar a propriedade</a></div>';
    }
    return h + "</div></div>";
  }
  var DESENHADO = "";
  function lista(forcar) {
    var box = caixaPane(); if (!box) return;
    var f = FILTRO.trim().toLowerCase();
    var ps = PROPS.filter(function (p) { return !f || (p.nome + " " + p.local + " " + p.ref + " " + p.concelho).toLowerCase().indexOf(f) >= 0; });
    var ch = ERRO + "|" + ps.map(function (p) { return p.k + p.modificado + (p.docs || []).length; }).join(",") + "|" + ABERTO;
    if (!forcar && ch === DESENHADO && box.innerHTML) return; DESENHADO = ch;
    var foco = D.activeElement && D.activeElement.classList && D.activeElement.classList.contains("proc");
    var h = '<div class="cab"><h4>As minhas propriedades' + (PROPS.length ? " · " + PROPS.length : "") + '</h4><button type="button" class="nova" data-im-nova>+ Nova propriedade</button></div>';
    if (PROPS.length > 6) h += '<input class="proc" type="search" placeholder="Procurar por nome, local ou referência" value="' + esc(FILTRO) + '">';
    if (ERRO) h += '<div class="er">' + esc(ERRO) + "</div>";
    else if (!PRONTO) h += '<div class="vz">A carregar as propriedades…</div>';
    else if (!PROPS.length) h += '<div class="vz">Ainda não há propriedades. Carregue em «Nova propriedade»: escolha o terreno no mapa (parcelas do cadastro ou desenho), carregue um KML, ou indique os artigos da caderneta.</div>';
    h += ps.map(cartao).join("");
    box.innerHTML = h;
    if (foco) { var i = box.querySelector(".proc"); if (i) { i.focus(); try { i.setSelectionRange(i.value.length, i.value.length); } catch (e) {} } }
  }
  function prop(k) { return PROPS.filter(function (p) { return p.k === k; })[0]; }
  function abrirCartao(k) {
    var tb = D.querySelector('#ipe-tabs [data-tab="proj"]'); if (tb && tb.getAttribute("aria-selected") !== "true") tb.click();
    ABERTO = k; FILTRO = ""; lista(true);
    var el = D.querySelector('#ipr-imob [data-im="' + k.replace(/"/g, "") + '"]'); if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  function actualizar(p) { if (!p) return; var i = PROPS.map(function (x) { return x.k; }).indexOf(p.k); if (i >= 0) PROPS[i] = p; else PROPS.unshift(p); lista(true); camada(); }
  function carregar() {
    return api("lista").then(function (j) { PRONTO = true; EST = j.estados || {}; TIPOS = j.tipos || {}; PROPS = j.props || []; ERRO = ""; lista(true); camada(); })
      .catch(function (e) { PRONTO = true; ERRO = "Não foi possível carregar as propriedades: " + e.message; lista(true); });
  }

  /* --- janelas --- */
  function fechar() { ["ipr-imob-pop", "ipr-imob-fundo"].forEach(function (i) { var e = D.getElementById(i); if (e) e.remove(); }); }
  function janela(h) {
    fechar(); var f = D.createElement("div"); f.id = "ipr-imob-fundo"; f.onclick = fechar; D.body.appendChild(f);
    var p = D.createElement("div"); p.id = "ipr-imob-pop"; p.setAttribute("role", "dialog"); p.innerHTML = '<button type="button" class="x" aria-label="Fechar">×</button>' + h; D.body.appendChild(p);
    p.querySelector(".x").onclick = fechar; return p;
  }
  function msg(p, t, ok) { var m = p.querySelector(".msg"); if (m) { m.textContent = t; m.classList.toggle("ok", !!ok); } }
  function partilharUrl(titulo, url, expira) {
    var txt = titulo + "\n" + url;
    /* O iPhone só abre a partilha do sistema a partir de um toque: por isso é um botão desta janela, não automático. */
    var nat = !!navigator.share && /iPhone|iPad|Android/i.test(navigator.userAgent);
    var p = janela("<h5>Partilhar</h5><p>" + esc(titulo) + (expira ? "<br>A ligação vale até " + esc(expira.split("-").reverse().join("/")) + "." : "") + '</p><div class="ac">' +
      (nat ? '<button type="button" class="p" data-nat>Partilhar…</button>' : "") +
      '<a' + (nat ? "" : ' class="p"') + ' href="https://wa.me/?text=' + encodeURIComponent(txt) + '" target="_blank" rel="noopener">WhatsApp</a>' +
      '<a href="https://t.me/share/url?url=' + encodeURIComponent(url) + "&text=" + encodeURIComponent(titulo) + '" target="_blank" rel="noopener">Telegram</a>' +
      '<a href="mailto:?subject=' + encodeURIComponent(titulo) + "&body=" + encodeURIComponent(txt) + '">E-mail</a>' +
      '<button type="button" data-copiar>Copiar a ligação</button></div><div class="msg"></div>');
    var bn = p.querySelector("[data-nat]"); if (bn) bn.onclick = function () { navigator.share({ title: titulo, text: titulo, url: url }).catch(function () {}); };
    p.querySelector("[data-copiar]").onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { msg(p, "Ligação copiada.", true); }, function () { W.prompt("Copie a ligação:", url); }); };
  }
  function partilhar(tipo, k, d) {
    var p = prop(k); if (!p) return;
    if (tipo === "ficha") { var g = caixa(p); partilharUrl(p.nome + " · Ficha do terreno", fichaUrl(g)); return; }
    var j0 = janela("<h5>A preparar a ligação…</h5><div class=\"msg\"></div>");
    api("partilhar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ i: p.id, alvo: tipo, d: d, dias: 30 }) })
      .then(function (j) { fechar(); partilharUrl(j.titulo, j.url, j.expira); if (tipo === "mapa") carregar(); })
      .catch(function (e) { msg(j0, e.message); });
  }
  /* Balcão do cadastro (balcao.js): pôr esta propriedade como terreno do mapa para vender a um cliente */
  W.iprImobEscolher = function (k) { var p = prop(k); if (!p || !escolher(p)) return false; voar(caixa(p)); return true; };
  function fazer(t, k) {
    var p = prop(k); if (!p) return;
    if (!escolher(p)) { janela("<h5>Ainda não dá</h5><p>Este terreno ainda não tem limite no mapa. Localize-o primeiro.</p>"); return; }
    voar(caixa(p));
    setTimeout(function () { try { if (typeof W.iprAssistenteComprar === "function" && W.iprAssistenteComprar(t) !== false) return; } catch (e) {} location.href = "/contacto/?tipo=" + encodeURIComponent(TIPOS[t] || t); }, 700);
  }
  function lerFicheiro(f) {
    return new Promise(function (ok, nao) {
      var r = new FileReader();
      r.onload = function () {
        var s = String(r.result || "");
        try { if (/^\s*\{/.test(s)) { ok(JSON.parse(s)); return; } } catch (e) { nao(new Error("O GeoJSON não se lê.")); return; }
        var fs = [];
        s.replace(/<coordinates>([\s\S]*?)<\/coordinates>/g, function (_, c) {
          var r2 = c.trim().split(/\s+/).map(function (x) { var v = x.split(","); return [+v[0], +v[1]]; }).filter(function (v) { return isFinite(v[0]) && isFinite(v[1]); });
          if (r2.length > 3) { var a = r2[0], b = r2[r2.length - 1]; if (a[0] !== b[0] || a[1] !== b[1]) r2.push(a); fs.push({ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [r2] } }); }
          return "";
        });
        fs.length ? ok({ type: "FeatureCollection", features: fs }) : nao(new Error("Não encontrei nenhum polígono no ficheiro. Aceita KML (não KMZ) e GeoJSON."));
      };
      r.onerror = function () { nao(new Error("Não foi possível ler o ficheiro.")); };
      r.readAsText(f);
    });
  }
  function formLocal(k) {
    var p = k ? prop(k) : null;
    var j = janela("<h5>" + (p ? "Localizar · " + esc(p.nome) : "Nova propriedade") + "</h5>" +
      (p ? "" : '<label>Nome<input name="nome" placeholder="Ex.: Monte do Vale, Odemira" autocomplete="off"></label>') +
      "<p>Escolha uma maneira:</p>" +
      '<div class="ac"><button type="button" class="p" data-m="mapa">Usar o terreno escolhido no mapa</button></div>' +
      '<p style="margin-top:6px;font-size:12px">Escolha antes as parcelas do cadastro ou desenhe o limite no mapa; depois volte aqui.</p>' +
      '<label>Ficheiro KML ou GeoJSON<input type="file" name="fich" accept=".kml,.geojson,.json"></label>' +
      (p ? "" : '<p style="margin:10px 0 6px">Ou os artigos da caderneta (o limite procura-se depois):</p><div class="g2"><label>Concelho<input name="conc"></label><label>Freguesia<input name="freg"></label></div><div class="g2"><label>Tipo<select name="tipo"><option value="R">Rústico</option><option value="U">Urbano</option></select></label><label>Artigo<input name="art" inputmode="numeric"></label></div><label>Secção (rústico)<input name="sec"></label><div class="ac"><button type="button" data-m="art">Criar com os artigos</button></div>') +
      '<div class="msg"></div>');
    function enviar(dados) {
      if (p) dados.id = p.id; else dados.nome = (j.querySelector("[name=nome]").value || "").trim();
      msg(j, "A guardar…", true);
      return api("guardar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(dados) })
        .then(function (r) { fechar(); actualizar(r.prop); abrirCartao(r.prop.k); var g = caixa(r.prop); if (g) voar(g); })
        .catch(function (e) { msg(j, e.message); });
    }
    j.querySelector('[data-m="mapa"]').onclick = function () { var g = escolhido(); if (!g) { msg(j, "Não há nenhum terreno escolhido no mapa. Escolha as parcelas ou desenhe o limite e volte a carregar."); return; } enviar({ geo: g, metodo: "desenho" }); };
    j.querySelector("[name=fich]").onchange = function (e) { var f = e.target.files && e.target.files[0]; if (!f) return; lerFicheiro(f).then(function (g) { enviar({ geo: g, metodo: "ficheiro" }); }, function (x) { msg(j, x.message); }); };
    var ba = j.querySelector('[data-m="art"]');
    if (ba) ba.onclick = function () {
      var v = function (n) { return (j.querySelector("[name=" + n + "]").value || "").trim(); };
      if (!v("art") || !v("conc")) { msg(j, "Indique pelo menos o concelho e o artigo."); return; }
      enviar({ artigos_l: [{ tipo: v("tipo"), artigo: v("art"), seccao: v("sec"), freguesia: v("freg"), concelho: v("conc") }], local: [v("freg"), v("conc")].filter(Boolean).join(", ") });
    };
  }
  function formDoc(k) {
    var p = prop(k); if (!p) return;
    var j = janela("<h5>Juntar documento · " + esc(p.nome) + '</h5><label>Que documento é?<select name="tipo">' + Object.keys(TIPOS).map(function (t) { return '<option value="' + t + '">' + esc(TIPOS[t]) + "</option>"; }).join("") +
      '</select></label><label>Ficheiro (PDF, imagem, Word, KML; até 30 MB)<input type="file" name="f"></label><div class="msg"></div>');
    j.querySelector("[name=f]").onchange = function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      var fd = new FormData(); fd.append("i", p.id); fd.append("tipo", j.querySelector("[name=tipo]").value); fd.append("ficheiro", f);
      msg(j, "A enviar…", true);
      api("doc", { method: "POST", body: fd }).then(function (r) { fechar(); actualizar(r.prop); }).catch(function (x) { msg(j, x.message); });
    };
  }
  function passar(k) {
    var p = prop(k); if (!p) return;
    var j = janela("<h5>Passar a propriedade</h5><p>Cria uma propriedade com o limite deste projecto, para ter a ficha, a planta, a leitura e os documentos prontos a partilhar.</p><div class=\"ac\"><button type=\"button\" class=\"p\" data-ok>Criar a propriedade</button></div><div class=\"msg\"></div>");
    j.querySelector("[data-ok]").onclick = function () {
      msg(j, "A criar…", true);
      api("guardar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nome: p.nome, local: p.local, geo: p.geo, metodo: "projecto" }) })
        .then(function (r) { fechar(); actualizar(r.prop); abrirCartao(r.prop.k); }).catch(function (e) { msg(j, e.message); });
    };
  }
  function clique(e) {
    var t = e.target.closest ? e.target.closest("[data-im-ir],[data-im-sh],[data-im-fazer],[data-im-loc],[data-im-up],[data-im-nova],[data-im-passar]") : null; if (!t) return;
    if (t.tagName === "A" && !t.hasAttribute("href")) return;
    var k = t.getAttribute("data-k") || t.getAttribute("data-im-ir") || t.getAttribute("data-im-loc") || t.getAttribute("data-im-up") || t.getAttribute("data-im-passar");
    if (t.hasAttribute("data-im-ir")) { var p = prop(k); ABERTO = k; lista(true); voar(caixa(p)); return; }
    e.preventDefault();
    if (t.hasAttribute("data-im-sh")) partilhar(t.getAttribute("data-im-sh"), k, +t.getAttribute("data-d"));
    else if (t.hasAttribute("data-im-fazer")) fazer(t.getAttribute("data-im-fazer"), k);
    else if (t.hasAttribute("data-im-loc")) formLocal(k);
    else if (t.hasAttribute("data-im-up")) formDoc(k);
    else if (t.hasAttribute("data-im-nova")) formLocal("");
    else if (t.hasAttribute("data-im-passar")) passar(k);
  }
  D.addEventListener("keydown", function (e) { if (e.key === "Escape") fechar(); });

  /* --- arranque: essencial e PDM da câmara ligados uma vez por sessão; depois a pessoa escolhe --- */
  var arrancou = false;
  /* O painel da direita pode estar recolhido (#ipe.sem-dir; o botão #ipe-pn abre e fecha). O «O meu Atlas» é a razão
     deste perfil, por isso abre-se ao entrar; no telemóvel o painel é a gaveta #ipe-dir.aberto. */
  function abrirPainel() {
    var ipe = D.getElementById("ipe"), pn = D.getElementById("ipe-pn"), dir = D.getElementById("ipe-dir");
    try { if (ipe && ipe.classList.contains("sem-dir")) { if (pn) pn.click(); else ipe.classList.remove("sem-dir"); } } catch (e) {}
    try { if (dir && W.innerWidth <= 900) dir.classList.add("aberto"); } catch (e) {}
    /* Outros scripts do Atlas voltam a recolher o painel uns segundos depois do arranque (ajustes.js põe sem-dir quando o
       #ipe fica pronto). Durante 20 s volta a abri-lo, a não ser que a própria pessoa o tenha fechado no #ipe-pn. */
    if (ipe && !ipe.__imobPn && W.MutationObserver) {
      ipe.__imobPn = 1; var fechouEla = false, t0 = Date.now();
      if (pn) pn.addEventListener("click", function (e) { if (e.isTrusted) fechouEla = true; }, true);
      var mo = new MutationObserver(function () {
        if (Date.now() - t0 > 20000) { mo.disconnect(); return; }
        if (!fechouEla && ipe.classList.contains("sem-dir")) { ipe.classList.remove("sem-dir"); if (pn) pn.setAttribute("aria-pressed", "true"); try { var M = mapa(); if (M) setTimeout(function () { M.resize(); }, 80); } catch (x) {} }
      });
      mo.observe(ipe, { attributes: true, attributeFilter: ["class"] });
      setTimeout(function () { mo.disconnect(); }, 20500);
    }
  }
  function arranque() {
    if (arrancou) return;
    var tb = D.querySelector('#ipe-tabs [data-tab="proj"]'); if (!tb || !mapa()) return;
    arrancou = true;
    var ja = false; try { ja = W.sessionStorage.getItem("ipr_imob_ini") === "1"; W.sessionStorage.setItem("ipr_imob_ini", "1"); } catch (e) {}
    if (!ja) {
      try { if (W.__iprEngenharia) W.__iprEngenharia.ligar(true); } catch (e) {}
      try { if (W.__iprPdmCamara && !W.__iprPdmCamara.estado().on) W.__iprPdmCamara.ligar(true); } catch (e) {}
    }
    if (tb.getAttribute("aria-selected") !== "true") tb.click();
    abrirPainel();
    lista(true); // mostra logo «A carregar as propriedades…»
    carregar().then(vigiar);
  }
  if (!D.getElementById("ipr-imob-css")) { var s = D.createElement("style"); s.id = "ipr-imob-css"; s.textContent = CSS; (D.head || H).appendChild(s); }
  /* Sem relógio permanente: tenta arrancar até o Atlas estar pronto; depois só volta a pôr a caixa se outro script a tirar. */
  (function vez(n) { try { arranque(); } catch (e) {} if (!arrancou && n < 60) setTimeout(function () { vez(n + 1); }, 500); })(0);
  /* Se o Atlas voltar a desenhar o painel e tirar a caixa, põe-na outra vez (só olha para os filhos do painel). */
  var obs = null;
  function vigiar() {
    var pane = D.querySelector('#ipe-corpo>[data-pane="proj"]'); if (!pane || (obs && obs.__p === pane)) return;
    if (obs) obs.disconnect();
    obs = new MutationObserver(function () { if (!D.getElementById("ipr-imob")) lista(true); }); obs.__p = pane;
    obs.observe(pane, { childList: true });
  }
  D.addEventListener("click", function (e) { if (arrancou && e.target.closest && e.target.closest("#ipe-tabs")) setTimeout(function () { if (!D.getElementById("ipr-imob")) lista(true); vigiar(); }, 50); });
  W.addEventListener("load", function () { setTimeout(camada, 1500); });
  setTimeout(function () { var M = mapa(); if (M && M.on) M.on("style.load", function () { ULT = ""; setTimeout(camada, 300); }); }, 4000);
})();
