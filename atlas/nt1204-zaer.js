/* IPR Atlas · Zonas de Aceleração da Implantação de Energias Renováveis (ZAER) aprovadas. Terracrua Design.
   Pedido do Nuno (04/12/2026, 11h34: «essas fontes todas, isso tem que estar disponível para os municípios também»).
   Fonte: PSZAER, Resolução do Conselho de Ministros n.º 172-A/2026, de 25 de Agosto; modelo territorial publicado no SNIT
   (DGT), serviço WMS SDISNITWMSPSZAER65_0101-1824_4204_1, ficha SNIG 6130dfbe-6905-4cfc-ac34-0b2f8bdb4b21 (02/09/2026).
   Duas camadas: eólico e solar fotovoltaico. O SNIT não responde ao browser (sem CORS): os mosaicos passam pelo relé do site
   (rota tcd/v1/wms/zaer_eolico e zaer_solar, módulo m94501), como as servidões SRUP.
   Mesmo padrão do nt1117-paer.js: só acrescenta ao catálogo por IPRViz.juntar; não mexe no viz.js nem no app.js.
   Grupo Solo, subgrupo «Energias renováveis (ZAER aprovadas)», ao lado dos PAER. Desligar: ?zaer=0. */
(function () {
  "use strict";
  var W = window;
  if (/[?&]zaer=0(&|$)/.test(location.search) || W.__iprZaer1204) return; W.__iprZaer1204 = 1;
  var SUB = ["Energias renováveis (ZAER aprovadas)", "Renewable energy (approved acceleration areas)"];
  var FONTE = "Fonte: Direção-Geral do Território (DGT) · SNIT · PSZAER (RCM n.º 172-A/2026)";
  var NOTA = "Modelo territorial do PSZAER. O regime das ZAER só se aplica depois de integrado no PDM. Prevalece o publicado em Diário da República.";
  var NOTA_EN = "PSZAER territorial model. The ZAER regime only applies once included in the municipal plan (PDM). What is published in the Diário da República prevails.";
  // [id, nome pt, nome en, src do relé, cor]
  var C = [
    ["zaer_eol", "ZAER · eólico", "Acceleration areas · wind", "zaer_eolico", "#1565c0"],
    ["zaer_sol", "ZAER · solar fotovoltaico", "Acceleration areas · solar PV", "zaer_solar", "#f9a825"]
  ];
  function registar() {
    var V = W.IPRViz; if (!V || typeof V.juntar !== "function" || !V.catalogo) return false;
    var ja = {}; V.catalogo.forEach(function (e) { if (e && e.id) ja[e.id] = 1; });
    C.forEach(function (d) {
      if (ja[d[0]]) return;
      var e = { id: d[0], g: "solo", sub: SUB[0], subEn: SUB[1], n: d[1], en: d[2], t: "wmsp", src: d[3], lic: "v",
                op: 0.7, cor: d[4], minz: 7, srup: 1, fonte: FONTE, nota: NOTA, notaEn: NOTA_EN };
      e._sub = SUB[0];
      V.juntar(e);
    });
    return true;
  }
  (function vez(n) { try { if (registar()) return; } catch (e) {} if (n < 60) setTimeout(function () { vez(n + 1); }, 100); })(0);
})();
