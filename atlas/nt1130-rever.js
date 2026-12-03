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
   30/11, 15h34 (resposta do Bernardo): ordem por omissão da mais antiga para a mais recente, com botão para trocar; e o
   bloco das camadas à esquerda passa a ser uma cópia ligada ao original (os botões do bloco mudado de sítio não funcionavam).
   Desligar: ?rv1130=0 ou localStorage ipr_rv1130_off = 1. */
(function () {
  "use strict";
  var W = window, D = document;
  try { if (/[?&]rv1130=0(&|$)/.test(location.search) || W.localStorage.getItem("ipr_rv1130_off") === "1") return; } catch (e) {}
  if (W.__iprRv1130) return; W.__iprRv1130 = 1;

  function num(x) { var n = parseInt(String((x && (x.encomenda || x.id)) || x || "").replace(/\D/g, ""), 10); return isNaN(n) ? 0 : n; }
  // Ordem (Bernardo, 30/11, 15h34: «gostaria que a mais antiga aparecesse no topo. Melhor, podia ter um botão»):
  // por omissão da mais antiga para a mais recente; o botão «Ordem» troca e fica lembrado neste navegador (ipr_rv_ordem).
  function ordemRec() { try { return W.localStorage.getItem("ipr_rv_ordem") === "recentes"; } catch (e) { return false; } }
  function recentes(a, b) { return ordemRec() ? num(b) - num(a) : num(a) - num(b); }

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
        var ordem = Object.keys(tem).sort(function (a, b) { return recentes(+a, +b); });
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
        function idc(x) { var b = x.querySelector("[data-entregar]"); return num(x.getAttribute("data-ec-id") || (b && b.getAttribute("data-entregar")) || x.getAttribute("data-id")); }
        var ord = rv.slice().sort(function (a, b) { return recentes(idc(a), idc(b)); });
        if (ord.some(function (x, i) { return rv[i] !== x; })) { var ancora = rv[0]; ord.forEach(function (x) { c.insertBefore(x, ancora); ancora = x.nextSibling; }); }
        // quando a lista usa a propriedade CSS «order» (projectos-grupos.js), acertar também essa
        var os = rv.map(function (x) { return x.style.order; }).filter(function (v) { return v !== ""; });
        if (os.length === rv.length) { os = os.map(Number).sort(function (a, b) { return a - b; }); ord.forEach(function (x, i) { if (x.style.order !== String(os[i])) x.style.order = os[i]; }); }
      });
      botoesOrdem();
    } catch (e) {}
    aAcertar = false;
  }

  function botaoOrdem() {
    var b = D.createElement("button"); b.type = "button"; b.className = "ipr-rv-ord1130";
    ["click", "mousedown", "pointerdown", "touchstart"].forEach(function (v) { b.addEventListener(v, function (e) { e.stopPropagation(); if (v === "click") { e.preventDefault(); trocar(); } }); });
    return b;
  }
  function rotulo(b) { txt(b, ordemRec() ? "Mais recentes primeiro ⇅" : "Mais antigas primeiro ⇅"); b.title = "Trocar a ordem das Bases para rever"; }
  function trocar() {
    try { W.localStorage.setItem("ipr_rv_ordem", ordemRec() ? "antigas" : "recentes"); } catch (e) {}
    acertar();
  }
  function botoesOrdem() {
    if (!D.getElementById("ipr-rvo1130-css")) { var st = D.createElement("style"); st.id = "ipr-rvo1130-css";
      st.textContent = ".ipr-rv-ord1130{margin-left:8px;padding:1px 7px;font:500 10.5px/1.5 'IBM Plex Mono',monospace;letter-spacing:.04em;text-transform:none;color:#C3C5BC;background:transparent;border:1px solid #383A33;border-radius:2px;cursor:pointer;vertical-align:middle}.ipr-rv-ord1130:hover{color:#94BE39;border-color:#94BE39}";
      D.head.appendChild(st); }
    var alvos = [];
    [].forEach.call(D.querySelectorAll("#ipe-proj h3.ipe-h, .ipe-pane h3.ipe-h"), function (h) { if (/^\s*Para rever/i.test(h.textContent)) alvos.push(h); });
    [].forEach.call(D.querySelectorAll(".ipc-rv-n"), function (n) { if (n.parentNode) alvos.push(n.parentNode); });
    [].forEach.call(D.querySelectorAll("#ipe-dir *"), function (el) { if (!el.children.length && /^\s*PARA REVER:?\s*\d+\s*$/i.test(el.textContent) && el.parentNode && el.parentNode.children.length <= 3) alvos.push(el.parentNode); });
    alvos.forEach(function (h) { var b = h.querySelector(":scope > .ipr-rv-ord1130"); if (!b) { b = botaoOrdem(); h.appendChild(b); } rotulo(b); });
  }

  /* ---------- 3. Camadas da Base no painel esquerdo ---------- */
  var CSS = "#ipr-basecam1130{margin:0 0 10px;padding:10px 12px;border:1px solid var(--ln2,#383A33);border-radius:10px;background:var(--p2,#232420)}" +
    "#ipr-basecam1130 .ipe-basecam{margin:0}#ipr-basecam1130 h4{margin:0 0 6px!important}#ipr-basecam1130 .ipr-bc-t{font:600 11px/1.3 Inter,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--mu,#C3C5BC);margin:0 0 6px}" +
    "#ipr-basecam1130 .ipr-bc-t b{color:var(--tx,#F5F4EE);text-transform:none;letter-spacing:0}.ipe-basecam.ipr-bc1130-orig{display:none!important}" +
    "#ipr-basecam1130 .ipr-bc-longe{opacity:.45}#ipr-basecam1130 .ipr-bc-nota{margin:8px 0 0;font:12px/1.45 Inter,system-ui,sans-serif;color:#C3C5BC}" +
    "html #ipe-cam.ipr-eng-on>#ipr-basecam1130#ipr-basecam1130#ipr-basecam1130#ipr-basecam1130{display:block!important}";
  /* O bloco já não se muda de sítio (Bernardo, 30/11, 15h34, vídeo: os botões deixavam de ligar e desligar). O app.js trata
     dos cliques pelo cartão do painel direito (ouvinte no próprio painel) e refaz o bloco ali dentro; fora dele os botões
     ficavam mortos e a lista envelhecia. Agora o original fica no cartão, escondido, e à esquerda fica uma cópia que se
     refaz sempre que o original muda; cada clique na cópia carrega no botão correspondente do original. */
  var ORIG = null, OBS = null;
  function chave(b, i) { return b.getAttribute("data-base-l") ? "l:" + b.getAttribute("data-base-l") : "i:" + i; }
  // Acerta a cópia no lugar (só classes, texto e aria dos botões); refaz tudo só quando muda a lista de botões. Refazer a
  // cada mudança fazia o painel esquerdo dar soluços e saltar (Bernardo, 30/11, 16h49).
  function assinatura(x) { return [].map.call(x.querySelectorAll("button"), function (b, i) { return chave(b, i); }).join("|") + "#" + x.querySelectorAll("p").length; }
  function copiar() {
    var caixa = D.getElementById("ipr-basecam1130"); if (!caixa || !ORIG) return;
    var velha = caixa.querySelector(".ipe-basecam");
    var bo = ORIG.querySelectorAll("button");
    if (velha && velha.getAttribute("data-ass") === assinatura(ORIG)) {
      var bc = velha.querySelectorAll("button");
      [].forEach.call(bo, function (o, i) { var c = bc[i]; if (!c) return;
        if (c.className !== o.className) c.className = o.className;
        if (c.textContent !== o.textContent) c.textContent = o.textContent;
        var ap = o.getAttribute("aria-pressed"); if (ap != null && c.getAttribute("aria-pressed") !== ap) c.setAttribute("aria-pressed", ap); });
      var ho = ORIG.querySelector("h4"), hc = velha.querySelector("h4"); if (ho && hc && hc.innerHTML !== ho.innerHTML) hc.innerHTML = ho.innerHTML;
      longe();
      return;
    }
    var c = ORIG.cloneNode(true); c.classList.remove("ipr-bc1130-orig"); c.removeAttribute("id");
    [].forEach.call(c.querySelectorAll("[id]"), function (x) { x.removeAttribute("id"); });
    var bcn = c.querySelectorAll("button");
    [].forEach.call(bcn, function (b, i) { b.setAttribute("data-bc1130", chave(bo[i] || b, i)); });
    // a cópia não pode ter os atributos que o app.js procura: o V() enche o primeiro [data-base-cam] da página e o ouvinte
    // geral apanha [data-base-l]; com eles, o clique contava duas vezes (liga e desliga) e o estado ia para a cópia
    [].forEach.call(c.querySelectorAll("*"), function (x) { [].slice.call(x.attributes).forEach(function (a) { if (/^data-/.test(a.name) && a.name !== "data-bc1130") x.removeAttribute(a.name); }); });
    c.setAttribute("data-ass", assinatura(ORIG));
    if (velha) caixa.replaceChild(c, velha); else caixa.appendChild(c);
    longe();
  }
  /* «Ligar todas» / «Desligar todas» (paineis-camadas.js) guardavam a lista dos botões antes de começar; o app.js refaz a
     grelha a cada clique, os outros botões ficavam soltos da página e só a primeira camada mudava. Aqui procura-se cada
     camada outra vez antes de lhe carregar. Vale para o bloco do cartão e para a cópia da esquerda. */
  function todas(bc, on) {
    var ks = [].filter.call(bc.querySelectorAll(".ipe-chip[data-base-l]"), function (c) { return c.classList.contains("on") !== on; })
      .map(function (c) { return c.getAttribute("data-base-l"); });
    ks.forEach(function (k, i) { setTimeout(function () {
      var c = bc.querySelector('.ipe-chip[data-base-l="' + k + '"]');
      if (c && c.classList.contains("on") !== on) try { c.click(); } catch (z) {}
    }, i * 60); });
  }
  D.addEventListener("click", function (e) {
    var b = e.target && e.target.closest && e.target.closest(".ipe-basecam .ipr-pcam-acc button"); if (!b || b.closest("#ipr-basecam1130")) return;
    var bc = b.closest(".ipe-basecam"), irmaos = b.parentNode.querySelectorAll("button");
    e.preventDefault(); e.stopImmediatePropagation(); e.stopPropagation();
    todas(bc, b === irmaos[0]);
  }, true);
  function clicar(e) {
    var b = e.target.closest && e.target.closest("[data-bc1130]"); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    // 3/12/2026: o app.js refaz os cartões a cada clique; antes de desistir, procura outra vez o bloco original.
    if (!ORIG || !ORIG.isConnected) { try { camadasEsquerda(); } catch (x) {} }
    if (!ORIG || !ORIG.isConnected) {
      // o cartão está a ser refeito: liga ou desliga directamente no mapa, pelo mesmo caminho do app.js
      var k0 = b.getAttribute("data-bc1130"), v = W.__ipe && W.__ipe.viz;
      if (/^l:/.test(k0) && v && v.ligar && v.activas) { var id = "l_" + k0.slice(2), on = v.activas().indexOf(id) < 0; v.ligar(id, on); b.classList.toggle("on", on); }
      return;
    }
    var k = b.getAttribute("data-bc1130"), alvo = null, bo = ORIG.querySelectorAll("button");
    [].some.call(bo, function (x, i) { if (chave(x, i) === k) { alvo = x; return true; } return false; });
    if (alvo) alvo.click();
    [60, 400, 1200, 2500].forEach(function (ms) { setTimeout(copiar, ms); });
  }
  /* Bernardo (30/11, 18h32, vídeo numa Base de França a 1:25 000): «ligar/desligar as camadas de curvas de nível não está
     a ser aplicado». As curvas de 0,5 m, 1 m e 2 m da Base só ganham opacidade quando o mapa se aproxima (viz.js, IPRV_CV:
     0,5 m e 1 m a partir do nível 15,5, 2 m a partir de 14,5), para não fazer uma mancha escura de longe. A essa escala o
     botão liga a camada mas nada muda no ecrã. Aqui: esses botões ficam esbatidos e com a explicação enquanto o mapa está
     longe, e aparece uma linha a dizer que é preciso aproximar. */
  var PERTO = { curvas05: 15.5, curvas1: 15.5, curvas2: 14.5 };
  function longe() {
    var caixa = D.getElementById("ipr-basecam1130"), M = W.__ipe && W.__ipe.mapa; if (!caixa || !M || !M.getZoom) return;
    var z = M.getZoom(), algum = false;
    [].forEach.call(caixa.querySelectorAll("[data-bc1130^='l:']"), function (b) {
      var k = b.getAttribute("data-bc1130").slice(2), lim = PERTO[k], l = lim != null && z < lim;
      b.classList.toggle("ipr-bc-longe", l);
      if (l) { b.title = "Só se vê com o mapa mais perto: aproxime para ver estas curvas."; if (b.classList.contains("on")) algum = true; }
      else if (lim != null) b.removeAttribute("title");
    });
    var nota = caixa.querySelector(".ipr-bc-nota");
    if (algum) { if (!nota) { nota = D.createElement("p"); nota.className = "ipr-bc-nota"; caixa.appendChild(nota); } txt(nota, "As curvas de 0,5 m, 1 m e 2 m estão ligadas mas só se desenham com o mapa mais perto. Aproxime o mapa para as ver."); }
    else if (nota) nota.remove();
    if (!M.__ipr1130z) { M.__ipr1130z = 1; M.on("zoomend", longe); }
  }
  function camadasEsquerda() {
    // com o modo «O essencial» (ipr-eng-on) só o #ipr-eng fica à vista dentro do #ipe-cam: a caixa vai para dentro dele
    var cam = D.getElementById("ipe-cam"); if (!cam) return;
    // Fica sempre directamente no #ipe-cam, no topo, e nunca dentro do #ipr-eng: o «O essencial» (nt1124-engenharia.js)
    // refaz o #ipr-eng inteiro (innerHTML) a cada camada ligada ou desligada e apagava a caixa (soluços do vídeo de 17h11).
    // O CSS abaixo mantém-na à vista no modo «O essencial», que esconde os outros filhos do #ipe-cam.
    var esq = cam;
    // o app.js enche só o primeiro [data-base-cam] do painel com as camadas da Base aberta no mapa (P.actual): é esse o
    // bloco a espelhar; sem ele, o do cartão aberto
    var chip = D.querySelector("#ipe-dir [data-base-cam] [data-base-l], #ipe-proj [data-base-cam] [data-base-l]");
    var aberta = (chip && chip.closest(".ipe-basecam")) || D.querySelector("#ipe-dir .ipe-card.on .ipe-basecam, #ipe-proj .ipe-card.on .ipe-basecam");
    var caixa = D.getElementById("ipr-basecam1130");
    if (aberta !== ORIG) {
      if (ORIG) ORIG.classList.remove("ipr-bc1130-orig");
      if (OBS) { OBS.disconnect(); OBS = null; }
      ORIG = aberta || null;
      if (ORIG) { ORIG.classList.add("ipr-bc1130-orig");
        try { OBS = new MutationObserver(function () { if (!OBS.t) OBS.t = setTimeout(function () { OBS.t = 0; copiar(); }, 30); }); OBS.observe(ORIG, { childList: true, subtree: true, attributes: true, characterData: true }); } catch (e) {} }
    }
    // o app.js refaz os cartões a cada clique: o original some por instantes. A caixa só sai se ficar sem Base 2 s seguidos.
    // (vídeo do Bernardo, 16h45: a caixa sumia 2 a 3 s depois de cada clique, enquanto o cartão era refeito). Enquanto há
    // uma Base aberta no mapa a caixa fica, com a última cópia; só sai quando não há Base aberta.
    var EA = W.__ipe && W.__ipe.estado, haBase = !!(EA && EA.actual);
    if (!ORIG) { if (caixa && !haBase && !caixa.__sai) caixa.__sai = setTimeout(function () { caixa.__sai = 0; var E2 = W.__ipe && W.__ipe.estado; if (!ORIG && !(E2 && E2.actual)) caixa.remove(); }, 2000); return; }
    if (caixa && caixa.__sai) { clearTimeout(caixa.__sai); caixa.__sai = 0; }
    if (!D.getElementById("ipr-bc1130-css")) { var s = D.createElement("style"); s.id = "ipr-bc1130-css"; s.textContent = CSS; D.head.appendChild(s); }
    if (!caixa) { caixa = D.createElement("section"); caixa.id = "ipr-basecam1130"; caixa.addEventListener("click", clicar, true); }
    // só se mexe na caixa quando não está num sítio bom (mexer a cada volta fazia-a piscar)
    var noAlt = caixa.parentNode === cam.parentNode && caixa.nextSibling === cam;
    // 3/12/2026: o nt1126-terrenos.js também põe o #ipr-terrenos no topo do #ipe-cam; os dois trocavam de lugar de 4 em 4 s
    // e a caixa saltava. Logo a seguir ao #ipr-terrenos também é um bom lugar.
    var antes = caixa.previousElementSibling;
    var noEsq = caixa.parentNode === esq && (esq.firstChild === caixa || (antes && antes.id === "ipr-terrenos" && !antes.previousElementSibling));
    if (!noAlt && !noEsq) { var tr = D.getElementById("ipr-terrenos"); esq.insertBefore(caixa, tr && tr.parentNode === esq && !tr.previousElementSibling ? tr.nextSibling : esq.firstChild); noEsq = true; }
    if (noEsq && getComputedStyle(caixa).display === "none" && esq !== cam.parentNode) cam.parentNode.insertBefore(caixa, cam);
    var E = W.__ipe && W.__ipe.estado, act = E && E.actual;
    var card = ORIG.closest(".ipe-card"), nome = card && card.querySelector(".ipe-ct strong");
    nome = (act && (act.local || act.nome)) ? { textContent: act.local || act.nome } : nome;
    var tit = caixa.querySelector(".ipr-bc-t");
    if (!tit) { tit = D.createElement("p"); tit.className = "ipr-bc-t"; caixa.insertBefore(tit, caixa.firstChild); }
    var h = "Base aberta · <b>" + esc(nome ? nome.textContent : "") + "</b>"; if (tit.getAttribute("data-h") !== h) { tit.setAttribute("data-h", h); tit.innerHTML = h; }
    copiar();
    longe();
  }

  var t = 0;
  // 3/12/2026: limite de frequência em vez de adiamento. O Atlas mexe na página sem parar (coordenadas, mapa) e o
  // clearTimeout a cada mudança impedia isto de correr: a caixa das camadas da Base não aparecia à esquerda.
  function vigia() { if (t) return; t = setTimeout(function () { t = 0; try { acertar(); } catch (e) {} try { camadasEsquerda(); } catch (e) {} }, 250); }
  function arrancar() {
    try { new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) { var x = ms[i].target; if (x && x.closest && x.closest("#ipr-basecam1130")) continue; vigia(); return; }
    }).observe(D.body, { childList: true, subtree: true }); } catch (e) {}
    vigia(); setInterval(vigia, 4000);
  }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", arrancar); else arrancar();
})();
