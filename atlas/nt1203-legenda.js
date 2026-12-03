/* IPR Atlas · Painel «Camadas ligadas» (a legenda das camadas): sai do meio do mapa, deixa de piscar e tem um X para fechar.
   Nuno, 03/12/2026, 15h12 (vídeo da chamada com a AGUIARFLORESTA): «Essa legenda irritante tem que sair daí, tem que parar
   de piscar e tem que ter um X para fechar. Nem toda a gente quer ver a legenda.»
   - Lugar: encostado à coluna da esquerda, logo abaixo do topo, em vez de abrir a meio do mapa por baixo do botão.
   - Piscar: ao mexer no mapa a lista é refeita e a caixa encolhia e voltava a crescer (847 → 607 → 847 px). Enquanto a lista
     é refeita, a altura fica presa e a posição do deslizador é reposta; solta 900 ms depois da última mudança.
   - X: no cabeçalho do painel; fecha como o Esc (o mesmo caminho do barra-esq.js). O painel só abre quando se pede.
   Desligar: ?legenda=0 ou localStorage ipr_leg_off = 1. Terracrua Design. */
(function () {
  "use strict";
  var W = window, D = document;
  try { if (/[?&]legenda=0(&|$)/.test(location.search) || W.localStorage.getItem("ipr_leg_off") === "1") return; } catch (e) {}
  if (W.__iprLegPainel) return; W.__iprLegPainel = 1;

  function en() { return (W.IPR_LINGUA || "pt") === "en"; }
  var st = D.createElement("style");
  st.textContent = "#ipr-be-cqp .nl-cab{position:sticky;top:0;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:8px;"
    + "padding:8px 8px 8px 12px;background:var(--p1,#14200F);border-bottom:1px solid var(--ln,#2E3A26);font-size:12px;letter-spacing:.04em;text-transform:uppercase;opacity:.95}"
    + "#ipr-be-cqp .nl-x{all:unset;cursor:pointer;width:28px;height:28px;display:grid;place-items:center;border-radius:6px;font-size:20px;line-height:1;color:inherit}"
    + "#ipr-be-cqp .nl-x:hover,#ipr-be-cqp .nl-x:focus-visible{background:rgba(255,255,255,.1);outline:none}"
    + "#ipr-be-cqp.nl-preso *{transition:none!important;animation:none!important}";
  D.head.appendChild(st);

  function cqp() { return D.getElementById("ipr-be-cqp"); }
  function fechar() {
    var p = cqp(); if (!p || p.hidden) return;
    D.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    if (!p.hidden) { p.hidden = true; var b = D.getElementById("ipr-be-cq-b"); if (b) b.setAttribute("aria-expanded", "false"); }
  }
  function cabecalho(p) {
    var c = p.querySelector(":scope > .nl-cab");
    if (!c) {
      c = D.createElement("div"); c.className = "nl-cab";
      var s = D.createElement("span"); var x = D.createElement("button");
      x.type = "button"; x.className = "nl-x"; x.textContent = "×";
      x.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); fechar(); });
      c.appendChild(s); c.appendChild(x);
    }
    var tx = en() ? "Layers on" : "Camadas ligadas", tt = en() ? "Close" : "Fechar";
    var sp = c.firstChild, xb = c.lastChild;
    if (sp.textContent !== tx) sp.textContent = tx;
    if (xb.getAttribute("aria-label") !== tt) { xb.setAttribute("aria-label", tt); xb.title = tt; }
    if (p.firstElementChild !== c) p.insertBefore(c, p.firstChild);
  }
  function colocar(p) {
    var esq = D.querySelector("#ipe-esq"), top = D.querySelector("#ipe header.ipe-top");
    var re = esq ? esq.getBoundingClientRect() : null, rt = top ? top.getBoundingClientRect() : { bottom: 52 };
    var L = 16;
    if (re && re.width > 40 && re.right < W.innerWidth * 0.6) L = Math.round(re.right + 10);
    var w = p.offsetWidth || 340; if (L + w > W.innerWidth - 16) L = Math.max(16, W.innerWidth - w - 16);
    var T = Math.round(rt.bottom + 10);
    var Hm = Math.max(220, Math.round((W.innerHeight - T - 70)));
    if (p.style.left !== L + "px") p.style.setProperty("left", L + "px", "important");
    if (p.style.top !== T + "px") p.style.setProperty("top", T + "px", "important");
    p.style.setProperty("max-height", Hm + "px", "important");
  }

  // não piscar: altura presa e deslizador reposto enquanto a lista é refeita
  var preso = 0, alt = 0, desl = 0, mo = null, vigiado = null;
  function prender(p) {
    if (!preso) { alt = p.offsetHeight; desl = p.scrollTop; if (alt > 60) { p.style.setProperty("min-height", alt + "px", "important"); p.classList.add("nl-preso"); } }
    clearTimeout(preso);
    preso = setTimeout(function () { preso = 0; p.style.removeProperty("min-height"); p.classList.remove("nl-preso"); }, 900);
    W.requestAnimationFrame(function () { if (preso && Math.abs(p.scrollTop - desl) > 2 && p.scrollHeight > desl) p.scrollTop = desl; });
  }
  function vigiar(p) {
    if (vigiado === p || !W.MutationObserver) return;
    if (mo) mo.disconnect();
    mo = new MutationObserver(function (l) {
      if (p.hidden) return;
      for (var i = 0; i < l.length; i++) { if (l[i].type === "childList" && (l[i].removedNodes.length || l[i].addedNodes.length)) { prender(p); break; } }
    });
    mo.observe(p, { childList: true, subtree: true });
    p.addEventListener("scroll", function () { if (!preso) desl = p.scrollTop; }, { passive: true });
    vigiado = p;
  }

  var aberto = false, ult = 0;
  function volta() {
    var p = cqp(); if (!p) return;
    vigiar(p);
    if (p.hidden) { aberto = false; return; }
    cabecalho(p);
    if (!aberto) { aberto = true; colocar(p); setTimeout(function () { if (!p.hidden) colocar(p); }, 80); }
  }
  // o painel abre quando o botão é carregado: verificar logo a seguir aos cliques e de 300 em 300 ms (com limite)
  D.addEventListener("click", function () { setTimeout(volta, 20); setTimeout(volta, 120); }, true);
  W.addEventListener("resize", function () { var p = cqp(); if (p && !p.hidden) colocar(p); });
  (function ciclo() { var a = Date.now(); if (a - ult >= 250) { ult = a; try { volta(); } catch (e) {} } setTimeout(ciclo, 300); })();
})();
