/* IPR Atlas · Estado da página em classes (04/12/2026, reestruturação, fase 2). Terracrua Design.
   Substitui os dois remendos anti-:has (sem-has.js de 05/11 e nt1204-semhas.js de 03/12). As regras de estilo que diziam
   «body:has(#x) …», «html:has(…) …» ou «#ipe:has(…) …» obrigavam o navegador a reavaliar a página inteira a cada mudança;
   foram reescritas na origem para ler uma classe (ipr-h-*) no mesmo elemento, com a mesma especificidade. Este ficheiro
   mantém essas classes: no máximo uma verificação por imagem, só com procuras simples. Diagnóstico: window.__iprEstado(). */
(function () {
  "use strict";
  var W = window, D = document;
  if (W.__iprEstadoOn) return; W.__iprEstadoOn = 1;
  // [sujeito, classe, condição]: o sujeito leva a classe enquanto tiver um descendente que cumpra a condição.
  var L = [
    ["html", "ason", "#ipe.ipr-as-on"], ["html", "cpct", "#ipr-cp-ct"], ["html", "cpvt", "#ipr-cp-vt"], ["html", "nav", "#ipr-nav"],
    ["html", "toolsnav", "#ipe .ipe-tools .ipr-nav"], ["html", "pagatlas", "body.page-id-14581"],
    ["body", "painel", "a.ipr-painel"], ["body", "pf", "#ipr-pf"], ["body", "pl", "#ipr-pl"], ["body", "aspn", "#ipr-as-pn"],
    ["body", "cpct", "#ipr-cp-ct"], ["body", "cpvt", "#ipr-cp-vt"], ["body", "escg", ".ipe-escg"], ["body", "fgflut", "#ipr-fg-flut.on"],
    ["body", "dirab", "#ipe-dir.aberto"], ["body", "cookies", "#tcdck:not([hidden])"],
    ["#ipe", "ipcloc", "#ipc-loc"], ["#ipe", "dirab2", ".ipe-dir.aberto"],
    ["#ipe-cam", "arv", ".ipr-arv"],
    [".ipe-sb", "mbvis", "#ipr-mb:not([hidden])"], [".ipe-sb", "mbnada", "#ipr-mb.ipr-tp-nada"]
  ];
  var voltas = 0, pend = 0;
  function alvos(s) {
    if (s === "html") return [D.documentElement];
    if (s === "body") return D.body ? [D.body] : [];
    if (s.charAt(0) === "#") { var e = D.getElementById(s.slice(1)); return e ? [e] : []; }
    return D.querySelectorAll(s);
  }
  function ver() {
    pend = 0; voltas++;
    for (var i = 0; i < L.length; i++) {
      var a = alvos(L[i][0]), c = "ipr-h-" + L[i][1];
      for (var k = 0; k < a.length; k++) {
        var sim = !!a[k].querySelector(L[i][2]);
        if (a[k].classList.contains(c) !== sim) a[k].classList.toggle(c, sim);
      }
    }
  }
  function pedir() {
    if (pend) return; pend = 1;
    if (D.visibilityState === "hidden" || !W.requestAnimationFrame) setTimeout(ver, 50); else requestAnimationFrame(ver);
  }
  ver();
  try {
    new MutationObserver(pedir).observe(D.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "hidden"] });
  } catch (e) {}
  D.addEventListener("DOMContentLoaded", ver);
  W.__iprEstado = function () {
    var r = { voltas: voltas, activas: [] };
    L.forEach(function (x) { var a = alvos(x[0]); for (var k = 0; k < a.length; k++) if (a[k].classList.contains("ipr-h-" + x[1])) r.activas.push(x[0] + " · " + x[1]); });
    return r;
  };
})();
