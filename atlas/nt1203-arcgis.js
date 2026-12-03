/* IPR Atlas · nt1203-arcgis.js (03/12/2026)
 * Integração com o ArcGIS das câmaras (decisão do Nuno, 03/12/2026: «Avancemos a todo vapor com tudo já»).
 *  1. «Ligar serviço ArcGIS»: cola-se o endereço de uma camada (…/FeatureServer/0, …/MapServer/3), de um serviço
 *     (…/FeatureServer, …/MapServer) ou de um site de dados abertos ArcGIS Hub; as camadas entram no mapa sem cópia.
 *     Lê directamente no navegador; se o servidor da câmara não deixar, pede pelo site (m94133, /tcd/v1/arcgis-ler).
 *  2. «Levar para o ArcGIS»: endereços das camadas do IPR em serviço ArcGIS e OGC API Features (m94132) e a
 *     ligação «Abrir no IPR Atlas» para as janelas de informação do ArcGIS.
 *  3. Quem chega de uma janela do ArcGIS (?origem=arcgis com ?lat=&lon=) vê um marcador no ponto.
 * Desligar: ?arcgis=0. Só para quem tem sessão iniciada (o mapa do Atlas completo).
 */
(function (W, D) {
  "use strict";
  if (W.__iprArcgis) return;
  W.__iprArcgis = 1;
  try { if (/[?&]arcgis=0\b/.test(W.location.search)) return; } catch (e) {}

  var CHAVE = "ipr_arcgis_v1";
  var PX = "/wp-json/tcd/v1/arcgis-ler?u=";
  var SERV = "/wp-json/tcd/v1/arcgis/rest/services";
  var OGC = "/wp-json/tcd/v1/ogc";
  var CORES = ["#c9773f", "#2f6fa3", "#7a4fbf", "#2f7d5b", "#b8452f", "#8a7a1f"];
  var ativas = {}; // id -> {cfg, info}
  var painel = null, ctl = null;

  function mapa() { return W.IPR_MAPA || (W.__ipe && W.__ipe.mapa) || null; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function guardar() { try { var l = Object.keys(ativas).map(function (k) { return ativas[k].cfg; }); W.localStorage.setItem(CHAVE, JSON.stringify(l)); } catch (e) {} }
  function lidas() { try { var l = JSON.parse(W.localStorage.getItem(CHAVE) || "[]"); return Array.isArray(l) ? l : []; } catch (e) { return []; } }

  // ---------- pedidos ----------
  function semParams(u) { return String(u).trim().replace(/[?#].*$/, "").replace(/\/+$/, ""); }
  function juntar(u, q) { return u + (u.indexOf("?") < 0 ? "?" : "&") + q; }
  function pedir(u) {
    var direto = /^https:/i.test(u);
    function viaSite() {
      return fetch(PX + encodeURIComponent(u), { credentials: "same-origin", headers: { "X-WP-Nonce": W.tcdNonce || "" } })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error((j && j.message) || ("Erro " + r.status)); return j; }); });
    }
    if (!direto) return viaSite();
    return fetch(u, { credentials: "omit" }).then(function (r) { if (!r.ok) throw new Error("Erro " + r.status); return r.json(); })
      .catch(function () { return viaSite(); })
      .then(function (j) { if (j && j.error) throw new Error(j.error.message || "O serviço devolveu um erro."); return j; });
  }

  // ---------- Esri JSON -> GeoJSON (servidores antigos sem f=geojson) ----------
  function area2(a) { var s = 0; for (var i = 0, j = a.length - 1; i < a.length; j = i++) s += a[j][0] * a[i][1] - a[i][0] * a[j][1]; return s; }
  function esri2geo(g) {
    if (!g) return null;
    if (g.x != null) return { type: "Point", coordinates: [g.x, g.y] };
    if (g.points) return { type: "MultiPoint", coordinates: g.points };
    if (g.paths) return g.paths.length === 1 ? { type: "LineString", coordinates: g.paths[0] } : { type: "MultiLineString", coordinates: g.paths };
    if (g.rings) {
      var polis = [];
      g.rings.forEach(function (r) { if (area2(r) < 0 || !polis.length) polis.push([r.slice().reverse()]); else polis[polis.length - 1].push(r.slice().reverse()); });
      return polis.length === 1 ? { type: "Polygon", coordinates: polis[0] } : { type: "MultiPolygon", coordinates: polis };
    }
    return null;
  }
  function paraGeo(j) {
    if (j && j.type === "FeatureCollection") return j;
    var fs = ((j && j.features) || []).map(function (f) { return { type: "Feature", properties: f.attributes || {}, geometry: esri2geo(f.geometry) }; });
    return { type: "FeatureCollection", features: fs, properties: { exceededTransferLimit: !!(j && j.exceededTransferLimit) } };
  }

  // ---------- reconhecer o endereço ----------
  function tipoEndereco(u) {
    var s = semParams(u);
    var m = s.match(/^(.*\/(?:FeatureServer|MapServer))\/(\d+)$/i);
    if (m) return { tipo: "camada", servico: m[1], id: +m[2], url: s };
    if (/\/(FeatureServer|MapServer)$/i.test(s)) return { tipo: "servico", url: s };
    if (/\/rest\/services$/i.test(s)) return { tipo: "pasta", url: s };
    return { tipo: "hub", url: s };
  }

  function listarServico(u) {
    return pedir(juntar(u, "f=json")).then(function (j) {
      var ls = (j.layers || []).filter(function (l) { return !l.subLayerIds || !l.subLayerIds.length; });
      return ls.map(function (l) { return { titulo: l.name, url: u + "/" + l.id }; });
    });
  }
  function listarPasta(u) {
    return pedir(juntar(u, "f=json")).then(function (j) {
      return (j.services || []).filter(function (s) { return /FeatureServer|MapServer/.test(s.type); })
        .map(function (s) { return { titulo: s.name + " (" + s.type + ")", url: u + "/" + s.name + "/" + s.type, servico: true }; });
    });
  }
  function listarHub(u) {
    var base = u.replace(/\/(datasets|search|explore)(\/.*)?$/i, "");
    var feeds = [base + "/api/feed/dcat-ap/3.0.0.json", base + "/api/feed/dcat-ap/2.1.1.json", base + "/api/feed/dcat-us/1.1.json"];
    function tenta(i) {
      if (i >= feeds.length) return Promise.reject(new Error("Não encontrei aqui um serviço ArcGIS nem um catálogo do ArcGIS Hub."));
      return pedir(feeds[i]).then(function (j) { var r = varrerCatalogo(j); if (!r.length) throw new Error("vazio"); return r; }).catch(function () { return tenta(i + 1); });
    }
    return tenta(0);
  }
  function varrerCatalogo(j) {
    var out = [], visto = {};
    function titulo(o) { var t = o["dct:title"] || o.title || o["dcterms:title"]; if (t && typeof t === "object") t = t["@value"] || t[0] && (t[0]["@value"] || t[0]); return t ? String(t) : ""; }
    function anda(o, tit) {
      if (!o || typeof o !== "object") return;
      if (Array.isArray(o)) { o.forEach(function (x) { anda(x, tit); }); return; }
      var t = titulo(o) || tit;
      Object.keys(o).forEach(function (k) {
        var v = o[k];
        if (typeof v === "string") {
          var m = v.match(/^https?:\/\/[^\s"]+\/(?:FeatureServer|MapServer)(?:\/\d+)?/i);
          if (m && !visto[m[0]]) { visto[m[0]] = 1; out.push({ titulo: t || m[0], url: m[0], servico: !/\/\d+$/.test(m[0]) }); }
        } else anda(v, t);
      });
    }
    anda(j, "");
    return out.slice(0, 400);
  }

  // ---------- desenhar uma camada ----------
  // o estilo do Atlas está carregado quando o JSON do estilo entrou (isStyleLoaded fica falso enquanto há mosaicos a chegar)
  function pronto(m) {
    return new Promise(function (ok) {
      (function v(n) { if ((m.style && m.style._loaded) || n > 120) ok(); else setTimeout(function () { v(n + 1); }, 250); })(0);
    });
  }
  function novoId() { return "iprarc-" + Math.random().toString(36).slice(2, 8); }
  function corDe(info, i) {
    try {
      var s = info.drawingInfo.renderer.symbol, c = (s.color && s.color[3] !== 0) ? s.color : (s.outline && s.outline.color);
      if (c) return "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")";
    } catch (e) {}
    return CORES[i % CORES.length];
  }

  function adicionar(cfg) {
    var m = mapa();
    if (!m) return Promise.reject(new Error("O mapa ainda não está pronto."));
    cfg.id = cfg.id || novoId();
    return Promise.all([pedir(juntar(cfg.url, "f=json")), pronto(m)]).then(function (rs) {
      var info = rs[0];
      var consulta = /query/i.test(String(info.capabilities || "Query")) && info.type !== "Raster Layer" && info.geometryType;
      cfg.titulo = cfg.titulo || info.name || cfg.url;
      var reg = { cfg: cfg, info: info, modo: consulta ? "vector" : "imagem", ultimo: "", max: Math.min(info.maxRecordCount || 1000, 2000) };
      ativas[cfg.id] = reg;
      var cor = corDe(info, Object.keys(ativas).length - 1);
      reg.cor = cor;
      if (reg.modo === "vector") {
        m.addSource(cfg.id, { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        var gt = info.geometryType;
        if (gt === "esriGeometryPolygon") {
          m.addLayer({ id: cfg.id + "-f", type: "fill", source: cfg.id, paint: { "fill-color": cor, "fill-opacity": 0.18 } });
          m.addLayer({ id: cfg.id + "-l", type: "line", source: cfg.id, paint: { "line-color": cor, "line-width": 1.4 } });
        } else if (gt === "esriGeometryPolyline") {
          m.addLayer({ id: cfg.id + "-l", type: "line", source: cfg.id, paint: { "line-color": cor, "line-width": 2 } });
        } else {
          m.addLayer({ id: cfg.id + "-p", type: "circle", source: cfg.id, paint: { "circle-color": cor, "circle-radius": 4.5, "circle-stroke-color": "#fff", "circle-stroke-width": 1 } });
        }
        carregar(reg);
      } else {
        var svc = cfg.url.replace(/\/\d+$/, ""), lid = cfg.url.match(/\/(\d+)$/);
        var t = svc + "/export?bbox={bbox-epsg-3857}&bboxSR=3857&imageSR=3857&size=512,512&format=png32&transparent=true&f=image" + (lid ? "&layers=show:" + lid[1] : "");
        m.addSource(cfg.id, { type: "raster", tiles: [t], tileSize: 512, attribution: esc(info.copyrightText || "") });
        m.addLayer({ id: cfg.id + "-r", type: "raster", source: cfg.id, paint: { "raster-opacity": 0.85 } });
      }
      guardar(); desenharLista();
      return reg;
    });
  }

  function carregar(reg) {
    var m = mapa(); if (!m || !m.getSource(reg.cfg.id)) return;
    var b = m.getBounds(), z = m.getZoom();
    var env = [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()].map(function (v) { return v.toFixed(5); }).join(",");
    var chave = env + "|" + Math.round(z);
    if (chave === reg.ultimo) return;
    reg.ultimo = chave;
    var tol = (360 / (256 * Math.pow(2, z))) * 0.6;
    var q = "where=1%3D1&outFields=*&returnGeometry=true&geometry=" + env + "&geometryType=esriGeometryEnvelope&inSR=4326&spatialRel=esriSpatialRelIntersects&outSR=4326" +
      "&maxAllowableOffset=" + tol.toFixed(7) + "&resultRecordCount=" + reg.max;
    var feito = function (j) {
      if (!ativas[reg.cfg.id] || reg.ultimo !== chave) return;
      var g = paraGeo(j), s = m.getSource(reg.cfg.id);
      if (s) s.setData(g);
      reg.excedeu = !!((j && j.exceededTransferLimit) || (g.properties && g.properties.exceededTransferLimit));
      reg.n = g.features.length; reg.erro = "";
      desenharLista();
    };
    pedir(juntar(reg.cfg.url + "/query", q + "&f=geojson")).catch(function () { return pedir(juntar(reg.cfg.url + "/query", q + "&f=json")); })
      .then(feito).catch(function (e) { reg.erro = e.message; desenharLista(); });
  }

  var tMov = 0, ultMov = 0;
  function aoMover() {
    if (tMov) return;
    var espera = Math.max(0, 400 - (Date.now() - ultMov));
    tMov = setTimeout(function () { tMov = 0; ultMov = Date.now(); Object.keys(ativas).forEach(function (k) { if (ativas[k].modo === "vector") carregar(ativas[k]); }); }, espera);
  }

  function remover(id) {
    var m = mapa(), r = ativas[id]; if (!r) return;
    ["-f", "-l", "-p", "-r"].forEach(function (s) { try { if (m.getLayer(id + s)) m.removeLayer(id + s); } catch (e) {} });
    try { if (m.getSource(id)) m.removeSource(id); } catch (e) {}
    delete ativas[id]; guardar(); desenharLista();
  }
  function enquadrar(id) {
    var r = ativas[id], m = mapa(); if (!r || !m) return;
    var e = r.info.extent; if (!e) return;
    var a = [e.xmin, e.ymin], b = [e.xmax, e.ymax];
    var wk = e.spatialReference && (e.spatialReference.latestWkid || e.spatialReference.wkid);
    if (wk === 3857 || wk === 102100) { a = merc(a); b = merc(b); } else if (wk && wk !== 4326) return;
    try { m.fitBounds([a, b], { padding: 40, maxZoom: 16, duration: 700 }); } catch (e2) {}
  }
  function merc(p) { return [p[0] / 20037508.342789244 * 180, (2 * Math.atan(Math.exp(p[1] / 6378137)) - Math.PI / 2) * 180 / Math.PI]; }

  // janela de informação ao clicar
  function aoClicar(ev) {
    var m = mapa(); if (!m) return;
    var ids = []; Object.keys(ativas).forEach(function (k) { ["-f", "-l", "-p"].forEach(function (s) { if (m.getLayer(k + s)) ids.push(k + s); }); });
    if (!ids.length) return;
    var fs = m.queryRenderedFeatures(ev.point, { layers: ids });
    if (!fs.length) return;
    var f = fs[0], reg = ativas[f.layer.id.replace(/-(f|l|p)$/, "")]; if (!reg) return;
    var p = f.properties || {}, linhas = Object.keys(p).filter(function (k) { return !/^(shape|shape_length|shape_area|globalid)$/i.test(k); }).slice(0, 14)
      .map(function (k) { return "<tr><th>" + esc(k) + "</th><td>" + esc(p[k]) + "</td></tr>"; }).join("");
    var h = '<div class="iprarc-pop"><b>' + esc(reg.cfg.titulo) + '</b><table>' + linhas + '</table><p>Fonte: ' + esc(reg.info.copyrightText || reg.cfg.url.split("/")[2]) + ' · serviço ArcGIS da entidade, lido sem cópia.</p></div>';
    try { new W.maplibregl.Popup({ maxWidth: "320px" }).setLngLat(ev.lngLat).setHTML(h).addTo(m); } catch (e) {}
  }

  // ---------- painel ----------
  function css() {
    if (D.getElementById("iprarc-css")) return;
    var s = D.createElement("style"); s.id = "iprarc-css";
    s.textContent = ".iprarc-ctl button{font:600 11px/1 Inter,system-ui,sans-serif!important;width:auto!important;padding:0 7px!important;color:#2b2f25}" +
      ".iprarc-p{position:absolute;z-index:40;top:54px;right:52px;width:min(380px,calc(100vw - 70px));max-height:calc(100% - 80px);overflow:auto;background:#fbfaf6;color:#2b2f25;border:1px solid #d8d3c4;border-radius:10px;box-shadow:0 8px 28px rgba(0,0,0,.18);font:13px/1.45 Inter,system-ui,sans-serif;padding:12px 14px}" +
      ".iprarc-p h3{font:600 14px/1.3 Outfit,Inter,sans-serif;margin:0 0 8px}.iprarc-p .x{position:absolute;top:6px;right:8px;border:0;background:none;font-size:20px;cursor:pointer;color:#555}" +
      ".iprarc-tabs{display:flex;gap:6px;margin:0 0 10px}.iprarc-tabs button{flex:1;border:1px solid #d8d3c4;background:#fff;border-radius:7px;padding:6px;cursor:pointer;font:500 12px Inter,sans-serif}.iprarc-tabs button[aria-selected=true]{background:#2b2f25;color:#fff;border-color:#2b2f25}" +
      ".iprarc-p input[type=url]{width:100%;box-sizing:border-box;border:1px solid #9d9c90;border-radius:7px;padding:8px;font:13px Inter,sans-serif;background:#fff;color:#222}" +
      ".iprarc-b{border:0;background:#2f6fa3;color:#fff;border-radius:7px;padding:7px 11px;cursor:pointer;font:500 12px Inter,sans-serif;margin-top:6px}.iprarc-b.s{background:#e9e2cf;color:#2b2f25}" +
      ".iprarc-l{list-style:none;margin:8px 0;padding:0}.iprarc-l li{border-top:1px solid #ebe6d8;padding:6px 0;display:flex;gap:6px;align-items:flex-start}.iprarc-l li span{flex:1;min-width:0;overflow-wrap:anywhere}.iprarc-l small{color:#6b6a5f;display:block}" +
      ".iprarc-l button{border:1px solid #d8d3c4;background:#fff;border-radius:6px;padding:3px 7px;cursor:pointer;font-size:11px}.iprarc-m{color:#6b6a5f;font-size:12px}.iprarc-e{color:#a33;font-size:12px}" +
      ".iprarc-code{display:block;background:#fff;border:1px solid #e1dccd;border-radius:6px;padding:6px;font:11px/1.4 'IBM Plex Mono',monospace;overflow-wrap:anywhere;margin:4px 0}" +
      ".iprarc-pop table{border-collapse:collapse;margin:6px 0;font-size:12px}.iprarc-pop th{text-align:left;padding:2px 8px 2px 0;color:#555;font-weight:500;vertical-align:top}.iprarc-pop td{padding:2px 0}.iprarc-pop p{font-size:11px;color:#666;margin:4px 0 0}" +
      ".iprarc-cor{width:10px;height:10px;border-radius:2px;display:inline-block;margin-top:4px;flex:0 0 10px}";
    D.head.appendChild(s);
  }

  var aba = "ligar";
  function abrir(urlInicial) {
    css();
    var m = mapa(); if (!m) return;
    if (!painel) {
      painel = D.createElement("div"); painel.className = "iprarc-p"; painel.setAttribute("role", "dialog"); painel.setAttribute("aria-label", "ArcGIS");
      m.getContainer().appendChild(painel);
      painel.addEventListener("click", aoClicarPainel);
      painel.addEventListener("submit", function (e) { e.preventDefault(); ver(); });
    }
    painel.hidden = false;
    desenhar();
    if (urlInicial) { var i = painel.querySelector("input[type=url]"); if (i) { i.value = urlInicial; ver(); } }
  }
  function fechar() { if (painel) painel.hidden = true; }

  function desenhar() {
    if (!painel) return;
    var h = '<button type="button" class="x" data-a="fechar" aria-label="Fechar">×</button><h3>ArcGIS e IPR Atlas</h3>' +
      '<div class="iprarc-tabs" role="tablist"><button type="button" role="tab" data-a="aba" data-v="ligar" aria-selected="' + (aba === "ligar") + '">Ligar serviço ArcGIS</button>' +
      '<button type="button" role="tab" data-a="aba" data-v="levar" aria-selected="' + (aba === "levar") + '">Levar para o ArcGIS</button></div>';
    if (aba === "ligar") {
      h += '<form><label class="iprarc-m" for="iprarc-u">Endereço de uma camada, de um serviço ArcGIS ou do site de dados abertos (ArcGIS Hub) da entidade:</label>' +
        '<input id="iprarc-u" type="url" placeholder="https://…/FeatureServer/0" autocomplete="off" spellcheck="false">' +
        '<button class="iprarc-b" type="submit">Ver camadas</button></form><div id="iprarc-res"></div>' +
        '<div id="iprarc-act"></div><p class="iprarc-m">As camadas são lidas do servidor da entidade sempre que o mapa se move; nada é copiado para o Atlas. Confirme a licença de cada fonte.</p>';
    } else {
      h += '<div id="iprarc-levar"><p class="iprarc-m">A carregar…</p></div>';
    }
    painel.innerHTML = h;
    if (aba === "ligar") desenharLista(); else desenharLevar();
  }

  function desenharLista() {
    var box = painel && painel.querySelector("#iprarc-act"); if (!box) return;
    var ks = Object.keys(ativas);
    if (!ks.length) { box.innerHTML = ""; return; }
    box.innerHTML = '<p class="iprarc-m" style="margin:10px 0 0"><b>No mapa</b></p><ul class="iprarc-l">' + ks.map(function (k) {
      var r = ativas[k], est = r.erro ? '<small class="iprarc-e">' + esc(r.erro) + '</small>' :
        (r.modo === "vector" ? '<small>' + (r.n == null ? "a ler…" : r.n + " elementos nesta vista" + (r.excedeu ? " (há mais: aproxime o mapa)" : "")) + '</small>' : '<small>imagem do servidor</small>');
      return '<li><i class="iprarc-cor" style="background:' + esc(r.cor) + '"></i><span>' + esc(r.cfg.titulo) + est + '</span>' +
        '<button type="button" data-a="ir" data-v="' + k + '">Ver</button><button type="button" data-a="tirar" data-v="' + k + '">Tirar</button></li>';
    }).join("") + '</ul>';
  }

  var achados = [];
  function ver() {
    var i = painel.querySelector("#iprarc-u"), res = painel.querySelector("#iprarc-res");
    var u = (i && i.value || "").trim();
    if (!/^https?:\/\//i.test(u)) { res.innerHTML = '<p class="iprarc-e">Cole um endereço completo, começado por https://</p>'; return; }
    res.innerHTML = '<p class="iprarc-m">A ler…</p>';
    var t = tipoEndereco(u), p;
    if (t.tipo === "camada") p = Promise.resolve([{ titulo: "", url: t.url }]);
    else if (t.tipo === "servico") p = listarServico(t.url);
    else if (t.tipo === "pasta") p = listarPasta(t.url);
    else p = listarHub(t.url);
    p.then(function (l) {
      achados = l;
      if (t.tipo === "camada") { res.innerHTML = ""; return juntarAchado(0); }
      if (!l.length) { res.innerHTML = '<p class="iprarc-e">Não encontrei camadas neste endereço.</p>'; return; }
      res.innerHTML = '<ul class="iprarc-l">' + l.map(function (x, n) {
        return '<li><span>' + esc(x.titulo) + '<small>' + esc(x.url.replace(/^https?:\/\//, "")) + '</small></span><button type="button" data-a="' + (x.servico ? "abrir" : "juntar") + '" data-v="' + n + '">' + (x.servico ? "Abrir" : "Juntar") + '</button></li>';
      }).join("") + '</ul>';
    }).catch(function (e) { res.innerHTML = '<p class="iprarc-e">' + esc(e.message) + '</p>'; });
  }
  function juntarAchado(n) {
    var x = achados[n]; if (!x) return;
    var res = painel.querySelector("#iprarc-res");
    return adicionar({ url: x.url, titulo: x.titulo }).then(function (r) { enquadrar(r.cfg.id); })
      .catch(function (e) { if (res) res.insertAdjacentHTML("beforeend", '<p class="iprarc-e">' + esc(e.message) + '</p>'); });
  }

  function desenharLevar() {
    var box = painel.querySelector("#iprarc-levar"); if (!box) return;
    var o = location.origin;
    var arcade = 'var p = Centroid(Geometry($feature));\nvar x = p.x; var y = p.y;\nif (Abs(x) > 180 || Abs(y) > 90) {\n  x = x / 20037508.342789244 * 180;\n  y = (2 * Atan(Exp(y / 6378137)) - PI / 2) * 180 / PI;\n}\nreturn "' + o + '/atlas/?lat=" + Round(y, 6) + "&lon=" + Round(x, 6) + "&z=17&origem=arcgis";';
    fetch(SERV + "?f=json", { credentials: "omit" }).then(function (r) { return r.json(); }).then(function (j) {
      var sv = (j.services || []);
      box.innerHTML = '<p class="iprarc-m">Camadas do IPR que o ArcGIS Pro, o ArcGIS Online e o QGIS lêem directamente, sem cópia:</p>' +
        '<p><b>Serviço ArcGIS</b> (no ArcGIS Online: Mapa › Adicionar › Camada a partir de URL; no Pro: Inserir › Ligações › Servidor ArcGIS, ou colar o endereço de uma camada):</p>' +
        sv.map(function (s) { return '<code class="iprarc-code">' + esc(s.url) + '</code>'; }).join("") +
        '<p><b>OGC API Features</b> (ArcGIS Pro: Inserir › Ligações › Servidor › Nova ligação OGC API; QGIS: Camada › Adicionar camada WFS / OGC API Features):</p><code class="iprarc-code">' + esc(o + OGC) + '</code>' +
        '<button type="button" class="iprarc-b s" data-a="copiar" data-v="ogc">Copiar endereço OGC</button>' +
        '<p style="margin-top:12px"><b>«Abrir no IPR Atlas» nas janelas do ArcGIS</b>: no Map Viewer, em Configurar janela de informação › Expressões, crie uma expressão Arcade com o texto abaixo e use-a como ligação («Abrir no IPR Atlas»). Abre o Atlas no centro do elemento, com um marcador.</p>' +
        '<code class="iprarc-code" id="iprarc-arcade" style="white-space:pre-wrap">' + esc(arcade) + '</code>' +
        '<button type="button" class="iprarc-b s" data-a="copiar" data-v="arcade">Copiar expressão</button>';
      box._arcade = arcade; box._ogc = o + OGC;
    }).catch(function () { box.innerHTML = '<p class="iprarc-e">Não consegui ler a lista de serviços do IPR.</p>'; });
  }

  function aoClicarPainel(e) {
    var b = e.target.closest("[data-a]"); if (!b) return;
    var a = b.getAttribute("data-a"), v = b.getAttribute("data-v");
    if (a === "fechar") fechar();
    else if (a === "aba") { aba = v; desenhar(); }
    else if (a === "juntar") { b.disabled = true; b.textContent = "No mapa"; juntarAchado(+v); }
    else if (a === "abrir") { var i = painel.querySelector("#iprarc-u"); i.value = achados[+v].url; ver(); }
    else if (a === "tirar") remover(v);
    else if (a === "ir") enquadrar(v);
    else if (a === "copiar") {
      var box = painel.querySelector("#iprarc-levar"), t = v === "arcade" ? box._arcade : box._ogc;
      try { navigator.clipboard.writeText(t).then(function () { b.textContent = "Copiado"; }); } catch (e2) {}
    }
  }

  // ---------- botão no mapa ----------
  function ControloArcgis() {}
  ControloArcgis.prototype.onAdd = function () {
    var c = D.createElement("div"); c.className = "maplibregl-ctrl maplibregl-ctrl-group iprarc-ctl";
    c.innerHTML = '<button type="button" title="Ligar serviços ArcGIS e levar camadas do IPR para o ArcGIS" aria-label="ArcGIS">ArcGIS</button>';
    c.querySelector("button").addEventListener("click", function () { if (painel && !painel.hidden) fechar(); else abrir(); });
    return c;
  };
  ControloArcgis.prototype.onRemove = function () {};

  // ---------- marcador de quem chega do ArcGIS ----------
  function marcador(m) {
    try {
      var q = new URLSearchParams(location.search);
      if (q.get("origem") !== "arcgis") return;
      var v = (q.get("v") || "").split(",").map(Number), c = v.length >= 2 && !isNaN(v[0]) && !isNaN(v[1]) ? [v[1], v[0]] : null;
      if (!c) { var cc = m.getCenter(); c = [cc.lng, cc.lat]; }
      var el = D.createElement("div");
      el.style.cssText = "width:18px;height:18px;border-radius:50%;background:#c9773f;border:3px solid #fff;box-shadow:0 0 0 2px #c9773f,0 2px 8px rgba(0,0,0,.35)";
      el.title = "Ponto vindo do ArcGIS";
      new W.maplibregl.Marker({ element: el }).setLngLat(c).addTo(m);
    } catch (e) {}
  }

  function arrancar() {
    var m = mapa();
    if (!m || !m.addControl || !W.maplibregl) { setTimeout(arrancar, 700); return; }
    var go = function () {
      try { ctl = new ControloArcgis(); m.addControl(ctl, "top-right"); } catch (e) {}
      m.on("moveend", aoMover);
      m.on("click", aoClicar);
      marcador(m);
      lidas().forEach(function (cfg) { adicionar(cfg).catch(function () {}); });
      try { var q = new URLSearchParams(location.search), u = q.get("arcgis_url"); if (u) abrir(u); } catch (e) {}
      // estilo mudado (outro fundo): repor as camadas
      m.on("styledata", function () {
        Object.keys(ativas).forEach(function (k) { if (!m.getSource(k)) { var cfg = ativas[k].cfg; delete ativas[k]; adicionar(cfg).catch(function () {}); } });
      });
    };
    go(); // o botão não precisa do estilo; as camadas esperam por ele em pronto()
  }
  W.IPR_ARCGIS = { abrir: abrir, adicionar: adicionar, remover: remover, ativas: ativas };
  arrancar();
})(window, document);
