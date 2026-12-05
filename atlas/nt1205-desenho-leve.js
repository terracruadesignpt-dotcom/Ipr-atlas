/* IPR Atlas · Desenho leve (05/12/2026, 01h30). Terracrua Design.
   Nuno (04/12, 21h51 a 22h16, e 05/12, 01h24): o Atlas fica com o Analisar, o Recolher básico e um desenho leve, o mais
   simples possível; o desenho sério (barragens, charcas, estradas, zonas, perfis, dimensionamento) passa para o IPR Plan.
   - Desenhar: um só cartão. Ponto, Linha ou Área; cor; três estilos (Cheio, Contorno, Tracejado); ícone nos pontos; nome.
     Os desenhos ficam numa lista, arrumados em pastas, e exportam-se em GeoJSON e KML.
   - Os desenhos já feitos passam para este formato: forma pela geometria, nome pelo subtipo, pasta pelo tipo, cor e data
     mantêm-se (tipo, tn e sub ficam também, para o IPR Plan continuar a ler o ficheiro). Cópia do desenho anterior em
     localStorage ipr_desenho_v1_antes_leve.
   - Analisar e Recolher: uma só faixa, com o essencial. O resto das ferramentas continua no código, escondido.
   O motor continua a ser o nt1124-trabalho.js (mesmo desenho em localStorage ipr_desenho_v1). As fichas de campo
   (tipo «campo») continuam a abrir pelo motor.
   Desligar: ?dleve=0 ou localStorage ipr_dleve=0 (volta tudo ao que era). */
(function () {
  "use strict";
  var W = window, D = document, R = D.documentElement;
  try { if (/[?&]dleve=0(&|$)/.test(location.search) || W.localStorage.getItem("ipr_dleve") === "0") return; } catch (e) {}
  if (W.__iprDLeve) return; W.__iprDLeve = 1;

  var CHAVE = "ipr_desenho_v1", K_PASTAS = "ipr_dleve_pastas", PASTA0 = "Os meus desenhos";
  function en() { return /^en/i.test(R.lang || "") || W.IPR_LINGUA === "en"; }
  function t(pt, e) { return en() ? e : pt; }
  function $(id) { return D.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function mapa() { return W.__ipe && W.__ipe.mapa; }
  function motor() { return W.__iprTrabalho; }
  function FC() { var m = motor(); return m && m.FC ? m.FC() : null; }
  function pc() { return W.innerWidth >= 900; }

  var CORES = ["#94BE39", "#F2C230", "#E8833A", "#E5484D", "#C2569B", "#7E6BD6", "#3D8FD6", "#2FA59A", "#B98A52", "#F2F0E6"];
  var ESTILOS = [["cheio", t("Cheio", "Filled")], ["contorno", t("Contorno", "Outline")], ["tracejado", t("Tracejado", "Dashed")]];
  var ICONES = {
    alfinete: '<path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.6a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.2z"/>',
    circulo: '<circle cx="12" cy="12" r="7"/>',
    gota: '<path d="M12 2.5c3.6 4.6 6.2 8 6.2 11.2a6.2 6.2 0 0 1-12.4 0c0-3.2 2.6-6.6 6.2-11.2z"/>',
    arvore: '<path d="M12 2 5 12h4l-3 5h5v5h2v-5h5l-3-5h4z"/>',
    casa: '<path d="M12 3 2.5 11H5v10h5v-6h4v6h5V11h2.5z"/>',
    estrela: '<path d="m12 2.5 2.9 6.2 6.6.7-5 4.5 1.4 6.6L12 17.2 6.1 20.5l1.4-6.6-5-4.5 6.6-.7z"/>',
    bandeira: '<path d="M5 2h2v20H5zM8 3h11l-2.5 4L19 11H8z"/>',
    aviso: '<path d="M12 2.5 1.5 21h21zM11 9h2v6h-2zm0 8h2v2h-2z"/>'
  };
  var NOME_IC = { alfinete: t("Alfinete", "Pin"), circulo: t("Círculo", "Circle"), gota: t("Água", "Water"), arvore: t("Árvore", "Tree"), casa: t("Casa", "House"), estrela: t("Estrela", "Star"), bandeira: t("Bandeira", "Flag"), aviso: t("Aviso", "Warning") };
  var FORMAS = [["p", t("Ponto", "Point"), '<circle cx="12" cy="12" r="5"/>'],
    ["l", t("Linha", "Line"), '<path d="M3 18 9 9l5 5 7-9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'],
    ["g", t("Área", "Area"), '<path d="M4 7l7-4 9 5-2 11-12 2z" opacity=".55"/><path d="M4 7l7-4 9 5-2 11-12 2z" fill="none" stroke="currentColor" stroke-width="2"/>']];

  // ---------- medidas ----------
  var RT = 6371008.8;
  function dist(a, b) { var f1 = a[1] * Math.PI / 180, f2 = b[1] * Math.PI / 180, df = f2 - f1, dl = (b[0] - a[0]) * Math.PI / 180; var h = Math.sin(df / 2) * Math.sin(df / 2) + Math.cos(f1) * Math.cos(f2) * Math.sin(dl / 2) * Math.sin(dl / 2); return 2 * RT * Math.asin(Math.sqrt(h)); }
  function comp(cs) { var s = 0; for (var i = 1; i < cs.length; i++) s += dist(cs[i - 1], cs[i]); return s; }
  function area(ring) { if (ring.length < 3) return 0; var k = Math.cos(ring[0][1] * Math.PI / 180), s = 0; for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) { var xi = ring[i][0] * k, xj = ring[j][0] * k; s += (xj + xi) * (ring[j][1] - ring[i][1]); } return Math.abs(s / 2) * Math.pow(Math.PI / 180 * RT, 2); }
  function nf(v, c) { return Number(v).toLocaleString(en() ? "en-GB" : "pt-PT", { maximumFractionDigits: c }); }
  function txtComp(m) { return m >= 1000 ? nf(m / 1000, 2) + " km" : nf(m, 0) + " m"; }
  function txtArea(a) { return a >= 10000 ? nf(a / 10000, 2) + " ha" : nf(a, 0) + " m²"; }
  function medida(g) {
    if (!g) return "";
    if (g.type === "LineString") return txtComp(comp(g.coordinates));
    if (g.type === "Polygon") return txtArea(area(g.coordinates[0])) + " · " + txtComp(comp(g.coordinates[0]));
    if (g.type === "Point") return g.coordinates[1].toFixed(5) + ", " + g.coordinates[0].toFixed(5);
    return "";
  }

  // ---------- desenhos antigos → desenho leve ----------
  var IC_TIPO = { agua: "gota", veg: "arvore", agric: "arvore", edif: "casa", acessos: "bandeira", lim: "bandeira" };
  function converter(f) {
    var P = f.properties = f.properties || {};
    if (P.lv || P.tipo === "campo") return false;
    var g = f.geometry && f.geometry.type;
    P.nome = P.nome || P.sub || P.tn || (g === "Point" ? t("Ponto", "Point") : g === "LineString" ? t("Linha", "Line") : t("Área", "Area"));
    P.pasta = P.pasta || P.tn || PASTA0;
    P.cor = P.cor || CORES[0];
    if (g === "Point") P.ic = P.ic || IC_TIPO[P.tipo] || "alfinete";
    else if (!P.est) P.est = P.tipo === "lim" || /faixa|limite|vedação/i.test(P.sub || "") ? "tracejado" : g === "Polygon" && (P.op != null && P.op < 0.15) ? "contorno" : "cheio";
    if (!P.t) P.t = Date.now() + Math.floor(Math.random() * 1000);
    P.lv = 1;
    return true;
  }
  var convertido = false;
  function converterTudo() {
    var F = FC(); if (!F) return false;
    if (!convertido) {
      convertido = true;
      try { if (!W.localStorage.getItem(CHAVE + "_antes_leve") && F.features.some(function (f) { return f.properties && !f.properties.lv && f.properties.tipo !== "campo"; })) W.localStorage.setItem(CHAVE + "_antes_leve", JSON.stringify(F)); } catch (e) {}
    }
    var mud = false; F.features.forEach(function (f) { if (converter(f)) mud = true; });
    if (mud) guardar();
    return mud;
  }
  function guardar() {
    var F = FC(); if (!F) return;
    try { W.localStorage.setItem(CHAVE, JSON.stringify(F)); } catch (e) { aviso(t("O desenho é grande demais para guardar neste navegador; exporte-o.", "The drawing is too large to keep in this browser; export it.")); }
    pintar(); lista();
  }

  // ---------- mapa ----------
  var TMP = { type: "FeatureCollection", features: [] }, assinatura = "";
  function imagem(M, id) {
    var p = id.split("|"), ic = p[1], cor = p[2] || "#94BE39"; if (!ICONES[ic]) return;
    var S = 64, c = D.createElement("canvas"); c.width = S; c.height = S; var x = c.getContext("2d");
    x.beginPath(); x.arc(S / 2, S / 2, S / 2 - 4, 0, Math.PI * 2); x.fillStyle = cor; x.fill(); x.lineWidth = 4; x.strokeStyle = "#11160d"; x.stroke();
    var m = /d="([^"]+)"/.exec(ICONES[ic]), cx = /<circle cx="(\d+)" cy="(\d+)" r="(\d+)"/.exec(ICONES[ic]);
    x.save(); x.translate(S * 0.22, S * 0.22); x.scale(S * 0.56 / 24, S * 0.56 / 24); x.fillStyle = claro(cor) ? "#11160d" : "#ffffff";
    if (m) x.fill(new Path2D(m[1])); else if (cx) { x.beginPath(); x.arc(+cx[1], +cx[2], +cx[3], 0, Math.PI * 2); x.fill(); }
    x.restore();
    try { M.addImage(id, x.getImageData(0, 0, S, S), { pixelRatio: 2 }); } catch (e) {}
  }
  function claro(h) { var n = parseInt(String(h).slice(1), 16); if (!isFinite(n)) return false; return ((n >> 16 & 255) * 299 + (n >> 8 & 255) * 587 + (n & 255) * 114) / 1000 > 170; }
  var noCampo = ["==", ["get", "tipo"], "campo"];
  function camadas() {
    var M = mapa(), F = FC(); if (!M || !F || !M.getStyle) return false;
    try { M.getStyle(); } catch (e) { return false; }
    // as camadas do motor ficam só com as fichas de campo (abrem a ficha pelo motor)
    ["ipr-dz-f", "ipr-dz-l", "ipr-dz-p", "ipr-dz-t"].forEach(function (id) {
      if (!M.getLayer(id)) return;
      var f = M.getFilter(id); if (JSON.stringify(f || "").indexOf('"campo"') >= 0) return;
      try { M.setFilter(id, f ? ["all", f, noCampo] : noCampo); } catch (e) {}
    });
    if (M.getSource("ipr-lv")) return true;
    if (!M.__lvImg) { M.__lvImg = 1; M.on("styleimagemissing", function (e) { if (e && /^lv\|/.test(e.id)) imagem(M, e.id); }); }
    var so = ["!=", ["get", "tipo"], "campo"];
    function camada(l) { try { M.addLayer(l); } catch (e) {} }
    M.addSource("ipr-lv", { type: "geojson", data: F });
    M.addSource("ipr-lv-tmp", { type: "geojson", data: TMP });
    camada({ id: "ipr-lv-f", type: "fill", source: "ipr-lv", filter: ["all", so, ["==", ["geometry-type"], "Polygon"], ["==", ["coalesce", ["get", "est"], "cheio"], "cheio"]], paint: { "fill-color": ["coalesce", ["get", "cor"], "#94BE39"], "fill-opacity": ["coalesce", ["get", "op"], 0.28] } });
    camada({ id: "ipr-lv-fc", type: "fill", source: "ipr-lv", filter: ["all", so, ["==", ["geometry-type"], "Polygon"], ["!=", ["coalesce", ["get", "est"], "cheio"], "cheio"]], paint: { "fill-color": "#000", "fill-opacity": 0.01 } });
    camada({ id: "ipr-lv-l", type: "line", source: "ipr-lv", filter: ["all", so, ["!=", ["geometry-type"], "Point"], ["!=", ["get", "est"], "tracejado"]], layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": ["coalesce", ["get", "cor"], "#94BE39"], "line-width": ["case", ["==", ["get", "est"], "contorno"], 3, 2.6] } });
    camada({ id: "ipr-lv-ld", type: "line", source: "ipr-lv", filter: ["all", so, ["!=", ["geometry-type"], "Point"], ["==", ["get", "est"], "tracejado"]], paint: { "line-color": ["coalesce", ["get", "cor"], "#94BE39"], "line-width": 2.6, "line-dasharray": [2.2, 1.6] } });
    camada({ id: "ipr-lv-sel", type: "line", source: "ipr-lv", filter: ["==", ["get", "t"], -1], paint: { "line-color": "#ffffff", "line-width": 5, "line-opacity": 0.55 } });
    camada({ id: "ipr-lv-p", type: "symbol", source: "ipr-lv", filter: ["all", so, ["==", ["geometry-type"], "Point"]], layout: { "icon-image": ["concat", "lv|", ["coalesce", ["get", "ic"], "alfinete"], "|", ["coalesce", ["get", "cor"], "#94BE39"]], "icon-size": 1, "icon-allow-overlap": true, "icon-ignore-placement": true } });
    var txt = { "text-color": "#f2f0e6", "text-halo-color": "#11160d", "text-halo-width": 1.3 };
    camada({ id: "ipr-lv-np", type: "symbol", source: "ipr-lv", minzoom: 13, filter: ["all", so, ["==", ["geometry-type"], "Point"]], layout: { "text-field": ["coalesce", ["get", "nome"], ""], "text-size": 11.5, "text-offset": [0, 1.3], "text-anchor": "top", "text-optional": true } , paint: txt });
    camada({ id: "ipr-lv-nl", type: "symbol", source: "ipr-lv", minzoom: 14, filter: ["all", so, ["==", ["geometry-type"], "LineString"]], layout: { "text-field": ["coalesce", ["get", "nome"], ""], "text-size": 11.5, "symbol-placement": "line", "text-optional": true }, paint: txt });
    camada({ id: "ipr-lv-ng", type: "symbol", source: "ipr-lv", minzoom: 14, filter: ["all", so, ["==", ["geometry-type"], "Polygon"]], layout: { "text-field": ["coalesce", ["get", "nome"], ""], "text-size": 11.5, "text-optional": true }, paint: txt });
    camada({ id: "ipr-lv-tl", type: "line", source: "ipr-lv-tmp", paint: { "line-color": ["coalesce", ["get", "cor"], "#94BE39"], "line-width": 2.4, "line-dasharray": [1.5, 1] } });
    camada({ id: "ipr-lv-tp", type: "circle", source: "ipr-lv-tmp", filter: ["==", ["geometry-type"], "Point"], paint: { "circle-color": "#ffffff", "circle-radius": 4, "circle-stroke-color": "#11160d", "circle-stroke-width": 1.5 } });
    ["ipr-lv-f", "ipr-lv-fc", "ipr-lv-l", "ipr-lv-ld", "ipr-lv-p"].forEach(function (l) {
      M.on("click", l, function (e) { if (armado || !modoD()) return; var f = e.features && e.features[0]; if (f) { escolher(f.properties.t, true); } });
      M.on("mouseenter", l, function () { if (!armado && modoD()) M.getCanvas().style.cursor = "pointer"; });
      M.on("mouseleave", l, function () { if (!armado) M.getCanvas().style.cursor = ""; });
    });
    return true;
  }
  function pintar() {
    var M = mapa(), F = FC(); if (!M || !F) return;
    var s = M.getSource("ipr-lv"); if (s) s.setData(F);
    var s2 = M.getSource("ipr-dz"); if (s2) s2.setData(F);
    var tm = M.getSource("ipr-lv-tmp"); if (tm) tm.setData(TMP);
    assinatura = assin(F);
    if (M.getLayer("ipr-lv-sel")) M.setFilter("ipr-lv-sel", ["==", ["get", "t"], sel == null ? -1 : sel]);
  }
  function assin(F) { var n = F.features.length, u = n ? F.features[n - 1] : null; return n + ":" + (u && u.properties ? u.properties.t : ""); }

  // ---------- estado ----------
  var cfg = { forma: "l", cor: CORES[0], est: "cheio", ic: "alfinete", pasta: PASTA0 };
  try { var c0 = JSON.parse(W.localStorage.getItem("ipr_dleve_cfg") || "null"); if (c0) for (var k in c0) if (k in cfg) cfg[k] = c0[k]; } catch (e) {}
  function guardarCfg() { try { W.localStorage.setItem("ipr_dleve_cfg", JSON.stringify(cfg)); } catch (e) {} }
  var armado = null, sel = null, editar = null, apagarConf = null, abertas = {};
  function pastasExtra() { try { return JSON.parse(W.localStorage.getItem(K_PASTAS) || "[]") || []; } catch (e) { return []; } }
  function guardarPastas(l) { try { W.localStorage.setItem(K_PASTAS, JSON.stringify(l)); } catch (e) {} }
  function pastas() {
    var F = FC(), v = {}, out = [];
    pastasExtra().concat([PASTA0]).forEach(function (p) { if (!v[p]) { v[p] = 1; out.push(p); } });
    (F ? F.features : []).forEach(function (f) { var p = f.properties && f.properties.pasta; if (p && !v[p] && f.properties.tipo !== "campo") { v[p] = 1; out.push(p); } });
    return out;
  }
  function porT(tt) { var F = FC(); return F ? F.features.filter(function (f) { return f.properties && String(f.properties.t) === String(tt); })[0] : null; }

  // ---------- modo ----------
  function modo() {
    var acc = $("ipr-modos-acc"); if (!acc) return "";
    return String(R.getAttribute("data-ipr-modo") || "");
  }
  function modoD() { return modo() === "desenhar" && pc(); }

  // ---------- desenhar no mapa ----------
  function armar(forma) {
    desarmar();
    var M = mapa(); if (!M) return;
    cfg.forma = forma; guardarCfg();
    armado = { forma: forma, v: [] };
    M.getCanvas().style.cursor = "crosshair";
    try { M.doubleClickZoom.disable(); } catch (e) {}
    R.classList.add("ipr-lv-arm");
    render();
  }
  function desarmar() {
    var M = mapa(); armado = null; TMP.features = [];
    R.classList.remove("ipr-lv-arm");
    if (M) { try { M.doubleClickZoom.enable(); } catch (e) {} M.getCanvas().style.cursor = ""; var s = M.getSource("ipr-lv-tmp"); if (s) s.setData(TMP); }
  }
  function previa(cur) {
    var a = armado, M = mapa(); if (!a || !M) return;
    var cs = a.v.slice(); if (cur) cs.push(cur);
    TMP.features = [];
    if (cs.length > 1) TMP.features.push({ type: "Feature", geometry: { type: "LineString", coordinates: a.forma === "g" && cs.length > 2 ? cs.concat([cs[0]]) : cs }, properties: { cor: cfg.cor } });
    a.v.forEach(function (q) { TMP.features.push({ type: "Feature", geometry: { type: "Point", coordinates: q }, properties: {} }); });
    var s = M.getSource("ipr-lv-tmp"); if (s) s.setData(TMP);
    var m = $("ipr-lv-med"); if (m) m.textContent = a.forma === "g" && cs.length > 2 ? txtArea(area(cs)) + " · " + txtComp(comp(cs.concat([cs[0]]))) : cs.length > 1 ? txtComp(comp(cs)) : (a.forma === "p" ? t("Clique no mapa para pôr o ponto.", "Click on the map to place the point.") : t("Clique em cada vértice; duplo clique ou Enter acaba.", "Click each vertex; double click or Enter finishes."));
  }
  function acabar() {
    var a = armado; if (!a) return;
    var v = a.v, g;
    if (a.forma === "p") { if (!v.length) return; g = { type: "Point", coordinates: v[0] }; }
    else if (a.forma === "l") { if (v.length < 2) { aviso(t("Uma linha precisa de dois pontos.", "A line needs two points.")); return; } g = { type: "LineString", coordinates: v }; }
    else { if (v.length < 3) { aviso(t("Uma área precisa de três pontos.", "An area needs three points.")); return; } g = { type: "Polygon", coordinates: [v.concat([v[0]])] }; }
    var F = FC(); if (!F) return;
    var n = F.features.filter(function (f) { return f.geometry && f.geometry.type === g.type && f.properties && f.properties.lv; }).length + 1;
    var P = { lv: 1, nome: ({ Point: t("Ponto", "Point"), LineString: t("Linha", "Line"), Polygon: t("Área", "Area") })[g.type] + " " + n, pasta: cfg.pasta, cor: cfg.cor, t: Date.now() };
    if (g.type === "Point") P.ic = cfg.ic; else P.est = cfg.est;
    var forma = a.forma;
    desarmar();
    F.features.push({ type: "Feature", geometry: g, properties: P });
    sel = P.t; editar = P.t; abertas[P.pasta] = true;
    guardar(); render();
    var i = $("ipr-lv-nome-" + P.t); if (i) { i.focus(); i.select(); }
    cfg.forma = forma;
  }
  var ligadoMapa = false;
  function ligarMapa() {
    var M = mapa(); if (!M || ligadoMapa) return; ligadoMapa = true;
    M.on("click", function (e) { if (!armado) return; armado.v.push([e.lngLat.lng, e.lngLat.lat]); if (armado.forma === "p") acabar(); else previa(null); });
    M.on("dblclick", function (e) { if (!armado) return; if (e.preventDefault) e.preventDefault(); if (armado.v.length > 1) armado.v.pop(); acabar(); });
    M.on("mousemove", function (e) { if (armado && armado.v.length) previa([e.lngLat.lng, e.lngLat.lat]); });
    M.on("style.load", function () { setTimeout(function () { camadas(); pintar(); }, 400); });
    D.addEventListener("keydown", function (e) {
      if (!armado) return;
      var tg = e.target && e.target.tagName; if (/INPUT|TEXTAREA|SELECT/.test(tg || "")) return;
      if (e.key === "Escape") { desarmar(); render(); }
      else if (e.key === "Enter") acabar();
      else if (e.key === "Backspace" && armado.v.length) { e.preventDefault(); armado.v.pop(); previa(null); }
    });
  }
  function enquadrar(f) {
    var M = mapa(); if (!M || !f || !f.geometry) return;
    var cs = f.geometry.type === "Point" ? [f.geometry.coordinates] : f.geometry.type === "LineString" ? f.geometry.coordinates : f.geometry.coordinates[0];
    if (cs.length === 1) { M.easeTo({ center: cs[0], zoom: Math.max(M.getZoom(), 16) }); return; }
    var x0 = 180, y0 = 90, x1 = -180, y1 = -90; cs.forEach(function (c) { x0 = Math.min(x0, c[0]); y0 = Math.min(y0, c[1]); x1 = Math.max(x1, c[0]); y1 = Math.max(y1, c[1]); });
    M.fitBounds([[x0, y0], [x1, y1]], { padding: { top: 90, bottom: 60, left: 380, right: 380 }, maxZoom: 17, duration: 600 });
  }
  function escolher(tt, doMapa) {
    sel = tt; var f = porT(tt); if (f) { abertas[f.properties.pasta || PASTA0] = true; if (!doMapa) enquadrar(f); }
    editar = doMapa ? tt : editar; pintar(); render();
    var li = $("ipr-lv-i-" + tt); if (li && li.scrollIntoView) li.scrollIntoView({ block: "nearest" });
  }

  // ---------- exportar ----------
  function baixar(txt, tipo, nome) {
    var b = new Blob([txt], { type: tipo }), a = D.createElement("a");
    a.href = URL.createObjectURL(b); a.download = nome; D.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  function hoje() { return new Date().toISOString().slice(0, 10); }
  function exportarGeo() { var F = FC(); if (!F || !F.features.length) { aviso(t("Ainda não há desenhos.", "There are no drawings yet.")); return; } baixar(JSON.stringify(F), "application/geo+json", "IPR-Atlas-desenho-" + hoje() + ".geojson"); }
  function kmlCor(h, a) { h = String(h || "#94BE39").replace("#", ""); if (h.length !== 6) h = "94BE39"; return a + h.slice(4, 6) + h.slice(2, 4) + h.slice(0, 2); }
  function exportarKml() {
    var F = FC(); if (!F || !F.features.length) { aviso(t("Ainda não há desenhos.", "There are no drawings yet.")); return; }
    var cs = function (l) { return l.map(function (c) { return c[0] + "," + c[1] + ",0"; }).join(" "); };
    var porP = {}; F.features.forEach(function (f) { var p = (f.properties && f.properties.pasta) || PASTA0; (porP[p] = porP[p] || []).push(f); });
    var x = '<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>IPR Atlas · ' + hoje() + "</name>";
    Object.keys(porP).forEach(function (p) {
      x += "<Folder><name>" + esc(p) + "</name>";
      porP[p].forEach(function (f) {
        var P = f.properties || {}, g = f.geometry; if (!g) return;
        var est = P.est || "cheio", geo;
        if (g.type === "Point") geo = "<Point><coordinates>" + cs([g.coordinates]) + "</coordinates></Point>";
        else if (g.type === "LineString") geo = "<LineString><tessellate>1</tessellate><coordinates>" + cs(g.coordinates) + "</coordinates></LineString>";
        else if (g.type === "Polygon") geo = "<Polygon><outerBoundaryIs><LinearRing><coordinates>" + cs(g.coordinates[0]) + "</coordinates></LinearRing></outerBoundaryIs></Polygon>";
        else return;
        x += "<Placemark><name>" + esc(P.nome || P.sub || "") + "</name><Style><IconStyle><color>" + kmlCor(P.cor, "ff") + "</color></IconStyle><LineStyle><color>" + kmlCor(P.cor, "ff") + "</color><width>2.5</width></LineStyle><PolyStyle><color>" + kmlCor(P.cor, est === "cheio" ? "55" : "00") + "</color></PolyStyle></Style>" + geo + "</Placemark>";
      });
      x += "</Folder>";
    });
    baixar(x + "</Document></kml>", "application/vnd.google-earth.kml+xml", "IPR-Atlas-desenho-" + hoje() + ".kml");
  }

  // ---------- interface ----------
  var CSS =
    "html.ipr-lv-d #ipr-dp,html.ipr-lv-d #ipr-trb{display:none!important}" +
    "html.ipr-lv-on #ipr-modos-acc{visibility:hidden!important;pointer-events:none!important}" +
    "html.ipr-lv-d .iprv-pop,html.ipr-lv-d .ipr-pedcart-pop,html.ipr-lv-d .ipe-pop{display:none!important}" +
    "html.ipr-lv-a #ipr-trb button[data-n='keyline'],html.ipr-lv-a #ipr-trb button[data-n='declive'],html.ipr-lv-a #ipr-trb button[data-n='vista'],html.ipr-lv-a #ipr-trb button[data-n='antes']{display:none!important}" +
    "html.ipr-lv-r #ipr-trb button[data-r]{display:none!important}" +
    "#ipr-trb .lv-x{display:none}html.ipr-lv-a #ipr-trb .lv-x.lv-a,html.ipr-lv-r #ipr-trb .lv-x.lv-r{display:inline-flex}" +
    "#ipr-lv{position:fixed;z-index:2147480055;width:316px;max-height:calc(100vh - 110px);display:none;flex-direction:column;border-radius:16px;background:rgba(13,17,11,.9);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,.1);box-shadow:0 18px 40px -10px rgba(0,0,0,.6);color:#e6e4d9;font:13px/1.45 Inter,Geist,system-ui,sans-serif}" +
    "html.ipr-lv-d #ipr-lv{display:flex}" +
    "#ipr-lv .hd{display:flex;align-items:center;justify-content:space-between;padding:12px 14px 4px}#ipr-lv .hd b{font:600 15px Outfit,Inter,system-ui,sans-serif;letter-spacing:-.01em}" +
    "#ipr-lv .hd button{width:26px;height:26px;border-radius:50%;border:0;background:rgba(255,255,255,.06);color:#e6e4d9;cursor:pointer;font-size:15px;line-height:1}" +
    "#ipr-lv .fm{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:8px 14px 4px}" +
    "#ipr-lv .fm button{display:flex;flex-direction:column;align-items:center;gap:5px;padding:9px 4px 8px;border-radius:12px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#e6e4d9;font:600 12px Inter,system-ui,sans-serif;cursor:pointer}" +
    "#ipr-lv .fm button svg{width:24px;height:24px;fill:currentColor;color:#94BE39}" +
    "#ipr-lv .fm button:hover{background:rgba(255,255,255,.08)}#ipr-lv .fm button.on{background:#94BE39;color:#11160d;border-color:#94BE39}#ipr-lv .fm button.on svg{color:#11160d}" +
    "#ipr-lv .lb{font:500 10px 'IBM Plex Mono','Geist Mono',ui-monospace,monospace;letter-spacing:.1em;text-transform:uppercase;color:#8d907f;margin:8px 0 5px}" +
    "#ipr-lv .sec{padding:0 14px}" +
    "#ipr-lv .cs{display:flex;flex-wrap:wrap;gap:6px;align-items:center}" +
    "#ipr-lv .cs .c{width:22px;height:22px;border-radius:50%;border:2px solid rgba(0,0,0,.4);cursor:pointer;padding:0}#ipr-lv .cs .c.on{box-shadow:0 0 0 2px #f2f0e6}" +
    "#ipr-lv .cs input[type=color]{width:26px;height:24px;border:0;padding:0;background:none;cursor:pointer}" +
    "#ipr-lv .ch{display:flex;flex-wrap:wrap;gap:5px}#ipr-lv .ch button{height:28px;padding:0 11px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:none;color:#cfcdc1;font:500 12px Inter,system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center;gap:6px}" +
    "#ipr-lv .ch button.on{background:rgba(236,234,224,.94);color:#11160d;border-color:transparent}" +
    "#ipr-lv .ch button i{display:inline-block;width:18px;height:0;border-top:3px solid currentColor}#ipr-lv .ch button i.tr{border-top-style:dashed}#ipr-lv .ch button i.ch2{height:9px;border:2px solid currentColor;background:currentColor;opacity:.8}#ipr-lv .ch button i.ct{height:9px;border:2px solid currentColor}" +
    "#ipr-lv .ch button svg{width:16px;height:16px;fill:currentColor}" +
    "#ipr-lv .arm{margin:10px 14px 0;padding:9px 11px;border-radius:10px;background:rgba(148,190,57,.12);border:1px solid rgba(148,190,57,.35)}#ipr-lv .arm p{margin:0 0 7px;font:500 12px 'IBM Plex Mono',ui-monospace,monospace;color:#dfeab8}" +
    "#ipr-lv .bt{display:flex;gap:6px;flex-wrap:wrap}#ipr-lv .bt button{height:30px;padding:0 13px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:none;color:#e6e4d9;font:500 12.5px Inter,system-ui,sans-serif;cursor:pointer}#ipr-lv .bt button.p{background:#94BE39;color:#11160d;border:0;font-weight:600}#ipr-lv .bt button.r{border-color:rgba(229,72,77,.5);color:#f2a5a7}" +
    "#ipr-lv .ls{margin-top:10px;border-top:1px solid rgba(255,255,255,.08);overflow:auto;flex:1 1 auto;min-height:60px;padding:4px 8px 8px}" +
    "#ipr-lv .ph{display:flex;align-items:center;gap:6px;padding:7px 6px 4px;cursor:pointer;color:#cfcdc1;font:600 12.5px Inter,system-ui,sans-serif}#ipr-lv .ph .s{flex:0 0 auto;width:10px;color:#8d907f;font-size:10px}#ipr-lv .ph .n{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ipr-lv .ph .q{color:#8d907f;font-weight:500}" +
    "#ipr-lv .ph .k{border:0;background:none;color:#8d907f;cursor:pointer;font:500 11px Inter,system-ui,sans-serif;padding:2px 4px;border-radius:6px}#ipr-lv .ph .k:hover{color:#f2f0e6;background:rgba(255,255,255,.06)}" +
    "#ipr-lv .it{display:flex;align-items:center;gap:8px;padding:5px 6px 5px 22px;border-radius:8px;cursor:pointer}#ipr-lv .it:hover{background:rgba(255,255,255,.05)}#ipr-lv .it.on{background:rgba(148,190,57,.14)}" +
    "#ipr-lv .it .sw{flex:0 0 auto;width:14px;height:14px;border-radius:4px}#ipr-lv .it .sw.p{border-radius:50%}#ipr-lv .it .sw.l{height:4px;border-radius:2px}" +
    "#ipr-lv .it .nm{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ipr-lv .it .md{color:#8d907f;font:11px 'IBM Plex Mono',ui-monospace,monospace;white-space:nowrap}" +
    "#ipr-lv .it .e{border:0;background:none;color:#8d907f;cursor:pointer;width:22px;height:22px;border-radius:6px;font-size:15px;line-height:1}#ipr-lv .it .e:hover{color:#f2f0e6;background:rgba(255,255,255,.08)}" +
    "#ipr-lv .ed{margin:2px 4px 8px 22px;padding:9px 10px;border-radius:10px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08)}" +
    "#ipr-lv .ed input[type=text],#ipr-lv .ed select,#ipr-lv .np input{width:100%;box-sizing:border-box;font:13px Inter,system-ui,sans-serif;color:#e6e4d9;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:6px 8px}" +
    "#ipr-lv .ed select option{background:#1b2014}" +
    "#ipr-lv .vz{color:#8d907f;font-size:12px;padding:8px 6px 4px 22px}" +
    "#ipr-lv .ft{display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:10px 14px 12px;border-top:1px solid rgba(255,255,255,.08)}#ipr-lv .ft button{height:28px;padding:0 11px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:none;color:#cfcdc1;font:500 12px Inter,system-ui,sans-serif;cursor:pointer}#ipr-lv .ft button:hover{color:#fff;border-color:rgba(255,255,255,.3)}" +
    "#ipr-lv .ft .sp{flex:1}" +
    "#ipr-lv .ter{display:flex;gap:5px;flex-wrap:wrap;padding:2px 14px 0}#ipr-lv .ter button{height:26px;padding:0 10px;border-radius:999px;border:1px dashed rgba(255,255,255,.2);background:none;color:#b9b8ac;font:500 11.5px Inter,system-ui,sans-serif;cursor:pointer}" +
    "#ipr-lv-av{position:fixed;z-index:2147480060;left:50%;bottom:64px;transform:translateX(-50%);padding:7px 14px;border-radius:999px;background:rgba(13,17,11,.9);color:#e6e4d9;font:500 12.5px Inter,system-ui,sans-serif;border:1px solid rgba(255,255,255,.12);display:none}" +
    "html.ipr-lv-arm .iprv-pop,html.ipr-lv-arm .ipr-pedcart-pop,html.ipr-lv-arm .ipe-pop,html.ipr-lv-arm .maplibregl-popup{display:none!important}";

  function aviso(txt) { var a = $("ipr-lv-av"); if (!a) return; a.textContent = txt; a.style.display = "block"; clearTimeout(aviso.t); aviso.t = setTimeout(function () { a.style.display = "none"; }, 4000); }
  function svg(p) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + "</svg>"; }
  function ui() {
    if ($("ipr-lv")) return;
    var s = D.createElement("style"); s.id = "ipr-lv-css"; s.textContent = CSS; D.head.appendChild(s);
    var p = D.createElement("div"); p.id = "ipr-lv"; p.setAttribute("role", "dialog"); p.setAttribute("aria-label", t("Desenhar", "Draw")); D.body.appendChild(p);
    var a = D.createElement("div"); a.id = "ipr-lv-av"; D.body.appendChild(a);
    p.addEventListener("click", clique);
    p.addEventListener("input", entrada);
    p.addEventListener("change", entrada);
    p.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.tagName === "INPUT" && e.target.type === "text") { e.preventDefault(); e.target.blur(); if (e.target.getAttribute("data-np") != null) novaPasta(e.target.value); } });
    ["mousedown", "pointerdown", "wheel", "dblclick"].forEach(function (v) { p.addEventListener(v, function (e) { e.stopPropagation(); }); });
  }
  function terreno() { var dp = $("ipr-dp"); return dp ? [].slice.call(dp.querySelectorAll("button[data-ter]")) : []; }
  function render() {
    var p = $("ipr-lv"); if (!p) return;
    var h = '<div class="hd"><b>' + esc(t("Desenhar", "Draw")) + '</b><button type="button" data-a="fechar" title="' + esc(t("Fechar", "Close")) + '">×</button></div>';
    var ter = terreno();
    if (ter.length) h += '<div class="ter">' + ter.map(function (b, i) { return '<button type="button" data-ter="' + i + '">' + esc(b.textContent.trim()) + "</button>"; }).join("") + "</div>";
    h += '<div class="fm">' + FORMAS.map(function (f) { return '<button type="button" data-f="' + f[0] + '" class="' + (armado && armado.forma === f[0] ? "on" : "") + '">' + svg(f[2]) + esc(f[1]) + "</button>"; }).join("") + "</div>";
    h += '<div class="sec"><div class="lb">' + esc(t("Cor", "Colour")) + '</div><div class="cs">' + CORES.map(function (c) { return '<button type="button" class="c' + (c.toLowerCase() === String(cfg.cor).toLowerCase() ? " on" : "") + '" data-c="' + c + '" style="background:' + c + '" title="' + c + '"></button>'; }).join("") +
      '<input type="color" data-cc="1" value="' + esc(/^#[0-9a-f]{6}$/i.test(cfg.cor) ? cfg.cor : "#94be39") + '" title="' + esc(t("Outra cor", "Other colour")) + '"></div>';
    if ((armado ? armado.forma : cfg.forma) === "p") h += '<div class="lb">' + esc(t("Ícone", "Icon")) + '</div><div class="ch">' + Object.keys(ICONES).map(function (k) { return '<button type="button" data-ic="' + k + '" class="' + (cfg.ic === k ? "on" : "") + '" title="' + esc(NOME_IC[k]) + '">' + svg(ICONES[k]) + "</button>"; }).join("") + "</div>";
    else h += '<div class="lb">' + esc(t("Estilo", "Style")) + '</div><div class="ch">' + ESTILOS.map(function (e) { return '<button type="button" data-es="' + e[0] + '" class="' + (cfg.est === e[0] ? "on" : "") + '"><i class="' + ({ cheio: "ch2", contorno: "ct", tracejado: "tr" })[e[0]] + '"></i>' + esc(e[1]) + "</button>"; }).join("") + "</div>";
    h += '<div class="lb">' + esc(t("Guardar em", "Save in")) + '</div><select data-pa="1" style="width:100%;box-sizing:border-box;font:13px Inter,system-ui,sans-serif;color:#e6e4d9;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:6px 8px">' +
      pastas().map(function (x) { return "<option" + (x === cfg.pasta ? " selected" : "") + ' style="background:#1b2014">' + esc(x) + "</option>"; }).join("") + "</select></div>";
    if (armado) h += '<div class="arm"><p id="ipr-lv-med"></p><div class="bt">' + (armado.forma !== "p" ? '<button type="button" class="p" data-a="acabar">' + esc(t("Acabar", "Finish")) + '</button><button type="button" data-a="recuar">' + esc(t("Desfazer ponto", "Undo point")) + "</button>" : "") + '<button type="button" data-a="cancelar">' + esc(t("Cancelar", "Cancel")) + "</button></div></div>";
    h += '<div class="ls" id="ipr-lv-ls"></div>';
    h += '<div class="ft"><button type="button" data-a="pasta">' + esc(t("Nova pasta", "New folder")) + '</button><span class="sp"></span><button type="button" data-a="geojson">GeoJSON</button><button type="button" data-a="kml">KML</button></div>';
    p.innerHTML = h;
    lista(); previa(null); posicionar();
  }
  function lista() {
    var L = $("ipr-lv-ls"), F = FC(); if (!L) return;
    var fs = F ? F.features.filter(function (f) { return f.properties && f.properties.tipo !== "campo" && f.geometry; }) : [];
    var h = "";
    if (novaP) h += '<div class="np" style="padding:6px 6px 2px 22px"><input type="text" data-np="1" placeholder="' + esc(t("Nome da pasta", "Folder name")) + '"></div>';
    pastas().forEach(function (pa) {
      var its = fs.filter(function (f) { return (f.properties.pasta || PASTA0) === pa; });
      var ab = aberta(pa, its.length);
      h += '<div class="ph" data-ph="' + esc(pa) + '"><span class="s">' + (ab ? "▾" : "▸") + '</span><span class="n">' + esc(pa) + '</span><span class="q">' + its.length + "</span>" +
        '<button type="button" class="k" data-rp="' + esc(pa) + '">' + esc(t("Mudar nome", "Rename")) + "</button>" +
        (pa !== PASTA0 ? '<button type="button" class="k" data-dp="' + esc(pa) + '">' + esc(apagarConf === "p:" + pa ? t("Confirmar", "Confirm") : t("Apagar", "Delete")) + "</button>" : "") + "</div>";
      if (renomear === pa) h += '<div class="np" style="padding:2px 6px 4px 22px"><input type="text" data-rn="' + esc(pa) + '" value="' + esc(pa) + '"></div>';
      if (!ab) return;
      if (!its.length) h += '<div class="vz">' + esc(t("Vazia.", "Empty.")) + "</div>";
      its.slice().reverse().forEach(function (f) {
        var P = f.properties, g = f.geometry.type, cl = g === "Point" ? "p" : g === "LineString" ? "l" : "";
        var md = g === "LineString" ? txtComp(comp(f.geometry.coordinates)) : g === "Polygon" ? txtArea(area(f.geometry.coordinates[0])) : "";
        h += '<div class="it' + (String(sel) === String(P.t) ? " on" : "") + '" id="ipr-lv-i-' + P.t + '" data-it="' + P.t + '"><span class="sw ' + cl + '" style="background:' + esc(P.cor || "#94BE39") + '"></span><span class="nm">' + esc(P.nome || P.sub || "") + '</span><span class="md">' + md + '</span><button type="button" class="e" data-ed="' + P.t + '" title="' + esc(t("Editar", "Edit")) + '">⋯</button></div>';
        if (String(editar) === String(P.t)) {
          h += '<div class="ed" data-edt="' + P.t + '"><input type="text" id="ipr-lv-nome-' + P.t + '" data-k="nome" value="' + esc(P.nome || "") + '">' +
            '<div class="lb">' + esc(t("Pasta", "Folder")) + '</div><select data-k="pasta">' + pastas().map(function (x) { return "<option" + (x === (P.pasta || PASTA0) ? " selected" : "") + ">" + esc(x) + "</option>"; }).join("") + "</select>" +
            '<div class="lb">' + esc(t("Cor", "Colour")) + '</div><div class="cs">' + CORES.map(function (c) { return '<button type="button" class="c' + (c.toLowerCase() === String(P.cor).toLowerCase() ? " on" : "") + '" data-ec="' + c + '" style="background:' + c + '"></button>'; }).join("") + '<input type="color" data-k="cor" value="' + esc(/^#[0-9a-f]{6}$/i.test(P.cor) ? P.cor : "#94be39") + '"></div>' +
            (g === "Point" ? '<div class="lb">' + esc(t("Ícone", "Icon")) + '</div><div class="ch">' + Object.keys(ICONES).map(function (k) { return '<button type="button" data-eic="' + k + '" class="' + ((P.ic || "alfinete") === k ? "on" : "") + '" title="' + esc(NOME_IC[k]) + '">' + svg(ICONES[k]) + "</button>"; }).join("") + "</div>"
              : '<div class="lb">' + esc(t("Estilo", "Style")) + '</div><div class="ch">' + ESTILOS.map(function (e) { return '<button type="button" data-ees="' + e[0] + '" class="' + ((P.est || "cheio") === e[0] ? "on" : "") + '"><i class="' + ({ cheio: "ch2", contorno: "ct", tracejado: "tr" })[e[0]] + '"></i>' + esc(e[1]) + "</button>"; }).join("") + "</div>") +
            '<div class="lb">' + esc(t("Medida", "Measure")) + '</div><div style="font:12px \'IBM Plex Mono\',ui-monospace,monospace;color:#cfcdc1">' + esc(medida(f.geometry)) + "</div>" +
            '<div class="bt" style="margin-top:9px"><button type="button" data-zm="' + P.t + '">' + esc(t("Ver no mapa", "Show on map")) + '</button><button type="button" class="r" data-del="' + P.t + '">' + esc(apagarConf === "f:" + P.t ? t("Confirmar apagar", "Confirm delete") : t("Apagar", "Delete")) + '</button><button type="button" data-ok="1">' + esc(t("Feito", "Done")) + "</button></div></div>";
        }
      });
    });
    if (!fs.length && !novaP) h += '<div class="vz" style="padding-left:6px">' + esc(t("Escolha Ponto, Linha ou Área e clique no mapa.", "Choose Point, Line or Area and click on the map.")) + "</div>";
    L.innerHTML = h;
  }
  var novaP = false, renomear = null;
  function aberta(pa, n) { if (abertas[pa] === undefined) { if (n === undefined) { var F = FC(); n = F ? F.features.filter(function (f) { return f.properties && (f.properties.pasta || PASTA0) === pa; }).length : 0; } return n < 12; } return !!abertas[pa]; }
  function novaPasta(n) {
    n = String(n || "").trim(); novaP = false;
    if (n) { var l = pastasExtra(); if (l.indexOf(n) < 0) l.push(n); guardarPastas(l); cfg.pasta = n; guardarCfg(); abertas[n] = true; }
    render();
  }
  function mudarNomePasta(de, para) {
    para = String(para || "").trim(); renomear = null;
    if (para && para !== de) {
      var F = FC(); if (F) F.features.forEach(function (f) { if (f.properties && (f.properties.pasta || PASTA0) === de && f.properties.tipo !== "campo") f.properties.pasta = para; });
      var l = pastasExtra().map(function (x) { return x === de ? para : x; }); if (l.indexOf(para) < 0) l.push(para); guardarPastas(l);
      if (cfg.pasta === de) { cfg.pasta = para; guardarCfg(); }
      guardar();
    }
    render();
  }
  function clique(e) {
    var b = e.target.closest("button"), F = FC();
    var ph = !b && e.target.closest("[data-ph]");
    if (ph) { var pa = ph.getAttribute("data-ph"); abertas[pa] = !aberta(pa); lista(); return; }
    var it = !b && e.target.closest("[data-it]");
    if (it) { escolher(it.getAttribute("data-it"), false); return; }
    if (!b) return;
    var g = function (k) { return b.getAttribute(k); };
    if (g("data-ter") != null) { var tb = terreno()[+g("data-ter")]; if (tb) tb.click(); return; }
    if (g("data-f")) { if (armado && armado.forma === g("data-f")) { desarmar(); render(); } else armar(g("data-f")); return; }
    if (g("data-c")) { cfg.cor = g("data-c"); guardarCfg(); render(); return; }
    if (g("data-ic")) { cfg.ic = g("data-ic"); guardarCfg(); render(); return; }
    if (g("data-es")) { cfg.est = g("data-es"); guardarCfg(); render(); return; }
    if (g("data-ed")) { editar = String(editar) === g("data-ed") ? null : g("data-ed"); sel = g("data-ed"); apagarConf = null; pintar(); lista(); return; }
    if (g("data-zm")) { enquadrar(porT(g("data-zm"))); return; }
    if (g("data-ok")) { editar = null; apagarConf = null; lista(); return; }
    if (g("data-del")) {
      var k = "f:" + g("data-del");
      if (apagarConf !== k) { apagarConf = k; lista(); return; }
      if (F) { F.features = F.features.filter(function (f) { return String(f.properties && f.properties.t) !== g("data-del"); }); }
      apagarConf = null; editar = null; sel = null; guardar(); aviso(t("Apagado.", "Deleted.")); return;
    }
    var ed = b.closest("[data-edt]");
    if (ed) {
      var f = porT(ed.getAttribute("data-edt")); if (!f) return;
      if (g("data-ec")) f.properties.cor = g("data-ec");
      else if (g("data-eic")) f.properties.ic = g("data-eic");
      else if (g("data-ees")) f.properties.est = g("data-ees");
      else return;
      guardar(); return;
    }
    if (g("data-rp")) { renomear = renomear === g("data-rp") ? null : g("data-rp"); lista(); var i = D.querySelector('#ipr-lv input[data-rn]'); if (i) { i.focus(); i.select(); } e.stopPropagation(); return; }
    if (g("data-dp")) {
      var pa2 = g("data-dp"), k2 = "p:" + pa2;
      if (apagarConf !== k2) { apagarConf = k2; lista(); e.stopPropagation(); return; }
      // apagar a pasta não apaga os desenhos: passam para «Os meus desenhos»
      if (F) F.features.forEach(function (f) { if (f.properties && f.properties.pasta === pa2 && f.properties.tipo !== "campo") f.properties.pasta = PASTA0; });
      guardarPastas(pastasExtra().filter(function (x) { return x !== pa2; }));
      if (cfg.pasta === pa2) { cfg.pasta = PASTA0; guardarCfg(); }
      apagarConf = null; guardar(); render(); e.stopPropagation(); return;
    }
    var a = g("data-a");
    if (a === "fechar") { desarmar(); var xb = D.querySelector("#ipr-modos-acc .x"); if (xb) xb.click(); return; }
    if (a === "acabar") { acabar(); return; }
    if (a === "recuar") { if (armado && armado.v.length) { armado.v.pop(); previa(null); } return; }
    if (a === "cancelar") { desarmar(); render(); return; }
    if (a === "pasta") { novaP = true; lista(); var ni = D.querySelector("#ipr-lv input[data-np]"); if (ni) ni.focus(); return; }
    if (a === "geojson") { exportarGeo(); return; }
    if (a === "kml") { exportarKml(); return; }
  }
  function entrada(e) {
    var x = e.target;
    if (x.getAttribute("data-cc") && e.type === "change") { cfg.cor = x.value; guardarCfg(); render(); return; }
    if (x.getAttribute("data-pa") && e.type === "change") { cfg.pasta = x.value; guardarCfg(); return; }
    if (x.getAttribute("data-np") != null && e.type === "change") { novaPasta(x.value); return; }
    if (x.getAttribute("data-rn") != null && e.type === "change") { mudarNomePasta(x.getAttribute("data-rn"), x.value); return; }
    var ed = x.closest && x.closest("[data-edt]"); if (!ed) return;
    var f = porT(ed.getAttribute("data-edt")), k = x.getAttribute("data-k"); if (!f || !k) return;
    if (k === "nome") { f.properties.nome = x.value; if (e.type === "change") guardar(); else { try { W.localStorage.setItem(CHAVE, JSON.stringify(FC())); } catch (z) {} pintar(); var nm = D.querySelector('#ipr-lv-i-' + f.properties.t + " .nm"); if (nm) nm.textContent = x.value; } return; }
    if (e.type !== "change") return;
    f.properties[k] = x.value; if (k === "pasta") abertas[x.value] = true; guardar();
  }
  function posicionar() {
    var p = $("ipr-lv"); if (!p) return;
    var ref = $("ipr-modos") || D.querySelector('[data-modo="desenhar"]'), top = 56, left = 360;
    if (ref) { var r = ref.getBoundingClientRect(); if (r.width) { top = Math.round(r.bottom + 10); left = Math.round(Math.max(118, r.left)); } }
    left = Math.min(left, W.innerWidth - 330);
    p.style.top = top + "px"; p.style.left = left + "px";
  }

  // ---------- Analisar e Recolher: só o essencial ----------
  var EXTRA = {
    a: [["regua", t("Medir distância", "Measure distance"), "#d6d1bf", '<path d="M2 16.5 16.5 2 22 7.5 7.5 22zM6 15l1.5 1.5M9 12l2 2M12 9l1.5 1.5M15 6l2 2" fill="none" stroke="currentColor" stroke-width="1.6"/>'],
      ["area", t("Medir área", "Measure area"), "#d6d1bf", '<path d="M4 7l7-4 9 5-2 11-12 2z" opacity=".5"/><path d="M4 7l7-4 9 5-2 11-12 2z" fill="none" stroke="currentColor" stroke-width="1.8"/>']],
    r: [["gps", t("A minha posição", "My position"), "#94BE39", '<circle cx="12" cy="12" r="4"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.6"/>'],
      ["marcador", t("Nota", "Note"), "#F2C230", '<path d="M4 3h16v13H9l-5 5z"/>'],
      ["foto", t("Fotografia", "Photo"), "#8fb3c9", '<path d="M3 7h4l2-3h6l2 3h4v13H3z" opacity=".55"/><circle cx="12" cy="13" r="4"/>']]
  };
  function extras(m) {
    var b = $("ipr-trb"); if (!b) return;
    var fx = b.querySelector(".fx.big"); if (!fx || fx.querySelector(".lv-x")) return;
    var k = m === "analisar" ? "a" : m === "recolher" ? "r" : ""; if (!k) return;
    var h = EXTRA[k].map(function (x) { return '<button type="button" class="w lv-x lv-' + k + '" data-lvt="' + x[0] + '" style="--c:' + x[2] + '"><i><svg viewBox="0 0 24 24" aria-hidden="true" style="color:' + x[2] + '">' + x[3] + "</svg></i><span>" + esc(x[1]) + "</span></button>"; }).join("");
    fx.insertAdjacentHTML(k === "a" ? "beforeend" : "afterbegin", h);
  }
  D.addEventListener("click", function (e) {
    var x = e.target.closest && e.target.closest("[data-lvt]"); if (!x) return;
    e.preventDefault(); e.stopPropagation();
    var tb = D.querySelector('[data-tool="' + x.getAttribute("data-lvt") + '"]'); if (tb) tb.click(); else aviso(t("Esta ferramenta não está disponível aqui.", "This tool is not available here."));
  }, true);

  // ---------- ciclo ----------
  var ultimoModo = "";
  function correr() {
    if (!D.body || !mapa() || !FC()) return;
    ui(); ligarMapa(); camadas();
    var m = modo(), on = !!m && pc();
    R.classList.toggle("ipr-lv-on", on);
    R.classList.toggle("ipr-lv-d", on && m === "desenhar");
    R.classList.toggle("ipr-lv-a", on && m === "analisar");
    R.classList.toggle("ipr-lv-r", on && m === "recolher");
    if (m !== ultimoModo) { ultimoModo = m; if (m !== "desenhar") desarmar(); if (m === "desenhar") { converterTudo(); render(); } }
    if (on && m !== "desenhar") extras(m);
    var F = FC(); if (F && assin(F) !== assinatura) { if (m === "desenhar") converterTudo(); pintar(); if (m === "desenhar" && !armado) lista(); }
    if (m === "desenhar") posicionar();
  }
  (function vez(k) { try { correr(); } catch (e) {} if (k < 80) setTimeout(function () { vez(k + 1); }, 300); })(0);
  setInterval(function () { try { correr(); } catch (e) {} }, 700);
  W.__iprDesenhoLeve = { converter: converterTudo, exportarKml: exportarKml, cfg: cfg };
})();
