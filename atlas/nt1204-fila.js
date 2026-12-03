/* IPR Atlas · Fila de janelas (03/12/2026). Terracrua Design.
   Pedido do Nuno (03/12, 22h38): «as janelas saltam de um lado para o outro». Teste de 03/12 (visitante): ao abrir o Atlas no
   telemóvel apareciam até cinco janelas umas por cima das outras (boas-vindas do Explorer, «Melhor no computador», aviso das
   ferramentas do Intelligence, formulário «sem o mapa» quando o mapa não abre, cookies); no computador, as boas-vindas e o
   formulário «sem o mapa» ao mesmo tempo. Cada script abria a sua sem saber das outras.
   Aqui as janelas de entrada passam a abrir uma de cada vez, pela ordem abaixo; a seguinte só aparece quando a anterior se
   fecha. A barra dos cookies não entra na fila (fica sempre). No telemóvel, o aviso das ferramentas do Intelligence não volta a
   aparecer se «Melhor no computador» já apareceu nesta visita (dizem o mesmo).
   Desligar: ?fila=0 ou localStorage ipr_fila_off = 1. Diagnóstico: window.__iprFilaJan. */
(function () {
  "use strict";
  var w = window, d = document;
  try { if (/[?&]fila=0(&|$)/.test(location.search) || w.localStorage.getItem("ipr_fila_off") === "1") return; } catch (e) {}
  if (w.__iprFilaJan) return;
  var ORDEM = ["tcd-pb", "ipr-convj", "ipr-ini", "ipr-exm-bv", "ipr-aviso-movel", "ipr-tl-aviso"];
  var D = w.__iprFilaJan = { aberta: null, espera: [], vistas: {} };
  var st = d.createElement("style");
  st.id = "ipr-fila-css";
  st.textContent = "[data-ipr-fila=espera]{visibility:hidden!important;pointer-events:none!important;opacity:0!important}";
  (d.head || d.documentElement).appendChild(st);
  var movel = false;
  try { movel = w.matchMedia("(max-width: 820px)").matches; } catch (e) {}
  function sessao(k, v) { try { if (v === undefined) return w.sessionStorage.getItem(k); w.sessionStorage.setItem(k, v); } catch (e) {} return null; }
  function aberta(el) { // aberta pelo seu próprio script (ignora o nosso esconder)
    if (!el || !el.isConnected || el.hidden) return false;
    var cs = getComputedStyle(el);
    if (cs.display === "none") return false;
    if (el.getAttribute("data-ipr-fila") !== "espera" && (cs.visibility === "hidden" || +cs.opacity < 0.05)) return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }
  function esperar(el) { if (el.getAttribute("data-ipr-fila") !== "espera") el.setAttribute("data-ipr-fila", "espera"); }
  function soltar(el) { if (el.hasAttribute("data-ipr-fila")) el.removeAttribute("data-ipr-fila"); }
  function correr() {
    var primeira = null, espera = [];
    for (var i = 0; i < ORDEM.length; i++) {
      var id = ORDEM[i], el = d.getElementById(id);
      if (!el) continue;
      if (!aberta(el)) { soltar(el); continue; }
      if (id === "ipr-tl-aviso" && movel && (D.vistas["ipr-aviso-movel"] || sessao("ipr_fila_movel"))) { esperar(el); espera.push(id); continue; }
      if (!primeira) { primeira = id; soltar(el); D.vistas[id] = 1; if (id === "ipr-aviso-movel") sessao("ipr_fila_movel", "1"); }
      else { esperar(el); espera.push(id); }
    }
    D.aberta = primeira; D.espera = espera;
  }
  var pend = 0;
  function agendar() { if (pend) return; pend = 1; requestAnimationFrame(function () { pend = 0; try { correr(); } catch (e) {} }); }
  new MutationObserver(function (l) {
    for (var i = 0; i < l.length; i++) {
      var m = l[i];
      if (m.type === "attributes" && m.attributeName === "data-ipr-fila") continue;
      agendar(); return;
    }
  }).observe(d.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style", "hidden", "open", "data-ipr-fila"] });
  d.addEventListener("click", function () { setTimeout(agendar, 50); }, true);
  d.addEventListener("keydown", function () { setTimeout(agendar, 50); }, true);
  agendar();
})();
