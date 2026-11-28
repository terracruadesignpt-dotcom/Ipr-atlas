/* IPR Atlas · nt1128-estavel.js (28/11/2026). Terracrua Design. Carregado em linha no <head> pelo módulo m112804.
   Queixa do Nuno, 28/11/2026: «quando ligo no iPhone os ecrãs saltam todos e parece tudo instável».
   Causas encontradas no ajustes.js e companhia:
   1. No Safari do iPhone a barra de endereço encolhe e cresce ao tocar no mapa; cada vez muda o innerHeight em
      cerca de 80 px e dispara «resize». Há 19 ouvintes de resize e uma dúzia de relógios (700 ms a 2 s) que
      voltam a pôr painéis, legenda e botões com base no innerHeight; tudo se mexe ao mesmo tempo.
   2. Ao tocar num campo de texto com letra abaixo de 16 px o Safari amplia a página; ao sair, salta de volta.
   3. O arrasto no fim de um painel puxa a página inteira (elástico) e o mapa dá um solavanco.
   O que se faz, só no iPhone e iPad (o computador fica igual):
   a) innerHeight passa a dar a altura estável do ecrã (a do esqueleto da página, que o Safari não muda com a barra);
      o teclado continua a ver-se pelo visualViewport, como já faziam o ajustes.js e o m91764.
   b) Ouvintes de «resize» da janela: só correm quando muda a largura (rodar o telefone) ou a altura muda mais de
      140 px; e correm uma só vez, 160 ms depois de o ecrã parar, em vez de a cada passo da barra.
   c) Campos de texto com 16 px no iPhone (sem ampliação ao tocar) e sem elástico na página.
   Desligar: ?estavel=0 no endereço, ou localStorage ipr_estavel = 0. */
(function () {
  "use strict";
  var W = window, D = document;
  if (W.__iprEstavel) return;
  try {
    if (/[?&]estavel=0/.test(location.search) || W.localStorage.getItem("ipr_estavel") === "0") return;
  } catch (e) {}
  var ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (!ios) return;
  W.__iprEstavel = "1.0";

  // c) letra dos campos e elástico
  try {
    var st = D.createElement("style");
    st.id = "ipr-estavel";
    st.textContent = "html,body{overscroll-behavior:none;-webkit-text-size-adjust:100%;text-size-adjust:100%}" +
      "input[type=text],input[type=search],input[type=email],input[type=tel],input[type=number],input[type=url],input[type=password],input:not([type]),textarea,select{font-size:16px!important}" +
      "#ipe,#ipe *{-webkit-tap-highlight-color:transparent}";
    (D.head || D.documentElement).appendChild(st);
  } catch (e) {}

  // a) altura estável
  var real = Object.getOwnPropertyDescriptor(W, "innerHeight") || Object.getOwnPropertyDescriptor(Object.getPrototypeOf(W), "innerHeight");
  function alturaReal() { try { return real && real.get ? real.get.call(W) : D.documentElement.clientHeight; } catch (e) { return D.documentElement.clientHeight; } }
  function alturaEstavel() {
    var h = D.documentElement ? D.documentElement.clientHeight : 0, r = alturaReal();
    // clientHeight é a altura com a barra aberta e não muda quando ela encolhe; se vier estranha, usa a real.
    return h > 200 && Math.abs(h - r) < 160 ? h : r;
  }
  try { Object.defineProperty(W, "innerHeight", { configurable: true, get: alturaEstavel }); } catch (e) {}

  // b) resize filtrado e agrupado
  var add = W.addEventListener, rem = W.removeEventListener, fila = [], mapa = new Map(), t = 0;
  var ultW = W.innerWidth, ultH = alturaReal();
  function correr() {
    t = 0;
    var w = W.innerWidth, h = alturaReal();
    if (w === ultW && Math.abs(h - ultH) <= 140) return; // só a barra do Safari: nada a fazer
    ultW = w; ultH = h;
    var ev; try { ev = new Event("resize"); } catch (e) { ev = { type: "resize" }; }
    fila.slice().forEach(function (f) { try { typeof f === "function" ? f.call(W, ev) : f.handleEvent(ev); } catch (e) { setTimeout(function () { throw e; }); } });
  }
  add.call(W, "resize", function () { if (t) clearTimeout(t); t = setTimeout(correr, 160); });
  add.call(W, "orientationchange", function () { ultW = -1; if (t) clearTimeout(t); t = setTimeout(correr, 250); });
  W.addEventListener = function (tipo, f, o) {
    if (tipo === "resize" && f) { if (fila.indexOf(f) < 0) { fila.push(f); mapa.set(f, 1); } return; }
    return add.apply(this, arguments);
  };
  W.removeEventListener = function (tipo, f, o) {
    if (tipo === "resize" && mapa.has(f)) { var i = fila.indexOf(f); if (i >= 0) fila.splice(i, 1); mapa.delete(f); return; }
    return rem.apply(this, arguments);
  };
  // onresize atribuído directamente também entra na fila
  try {
    var on = null;
    Object.defineProperty(W, "onresize", { configurable: true, get: function () { return on; }, set: function (f) {
      if (on) { var i = fila.indexOf(on); if (i >= 0) fila.splice(i, 1); }
      on = typeof f === "function" ? f : null; if (on) fila.push(on);
    } });
  } catch (e) {}
})();
