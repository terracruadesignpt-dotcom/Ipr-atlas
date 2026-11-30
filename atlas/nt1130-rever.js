/* IPR Atlas · nt1130-rever.js (30/11/2026). Terracrua Design. Pedidos do Bernardo (e-mail de 30/11, 11h22):
   1. «Inconsistência no número de bases para rever»: havia quatro contas diferentes. O filtro «Bases para rever» do bloco
      direito (m90737) conta window.IPR_REVER (m90891: encomendas em revisão, concluídas ou não, Leituras incluídas); o aviso
      «N Bases Cartográficas para rever», o separador «Rever (N)» e a lista da Gestão (admin.js) contam o `rever` da rota
      meus-mapas, que deixa algumas de fora; e a lista «Para rever» dos projectos conta outra vez à sua maneira. Agora há uma
      só lista: a união das duas fontes, sem repetidos, e todos os números mostram o mesmo. As que só existem em IPR_REVER
      entram na Gestão com a mesma lista de verificação e «Abrir no mapa».
   2. «As bases mais recentes deveriam ficar no topo»: todas as listas de Bases para rever passam a ir da mais recente para
      a mais antiga (número da encomenda, que cresce com o tempo): a resposta da rota é ordenada à chegada e os cartões já
      desenhados são reordenados.
   3. «Mover o menu de camadas da base cartográfica para o painel esquerdo»: o bloco «Camadas da Base Cartográfica» da Base
      aberta sai do cartão do painel direito e fica no topo do painel esquerdo das camadas, para se ligarem e desligarem
      camadas com a lista de verificação aberta à direita. Continua o mesmo bloco (os botões funcionam como antes).
   Desligar: ?rv1130=0 ou localStorage ipr_rv1130_off = 1. */
(function () {
  "use strict";
  var W = window, D = document;
  try { if (/[?&]rv1130=0(&|$)/.test(location.search) || W.localStorage.getItem("ipr_rv1130_off") === "1") return; } catch (e) {}
  if (W.__iprRv1130) return; W.__iprRv1130 = 1;

  function num(x) { var n = parseInt(String((x && (x.encomenda || x.id)) || x || "").replace(/\D/g, ""), 10); return isNaN(n) ? 0 : n; }
  function recentes(a, b) { return num(b) - num(a); }

  /* ---------- 2. Ordem: a resposta de meus-mapas chega já ordenada ---------- */
  var ULT = null; // última resposta de meus-mapas (para contar)
  if (W.fetch && !W.fetch.__rv1130) {
    var f0 = W.fetch;
    var f1 = function (input, init) {
      var u = typeof input === "string" ? input : (input && input.url) || "";
      var p = f0.apply(this, arguments);
      if (!/\/tcd\/v1\/meus-mapas(\?|$)/.test(u)) return p;
      return p.then(function (r) {
        if (!r || !r.ok) return r;
        return r.clone().json().then(function (j) {
          try {
            if (j && Array.isArray(j.rever)) j.rever.sort(recentes);
            if (j && Array.isArray(j.mapas)) {
              var rv = j.mapas.filter(function (m) { return m && m.rever; }).sort(recentes);
              var outras = j.mapas.filter(function (m) { return !(m && m.rever); });
              j.mapas = outras.length && rv.length ? outras.concat(rv) : (rv.length ? rv : outras);
              // a ordem relativa das outras não muda; as para rever ficam entre si da mais recente para a mais antiga
            }
            ULT = j; setTimeout(acertar, 50);
            var h = new Headers(r.headers); h.delete("content-length");
            return new Response(JSON.stringify(j), { status: r.status, statusText: r.statusText, headers: h });
          } catch (e) { return r; }
        }, function () { return r; });
      });
    };
    f1.__rv1130 = 1; W.fetch = f1;
  }

  /* ---------- 1. Uma só lista e um só número ---------- */
  function lista() {
    var o = {}, out = [];
    function por(x, origem) {
      var id = String(num(x)); if (!id || id === "0") return;
      if (!o[id]) { o[id] = { id: id, local: x.local || x.n || "", data: x.data || "", area_ha: x.area_ha || "", de: x.de || "", tipo: x.tipo || "", origem: origem }; out.push(o[id]); }
      else { var a = o[id]; a.local = a.local || x.local || x.n || ""; a.data = a.data || x.data || ""; a.area_ha = a.area_ha || x.area_ha || ""; }
    }
    (W.IPR_REVER || []).forEach(function (x) { por(x, "m891"); });
    var E = W.__ipe && W.__ipe.estado;
    ((ULT && ULT.rever) || []).forEach(function (x) { por(x, "rota"); });
    ((E && E.mapas) || []).forEach(function (m) { if (m && m.rever) por(m, "rota"); });
    return out.sort(recentes);
  }
  function txt(el, v) { if (el && el.textContent !== v) el.textContent = v; }

  var CHAVE = "ipc_rv_v1";
  var ITENS = [["limite", "Limite do terreno fecha e coincide com o cadastro"], ["relevo", "Relevo sombreado e curvas de nível sem buracos"],
    ["hidro", "Linhas de água e bacias fazem sentido no terreno"], ["camadas", "Todas as camadas da Base abrem no mapa"],
    ["ficheiros", "Ficheiros completos: QField, GeoPackage, GeoTIFF, PDF"], ["relatorio", "Relatório lido e sem erros de nome ou área"]];
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  // Cartão igual ao do admin.js, para as Bases que só a lista m891 conhece (o admin.js trata dos cliques pelos atributos).
  function cartao(e) {
    var m = {}; try { m = (JSON.parse(W.localStorage.getItem(CHAVE) || "{}") || {})[e.id] || {}; } catch (x) {}
    var feitos = ITENS.filter(function (it) { return m[it[0]]; }).length, pronta = feitos === ITENS.length;
    return '<div class="ipc-rv' + (pronta ? " pronta" : "") + '" data-rv="' + esc(e.id) + '" data-rv1130="1">' +
      '<div class="ipc-rv-cab"><label title="Marcar para entregar em lote"><input type="checkbox" data-rv-sel' + (pronta ? "" : " disabled") + '></label>' +
      '<div class="ipc-rv-t"><b>' + esc(e.local || "Encomenda #" + e.id) + "</b><span>#" + esc(e.id) + (e.area_ha ? " · " + esc(String(e.area_ha).replace(".", ",")) + " ha" : "") + (e.tipo ? " · " + esc(e.tipo) : "") + (e.de ? " · " + esc(e.de) : "") + "</span>" +
      "<span>" + feitos + " de " + ITENS.length + " verificados</span></div></div>" +
      '<ul class="ipc-rv-chk">' + ITENS.map(function (it) {
        return '<li class="' + (m[it[0]] ? "ok" : "") + '"><input type="checkbox" id="rv-' + esc(e.id) + "-" + it[0] + '" data-rv-it="' + it[0] + '"' + (m[it[0]] ? " checked" : "") + '><label for="rv-' + esc(e.id) + "-" + it[0] + '">' + esc(it[1]) + "</label></li>";
      }).join("") + "</ul>" +
      '<div class="ipc-rv-acc"><a class="ipe-b ipe-b--s" href="/atlas/?mapa=' + esc(e.id) + '">Abrir no mapa</a>' +
      '<button type="button" class="ipe-b ipe-b--s ipe-b--ac" data-rv-entregar' + (pronta ? "" : " disabled") + '>Entregar ao cliente</button><small class="ipe-small" data-rv-msg></small></div></div>';
  }

  var aAcertar = false;
  function acertar() {
    if (aAcertar) return; aAcertar = true;
    try {
      var L = lista(), n = L.length, ns = String(n);
      // Gestão / Rever (admin.js): juntar as que faltam e ordenar
      [].forEach.call(D.querySelectorAll('.ipe-pane[data-pane="rever"]'), function (p) {
        var lote = p.querySelector(".ipc-rv-lote"), cards = p.querySelectorAll(".ipc-rv[data-rv]");
        if (!cards.length && !lote) return;
        var tem = {}; [].forEach.call(cards, function (c) { tem[c.getAttribute("data-rv")] = c; });
        L.forEach(function (e) { if (!tem[e.id]) { var t = D.createElement("div"); t.innerHTML = cartao(e); tem[e.id] = t.firstChild; } });
        var pai = (cards[0] && cards[0].parentNode) || p, ref = lote && lote.parentNode === pai ? lote : null;
        var ordem = Object.keys(tem).sort(function (a, b) { return +b - +a; });
        var mexe = ordem.some(function (id, i) { return pai.querySelectorAll(".ipc-rv[data-rv]")[i] !== tem[id]; });
        if (mexe) ordem.forEach(function (id) { pai.insertBefore(tem[id], ref); });
        txt(p.querySelector(".ipc-rv-n"), ns);
      });
      // separador «Rever (N)» / «Gestão»
      [].forEach.call(D.querySelectorAll('.ipe-tab[data-tab="rever"]'), function (t) { if (/^Rever/.test(t.textContent)) txt(t, n ? "Rever (" + n + ")" : "Rever"); });
      // aviso «N Bases Cartográficas para rever»
      var av = D.querySelector("#ipc-rv-aviso b"); if (av) txt(av, n + (n === 1 ? " Base Cartográfica para rever" : " Bases Cartográficas para rever"));
      // filtro do bloco direito (m90737) e botão laranja (m90891)
      txt(D.querySelector("#ipr-rvb737 .n"), ns);
      var b891 = D.querySelector("#ipr-rv891>button"); if (b891) txt(b891, n + (n === 1 ? " Base para rever ▾" : " Bases para rever ▾"));
      // «Para rever N» dos projectos (app.js) e «Para rever: N» das listas
      [].forEach.call(D.querySelectorAll("#ipe-proj h3.ipe-h b, .ipe-pane h3.ipe-h b"), function (b) { if (/^\s*Para rever/i.test(b.parentNode.textContent)) txt(b, ns); });
      [].forEach.call(D.querySelectorAll("#ipe-dir *"), function (el) {
        if (el.children.length) return; var t = el.textContent;
        if (/^\s*PARA REVER:?\s*\d+\s*$/i.test(t)) txt(el, t.replace(/\d+/, ns));
      });
      // cartões das Bases para rever no bloco direito: da mais recente para a mais antiga
      [].forEach.call(D.querySelectorAll("#ipe-proj .ipe-cards"), function (c) {
        var cs = [].filter.call(c.children, function (x) { return x.classList && x.classList.contains("ipe-card"); });
        var rv = cs.filter(function (x) { return x.classList.contains("tcd737-sim") || x.querySelector(".ipe-rv"); });
        if (rv.length < 2) return;
        var ord = rv.slice().sort(function (a, b) { return num(b.getAttribute("data-ec-id") || b.querySelector("[data-entregar]") && b.querySelector("[data-entregar]").getAttribute("data-entregar")) - num(a.getAttribute("data-ec-id") || a.querySelector("[data-entregar]") && a.querySelector("[data-entregar]").getAttribute("data-entregar")); });
        if (ord.some(function (x, i) { return rv[i] !== x; })) { var ancora = rv[0]; ord.forEach(function (x) { c.insertBefore(x, ancora); ancora = x.nextSibling; }); }
      });
    } catch (e) {}
    aAcertar = false;
  }

  /* ---------- 3. Camadas da Base no painel esquerdo ---------- */
  var CSS = "#ipr-basecam1130{margin:0 0 10px;padding:10px 12px;border:1px solid var(--ln2,#383A33);border-radius:10px;background:var(--p2,#232420)}" +
    "#ipr-basecam1130 .ipe-basecam{margin:0}#ipr-basecam1130 h4{margin:0 0 6px!important}#ipr-basecam1130 .ipr-bc-t{font:600 11px/1.3 Inter,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--mu,#C3C5BC);margin:0 0 6px}" +
    "#ipr-basecam1130 .ipr-bc-t b{color:var(--tx,#F5F4EE);text-transform:none;letter-spacing:0}";
  function camadasEsquerda() {
    // com o modo «O essencial» (ipr-eng-on) só o #ipr-eng fica à vista dentro do #ipe-cam: a caixa vai para dentro dele
    var cam = D.getElementById("ipe-cam"); if (!cam) return;
    var eng = D.getElementById("ipr-eng"), esq = (cam.classList.contains("ipr-eng-on") && eng && eng.parentNode === cam) ? eng : cam;
    var aberta = D.querySelector("#ipe-dir .ipe-card.on .ipe-basecam, #ipe-proj .ipe-card.on .ipe-basecam");
    var caixa = D.getElementById("ipr-basecam1130");
    if (!aberta) { if (caixa && !caixa.querySelector(".ipe-basecam [data-base-cam] *")) caixa.remove(); return; }
    if (!D.getElementById("ipr-bc1130-css")) { var s = D.createElement("style"); s.id = "ipr-bc1130-css"; s.textContent = CSS; D.head.appendChild(s); }
    if (!caixa) { caixa = D.createElement("section"); caixa.id = "ipr-basecam1130"; }
    if (caixa.parentNode !== esq || esq.firstChild !== caixa) esq.insertBefore(caixa, esq.firstChild);
    if (getComputedStyle(caixa).display === "none" && esq !== cam.parentNode) { var alt = cam.parentNode; alt.insertBefore(caixa, cam); }
    var card = aberta.closest(".ipe-card"), nome = card && card.querySelector(".ipe-ct strong");
    var tit = caixa.querySelector(".ipr-bc-t");
    if (!tit) { tit = D.createElement("p"); tit.className = "ipr-bc-t"; caixa.appendChild(tit); }
    tit.innerHTML = "Base aberta · <b>" + esc(nome ? nome.textContent : "") + "</b>";
    var antiga = caixa.querySelector(".ipe-basecam");
    if (antiga && antiga !== aberta) antiga.remove();
    if (aberta.parentNode !== caixa) caixa.appendChild(aberta);
  }

  var t = 0;
  function vigia() { clearTimeout(t); t = setTimeout(function () { acertar(); camadasEsquerda(); }, 150); }
  function arrancar() {
    try { new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) { var x = ms[i].target; if (x && x.closest && x.closest("#ipr-basecam1130")) continue; vigia(); return; }
    }).observe(D.body, { childList: true, subtree: true }); } catch (e) {}
    vigia(); setInterval(vigia, 4000);
  }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", arrancar); else arrancar();
})();
