/* IPR Atlas · ecrã arrumado no tablet e no perfil imobiliário (Nuno, 28/11/2026, 20h13, iPad da Lotte).
 * «A barra branca das ferramentas desperdiça espaço: embutir na barra de topo, nas mesmas cores, mais estreita. O painel da
 *  direita tem os divisores desformatados, com uma cor que não se vê. A legenda está muito grande. As camadas estão mal
 *  encostadas à esquerda. Tirar tudo o que não é preciso; o mais intuitivo possível.»
 *
 * Onde vale: no perfil imobiliário (html.ipr-imob, do m112802) e em ecrãs tácteis de tablet (iPad, Android tablet).
 * No computador com rato fica tudo como está.
 *  1. Barra das ferramentas (#tb-bar): sai de baixo do topo e entra no espaço livre da barra de topo, numa só linha,
 *     cinzento escuro como o resto, 34 px de altura, sem o rótulo «Ferramentas». Se não couber, fica uma faixa fina
 *     colada ao topo, também escura. No perfil imobiliário saem «Recolher» e «Converter» (não são para quem vende terrenos).
 *  2. Painel da direita: separadores como linha simples (sublinhado verde no activo), sem caixas; separadores vazios
 *     escondidos; divisores e cartões com uma linha fina e legível.
 *  3. Legenda: pequena, escura, encostada ao canto de baixo à esquerda do mapa, abre e fecha.
 *  4. Camadas à esquerda: caixa, nome e (i) alinhados numa grelha; grupos com o mesmo recuo.
 *  3b. (20h17, vídeo do iPad) A legenda não fechava, só encolhia: ganha um «×» que a fecha (em todos os ecrãs) e um
 *     botão pequeno «Legenda» no canto para a voltar a abrir. Fica fechada até se carregar nesse botão.
 *  5. Perfil imobiliário (Nuno, 20h15: «a Lotte faz parte da equipa, não paga Bases»): sem «Comprar» em lado nenhum;
 *     separadores «Começar · O meu Atlas · Procurar terra». Em Começar fica «Encomendar» (ficha, planta, leitura, Base) e
 *     saem os Simuladores e «A sua terra»; «Procurar terra» abre o «Encontrar a minha terra» de sempre.
 *     Os imóveis com os PDFs para enviar a interessados vivem em «O meu Atlas» (nt1128-imobiliario.js, m112802).
 *  6. (20h38) Perfil imobiliário: tudo o que a pessoa vai vendo fica no mapa. Cada parcela do cadastro escolhida e cada
 *     polígono desenhado passa sozinho para «Os meus locais» (os locais do Atlas, guardados na conta e sempre no mapa),
 *     com o nome «art. 40 · sec. R» ou o NIC quando vem do cadastro. Os imóveis já aparecem pelo nt1128-imobiliario.js.
 *  7. (20h42, «olha aqui o grafismo») No painel da direita ainda havia caixas brancas: lista de camadas da ficha, tabela da
 *     ficha, caixa da política de privacidade. Qualquer caixa clara dentro do painel passa ao mesmo escuro, com texto claro.
 * Só CSS e posição; não apaga nada. Desligar: ?arrumo=0. Terracrua Design. */
(function () {
  "use strict";
  var W = window, D = document, H = D.documentElement;
  if (/[?&]arrumo=0\b/.test(location.search) || W.__iprArrumo1128) return;
  W.__iprArrumo1128 = 1;

  var tablet = (W.matchMedia && W.matchMedia("(pointer:coarse)").matches && Math.max(screen.width, screen.height) >= 900) ||
    /iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ||
    (/Android/.test(navigator.userAgent) && !/Mobile/.test(navigator.userAgent));
  // 29/11: um computador com ecrã táctil (Linux/Windows, rato e toque) não é tablet: conta só o ponteiro grosso, o iPad e o
  // tablet Android. Antes bastava haver toque e o computador do Nuno ficava com o arranjo do tablet.
  function ligado() { return tablet || H.classList.contains("ipr-imob"); }
  function marcar() { H.classList.toggle("ipr-arr", ligado()); }
  marcar(); setTimeout(marcar, 1500); setTimeout(marcar, 5000);

  // Paleta do sistema do Pedro Bolito (ipr-neutro.css, «Grafite em tudo», 04/11) com o vidro flutuante (nt1124-vidro.js, 24/11):
  // painéis #1B1C19, cartões #232420, linhas #383A33, texto #F5F4EE, secundário #C3C5BC, Verde IPR #94BE39 só no activo e na
  // acção principal, etiquetas #0B0C0A com letra #B5D86A; barras em vidro escuro, botões em cápsula, letra Geist/Inter.
  var F = "#1B1C19", F2 = "#232420", L = "#383A33", TX = "#F5F4EE", MU = "#C3C5BC", AC = "#94BE39";
  var VID = "rgba(13,17,11,.68)", VBD = "1px solid rgba(255,255,255,.08)", VBL = "blur(18px) saturate(140%)", FONTE = "Geist,Inter,system-ui,sans-serif";
  var A = "html.ipr-arr ";
  var css =
    /* 1. barra das ferramentas */
    A + "#tb-bar{background:" + VID + "!important;backdrop-filter:" + VBL + "!important;-webkit-backdrop-filter:" + VBL + "!important;border:" + VBD + "!important;box-shadow:0 10px 30px -12px rgba(0,0,0,.55)!important;font-family:" + FONTE + "!important;" +
      "min-height:36px!important;height:36px!important;padding:2px 6px!important;border-radius:999px!important;flex-wrap:nowrap!important;gap:2px!important;min-width:0!important;max-width:none!important;overflow:hidden}" +
    A + "#tb-bar .ipr-bt-l{display:none!important}" +
    "html.ipr-arr body #tb-bar#tb-bar{background:" + VID + "!important;background-image:none!important;filter:none!important;color:" + TX + "!important}" +
    "html.ipr-arr body #tb-bar#tb-bar>div,html.ipr-arr body #tb-bar#tb-bar .tb-sc,html.ipr-arr body #tb-bar#tb-bar [class*=grp],html.ipr-arr body #tb-bar#tb-bar [class*=pill]{background:none!important;box-shadow:none!important;border-color:transparent!important}" +
    "html.ipr-arr body #tb-bar#tb-bar *{color:" + TX + "}" +
    A + "#tb-bar button{height:28px!important;min-height:0!important;padding:0 10px!important;font-size:12.5px!important;color:" + TX + "!important;background:none!important;border:0!important;box-shadow:none!important;white-space:nowrap}" +
    A + "#tb-bar button{border-radius:999px!important}" + A + "#tb-bar button[aria-pressed=true]," + A + "#tb-bar button.on," + A + "#tb-bar button[aria-selected=true]{background:" + AC + "!important;color:#0B0C0A!important}" +
    A + "#tb-bar #ipr-ml{background:none!important;box-shadow:none!important;border:0!important;margin:0 0 0 4px!important;padding:0!important;position:static!important;transform:none!important;display:inline-flex!important}" +
    A + "#tb-bar svg{width:16px!important;height:16px!important}" +
    A + "#tb-bar.ipr-no-topo{position:fixed!important;transform:none!important}" +
    "html.ipr-imob #tb-bar .ipr-x-imob{display:none!important}" +
    /* 2. painel da direita */
    A + "#ipe-tabs{display:flex!important;flex-wrap:nowrap!important;gap:2px!important;border:0!important;border-bottom:1px solid " + L + "!important;background:none!important;padding:0 6px!important;overflow-x:auto}" +
    A + "#ipe-tabs .ipe-tab{border:0!important;background:none!important;box-shadow:none!important;border-radius:0!important;color:" + MU + "!important;padding:10px 10px 9px!important;font:600 13px/1 " + FONTE + "!important;flex:0 0 auto!important;width:auto!important;min-width:0!important;margin:0!important}" +
    A + "#ipe-tabs .ipe-tab[aria-selected=true]{color:" + TX + "!important;box-shadow:inset 0 -2px " + AC + "!important}" +
    A + "#ipe-tabs .ipe-tab.ipr-vazio{display:none!important}" +
    "html.ipr-arr:not(.ipr-vidro) #ipe-dir{background:" + VID + "!important;backdrop-filter:" + VBL + ";-webkit-backdrop-filter:" + VBL + ";border:" + VBD + "!important}" +
    A + "#ipe-corpo hr," + A + "#ipe-corpo .ipe-sep{border:0!important;height:1px!important;background:" + L + "!important}" +
    A + "#ipe-corpo .ipr-sep-b{border:1px solid " + L + "!important;background:rgba(255,255,255,.025)!important}" +
    A + "#ipe-corpo .ipr-sep-b button," + A + "#ipe-corpo .ipr-sep-b a.bt{border:1px solid " + L + "!important;background:rgba(255,255,255,.03)!important}" +
    A + "#ipe-corpo .ipe-h{border:0!important;color:" + MU + "!important}" +
    /* 2b. (20h23, fotografia do iPad) formulário do «Começar» com caixas brancas, grelha de linhas brancas e texto apagado:
       o painel passou a escuro mas os campos ficaram com as cores do tema claro. Tudo no mesmo escuro, texto legível. */
    A + "#ipe-corpo .ipe-in," + A + "#ipe-corpo input[type=text]," + A + "#ipe-corpo input[type=email]," + A + "#ipe-corpo input[type=tel]," + A + "#ipe-corpo input[type=number]," + A + "#ipe-corpo select," + A + "#ipe-corpo textarea{background:" + F2 + "!important;color:" + TX + "!important;border:1px solid " + L + "!important;border-radius:8px!important;box-shadow:none!important}" +
    A + "#ipe-corpo input:focus," + A + "#ipe-corpo select:focus," + A + "#ipe-corpo textarea:focus{border-color:" + AC + "!important;outline:none!important}" +
    A + "#ipe-corpo .ipe-in::placeholder," + A + "#ipe-corpo input::placeholder," + A + "#ipe-corpo textarea::placeholder{color:#8A8C82!important;opacity:1!important}" +
    A + "#ipe-corpo .ipe-met{gap:6px!important;border:0!important;background:none!important}" +
    A + "#ipe-corpo .ipe-mb{background:" + F2 + "!important;color:" + TX + "!important;border:1px solid " + L + "!important;border-radius:9px!important;box-shadow:none!important;opacity:1!important}" +
    A + "#ipe-corpo .ipe-mb span{color:" + TX + "!important;opacity:1!important}" +
    A + "#ipe-corpo .ipe-mb[aria-pressed=true]{border-color:" + AC + "!important;background:#0B0C0A!important;box-shadow:inset 3px 0 0 #B8A83A!important}" +
    A + "#ipe-corpo .ipe-mb[aria-pressed=true] span," + A + "#ipe-corpo .ipe-mb[aria-pressed=true] svg{color:" + AC + "!important}" +
    A + "#ipe-corpo .ipe-b:not(.ipe-b--ac){background:" + F2 + "!important;color:" + TX + "!important;border:1px solid " + L + "!important;box-shadow:none!important}" +
    A + "#ipe-corpo .ipe-b--ac{background:" + AC + "!important;color:#0B0C0A!important;border:0!important}" +
    A + "#ipe-corpo .ipe-lbl," + A + "#ipe-corpo label," + A + "#ipe-corpo .ipe-small," + A + "#ipe-corpo .ipe-p{color:" + MU + "!important;opacity:1!important}" +
    A + "#ipe-corpo [class*=drop]," + A + "#ipe-corpo .ipe-zona{border-color:" + L + "!important;background:rgba(255,255,255,.02)!important}" +
    A + "#ipe-corpo .ipe-sum," + A + "#ipe-corpo .ipe-tot," + A + "#ipe-corpo [class*=area]{background:" + F2 + "!important;color:" + TX + "!important;border-color:" + L + "!important}" +
    A + ".ipr-escuro{background-color:" + F2 + "!important;background-image:none!important;color:" + TX + "!important;border-color:" + L + "!important;box-shadow:none!important}" +
    A + ".ipr-escuro *:not(input):not(button):not(svg):not(path){color:inherit}" +
    A + ".ipr-escuro button:not(.ipe-b--ac):not(.ipr-ir){background:" + F + "!important;color:" + TX + "!important;border:1px solid " + L + "!important}" +
    /* 3. legenda */
    A + "#ipr-lgd{width:auto!important;max-width:230px!important;min-width:0!important;background:" + VID + "!important;backdrop-filter:" + VBL + ";-webkit-backdrop-filter:" + VBL + ";color:" + TX + "!important;border:1px solid " + L + "!important;border-radius:10px!important;box-shadow:0 4px 14px rgba(0,0,0,.35)!important;padding:6px 8px!important;font-size:12px!important}" +
    A + "#ipr-lgd *{color:inherit!important;border-color:" + L + "!important;font-size:12px!important}" +
    A + "#ipr-lgd [class*=pega]," + A + "#ipr-lgd .grip{display:none!important}" +
    A + ".ipr-lgd-x{max-height:34vh!important;resize:none!important;overflow:auto!important;background:rgba(32,35,25,.94)!important;color:" + TX + "!important;max-width:240px!important;width:auto!important;height:auto!important;min-height:0!important}" +
    A + ".ipr-lgd-x *{color:inherit!important;background-color:transparent!important}" +
    "html.ipr-lgd-fechada .ipr-lgd-x,html.ipr-lgd-fechada #ipr-lgd{display:none!important}" +
    /* 20h31: o «×» era pequeno e não respondia no iPad. Agora é um botão redondo de 40 px fora da caixa, no canto de cima,
       que fecha ao primeiro toque (pointerdown), antes de a caixa o apanhar para encolher. A legenda fica escura sempre. */
    "html body .ipr-lgd-x.ipr-lgd-x{overflow:visible!important;background:" + VID + "!important;backdrop-filter:" + VBL + ";-webkit-backdrop-filter:" + VBL + ";color:" + TX + "!important;border:1px solid " + L + "!important;max-width:240px!important;width:auto!important}" +
    "html body .ipr-lgd-x.ipr-lgd-x *:not(.ipr-lgd-fx){color:inherit!important;background-color:transparent!important}" +
    "html body .ipr-lgd-x .ipr-lgd-c{max-height:32vh;overflow:auto}" +
    ".ipr-lgd-fx.ipr-lgd-fx{position:absolute!important;top:50%!important;right:-48px!important;transform:translateY(-50%)!important;z-index:20!important;width:40px!important;height:40px!important;border:2px solid #0B0C0A!important;border-radius:50%!important;background:" + AC + "!important;color:#0B0C0A!important;font:700 22px/36px system-ui,sans-serif!important;text-align:center;padding:0!important;cursor:pointer;touch-action:manipulation;box-shadow:0 2px 8px rgba(0,0,0,.4)!important}" +
    "#ipr-lgd-ab{position:fixed;left:12px;bottom:calc(88px + env(safe-area-inset-bottom,0px));z-index:9989;display:none;border:" + VBD + ";border-radius:999px;background:" + VID + ";backdrop-filter:" + VBL + ";-webkit-backdrop-filter:" + VBL + ";color:" + TX + ";font:600 12px/1 system-ui,sans-serif;padding:7px 11px;cursor:pointer}" +
    "html.ipr-lgd-fechada #ipr-lgd-ab{display:inline-block}" +
    /* 4. camadas à esquerda */
    "html.ipr-arr:not(.ipr-vidro) #ipe-esq{background:" + VID + "!important;backdrop-filter:" + VBL + ";-webkit-backdrop-filter:" + VBL + ";border:" + VBD + "!important}" +
    A + "#ipe-esq .ipe-sbc{padding-left:12px!important;padding-right:10px!important}" +
    A + "#ipe-cam label:has(> input[type=checkbox])," + A + "#ipe-cam label:has(input[type=checkbox]){display:grid!important;grid-template-columns:20px minmax(0,1fr) auto!important;column-gap:8px!important;align-items:start!important;margin:0!important;padding:5px 0!important;text-indent:0!important}" +
    A + "#ipe-cam input[type=checkbox]{margin:2px 0 0!important}" +
    A + "#ipe-cam details>summary," + A + "#ipe-cam .ipe-sbh{padding-left:0!important;margin-left:0!important}" +
    A + "#ipe-cam details>*:not(summary){margin-left:0!important;padding-left:0!important}" +
    /* 4b. fotografia do Nuno (20h16): fundos «Ortofoto 2018 / Mapa / Relevo» em pílulas claras e linhas com recuos diferentes */
    A + "#ipe-esq button:not(.ipe-sbh):not([aria-label*=nfo]):not(:has(svg:only-child)){background:" + F2 + "!important;color:" + TX + "!important;border:1px solid " + L + "!important;box-shadow:none!important;border-radius:8px!important;font-weight:500!important}" +
    A + "#ipe-esq button[aria-pressed=true]:not(.ipe-sbh)," + A + "#ipe-esq button.on:not(.ipe-sbh)," + A + "#ipe-esq button.sel:not(.ipe-sbh){border-color:" + AC + "!important;color:" + AC + "!important}" +
    A + "#ipe-esq hr," + A + "#ipe-cam hr{border:0!important;height:1px!important;background:" + L + "!important;margin:10px 0!important}" +
    A + "#ipe-cam [class*=grupo]," + A + "#ipe-cam fieldset{border-color:" + L + "!important}" +
    A + "#ipe-cam details>summary{list-style-position:outside;margin-left:14px!important}" +
    /* 5. perfil imobiliário: sem comprar; Começar · O meu Atlas · Procurar terra */
    "html.ipr-imob #ipr-cp-b,html.ipr-imob .ipe-tr a[href*='carrinho'],html.ipr-imob .ipe-tr a[href*='cart'],html.ipr-imob .ipr-imob-x{display:none!important}" +
    "html.ipr-imob.ipr-arr #ipe-tabs .ipe-tab[data-tab=enc],html.ipr-imob #ipe-tabs .ipe-tab[data-tab=enc].ipe-tab{display:inline-flex!important;order:1!important}" +
    "html.ipr-imob #ipe-tabs .ipe-tab[data-tab=proj]{order:2!important}html.ipr-imob #ipe-tabs #ipr-tab-terra{display:inline-flex!important;order:3!important}" +
    "html.ipr-imob #ipe-tabs .ipe-tab[data-tab=org],html.ipr-imob #ipe-tabs .ipe-tab[data-tab=rever],html.ipr-imob #ipr-ger-b{display:none!important}";
  var st = D.createElement("style"); st.id = "ipr-arrumo-1128"; st.textContent = css; (D.head || H).appendChild(st);

  // ───────── barra das ferramentas dentro do topo ─────────
  function r(el) { return el && el.getBoundingClientRect(); }
  function caixaVisivel(el) { var b = r(el); return b && b.width > 0 && b.height > 0; }
  function arrumarBarra() {
    if (!H.classList.contains("ipr-arr")) return;
    var tb = D.getElementById("tb-bar"), top = D.querySelector(".ipe-top"); if (!tb || !top) return;
    // rótulos que o perfil imobiliário não usa
    if (H.classList.contains("ipr-imob")) [].forEach.call(tb.querySelectorAll("button"), function (b) { if (/^\s*(Recolher|Collect|Converter|Convert)\s*$/i.test(b.textContent || "")) if (!b.classList.contains("ipr-x-imob")) b.classList.add("ipr-x-imob"); });
    var T = r(top), pq = D.getElementById("ipr-be-pq") || top.querySelector("#ipe-busca"), tr = top.querySelector(".ipe-tr");
    var esq = pq && caixaVisivel(pq) ? r(pq).right : T.left + 320;
    var dir = tr && caixaVisivel(tr) ? r(tr).left : T.right - 260;
    tb.style.setProperty("width", "auto", "important");
    var w = tb.scrollWidth, livre = dir - esq - 16;
    tb.classList.add("ipr-no-topo");
    if (w <= livre) {
      tb.style.setProperty("left", Math.round(esq + 8 + (livre - w) / 2) + "px", "important");
      tb.style.setProperty("top", Math.round(T.top + (T.height - 34) / 2) + "px", "important");
      tb.style.setProperty("right", "auto", "important");
    } else { // não cabe: faixa fina por baixo do topo, no meio do mapa livre (entre o painel das camadas e o da direita)
      var pe = D.getElementById("ipe-esq"), pd = D.getElementById("ipe-dir");
      var x0 = pe && caixaVisivel(pe) && r(pe).right < W.innerWidth / 2 ? r(pe).right : T.left;
      var x1 = pd && caixaVisivel(pd) && r(pd).left > W.innerWidth / 2 ? r(pd).left : T.right;
      var esp = x1 - x0 - 16;
      tb.style.setProperty("max-width", Math.max(200, esp) + "px", "important");
      tb.style.setProperty("left", Math.round(x0 + 8 + Math.max(0, (esp - Math.min(w, esp)) / 2)) + "px", "important");
      tb.style.setProperty("top", Math.round(T.bottom + 6) + "px", "important");
      tb.style.setProperty("right", "auto", "important");
      tb.style.setProperty("overflow-x", "auto", "important");
    }
  }
  function separadoresVazios() {
    [].forEach.call(D.querySelectorAll("#ipe-tabs .ipe-tab"), function (t) { t.classList.toggle("ipr-vazio", !(t.textContent || "").replace(/\s+/g, "")); });
  }
  // ───────── perfil imobiliário: Começar sem simuladores nem «A sua terra»; separador «Procurar terra» ─────────
  function en() { return /^en/i.test(H.lang || "") || W.IPR_LINGUA === "en"; }
  function botaoTerra() {
    var b = D.getElementById("ipr-terra-topo"); if (b) return b;
    return [].filter.call(D.querySelectorAll("button,a"), function (x) { return /^\s*(Encontrar a minha terra|Procurar a minha terra|Look for my land|Find my land)\s*$/i.test(x.textContent || ""); })[0] || null;
  }
  function imob() {
    if (!H.classList.contains("ipr-imob")) return;
    var enc = D.querySelector('#ipe-corpo>[data-pane="enc"]');
    if (enc) [].forEach.call(enc.querySelectorAll(".ipr-sep-b"), function (s) {
      var h = s.querySelector("h5,h4,h3"), t = h ? h.textContent || "" : "";
      if (/simula|a sua terra|your land|encontrar a minha terra|look for my land/i.test(t)) if (!s.classList.contains("ipr-imob-x")) s.classList.add("ipr-imob-x");
    });
    var tabs = D.getElementById("ipe-tabs"); if (!tabs || D.getElementById("ipr-tab-terra")) return;
    var b = D.createElement("button"); b.type = "button"; b.id = "ipr-tab-terra"; b.className = "ipe-tab"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", "false");
    b.textContent = en() ? "Looking for land" : "Procurar terra";
    b.title = en() ? "Find land by area, water, slope and price" : "Encontrar terrenos por área, água, declive e preço";
    b.addEventListener("click", function () { var x = botaoTerra(); if (x) x.click(); });
    tabs.appendChild(b);
  }
  // ───────── legenda que fecha ─────────
  try { if (sessionStorage.getItem("ipr_lgd_fechada") === "1") H.classList.add("ipr-lgd-fechada"); } catch (e) {}
  function acharLegenda() {
    var b = D.getElementById("ipr-lgd"); if (b) return b;
    var m = D.getElementById("ipe-mapa") || D.body, achado = null;
    [].some.call(m.querySelectorAll("div"), function (d) {
      if (d.children.length > 12 || d.closest("#ipe-esq,#ipe-dir,.ipe-top,#tb-bar")) return false;
      var p = getComputedStyle(d).position; if (p !== "absolute" && p !== "fixed") return false;
      var t = (d.textContent || "").trim().slice(0, 40);
      if (/^[◐◑\s]*(legenda|legend|leyenda)\b/i.test(t)) { achado = d; return true; }
      return false;
    });
    return achado;
  }
  function legenda() {
    var b = acharLegenda(); if (!b) return;
    if (!b.classList.contains("ipr-lgd-x")) b.classList.add("ipr-lgd-x");
    if (getComputedStyle(b).position === "static") b.style.position = "relative";
    if (!b.querySelector(".ipr-lgd-fx")) {
      var x = D.createElement("button"); x.type = "button"; x.className = "ipr-lgd-fx"; x.textContent = "×";
      x.setAttribute("aria-label", en() ? "Close the legend" : "Fechar a legenda"); x.title = x.getAttribute("aria-label");
      var fechar = function (e) { e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); H.classList.add("ipr-lgd-fechada"); try { sessionStorage.setItem("ipr_lgd_fechada", "1"); } catch (z) {} };
      ["pointerdown", "touchstart", "mousedown", "click"].forEach(function (ev) { x.addEventListener(ev, fechar, { capture: true, passive: false }); });
      b.appendChild(x);
    }
    if (!D.getElementById("ipr-lgd-ab")) {
      var a = D.createElement("button"); a.type = "button"; a.id = "ipr-lgd-ab"; a.textContent = en() ? "Legend" : "Legenda";
      a.addEventListener("click", function () { H.classList.remove("ipr-lgd-fechada"); try { sessionStorage.removeItem("ipr_lgd_fechada"); } catch (z) {} });
      D.body.appendChild(a);
    }
  }
  // ───────── perfil imobiliário: o que se vê fica nos locais ─────────
  var VISTOS = {};
  try { VISTOS = JSON.parse(localStorage.getItem("ipr_imob_vistos") || "{}") || {}; } catch (e) { VISTOS = {}; }
  function desenho() {
    var m = W.__ipe && W.__ipe.mapa, cs = (m && m._controls) || [];
    for (var i = 0; i < cs.length; i++) if (cs[i] && typeof cs[i].getAll === "function") return cs[i];
    return null;
  }
  function chave(g) { var t = JSON.stringify(g.coordinates), h = 0; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return g.type + ":" + h; }
  function nomeDe(f) {
    var p = f.properties || {}, ref = p.ref || p.nic || "";
    if (/^[A-Z]{3}\d{9}$/.test(ref)) {
      var r = W.__iprArtigoDe ? W.__iprArtigoDe(ref, p.dicofre) : null;
      return r ? "art. " + r.artigo + " · sec. " + r.seccao : ref;
    }
    return "";
  }
  function guardarVistos() {
    if (!H.classList.contains("ipr-imob")) return;
    var d = desenho(), L = W.__ipe && W.__ipe.locais; if (!d || !L || typeof L.juntar !== "function") return;
    var fs; try { fs = d.getAll().features || []; } catch (e) { return; }
    var novos = 0;
    fs.forEach(function (f) {
      var g = f && f.geometry; if (!g || (g.type !== "Polygon" && g.type !== "MultiPolygon")) return;
      var k = chave(g); if (VISTOS[k]) return;
      var c = g.type === "Polygon" ? g.coordinates : g.coordinates[0];
      if (!c || !c[0] || c[0].length < 4) return;
      VISTOS[k] = Date.now(); novos++;
      try { L.juntar("area", c, nomeDe(f) || undefined); } catch (e) {}
    });
    if (novos) try { localStorage.setItem("ipr_imob_vistos", JSON.stringify(VISTOS)); } catch (e) {}
  }
  setInterval(guardarVistos, 2500);

  // ───────── caixas claras no painel da direita passam a escuro ─────────
  function claro(c) {
    var m = String(c || "").match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/); if (!m) return false;
    if (m[4] !== undefined && +m[4] < 0.5) return false;
    return (0.2126 * m[1] + 0.7152 * m[2] + 0.0722 * m[3]) > 200;
  }
  function escurecer() {
    if (!H.classList.contains("ipr-arr")) return;
    var raiz = D.getElementById("ipe-dir"); if (!raiz) return;
    [].forEach.call(raiz.querySelectorAll("div,section,article,table,label,li,details,form,fieldset"), function (el) {
      if (el.classList.contains("ipr-escuro")) return;
      try { if (claro(getComputedStyle(el).backgroundColor)) el.classList.add("ipr-escuro"); } catch (e) {}
    });
  }
  var tmo = 0;
  function tudo() { clearTimeout(tmo); tmo = setTimeout(function () { marcar(); arrumarBarra(); separadoresVazios(); imob(); legenda(); escurecer(); }, 150); }
  W.addEventListener("resize", tudo); W.addEventListener("orientationchange", tudo);
  new MutationObserver(tudo).observe(D.body || H, { childList: true, subtree: true });
  new MutationObserver(tudo).observe(H, { attributes: true, attributeFilter: ["class"] });
  tudo();
})();
