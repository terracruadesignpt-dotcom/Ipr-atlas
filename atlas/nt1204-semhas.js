/* IPR Atlas · Sem :has (03/12/2026). Terracrua Design.
   Pedido do Nuno (03/12, 20h57 e 21h55): «o site está cheio de bugs… corre os testes todos».
   Medição no Chrome (perfil Intelligence, 11 500 elementos): cada mudança no DOM custava 150 a 230 ms de recálculo de estilo,
   e o custo cresce com o número de regras CSS com :has() (eram 92): tirando-as todas, desce para menos de 1 ms. Com dezenas de
   scripts a mexer na página, o processador ficava 90 % do tempo ocupado.
   Isto troca, nas folhas de estilo, cada «X:has(Y)» por uma classe «.iprg-N» e põe essa classe nos elementos que cumprem
   «X:has(Y)», calculado por querySelectorAll depois de haver mudanças (no máximo de 120 em 120 ms, ou 4 vezes o que a última volta custou, ou de 2 em 2 s com o Atlas parado; v2) (o resultado visual é o mesmo).
   Ficam como estão as regras com :hover/:focus/:checked/:active dentro do :has (não geram mudanças no DOM) e as que não se
   conseguem ler. Folhas novas (scripts que juntam <style>) são tratadas quando aparecem.
   Medido no Chrome do Nuno (03/12, 22h20): mudança no DOM de 91 ms para 2 ms; parado, ocupado 1,7 s em 30 s (antes 25 s em 33 s).
   Desligar: ?semhas2=0 ou localStorage ipr_semhas2_off = 1. Diagnóstico: window.__iprSemHas2(). */
(function () {
  "use strict";
  var w = window, d = document;
  try { if (/[?&]semhas2=0(&|$)/.test(location.search) || w.localStorage.getItem("ipr_semhas2_off") === "1") return; } catch (e) {}
  if (w.__iprSemHas2On) return; w.__iprSemHas2On = 1;
  try { if (!w.CSS || !CSS.supports("selector(:has(a))")) return; } catch (e) { return; }
  var conds = [], porChave = {}, feitas = typeof WeakSet == "function" ? new WeakSet() : null, trocadas = 0, falhas = 0;
  var pend = 0, folhas = true, custo = 0, voltas = 0;
  var VIVO = /:(hover|focus|focus-visible|focus-within|checked|active|target|playing|paused)\b/;

  function partir(s) { // separa por vírgulas de topo
    var r = [], n = 0, ini = 0, q = "";
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (q) { if (c === q) q = ""; continue; }
      if (c === '"' || c === "'") q = c;
      else if (c === "(" || c === "[") n++;
      else if (c === ")" || c === "]") n--;
      else if (c === "," && n === 0) { r.push(s.slice(ini, i).trim()); ini = i + 1; }
    }
    r.push(s.slice(ini).trim());
    return r.filter(Boolean);
  }
  function fecho(s, i) { // i aponta para "("; devolve o índice do ")" correspondente
    var n = 0, q = "";
    for (var k = i; k < s.length; k++) {
      var c = s[k];
      if (q) { if (c === q) q = ""; continue; }
      if (c === '"' || c === "'") q = c;
      else if (c === "(") n++;
      else if (c === ")" && --n === 0) return k;
    }
    return -1;
  }
  function inicioComposto(s, i) { // recua até ao combinador de topo antes da posição i
    var n = 0;
    for (var k = i - 1; k >= 0; k--) {
      var c = s[k];
      if (c === ")" || c === "]") n++;
      else if (c === "(" || c === "[") n--;
      else if (n === 0 && (c === " " || c === ">" || c === "+" || c === "~")) return k + 1;
    }
    return 0;
  }
  function cond(q) {
    if (porChave[q] != null) return conds[porChave[q]];
    try { d.querySelector(q); } catch (e) { return null; }
    var c = { q: q, cls: "iprg-" + conds.length, els: [] };
    porChave[q] = conds.length; conds.push(c);
    return c;
  }
  // troca o primeiro :has( (ou :not(:has()) dentro de um selector simples; devolve null se não der
  function trocarUm(sel) {
    var i = sel.indexOf(":has(");
    if (i < 0) return null;
    var neg = sel.slice(Math.max(0, i - 5), i) === ":not(";
    var a = i + 4, b = fecho(sel, a);
    if (b < 0) return null;
    var arg = sel.slice(a + 1, b);
    if (VIVO.test(arg) || arg.indexOf(":has(") >= 0) return null;
    var ini, fim, antes, depois, composto;
    if (neg) {
      var na = i - 5, nb = fecho(sel, na + 4);
      if (nb !== b + 1) return null;
      ini = inicioComposto(sel, na);
      composto = sel.slice(ini, na) + sel.slice(nb + 1, (function () { var k = nb + 1, n = 0; for (; k < sel.length; k++) { var c = sel[k]; if (c === "(" || c === "[") n++; else if (c === ")" || c === "]") n--; else if (n === 0 && (c === " " || c === ">" || c === "+" || c === "~")) break; } return k; })());
      antes = sel.slice(0, na); depois = sel.slice(nb + 1);
    } else {
      ini = inicioComposto(sel, i);
      antes = sel.slice(0, i); depois = sel.slice(b + 1);
    }
    var prefixo = sel.slice(0, ini);
    // composto do sujeito, sem pseudo-elementos, para a consulta
    var fimComp = (function () { var k = b + 1, n = 0; for (; k < sel.length; k++) { var c = sel[k]; if (c === "(" || c === "[") n++; else if (c === ")" || c === "]") n--; else if (n === 0 && (c === " " || c === ">" || c === "+" || c === "~")) break; } return k; })();
    var comp = (neg ? sel.slice(ini, i - 5) + sel.slice(b + 2, fimComp) : sel.slice(ini, i) + sel.slice(b + 1, fimComp));
    comp = comp.replace(/::?(before|after|placeholder|marker|selection|first-line|first-letter|backdrop|-webkit-[\w-]+)$/i, "");
    if (/:has\(/.test(comp)) comp = comp.replace(/:not\(:has\([^()]*\)\)|:has\([^()]*\)/g, "");
    var q = (prefixo + (comp || "*")).trim() + ":has(" + arg + ")";
    if (/::/.test(q)) return null;
    var c = cond(q);
    if (!c) return null;
    return antes + (neg ? ":not(." + c.cls + ")" : "." + c.cls) + depois;
  }
  function trocarSel(sel) {
    var partes = partir(sel), mudou = false;
    for (var p = 0; p < partes.length; p++) {
      var s = partes[p], g = 0, t;
      while (s.indexOf(":has(") >= 0 && g++ < 6 && (t = trocarUm(s))) { s = t; mudou = true; }
      partes[p] = s;
    }
    return mudou ? partes.join(", ") : null;
  }
  function folha(sh) {
    if (!sh || (feitas && feitas.has(sh))) return;
    var rs; try { rs = sh.cssRules; } catch (e) { return; }
    if (!rs) return;
    feitas && feitas.add(sh);
    (function andar(lista, dono) {
      for (var i = 0; i < lista.length; i++) {
        var r = lista[i];
        if (r.cssRules && !r.selectorText) { andar(r.cssRules, r); continue; }
        if (!r.selectorText || r.selectorText.indexOf(":has(") < 0) continue;
        var novo = trocarSel(r.selectorText);
        if (!novo) continue;
        var antes = r.selectorText; try { r.selectorText = novo; } catch (e) {} if (r.selectorText !== antes) trocadas++; else falhas++;
      }
    })(rs, sh);
  }
  function folhasTodas() { for (var i = 0; i < d.styleSheets.length; i++) folha(d.styleSheets[i]); }
  function actualizar() {
    var t0 = performance.now();
    for (var i = 0; i < conds.length; i++) {
      var c = conds[i], novos;
      try { novos = d.querySelectorAll(c.q); } catch (e) { continue; }
      var arr = Array.prototype.slice.call(novos), velhos = c.els;
      for (var k = 0; k < velhos.length; k++) if (arr.indexOf(velhos[k]) < 0) velhos[k].classList.remove(c.cls);
      for (k = 0; k < arr.length; k++) if (!arr[k].classList.contains(c.cls)) arr[k].classList.add(c.cls);
      c.els = arr;
    }
    custo += performance.now() - t0; voltas++;
  }
  var ultimaVolta = 0, ultimaDuracao = 0, tPend = 0;
  function agendar() {
    if (pend) return;
    var parado = w.__iprCalmo && w.__iprCalmo.parado && w.__iprCalmo.parado();
    var minimo = Math.max(120, 4 * ultimaDuracao, parado ? 2000 : 0);
    var espera = Math.max(0, minimo - (Date.now() - ultimaVolta));
    pend = 1;
    tPend = setTimeout(function () { tPend = 0; requestAnimationFrame(correr); }, espera);
  }
  ["pointerdown", "keydown", "touchstart", "wheel"].forEach(function (t) {
    w.addEventListener(t, function () { if (tPend) { clearTimeout(tPend); tPend = 0; requestAnimationFrame(correr); } }, { capture: true, passive: true });
  });
  function correr() {
    {
      pend = 0; ultimaVolta = Date.now();
      if (folhas) { folhas = false; try { folhasTodas(); } catch (e) {} }
      var t1 = performance.now();
      try { actualizar(); } catch (e) {}
      ultimaDuracao = performance.now() - t1;
    }
  }
  new MutationObserver(function (l) {
    var util = false;
    for (var i = 0; i < l.length; i++) {
      var m = l[i];
      if (m.type === "attributes" && m.attributeName === "style") continue;
      util = true;
      if (m.type === "childList") {
        var t = m.target;
        if (t && (t.nodeName === "STYLE" || t.nodeName === "HEAD")) folhas = true;
        for (var k = 0; k < m.addedNodes.length; k++) {
          var n = m.addedNodes[k];
          if (n.nodeName === "STYLE" || n.nodeName === "LINK") { folhas = true; if (n.nodeName === "LINK") n.addEventListener("load", function () { folhas = true; agendar(); }); }
        }
      }
    }
    if (util) agendar();
  }).observe(d.documentElement || d, { childList: true, subtree: true, characterData: true, attributes: true });
  w.addEventListener("load", function () { folhas = true; agendar(); });
  folhasTodas(); actualizar();
  w.__iprSemHas2 = function () {
    var resta = 0;
    for (var i = 0; i < d.styleSheets.length; i++) { try { (function a(l) { for (var k = 0; k < l.length; k++) { var r = l[k]; if (r.cssRules && !r.selectorText) a(r.cssRules); else if (r.selectorText && r.selectorText.indexOf(":has(") >= 0) resta++; } })(d.styleSheets[i].cssRules); } catch (e) {} }
    return { condicoes: conds.length, trocadas: trocadas, falhas: falhas, restamComHas: resta, voltas: voltas, msPorVolta: voltas ? Math.round(custo / voltas * 10) / 10 : 0 };
  };
})();
