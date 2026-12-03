/* IPR Atlas · entidade.js (12/11/2026; cópia do Núcleo com as correcções de 19/11: pontos 15, 16 e 17 da fila, Bernardo 18/11; 3/12: «Fechar» guarda as alterações e o perfil já escolhido não repõe os módulos, Bernardo 20/11). Terracrua Design. Só acrescenta; não mexe noutros ficheiros.
   3/12/2026, 18h31 (Nuno: «avançar com isso tudo, publicar já hoje»): revisão do configurador. O primeiro passo passa a ser o
   tipo de organização (os 14 tipos do m94400 e «Outro», com frase obrigatória); os módulos arrumam-se nas famílias do painel de
   camadas, com módulos novos que lêem o catálogo por grupo e subgrupo (cheias, relevo fino, PDM municipal, SRUP, energia, PAER,
   geologia, minas, floresta, habitats ZEC, clima, ambiente, OpenStreetMap); filtros por família, fonte, zona e nome; blocos
   «ligados», «sugeridos» e «mais»; Bacias e Repovoamento só aparecem a quem interessam. O tipo guarda-se pelo m120141.
   3/12/2026, 18h57 (Nuno: «Avança»): passo «Área» para todos (concelhos da CAOP ou a vista do mapa; as bacias ficam dentro dele),
   passo «Os nossos dados» (grupos da organização, grupos novos, grupos sensíveis), organizações filiadas no passo dos acessos.
   Nuno, 12/11/2026, 20h52: «Gostava de termos este assistente e que este assistente realmente funcione. [...] para este tipo
   de entidade, o painel vem [...] no bloco lateral direito. Da esquerda fica as camadas, o da direita fica o bloco de painel.
   [...] Quando uma pessoa seleciona, tem mesmo que aparecer.» Primeira entidade: ADXTUR (Aldeias do Xisto).
   Base: SOT-IPR v3.0, A Arquitectura Bioregional, Regras Canónicas do Método Terracrua Design, catálogo do viz.js.
   Só corre com window.IPR_ENTIDADE (módulo m91120, membros da entidade e administradores com ?entidade=<id>).
   1. Assistente de seis passos (perfil, bacias, módulos, repovoamento, acessos e mapa público, rever) guardado no site.
   2. Esquerda: a árvore de camadas mostra só as camadas dos módulos activos («Ver todas» repõe a árvore inteira).
   3. Direita: painel da entidade, um bloco por módulo, com as suas camadas para ligar e os indicadores (sem números
      inventados: o que só existe depois das auditorias diz «após a Fase 1»).
   Ligar ou desligar um módulo muda já a esquerda e a direita. A ordem não se configura: o design só abre com a água.
   Desligar: ?ent=0 ou localStorage ipr_ent_off = 1. */
(function () {
  "use strict";
  var W = window, D = document;
  try { if (/[?&]ent=0(&|$)/.test(location.search) || W.localStorage.getItem("ipr_ent_off") === "1") return; } catch (e) {}
  if (W.__iprEnt) return; W.__iprEnt = 1;

  // ---------- Administradores sem entidade escolhida: só um atalho para escolher ----------
  if (!W.IPR_ENTIDADE) {
    if (W.IPR_ENTIDADES && W.IPR_ENTIDADES.length) {
      espera(function () {
        var top = D.querySelector("#ipe .ipe-top"); if (!top || D.getElementById("ipr-ent-escolha")) return;
        var s = D.createElement("select"); s.id = "ipr-ent-escolha"; s.setAttribute("aria-label", "Abrir como entidade");
        s.innerHTML = '<option value="">Entidades…</option>' + W.IPR_ENTIDADES.map(function (e) { return '<option value="' + esc(e.id) + '">' + esc(e.nome) + "</option>"; }).join("");
        s.style.cssText = "margin-left:8px;background:#1d1f1a;color:#C3C5BC;border:1px solid #383A33;border-radius:2px;padding:4px 6px;font:500 12px Inter,sans-serif";
        s.addEventListener("change", function () { if (s.value) location.href = "/atlas/?entidade=" + encodeURIComponent(s.value); });
        top.appendChild(s);
      });
    }
    return;
  }
  var ENT = W.IPR_ENTIDADE, PODE = ENT.papel === "coordenacao";

  // ---------- Catálogo do configurador ----------
  var GRUPOS = [
    ["base", "Território e base", "Parte II · a bacia como unidade"],
    ["agua", "Água", "Parte II · estrutura natural"],
    ["solo", "Solo, vegetação e biodiversidade", "Parte II · capital natural"],
    ["fogo", "Fogo e risco", "SOT · risco integrado"],
    ["ord", "Ordenamento e condicionantes", "SOT · auditoria institucional"],
    ["hum", "Povoamento e presença humana", "Parte III · estrutura humana"],
    ["eco", "Economia e terra", "Parte I · estrutura financeira"],
    ["cult", "Cultura e memória", "Parte III · estrutura cultural"],
    ["repo", "Repovoamento", "Cap. 13-A · sequência do repovoamento"],
    ["des", "Design do sistema territorial", "SOT · Fase 3"],
    ["gov", "Governação e comunidade", "Partes IV e V"],
    ["obs", "Implementação e Observatório", "Parte VI · Fases 4 a 6"],
    ["agro", "Produção e rede agrícola", "Parte I · capital produtivo e circuitos curtos"]
  ];
  var AGRO = ENT.id === "agrobio";
  // Perfil próprio de cada entidade (módulo m91489): categorias, bacias, zona, papéis, módulos e grupos extra, textos.
  var X = (W.IPR_ENT_XS || {})[ENT.id] || {};
  if (X.grupos) X.grupos.forEach(function (g) { GRUPOS.splice(X.gruposAntes ? 1 : GRUPOS.length, 0, g); });
  if (AGRO) GRUPOS.splice(1, 0, GRUPOS.pop()); // numa associação agrícola, a produção vem logo a seguir ao território
  // ids = camadas do catálogo do viz.js; liga = as que se ligam ao aplicar (poucas, para o mapa não ficar pesado).
  var MOD = [
    {id: "delim", g: "base", n: "Delimitação de bacias e sub-bacias", d: "Bacias, sub-bacias e troços; limites administrativos só como referência", eb: "Finder", lock: 1, ids: ["bip_23", "bac_ib", "bac_troco", "l_bacias_l", "concelhos", "caop"], liga: ["bip_23", "bac_ib"], k: [["Bacias da entidade", "bacias"], ["Sub-bacias delimitadas", "f1"]]},
    {id: "base", g: "base", n: "Base cartográfica LiDAR", d: "Ortofoto, relevo, MDT, curvas, declives, exposição, geomorfologia", eb: "Analyzer", lock: 1, ids: ["f_ortosat", "r_somb", "r_curvas", "l_mdt", "l_curvas5", "l_declives", "l_exposicao", "l_geomorphons", "r_hipso"], liga: ["r_somb"], k: [["Cobertura LiDAR verificada", "f1"]]},
    {id: "hidro", g: "agua", n: "Hidrografia e escoamento", d: "Rede hidrográfica, linhas de água de Strahler, acumulação, escorrência, massas de água", eb: "Analyzer", ids: ["hidro", "hidro_g", "l_streams", "l_acumulacao", "l_escorrencia", "massas", "ma_ecol"], liga: ["hidro"], k: [["Km de linhas de água", "f1"], ["Galerias ripícolas em bom estado", "f1"]]},
    {id: "keyline", g: "agua", n: "Cumeadas, selas e humidade topográfica", d: "Festos, TWI, bacias LiDAR: base dos keypoints e keylines", eb: "Analyzer", ids: ["l_festos", "l_twi", "l_bacias_l"], k: []},
    {id: "infil", g: "agua", n: "Infiltração, precipitação e humidade do solo", d: "Número de escoamento, grupo hidrológico, precipitação, humidade das raízes", eb: "Analyzer", ids: ["cn", "scs", "esc_med", "precip", "erosiv", "n_gibs_humsolo", "etr"], k: [["Infiltração nas cabeceiras", "f1"]]},
    {id: "nasc", g: "agua", n: "Nascentes, captações e pontos de água", d: "Nascentes e fontes, pontos de água DFCI, captações, barragens e açudes", eb: "Analyzer", ids: ["o_aguapts", "icnfpa", "apasub", "capt_p", "capt_sup", "barragens"], k: [["Nascentes activas no fim do Verão", "f1"]]},
    {id: "cheias", g: "agua", n: "Cheias e simulador de água", d: "Zonas inundáveis, marcas e cotas de cheia, estações; o simulador corre no Atlas", eb: "Synthesis", ids: ["inund20", "inund100", "arpsi", "marcas", "cotas_cheia", "hidrom"], k: [["Última simulação", "f1"]]},
    {id: "solos", g: "solo", n: "Solos e erosão", d: "Capacidade de uso, carta de solos, carbono, erosão, aridez, desertificação", eb: "Analyzer", ids: ["sroa", "solos", "carbono", "l_erosao", "aridez", "desert"], k: [["Área com erosão activa", "f1"]]},
    {id: "ocup", g: "solo", n: "Ocupação do solo e vegetação", d: "COS 2023 e 2025, densidade de copa, árvores isoladas e sebes, IFN", eb: "Analyzer", ids: ["cos23", "cos25", "cosc25", "copa18", "swf21", "ifn15"], k: []},
    {id: "bio", g: "solo", n: "Habitats, Rede Natura e corredores", d: "Rede Natura, áreas protegidas, habitats, corredores PROF, invasoras, ocorrências", eb: "Analyzer", ids: ["n2k", "rnap", "habitats", "hab_grupos", "prof_cor", "invasoras", "n_gbif_todas"], k: [["Conectividade dos corredores", "f1"]]},
    {id: "fogo", g: "fogo", n: "Fogo: histórico e gestão", d: "Áreas ardidas, retorno e último fogo, severidade, faixas SGIFR, rede primária, ZIF", eb: "Analyzer", ids: ["ard15", "ard75", "fogo_ret", "fogo_ult", "sev25", "sgifr_a", "redeprim", "zif"], liga: ["ard15"], k: [["Área ardida nos últimos 20 anos", "f1"]]},
    {id: "perigo", g: "fogo", n: "Perigosidade e simulador de fogo", d: "Perigosidade estrutural e conjuntural, locais críticos, exposição ao vento", eb: "Synthesis", ids: ["perig_e", "perig", "loc_crit", "l_vento"], k: [["Última simulação", "f1"]]},
    {id: "risco", g: "fogo", n: "Risco integrado", d: "Fogo, seca, erosão, cheia, abandono e risco demográfico lidos em conjunto", eb: "Synthesis", ids: ["wei", "pgri_perigo", "desert"], k: [["Sub-bacias em risco alto", "f1"]]},
    {id: "cond", g: "ord", n: "REN, RAN, PDM e servidões", d: "Cópia própria do IPR, actualizada todos os meses", eb: "Finder", ids: ["ren", "ran", "crus", "dph", "srup_rf", "srup_ic", "srup_cpir"], k: []},
    {id: "cadastro", g: "ord", n: "Cadastro e prédios", d: "Cadastro predial, BUPi, parcelas IFAP: referência de quem decide, nunca unidade de planeamento", eb: "Finder", ids: ["cad", "bupi", "ifap_p"], k: []},
    {id: "aldeias", g: "hum", n: "Aldeias, lugares e edificado", d: "Toponímia, edifícios, freguesias; o levantamento de campo entra por cima", eb: "Finder", lock: 1, ids: ["o_nomes", "o_edif", "caop"], liga: ["o_nomes"], k: [["Aldeias na rede", "rede"], ["Aldeias do piloto", "piloto"]]},
    {id: "presenca", g: "hum", n: "Presença humana e demografia", d: "Residentes, casas devolutas, presença extractiva, abandonada ou regenerativa", eb: "Analyzer", ids: ["o_usos"], k: [["Residentes todo o ano", "f1"], ["Casas devolutas recuperáveis", "f1"], ["Presença regenerativa", "f1"]]},
    {id: "serv", g: "hum", n: "Acessos, serviços e energia", d: "Estradas, caminhos, rede rodoviária, linhas eléctricas", eb: "Analyzer", ids: ["o_estradas", "o_caminhos", "viaria", "o_energia", "eletr"], k: [["Distância média à escola", "f1"], ["Distância ao centro de saúde", "f1"]]},
    {id: "econ", g: "eco", n: "Economia local e parcelas agrícolas", d: "Ocupação das parcelas IFAP, operadores e produtores", eb: "Analyzer", ids: ["ifap_o"], k: [["Empresas activas", "f1"], ["Emprego local", "f1"]]},
    {id: "terras", g: "eco", n: "Banco de terras", d: "Parcelas abandonadas, baldios, heranças indivisas, para activar", eb: "Analyzer", ids: ["cad", "bupi"], k: [["Parcelas disponíveis", "f1"], ["Hectares activáveis", "f1"]]},
    {id: "capitais", g: "eco", n: "As cinco formas de capital", d: "Natural, financeiro, social, cultural, infra-estrutural", eb: "Synthesis", ids: [], cap: 1, k: []},
    {id: "patr", g: "cult", n: "Património, percursos e saber local", d: "Património, imóveis classificados, percursos, geossítios", eb: "Analyzer", ids: ["o_patrimonio", "srup_ic", "percursos", "geossitios"], k: []},
    {id: "capac", g: "repo", n: "Capacidade de suporte e cenários", d: "Tecto de famílias por sub-bacia a 5, 10, 20 e 50 anos", eb: "Synthesis", ids: [], k: [["Tecto de famílias, hoje", "f2"], ["Tecto a 20 anos", "f2"]]},
    {id: "acolh", g: "repo", n: "Sequência de chegada e fichas de acolhimento", d: "Quem chega primeiro e o que falta a cada aldeia", eb: "Synthesis", ids: [], seq: 1, k: [["Famílias instaladas", "f1"], ["Ficaram ao fim de 3 anos", "f1"]]},
    {id: "dagua", g: "des", n: "Estrutura hídrica", d: "Primeira estrutura: cabeceiras, galerias, recarga, nascentes", eb: "Planner", precisa: ["hidro"], ids: [], k: [["Estado", "Por propor"]]},
    {id: "dresto", g: "des", n: "Estruturas ecológica, produtiva, habitacional, energética e económica", d: "Abrem depois da água validada", eb: "Planner", precisa: ["dagua"], ids: [], k: [["Ordem", "água, acessos, zonas, infra-estruturas"]]},
    {id: "comissao", g: "gov", n: "Comissão de Bacia e escalas de decisão", d: "Casa, aldeia, sub-bacia, bacia, rede: cada decisão na menor escala capaz", eb: "Planner", ids: [], k: [["Papéis", "coordenação, equipa IPR, municípios, aldeias, público"]]},
    {id: "publico", g: "gov", n: "Mapa público participativo", d: "Serviços visíveis, contributos moderados que alimentam as auditorias", eb: "Analyzer", ids: [], k: [["Contributos por moderar", "0"]]},
    {id: "ancora", g: "obs", n: "Projectos âncora e fichas", d: "Por bacia, com responsável, prazo e manutenção", eb: "Planner", ids: ["r_projipr"], k: [["Projectos em curso", "0"]]},
    {id: "obsv", g: "obs", n: "Observatório Territorial", d: "Indicadores definidos no dia 1, comuns à Rede IPR, relatório anual", eb: "Monitoring", lock: 1, ids: [], k: [["Indicadores definidos", "13"], ["Linha de base fechada", "f1"]]},
    {id: "rprod", g: "agro", n: "Rede de associados e explorações", d: "Cada exploração no mapa, na sua bacia: área, culturas, estado da certificação", eb: "Finder", ids: ["ifap_p", "concelhos", "caop"], liga: ["concelhos"], k: [["Explorações no mapa", "f1"], ["Hectares em modo de produção biológico", "f1"], ["Bacias com associados", "f1"]]},
    {id: "mercados", g: "agro", n: "Mercados e circuitos curtos", d: "Mercados, lojas e cabazes; distância de cada exploração ao seu ponto de venda", eb: "Finder", ids: ["o_nomes", "o_estradas"], k: [["Mercados no mapa", "mercados"], ["Distância média produtor-mercado", "f1"]]},
    {id: "conv", g: "agro", n: "Conversão e certificação", d: "Parcelas e ocupação IFAP, zonas vulneráveis a nitratos, vizinhos convencionais e faixas junto à água", eb: "Analyzer", ids: ["ifap_p", "ifap_o", "nitratos", "cos23", "ran"], k: [["Hectares em conversão", "f1"], ["Parcelas com vizinho convencional", "f1"]]},
    {id: "fert", g: "agro", n: "Fertilidade e solo vivo", d: "Capacidade de uso, carta de solos, carbono orgânico, erosão; análises de solo dos associados por cima", eb: "Analyzer", ids: ["sroa", "solos", "carbono", "l_erosao"], k: [["Carbono orgânico médio", "f1"], ["Análises de solo carregadas", "f1"]]},
    {id: "rega", g: "agro", n: "Água de rega", d: "Captações, aquíferos, massas de água e escassez; a rega dimensiona-se pela bacia, não pela parcela", eb: "Analyzer", ids: ["capt_p", "capt_sup", "aquif", "massas", "wei"], k: [["Explorações em bacia com escassez", "f1"]]},
    {id: "clima", g: "agro", n: "Clima e calendário agrícola", d: "Temperatura, geadas, precipitação, insolação, radiação, humidade, evapotranspiração", eb: "Analyzer", ids: ["temp_med", "geada_ano", "geada_dias", "precip", "insolacao", "radiacao", "humidade", "etr", "aridez"], k: [["Dias de geada, média da rede", "f1"]]},
    {id: "pecu", g: "agro", n: "Pecuária, pastagens e apicultura biológicas", d: "Pastagens e montado, encabeçamento, ocupação IFAP; leite, carne e mel em modo biológico", eb: "Analyzer", ids: ["cos23", "ifap_o", "hab_6310", "swf21"], k: [["Cabeças normais por hectare, média da rede", "f1"], ["Apiários no mapa", "f1"]]},
    {id: "sem", g: "agro", n: "Sementes e variedades regionais", d: "Bancos e trocas de sementes, variedades tradicionais, produtores de semente biológica", eb: "Finder", ids: [], k: [["Variedades registadas", "f1"]]},
    {id: "biof", g: "agro", n: "Biodiversidade funcional", d: "Sebes e pequenos bosquetes, densidade de copa, ocorrências de aves e plantas", eb: "Analyzer", ids: ["swf21", "copa18", "n_gbif_aves", "n_gbif_plantas", "habitats"], k: [["Metros de sebe por hectare", "f1"]]},
    {id: "tecn", g: "agro", n: "Assistência técnica e BioAssistência", d: "Visitas, pedidos e diagnósticos georreferenciados: pragas, doenças, fertilização", eb: "Monitoring", ids: [], k: [["Pedidos este ano", "0"], ["Pragas registadas no mapa", "0"]]},
    {id: "educ", g: "agro", n: "Formação e hortas escolares", d: "Cursos, escolas com hortas biológicas, dias abertos nas explorações", eb: "Monitoring", ids: [], k: [["Escolas no mapa", "f1"], ["Formandos este ano", "f1"]]}
  ];
  if (X.mods) X.mods.forEach(function (m) { if (!m.k) m.k = []; MOD.push(m); });
  var TODOS = MOD.map(function (m) { return m.id; });

  // ---------- 3/12/2026: módulos que lêem o catálogo (q = [grupos, subgrupo]); camadas novas entram sozinhas ----------
  [
    ["n_relevo", "lidar", "Relevo fino: vistas do terreno", "Relevo multidireccional, céu visível, abertura, relevo local e VAT (da Base Cartográfica)", [["lidar", "base"], /Relevo fino/]],
    ["n_basecart", "lidar", "Base Cartográfica: hidrologia, morfologia e erosão", "Camadas LiDAR da Base Cartográfica da organização", [["lidar", "base"], /Base Cartogr.*(Hidrolog|Morfolog|Eros|Terreno base)/]],
    ["n_pdm", "cond", "PDM municipal: planos e condicionantes", "Plantas de condicionantes, planos municipais e património municipal", [["cond", "base"], /PDM|Planos municipais|Património municipal/]],
    ["n_srup", "cond", "Servidões e restrições de utilidade pública (SRUP)", "Servidões oficiais da DGT: estradas, ferrovia, linhas, marcos, defesa, aeronáutica e outras", [["cond"], /Servidões|SRUP/]],
    ["n_litoral", "cond", "Litoral e programas da orla costeira", "Faixas e regimes do litoral (POC)", [["cond"], /Litoral/]],
    ["n_classif", "cond", "Áreas classificadas e zonas de caça", "Áreas classificadas, zonas de caça e lazer", [["cond", "nat"], /Áreas classificadas|Caça/]],
    ["n_energia", "energia", "Energia (DGEG)", "Linhas, centrais, parques e licenças de energia", [["cond"], /Energia/]],
    ["n_paer", "energia", "Zonas para renováveis (PAER)", "Áreas de aceleração e exclusão para energias renováveis", [["solo", "cond"], /PAER/]],
    ["n_fogomun", "fogo", "Fogo municipal e prioridades de defesa", "Planos municipais, prioridades de defesa e interfaces urbano-florestais", [["fogo"], /Fogo municipal|Prioridades|Interfaces/]],
    ["n_recorr", "fogo", "Recorrência e severidade dos fogos", "Quantas vezes ardeu e com que severidade", [["fogo"], /Recorr/]],
    ["n_cheias", "agua", "Cheias T20, T100 e T1000", "Áreas, profundidade e perigosidade de cheia; cheias municipais", [["agua", "cond"], /Cheias|Inundações/]],
    ["n_subt", "agua", "Águas subterrâneas e captações", "Massas e unidades subterrâneas, captações e armazenamento", [["agua"], /Subterrânea|Captações|Armazenamento/]],
    ["n_estado", "agua", "Estado, pressões e escassez da água", "Estado das massas de água, pressões, escassez e zonas protegidas", [["agua"], /Estado das águas|Pressões|Escassez|Protecção/]],
    ["n_baciasipr", "agua", "Bacias LiDAR do IPR", "Bacias, sub-bacias e micro-bacias delimitadas pelo IPR sobre o LiDAR", [["agua"], /IPR basins|Bacias.*IPR/]],
    ["n_banhos", "agua", "Zonas balneares e estações", "Águas balneares e estações de monitorização", [["agua"], /Banhos|Estações/]],
    ["n_geol", "solo", "Geologia", "Cartas geológicas e unidades do LNEG", [["solo"], /Geolog/]],
    ["n_minas", "solo", "Recursos minerais e minas", "Ocorrências minerais (LNEG), concessões e direitos mineiros (DGEG)", [["solo"], /Recursos minerais|Minas/]],
    ["n_floresta", "flor", "Floresta, PROF e corredores", "Povoamentos, regime florestal, PROF e corredores ecológicos", [["solo", "nat"], /Floresta|Corredores/]],
    ["n_veget", "flor", "Vegetação e perdas de coberto", "Densidade de copa, sebes, habitats e perdas de vegetação", [["solo"], /Vegetação/]],
    ["n_habzec", "nat", "Habitats do Anexo I em ZEC", "Habitats protegidos, ZEC e Rede Natura no país", [["nat"], /Habitats/]],
    ["n_esp", "nat", "Espécies e biodiversidade (GBIF)", "Ocorrências de espécies por grupo", [["nat"], /GBIF|Esp[eé]cies/]],
    ["n_clima", "nat", "Clima e bioclima", "Clima e bioclima do Atlas do Ambiente; água e clima por satélite (NASA GIBS)", [["nat"], /Clima|Bioclima|GIBS/]],
    ["n_eem", "nat", "Estrutura ecológica municipal", "Estrutura ecológica dos planos municipais", [["nat"], /Estrutura ecológica/]],
    ["n_amb", "amb", "Ambiente: AIA, Seveso, emissões e ar", "Avaliação de impacte, estabelecimentos Seveso, PRTR, CELE e qualidade do ar", [["amb"], /./]],
    ["n_osm", "serv", "Comércio, serviços e povoamento", "Comércio, saúde, educação, transportes e povoamento (OpenStreetMap)", [["mgeral"], /./]],
    ["n_osmnat", "serv", "Natureza e lazer (OpenStreetMap)", "Trilhos, miradouros, parques e lazer", [["ref"], /Natureza e lazer/]],
    ["n_cartmun", "prop", "Cartografia municipal 1:10 000", "Cartografia de referência dos municípios", [["prop"], /Cartografia municipal/]]
  ].forEach(function (a) { MOD.push({id: a[0], fam: a[1], g: "_" + a[1], n: a[2], d: a[3], q: a[4], eb: "Analyzer", ids: [], k: []}); });
  // Famílias: as mesmas do painel de camadas, pela mesma ordem; os módulos de planeamento SOT-IPR ficam numa família própria.
  var FAM = [
    ["org", "Desta organização", "módulos feitos para vós"],
    ["lidar", "Relevo e Base LiDAR", "MDT, curvas, declives, cumeadas e vistas do terreno"],
    ["prop", "Propriedade e limites", "cadastro, BUPi, IFAP, CAOP"],
    ["cond", "Condicionantes", "REN, RAN, PDM, servidões, litoral, áreas classificadas"],
    ["energia", "Energia e infra-estruturas", "DGEG e PAER"],
    ["fogo", "Fogo", "ardidas, perigosidade, gestão de combustível"],
    ["agua", "Água", "bacias, rede, cheias, subterrâneas, estado"],
    ["solo", "Solo e geologia", "solos, erosão, geologia, recursos minerais"],
    ["flor", "Floresta e ocupação", "COS, floresta, vegetação"],
    ["nat", "Natureza e clima", "habitats, espécies, clima"],
    ["amb", "Ambiente e actividades", "AIA, Seveso, emissões, ar"],
    ["serv", "Serviços, património e referência", "aldeias, acessos, serviços, património"],
    ["agro", "Produção agrícola", "rede de associados, mercados, certificação"],
    ["gestao", "Planeamento e gestão (SOT-IPR)", "repovoamento, design, governação, observatório"]
  ];
  var FAM_DE = {delim: "agua", base: "lidar", hidro: "agua", keyline: "lidar", infil: "agua", nasc: "agua", cheias: "agua", solos: "solo", ocup: "flor", bio: "nat",
    fogo: "fogo", perigo: "fogo", risco: "fogo", cond: "cond", cadastro: "prop", aldeias: "serv", presenca: "gestao", serv: "serv", econ: "gestao", terras: "prop",
    capitais: "gestao", patr: "serv", capac: "gestao", acolh: "gestao", dagua: "gestao", dresto: "gestao", comissao: "gestao", publico: "gestao", ancora: "gestao", obsv: "gestao"};
  MOD.forEach(function (m) { if (!m.fam) m.fam = FAM_DE[m.id] || (m.g === "agro" ? "agro" : "org"); });
  // Tipos de organização (os do m94400, mais «Outro»). p = perfil antigo equivalente (o servidor só conhece esses); bac e repo
  // dizem se os passos Bacias e Repovoamento aparecem; on = módulos ligados à partida; sug = sugeridos (no topo, desligados).
  var TORG = [
    {id: "municipio", n: "Município", d: "Câmaras municipais: urbanismo, PDM, protecção civil, ambiente", p: "municipio", bac: 1, repo: 1,
      on: ["hidro", "infil", "nasc", "cheias", "n_cheias", "fogo", "perigo", "risco", "n_fogomun", "cond", "n_pdm", "n_srup", "cadastro", "terras", "ocup", "bio", "serv", "n_osm", "n_amb", "presenca", "publico", "ancora", "dagua", "comissao"],
      sug: ["n_litoral", "n_energia", "n_paer", "solos", "n_geol", "n_minas", "n_floresta", "n_habzec", "n_clima", "n_estado", "n_subt", "capitais", "econ", "n_relevo", "n_cartmun", "n_eem"]},
    {id: "freguesia", n: "Junta de Freguesia", d: "Juntas: caminhos, espaço público, linhas de água, ocorrências dos fregueses", p: "municipio", bac: 1,
      on: ["hidro", "nasc", "cheias", "fogo", "perigo", "cond", "n_pdm", "cadastro", "serv", "n_osm", "publico", "ocup"],
      sug: ["n_fogomun", "n_srup", "n_floresta", "n_habzec", "bio", "infil", "patr", "n_cheias"]},
    {id: "florestal", n: "Associação florestal / ZIF", d: "Associações florestais, entidades gestoras de ZIF, baldios, OIGP", p: "conservacao", bac: 1, repo: 1,
      on: ["hidro", "nasc", "fogo", "perigo", "risco", "n_recorr", "n_fogomun", "cadastro", "terras", "ocup", "n_floresta", "n_veget", "solos", "bio", "cond", "n_relevo"],
      sug: ["n_geol", "n_habzec", "n_esp", "n_clima", "cheias", "infil", "n_srup", "ancora", "n_baciasipr"]},
    {id: "atelier", n: "Gabinete ou ateliê", d: "Arquitectura paisagista, engenharia, topografia, desenho de projecto", p: "profissional",
      on: ["hidro", "keyline", "infil", "nasc", "cond", "n_pdm", "n_srup", "cadastro", "solos", "n_geol", "ocup", "cheias", "n_relevo", "n_basecart"],
      sug: ["fogo", "perigo", "bio", "n_habzec", "n_floresta", "n_energia", "n_paer", "n_amb", "n_osm", "n_clima", "n_cartmun", "patr", "n_cheias"]},
    {id: "propriedade", n: "Propriedade ou projecto privado", d: "Quintas, herdades, projectos de um proprietário", p: "propriedade", repo: 1,
      on: ["hidro", "keyline", "infil", "nasc", "cond", "cadastro", "solos", "n_geol", "ocup", "fogo", "perigo", "cheias", "n_relevo", "n_basecart"],
      sug: ["bio", "n_habzec", "n_floresta", "n_clima", "n_subt", "n_srup", "terras", "dagua"]},
    {id: "carbono", n: "Carbono e restauro", d: "Projectos de carbono, restauro ecológico, créditos de biodiversidade", p: "conservacao", bac: 1, repo: 1,
      on: ["hidro", "infil", "ocup", "n_floresta", "n_veget", "solos", "fogo", "perigo", "n_recorr", "bio", "n_habzec", "n_esp", "cadastro", "n_clima"],
      sug: ["cond", "n_srup", "cheias", "n_estado", "n_geol", "risco", "ancora"]},
    {id: "risco", n: "Tecnologia e risco", d: "Empresas de risco, seguros, pós-incêndio, monitorização", p: "municipio", bac: 1,
      on: ["fogo", "perigo", "risco", "n_recorr", "n_fogomun", "cheias", "n_cheias", "hidro", "infil", "cond", "n_srup", "n_energia", "n_amb", "n_osm", "serv", "solos"],
      sug: ["cadastro", "ocup", "n_floresta", "n_estado", "n_clima", "n_geol", "n_relevo"]},
    {id: "educacao", n: "Educação e juventude", d: "Escolas, escutismo, centros de educação ambiental", p: "conservacao",
      on: ["hidro", "nasc", "solos", "n_geol", "bio", "n_habzec", "n_esp", "n_clima", "patr", "ocup"],
      sug: ["fogo", "perigo", "cheias", "n_osmnat", "n_osm", "publico"]},
    {id: "ong", n: "ONG de ambiente", d: "Associações e fundações de ambiente com intervenção no terreno", p: "conservacao", bac: 1, repo: 1,
      on: ["hidro", "nasc", "cond", "n_srup", "bio", "n_habzec", "n_esp", "n_amb", "cheias", "ocup", "publico", "ancora"],
      sug: ["cadastro", "fogo", "perigo", "n_floresta", "n_energia", "n_paer", "n_clima", "n_estado", "terras"]},
    {id: "conservacao", n: "Conservação e rewilding", d: "Gestão de fauna, reservas, rewilding, espécies sensíveis", p: "conservacao", bac: 1, repo: 1,
      on: ["hidro", "nasc", "bio", "n_habzec", "n_esp", "n_floresta", "ocup", "cond", "cheias", "n_clima", "publico"],
      sug: ["cadastro", "terras", "fogo", "perigo", "n_recorr", "solos", "n_geol", "n_amb", "patr"]},
    {id: "condominio", n: "Condomínio de aldeia", d: "Vizinhos que gerem em conjunto a defesa e os espaços comuns de uma aldeia", p: "rede",
      on: ["cadastro", "fogo", "perigo", "n_fogomun", "ocup", "n_floresta", "serv", "n_osm", "nasc", "publico"],
      sug: ["cond", "hidro", "cheias", "n_veget"]},
    {id: "aldeias", n: "Rede de aldeias", d: "Redes de aldeias, desenvolvimento local, património e visitação", p: "rede", bac: 1, repo: 1,
      on: ["cadastro", "cond", "n_pdm", "fogo", "perigo", "hidro", "nasc", "cheias", "serv", "n_osm", "patr", "publico", "presenca"],
      sug: ["ocup", "n_floresta", "bio", "n_osmnat", "terras", "capitais", "capac", "acolh"]},
    {id: "agricola", n: "Associação ou cooperativa agrícola", d: "Associações de agricultores, cooperativas, produtores", p: "associacao", bac: 1,
      on: ["cadastro", "cond", "solos", "infil", "hidro", "n_subt", "ocup", "n_clima", "rprod", "mercados", "conv", "fert", "rega", "clima"],
      sug: ["fogo", "perigo", "n_estado", "pecu", "sem", "biof", "tecn", "educ", "n_geol"]},
    {id: "imobiliaria", n: "Imobiliária e investimento rústico", d: "Imobiliárias, fundos e investidores em prédios rústicos", p: "propriedade",
      on: ["cadastro", "cond", "n_pdm", "n_srup", "hidro", "cheias", "fogo", "perigo", "n_relevo", "n_osm", "ocup"],
      sug: ["n_energia", "n_paer", "n_amb", "solos", "n_geol", "n_cartmun", "terras"]},
    {id: "outro", n: "Outro", d: "A vossa organização não se revê em nenhum dos tipos: escolhem tudo à mão", p: "propriedade", on: [], sug: []}
  ];
  function torg(id) { return TORG.filter(function (t) { return t.id === id; })[0] || TORG[TORG.length - 1]; }
  var DO_PERFIL = {rede: "aldeias", municipio: "municipio", bacia: "ong", propriedade: "propriedade", profissional: "atelier", associacao: "agricola", conservacao: "conservacao"};
  var PERFIS = [
    {id: "rede", n: "Rede de aldeias", d: "Redes e associações de desenvolvimento local", a: "sub-bacia de cada aldeia e mapa público", on: TODOS},
    {id: "municipio", n: "Município", d: "Câmaras municipais e juntas de freguesia", a: "bacias do concelho e plano de fixação", on: ["delim", "base", "hidro", "infil", "fogo", "perigo", "risco", "cond", "cadastro", "aldeias", "presenca", "serv", "econ", "terras", "capitais", "capac", "acolh", "dagua", "comissao", "publico", "ancora", "obsv"]},
    {id: "bacia", n: "Bacia", d: "Comissões de bacia e associações de regantes", a: "estrutura hídrica e Observatório", on: ["delim", "base", "hidro", "keyline", "infil", "nasc", "cheias", "solos", "ocup", "bio", "fogo", "risco", "cond", "dagua", "dresto", "comissao", "obsv"]},
    {id: "propriedade", n: "Propriedade", d: "Herdades, quintas e investidores", a: "Base Cartográfica na parcela", on: ["delim", "base", "hidro", "keyline", "infil", "solos", "ocup", "fogo", "perigo", "cond", "cadastro", "dagua", "dresto", "obsv"]},
    {id: "associacao", n: "Associação agrícola", d: "Associações de produtores e de agricultura biológica", a: "mapa dos associados, mercados e métricas da produção", on: ["delim", "base", "hidro", "infil", "solos", "ocup", "bio", "fogo", "cond", "cadastro", "econ", "terras", "capitais", "rprod", "mercados", "conv", "fert", "rega", "clima", "pecu", "sem", "biof", "tecn", "educ", "publico", "ancora", "obsv"]},
    {id: "conservacao", n: "Conservação e renaturalização", d: "Organizações de conservação, rewilding e restauro ecológico", a: "habitats, corredores e fogo", on: ["delim", "base", "hidro", "keyline", "nasc", "solos", "ocup", "bio", "fogo", "perigo", "risco", "cond", "cadastro", "terras", "capitais", "patr", "dagua", "publico", "ancora", "obsv"]},
    {id: "profissional", n: "Profissional", d: "Projectistas da Rede IPR", a: "ferramentas de desenho", on: ["delim", "base", "hidro", "keyline", "infil", "solos", "ocup", "bio", "fogo", "cond", "dagua", "dresto", "obsv"]}
  ];
  // O perfil da própria entidade aparece primeiro, com o nome dela e os seus módulos de partida.
  if (X.perfis) Object.keys(X.perfis).forEach(function (id) { var o = X.perfis[id]; PERFIS.forEach(function (p, i) { if (p.id === id) { ["n", "d", "a", "on"].forEach(function (k) { if (o[k]) p[k] = o[k]; }); PERFIS.splice(i, 1); PERFIS.unshift(p); } }); });
  var BACIAS = X.bacias ? X.bacias : ENT.id === "adxtur" ? [
    {id: "ceira", n: "Mondego, pelo rio Ceira", a: ["Cepos", "Fajão", "Caterredor", "Candal", "Campelo"], nota: "3 sub-bacias"},
    {id: "zezere", n: "Zêzere", a: ["Coentral Grande", "Álvaro"], nota: "cabeceira no Santo António da Neve"},
    {id: "ocreza", n: "Tejo, pelo rio Ocreza", a: ["Martim Branco", "Foz do Cobrão", "Ortiga"], nota: "Foz do Cobrão na fronteira; Ortiga fora do limite"}
  ] : AGRO ? [
    // As dez regiões hidrográficas da Lei da Água (RH1 a RH10), as mesmas da camada «Regiões hidrográficas».
    {id: "rh1", n: "RH1 · Minho e Lima", a: ["Alto Minho"], nota: "a confirmar com a Agrobio"},
    {id: "rh2", n: "RH2 · Cávado, Ave e Leça", a: ["Braga", "Porto"], nota: "a confirmar com a Agrobio"},
    {id: "rh3", n: "RH3 · Douro", a: ["Trás-os-Montes", "Douro", "Beira Alta"], nota: "a confirmar com a Agrobio"},
    {id: "rh4", n: "RH4 · Vouga, Mondego e Lis", a: ["Aveiro", "Coimbra", "Leiria"], nota: "a confirmar com a Agrobio"},
    {id: "rh5", n: "RH5 · Tejo e ribeiras do Oeste", a: ["Lisboa", "Oeiras", "Cascais", "Amadora", "Loures", "Oeste", "Ribatejo", "Beira Baixa"], nota: "sede e a maioria dos mercados"},
    {id: "rh6", n: "RH6 · Sado e Mira", a: ["Alentejo Litoral", "Setúbal"], nota: "a confirmar com a Agrobio"},
    {id: "rh7", n: "RH7 · Guadiana", a: ["Alentejo interior"], nota: "a confirmar com a Agrobio"},
    {id: "rh8", n: "RH8 · Ribeiras do Algarve", a: ["Algarve"], nota: "a confirmar com a Agrobio"},
    {id: "rh9", n: "RH9 · Açores", a: ["nove ilhas"], nota: "muitas camadas do IPR só cobrem o continente"},
    {id: "rh10", n: "RH10 · Madeira", a: ["Madeira", "Porto Santo"], nota: "muitas camadas do IPR só cobrem o continente"}
  ] : [];
  var ZONA = X.zona ? X.zona : ENT.id === "adxtur" ? [[-8.45, 39.55], [-7.35, 40.35]] : AGRO ? [[-9.6, 36.9], [-6.1, 42.2]] : null;
  var CATS = X.cats ? X.cats : AGRO ? [["merc", "Mercados, lojas e cabazes"], ["terra", "Terra disponível para arrendar ou ceder"], ["sem", "Sementes e trocas"], ["praga", "Pragas e doenças observadas"], ["agua", "Água e regadio"], ["vol", "Voluntariado e estágios nas explorações"]] : [["serv", "Serviços: alojamento, restauração, loja, transporte"], ["casa", "Casas devolutas, à venda ou para arrendar"], ["agua", "Nascentes e linhas de água secas ou entupidas"], ["risco", "Caminhos fechados e acumulação de combustível"], ["pat", "Património e saber local"], ["vol", "Voluntariado e trabalho"]];
  var PASSOS = ["Perfil", "Bacias", "Módulos", "Repovoamento", "Acessos e mapa público", "Rever e guardar"];

  // ---------- Estado ----------
  var C = ENT.cfg || {};
  var S = {perfil: C.perfil || (AGRO ? "associacao" : "rede"), bacias: {}, mods: {}, cats: {}, feito: !!C.feito, passo: 1, so: true, aberto: {}};
  try { if (W.localStorage.getItem("ipr_ent_so") === "0") S.so = false; } catch (e) {}
  (C.bacias && C.bacias.length ? C.bacias : BACIAS.map(function (b) { return b.id; })).forEach(function (b) { S.bacias[b] = true; });
  (C.cats && C.cats.length ? C.cats : CATS.map(function (c) { return c[0]; })).forEach(function (c) { S.cats[c] = true; });
  // 3/12/2026: tipo guardado (m120141) > tipo da organização (m94400) > equivalente do perfil antigo.
  var XT = (W.IPR_ENT_TIPO || {})[ENT.id] || {};
  S.tipo = XT.tipo || (XT.tipo_org && TORG.some(function (t) { return t.id === XT.tipo_org; }) ? XT.tipo_org : (DO_PERFIL[S.perfil] || "outro"));
  S.desc = XT.desc || ""; S.bq = XT.bq === undefined ? !!(C.bacias && C.bacias.length) : !!XT.bq; S.rq = !!XT.rq;
  S.f = {fam: "", q: "", fonte: "", zona: true};
  // Área (m120141): concelhos e caixa [w, s, e, n]; vira a ZONA quando a entidade não tem uma própria (X.zona).
  S.area = XT.area && typeof XT.area === "object" ? {conc: (XT.area.conc || []).slice(), bb: XT.area.bb || null, vista: !!XT.area.vista} : {conc: [], bb: null, vista: false};
  S.fil = XT.filiadas || ""; S.gnovos = []; S.gnome = "";
  var OG = XT.grupos || null, TG = W.IPR_ORG_TIPOS_G || {}; S.sens = {}; (OG || []).forEach(function (g) { if (g.s) S.sens[g.id] = true; });
  function zonaDaArea() { if (!X.zona && S.area.bb && S.area.bb.length === 4) ZONA = [[S.area.bb[0], S.area.bb[1]], [S.area.bb[2], S.area.bb[3]]]; }
  zonaDaArea();
  if (C.modulos && C.modulos.length) C.modulos.forEach(function (m) { S.mods[m] = true; }); else tipoPor(S.tipo);
  // Os módulos feitos para esta organização (IPR_ENT_XS) entram sempre ligados, qualquer que seja o tipo.
  function tipoPor(t) { var o = torg(t); S.mods = {}; o.on.forEach(function (m) { S.mods[m] = true; }); (X.mods || []).forEach(function (m) { S.mods[m.id] = true; }); S.perfil = o.p; }
  function ajustado() { var o = torg(S.tipo), a = {}; o.on.forEach(function (m) { a[m] = 1; }); (X.mods || []).forEach(function (m) { a[m.id] = 1; }); return MOD.some(function (m) { return !m.lock && !!S.mods[m.id] !== !!a[m.id]; }); }
  function verBacias() { var o = torg(S.tipo); return !!(o.bac || (S.tipo === "outro" && S.bq) || (C.bacias && C.bacias.length) || X.bacias || AGRO || ENT.id === "adxtur"); }
  function verRepo() { var o = torg(S.tipo); return !!(o.repo || (S.tipo === "outro" && S.rq) || X.passo4 || X.fases || S.mods.capac || S.mods.acolh); }
  function passos() { var p = [["tipo", "Tipo de organização"], ["bacias", "Área de trabalho"], ["mods", "Módulos e camadas"]]; if (verRepo()) p.push(["repo", "Repovoamento"]); if (OG) p.push(["dados", "Os nossos dados"]); p.push(["acessos", "Acessos e mapa público"], ["rever", "Rever e guardar"]); return p; }
  function perfil(p) { S.mods = {}; PERFIS.filter(function (x) { return x.id === p; })[0].on.forEach(function (m) { S.mods[m] = true; }); }
  function mod(id) { return MOD.filter(function (m) { return m.id === id; })[0]; }
  function on(m) { return !!(m.lock || S.mods[m.id]); }
  function falta(m) { return (m.precisa || []).filter(function (p) { return !on(mod(p)); }); }
  function activos() { return MOD.filter(function (m) { return on(m) && !falta(m).length; }); }
  var RES_N = -1;
  function res() {
    var c = W.IPRViz && W.IPRViz.catalogo; if (!c || c.length === RES_N) return; RES_N = c.length;
    MOD.forEach(function (m) { if (!m.q) return; var o = {}; c.forEach(function (e) { if (m.q[0].indexOf(e.g) >= 0 && m.q[1].test(String(e.sub || ""))) o[e.id] = 1; }); m.ids = Object.keys(o); });
  }
  function existe(id) { res(); return !!(W.IPRViz && W.IPRViz.catalogo.some(function (e) { return e.id === id; })); }
  function cat(id) { res(); return W.IPRViz ? W.IPRViz.catalogo.filter(function (e) { return e.id === id; })[0] : null; }
  // Camadas que o configurador pode desligar: as dos módulos antigos (lista fechada) e, nos módulos que lêem o catálogo, só as que
  // ele próprio liga. Assim uma camada que a pessoa ligou à mão (um PDM, um trilho) não se apaga ao mexer noutro módulo.
  function conhecidas() { var o = {}; MOD.forEach(function (m) { (m.q ? (m.liga || []) : m.ids).forEach(function (i) { o[i] = 1; }); }); return o; }
  function camadasEnt() { var o = {}; activos().forEach(function (m) { m.ids.forEach(function (i) { if (existe(i)) o[i] = 1; }); }); return Object.keys(o); }
  function nBacias() { return BACIAS.filter(function (b) { return S.bacias[b.id]; }).length; }
  function viz() { return W.__ipe && W.__ipe.viz; }
  function act() { var v = viz(); try { return v && v.activas ? v.activas() : []; } catch (e) { return []; } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function espera(f) { var n = 0, t = setInterval(function () { n++; if ((W.__ipe && W.__ipe.viz && D.querySelector("#ipe .ipe-top")) || n > 120) { clearInterval(t); try { f(); } catch (e) { if (W.console) console.warn("entidade.js", e); } } }, 250); }

  // ---------- Estilo (tema escuro do Atlas) ----------
  var css =
    "#ipr-ent-dir.dentro{top:0;left:0;width:auto}#ipr-ent-dir{position:absolute;top:56px;right:0;bottom:0;width:340px;z-index:30;background:#16170f;border-left:1px solid #383A33;color:#C3C5BC;font:13px/1.45 Inter,system-ui,sans-serif;display:flex;flex-direction:column}" +
    "#ipr-ent-dir.fechado{top:auto;left:auto;bottom:140px;right:12px;width:auto;border:1px solid #383A33;border-radius:6px;background:#16170f;box-shadow:0 4px 14px rgba(0,0,0,.35)}#ipr-ent-dir.fechado .h{border-bottom:0;padding:6px 8px}" +
    "#ipr-ent-dir .h{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid #2a2c25}" +
    "#ipr-ent-dir .h b{flex:1;color:#E6E7E0;font:600 14px Outfit,Inter,sans-serif}" +
    "#ipr-ent-dir.fechado .h b,#ipr-ent-dir.fechado .c{display:none}" +
    "#ipr-ent-dir .c{overflow:auto;flex:1;padding:10px 12px 20px}" + "#ipr-ent-dir ol.apt{margin:6px 0 8px;padding-left:20px}#ipr-ent-dir ol.apt li{padding:2px 0}#ipr-ent-dir ol.apt b{float:right;color:#94BE39}" +
    "html.ipr-ent-cli #ipe .ipe-tab[data-tab=\"proj\"],html.ipr-ent-cli #ipe .ipe-tab[data-tab=\"org\"]{display:none!important}" +
    "#ipr-ent-dir .tb{display:flex;border-bottom:1px solid #2a2c25}#ipr-ent-dir .tb button{flex:1;background:none;border:0;border-bottom:2px solid transparent;color:#9aa08f;font:600 12px Inter,sans-serif;padding:8px 2px;cursor:pointer}#ipr-ent-dir .tb button[aria-selected=true]{color:#E6E7E0;border-bottom-color:#94BE39}#ipr-ent-dir.fechado .tb{display:none}" +
    "#ipr-ent-dir .s,#ipr-ent-esq .s{color:#8b8f80;font-size:12px}#ipr-ent-dir #ipe-com{position:static}" +
    ".ipr-ent-og{margin-top:8px;border-top:1px solid #2a2c25;padding-top:8px;font:12px/1.4 Inter,sans-serif;color:#C3C5BC}.ipr-ent-og .t{font:600 11px Inter;letter-spacing:.06em;text-transform:uppercase;color:#B8A83A;margin-bottom:4px}" +
    ".ipr-ent-og .g{display:flex;align-items:center;gap:6px;margin:6px 0 2px;font-weight:600}.ipr-ent-og .g small{margin-left:auto;color:#8b8f80}.ipr-ent-og .cor{width:10px;height:10px;border-radius:2px;flex:0 0 10px}" +
    ".ipr-ent-og label.c{display:flex;align-items:center;gap:6px;padding:2px 0 2px 16px;cursor:pointer}.ipr-ent-og label.c span{flex:1;min-width:0}.ipr-ent-og label.c button{background:none;border:0;color:#94BE39;cursor:pointer;font-size:13px}" +
    ".ipr-ent-fe{display:flex;flex-wrap:wrap;gap:6px}.ipr-ent-fe .s{flex-basis:100%}" +
    "#ipr-ent-dir .q .tipo{font:600 11px Inter;letter-spacing:.06em;text-transform:uppercase;color:#B8A83A}#ipr-ent-dir .q h2{margin:2px 0 12px;font:600 20px/1.2 Outfit,Inter,sans-serif;color:#E6E7E0}" +
    "#ipr-ent-dir .nums{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;margin-bottom:14px}#ipr-ent-dir .nums .n{border:1px solid #2a2c25;border-radius:6px;padding:10px}#ipr-ent-dir .nums b{display:block;font:600 24px/1 Outfit,Inter,sans-serif;color:#94BE39}#ipr-ent-dir .nums span{font-size:12px;color:#9aa08f}" +
    "#ipr-ent-dir .px{border-left:3px solid #94BE39;background:#1d1f17;padding:10px 12px;margin-bottom:16px}#ipr-ent-dir .px p{margin:4px 0 8px;color:#D6D8CF}#ipr-ent-dir a.ipr-ent-b{display:inline-block;text-decoration:none}" +
    "#ipr-ent-dir .t{font:600 11px Inter;letter-spacing:.06em;text-transform:uppercase;color:#B8A83A;margin-bottom:6px}#ipr-ent-dir .sec{margin-bottom:16px}" +
    "#ipr-ent-dir .g{display:flex;align-items:center;gap:6px;margin:8px 0 4px;font-weight:600;color:#C3C5BC}#ipr-ent-dir .g .cor{width:10px;height:10px;border-radius:2px}" +
    "#ipr-ent-dir button.it{display:flex;justify-content:space-between;gap:8px;width:100%;text-align:left;background:#1b1c16;border:1px solid #2a2c25;border-radius:6px;color:#E6E7E0;padding:8px 10px;margin:4px 0;cursor:pointer;font:13px Inter,sans-serif}#ipr-ent-dir button.it span{color:#9aa08f;font-size:12px;white-space:nowrap}#ipr-ent-dir button.it:hover{border-color:#94BE39}" +
    "#ipr-ent-dir a.mais{display:inline-block;margin-top:6px;color:#94BE39;font-size:12px;text-decoration:none}#ipr-ent-dir .rod{display:flex;gap:8px;flex-wrap:wrap}" +
    "html.ipr-ent-so #ipe li.ipr-dl{display:none!important}" +
    "#ipr-ent-dir .add{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}#ipr-ent-dir .ipr-ent-b.bc{margin:-2px 0 6px;font-size:11px}" +
    ".ipr-ent-dica .maplibregl-popup-content{background:#16170f;color:#E6E7E0;border:1px solid #3a3b2e;border-radius:6px;padding:8px 10px;font:12px/1.35 Inter,sans-serif;max-width:240px}.ipr-ent-dica .maplibregl-popup-tip{display:none}.ipr-ent-dica b{display:block;font-size:13px}.ipr-ent-dica span{display:block;color:#B8B9AE}.ipr-ent-dica i{display:block;color:#94BE39;font-style:normal;margin-top:3px;font-size:11px}" +
    "#ipr-ent-dir .ipr-ent-ficha .loc{color:#B8B9AE;font:13px Inter,sans-serif;margin:-8px 0 10px}#ipr-ent-dir .ipr-ent-ficha .estado{display:inline-block;font:11px Inter,sans-serif;color:#d8b64a;border:1px solid #6b5a1f;border-radius:4px;padding:2px 6px;margin-bottom:10px}" +
    "#ipr-ent-dir .ipr-ent-ficha dl{margin:0 0 12px;display:grid;grid-template-columns:auto 1fr;gap:6px 12px;font:13px/1.4 Inter,sans-serif}#ipr-ent-dir .ipr-ent-ficha dt{color:#9a9b90}#ipr-ent-dir .ipr-ent-ficha dd{margin:0;color:#E6E7E0}#ipr-ent-dir .ipr-ent-ficha dd a{color:#94BE39}" +
    "#ipr-ent-dir .ipr-ent-ficha .falta .s{color:#B8B9AE}#ipr-ent-dir .ipr-ent-ficha .sec{margin-top:12px}" +
    "#ipr-ent-dir .ipr-ent-pes .lin{display:grid;grid-template-columns:1fr 1fr;gap:6px}#ipr-ent-dir .ipr-ent-pes .lin button{grid-column:span 2}#ipr-ent-dir input,#ipr-ent-dir select,#ipr-ent-dir textarea{width:100%;box-sizing:border-box;background:#0f100b;color:#E6E7E0;border:1px solid #3a3b2e;border-radius:5px;padding:7px 9px;font:13px Inter,sans-serif}#ipr-ent-dir input[type=checkbox]{width:auto}" +
    "#ipr-ent-dir .pe{display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid #26271d}#ipr-ent-dir .pe label{display:flex;align-items:center;gap:8px;flex:1;min-width:0}#ipr-ent-dir .pe .nm{display:flex;flex-direction:column;min-width:0}#ipr-ent-dir .pe .nm small{color:#9a9b90;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ipr-ent-dir .pe .ok{color:#94BE39}" +
    "#ipr-ent-dir .st{font:11px Inter;padding:2px 6px;border-radius:4px;border:1px solid #3a3b2e;color:#B8B9AE;white-space:nowrap}#ipr-ent-dir .st-enviado{color:#d8b64a;border-color:#6b5a1f}#ipr-ent-dir .st-aceite{color:#94BE39;border-color:#4a6b12}#ipr-ent-dir .mini{background:none;border:1px solid #3a3b2e;color:#B8B9AE;border-radius:4px;padding:2px 7px;cursor:pointer;font:12px Inter}" +
    "#ipr-ent-dir .ipr-ent-ff label{display:block;margin:10px 0 3px;color:#9a9b90;font:12px Inter,sans-serif}#ipr-ent-dir .ipr-ent-b[disabled]{opacity:.45;cursor:default}" +
    "#ipr-ent-dir .ce{padding:4px 0;font:13px/1.4 Inter,sans-serif;color:#E6E7E0}#ipr-ent-dir .ct{display:inline-block;font:10px Inter;letter-spacing:.04em;text-transform:uppercase;border:1px solid #3a3b2e;border-radius:3px;padding:1px 5px;margin-right:6px;color:#B8B9AE}#ipr-ent-dir .ct-evento{color:#d8b64a;border-color:#6b5a1f}#ipr-ent-dir .ct-sementeira,#ipr-ent-dir .ct-plantacao{color:#94BE39;border-color:#4a6b12}" +
    "#ipr-ent-dir .crono{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin:10px 0}#ipr-ent-dir .cm{display:block;text-align:center;border:1px solid #3a3b2e;border-radius:4px;padding:5px 0;color:#B8B9AE;text-decoration:none;font:11px Inter}#ipr-ent-dir .cm b{display:block;color:#E6E7E0}#ipr-ent-dir .cm.on{border-color:#94BE39}#ipr-ent-dir .cm span{color:#94BE39}#ipr-ent-dir .cal-add{grid-template-columns:110px 1fr auto!important;margin-top:6px}#ipr-ent-dir .cal-add button{grid-column:auto!important}" +
    "#ipr-ent-dir .ale{border-left:3px solid #d8b64a;padding:4px 8px;margin:6px 0;font:12px/1.4 Inter,sans-serif}#ipr-ent-dir .ale b{display:block;color:#E6E7E0}#ipr-ent-dir .ale span{color:#B8B9AE}#ipr-ent-dir .ale.n2{border-color:#e08a3a}#ipr-ent-dir .ale.n3{border-color:#d9542b}" +
    ".ipr-ent-toast{position:fixed;left:50%;bottom:40px;transform:translateX(-50%);z-index:99999;background:#16170f;color:#E6E7E0;border:1px solid #94BE39;border-radius:6px;padding:10px 14px;font:13px Inter,sans-serif;max-width:420px;box-shadow:0 6px 20px rgba(0,0,0,.4)}" +
    "#ipr-ent-esq .ap{display:flex;align-items:center;justify-content:space-between;margin-top:10px;font:600 11px Inter;letter-spacing:.06em;text-transform:uppercase;color:#B8A83A}" +
    ".ipr-ent-b{all:unset;box-sizing:border-box;cursor:pointer;min-height:32px;padding:5px 10px;border:1px solid #383A33;border-radius:2px;color:#C3C5BC;font:500 12px/1.3 Inter,sans-serif;display:inline-flex;align-items:center;gap:6px}" +
    ".ipr-ent-b:hover{border-color:#94BE39;color:#94BE39}.ipr-ent-b:focus-visible{outline:2px solid #94BE39;outline-offset:1px}" +
    ".ipr-ent-b.p{background:#94BE39;border-color:#94BE39;color:#0f100b;font-weight:600}.ipr-ent-b[disabled]{opacity:.45;cursor:default}" +
    ".ipr-ent-k{border:1px solid #2a2c25;border-radius:4px;background:#1d1f1a;margin:0 0 10px;padding:10px 12px}" +
    ".ipr-ent-k h4{margin:0 0 2px;color:#E6E7E0;font:600 13.5px Outfit,Inter,sans-serif;display:flex;justify-content:space-between;gap:8px}" +
    ".ipr-ent-k .s{font-size:11.5px;color:#8E9186;margin-bottom:6px}" +
    ".ipr-ent-k .r{display:flex;justify-content:space-between;gap:10px;padding:4px 0;border-top:1px solid #2a2c25}.ipr-ent-k .r:first-of-type{border-top:0}" +
    ".ipr-ent-k .r b{color:#E6E7E0;white-space:nowrap}.ipr-ent-k .na{color:#8E9186;font-weight:500;font-size:11.5px}" +
    ".ipr-ent-cam{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}" +
    ".ipr-ent-cam button{all:unset;box-sizing:border-box;cursor:pointer;padding:3px 7px;border:1px solid #383A33;border-radius:2px;font-size:11.5px;color:#C3C5BC}" +
    ".ipr-ent-cam button.on{background:#000;color:#94BE39;border-color:#000;box-shadow:inset 3px 0 0 #B8A83A}" +
    ".ipr-ent-cap{display:grid;grid-template-columns:repeat(5,1fr);gap:3px;margin-top:6px}.ipr-ent-cap span{font-size:10.5px;text-align:center;padding:6px 1px;border:1px solid #383A33;color:#94BE39}" +
    ".ipr-ent-seq{display:grid;grid-template-columns:repeat(4,1fr);gap:3px;margin:6px 0}.ipr-ent-seq span{font-size:10.5px;text-align:center;padding:5px 1px;border:1px solid #383A33}" +
    ".ipr-ent-aviso{border:1px solid #6b5a1e;background:#2a2512;color:#E3D49A;border-radius:4px;padding:8px 10px;font-size:12px;margin:0 0 10px}" +
    "#ipr-ent-esq{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:8px 10px;border-bottom:1px solid #2a2c25;font:12px Inter,sans-serif;color:#C3C5BC}" +
    "#ipr-ent-esq b{color:#94BE39}" +
    "html.ipr-ent-so #ipe .ipr-it.ipr-ent-fora{display:none!important}" +
    ".ipr-ent-cel{position:relative}.ipr-ent-cel>.op{width:100%;padding-right:40px}" +
    ".ipr-ent-i{position:absolute;right:10px;top:34px;width:22px;height:22px;border-radius:50%;border:1px solid #5a5d52;background:transparent;color:#C3C5BC;font:600 12px/20px Inter,sans-serif;cursor:pointer;padding:0;text-align:center}.ipr-ent-i[aria-expanded=true]{border-color:#94BE39;color:#94BE39}" +
    ".ipr-ent-info{margin-top:6px;padding:8px 10px;border-left:2px solid #94BE39;background:rgba(148,190,57,.06);font:12px/1.45 Inter,sans-serif;color:#C3C5BC}.ipr-ent-info p{margin:0 0 4px}.ipr-ent-info ul{margin:0 0 4px;padding-left:16px}.ipr-ent-info li{margin:2px 0}.ipr-ent-info .s{opacity:.75}" +
    "#ipr-ent-wiz{position:fixed;inset:0;z-index:100000;background:rgba(10,11,8,.72);display:flex;align-items:center;justify-content:center;padding:16px}" +
    "#ipr-ent-wiz>div{width:min(1040px,100%);max-height:100%;display:flex;flex-direction:column;background:#16170f;color:#C3C5BC;border:1px solid #383A33;border-radius:4px;font:14px/1.5 Inter,system-ui,sans-serif}" +
    "#ipr-ent-wiz .wh{padding:14px 20px 10px;border-bottom:1px solid #2a2c25}" +
    "#ipr-ent-wiz .wh small{color:#8E9186;font-size:12px}#ipr-ent-wiz .bar{height:4px;background:#2a2c25;margin-top:8px}#ipr-ent-wiz .bar i{display:block;height:4px;background:#94BE39}" +
    "#ipr-ent-wiz .wb{overflow:auto;padding:16px 20px;flex:1}" +
    "#ipr-ent-wiz h2{margin:0 0 4px;color:#E6E7E0;font:600 22px/1.25 Outfit,Inter,sans-serif}#ipr-ent-wiz .lead{color:#A9AC9F;margin:0 0 14px;max-width:760px}" +
    "#ipr-ent-wiz .gr{display:grid;gap:8px;grid-template-columns:repeat(auto-fill,minmax(280px,1fr))}" +
    "#ipr-ent-wiz .gh{margin:14px 0 6px;color:#E6E7E0;font:600 14px Outfit,Inter,sans-serif}#ipr-ent-wiz .gh span{color:#8E9186;font:400 12px Inter,sans-serif;margin-left:8px}" +
    "#ipr-ent-wiz .op{all:unset;box-sizing:border-box;cursor:pointer;display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border:1px solid #383A33;border-radius:2px;min-height:44px}" +
    "#ipr-ent-wiz .op[aria-pressed=true]{background:#000;border-color:#000;box-shadow:inset 3px 0 0 #B8A83A}#ipr-ent-wiz .op[aria-pressed=true] b{color:#94BE39}" +
    "#ipr-ent-wiz .op.lock{cursor:default}#ipr-ent-wiz .op.bl{opacity:.55}#ipr-ent-wiz .op:focus-visible{outline:2px solid #94BE39}" +
    "#ipr-ent-wiz .op .x{flex:none;width:16px;height:16px;border:1px solid #6b6e63;margin-top:2px;display:flex;align-items:center;justify-content:center;font-size:11px;color:#0f100b}" +
    "#ipr-ent-wiz .op[aria-pressed=true] .x{background:#94BE39;border-color:#94BE39}" +
    "#ipr-ent-wiz .op .t{display:flex;flex-direction:column;gap:2px;flex:1}#ipr-ent-wiz .op .t b{color:#E6E7E0;font-weight:600}#ipr-ent-wiz .op .t span{font-size:12.5px;color:#A9AC9F}" +
    "#ipr-ent-wiz .tag{font-size:11px;color:#B8A83A;flex:0 1 auto;max-width:34%;text-align:right;line-height:1.3}" +
    "#ipr-ent-wiz .op .t{min-width:0}#ipr-ent-wiz .wb{overflow-x:hidden}" +
    "#ipr-ent-wiz .wf{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:12px 20px;border-top:1px solid #2a2c25;flex-wrap:wrap}" +
    "#ipr-ent-wiz .res{font-size:12.5px;color:#A9AC9F}" +
    "#ipr-ent-wiz .ipr-ent-fil{position:sticky;top:-16px;z-index:2;background:#16170f;padding:6px 0 10px;margin-bottom:4px;border-bottom:1px solid #2a2c25}" +
    "#ipr-ent-wiz .ipr-ent-fil .pl{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}" +
    "#ipr-ent-wiz .ipr-ent-fil .pl button{all:unset;cursor:pointer;padding:4px 10px;border:1px solid #383A33;border-radius:12px;font-size:12px;color:#C3C5BC}" +
    "#ipr-ent-wiz .ipr-ent-fil .pl button[aria-pressed=true]{background:#94BE39;border-color:#94BE39;color:#0f100b}" +
    "#ipr-ent-wiz .ipr-ent-fil .ln{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:12.5px}" +
    "#ipr-ent-wiz .ipr-ent-fil input[type=search],#ipr-ent-wiz .ipr-ent-fil input[type=text],#ipr-ent-wiz .ipr-ent-fil select{background:#0f100b;color:#E6E7E0;border:1px solid #383A33;border-radius:2px;padding:6px 8px;font:inherit}" +
    "#ipr-ent-wiz .ipr-ent-fil input[type=search],#ipr-ent-wiz .ipr-ent-fil input[type=text]{flex:1;min-width:220px}" +
    "#ipr-ent-wiz .ipr-ent-bl{margin:8px 0 6px;color:#8E9186;font-size:11.5px;text-transform:uppercase;letter-spacing:.04em}" +
    "#ipr-ent-wiz .ipr-ent-mais{margin-top:8px}#ipr-ent-wiz .ipr-ent-mais summary{cursor:pointer;color:#A9AC9F;font-size:12.5px;margin-bottom:6px}" +
    "@media (max-width:800px){#ipr-ent-dir{position:fixed;top:auto;left:0;right:0;bottom:52px;width:auto;height:58vh;max-height:none;border-left:0;border-top:1px solid #383A33;border-radius:12px 12px 0 0;box-shadow:0 -6px 18px rgba(0,0,0,.35);z-index:60}#ipr-ent-dir.fechado{left:auto;right:8px;bottom:118px;height:auto;border-radius:6px}}";
  var st = D.createElement("style"); st.id = "ipr-ent-css"; st.textContent = css; (D.head || D.documentElement).appendChild(st);

  // ---------- Aplicar ao mapa ----------
  // 18/11/2026 (Nuno: «quero a bacia do Douro e do Tejo [...] tudo completo»): as bacias da organização passam a ser as bacias
  // inteiras e encaixadas (bac_ib, bacias-ibericas.js) em vez das regiões hidrográficas da APA («bacias», «rh»), que se
  // desligam ao entrar; continuam no catálogo para quem as quiser.
  function aplicar(primeira) {
    var v = viz(); if (!v) return;
    var setE = {}; camadasEnt().forEach(function (i) { setE[i] = 1; });
    // Desliga camadas de módulos que saíram (só as do catálogo do configurador, nunca as escolhas do utilizador fora dele).
    var conh0 = conhecidas();
    act().forEach(function (i) { if (conh0[i] && !setE[i]) try { v.ligar(i, false); } catch (e) {} });
    if (primeira && existe("bac_ib")) ["bacias", "rh"].forEach(function (i) { if (act().indexOf(i) >= 0) try { v.ligar(i, false); } catch (e) {} });
    if (primeira) activos().forEach(function (m) { (m.liga || []).forEach(function (i) { if (existe(i) && act().indexOf(i) < 0) try { v.ligar(i, true); } catch (e) {} }); });
    if (primeira && ZONA && W.__ipe.mapa && W.__ipe.mapa.fitBounds) try { W.__ipe.mapa.fitBounds(ZONA, {padding: 40, duration: 0}); } catch (e) {}
    marcarEsq(); painel();
  }
  function marcarEsq() {
    // 17/11/2026 (Bernardo): à esquerda entram também as camadas dos módulos activos no configurador; antes só as de apoio
    // do perfil, e ligar ou desligar um módulo não mudava nada na árvore.
    var setE = {}; apoio().forEach(function (i) { setE[i] = 1; }); camadasEnt().forEach(function (i) { setE[i] = 1; }); act().forEach(function (i) { setE[i] = 1; });
    [].forEach.call(D.querySelectorAll("#ipe .ipr-it[data-id]"), function (li) {
      var id = li.getAttribute("data-id"), c = cat(id), fundo = c && c.g === "fundo";
      li.classList.toggle("ipr-ent-fora", !setE[id] && !fundo);
    });
    D.documentElement.classList.toggle("ipr-ent-so", S.so);
    // 19/11 (Bernardo, ponto 16): o botão só punha uma classe em cada linha; a árvore redesenha-se e perde-a, e os grupos
    // fechados continuavam iguais, por isso nada mudava. Agora é uma folha de estilo com as camadas da configuração:
    // esconde as outras linhas, os subgrupos e os grupos sem nenhuma, e o bloco «Mundo» enquanto o filtro estiver ligado.
    var ok = Object.keys(setE).filter(function (i) { return /^[\w.:-]+$/.test(i); }), fs = D.getElementById("ipr-ent-so-css");
    if (!fs) { fs = D.createElement("style"); fs.id = "ipr-ent-so-css"; (D.head || D.documentElement).appendChild(fs); }
    var sel = ok.map(function (i) { return 'li.ipr-it[data-id="' + i + '"]'; }).join(","), css = "";
    if (sel) css = "html.ipr-ent-so #ipe li.ipr-it:not(" + sel + "){display:none!important}" +
      "html.ipr-ent-so #ipe li.ipr-sub:not(:has(" + sel + ")){display:none!important}" +
      "html.ipr-ent-so #ipe .ipr-g:not([data-g=fundo]):not([data-g=simulacoes]):not(:has(" + sel + ")){display:none!important}" +
      "html.ipr-ent-so #ipe #ipr-mundo,html.ipr-ent-so #ipe .ipr-mundo{display:none!important}";
    if (fs.textContent !== css) fs.textContent = css;
    var esq = D.getElementById("ipe-esq"); if (!esq) return;
    var b = D.getElementById("ipr-ent-esq");
    if (!b) { b = D.createElement("div"); b.id = "ipr-ent-esq"; esq.insertBefore(b, esq.firstChild); }
    var nl = act().filter(function (i) { var c = cat(i); return !(c && c.g === "fundo"); }).length;
    var hh = orgBloco() + '<div class="ap"><span>Camadas da configuração<small style="display:block;text-transform:none;letter-spacing:0;opacity:.8">' + camadasEnt().length + " disponíveis · " + nl + (nl === 1 ? " ligada" : " ligadas") + '</small></span><button type="button" class="ipr-ent-b" data-ent="so" aria-pressed="' + (S.so ? "true" : "false") + '" title="' + (S.so ? "Mostrar a árvore inteira de camadas do Atlas" : "Mostrar só as camadas desta configuração") + '">' + (S.so ? "Ver todas" : "Só as da configuração") + "</button></div>";
    if (b.innerHTML !== hh) b.innerHTML = hh;
  }

  // ---------- Organização ligada à entidade (Nuno, 13/11, 10h36: camadas deles à esquerda; à direita o que precisam) ----------
  var ORGID = 0, ORG = null, ORGON = {}, TAB = "painel", COMV = null;
  // Quem entra por uma organização não precisa dos separadores Bases e Organização de sempre: o que é dela está no painel
  // da entidade. A equipa continua a vê-los quando fecha o painel.
  if (!W.tcdEquipa) D.documentElement.classList.add("ipr-ent-cli");
  (function () { var m = W.IPR_ORG_ENT || {}; Object.keys(m).forEach(function (k) { if (m[k] === ENT.id) ORGID = +k; }); })();
  function orgCarregar() {
    if (!ORGID) return;
    var O = W.IPR_ORGS;
    if (O && O.nonce && +O.activa !== ORGID && (O.lista || []).some(function (o) { return +o.id === ORGID; })) {
      // A organização desta entidade passa a ser a activa (o mesmo pedido do selector do Atlas) e volta-se aqui.
      try { W.sessionStorage.setItem("ipr_ent_volta", ENT.id); } catch (e) {}
      location.href = "/atlas/?ipr_org=" + ORGID + "&_ipr_org=" + encodeURIComponent(O.nonce) + "&separador=org"; return;
    }
    var n = 0;
    (function pedir() {
      fetch("/wp-json/tcd/v1/org/camadas", {credentials: "same-origin", headers: {"X-WP-Nonce": ENT.nonce}})
        .then(function (r) { return r.json(); })
        .then(function (d) {
          W.__iprEntOrg = {quando: Date.now(), org: d && d.org ? d.org.id : null, camadas: d && d.camadas ? d.camadas.length : null};
          if (!d || !d.org || +d.org.id !== ORGID) throw new Error("org");
          ORG = d;
          (d.camadas || []).forEach(function (c) { if (c.url) pedirCam(c.url).catch(function () {}); }); // começam já a vir
          orgMapa();
          if (!W.__iprEntEO) { W.__iprEntEO = 1; eoIniciar(); }
          if (!ZONA) { var bx = null; (d.camadas || []).forEach(function (c) { var b = c.bbox; if (!b || b.length !== 4) return; bx = bx ? [Math.min(bx[0], b[0]), Math.min(bx[1], b[1]), Math.max(bx[2], b[2]), Math.max(bx[3], b[3])] : b.slice(); });
            if (bx) { ZONA = [[bx[0], bx[1]], [bx[2], bx[3]]]; if (W.__ipe && W.__ipe.mapa) try { if (bx[0] === bx[2]) W.__ipe.mapa.flyTo({center: [bx[0], bx[1]], zoom: 12}); else W.__ipe.mapa.fitBounds(ZONA, {padding: 48, maxZoom: 14, duration: 0}); } catch (e) {} } }
          try { marcarEsq(); if (D.getElementById("ipr-ent-dir")) painel(); } catch (e) {}
        })
        .catch(function (e) { W.__iprEntOrgErro = String(e); if (++n < 6) setTimeout(pedir, 2500); });
    })();
  }
  // Pedidos das camadas: no máximo 3 ao mesmo tempo, com nova tentativa quando o servidor responde 5xx/429 ou a rede falha
  // (com muitos pedidos em paralelo o servidor dava 500). Cada URL pede-se uma vez: o mapa, o painel e a Base reusam a resposta.
  var FILA = [], ACTIVOS = 0, CACHE = {};
  function filaCorrer() {
    while (ACTIVOS < 3 && FILA.length) (function (t) {
      ACTIVOS++;
      fetch(t.url, {credentials: "same-origin", headers: {"X-WP-Nonce": ENT.nonce}}).then(function (r) {
        if (r.status >= 500 || r.status === 429) throw {repetir: 1, st: r.status};
        if (!r.ok) throw {st: r.status};
        return r.json();
      }).then(function (j) { ACTIVOS--; t.ok(j); filaCorrer(); }, function (e) {
        ACTIVOS--;
        if ((!e || e.repetir || e instanceof TypeError) && t.n < 4) { t.n++; setTimeout(function () { FILA.unshift(t); filaCorrer(); }, 1200 * Math.pow(2, t.n - 1)); }
        else { delete CACHE[t.url]; t.ko(e); }
        filaCorrer();
      });
    })(FILA.shift());
  }
  function pedirCam(url, primeiro) {
    if (CACHE[url]) return CACHE[url];
    return (CACHE[url] = new Promise(function (ok, ko) { var t = {url: url, n: 0, ok: ok, ko: ko}; if (primeiro) FILA.unshift(t); else FILA.push(t); filaCorrer(); }));
  }
  // O mapa desenha as camadas assim que existe e tem o estilo carregado, sem esperar pelo resto do Atlas.
  var ORGESP = null;
  // isStyleLoaded() fica falso enquanto houver mosaicos a carregar; para juntar fontes basta o estilo estar lido.
  function estiloPronto(m) { return !!(m && m.style && (m.style._loaded || (m.isStyleLoaded && m.isStyleLoaded()))); }
  function orgEsperarMapa() {
    if (ORGESP) return; var n = 0;
    ORGESP = setInterval(function () { n++; var m = W.__ipe && W.__ipe.mapa; if (estiloPronto(m) || n > 480) { clearInterval(ORGESP); ORGESP = null; if (estiloPronto(m)) orgMapa(); } }, 250);
  }
  var ORGMAPA = false;
  function orgMapa() {
    var mp = W.__ipe && W.__ipe.mapa;
    if (!ORG || ORGMAPA) return;
    if (!estiloPronto(mp)) { orgEsperarMapa(); return; }
    ORGMAPA = true; (ORG.camadas || []).forEach(function (c) { try { orgLigar(c, true); } catch (e) {} });
    // Se o Atlas trocar o estilo (fundo, arranque), as camadas voltam a pôr-se a partir da cache, sem novo pedido.
    var tRep = null;
    mp.on("styledata", function () { clearTimeout(tRep); tRep = setTimeout(function () { if (!estiloPronto(mp)) return; (ORG.camadas || []).forEach(function (c) { if (ORGON[c.id] && !mp.getSource("ent-org-" + c.id)) try { orgLigar(c, true); } catch (e) {} }); }, 400); });
    if (FICHAS) fichasMapa();
  }
  function orgCam(id) { return ORG ? (ORG.camadas || []).filter(function (c) { return +c.id === +id; })[0] : null; }
  function orgLigar(c, on) {
    var m = W.__ipe && W.__ipe.mapa; if (!m || !c) return;
    var sid = "ent-org-" + c.id, ls = [sid + "-f", sid + "-l", sid + "-p", sid + "-s"];
    ORGON[c.id] = !!on;
    if (m.getSource(sid)) { ls.forEach(function (l) { if (m.getLayer(l)) m.setLayoutProperty(l, "visibility", on ? "visible" : "none"); }); return; }
    if (!on) return;
    pedirCam(c.url, true).then(function (gj) {
      if (!gj || gj.type !== "FeatureCollection" || m.getSource(sid) || !ORGON[c.id]) return;
      var cor = c.cor || "#94BE39", SB = W.IPR_SIMB;
      if (SB) SB.anotar(gj); // código de cores e ícones comum a todas as organizações
      m.addSource(sid, {type: "geojson", data: gj});
      m.addLayer({id: sid + "-f", type: "fill", source: sid, filter: ["==", ["geometry-type"], "Polygon"], paint: {"fill-color": cor, "fill-opacity": 0.15}});
      m.addLayer({id: sid + "-l", type: "line", source: sid, filter: ["!=", ["geometry-type"], "Point"], paint: {"line-color": cor, "line-width": 2}});
      // Cada tipo tem a sua marca: cabazes em anel largo, mercados e feiras com contorno branco, o resto com a cor do grupo.
      m.addLayer({id: sid + "-p", type: "circle", source: sid, filter: ["==", ["geometry-type"], "Point"], paint: {
        "circle-color": ["match", ["get", "tipo"], "cabaz", "#ffffff", "mercado", cor, "feira", cor, "loja", cor, "bioregiao", "rgba(0,0,0,0)", cor],
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, ["match", ["get", "tipo"], "cabaz", 6, "bioregiao", 11, "sede", 6, 4.5], 10, ["match", ["get", "tipo"], "cabaz", 8, "bioregiao", 14, "sede", 8, 6.5], 14, ["match", ["get", "tipo"], "cabaz", 10, "bioregiao", 16, "sede", 9, 8]],
        "circle-stroke-color": ["match", ["get", "tipo"], "cabaz", "#8e5fb3", "mercado", "#ffffff", "feira", "#ffffff", "loja", "#ffffff", "bioregiao", cor, "#111"],
        "circle-stroke-width": ["match", ["get", "tipo"], "cabaz", 3.5, "bioregiao", 2.5, 1.5]}});
      // Com o código de símbolos, o círculo fica quase invisível (continua a receber os toques) e o ícone vai por cima.
      // Os tipos próprios do Atlas que já têm marca (cabaz, bioregião) ficam como estão.
      if (SB) {
        var esp = ["match", ["get", "tipo"], ["cabaz", "bioregiao"], true, false];
        m.setPaintProperty(sid + "-p", "circle-opacity", ["case", esp, 1, 0.01]);
        m.setPaintProperty(sid + "-p", "circle-stroke-opacity", ["case", esp, 1, 0]);
        m.setPaintProperty(sid + "-p", "circle-radius", ["interpolate", ["linear"], ["zoom"], 6, 6, 10, 8, 13, 11, 16, 13]);
        try { SB.camadaIcones(m, sid, sid + "-s"); m.setFilter(sid + "-s", ["all", ["==", ["geometry-type"], "Point"], ["has", "_fam"], ["!", esp]]); } catch (e) {}
      }
      PONTOS[c.id] = gj; redesDesenhar();
      pontoEventos(sid + "-p", c);
      clearTimeout(W.__iprEntRp); W.__iprEntRp = setTimeout(function () { if (TAB === "painel") painel(); if (ALERTAS === null && EO) alertasCarregar(); }, 600);
    }).catch(function () {});
  }

  function pontoEventos(lid, c) {
    var m = W.__ipe && W.__ipe.mapa; if (!m) return;
    m.on("mouseenter", lid, function (e) {
      m.getCanvas().style.cursor = "pointer";
      var f = e.features && e.features[0]; if (!f || !W.maplibregl) return; var pr = f.properties || {};
      if (DICA) DICA.remove();
      DICA = new W.maplibregl.Popup({closeButton: false, closeOnClick: false, offset: 10, className: "ipr-ent-dica"}).setLngLat(f.geometry.coordinates)
        .setHTML("<b>" + esc(pr.nome || rotuloTipo(pr.tipo)) + "</b><span>" + esc(rotuloTipo(pr.tipo || (AGRO ? "produtor" : ""))) + (pr.local ? " · " + esc(pr.local) : "") + "</span><i>Carregue para abrir a ficha</i>").addTo(m);
    });
    m.on("mouseleave", lid, function () { m.getCanvas().style.cursor = ""; if (DICA) { DICA.remove(); DICA = null; } });
    m.on("click", lid, function (e) {
      var f = e.features && e.features[0]; if (!f || MARCAR) return;
      // O clique num ponto da organização não abre também a identificação do Atlas (cota, bacias…).
      var t0 = Date.now(); (function limpa() { [].forEach.call(D.querySelectorAll(".iprv-pop"), function (x) { x.remove(); }); if (Date.now() - t0 < 2500) setTimeout(limpa, 120); })();
      if (DICA) { DICA.remove(); DICA = null; }
      FICHA = {pr: f.properties || {}, xy: f.geometry.coordinates, cam: c};
      TAB = "ficha"; painel();
    });
  }


  // ---- Pessoas, convites e fichas dos associados (m91486) ----
  var EO = W.IPR_ENT_ORG || null, PESS = null, FICHAS = null, FFORM = null, MARCAR = false, ENVCONF = false, SEL = {};
  var EM = {}, FARQ = null, ANUL = null;
  function eo(op, extra) {
    // Envios e gravações: um de cada vez, para um duplo clique não mandar dois mails.
    if (/^(enviar|teste|aviso|aviso_teste|juntar|ficha_guardar|calendario_guardar)$/.test(op)) {
      if (EM[op]) return EM[op];
      var pr = eo2(op, extra); EM[op] = pr;
      var fim = function () { setTimeout(function () { delete EM[op]; }, 800); };
      pr.then(fim, fim); return pr;
    }
    return eo2(op, extra);
  }
  function eo2(op, extra) {
    var fd = new FormData(); fd.append("action", "tcd_ent_org"); fd.append("n", EO.n); fd.append("org", EO.org); fd.append("op", op);
    Object.keys(extra || {}).forEach(function (k) { fd.append(k, extra[k]); });
    return fetch(EO.ajax, {method: "POST", credentials: "same-origin", body: fd}).then(function (r) { return r.json(); }).then(function (j) { if (!j || !j.success) throw new Error((j && j.data) || "erro"); return j.data; });
  }
  function eoIniciar() {
    if (!EO) return;
    if (EO.gestor) eo("lista").then(function (d) { PESS = d; if (TAB === "painel" || TAB === "pessoas") painel(); }).catch(function () {});
    calCarregar();
    setTimeout(alertasCarregar, 4000);
    fichasCarregar(function () {
      if (/[?&]ficha=minha/.test(location.search)) { var mf = (FICHAS || []).filter(function (f) { return f.minha; })[0]; fformAbrir(mf || {email: EO.eu, tipo: "produtor"}); }
    });
  }
  function fichasCarregar(cb) {
    eo("fichas").then(function (d) { FICHAS = d.fichas || []; fichasMapa(); if (cb) cb(); }).catch(function () {});
  }
  function fichaProps(f) {
    var pr = {}; Object.keys(f).forEach(function (k) { if (k !== "x" && k !== "y" && k !== "email") pr[k] = f[k]; });
    pr.tipo = f.tipo || "produtor"; pr.fid = f.id; pr.minha = f.minha ? 1 : 0;
    pr.estado = f.preenchida === "gestor" && !+f.confirmada ? "Preenchida pela " + ENT.nome.split(" ·")[0] + ", por confirmar pelo próprio" : "Ficha confirmada pelo próprio";
    return pr;
  }
  function fichasMapa() {
    var m = W.__ipe && W.__ipe.mapa; if (!m || !FICHAS) return;
    var gj = {type: "FeatureCollection", features: FICHAS.filter(function (f) { return isFinite(+f.x) && isFinite(+f.y) && f.x !== "" && f.x != null; }).map(function (f) { return {type: "Feature", properties: fichaProps(f), geometry: {type: "Point", coordinates: [+f.x, +f.y]}}; })};
    PONTOS.fichas = gj; redesDesenhar();
    if (m.getSource("ent-org-fichas")) { m.getSource("ent-org-fichas").setData(gj); return; }
    m.addSource("ent-org-fichas", {type: "geojson", data: gj});
    m.addLayer({id: "ent-org-fichas-p", type: "circle", source: "ent-org-fichas", paint: {"circle-color": "#d9822b", "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 5, 12, 8], "circle-stroke-color": "#16170f", "circle-stroke-width": 2}});
    pontoEventos("ent-org-fichas-p", {id: "fichas", nome: "Fichas dos associados"});
  }
  function pessoasResumo() {
    if (!EO) return "";
    var h = '<div class="sec pes"><div class="t">Pessoas e acesso</div>';
    if (EO.gestor) {
      var u = PESS ? PESS.usados : 0, l = PESS ? PESS.lugares : EO.lugares, cv = PESS ? PESS.convites : [];
      h += '<div class="nums"><div class="n"><b>' + u + (l ? " / " + l : "") + '</b><span>acessos usados</span></div><div class="n"><b>' + cv.filter(function (c) { return c.estado === "aceite"; }).length + '</b><span>já entraram</span></div><div class="n"><b>' + (FICHAS ? FICHAS.length : 0) + '</b><span>fichas</span></div></div>';
      h += '<button type="button" class="ipr-ent-b p" data-ent-tab="pessoas">Dar acesso ao mapa</button> ';
    }
    h += '<button type="button" class="ipr-ent-b" data-ent="minhaficha">A minha ficha</button></div>';
    return h;
  }
  var ESTADOS = {rascunho: "Por enviar", enviado: "Convite enviado", aceite: "Já entrou", anulado: "Anulado"};
  function pessoasHtml() {
    var cv = PESS ? PESS.convites : [], pp = EO.papeis || {};
    var h = '<div class="h"><button type="button" class="ipr-ent-b" data-ent-tab="painel">← Organização</button><b>Pessoas</b></div><div class="c ipr-ent-pes">';
    h += '<div class="q"><div class="tipo">Dar acesso ao mapa</div><h2>' + esc(ENT.nome.split(" ·")[0]) + "</h2></div>";
    if (PESS) h += '<p class="s">' + PESS.usados + (PESS.lugares ? " de " + PESS.lugares : "") + " acessos usados. Os convites só saem quando carregar em «Enviar».</p>";
    h += '<div class="sec"><div class="t">Juntar uma pessoa</div><div class="lin"><input id="ipr-pes-nome" placeholder="Nome"><input id="ipr-pes-email" type="email" placeholder="E-mail"><select id="ipr-pes-papel">' + Object.keys(pp).map(function (k) { return '<option value="' + k + '">' + esc(pp[k]) + "</option>"; }).join("") + '</select><button type="button" class="ipr-ent-b" data-ent="pesjuntar">Juntar</button></div>';
    h += '<button type="button" class="ipr-ent-b" data-ent="pesimportar">Importar contactos (CSV)</button><p class="s">Colunas nome, email e papel (associado, produtor, técnico, parceiro, gestor). De Excel ou Google Sheets: guardar ou descarregar como CSV.</p></div>';
    h += '<div class="sec"><div class="t">Lista</div>';
    if (!PESS) h += '<p class="s">A carregar…</p>';
    else if (!cv.length) h += '<p class="s">Ainda ninguém. Junte pessoas acima ou importe uma lista.</p>';
    else h += cv.map(function (c) {
      var pode = c.estado !== "aceite";
      return '<div class="pe"><label>' + (pode ? '<input type="checkbox" data-ent-sel="' + esc(c.id) + '"' + (SEL[c.id] ? " checked" : "") + ">" : '<span class="ok">✓</span>') + '<span class="nm"><b>' + esc(c.nome || c.email) + "</b><small>" + esc(c.email || "") + " · " + esc(pp[c.papel] || c.papel) + '</small></span></label><span class="st st-' + esc(c.estado) + '">' + esc(ESTADOS[c.estado] || c.estado) + '</span><button type="button" class="mini" data-ent-pficha="' + esc(c.id) + '" title="Ficha">Ficha</button>' + (c.estado === "rascunho" ? '<button type="button" class="mini" data-ent-papagar="' + esc(c.id) + '" title="Tirar da lista">×</button>' : "") + (c.estado === "enviado" ? '<button type="button" class="mini" data-ent-panular="' + esc(c.id) + '" title="O link deixa de funcionar e o acesso volta a ficar livre">' + (ANUL === c.id ? "Confirmar anular" : "Anular") + "</button>" : "") + "</div>";
    }).join("");
    h += "</div>";
    var ns = Object.keys(SEL).filter(function (k) { return SEL[k]; }).length;
    h += '<div class="sec acc">' + (ENVCONF ? '<button type="button" class="ipr-ent-b p" data-ent="pesenviar2">Confirmar: enviar ' + ns + (ns === 1 ? " convite" : " convites") + '</button> <button type="button" class="ipr-ent-b" data-ent="pescancelar">Cancelar</button>' :
      '<button type="button" class="ipr-ent-b p" data-ent="pesenviar"' + (ns ? "" : " disabled") + '>Enviar convites (' + ns + ')</button> <button type="button" class="ipr-ent-b" data-ent="pesteste"' + (ns ? "" : " disabled") + ">Enviar-me um teste</button>") +
      '<p class="s">O teste manda o mesmo e-mail só para ' + esc(EO.eu) + ", para ver como chega.</p>" +
      '<button type="button" class="ipr-ent-b" data-ent="fnova">Nova ficha de produtor</button></div>';
    return h + "</div>";
  }
  // Uma linha de CSV com aspas ("Silva, João") e aspas dobradas.
  function csvLinha(l, sep) {
    var v = [], cur = "", q = false;
    for (var i = 0; i < l.length; i++) {
      var ch = l[i];
      if (q) { if (ch === '"') { if (l[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch === '"') q = true; else if (ch === sep) { v.push(cur.trim()); cur = ""; } else cur += ch;
    }
    v.push(cur.trim()); return v;
  }
  function csvContactos(txt) {
    var ls = txt.replace(/^﻿/, "").split(/\r?\n/).filter(function (l) { return l.trim(); }); if (!ls.length) return [];
    var sep = /;/.test(ls[0]) ? ";" : (/\t/.test(ls[0]) ? "\t" : ",");
    var cab = csvLinha(ls[0], sep).map(function (x) { return x.toLowerCase(); });
    function col(re) { for (var j = 0; j < cab.length; j++) if (re.test(cab[j])) return j; return -1; }
    var ce = col(/^(e-?mail|mail|correio|endere[cç]o de e-?mail)/), cn = col(/^(nome|name|contacto|nome completo|full name)$/), cp = col(/^(papel|tipo|fun[cç][aã]o|role|categoria)/);
    var c1 = col(/^(first name|given name|primeiro nome|nome pr[oó]prio)/), c2 = col(/^(last name|family name|apelido|[uú]ltimo nome)/);
    if (cn < 0) cn = col(/nome|name/);
    var ini = ce < 0 && !(cn >= 0 || c1 >= 0) ? 0 : 1, vistos = {};
    return ls.slice(ini).map(function (l) {
      var v = csvLinha(l, sep);
      var em = ce >= 0 && /@/.test(v[ce] || "") ? v[ce] : (v.filter(function (x) { return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(x); })[0] || "");
      if (!em) { var mm = l.match(/[^\s@<>;,"]+@[^\s@<>;,"]+\.[a-z]{2,}/i); em = mm ? mm[0] : ""; }
      var antes = /</.test(l) ? l.split("<")[0].replace(/["']/g, "").trim() : "";
      em = em.replace(/^.*<([^>]+)>.*$/, "$1").trim().toLowerCase();
      var pa = cp >= 0 ? String(v[cp] || "").toLowerCase() : "associado";
      pa = /produt|agricult/.test(pa) ? "produtor" : /t[eé]cn/.test(pa) ? "tecnico" : /parc/.test(pa) ? "parceiro" : /gest/.test(pa) ? "gestor" : "associado";
      var nm = cn >= 0 && c1 < 0 ? v[cn] : [c1 >= 0 ? v[c1] : (cn >= 0 ? v[cn] : ""), c2 >= 0 ? v[c2] : ""].join(" ").trim();
      if (!nm && antes) nm = antes;
      if (!nm && ce < 0) nm = v.filter(function (x) { return x && !/@/.test(x); })[0] || "";
      return {nome: nm || "", email: em, papel: pa};
    }).filter(function (r) { if (!r.email || vistos[r.email]) return false; vistos[r.email] = 1; return true; });
  }
  // Excel em português grava muitas vezes em Windows-1252: tentar UTF-8 e, se falhar, ler como Windows-1252.
  function lerTexto(f) {
    return f.arrayBuffer().then(function (buf) {
      try { return new TextDecoder("utf-8", {fatal: true}).decode(buf); } catch (e) { return new TextDecoder("windows-1252").decode(buf); }
    });
  }
  function pesAccao(a, t) {
    if (a === "pesjuntar") {
      var r = {nome: (D.getElementById("ipr-pes-nome") || {}).value || "", email: (D.getElementById("ipr-pes-email") || {}).value || "", papel: (D.getElementById("ipr-pes-papel") || {}).value || "associado"};
      if (!/@/.test(r.email)) { aviso("Falta o e-mail."); return true; }
      aviso("A juntar…");
      eo("juntar", {linhas: JSON.stringify([r])}).then(function (d) { PESS = d; if (d.maus && d.maus.length) aviso("E-mail inválido: " + d.maus.join(", ")); painel(); }).catch(function (e) { aviso("Não foi possível juntar: " + e.message); });
      return true;
    }
    if (a === "pesimportar") {
      var i = D.createElement("input"); i.type = "file"; i.accept = ".csv,.txt,.xls,.xlsx,text/csv";
      i.addEventListener("change", function () { var f = i.files && i.files[0]; if (!f) return; if (/\.xlsx?$/i.test(f.name)) { aviso("Isto é um ficheiro Excel. No Excel: Ficheiro › Guardar como › CSV, e carregue esse."); return; } lerTexto(f).then(function (txt) { var rs = csvContactos(txt); if (!rs.length) { aviso("Não encontrei e-mails no ficheiro."); return; } eo("juntar", {linhas: JSON.stringify(rs)}).then(function (d) { PESS = d; aviso(d.novos + (d.novos === 1 ? " pessoa juntada" : " pessoas juntadas") + " à lista" + (d.maus && d.maus.length ? "; " + d.maus.length + " e-mails inválidos" : "") + ". Ainda não foi enviado nada."); painel(); }); }); });
      i.click(); return true;
    }
    if (a === "pesenviar") { ENVCONF = true; painel(); return true; }
    if (a === "pescancelar") { ENVCONF = false; painel(); return true; }
    if (a === "pesenviar2" || a === "pesteste") {
      var ids = Object.keys(SEL).filter(function (k) { return SEL[k]; }); if (!ids.length) return true;
      ENVCONF = false; aviso(a === "pesteste" ? "A enviar o teste…" : "A enviar…");
      eo(a === "pesteste" ? "teste" : "enviar", {ids: JSON.stringify(a === "pesteste" ? ids.slice(0, 1) : ids)}).then(function (d) {
        PESS = d; if (a !== "pesteste") SEL = {};
        aviso(a === "pesteste" ? (d.enviados ? "Teste enviado para " + d.teste + "." : "O teste não saiu.") : d.enviados + (d.enviados === 1 ? " convite enviado" : " convites enviados") + (d.sem_lugar ? "; " + d.sem_lugar + " sem lugar disponível" : "") + (d.falhas && d.falhas.length ? "; falharam: " + d.falhas.join(", ") : "") + ".");
        painel();
      }).catch(function (e) { aviso("Não foi possível enviar: " + e.message); });
      return true;
    }
    if (a === "fnova") { fformAbrir({tipo: "produtor"}); return true; }
    if (a === "minhaficha") { var mf = (FICHAS || []).filter(function (f) { return f.minha; })[0]; fformAbrir(mf || {email: EO.eu, tipo: "produtor"}); return true; }
    if (a === "fmarcar") {
      var m = W.__ipe && W.__ipe.mapa; if (!m) return true; fformLer(); MARCAR = true; aviso("Carregue no mapa, no sítio da exploração.");
      m.once("click", function (e) { MARCAR = false; FFORM.x = +e.lngLat.lng.toFixed(6); FFORM.y = +e.lngLat.lat.toFixed(6); var t0 = Date.now(); (function limpa() { [].forEach.call(D.querySelectorAll(".iprv-pop"), function (x) { x.remove(); }); if (Date.now() - t0 < 2500) setTimeout(limpa, 120); })(); TAB = "fform"; painel(); });
      return true;
    }
    if (a === "fguardar") {
      fformLer(); var f = FFORM;
      if (!f.nome) { aviso("Falta o nome."); return true; }
      eo("ficha_guardar", {ficha: JSON.stringify(f)}).then(function (d) { aviso("Ficha guardada."); fichasCarregar(function () { var nf = (FICHAS || []).filter(function (x) { return x.id === d.id; })[0]; if (nf && nf.x != null && nf.x !== "") { FICHA = {pr: fichaProps(nf), xy: [+nf.x, +nf.y], cam: {id: "fichas", nome: "Fichas dos associados"}}; TAB = "ficha"; } else TAB = EO.gestor ? "pessoas" : "painel"; painel(); }); }).catch(function (e) { aviso("Não foi possível guardar: " + e.message); });
      return true;
    }
    if (a === "farquivar" && FICHA && FICHA.pr.fid && EO && EO.gestor) {
      var fid = FICHA.pr.fid;
      if (FARQ !== fid) { FARQ = fid; painel(); return true; }
      FARQ = null; aviso("A arquivar…");
      eo("ficha_arquivar", {id: fid}).then(function () { aviso("Ficha arquivada. Deixa de aparecer no mapa; a equipa do IPR pode repô-la."); TAB = "painel"; FICHA = null; fichasCarregar(); }).catch(function (e) { aviso("Não foi possível arquivar: " + e.message); painel(); });
      return true;
    }
    if (a === "feditar" && FICHA && FICHA.pr.fid) { var ef = (FICHAS || []).filter(function (x) { return x.id === FICHA.pr.fid; })[0]; if (ef) fformAbrir(ef); return true; }
    return false;
  }
  function fformAbrir(f) { FFORM = JSON.parse(JSON.stringify(f || {})); TAB = "fform"; painel(); }
  var FCAMPOS = [["nome", "Nome da exploração ou do produtor"], ["o_que", "O que produz"], ["local", "Localidade e concelho"], ["certificacao", "Certificação (organismo, desde quando)"], ["venda", "Venda directa: produtos e onde"], ["visitas", "Visitas (ex.: com marcação, aos sábados)"], ["terras", "Terra disponível para jovens agricultores"], ["cabaz", "Entrega em que cabazes ou AMAP"], ["site", "Site"], ["contacto", "Contacto público (telefone ou e-mail)"]];
  function fformHtml(f) {
    var h = '<div class="h"><button type="button" class="ipr-ent-b" data-ent-tab="' + (EO && EO.gestor ? "pessoas" : "painel") + '">← Voltar</button><b>Ficha</b></div><div class="c ipr-ent-ff">';
    h += '<div class="q"><div class="tipo">' + (f.id ? "Editar ficha" : "Nova ficha") + "</div><h2>" + esc(f.nome || "Ficha de produtor") + "</h2></div>";
    if (EO && EO.gestor) h += '<label>E-mail da pessoa (liga a ficha à conta dela)</label><input data-ff="email" type="email" value="' + esc(f.email || "") + '">';
    h += '<label>Tipo</label><select data-ff="tipo">' + ["produtor", "mercado", "feira", "loja", "cabaz"].map(function (k) { return '<option value="' + k + '"' + ((f.tipo || "produtor") === k ? " selected" : "") + ">" + esc(TIPOS[k]) + "</option>"; }).join("") + "</select>";
    FCAMPOS.forEach(function (k) { h += "<label>" + esc(k[1]) + '</label><textarea rows="' + (k[0] === "nome" || k[0] === "site" || k[0] === "contacto" || k[0] === "local" ? 1 : 2) + '" data-ff="' + k[0] + '">' + esc(f[k[0]] || "") + "</textarea>"; });
    h += '<label>Posição no mapa</label><p class="s">' + (f.x != null && f.x !== "" ? "Marcada: " + (+f.y).toFixed(5) + ", " + (+f.x).toFixed(5) : "Ainda sem posição.") + '</p><button type="button" class="ipr-ent-b" data-ent="fmarcar">Marcar no mapa</button>';
    h += '<div class="sec"><button type="button" class="ipr-ent-b p" data-ent="fguardar">Guardar ficha</button></div>';
    h += '<p class="s">' + (EO && EO.gestor && f.email && f.email !== EO.eu ? "Fica marcada como preenchida pela organização até a pessoa a confirmar." : "Os dados da ficha ficam visíveis para quem tem acesso ao mapa. O e-mail não é mostrado.") + "</p>";
    return h + "</div>";
  }
  function fformLer() { [].forEach.call(D.querySelectorAll("#ipr-ent-dir [data-ff]"), function (x) { FFORM[x.getAttribute("data-ff")] = x.value; }); }


  // ---- Números vivos, calendário, alertas, oferta e procura, avisos e relatório ----
  function todosPontos() { var r = []; Object.keys(PONTOS).forEach(function (k) { (PONTOS[k].features || []).forEach(function (f) { if (f.geometry && f.geometry.type === "Point") r.push(f); }); }); return r; }
  function vivos() {
    if (!AGRO) return null; // números da produção: só na associação agrícola; as outras usam numeros() e X.numeros
    var ps = todosPontos(); if (!ps.length) return null;
    var c = {produtor: 0, venda: 0, cabaz: 0, ilhas: 0, fichas: FICHAS ? FICHAS.length : 0};
    ps.forEach(function (f) { var t = f.properties.tipo || "produtor", x = f.geometry.coordinates[0];
      if (t === "produtor") c.produtor++; else if (t === "mercado" || t === "feira" || t === "loja") c.venda++; else if (t === "cabaz") c.cabaz++;
      if (x < -15) c.ilhas++; });
    return [["Produtores no mapa", c.produtor], ["Mercados, feiras e lojas", c.venda], ["Cabazes e AMAP", c.cabaz], ["Fichas dos associados", c.fichas], ["Pontos nos Açores e Madeira", c.ilhas]];
  }
  var MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
  var CAL = null, ALERTAS = null, OP = null, OPON = false, AVISO = null;
  var CAL_PROPOSTA = [
    [1, "trabalho", "Planear rotações e encomendar sementes biológicas; podas de inverno das fruteiras."], [1, "sementeira", "Alfobre protegido: alface e couves."],
    [2, "sementeira", "Alfobre protegido: tomate, pimento e beringela."], [2, "trabalho", "Plantar fruteiras de raiz nua; composto na adubação de fundo."],
    [3, "sementeira", "Ao ar livre: cenoura, ervilha, rabanete e espinafre; plantar batata."],
    [4, "plantacao", "Transplantar alface e couves; incorporar os adubos verdes de inverno."],
    [5, "plantacao", "Transplantar tomate, pimento, beringela, curgete e pepino; semear feijão e milho; cobrir o solo."],
    [6, "trabalho", "Vigiar afídeos e escaravelho, favorecer os auxiliares; guardar semente das culturas de primavera."],
    [7, "trabalho", "Rega gota-a-gota e acolchoamento; alfobre de couves de inverno."],
    [8, "trabalho", "Recolha de semente; sementeiras de outono (alface, nabo); atenção ao perigo de incêndio."],
    [9, "evento", "23 de Setembro: Dia Europeu da Agricultura Biológica."], [9, "sementeira", "Adubos verdes; plantar morango."],
    [10, "sementeira", "Semear fava, ervilha e cebola; plantar alho; compostar os restos das culturas de verão."],
    [11, "evento", "18 de Novembro: seminário «Sementes, Plantas e Outro Material de Propagação em Agricultura Biológica», ESAC, Coimbra (Agrobio)."], [11, "plantacao", "Plantar fruteiras; manter o solo coberto."],
    [12, "trabalho", "Balanço da campanha; preparar o controlo e a certificação do ano seguinte."]
  ];
  var CALTIPOS = {sementeira: "Sementeira", plantacao: "Plantação", colheita: "Colheita", trabalho: "Trabalhos", evento: "Evento", nota: "Nota"};
  function calCarregar() { if (!EO) return; eo("calendario").then(function (d) { CAL = d.cal || []; if (TAB === "painel" || TAB === "cal") painel(); }).catch(function () {}); }
  function calMes(m) { return (CAL || []).filter(function (x) { return +x.mes === m; }); }
  function calResumo() {
    if (!EO) return "";
    var m = new Date().getMonth() + 1, es = calMes(m);
    var h = '<div class="sec cal"><div class="t">Calendário · ' + MESES[m - 1] + "</div>";
    if (CAL === null) h += '<p class="s">A carregar…</p>';
    else if (!es.length) h += '<p class="s">' + (CAL.length ? "Nada marcado para este mês." : (X.cal ? "O " + X.cal.toLowerCase() + " ainda está vazio." : "O calendário do agricultor ainda está vazio.")) + "</p>";
    else h += es.map(function (x) { return '<div class="ce"><span class="ct ct-' + esc(x.tipo) + '">' + esc(CALTIPOS[x.tipo] || x.tipo) + "</span>" + esc(x.titulo || x.texto) + "</div>"; }).join("");
    return h + '<button type="button" class="ipr-ent-b" data-ent-tab="cal">Calendário do ano</button></div>';
  }
  function calHtml() {
    var g = EO && EO.gestor, m0 = new Date().getMonth() + 1;
    var h = '<div class="h"><button type="button" class="ipr-ent-b" data-ent-tab="painel">← Organização</button><b>Calendário</b></div><div class="c ipr-ent-cal">';
    h += '<div class="q"><div class="tipo">' + esc(X.cal || "Calendário do agricultor") + '</div><h2>' + esc(ENT.nome.split(" ·")[0]) + "</h2></div>";
    h += '<p class="s">' + (g ? "É a organização que define o calendário. Os associados vêem o mês em curso no painel, e pode enviar-lhes o mês por e-mail." : "Definido pela organização.") + "</p>";
    if (g && CAL && !CAL.length) h += '<div class="sec"><button type="button" class="ipr-ent-b p" data-ent="calproposta">Começar com uma proposta</button><p class="s">Uma base de hortícolas e eventos para editar. Ajuste ao litoral, ao interior e às ilhas.</p></div>';
    h += '<div class="crono">' + MESES.map(function (n, i) { var k = calMes(i + 1).length; return '<a href="#cal-' + (i + 1) + '" class="cm' + (i + 1 === m0 ? " on" : "") + '"><b>' + n.slice(0, 3) + "</b><span>" + (k || "") + "</span></a>"; }).join("") + "</div>";
    MESES.forEach(function (n, i) {
      var es = calMes(i + 1);
      h += '<div class="sec" id="cal-' + (i + 1) + '"><div class="t">' + n + "</div>";
      h += es.map(function (x, j) { return '<div class="ce"><span class="ct ct-' + esc(x.tipo) + '">' + esc(CALTIPOS[x.tipo] || x.tipo) + "</span>" + esc(x.titulo || x.texto) + (g ? ' <button type="button" class="mini" data-ent-caltira="' + (i + 1) + ":" + j + '">×</button>' : "") + "</div>"; }).join("") || '<p class="s">—</p>';
      if (g) h += '<div class="lin cal-add"><select data-calt="' + (i + 1) + '">' + Object.keys(CALTIPOS).map(function (k) { return '<option value="' + k + '">' + CALTIPOS[k] + "</option>"; }).join("") + '</select><input data-calx="' + (i + 1) + '" placeholder="Juntar ao mês"><button type="button" class="ipr-ent-b" data-ent-caljunta="' + (i + 1) + '">Juntar</button></div>';
      h += "</div>";
    });
    if (g) h += '<div class="sec"><button type="button" class="ipr-ent-b p" data-ent="calenviar">Enviar o mês de ' + MESES[m0 - 1] + " aos associados</button></div>";
    return h + "</div>";
  }
  function calGuardar() { return eo("calendario_guardar", {cal: JSON.stringify(CAL)}).then(function (d) { CAL = d.cal; painel(); }); }

  // Alertas: avisos do IPMA por distrito e perigo de incêndio por concelho, para os sítios das fichas e dos produtores.
  var DISTR = {AVR: [-8.65, 40.64], BJA: [-7.86, 38.02], BRG: [-8.42, 41.55], BGC: [-6.76, 41.81], CBO: [-7.49, 39.82], CBR: [-8.43, 40.21], EVR: [-7.91, 38.57], FAR: [-7.93, 37.02], GDA: [-7.27, 40.54], LRA: [-8.81, 39.74], LSB: [-9.14, 38.72], PTG: [-7.43, 39.29], PTO: [-8.61, 41.15], STM: [-8.68, 39.24], STB: [-8.89, 38.52], VCT: [-8.83, 41.69], VRL: [-7.74, 41.3], VIS: [-7.91, 40.66], MCS: [-16.91, 32.65], MCN: [-16.9, 32.83], MPS: [-16.34, 33.07], AOR: [-25.67, 37.75], ACE: [-27.22, 38.66], AOC: [-31.13, 39.45]};
  function dist(a, b) { var R = 6371, dLa = (b[1] - a[1]) * Math.PI / 180, dLo = (b[0] - a[0]) * Math.PI / 180, x = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a[1] * Math.PI / 180) * Math.cos(b[1] * Math.PI / 180) * Math.sin(dLo / 2) * Math.sin(dLo / 2); return 2 * R * Math.asin(Math.sqrt(x)); }
  function maisPerto(p, tab) { var mk = null, md = 1e9; Object.keys(tab).forEach(function (k) { var d = dist(p, tab[k]); if (d < md) { md = d; mk = k; } }); return mk; }
  function alertasCarregar() {
    var ps = todosPontos().filter(function (f) { var t = f.properties.tipo || "produtor"; return X.alertas ? X.alertas[0].indexOf(t) >= 0 : t === "produtor"; }); if (!ps.length) return;
    var nom = {yellow: "amarelo", orange: "laranja", red: "vermelho"}, out = [];
    Promise.all([
      fetch("https://api.ipma.pt/open-data/forecast/warnings/warnings_www.json").then(function (r) { return r.json(); }).catch(function () { return []; }),
      fetch("https://api.ipma.pt/open-data/forecast/meteorology/rcm/rcm-d0.json").then(function (r) { return r.json(); }).catch(function () { return null; })
    ]).then(function (rs) {
      var av = rs[0] || [], rcm = rs[1], porD = {};
      ps.forEach(function (f) { var d = maisPerto(f.geometry.coordinates, DISTR); (porD[d] = porD[d] || []).push(f.properties.nome); });
      av.forEach(function (a) { if (!a || !nom[a.awarenessLevelID] || !porD[a.idAreaAviso]) return; var fim = a.endTime ? new Date(a.endTime) : null; if (fim && fim < new Date()) return;
        out.push({n: a.awarenessLevelID === "red" ? 3 : a.awarenessLevelID === "orange" ? 2 : 1, t: "Aviso " + nom[a.awarenessLevelID] + " de " + String(a.awarenessTypeName || "").toLowerCase() + " (IPMA)", q: porD[a.idAreaAviso]}); });
      if (rcm && rcm.local) {
        var loc = {}; Object.keys(rcm.local).forEach(function (k) { var l = rcm.local[k]; if (l && isFinite(+l.longitude) && isFinite(+l.latitude)) loc[k] = [+l.longitude, +l.latitude]; });
        var altos = {};
        ps.forEach(function (f) { var k = maisPerto(f.geometry.coordinates, loc); if (!k) return; var v = +(((rcm.local[k] || {}).data || {}).rcm); if (v >= 4) (altos[v] = altos[v] || []).push(f.properties.nome); });
        Object.keys(altos).forEach(function (v) { out.push({n: +v === 5 ? 3 : 2, t: "Perigo de incêndio " + (+v === 5 ? "máximo" : "muito elevado") + " hoje (IPMA)", q: altos[v]}); });
      }
      var g = {}; out.forEach(function (a) { if (g[a.t]) g[a.t].q = g[a.t].q.concat(a.q); else g[a.t] = a; }); out = Object.keys(g).map(function (k) { return g[k]; });
      out.sort(function (a, b) { return b.n - a.n; }); ALERTAS = out; if (TAB === "painel") painel();
    });
  }
  function alertasResumo() {
    if (ALERTAS === null) return "";
    var h = '<div class="sec al"><div class="t">' + esc(X.alertas ? X.alertas[1] : "Alertas para os associados") + '</div>';
    if (!ALERTAS.length) h += '<p class="s">Sem avisos do IPMA nem perigo de incêndio alto nos sítios dos produtores.</p>';
    else h += ALERTAS.slice(0, 5).map(function (a) { return '<div class="ale n' + a.n + '"><b>' + esc(a.t) + "</b><span>" + a.q.length + (a.q.length === 1 ? " produtor: " : " produtores: ") + esc(a.q.slice(0, 3).join(", ")) + (a.q.length > 3 ? "…" : "") + "</span></div>"; }).join("");
    return h + "</div>";
  }

  // Oferta e procura: cada ponto de venda conta os produtores a menos de 50 km; os que têm poucos são lacunas.
  var RAIO = 50;
  function opCalcular() {
    var ps = todosPontos(), of = ps.filter(function (f) { return (f.properties.tipo || "produtor") === "produtor"; }), pr = ps.filter(function (f) { var t = f.properties.tipo; return t === "mercado" || t === "feira" || t === "loja" || t === "cabaz"; });
    var venda = pr.map(function (f) { var n = of.filter(function (o) { return dist(f.geometry.coordinates, o.geometry.coordinates) <= RAIO; }).length; return {f: f, n: n}; });
    var longe = of.filter(function (o) { return !pr.some(function (f) { return dist(f.geometry.coordinates, o.geometry.coordinates) <= 40; }); });
    OP = {venda: venda, longe: longe};
  }
  function opMapa(on) {
    var m = W.__ipe && W.__ipe.mapa; if (!m) return; OPON = on;
    if (!on) { if (m.getLayer("ent-op-c")) m.setLayoutProperty("ent-op-c", "visibility", "none"); return; }
    opCalcular();
    var gj = {type: "FeatureCollection", features: OP.venda.map(function (v) { return {type: "Feature", properties: {n: v.n, nome: v.f.properties.nome}, geometry: v.f.geometry}; })};
    if (m.getSource("ent-op")) m.getSource("ent-op").setData(gj); else {
      m.addSource("ent-op", {type: "geojson", data: gj});
      var antes = m.getLayer("ent-org-redes-l") ? "ent-org-redes-l" : undefined;
      m.addLayer({id: "ent-op-c", type: "circle", source: "ent-op", paint: {
        "circle-radius": ["interpolate", ["exponential", 2], ["zoom"], 5, RAIO * 1000 / 3800, 10, RAIO * 1000 / 118.8],
        "circle-color": ["step", ["get", "n"], "#d9542b", 1, "#d8b64a", 3, "#94BE39"], "circle-opacity": 0.12, "circle-stroke-color": ["step", ["get", "n"], "#d9542b", 1, "#d8b64a", 3, "#94BE39"], "circle-stroke-width": 1}}, antes);
    }
    m.setLayoutProperty("ent-op-c", "visibility", "visible");
  }
  // Aptidão para jovens agricultores biológicos (aptidao-bio.js): resumo no painel, com os concelhos de melhor média.
  var APTD = null;
  function aptResumo() {
    var A = W.__iprAptidao; if (!A || (!AGRO && !X.apt)) return "";
    if (!APTD) { A.dados(function (d) { APTD = d; if (TAB === "painel") painel(); }); }
    var on = A.ligada(), h = '<div class="sec"><div class="t">Onde instalar-se · aptidão biológica</div>';
    h += '<p class="s">Zonas boas para um jovem agricultor biológico, com dez critérios positivos: solo, matéria orgânica, longe de pressões, chuva, água subterrânea, água de rega, mercado, terra acessível, zonas pouco procuradas e rede de apoio. Continente, Açores e Madeira.</p>';
    if (APTD) {
      var top = APTD.conc.filter(function (c) { return c[2] != null && c[3] >= 3 && !/Azores|Madeira|Açores/.test(c[1] || ""); }).sort(function (a, b) { return b[2] - a[2]; }).slice(0, 8);
      h += '<ol class="apt">' + top.map(function (c) { return "<li>" + esc(c[0]) + ' <span class="s">' + esc(c[1] || "") + "</span> <b>" + c[2] + "</b></li>"; }).join("") + "</ol>";
      var ilhas = APTD.conc.filter(function (c) { return c[2] != null && /Azores|Madeira|Açores/.test(c[1] || ""); }).sort(function (a, b) { return b[2] - a[2]; }).slice(0, 3);
      if (ilhas.length) h += '<p class="s">Nas ilhas (comparadas entre si): ' + ilhas.map(function (c) { return esc(c[0]) + " (" + c[2] + ")"; }).join(", ") + ".</p>";
    }
    h += '<button type="button" class="ipr-ent-b' + (on ? "" : " p") + '" data-ent="aptmapa">' + (on ? "Esconder do mapa" : "Ver no mapa") + "</button> ";
    h += '<button type="button" class="ipr-ent-b" data-ent="regmapa">Regadio público</button></div>';
    return h;
  }
  function opResumo() {
    if (!AGRO || !todosPontos().length) return "";
    opCalcular();
    var lac = OP.venda.filter(function (v) { return v.n === 0; }), pou = OP.venda.filter(function (v) { return v.n > 0 && v.n < 3; });
    var h = '<div class="sec op"><div class="t">Oferta e procura</div><p class="s">Com os produtores que já estão no mapa, quantos há a menos de ' + RAIO + " km de cada ponto de venda.</p>";
    h += '<div class="nums"><div class="n"><b>' + lac.length + '</b><span>pontos de venda sem produtores perto</span></div><div class="n"><b>' + pou.length + '</b><span>com 1 ou 2</span></div><div class="n"><b>' + OP.longe.length + '</b><span>produtores longe de onde vender</span></div></div>';
    if (lac.length) h += '<p class="s">Sem produtores perto: ' + esc(lac.slice(0, 4).map(function (v) { return v.f.properties.nome.split(" ·")[0]; }).join(", ")) + (lac.length > 4 ? "…" : "") + "</p>";
    return h + '<button type="button" class="ipr-ent-b" data-ent="opmapa">' + (OPON ? "Esconder do mapa" : "Ver no mapa") + "</button></div>";
  }

  // Avisos por zona: a todos, ou às fichas a menos de X km de um sítio marcado no mapa.
  function avisoHtml() {
    var A = AVISO || (AVISO = {titulo: "", texto: "", raio: 30, centro: null}), alvo = avisoAlvo();
    var h = '<div class="h"><button type="button" class="ipr-ent-b" data-ent-tab="painel">← Organização</button><b>Aviso</b></div><div class="c ipr-ent-ff">';
    h += '<div class="q"><div class="tipo">Aviso aos associados</div><h2>' + esc(ENT.nome.split(" ·")[0]) + "</h2></div>";
    h += '<label>Título</label><input data-av="titulo" value="' + esc(A.titulo) + '"><label>Mensagem</label><textarea rows="6" data-av="texto">' + esc(A.texto) + "</textarea>";
    h += '<label>A quem</label><p class="s">' + (A.centro ? "Fichas a menos de " + A.raio + " km do sítio marcado: " : "Todas as fichas com e-mail: ") + "<b>" + alvo.length + "</b>.</p>";
    h += '<div class="lin"><input data-av="raio" type="number" min="1" max="500" value="' + A.raio + '"><button type="button" class="ipr-ent-b" data-ent="avmarcar">' + (A.centro ? "Mudar o sítio" : "Só uma zona: marcar no mapa") + "</button></div>" + (A.centro ? '<button type="button" class="ipr-ent-b" data-ent="avtodos">Enviar a todos</button>' : "");
    h += '<div class="sec acc">' + (ENVCONF ? '<button type="button" class="ipr-ent-b p" data-ent="avenviar2">Confirmar: enviar a ' + alvo.length + '</button> <button type="button" class="ipr-ent-b" data-ent="pescancelar">Cancelar</button>' : '<button type="button" class="ipr-ent-b p" data-ent="avenviar"' + (alvo.length ? "" : " disabled") + '>Enviar</button> <button type="button" class="ipr-ent-b" data-ent="avteste">Enviar-me um teste</button>') + "</div>";
    return h + "</div>";
  }
  function avisoAlvo() { var A = AVISO || {}; return (FICHAS || []).filter(function (f) { if (!f.email) return false; if (!A.centro) return true; return f.x != null && f.x !== "" && dist(A.centro, [+f.x, +f.y]) <= (+A.raio || 30); }); }
  function avisoLer() { [].forEach.call(D.querySelectorAll("#ipr-ent-dir [data-av]"), function (x) { AVISO[x.getAttribute("data-av")] = x.getAttribute("data-av") === "raio" ? +x.value || 30 : x.value; }); }

  // Relatório para financiadores: página para imprimir ou guardar em PDF, com o mapa e os números.
  function relatorio() {
    var m = W.__ipe && W.__ipe.mapa, img = "", feito = false;
    // A janela abre-se já, no clique (senão o navegador bloqueia-a); o conteúdo entra quando o mapa estiver desenhado.
    var w = W.open("", "_blank");
    if (!w) { aviso("O navegador bloqueou a janela do relatório. Permita janelas para este site."); return; }
    w.document.write('<p style="font:14px Arial;padding:30px">A preparar o relatório…</p>');
    function abrir() {
      if (feito) return; feito = true;
      var vv = vivos() || [], ps = todosPontos(), por = {};
      ps.forEach(function (f) { var t = f.properties.tipo || "produtor"; (por[t] = por[t] || []).push(f.properties); });
      var hoje = new Date().toLocaleDateString("pt-PT", {day: "numeric", month: "long", year: "numeric"});
      var nome = ENT.nome.split(" ·")[0];
      var h = '<!doctype html><html lang="pt"><head><meta charset="utf-8"><title>Relatório · ' + esc(nome) + '</title><style>body{font:13px/1.5 Inter,Arial,sans-serif;color:#1d1e17;margin:32px auto;max-width:820px;padding:0 20px}h1{font:600 26px Outfit,Arial,sans-serif;margin:0}h2{font:600 16px Arial;margin:26px 0 8px;border-bottom:1px solid #ddd;padding-bottom:4px}.k{display:flex;gap:10px;flex-wrap:wrap;margin:16px 0}.k div{border:1px solid #ddd;border-radius:6px;padding:10px 12px;min-width:120px}.k b{display:block;font-size:22px}.s{color:#666}img{width:100%;border:1px solid #ddd;border-radius:6px}table{width:100%;border-collapse:collapse}td,th{text-align:left;padding:4px 6px;border-bottom:1px solid #eee;vertical-align:top}.p{position:fixed;top:12px;right:12px}@media print{.p{display:none}}</style></head><body>';
      h += '<button class="p" onclick="print()">Imprimir ou guardar em PDF</button><div class="s">IPR Atlas · relatório da organização · ' + esc(hoje) + "</div><h1>" + esc(ENT.nome) + "</h1>";
      h += '<div class="k">' + vv.map(function (n) { return "<div><b>" + n[1] + "</b>" + esc(n[0]) + "</div>"; }).join("") + "</div>";
      if (img) h += "<h2>Mapa</h2><img src=\"" + img + "\">";
      if (APTD) { var tp = APTD.conc.filter(function (c) { return c[2] != null && c[3] >= 3 && !/Azores|Madeira|Açores/.test(c[1] || ""); }).sort(function (a, b) { return b[2] - a[2]; }).slice(0, 12); h += "<h2>Onde instalar-se: aptidão para jovens agricultores biológicos</h2><p>Dez critérios positivos (solo, matéria orgânica, longe de pressões, chuva, água subterrânea, água de rega, mercado, terra acessível, zonas pouco procuradas, rede de apoio), numa malha de 3 km no continente e 1,2 km nas ilhas. Fontes: APA, ICNF, DGADR, INE e o mapa da Agrobio. Concelhos com melhor média:</p><table><tr><th>Concelho</th><th>Distrito</th><th>Média</th></tr>" + tp.map(function (c) { return "<tr><td>" + esc(c[0]) + "</td><td>" + esc(c[1] || "") + "</td><td>" + c[2] + "</td></tr>"; }).join("") + "</table>"; }
      if (OP) { var lac = OP.venda.filter(function (v) { return v.n === 0; }); h += "<h2>Oferta e procura</h2><p>" + OP.venda.length + " pontos de venda, dos quais " + lac.length + " sem produtores a menos de " + RAIO + " km; " + OP.longe.length + " produtores a mais de 40 km de um ponto de venda.</p>"; }
      [["produtor", "Produtores"], ["mercado", "Mercados"], ["feira", "Feiras"], ["loja", "Lojas e cooperativas"], ["cabaz", "Cabazes e AMAP"], ["bioregiao", "Bio-regiões"]].forEach(function (t) {
        var l = por[t[0]]; if (!l || !l.length) return;
        h += "<h2>" + t[1] + " (" + l.length + ")</h2><table>" + l.map(function (p) { return "<tr><td><b>" + esc(p.nome) + "</b></td><td>" + esc(p.local || "") + "</td><td>" + esc(p.o_que || p.dia || "") + "</td></tr>"; }).join("") + "</table>";
      });
      if (PESS) h += "<h2>Pessoas</h2><p>" + PESS.convites.filter(function (c) { return c.estado === "aceite"; }).length + " pessoas com acesso ao mapa; " + (FICHAS || []).length + " fichas preenchidas.</p>";
      h += '<p class="s" style="margin-top:30px">Fontes públicas indicadas em cada ponto; pontos em proposta estão por confirmar pela organização. IPR · Instituto de Planeamento Regenerativo · Terracrua Design.</p></body></html>';
      w.document.open(); w.document.write(h); w.document.close();
    }
    if (!m) { abrir(); return; }
    m.once("render", function () { try { img = m.getCanvas().toDataURL("image/jpeg", 0.85); } catch (e) { img = ""; } abrir(); });
    m.triggerRepaint(); setTimeout(abrir, 2500);
  }
  function extrasAccao(a, t) {
    if (a === "calproposta") { CAL = CAL_PROPOSTA.map(function (x) { return {mes: x[0], tipo: x[1], titulo: x[2], fonte: x[1] === "evento" ? "INFOBIO (Agrobio)" : "proposta Terracrua Design, a validar"}; }); calGuardar(); return true; }
    if (a === "calenviar") { var m0 = new Date().getMonth() + 1; AVISO = {titulo: "Calendário de " + MESES[m0 - 1], texto: calMes(m0).map(function (x) { return "· " + (CALTIPOS[x.tipo] || x.tipo) + ": " + (x.titulo || x.texto); }).join("\n"), raio: 30, centro: null}; TAB = "aviso"; painel(); return true; }
    if (a === "opmapa") { opMapa(!OPON); painel(); return true; }
    if (a === "aptmapa" && W.__iprAptidao) { W.__iprAptidao.ligar(!W.__iprAptidao.ligada()); painel(); return true; }
    if (a === "regmapa" && W.__iprAptidao) { W.__iprAptidao.regadio(true); aviso("Perímetros de rega públicos da DGADR (sem o Alqueva)."); return true; }
    if (a === "relatorio") { relatorio(); return true; }
    if (a === "avnovo") { AVISO = null; TAB = "aviso"; painel(); return true; }
    if (a === "avmarcar") { var m = W.__ipe && W.__ipe.mapa; avisoLer(); MARCAR = true; aviso("Carregue no mapa no centro da zona."); m.once("click", function (e) { MARCAR = false; AVISO.centro = [e.lngLat.lng, e.lngLat.lat]; var t0 = Date.now(); (function limpa() { [].forEach.call(D.querySelectorAll(".iprv-pop"), function (x) { x.remove(); }); if (Date.now() - t0 < 2500) setTimeout(limpa, 120); })(); TAB = "aviso"; painel(); }); return true; }
    if (a === "avtodos") { avisoLer(); AVISO.centro = null; painel(); return true; }
    if (a === "avenviar") { avisoLer(); ENVCONF = true; painel(); return true; }
    if (a === "avenviar2" || a === "avteste") {
      avisoLer(); ENVCONF = false; if (!AVISO.titulo || !AVISO.texto) { aviso("Falta o título ou a mensagem."); painel(); return true; }
      var ids = avisoAlvo().map(function (f) { return f.id; });
      aviso(a === "avteste" ? "A enviar o teste…" : "A enviar…");
      eo(a === "avteste" ? "aviso_teste" : "aviso", {titulo: AVISO.titulo, texto: AVISO.texto, fichas: JSON.stringify(ids)}).then(function (d) { aviso(a === "avteste" ? "Teste enviado para " + d.teste + "." : d.enviados + (d.enviados === 1 ? " aviso enviado." : " avisos enviados.")); if (a !== "avteste") { AVISO = null; TAB = "painel"; } painel(); }).catch(function (e) { aviso("Não foi possível enviar: " + e.message); });
      return true;
    }
    return false;
  }

  // ---- Fichas ----
  var PONTOS = {}, DICA = null, FICHA = null;
  var TIPOS = {produtor: "Produtor", mercado: "Mercado", feira: "Feira", loja: "Loja", cabaz: "Cabazes (AMAP / CSA)", escola: "Ensino e formação", cert: "Certificação", bioregiao: "Bio-região", territorio: "Território", sede: "Sede", sementes: "Sementes", demo: "Campo de demonstração"};
  if (X.tipos) Object.keys(X.tipos).forEach(function (k) { TIPOS[k] = X.tipos[k]; });
  // Pontos vindos do OpenStreetMap trazem o tipo como etiqueta («amenity=school»): mostra-se o nome em português (14/11/2026).
  var OSMT = {"amenity=school": "Escola", "amenity=kindergarten": "Jardim de infância", "amenity=townhall": "Câmara ou junta", "amenity=library": "Biblioteca", "amenity=pharmacy": "Farmácia", "amenity=clinic": "Clínica", "amenity=doctors": "Médico", "amenity=hospital": "Hospital", "amenity=fire_station": "Bombeiros", "amenity=police": "Polícia / GNR", "amenity=post_office": "Correios", "amenity=community_centre": "Centro comunitário", "amenity=social_facility": "Equipamento social", "amenity=place_of_worship": "Igreja ou capela", "amenity=grave_yard": "Cemitério", "amenity=marketplace": "Mercado", "amenity=fountain": "Fonte", "amenity=drinking_water": "Água potável", "amenity=water_point": "Ponto de água", "amenity=shelter": "Abrigo", "amenity=restaurant": "Restaurante", "amenity=cafe": "Café", "amenity=bar": "Bar", "amenity=bank": "Banco", "amenity=atm": "Multibanco", "amenity=fuel": "Combustível", "amenity=parking": "Estacionamento", "amenity=toilets": "Sanitários", "amenity=recycling": "Reciclagem", "amenity=bus_station": "Estação de autocarros", "amenity=theatre": "Teatro", "amenity=arts_centre": "Centro cultural", "amenity=public_bath": "Balneário", "amenity=bbq": "Churrasqueira", "amenity=bench": "Banco de jardim",
    "man_made=water_well": "Poço", "man_made=water_tower": "Depósito de água", "man_made=water_works": "Captação / tratamento", "man_made=reservoir_covered": "Reservatório", "man_made=windmill": "Moinho de vento", "man_made=watermill": "Moinho de água", "man_made=tower": "Torre", "man_made=cross": "Cruzeiro", "man_made=lighthouse": "Farol", "man_made=communications_tower": "Torre de comunicações",
    "natural=spring": "Nascente", "natural=water": "Água", "natural=peak": "Cume", "natural=cave_entrance": "Gruta", "natural=tree": "Árvore notável", "natural=wetland": "Zona húmida", "natural=beach": "Praia",
    "water=pond": "Charca", "water=reservoir": "Albufeira", "water=lake": "Lagoa", "water=river": "Rio", "waterway=dam": "Barragem / açude", "waterway=weir": "Açude", "landuse=reservoir": "Albufeira", "landuse=basin": "Bacia de retenção",
    "historic=castle": "Castelo", "historic=church": "Igreja histórica", "historic=chapel": "Capela", "historic=monument": "Monumento", "historic=memorial": "Memorial", "historic=archaeological_site": "Sítio arqueológico", "historic=ruins": "Ruínas", "historic=mill": "Moinho", "historic=wayside_cross": "Cruzeiro", "historic=wayside_shrine": "Alminhas", "historic=building": "Edifício histórico", "historic=manor": "Solar", "historic=bridge": "Ponte histórica", "historic=milestone": "Marco", "historic=tomb": "Túmulo", "historic=boundary_stone": "Marco de fronteira",
    "tourism=viewpoint": "Miradouro", "tourism=museum": "Museu", "tourism=information": "Informação turística", "tourism=picnic_site": "Parque de merendas", "tourism=camp_site": "Parque de campismo", "tourism=hotel": "Hotel", "tourism=guest_house": "Alojamento local", "tourism=hostel": "Hostel", "tourism=apartment": "Apartamento turístico", "tourism=chalet": "Casa de campo", "tourism=attraction": "Atracção", "tourism=artwork": "Arte pública", "tourism=wilderness_hut": "Abrigo de montanha",
    "leisure=park": "Parque", "leisure=playground": "Parque infantil", "leisure=pitch": "Campo desportivo", "leisure=sports_centre": "Pavilhão desportivo", "leisure=swimming_pool": "Piscina", "leisure=bird_hide": "Abrigo de observação", "leisure=nature_reserve": "Reserva natural", "leisure=garden": "Jardim", "leisure=fitness_station": "Estação de exercício",
    "shop=supermarket": "Supermercado", "shop=convenience": "Mercearia", "shop=bakery": "Padaria", "shop=butcher": "Talho", "shop=farm": "Venda na quinta", "shop=greengrocer": "Frutaria", "shop=hairdresser": "Cabeleireiro", "shop=hardware": "Ferragens", "office=government": "Serviço público", "office=association": "Associação", "office=ngo": "Organização sem fins lucrativos", "craft=winery": "Adega", "power=line": "Linha eléctrica", "power=tower": "Poste de alta tensão", "power=substation": "Subestação", "power=generator": "Central / gerador", "information=board": "Painel informativo", "information=guidepost": "Placa de percurso", "highway=bus_stop": "Paragem de autocarro", "railway=station": "Estação de comboio"};
  function rotuloTipo(tp) {
    if (!tp) return "Local";
    if (TIPOS[tp]) return TIPOS[tp];
    if (OSMT[tp]) return OSMT[tp];
    if (tp.indexOf("=") > 0) { var v = tp.split("=")[1].replace(/_/g, " "); return v.charAt(0).toUpperCase() + v.slice(1); }
    return tp.charAt(0).toUpperCase() + tp.slice(1);
  }
  // Campos de cada tipo de ficha: [chave, rótulo]. O que não está preenchido aparece em «Por confirmar».
  var CAMPOS = {
    produtor: [["o_que", "O que produz"], ["certificacao", "Certificação"], ["venda", "Venda directa"], ["visitas", "Visitas"], ["terras", "Terra para jovens agricultores"], ["cabaz", "Faz parte de"], ["site", "Site"], ["contacto", "Contacto"]],
    mercado: [["o_que", "O que é"], ["dia", "Dia"], ["horario", "Horário"], ["organiza", "Organiza"], ["site", "Site"]],
    feira: [["o_que", "O que é"], ["dia", "Quando"], ["horario", "Horário"], ["organiza", "Organiza"], ["site", "Site"]],
    loja: [["o_que", "O que é"], ["horario", "Horário"], ["site", "Site"], ["contacto", "Contacto"]],
    cabaz: [["o_que", "Como funciona"], ["entrega", "Entrega"], ["organiza", "Rede"], ["site", "Site"], ["contacto", "Contacto"]],
    escola: [["o_que", "O que faz"], ["site", "Site"]],
    cert: [["o_que", "O que faz"], ["site", "Site"], ["contacto", "Contacto"]],
    bioregiao: [["o_que", "Quem faz parte"], ["site", "Site"]],
    territorio: [["o_que", "Porquê"], ["site", "Site"]],
    sede: [["o_que", "O que é"], ["site", "Site"], ["contacto", "Contacto"]],
    geral: [["nota", "Nota"], ["o_que", "O que é"], ["morada", "Morada"], ["horario", "Horário"], ["site", "Site"], ["contacto", "Contacto"]]
  };
  function fichaHtml(F) {
    var pr = F.pr, tp = pr.tipo || (AGRO ? "produtor" : ""), cs = CAMPOS[tp] || (AGRO ? CAMPOS.produtor : CAMPOS.geral), falta = [];
    var ORGN = (ENT.nome || "").split(" ·")[0];
    var h = '<div class="h"><button type="button" class="ipr-ent-b" data-ent-tab="painel">← Organização</button><b>Ficha</b></div><div class="c ipr-ent-ficha">';
    var fam = W.IPR_SIMB ? W.IPR_SIMB.familia(tp) : "";
    h += '<div class="q"><div class="tipo">' + (fam ? '<span style="display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;vertical-align:1px;background:' + W.IPR_SIMB.cor(fam) + '" title="' + esc(W.IPR_SIMB.nome(fam)) + '"></span>' : "") + esc(rotuloTipo(tp)) + (F.cam ? " · " + esc(F.cam.nome) : "") + "</div><h2>" + esc(pr.nome || rotuloTipo(tp)) + "</h2>" + (pr.local ? '<div class="loc">' + esc(pr.local) + "</div>" : "") + "</div>";
    if (pr.estado) h += '<div class="estado">' + esc(pr.estado) + "</div>";
    h += "<dl>";
    if (pr.nota && /^heritage:\s*\d/.test(String(pr.nota))) pr.nota = "Património classificado (OpenStreetMap: nível " + String(pr.nota).replace(/\D+/g, "") + ")";
    cs.forEach(function (k) {
      var v = pr[k[0]];
      if (v == null || v === "") { falta.push(k[1]); return; }
      v = String(v);
      h += "<dt>" + esc(k[1]) + "</dt><dd>" + (/^https?:\/\//.test(v) ? '<a href="' + esc(v) + '" target="_blank" rel="noopener">' + esc(v.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")) + "</a>" : esc(v)) + "</dd>";
    });
    h += "</dl>";
    if (tp === "cabaz") {
      var ps = produtoresDe(pr.nome);
      h += '<div class="sec"><div class="t">Produtores deste cabaz</div>' + (ps.length ? ps.map(function (n) { return "<div>" + esc(n) + "</div>"; }).join("") : '<p class="s">Ainda nenhum produtor indicou que entrega aqui. Quando indicarem, aparecem ligados no mapa.</p>') + "</div>";
    }
    if (falta.length) h += '<div class="sec falta"><div class="t">Por confirmar</div><p class="s">' + falta.map(esc).join(" · ") + '</p><p class="s">' + (AGRO && tp === "produtor" ? "Completa-se quando o produtor aceitar o convite para o mapa, ou pela Agrobio em nome dele." : (ORGN ? ORGN + ": quem gere a organização pode completar estes dados." : "Quem gere a organização pode completar estes dados.")) + "</p></div>";
    var xy = F.xy || [];
    if (pr.fid && EO && (EO.gestor || +pr.minha)) h += '<div class="sec"><button type="button" class="ipr-ent-b p" data-ent="feditar">Editar ficha</button>' + (EO.gestor ? ' <button type="button" class="ipr-ent-b" data-ent="farquivar">' + (FARQ === pr.fid ? "Confirmar: tirar do mapa" : "Arquivar ficha") + '</button>' : "") + '</div>';
    h += '<div class="sec"><a class="ipr-ent-b" href="https://www.google.com/maps/dir/?api=1&destination=' + (+xy[1]).toFixed(5) + "," + (+xy[0]).toFixed(5) + '" target="_blank" rel="noopener">Como chegar</a> <button type="button" class="ipr-ent-b" data-ent="fichair">Ver no mapa</button></div>';
    var osm = String(pr.osm || "").replace(/^https?:\/\/(www\.)?openstreetmap\.org\//, "");
    if (/^(node|way|relation)\/\d+$/.test(osm)) h += '<p class="s"><a href="https://www.openstreetmap.org/' + esc(osm) + '" target="_blank" rel="noopener">Ver e corrigir no OpenStreetMap</a></p>';
    h += '<p class="s">' + (pr.fonte ? "Fonte: " + esc(pr.fonte) + ". " : "") + (pr.posicao ? "Posição " + esc(pr.posicao) + "." : "") + "</p>";
    return h + "</div>";
  }
  function produtoresDe(nome) {
    var r = []; Object.keys(PONTOS).forEach(function (k) { (PONTOS[k].features || []).forEach(function (f) { var p = f.properties || {}; if (p.cabaz && String(p.cabaz).split(/\s*;\s*/).indexOf(nome) >= 0) r.push(p.nome); }); });
    return r;
  }
  // Ligações dos cabazes: cada produtor com «cabaz» liga-se ao ponto de entrega com esse nome.
  function redesDesenhar() {
    var m = W.__ipe && W.__ipe.mapa; if (!m) return;
    var cab = {}, ls = [];
    Object.keys(PONTOS).forEach(function (k) { (PONTOS[k].features || []).forEach(function (f) { var p = f.properties || {}; if (p.tipo === "cabaz" && f.geometry && f.geometry.type === "Point") cab[p.nome] = f.geometry.coordinates; }); });
    Object.keys(PONTOS).forEach(function (k) { (PONTOS[k].features || []).forEach(function (f) {
      var p = f.properties || {}; if (!p.cabaz || p.tipo === "cabaz" || !f.geometry || f.geometry.type !== "Point") return;
      String(p.cabaz).split(/\s*;\s*/).forEach(function (n) { var a = cab[n]; if (a && (a[0] !== f.geometry.coordinates[0] || a[1] !== f.geometry.coordinates[1])) ls.push({type: "Feature", properties: {cabaz: n, produtor: p.nome}, geometry: {type: "LineString", coordinates: [f.geometry.coordinates, a]}}); });
    }); });
    var gj = {type: "FeatureCollection", features: ls};
    if (m.getSource("ent-org-redes")) { m.getSource("ent-org-redes").setData(gj); return; }
    m.addSource("ent-org-redes", {type: "geojson", data: gj});
    m.addLayer({id: "ent-org-redes-l", type: "line", source: "ent-org-redes", paint: {"line-color": "#8e5fb3", "line-width": 2, "line-opacity": 0.8, "line-dasharray": [2, 1.5]}});
  }
  function orgIr(c) { var m = W.__ipe && W.__ipe.mapa; if (!m || !c || !c.bbox) return; var b = c.bbox; if (b[0] === b[2] && b[1] === b[3]) m.flyTo({center: [b[0], b[1]], zoom: 13}); else m.fitBounds([[b[0], b[1]], [b[2], b[3]]], {padding: 48, maxZoom: 15, duration: 700}); }
  function orgBloco(todos) {
    if (!ORG) return ORGID ? '<div class="ipr-ent-og"><div class="s">A carregar as camadas da organização…</div></div>' : "";
    var gs = ORG.grupos || [], cs = ORG.camadas || [];
    var h = '<div class="ipr-ent-og"><div class="t">Camadas da organização</div>';
    gs.forEach(function (g) {
      var dele = cs.filter(function (c) { return c.grupo === g.id; });
      if (!dele.length && !todos) return;
      h += '<div class="g"><span class="cor" style="background:' + esc(g.cor || "#666") + '"></span>' + esc(g.nome) + "<small>" + dele.length + "</small></div>";
      dele.forEach(function (c) { h += '<label class="c"><input type="checkbox" data-ent-org="' + c.id + '"' + (ORGON[c.id] ? " checked" : "") + "><span>" + esc(c.nome) + '</span><button type="button" data-ent-orgir="' + c.id + '" title="Ir para">↗</button></label>'; });
      if (!dele.length) h += '<div class="s">Ainda sem camadas.</div>';
    });
    return h + "</div>";
  }
  // Ferramentas: as do Atlas, filtradas pelo que a entidade tem ligado.
  var FERR = [
    ["data-agua-sim", "Simular água", "cheias"], ["data-fogo-sim", "Simular fogo", "perigo"],
    ['data-tool="desenhar"', "Desenhar"], ['data-tool="marcador"', "Notas no mapa"], ['data-tool="importar"', "Carregar ficheiro"],
    ['data-tool="area"', "Medir área"], ['data-tool="regua"', "Medir distância"], ['data-tool="parcelas"', "Parcelas do cadastro", "cadastro"],
    ['data-tool="foto"', "Fotografia georreferenciada"], ['data-tool="gps"', "A minha posição"], ['data-tool="3d"', "Vista 3D"],
    ['data-tool="sol"', "Sol e sombras"], ['data-tool="historico"', "Imagens antigas"]
  ];
  function ferrHtml() {
    var h = '<div class="ipr-ent-fe">', n = 0;
    FERR.forEach(function (f, i) {
      if (f[2] && !S.mods[f[2]]) return;
      if (!D.querySelector("[" + f[0] + "]")) return;
      n++; h += '<button type="button" class="ipr-ent-b" data-ent-ferr="' + i + '">' + esc(f[1]) + "</button>";
    });
    if (!S.mods.cheias && !S.mods.perigo) h += '<p class="s">Os simuladores de água e de fogo entram com os módulos «Cheias e simulador de água» e «Perigosidade e simulador de fogo».</p>';
    return n ? h + "</div>" : '<p class="s">As ferramentas do Atlas ainda estão a carregar.</p>';
  }
  function comMostrar(on) {
    var c = D.getElementById("ipe-com"); if (!c) return;
    if (on) {
      if (!COMV) COMV = {pai: c.parentNode, prox: c.nextSibling};
      var alvo = D.getElementById("ipr-ent-comc"); if (alvo && c.parentNode !== alvo) alvo.appendChild(c);
    } else if (COMV && c.parentNode !== COMV.pai) { COMV.pai.insertBefore(c, COMV.prox && COMV.prox.parentNode === COMV.pai ? COMV.prox : null); }
  }

  // ---------- Painel da direita ----------
  function valor(v) {
    if (v === "f1") return '<span class="na">após a Fase 1</span>';
    if (v === "f2") return '<span class="na">após a Fase 2</span>';
    if (v === "bacias") return BACIAS.length ? nBacias() : '<span class="na">por delimitar</span>';
    if (v === "mercados") return W.IPR_ENT_MERCADOS ? String(W.IPR_ENT_MERCADOS) : '<span class="na">por carregar</span>';
    if (v === "rede") return ENT.id === "adxtur" ? "27" : '<span class="na">por carregar</span>';
    if (v === "piloto") return BACIAS.filter(function (b) { return S.bacias[b.id]; }).reduce(function (s, b) { return s + b.a.length; }, 0) || '<span class="na">por definir</span>';
    return esc(v);
  }
  // Painel da organização (Nuno, 13/11, 11h15-11h16): ocupa o bloco da direita inteiro; diz quem é a organização, os números
  // que já têm valor, os locais e projectos dela (o mais importante do mapa), o próximo passo e as ferramentas. Módulos,
  // fases e camadas ficam no «Configurar».
  var APOIO = {
    associacao: ["solos", "sroa", "carbono", "ran", "nitratos", "ifap_p", "cos23", "capt_p", "aquif", "precip", "geada_ano", "temp_med"],
    rede: ["o_nomes", "hidro", "bip_23", "percursos", "o_aguapts", "ard15", "perig_e", "ren", "ran", "cos23"],
    municipio: ["caop", "o_edif", "viaria", "ren", "ran", "crus", "cad", "ard15", "perig_e", "cos23", "hidro"],
    bacia: ["bac_ib", "hidro", "l_streams", "o_aguapts", "capt_p", "aquif", "massas", "inund100", "cos23", "sroa"],
    conservacao: ["n2k", "rnap", "habitats", "prof_cor", "invasoras", "copa18", "ard15", "perig_e", "hidro", "cos23"],
    propriedade: ["cad", "ren", "ran", "sroa", "l_declives", "l_curvas5", "hidro", "capt_p", "ard15", "perig_e", "cos23"],
    profissional: ["cad", "ren", "ran", "crus", "l_declives", "l_curvas5", "hidro", "ard15", "perig_e", "cos23"]
  };
  var BASE_SEMPRE = ["f_ortosat", "r_somb", "concelhos", "caop"];
  function apoio() { var o = {}; BASE_SEMPRE.concat(APOIO[S.perfil] || APOIO.propriedade).forEach(function (i) { if (existe(i)) o[i] = 1; }); return Object.keys(o); }
  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }
  // Área de intervenção: nos municípios, a área do concelho na CAOP 2025 (DGT, colecção «municipios», campo area_ha).
  var AREA = null, AREA_PEDIDA = false;
  function areaMunicipio() {
    if (AREA_PEDIDA) return; AREA_PEDIDA = true;
    var nome = String(X.municipio || ((S.perfil === "municipio" || /^(Município|Câmara Municipal|Municipio)\b/i.test(ENT.nome || "")) ? (ENT.nome || "").split(" ·")[0].replace(/^(Município|Municipio|Câmara Municipal)\s+(de|da|do|das|dos)\s+/i, "") : "")).trim();
    if (!nome) return;
    fetch("https://ogcapi.dgterritorio.gov.pt/collections/municipios/items?f=json&limit=2&skipGeometry=true&municipio=" + encodeURIComponent(nome), {credentials: "omit"})
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var f = (j && j.features || []).filter(function (x) { return x.properties && String(x.properties.municipio).toLowerCase() === nome.toLowerCase(); })[0];
        if (!f || !(+f.properties.area_ha > 0)) return;
        AREA = {n: "Hectares do concelho de " + f.properties.municipio, ha: +f.properties.area_ha};
        try { if (D.getElementById("ipr-ent-dir")) painel(); } catch (e) {}
      }).catch(function () {});
  }
  function numeros() {
    areaMunicipio();
    var cs = ORG ? ORG.camadas || [] : [], tot = 0, ha = 0, porG = {};
    cs.forEach(function (c) { tot += +c.n || 0; if (c.geom === "poligono") ha += +c.ha || 0; porG[c.grupo] = (porG[c.grupo] || 0) + (+c.n || 0); });
    var r = [];
    if (X.numeros) X.numeros.forEach(function (n) { r.push([n[0], n[1].split(",").reduce(function (a, g) { return a + (porG[g] || 0); }, 0)]); });
    else if (AGRO) { r.push(["Explorações no mapa", porG.exploracoes || 0]); r.push(["Mercados e pontos de venda", Math.max(0, (porG.mercados || 0) - 1)]); }
    else if (ENT.id === "adxtur") { r.push(["Aldeias na rede", 27]); r.push(["Bacias de trabalho", nBacias()]); }
    else r.push(["Locais e áreas no mapa", tot]);
    // Nuno, 18/11/2026, 13h25: em vez dos hectares somados das camadas, a área do território da organização (o concelho, nos
    // municípios; área da CAOP 2025, DGT).
    if (AREA) r.push([AREA.n, AREA.ha]);
    if (BACIAS.length && !AGRO && ENT.id !== "adxtur") r.push(["Bacias", nBacias()]);
    if (AGRO) r.push(["Bacias com associados", nBacias()]);
    r.push(["Camadas próprias", cs.length]);
    return r;
  }
  function proximo() {
    var cs = ORG ? ORG.camadas || [] : [];
    var principal = X.principal ? X.principal[0] : AGRO ? "exploracoes" : null;
    var temPrincipal = principal ? cs.some(function (c) { return c.grupo === principal && +c.n > 0; }) : cs.length > 0;
    if (!temPrincipal) return [(X.principal ? X.principal[1] : "Ponha no mapa os " + (AGRO ? "locais e as parcelas dos produtores associados" : "seus locais, terrenos e projectos")) + ". Pode carregar KML, KMZ, GeoJSON, GPX, shapefile (zip), GeoPackage, DXF ou DWG, uma lista CSV com coordenadas, ou desenhar no mapa.", "Carregar ficheiro", "#carregar"];
    if (!S.feito && PODE) return ["Confirme o tipo de organização e as bacias em que trabalha. Leva dois minutos.", "Configurar", "#wiz"];
    return ["Peça à equipa do IPR a leitura do território (Fase 1): água, solo, fogo e condicionantes, sobre os seus locais.", "Pedir à equipa", "/contacto/"];
  }
  // Repor o painel sem perder o lugar: o mapa redesenha-o a cada "idle".
  function pPor(p, h) {
    if (p.__h === h && p.__f === p.firstChild && p.firstChild) return;
    var c = p.querySelector(".c"), y = c ? c.scrollTop : 0, mesma = p.__k === TAB;
    p.innerHTML = h; p.__h = h; p.__f = p.firstChild; p.__k = TAB;
    var c2 = p.querySelector(".c"); if (c2 && mesma && y) c2.scrollTop = y;
  }
  function painel() {
    var p = D.getElementById("ipr-ent-dir"), dir = D.getElementById("ipe-dir"), ipe = D.getElementById("ipe");
    if (!p) { p = D.createElement("aside"); p.id = "ipr-ent-dir"; p.setAttribute("aria-label", "Painel da organização"); }
    // No telemóvel o painel nativo da direita é uma barra de 52 px em baixo: o da organização vai por cima dela, não dentro.
    var estreito = W.matchMedia && W.matchMedia("(max-width:800px)").matches;
    if (estreito) dir = null;
    var casa = dir || ipe || D.body;
    if (p.parentNode !== casa) { if (dir && getComputedStyle(dir).position === "static") dir.style.position = "relative"; casa.appendChild(p); p.classList.toggle("dentro", !!dir); }
    if (TAB === "com") { painelCom(p); return; }
    comMostrar(false);
    if (TAB === "ficha" && FICHA) { p.classList.remove("fechado"); pPor(p, fichaHtml(FICHA)); return; }
    if (TAB === "cal") { p.classList.remove("fechado"); pPor(p, calHtml()); return; }
    if (TAB === "aviso" && EO && EO.gestor) { p.classList.remove("fechado"); pPor(p, avisoHtml()); return; }
    if (TAB === "pessoas") { p.classList.remove("fechado"); pPor(p, pessoasHtml()); return; }
    if (TAB === "fform" && FFORM) { p.classList.remove("fechado"); pPor(p, fformHtml(FFORM)); return; }
    var O = W.IPR_ORGS, papel = ""; if (O && O.lista) O.lista.forEach(function (o) { if (+o.id === ORGID) papel = o.papel || ""; });
    var tipo = X.tipo || (S.tipo !== "outro" ? torg(S.tipo).n : "") || (PERFIS.filter(function (x) { return x.id === S.perfil; })[0] || {}).n || "";
    var h = '<div class="q"><div class="tipo">' + esc(tipo) + (papel ? " · " + esc(papel) : "") + '</div><h2>' + esc(ENT.nome) + "</h2></div>";
    h += '<div class="nums">' + (vivos() || numeros()).map(function (n) { return '<div class="n"><b>' + fmt(n[1]) + "</b><span>" + esc(n[0]) + "</span></div>"; }).join("") + "</div>";
    var px = proximo();
    h += '<div class="px"><div class="t">Próximo passo</div><p>' + esc(px[0]) + '</p>' + (px[2] === "#wiz" ? '<button type="button" class="ipr-ent-b p" data-ent="wiz">' + esc(px[1]) + "</button>" : px[2] === "#carregar" ? '<button type="button" class="ipr-ent-b p" data-ent-carregar="f">' + esc(px[1]) + "</button>" : '<a class="ipr-ent-b p" href="' + px[2] + '" target="_blank" rel="noopener">' + esc(px[1]) + "</a>") + "</div>";
    h += alertasResumo() + aptResumo() + calResumo() + opResumo();
    if (W.IPR_SIMB && ORG) { var lg = W.IPR_SIMB.legenda((ORG.camadas || []).filter(function (c) { return ORGON[c.id] !== false; }).map(function (c) { return PONTOS[c.id]; })); if (lg) h += '<div class="sec"><div class="t">Código dos pontos</div>' + lg + "</div>"; }
    h += '<div class="sec"><div class="t">Os nossos locais e projectos</div>';
    var cs = ORG ? ORG.camadas || [] : [];
    if (!ORG) h += '<p class="s">A carregar…</p>';
    else if (!cs.length) h += '<p class="s">Ainda não há nada no mapa da organização.</p>';
    else (ORG.grupos || []).forEach(function (g) {
      var dele = cs.filter(function (c) { return c.grupo === g.id; }); if (!dele.length) return;
      h += '<div class="g"><span class="cor" style="background:' + esc(g.cor || "#666") + '"></span>' + esc(g.nome) + "</div>";
      dele.forEach(function (c) {
        var nn = +c.n || 0, pt = /^ponto/.test(c.geom || ""), info = nn + (pt ? (nn === 1 ? " local" : " locais") : (nn === 1 ? " área" : " áreas")) + (c.ha ? " · " + fmt(c.ha) + " ha" : "");
        h += '<button type="button" class="it" data-ent-orgir="' + c.id + '"><b>' + esc(c.nome) + "</b><span>" + info + "</span></button>";
        if (!pt && W.IPR_ENT_BASES) h += '<button type="button" class="ipr-ent-b bc" data-ent-base="' + c.id + '">Fazer a Base Cartográfica desta área</button>';
      });
    });
    h += '<div class="add"><button type="button" class="ipr-ent-b" data-ent-carregar="f">Carregar ficheiro</button><button type="button" class="ipr-ent-b" data-ent-carregar="csv">Lista CSV</button><button type="button" class="ipr-ent-b" data-ent-carregar="d">Desenhar</button></div>' +
      '<p class="s">KML, KMZ, GeoJSON, GPX, shapefile (zip), GeoPackage, DXF, DWG. CSV com colunas nome, latitude e longitude (de Excel: «Guardar como CSV»). O que carregar fica nos seus Locais.</p></div>';
    var B = W.IPR_ENT_BASES;
    if (B) h += '<div class="sec bcs"><div class="t">Bases Cartográficas</div><div class="nums"><div class="n"><b>' + (+B.restam || 0) + '</b><span>gratuitas por usar, de ' + (+B.total || 0) + '</span></div></div>' +
      '<p class="s">Cada Base Cartográfica cobre um produtor ou terreno sob gestão' + (B.ha ? ", até " + fmt(B.ha) + " ha somados" : ", de qualquer tamanho") + '. Desenhe ou carregue a área, carregue em «Fazer a Base Cartográfica» e use o vale <b>' + esc(B.codigo) + '</b>. A Base fica na lista de Bases e no mapa, sobre o local.</p>' +
      '<button type="button" class="ipr-ent-b p" data-ent-base="0">Fazer uma Base Cartográfica</button></div>';
    h += pessoasResumo();
    h += '<div class="sec"><div class="t">Comunicar e prestar contas</div>' + (EO && EO.gestor ? '<button type="button" class="ipr-ent-b" data-ent="avnovo">Escrever um aviso</button> ' : "") + '<button type="button" class="ipr-ent-b" data-ent="relatorio">Relatório para financiadores</button></div>';
    h += '<div class="sec"><div class="t">Ferramentas</div>' + ferrHtml() + "</div>";
    h += '<div class="sec rod"><button type="button" class="ipr-ent-b" data-ent-tab="com">Comunidade e avisos</button>' + (PODE ? '<button type="button" class="ipr-ent-b" data-ent="wiz">Configurar</button>' : "") + "</div>";
    if (W.IPR_NIVEL === "explorer") h += '<p class="s">Parte das camadas de apoio (condicionantes, água, solo) precisa do Intelligence.</p>';
    pPor(p, '<div class="h"><b>Organização</b>' + (W.tcdEquipa ? '<button type="button" class="ipr-ent-b" data-ent="fechar" title="' + (p.classList.contains("fechado") ? "Abrir o painel da organização" : "Fechar e ver o Atlas da equipa") + '">' + (p.classList.contains("fechado") ? "Organização" : "×") + "</button>" : "") + '</div><div class="c">' + h + "</div>");
  }
  // Carregar: ficheiros pelo importador do Atlas (os formatos são os dele); CSV com coordenadas lido aqui.
  function aviso(txt) { var a = D.createElement("div"); a.className = "ipr-ent-toast"; a.textContent = txt; D.body.appendChild(a); setTimeout(function () { a.remove(); }, 6000); }
  function carregar(k) {
    if (k === "d") { var d = D.querySelector('#ipe [data-tool="desenhar"]'); if (d) d.click(); aviso("Desenhe a área no mapa; quando fechar o polígono, fica nos seus Locais."); return; }
    var i = D.createElement("input"); i.type = "file"; i.multiple = true;
    i.accept = k === "csv" ? ".csv,.txt,text/csv" : ".kml,.kmz,.geojson,.json,.gpx,.zip,.shp,.dbf,.prj,.shx,.cpg,.gpkg,.dxf,.dwg,.csv,.txt";
    i.addEventListener("change", function () { var fs = [].slice.call(i.files || []); if (fs.length) lerFicheiros(fs); });
    i.click();
  }

  // ---- Leitura de ficheiros para os Locais ----
  // Formatos: KML, KMZ, GeoJSON, GPX, shapefile (zip ou .shp+.dbf+.prj), GeoPackage, DXF, CSV.
  // Coordenadas projectadas (PT-TM06, Hayford-Gauss, Datum 73, UTM, PTRA08) passam a WGS84.
  var LIBS = {};
  function lib(url, nome) {
    if (W[nome]) return Promise.resolve(W[nome]);
    if (LIBS[url]) return LIBS[url];
    LIBS[url] = new Promise(function (ok, ko) { var s = D.createElement("script"); s.src = url; s.crossOrigin = "anonymous"; s.onload = function () { W[nome] ? ok(W[nome]) : ko(new Error(nome)); }; s.onerror = function () { delete LIBS[url]; ko(new Error(nome)); }; D.head.appendChild(s); });
    return LIBS[url];
  }
  var DEFS = {
    3763: "+proj=tmerc +lat_0=39.66825833333333 +lon_0=-8.133108333333334 +k=1 +x_0=0 +y_0=0 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs",
    20790: "+proj=tmerc +lat_0=39.66666666666666 +lon_0=1 +k=1 +x_0=200000 +y_0=300000 +ellps=intl +towgs84=-304.046,-60.576,103.64,0,0,0,0 +pm=lisbon +units=m +no_defs",
    20791: "+proj=tmerc +lat_0=39.66666666666666 +lon_0=1 +k=1 +x_0=0 +y_0=0 +ellps=intl +towgs84=-304.046,-60.576,103.64,0,0,0,0 +pm=lisbon +units=m +no_defs",
    27492: "+proj=tmerc +lat_0=39.66666666666666 +lon_0=-8.131906111111112 +k=1 +x_0=180.598 +y_0=-86.99 +ellps=intl +towgs84=-223.237,110.193,36.649,0,0,0,0 +units=m +no_defs",
    27493: "+proj=tmerc +lat_0=39.66666666666666 +lon_0=-8.131906111111112 +k=1 +x_0=180.598 +y_0=-86.99 +ellps=intl +towgs84=-223.237,110.193,36.649,0,0,0,0 +units=m +no_defs",
    32629: "+proj=utm +zone=29 +datum=WGS84 +units=m +no_defs",
    25829: "+proj=utm +zone=29 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs",
    5013: "+proj=utm +zone=25 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs",
    5014: "+proj=utm +zone=26 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs",
    5015: "+proj=utm +zone=28 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs",
    32626: "+proj=utm +zone=26 +datum=WGS84 +units=m +no_defs",
    32628: "+proj=utm +zone=28 +datum=WGS84 +units=m +no_defs",
    3857: "+proj=merc +a=6378137 +b=6378137 +lat_ts=0 +lon_0=0 +x_0=0 +y_0=0 +k=1 +units=m +nadgrids=@null +no_defs"
  };
  function emPT(p) { return p && p[0] > -32 && p[0] < -6 && p[1] > 30 && p[1] < 43; }
  function geoCoords(g, fn) { // aplica fn a cada [x,y]
    function r(c) { return typeof c[0] === "number" ? fn(c) : c.map(r); }
    if (!g) return g;
    if (g.type === "GeometryCollection") return {type: g.type, geometries: g.geometries.map(function (x) { return geoCoords(x, fn); })};
    return {type: g.type, coordinates: r(g.coordinates)};
  }
  function umPonto(g) { var p = null; geoCoords(g, function (c) { if (!p) p = c; return c; }); return p; }
  // Põe as geometrias em WGS84. srs: código EPSG, se conhecido; sem ele, adivinha pelo intervalo de valores.
  function reproj(feats, srs) {
    var p0 = null; feats.some(function (f) { p0 = umPonto(f.geometry); return !!p0; });
    if (!p0) return Promise.resolve(feats);
    if (!srs && Math.abs(p0[0]) <= 180 && Math.abs(p0[1]) <= 90) return Promise.resolve(feats);
    if (srs === 4326 || srs === 4258 || srs === 4269) return Promise.resolve(feats);
    return lib("https://cdn.jsdelivr.net/npm/proj4@2.11.0/dist/proj4.js", "proj4").then(function (P) {
      var cand = srs ? [srs] : [3763, 20790, 20791, 27493, 25829, 5014, 5015, 5013, 3857];
      var esc = null;
      cand.some(function (c) { if (!DEFS[c]) return false; try { var q = P(DEFS[c], "WGS84", [p0[0], p0[1]]); if (srs || emPT(q)) { esc = c; return true; } } catch (e) {} return false; });
      if (!esc) throw new Error(srs ? "srs" : "coords");
      var t = P(DEFS[esc], "WGS84");
      return feats.map(function (f) { return {type: "Feature", properties: f.properties, geometry: geoCoords(f.geometry, function (c) { return t.forward([c[0], c[1]]); })}; });
    });
  }
  function fc(x) { var t = []; (Array.isArray(x) ? x : [x]).forEach(function (e) { if (e && e.type === "FeatureCollection") t = t.concat(e.features || []); else if (e && e.type === "Feature") t.push(e); else if (e && e.type) t.push({type: "Feature", properties: {}, geometry: e}); }); return t; }
  function nomeBase(n) { return n.replace(/\.[^.]+$/, ""); }
  function kmlTxt(txt) { return toGeoJSON.kml(new DOMParser().parseFromString(txt, "text/xml")); }
  function srsGeoJSON(gj) { var n = gj && gj.crs && gj.crs.properties && gj.crs.properties.name; var m = n && String(n).match(/(\d{4,5})\s*$/); return m ? +m[1] : 0; }

  // DXF (texto): LWPOLYLINE, POLYLINE/VERTEX, LINE, POINT, CIRCLE, INSERT (ponto). A camada (layer) dá o nome.
  function dxfLer(txt) {
    var ls = txt.split(/\r?\n/), pr = [];
    for (var i = 0; i + 1 < ls.length; i += 2) pr.push([parseInt(ls[i], 10), ls[i + 1].trim()]);
    var k = 0; while (k < pr.length && !(pr[k][0] === 2 && pr[k][1] === "ENTITIES")) k++;
    var out = [], cur = null, poly = null;
    function fecha() {
      if (!cur) return;
      var e = cur; cur = null;
      if (e.t === "LWPOLYLINE" && e.p.length > 1) out.push(feat(e.l, e.closed && e.p.length > 2 ? {type: "Polygon", coordinates: [e.p.concat([e.p[0]])]} : {type: "LineString", coordinates: e.p}));
      else if (e.t === "LINE" && e.p.length) out.push(feat(e.l, {type: "LineString", coordinates: [e.p[0], [e.x2, e.y2]]}));
      else if ((e.t === "POINT" || e.t === "CIRCLE" || e.t === "INSERT" || e.t === "TEXT" || e.t === "MTEXT") && e.p.length) out.push(feat(e.l + (e.txt ? " · " + e.txt : ""), {type: "Point", coordinates: e.p[0]}));
      else if (e.t === "POLYLINE") poly = {l: e.l, closed: e.closed, p: []};
      else if (e.t === "VERTEX" && poly && e.p.length) poly.p.push(e.p[0]);
      else if (e.t === "SEQEND" && poly) { if (poly.p.length > 1) out.push(feat(poly.l, poly.closed && poly.p.length > 2 ? {type: "Polygon", coordinates: [poly.p.concat([poly.p[0]])]} : {type: "LineString", coordinates: poly.p})); poly = null; }
    }
    function feat(l, g) { return {type: "Feature", properties: {nome: l}, geometry: g}; }
    for (k++; k < pr.length; k++) {
      var c = pr[k][0], v = pr[k][1];
      if (c === 0) { fecha(); if (v === "ENDSEC") break; cur = {t: v, l: "", p: [], closed: false, xp: null}; continue; }
      if (!cur) continue;
      if (c === 8) cur.l = v;
      else if (c === 1 && (cur.t === "TEXT" || cur.t === "MTEXT")) cur.txt = v.slice(0, 60);
      else if (c === 70) cur.closed = (parseInt(v, 10) & 1) === 1;
      else if (c === 10) cur.xp = parseFloat(v);
      else if (c === 20 && cur.xp !== null) { cur.p.push([cur.xp, parseFloat(v)]); cur.xp = null; }
      else if (c === 11) cur.x2 = parseFloat(v);
      else if (c === 21) cur.y2 = parseFloat(v);
    }
    fecha();
    return out;
  }

  // GeoPackage: lê as tabelas de elementos com sql.js; geometria = cabeçalho GP + WKB.
  function wkb(dv, o) {
    var le = dv.getUint8(o) === 1; o++;
    var t = dv.getUint32(o, le); o += 4;
    var z = false, m = false;
    if (t & 0x80000000) z = true; if (t & 0x40000000) m = true; t = t & 0x0fffffff;
    if (t > 3000) { z = true; m = true; t -= 3000; } else if (t > 2000) { m = true; t -= 2000; } else if (t > 1000) { z = true; t -= 1000; }
    var dim = 2 + (z ? 1 : 0) + (m ? 1 : 0);
    function pt() { var p = [dv.getFloat64(o, le), dv.getFloat64(o + 8, le)]; o += 8 * dim; return p; }
    function n() { var x = dv.getUint32(o, le); o += 4; return x; }
    function linha() { var k = n(), a = []; for (var i = 0; i < k; i++) a.push(pt()); return a; }
    function pol() { var k = n(), a = []; for (var i = 0; i < k; i++) a.push(linha()); return a; }
    function multi() { var k = n(), a = []; for (var i = 0; i < k; i++) { var r = wkb(dv, o); o = r.o; a.push(r.g); } return a; }
    var g;
    if (t === 1) g = {type: "Point", coordinates: pt()};
    else if (t === 2) g = {type: "LineString", coordinates: linha()};
    else if (t === 3) g = {type: "Polygon", coordinates: pol()};
    else if (t === 4) g = {type: "MultiPoint", coordinates: multi().map(function (x) { return x.coordinates; })};
    else if (t === 5) g = {type: "MultiLineString", coordinates: multi().map(function (x) { return x.coordinates; })};
    else if (t === 6) g = {type: "MultiPolygon", coordinates: multi().map(function (x) { return x.coordinates; })};
    else if (t === 7) g = {type: "GeometryCollection", geometries: multi()};
    else throw new Error("wkb " + t);
    return {g: g, o: o};
  }
  function gpGeom(u8) {
    if (!u8 || u8.length < 8 || u8[0] !== 0x47 || u8[1] !== 0x50) return null;
    var fl = u8[3], env = (fl >> 1) & 7, es = [0, 32, 48, 48, 64][env] || 0;
    if (fl & 0x10) return null; // geometria vazia
    var dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    return wkb(dv, 8 + es).g;
  }
  function gpkgLer(buf) {
    return lib("https://cdn.jsdelivr.net/npm/sql.js@1.10.3/dist/sql-wasm.js", "initSqlJs").then(function (ini) {
      return ini({locateFile: function (f) { return "https://cdn.jsdelivr.net/npm/sql.js@1.10.3/dist/" + f; }});
    }).then(function (SQL) {
      var db = new SQL.Database(new Uint8Array(buf)), tabs = [];
      var r = db.exec("SELECT table_name, column_name, srs_id FROM gpkg_geometry_columns");
      (r[0] ? r[0].values : []).forEach(function (v) { tabs.push({t: v[0], c: v[1], s: +v[2]}); });
      var trab = tabs.map(function (tb) {
        var q = db.exec('SELECT * FROM "' + String(tb.t).replace(/"/g, '""') + '" LIMIT 2000'), fs = [];
        if (q[0]) {
          var cols = q[0].columns, gi = cols.indexOf(tb.c);
          q[0].values.forEach(function (row) {
            var g = null; try { g = gpGeom(row[gi]); } catch (e) {}
            if (!g) return;
            var pr = {}; cols.forEach(function (cn, j) { if (j !== gi && row[j] != null && typeof row[j] !== "object") pr[cn] = row[j]; });
            if (!pr.nome && !pr.name && !pr.Name && !pr.NOME) pr.nome = tb.t + (pr.fid != null ? " " + pr.fid : "");
            fs.push({type: "Feature", properties: pr, geometry: g});
          });
        }
        return reproj(fs, tb.s > 0 ? tb.s : 0);
      });
      db.close();
      return Promise.all(trab).then(function (ls) { return [].concat.apply([], ls); });
    });
  }

  function lerUm(f, grupo) {
    var ext = (f.name.split(".").pop() || "").toLowerCase();
    if (f.size > 50 * 1024 * 1024) return Promise.reject(new Error("O ficheiro " + f.name + " passa os 50 MB."));
    if (ext === "geojson" || ext === "json") return f.text().then(function (t) { var gj = JSON.parse(t); return reproj(fc(gj), srsGeoJSON(gj)); });
    if (ext === "kml") return f.text().then(function (t) { return fc(kmlTxt(t)); });
    if (ext === "gpx") return f.text().then(function (t) { return fc(toGeoJSON.gpx(new DOMParser().parseFromString(t, "text/xml"))); });
    if (ext === "kmz") return JSZip.loadAsync(f).then(function (z) { var k = Object.keys(z.files).find(function (n) { return /\.kml$/i.test(n); }); if (!k) throw new Error("O KMZ " + f.name + " não tem KML dentro."); return z.files[k].async("string"); }).then(function (t) { return fc(kmlTxt(t)); });
    if (ext === "zip") return f.arrayBuffer().then(function (b) { return shp(b); }).then(function (g) { return reproj(fc(g), 0); });
    if (ext === "shp") {
      var b = nomeBase(f.name).toLowerCase(), dbf = grupo.filter(function (x) { return x.name.toLowerCase() === b + ".dbf"; })[0], prj = grupo.filter(function (x) { return x.name.toLowerCase() === b + ".prj"; })[0];
      return Promise.all([f.arrayBuffer(), dbf ? dbf.arrayBuffer() : null, prj ? prj.text() : null]).then(function (a) {
        var geoms = shp.parseShp(a[0], a[2] || undefined), g = a[1] ? shp.combine([geoms, shp.parseDbf(a[1])]) : {type: "FeatureCollection", features: geoms.map(function (x) { return {type: "Feature", properties: {}, geometry: x}; })};
        return reproj(fc(g), 0);
      });
    }
    if (ext === "gpkg") return f.arrayBuffer().then(gpkgLer);
    if (ext === "dxf") return f.text().then(function (t) { if (!/SECTION/.test(t.slice(0, 2000))) throw new Error("O DXF " + f.name + " está em formato binário. Guarde-o como DXF de texto (ASCII)."); return reproj(dxfLer(t), 0); });
    if (ext === "csv" || ext === "txt") return f.text().then(csvFeats);
    if (ext === "dwg") return Promise.reject(new Error("O DWG não se lê no navegador. No AutoCAD ou QGIS, guarde-o como DXF e carregue o DXF."));
    return Promise.resolve(null); // .dbf, .prj, .shx, .cpg acompanham o .shp
  }
  function juntarFeats(feats, fnome) {
    var L = W.__ipe && W.__ipe.locais, n = 0, bx = null;
    function caixa(c) { bx = bx ? [Math.min(bx[0], c[0]), Math.min(bx[1], c[1]), Math.max(bx[2], c[0]), Math.max(bx[3], c[1])] : [c[0], c[1], c[0], c[1]]; return c; }
    function x2(c) { return [+c[0], +c[1]]; }
    feats.slice(0, 1000).forEach(function (f) {
      var g = f.geometry, p = f.properties || {}, nm = String(p.nome || p.name || p.Name || p.NOME || p.designacao || fnome || "").slice(0, 120);
      if (!g) return;
      function um(tipo, c, suf) { try { L.juntar(tipo, c, nm + (suf ? " " + suf : "")); n++; } catch (e) {} }
      geoCoords(g, caixa);
      if (g.type === "Point") um("ponto", x2(g.coordinates));
      else if (g.type === "LineString") um("linha", g.coordinates.map(x2));
      else if (g.type === "Polygon") um("area", g.coordinates.map(function (r) { return r.map(x2); }));
      else if (g.type === "MultiPoint") g.coordinates.forEach(function (c, i) { um("ponto", x2(c), g.coordinates.length > 1 ? i + 1 : ""); });
      else if (g.type === "MultiLineString") g.coordinates.forEach(function (c, i) { um("linha", c.map(x2), g.coordinates.length > 1 ? i + 1 : ""); });
      else if (g.type === "MultiPolygon") g.coordinates.forEach(function (c, i) { um("area", c.map(function (r) { return r.map(x2); }), g.coordinates.length > 1 ? i + 1 : ""); });
      else if (g.type === "GeometryCollection") juntarFeats(g.geometries.map(function (x) { return {type: "Feature", properties: p, geometry: x}; }), fnome);
    });
    return {n: n, bx: bx};
  }
  W.__iprEntLer = function (fs) { lerFicheiros(fs); };
  W.__iprEntCsv = csvContactos; // para testes de formatos
  function lerFicheiros(fs) {
    if (!(W.__ipe && W.__ipe.locais)) { aviso("O mapa ainda está a carregar. Tente daqui a uns segundos."); return; }
    aviso("A ler " + (fs.length > 1 ? fs.length + " ficheiros" : fs[0].name) + "…");
    var tot = 0, bx = null, erros = [];
    Promise.all(fs.map(function (f) {
      return lerUm(f, fs).then(function (feats) {
        if (!feats) return;
        var r = juntarFeats(feats, nomeBase(f.name)); tot += r.n;
        if (!r.n) erros.push(f.name + ": sem elementos com coordenadas.");
        if (r.bx) bx = bx ? [Math.min(bx[0], r.bx[0]), Math.min(bx[1], r.bx[1]), Math.max(bx[2], r.bx[2]), Math.max(bx[3], r.bx[3])] : r.bx;
      }).catch(function (e) {
        var m = e && e.message || "";
        erros.push(/^(O |A )/.test(m) ? m : m === "coords" ? f.name + ": não reconheci o sistema de coordenadas. Exporte em WGS84 ou PT-TM06." : f.name + ": não consegui ler o ficheiro.");
      });
    })).then(function () {
      aviso((tot ? tot + (tot === 1 ? " elemento carregado" : " elementos carregados") + " para os seus Locais." : "Nada foi carregado.") + (erros.length ? " " + erros.join(" ") : ""));
      if (bx && W.__ipe.mapa) try { if (bx[0] === bx[2] && bx[1] === bx[3]) W.__ipe.mapa.flyTo({center: [bx[0], bx[1]], zoom: 15}); else W.__ipe.mapa.fitBounds([[bx[0], bx[1]], [bx[2], bx[3]]], {padding: 80, maxZoom: 16}); } catch (e) {}
    });
  }
  function csvFeats(txt) {
    var ls = txt.replace(/^﻿/, "").split(/\r?\n/).filter(function (l) { return l.trim(); }); if (ls.length < 2) throw new Error("O CSV está vazio.");
    var sep = (ls[0].match(/;/g) || []).length >= (ls[0].match(/,/g) || []).length && /;/.test(ls[0]) ? ";" : (ls[0].indexOf("\t") >= 0 ? "\t" : ",");
    var cab = ls[0].split(sep).map(function (x) { return x.trim().toLowerCase().replace(/^"|"$/g, ""); });
    function col(re) { for (var j = 0; j < cab.length; j++) if (re.test(cab[j])) return j; return -1; }
    var ci = col(/^(lat|latitude|y|m|n|norte|northing)$/), cj = col(/^(lon|lng|long|longitude|x|p|e|este|easting)$/), cn = col(/^(nome|name|produtor|explora|local|designa)/);
    if (ci < 0 || cj < 0) throw new Error("O CSV precisa de colunas latitude e longitude (ou x e y).");
    var fs = [];
    ls.slice(1).forEach(function (l) {
      var v = l.split(sep).map(function (x) { return x.trim().replace(/^"|"$/g, ""); });
      var la = parseFloat(String(v[ci]).replace(/\s/g, "").replace(",", ".")), lo = parseFloat(String(v[cj]).replace(/\s/g, "").replace(",", "."));
      if (!isFinite(la) || !isFinite(lo)) return;
      var pr = {}; cab.forEach(function (c, j) { if (j !== ci && j !== cj && v[j]) pr[c] = v[j]; }); if (cn >= 0) pr.nome = v[cn];
      fs.push({type: "Feature", properties: pr, geometry: {type: "Point", coordinates: [lo, la]}});
    });
    return reproj(fs, 0);
  }
  function csvLer(txt) { // mantido para quem o chama directamente
    try { csvFeats(txt).then(function (fs) { var r = juntarFeats(fs, ""); aviso(r.n ? r.n + " locais carregados para os seus Locais." : "Nenhuma linha com coordenadas válidas."); }); } catch (e) { aviso(e.message); }
  }
  // Base Cartográfica: a área entra nos Locais da pessoa e abre-se o formulário de sempre (Processos › Base Cartográfica),
  // com o nome e o vale da organização já escritos. O formulário e o pagamento são os do Atlas.
  function fazerBase(camId) {
    var B = W.IPR_ENT_BASES || {};
    function abrirForm(nome) {
      var p = D.getElementById("ipr-ent-dir"); if (p && !p.classList.contains("fechado")) { p.classList.add("fechado"); painel(); }
      var tab = D.querySelector('#ipe .ipe-tab[data-tab="enc"]'); if (tab) tab.click();
      var n = 0;
      (function encher() {
        var bt = [].filter.call(D.querySelectorAll("#ipe button, #ipe a"), function (x) { return /^\s*Base Cartogr/i.test(x.textContent) && x.offsetParent; })[0];
        if (bt && !bt.dataset.entFeito) { bt.dataset.entFeito = 1; bt.click(); }
        var nm = [].filter.call(D.querySelectorAll("#ipe input"), function (x) { return /Herdade do Vale|nome do pedido/i.test(x.placeholder || ""); })[0];
        var vl = [].filter.call(D.querySelectorAll("#ipe input"), function (x) { return /OFERTA/i.test(x.placeholder || ""); })[0];
        if (nm || vl) {
          function por(x, v) { if (!x || !v || x.value) return; x.value = v; x.dispatchEvent(new Event("input", {bubbles: true})); x.dispatchEvent(new Event("change", {bubbles: true})); }
          por(nm, nome); por(vl, B.codigo);
          aviso(camId ? "A área está nos seus Locais: carregue em «Usar um dos meus locais» e escolha-a." : "Desenhe ou escolha a área em «01 · Terreno»; o vale da organização já está escrito.");
          return;
        }
        if (++n < 30) setTimeout(encher, 300);
      })();
    }
    if (!camId) { abrirForm(""); return; }
    var c = orgCam(camId); if (!c) return;
    pedirCam(c.url, true).then(function (gj) {
      var L = W.__ipe && W.__ipe.locais, k = 0;
      (gj.features || []).forEach(function (f) {
        var g = f.geometry || {}, nm = (f.properties && (f.properties.nome || f.properties.name)) || c.nome;
        if (g.type === "Polygon") { try { L.juntar("area", g.coordinates, nm); k++; } catch (e) {} }
        if (g.type === "MultiPolygon") (g.coordinates || []).forEach(function (pc) { try { L.juntar("area", pc, nm); k++; } catch (e) {} });
      });
      if (!k) { aviso("Esta camada não tem polígonos. Desenhe a área do terreno para fazer a Base Cartográfica."); return; }
      abrirForm(c.nome);
    }).catch(function () { aviso("Não consegui ler a camada."); });
  }
  function painelCom(p) {
    p.innerHTML = '<div class="h"><button type="button" class="ipr-ent-b" data-ent-tab="painel">← Organização</button><b>Comunidade</b></div><div class="c"><div id="ipr-ent-comc"></div></div>';
    var nt = D.querySelector('#ipe .ipe-tab[data-tab="com"]'), ic = D.getElementById("ipe-com");
    if (nt && ic && !ic.querySelector(".ipc-nav")) try { nt.click(); } catch (e) {}
    setTimeout(function () { comMostrar(true); }, 60); setTimeout(function () { if (TAB === "com") comMostrar(true); }, 900);
  }

  // ---------- Assistente ----------
  function op(attr, val, onv, titulo, sub, tag, extra) {
    return '<button type="button" class="op' + (extra || "") + '" aria-pressed="' + onv + '" ' + attr + '="' + val + '"><span class="x">' + (onv ? "✓" : "") + '</span><span class="t"><b>' + esc(titulo) + "</b>" + (sub ? "<span>" + sub + "</span>" : "") + "</span>" + (tag ? '<span class="tag">' + esc(tag) + "</span>" : "") + "</button>";
  }
  // 19/11 (Bernardo, ponto 17): «i» em cada módulo com as camadas, a fonte de cada uma e o tipo (Finder, Analyzer…).
  var TIPOS = {Finder: "encontra e delimita (bacias, locais, zonas)", Analyzer: "analisa o terreno com camadas e indicadores", Planner: "apoia o desenho e o plano", Monitor: "acompanha ao longo do tempo", Observatory: "acompanha ao longo do tempo"};
  function infoMod(m) {
    var ls = m.ids.map(function (i) { var c = cat(i); return c ? "<li><b>" + esc(c.n) + "</b>" + (c.fonte ? " · " + esc(c.fonte) : "") + (m.liga && m.liga.indexOf(i) >= 0 ? " · <em>liga-se sozinha</em>" : "") + "</li>" : ""; }).join("");
    var fora = m.ids.filter(function (i) { return !existe(i); }).length;
    return '<button type="button" class="ipr-ent-i" data-ent-info="' + esc(m.id) + '" aria-expanded="false" title="O que tem este módulo" aria-label="O que tem o módulo ' + esc(m.n) + '">i</button>' +
      '<div class="ipr-ent-info" data-ent-infob="' + esc(m.id) + '" hidden><p><b>Tipo:</b> ' + esc(m.eb || "Analyzer") + (TIPOS[m.eb] ? ": " + esc(TIPOS[m.eb]) : "") + '</p>' +
      (ls ? "<p><b>Camadas e fontes</b></p><ul>" + ls + "</ul>" : "<p>Este módulo ainda não tem camadas próprias no Atlas: entra como bloco no painel da direita.</p>") +
      (fora ? '<p class="s">' + fora + (fora === 1 ? " camada prevista ainda não está" : " camadas previstas ainda não estão") + " no Atlas.</p>" : "") + "</div>";
  }
  // 3/12/2026: fonte de cada camada, para o filtro «Fonte».
  var FONTES = [["DGT", /DGT|Direção-Geral do Território|SNIT|CAOP|SRUP|COS/i], ["APA", /APA|SNIAmb|SNIRH|PGRH/i], ["ICNF", /ICNF/i], ["LNEG", /LNEG/i], ["DGEG", /DGEG/i],
    ["Municípios", /Munic|Câmara|PDM|PMDFCI/i], ["IPR", /IPR|LiDAR|Mapterhorn|Base Cartogr/i], ["OpenStreetMap", /OpenStreetMap|OSM/i], ["Europa e satélite", /Copernicus|EEA|NASA|GBIF|Sentinel|EOX/i]];
  function fontesMod(m) { var o = {}; m.ids.forEach(function (i) { var c = cat(i); if (!c) return; var t = (c.fonte || "") + " " + (c.sub || "") + " " + (c.n || ""); FONTES.forEach(function (f) { if (f[1].test(t)) o[f[0]] = 1; }); }); return o; }
  function naZona(m) {
    if (!ZONA) return true; var b = [ZONA[0][0], ZONA[0][1], ZONA[1][0], ZONA[1][1]], ok = false, algum = false;
    m.ids.forEach(function (i) { var c = cat(i); if (!c) return; algum = true; var x = c.bb; if (!x || x.length < 4 || (x[0] <= -170 && x[2] >= 170) || !(x[2] < b[0] || x[0] > b[2] || x[3] < b[1] || x[1] > b[3])) ok = true; });
    return ok || !algum;
  }
  // Concelhos da CAOP (DGT, colecção «municipios», só continente): nomes pedidos uma vez; a caixa vem da geometria.
  var CONC = null, AVISO_AREA = "";
  function concCarregar() {
    if (CONC) return; CONC = [];
    [0, 100, 200].forEach(function (o) {
      fetch("https://ogcapi.dgterritorio.gov.pt/collections/municipios/items?f=json&limit=100&skipGeometry=true&offset=" + o, {credentials: "omit"}).then(function (r) { return r.json(); })
        .then(function (j) { (j.features || []).forEach(function (f) { if (f.properties && f.properties.municipio) CONC.push(f.properties.municipio); }); CONC.sort(); var dl = D.getElementById("ipr-ent-concl"); if (dl) dl.innerHTML = CONC.map(function (c) { return "<option value='" + esc(c) + "'>"; }).join(""); }).catch(function () {});
    });
  }
  function bbUnir(a, b) { return !a ? b : !b ? a : [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; }
  function bbGeom(g) { var b = null; (function anda(c) { if (typeof c[0] === "number") { b = bbUnir(b, [c[0], c[1], c[0], c[1]]); return; } c.forEach(anda); })(g.coordinates || []); return b; }
  function concJuntar(nome) {
    nome = String(nome || "").trim(); if (!nome) return;
    var certo = (CONC || []).filter(function (c) { return c.toLowerCase() === nome.toLowerCase(); })[0];
    if (!certo) { AVISO_AREA = "Não encontrei o concelho «" + nome + "» (só continente; nas ilhas use a vista do mapa)."; wiz(true); return; }
    if (S.area.conc.indexOf(certo) >= 0) return;
    AVISO_AREA = "A procurar " + certo + "…"; wiz(true);
    fetch("https://ogcapi.dgterritorio.gov.pt/collections/municipios/items?f=json&limit=2&municipio=" + encodeURIComponent(certo), {credentials: "omit"}).then(function (r) { return r.json(); })
      .then(function (j) { var f = (j.features || []).filter(function (x) { return x.properties && x.properties.municipio === certo; })[0]; var b = f && f.geometry ? bbGeom(f.geometry) : null; if (!b) throw new Error("sem geometria");
        S.area.conc.push(certo); S.area.cb = S.area.cb || {}; S.area.cb[certo] = b; S.area.bb = bbUnir(S.area.vista ? null : S.area.bb, b); S.area.vista = false; AVISO_AREA = ""; S.sujo = true; zonaDaArea(); wiz(true); })
      .catch(function () { AVISO_AREA = "A DGT não respondeu; tente outra vez ou use a vista do mapa."; wiz(true); });
  }
  function areaRefazer() { var b = null; S.area.conc.forEach(function (c) { if (S.area.cb && S.area.cb[c]) b = bbUnir(b, S.area.cb[c]); }); if (b || !S.area.conc.length) { S.area.bb = b; if (!b) ZONA = X.zona || null; zonaDaArea(); } }
  function passaFiltro(m) {
    var f = S.f;
    if (f.fam && m.fam !== f.fam) return false;
    if (f.fonte && !fontesMod(m)[f.fonte]) return false;
    if (f.zona && ZONA && !naZona(m)) return false;
    if (f.q) { var q = f.q.toLowerCase(), t = (m.n + " " + m.d + " " + m.ids.map(function (i) { var c = cat(i); return c ? c.n + " " + (c.sub || "") : ""; }).join(" ")).toLowerCase(); if (t.indexOf(q) < 0) return false; }
    return true;
  }
  function celMod(m) {
    var f = falta(m), n = m.ids.filter(existe).length;
    var sub = esc(m.d) + "<br>" + n + " camadas do Atlas" + (m.lock ? " · obrigatório" : "") + (f.length ? '<br><span style="color:#E3D49A">Precisa de: ' + f.map(function (x) { return esc(mod(x).n); }).join(", ") + "</span>" : "");
    return '<div class="ipr-ent-cel">' + op("data-ent-mod", m.id, on(m), m.n, sub, m.eb, (m.lock ? " lock" : "") + (f.length ? " bl" : "")) + infoMod(m) + "</div>";
  }
  function listaMods() {
    res();
    var o = torg(S.tipo), sug = {}; o.sug.forEach(function (i) { sug[i] = 1; });
    var filtro = !!(S.f.fam || S.f.fonte || S.f.q), tot = 0;
    var h = FAM.map(function (g) {
      var ms = MOD.filter(function (m) { return m.fam === g[0] && (m.ids.length || !m.q) && passaFiltro(m); });
      if (!ms.length) return "";
      tot += ms.length;
      var a = ms.filter(on), b = ms.filter(function (m) { return !on(m) && sug[m.id]; }), c = ms.filter(function (m) { return !on(m) && !sug[m.id]; });
      return '<div class="gh">' + esc(g[1]) + "<span>" + esc(g[2]) + " · " + a.length + " de " + ms.length + " ligados</span></div>" +
        (a.length ? '<div class="ipr-ent-bl">Ligados para o vosso tipo</div><div class="gr">' + a.map(celMod).join("") + "</div>" : "") +
        (b.length ? '<div class="ipr-ent-bl">Sugeridos</div><div class="gr">' + b.map(celMod).join("") + "</div>" : "") +
        (c.length ? (filtro ? '<div class="ipr-ent-bl">Mais</div><div class="gr">' + c.map(celMod).join("") + "</div>"
          : '<details class="ipr-ent-mais"><summary>Mais ' + c.length + (c.length === 1 ? " módulo" : " módulos") + "</summary><div class=\"gr\">" + c.map(celMod).join("") + "</div></details>") : "");
    }).join("");
    return h || "<p class='ipr-ent-aviso'>Nenhum módulo com estes filtros. Limpe a pesquisa ou escolha «Todas».</p>";
  }
  function filtros() {
    var h = '<div class="ipr-ent-fil"><div class="pl"><button type="button" data-ent-fam="" aria-pressed="' + !S.f.fam + '">Todas</button>' +
      FAM.filter(function (g) { return MOD.some(function (m) { return m.fam === g[0] && (m.ids.length || !m.q); }); }).map(function (g) { return '<button type="button" data-ent-fam="' + g[0] + '" aria-pressed="' + (S.f.fam === g[0]) + '">' + esc(g[1]) + "</button>"; }).join("") + "</div>" +
      '<div class="ln"><input type="search" id="ipr-ent-q" placeholder="Procurar módulo ou camada (ex.: cheias, PDM, geologia)" value="' + esc(S.f.q) + '" aria-label="Procurar módulo ou camada">' +
      '<select id="ipr-ent-fonte" aria-label="Fonte"><option value="">Todas as fontes</option>' + FONTES.map(function (f) { return '<option' + (S.f.fonte === f[0] ? " selected" : "") + ">" + f[0] + "</option>"; }).join("") + "</select>" +
      (ZONA ? '<label><input type="checkbox" id="ipr-ent-zona"' + (S.f.zona ? " checked" : "") + "> Só o que tem dados na nossa zona</label>" : "") + "</div></div>";
    return h;
  }
  function passo() {
    var PS = passos(); if (S.passo > PS.length) S.passo = PS.length;
    var k = PS[S.passo - 1][0], h = "";
    if (k === "bacias") concCarregar();
    if (k === "tipo") {
      var to = torg(S.tipo), aj = ajustado();
      h = "<h2>Que tipo de organização é a vossa?</h2><p class='lead'>O tipo escolhe o ponto de partida: que módulos vêm ligados, quais ficam sugeridos e que passos aparecem. Depois pode ligar e desligar o que quiser, módulo a módulo.</p>" +
        (S.tnovo ? "<div class='ipr-ent-aviso'>Mudou para «" + esc(torg(S.tnovo).n) + "». Quer manter os módulos que já tem ou repor os do novo tipo? <span style='display:inline-flex;gap:8px;margin-left:6px'><button type='button' class='ipr-ent-b' data-ent='tmanter'>Manter os meus</button><button type='button' class='ipr-ent-b p' data-ent='trepor'>Repor os do novo tipo</button></span></div>" : "") +
        "<div class='gr'>" + TORG.map(function (t) { return op("data-ent-tipo", t.id, S.tipo === t.id, t.n, esc(t.d), t.id === "outro" ? "à medida" : t.on.length + " ligados · " + t.sug.length + " sugeridos"); }).join("") + "</div>" +
        (aj && S.tipo !== "outro" ? "<p class='s' style='margin-top:10px;color:#B8A83A'>" + esc(to.n) + " · ajustado à mão</p>" : "");
      if (S.tipo === "outro") {
        h += "<div class='gh'>Conte-nos o que faz a vossa organização</div><textarea id='ipr-ent-desc' rows='3' maxlength='400' placeholder='Em poucas palavras: o que fazem, onde e com quem.' style='width:100%;box-sizing:border-box;background:#0f100b;color:#E6E7E0;border:1px solid #383A33;border-radius:2px;padding:8px;font:inherit'>" + esc(S.desc) + "</textarea>" +
          (S.desc.trim().length < 10 ? "<p class='ipr-ent-aviso'>Escreva pelo menos uma frase para continuar.</p>" : "") +
          "<div class='gh'>Duas perguntas</div><div class='gr'>" + op("data-ent-bq", "1", S.bq, "Querem trabalhar por bacias hidrográficas?", "Mostra o passo das bacias") + op("data-ent-rq", "1", S.rq, "Fazem plantações ou repovoamento?", "Mostra o passo do repovoamento") + "</div>";
      }
    } else if (k === "bacias") {
      h = "<h2>Onde trabalha a vossa organização?</h2><p class='lead'>A área decide o que aparece no filtro «Só o que tem dados na nossa zona» e para onde o mapa abre. Escolha os concelhos ou use o que está à vista no mapa; depois pode desenhar ou carregar limites próprios no painel da direita.</p>" +
        "<div class='gh'>Concelhos</div><div class='ipr-ent-fil' style='position:static'><div class='ln'><input type='search' id='ipr-ent-conc' list='ipr-ent-concl' placeholder='Escreva o nome do concelho (continente)' aria-label='Concelho'><datalist id='ipr-ent-concl'>" + (CONC || []).map(function (c) { return "<option value='" + esc(c) + "'>"; }).join("") + "</datalist>" +
        "<button type='button' class='ipr-ent-b' data-ent='concjunta'>Juntar</button><button type='button' class='ipr-ent-b' data-ent='areavista'>Usar a vista actual do mapa</button></div></div>" +
        (S.area.conc.length ? "<div class='gr' style='margin-top:8px'>" + S.area.conc.map(function (c, i) { return op("data-ent-conctira", String(i), true, c, "Carregue para tirar"); }).join("") + "</div>" : "") +
        "<p class='s' style='margin-top:8px;color:#A9AC9F'>" + (S.area.bb ? (S.area.vista && !S.area.conc.length ? "Zona: a vista do mapa escolhida." : "Zona: " + S.area.conc.length + (S.area.conc.length === 1 ? " concelho." : " concelhos.")) : X.zona ? "Zona definida pela equipa do IPR para esta organização." : "Ainda sem zona: o filtro de zona fica desligado.") + (AVISO_AREA ? " " + esc(AVISO_AREA) : "") + "</p>";
      if (verBacias()) {
        h += X.passo2 ? "<div class='gh'>" + esc(X.passo2[0]) + "</div><p class='lead'>" + esc(X.passo2[1]) + "</p>" : AGRO ? "<div class='gh'>Em que bacias estão os vossos associados?</div><p class='lead'>Cada exploração é colocada na sua bacia, e as métricas da rede somam-se por bacia antes de se somarem pelo país.</p>"
          : "<div class='gh'>Bacias</div><p class='lead'>A água não reconhece concelhos: cada aldeia é colocada na sua sub-bacia antes de qualquer outra camada.</p>";
        h += BACIAS.length ? "<div class='gr'>" + BACIAS.map(function (b) { return op("data-ent-bacia", b.id, !!S.bacias[b.id], b.n, esc(b.a.join(", ")), b.nota); }).join("") + "</div>" + (nBacias() ? "" : "<p class='ipr-ent-aviso'>Escolha pelo menos uma bacia.</p>")
          : "<p class='ipr-ent-aviso'>As bacias desta organização ainda não estão carregadas. A equipa do IPR delimita-as com o LiDAR na Fase 1; até lá, use a camada Bacias LiDAR do IPR no mapa.</p>";
      }
    } else if (k === "mods") {
      h = "<h2>Que módulos e camadas ligar?</h2><p class='lead'>Arrumados como no painel de camadas. Em cada família vêm primeiro os ligados para o vosso tipo, depois os sugeridos; os outros estão em «Mais». A ordem não se configura: o design só abre com a água.</p>" + filtros() + "<div id='ipr-ent-lista'>" + listaMods() + "</div>";
    } else if (k === "repo") {
      h = (X.passo4 ? "<h2>" + esc(X.passo4[0]) + "</h2><p class='lead'>" + esc(X.passo4[1]) + "</p><div class='gr'>" : AGRO ? "<h2>Novos agricultores: quantos, onde, por que ordem</h2><p class='lead'>Cada produtor que se instala é uma família no território. O número de novas explorações por bacia vem da capacidade de suporte (solo, água, mercado), não de uma meta.</p><div class='gr'>"
        : "<h2>Repovoamento: quanta gente, que perfis, por que ordem</h2><p class='lead'>O tecto de famílias de cada sub-bacia vem da capacidade de suporte, não de uma meta. Dentro do tecto, cada fase de chegada só abre quando a anterior criou as condições.</p><div class='gr'>") +
        (X.fases || [["1 · Os que mantêm", "Parcelas abandonadas, casas recuperáveis, manutenção de floresta, água e caminhos", "água e acessos mantidos"], ["2 · Os que produzem para dentro", "Solos com aptidão, água no Verão, zonas de uso diário junto à aldeia", "base alimentar local"], ["3 · Os que produzem para fora", "Cadeias de valor compatíveis com a bacia", "rendimento a entrar na bacia"], ["4 · Os que prestam serviços", "Massa crítica por aldeia face ao limiar de cada serviço", "uma família com filhos pode ficar"]]).map(function (c) {
          return '<div class="op lock" style="cursor:default"><span class="t"><b>' + c[0] + "</b><span>" + c[1] + '</span><span style="color:#B8A83A">Abre a seguinte quando: ' + c[2] + "</span></span></div>"; }).join("") + "</div>" + (X.fases && !X.repo ? "" : "<div class='gr' style='margin-top:10px'>" +
        op("data-ent-mod", "capac", on(mod("capac")), mod("capac").n, esc(mod("capac").d)) + op("data-ent-mod", "acolh", on(mod("acolh")), mod("acolh").n, esc(mod("acolh").d)) + "</div>");
    } else if (k === "dados") {
      var tg = S.tipo !== "outro" ? (TG[S.tipo] || []) : [], tem = {}; (OG || []).forEach(function (g) { tem[g.id] = 1; });
      var vem = (S.tipo !== XT.tipo_org || !(OG || []).length) ? tg.filter(function (g) { return !tem[g.id]; }) : []; // o m120141 só junta os grupos do tipo quando o tipo muda
      h = "<h2>Os nossos dados</h2><p class='lead'>Os dados próprios da organização (levantamentos, pedidos, observações) arrumam-se nestes grupos. Um grupo sensível só é visto pelo dono e pelos gestores e nunca vai para o mapa público.</p>" +
        "<div class='gh'>Grupos que já têm</div>" + ((OG || []).length ? "<div class='gr'>" + OG.map(function (g) { return op("data-ent-sens", g.id, !!S.sens[g.id], g.nome, S.sens[g.id] ? "Sensível: só dono e gestores" : "Visível a todos os membros", S.sens[g.id] ? "sensível" : ""); }).join("") + "</div><p class='s' style='color:#8E9186'>Carregue num grupo para o marcar ou desmarcar como sensível.</p>" : "<p class='s'>Ainda não há grupos.</p>") +
        (vem.length ? "<div class='gh'>Entram com o tipo «" + esc(torg(S.tipo).n) + "»</div><div class='gr'>" + vem.map(function (g) { return '<div class="op lock"><span class="t"><b>' + esc(g.nome) + "</b><span>" + (g.s ? "sensível" : "grupo novo") + "</span></span></div>"; }).join("") + "</div>" : "") +
        "<div class='gh'>Acrescentar um grupo</div><div class='ipr-ent-fil' style='position:static'><div class='ln'><input type='text' id='ipr-ent-gnome' maxlength='60' placeholder='Nome do grupo (ex.: Charcas a recuperar)' value='" + esc(S.gnome) + "'><label><input type='checkbox' id='ipr-ent-gsens'> sensível</label><button type='button' class='ipr-ent-b' data-ent='gjunta'>Acrescentar</button></div></div>" +
        (S.gnovos.length ? "<div class='gr' style='margin-top:8px'>" + S.gnovos.map(function (g, i) { return op("data-ent-gtira", String(i), true, g.nome, (g.s ? "sensível · " : "") + "novo, entra ao guardar · carregue para tirar"); }).join("") + "</div>" : "");
    } else if (k === "acessos") {
      h = "<h2>Quem acede e o que fica público</h2><p class='lead'>Cada decisão fica na menor escala capaz de a resolver bem. Nenhum contributo do mapa público aparece sem moderação, e nada identifica proprietários ou residentes.</p>" +
        "<div class='gh'>Papéis</div><div class='gr'>" + (X.papeis || (AGRO ? [["Direcção", "Tudo · configura e modera"], ["Equipa técnica do IPR", "Tudo · camadas e validação"], ["Técnicos da associação", "Assistência técnica e formação, todas as explorações"], ["Associado", "A sua exploração e a sua bacia"], ["Público", "Mercados e mapa público, contributos moderados"]] : [["Coordenação", "Tudo · configura e modera"], ["Equipa técnica do IPR", "Tudo · camadas e validação"], ["Município", "O seu concelho e as suas bacias"], ["Aldeia", "A sua aldeia e a sua sub-bacia"], ["Público", "Mapa público, contributos moderados"]])).map(function (r) { return '<div class="op lock"><span class="t"><b>' + r[0] + "</b><span>" + r[1] + "</span></span></div>"; }).join("") +
        "</div><div class='gh'>" + esc(X.catsTitulo || "Categorias do mapa público") + "</div><div class='gr'>" + CATS.map(function (c) { return op("data-ent-cat", c[0], !!S.cats[c[0]], c[1]); }).join("") + "</div>" +
        (on(mod("publico")) ? "" : "<p class='ipr-ent-aviso'>O módulo Mapa público está desligado no passo dos módulos.</p>") +
        (OG && OG.some(function (g) { return S.sens[g.id]; }) ? "<p class='s' style='color:#B8A83A'>Grupos sensíveis, nunca públicos: " + OG.filter(function (g) { return S.sens[g.id]; }).map(function (g) { return esc(g.nome); }).join(", ") + ".</p>" : "") +
        "<div class='gh'>Organizações filiadas</div><p class='lead'>Se a vossa organização reúne outras (associados, aldeias, juntas, empresas), escreva os nomes, uma por linha. A equipa do IPR liga-as a esta organização e combina convosco o que cada uma vê.</p>" +
        "<textarea id='ipr-ent-fil' rows='3' maxlength='600' placeholder='Uma organização por linha' style='width:100%;box-sizing:border-box;background:#0f100b;color:#E6E7E0;border:1px solid #383A33;border-radius:2px;padding:8px;font:inherit'>" + esc(S.fil) + "</textarea>";
    } else {
      var am = activos();
      h = "<h2>Rever e guardar</h2><p class='lead'>A plataforma é vossa durante a subscrição. Em cada renovação podem sair e levar o Atlas Territorial Integrado completo (GeoPackage, projecto QGIS e QField, base de dados, documentos e configuração) e uma cópia das camadas do IPR recortada à vossa área, pela bacia e com margem.</p><div class='gr'>" +
        '<div class="op lock"><span class="t"><b>' + esc(torg(S.tipo).n + (ajustado() && S.tipo !== "outro" ? " · ajustado à mão" : "")) + "</b><span>" + (BACIAS.length ? nBacias() + " bacias · " : "") + am.length + " módulos activos · " + camadasEnt().length + " camadas disponíveis à esquerda · " + am.length + " blocos no painel</span></span></div>" +
        '<div class="op lock"><span class="t"><b>Acompanhamento técnico do IPR</b><span>Incluído na Fase 1: delimitação, auditorias e linha de base do Observatório</span></span></div></div>';
    }
    return h;
  }
  function resumo() {
    // 19/11 (Bernardo, ponto 15): o resumo dizia «18 módulos · 71 camadas» e depois ficavam 17 e 3. Agora diz o que acontece:
    // módulos escolhidos que esperam por outro não contam; as camadas ficam disponíveis à esquerda e só as principais se ligam.
    var esc1 = MOD.filter(function (m) { return on(m) && falta(m).length; }).length, lg = {};
    activos().forEach(function (m) { (m.liga || []).forEach(function (i) { if (existe(i)) lg[i] = 1; }); });
    return activos().length + " módulos activos" + (esc1 ? " (" + esc1 + " à espera de outro módulo)" : "") + " · " + camadasEnt().length + " camadas disponíveis à esquerda, " + Object.keys(lg).length + " ligadas ao abrir · " + activos().length + " blocos no painel";
  }
  function wiz(abrir) {
    var w = D.getElementById("ipr-ent-wiz");
    if (abrir === false) { if (w) w.remove(); return; }
    if (!w) { w = D.createElement("div"); w.id = "ipr-ent-wiz"; w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-label", "Configurar a plataforma da entidade"); D.body.appendChild(w); }
    var PS = passos(); if (S.passo > PS.length) S.passo = PS.length;
    var y = w.querySelector(".wb") ? w.querySelector(".wb").scrollTop : 0, s = S.passo, NP = PS.length, kk = PS[s - 1][0],
      bloq = (kk === "bacias" && verBacias() && BACIAS.length && !nBacias()) || (kk === "tipo" && (S.tnovo || (S.tipo === "outro" && S.desc.trim().length < 10)));
    w.innerHTML = "<div><div class='wh'><small>IPR Atlas · Sistema Operativo Territorial · " + esc(ENT.nome) + (PODE ? "" : " · só leitura") + "</small><div style='display:flex;justify-content:space-between;font-size:12.5px;margin-top:4px'><span>Passo " + s + " de " + NP + " · " + PS[s - 1][1] + "</span><span>Pode voltar atrás em qualquer passo</span></div><div class='bar'><i style='width:" + Math.round(s / NP * 100) + "%'></i></div></div>" +
      "<div class='wb'>" + passo() + "</div><div class='wf'><button type='button' class='ipr-ent-b' data-ent='voltar'" + (s === 1 ? " disabled" : "") + ">← Voltar</button><span class='res'>" + resumo() + "</span><span style='display:flex;gap:8px'><button type='button' class='ipr-ent-b' data-ent='sair'>" + (S.sujo && PODE ? "Guardar e fechar" : "Fechar") + "</button>" +
      (s < NP ? "<button type='button' class='ipr-ent-b p' data-ent='seguinte'" + (bloq ? " disabled" : "") + ">Seguinte →</button>" : (PODE ? "<button type='button' class='ipr-ent-b p' data-ent='guardar'>Guardar e aplicar</button>" : "")) + "</span></div></div>";
    var wb = w.querySelector(".wb"); if (wb) wb.scrollTop = y;
  }
  function guardar(btn) {
    var cfg = {tipo: S.tipo, desc: S.tipo === "outro" ? S.desc.trim() : "", bq: S.bq ? 1 : 0, rq: S.rq ? 1 : 0, ajustado: ajustado() ? 1 : 0, area: S.area, filiadas: S.fil.trim(), gnovos: S.gnovos, sens: OG ? Object.keys(S.sens).filter(function (k) { return S.sens[k]; }) : null, perfil: torg(S.tipo).p, bacias: Object.keys(S.bacias).filter(function (k) { return S.bacias[k]; }), modulos: Object.keys(S.mods).filter(function (k) { return S.mods[k]; }), cats: Object.keys(S.cats).filter(function (k) { return S.cats[k]; }), feito: true};
    if (btn) { btn.disabled = true; btn.textContent = "A guardar…"; }
    fetch(ENT.rest, {method: "POST", credentials: "same-origin", headers: {"Content-Type": "application/json", "X-WP-Nonce": ENT.nonce}, body: JSON.stringify({cfg: cfg})})
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function () { S.feito = true; S.sujo = false; if (S.gnovos.length && OG) { S.gnovos.forEach(function (g) { OG.push({id: "novo", nome: g.nome, s: g.s ? 1 : 0}); }); S.gnovos = []; } wiz(false); aplicar(true); })
      .catch(function (e) { if (btn) { btn.disabled = false; btn.textContent = "Não foi possível guardar (" + e.message + "). Tentar outra vez"; } });
  }
  function mudaMod(id) {
    var m = mod(id); if (!m || m.lock || !PODE) return;
    S.mods[id] = !S.mods[id];
    if (!S.mods[id]) MOD.forEach(function (x) { if ((x.precisa || []).indexOf(id) >= 0) S.mods[x.id] = false; });
  }

  // ---------- Eventos ----------
  D.addEventListener("click", function (e) {
    var ib = e.target.closest && e.target.closest("[data-ent-info]");
    if (ib) { e.preventDefault(); e.stopPropagation(); var bx = D.querySelector('[data-ent-infob="' + ib.getAttribute("data-ent-info") + '"]'); if (bx) { bx.hidden = !bx.hidden; ib.setAttribute("aria-expanded", bx.hidden ? "false" : "true"); } return; }
    var t = e.target.closest && e.target.closest("[data-ent],[data-ent-mod],[data-ent-perfil],[data-ent-tipo],[data-ent-fam],[data-ent-bq],[data-ent-rq],[data-ent-conctira],[data-ent-sens],[data-ent-gtira],[data-ent-bacia],[data-ent-cat],[data-ent-cam],[data-ent-abrir],[data-ent-tab],[data-ent-org],[data-ent-orgir],[data-ent-ferr],[data-ent-carregar],[data-ent-base],[data-ent-sel],[data-ent-pficha],[data-ent-papagar],[data-ent-panular],[data-ent-caljunta],[data-ent-caltira]");
    if (!t) return;
    if (t.hasAttribute("data-ent-org")) { var oc = orgCam(t.getAttribute("data-ent-org")); orgLigar(oc, t.checked); setTimeout(function () { marcarEsq(); if (TAB === "proj") painel(); }, 0); return; }
    if (t.hasAttribute("data-ent-orgir")) { e.preventDefault(); e.stopPropagation(); var oi = orgCam(t.getAttribute("data-ent-orgir")); if (oi && !ORGON[oi.id]) orgLigar(oi, true); orgIr(oi); marcarEsq(); return; }
    if (t.hasAttribute("data-ent-carregar")) { e.preventDefault(); e.stopPropagation(); carregar(t.getAttribute("data-ent-carregar")); return; }
    if (t.hasAttribute("data-ent-base")) { e.preventDefault(); e.stopPropagation(); fazerBase(+t.getAttribute("data-ent-base")); return; }
    if (t.hasAttribute("data-ent-caljunta")) { e.preventDefault(); e.stopPropagation(); var cm = +t.getAttribute("data-ent-caljunta"), ci = D.querySelector('#ipr-ent-dir [data-calx="' + cm + '"]'), ct = D.querySelector('#ipr-ent-dir [data-calt="' + cm + '"]'); if (ci && ci.value.trim()) { CAL = CAL || []; CAL.push({mes: cm, tipo: ct ? ct.value : "nota", titulo: ci.value.trim()}); calGuardar(); } return; }
    if (t.hasAttribute("data-ent-caltira")) { e.preventDefault(); e.stopPropagation(); var pr2 = t.getAttribute("data-ent-caltira").split(":"), mm = +pr2[0], jj = +pr2[1], k2 = -1; CAL = (CAL || []).filter(function (x) { if (+x.mes !== mm) return true; k2++; return k2 !== jj; }); calGuardar(); return; }
    if (t.hasAttribute("data-ent-sel")) { SEL[t.getAttribute("data-ent-sel")] = t.checked; ENVCONF = false; setTimeout(painel, 0); return; }
    if (t.hasAttribute("data-ent-pficha")) { e.preventDefault(); e.stopPropagation(); var pc = (PESS && PESS.convites || []).filter(function (x) { return x.id === t.getAttribute("data-ent-pficha"); })[0] || {}; var pf = (FICHAS || []).filter(function (x) { return pc.email && (x.email || "").toLowerCase() === pc.email.toLowerCase(); })[0]; fformAbrir(pf || {nome: pc.nome, email: pc.email, tipo: pc.papel === "produtor" ? "produtor" : "produtor"}); return; }
    if (t.hasAttribute("data-ent-panular")) {
      e.preventDefault(); e.stopPropagation(); var aid = t.getAttribute("data-ent-panular");
      if (ANUL !== aid) { ANUL = aid; painel(); return; }
      ANUL = null; aviso("A anular…");
      eo("anular", {id: aid}).then(function (d) { PESS = d; aviso("Convite anulado. O link já não funciona e o acesso ficou livre."); painel(); }).catch(function (er) { aviso("Não foi possível anular: " + er.message); });
      return;
    }
    if (t.hasAttribute("data-ent-papagar")) { e.preventDefault(); e.stopPropagation(); eo("apagar_rascunho", {id: t.getAttribute("data-ent-papagar")}).then(function (d) { PESS = d; delete SEL[t.getAttribute("data-ent-papagar")]; painel(); }); return; }
    if (t.hasAttribute("data-ent-tab")) { e.preventDefault(); e.stopPropagation(); TAB = t.getAttribute("data-ent-tab"); painel(); return; }
    if (t.hasAttribute("data-ent-ferr")) { e.preventDefault(); e.stopPropagation(); var fe = FERR[+t.getAttribute("data-ent-ferr")], nb = fe && D.querySelector("[" + fe[0] + "]"); if (nb) nb.click(); return; }
    var a = t.getAttribute("data-ent"), v = viz();
    e.preventDefault(); e.stopPropagation();
    if (a === "wiz") { S.passo = 1; wiz(true); return; }
    // 3/12/2026 (Bernardo, 20/11, vídeo): o «Fechar» deitava fora o que se tinha escolhido sem avisar. Com alterações,
    // passa a «Guardar e fechar» e guarda como o «Guardar e aplicar» do último passo.
    if (a === "sair") { if (S.sujo && PODE) { guardar(t); return; } wiz(false); return; }
    if (a === "seguinte") { if (S.passo < passos().length) S.passo++; var wb = D.querySelector("#ipr-ent-wiz .wb"); if (wb) wb.scrollTop = 0; wiz(true); return; }
    if (a === "voltar") { if (S.passo > 1) S.passo--; wiz(true); return; }
    if (a === "guardar") { guardar(t); return; }
    if (a === "concjunta") { var ci = D.getElementById("ipr-ent-conc"); concJuntar(ci && ci.value); return; }
    if (a === "areavista") { var mv = W.__ipe && W.__ipe.mapa; try { var bd = mv.getBounds(); S.area = {conc: [], bb: [bd.getWest(), bd.getSouth(), bd.getEast(), bd.getNorth()], vista: true}; AVISO_AREA = ""; S.sujo = true; zonaDaArea(); } catch (er) { AVISO_AREA = "O mapa ainda não está pronto."; } wiz(true); return; }
    if (a === "gjunta") { var gn = D.getElementById("ipr-ent-gnome"), gs = D.getElementById("ipr-ent-gsens"), nm = gn ? gn.value.trim() : ""; if (nm && S.gnovos.length < 10) { S.gnovos.push({nome: nm.slice(0, 60), s: gs && gs.checked ? 1 : 0}); S.gnome = ""; S.sujo = true; } wiz(true); return; }
    if (a === "tmanter" || a === "trepor") { if (S.tnovo) { S.tipo = S.tnovo; if (a === "trepor") tipoPor(S.tipo); else S.perfil = torg(S.tipo).p; S.tnovo = null; S.sujo = true; } wiz(true); aplicar(false); return; }
    if (a === "so") { S.so = !S.so; try { W.localStorage.setItem("ipr_ent_so", S.so ? "1" : "0"); } catch (er) {} marcarEsq(); return; }
    if (pesAccao(a, t)) return;
    if (extrasAccao(a, t)) return;
    if (a === "fichair") { var mm = W.__ipe && W.__ipe.mapa; if (mm && FICHA && FICHA.xy) mm.flyTo({center: FICHA.xy, zoom: Math.max(mm.getZoom(), 13)}); return; }
    if (a === "fechar") { var p = D.getElementById("ipr-ent-dir"); p.classList.toggle("fechado"); painel(); return; }
    if (t.hasAttribute("data-ent-cam") && v) { var id = t.getAttribute("data-ent-cam"); v.ligar(id, act().indexOf(id) < 0); setTimeout(painel, 150); return; }
    if (t.hasAttribute("data-ent-abrir")) { var m = t.getAttribute("data-ent-abrir"); S.aberto[m] = !S.aberto[m]; painel(); return; }
    if (!PODE) return;
    // 3/12/2026 (Bernardo, 20/11): carregar outra vez no perfil já escolhido repunha os módulos de partida e perdia os
    // que se tinham ligado ou desligado à mão (31 para 30 no vídeo). Só um perfil diferente repõe os módulos.
    if (t.hasAttribute("data-ent-fam")) { S.f.fam = t.getAttribute("data-ent-fam"); wiz(true); return; }
    if (t.hasAttribute("data-ent-tipo")) {
      // 3/12/2026: um tipo diferente repõe os módulos de partida; se já havia escolhas guardadas, pergunta antes.
      var nt = t.getAttribute("data-ent-tipo");
      if (nt !== S.tipo) { if (S.feito && Object.keys(S.mods).some(function (k) { return S.mods[k]; })) S.tnovo = nt; else { S.tipo = nt; tipoPor(nt); S.tnovo = null; } S.sujo = true; }
      else S.tnovo = null;
    }
    else if (t.hasAttribute("data-ent-bq")) { S.bq = !S.bq; S.sujo = true; }
    else if (t.hasAttribute("data-ent-conctira")) { S.area.conc.splice(+t.getAttribute("data-ent-conctira"), 1); areaRefazer(); S.sujo = true; }
    else if (t.hasAttribute("data-ent-sens")) { var gid = t.getAttribute("data-ent-sens"); S.sens[gid] = !S.sens[gid]; S.sujo = true; }
    else if (t.hasAttribute("data-ent-gtira")) { S.gnovos.splice(+t.getAttribute("data-ent-gtira"), 1); S.sujo = true; }
    else if (t.hasAttribute("data-ent-rq")) { S.rq = !S.rq; S.sujo = true; }
    else if (t.hasAttribute("data-ent-perfil")) { var np = t.getAttribute("data-ent-perfil"); if (np !== S.perfil) { S.perfil = np; perfil(np); S.sujo = true; } }
    else if (t.hasAttribute("data-ent-bacia")) { var b = t.getAttribute("data-ent-bacia"); S.bacias[b] = !S.bacias[b]; S.sujo = true; }
    else if (t.hasAttribute("data-ent-cat")) { var c = t.getAttribute("data-ent-cat"); S.cats[c] = !S.cats[c]; S.sujo = true; }
    else if (t.hasAttribute("data-ent-mod")) {
      // 17/11/2026 (Bernardo): desligar um módulo tirava as camadas do mapa, mas voltar a ligá-lo não as repunha.
      // Agora, ao ligar, entram as camadas de arranque do módulo (as mesmas do «Guardar e aplicar»).
      var idm = t.getAttribute("data-ent-mod"); mudaMod(idm); S.sujo = true;
      var mm = mod(idm), vv = viz();
      if (mm && vv && on(mm) && !falta(mm).length) (mm.liga || []).forEach(function (i) { if (existe(i) && act().indexOf(i) < 0) try { vv.ligar(i, true); } catch (e) {} });
    }
    wiz(true); aplicar(false); // ao seleccionar, aparece já à esquerda e à direita
  }, true);
  // 3/12/2026: pesquisa, fonte, zona e a frase do «Outro» sem redesenhar o assistente inteiro (o cursor fica onde estava).
  D.addEventListener("input", function (e) {
    var el = e.target; if (!el || !el.id) return;
    if (el.id === "ipr-ent-q") { S.f.q = el.value; var l = D.getElementById("ipr-ent-lista"); if (l) l.innerHTML = listaMods(); return; }
    if (el.id === "ipr-ent-fil") { S.fil = el.value; S.sujo = true; return; }
    if (el.id === "ipr-ent-gnome") { S.gnome = el.value; return; }
    if (el.id === "ipr-ent-desc") { var antes = S.desc.trim().length >= 10; S.desc = el.value; S.sujo = true; if (antes !== (S.desc.trim().length >= 10)) { var p0 = el.selectionStart; wiz(true); var d2 = D.getElementById("ipr-ent-desc"); if (d2) { d2.focus(); try { d2.setSelectionRange(p0, p0); } catch (x) {} } } }
  }, true);
  D.addEventListener("change", function (e) {
    var el = e.target; if (!el || !el.id) return;
    if (el.id === "ipr-ent-fonte") { S.f.fonte = el.value; var l = D.getElementById("ipr-ent-lista"); if (l) l.innerHTML = listaMods(); }
    if (el.id === "ipr-ent-zona") { S.f.zona = el.checked; var l2 = D.getElementById("ipr-ent-lista"); if (l2) l2.innerHTML = listaMods(); }
  }, true);
  D.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target && (e.target.id === "ipr-ent-conc" || e.target.id === "ipr-ent-gnome")) { e.preventDefault(); var bt = D.querySelector(e.target.id === "ipr-ent-conc" ? "[data-ent='concjunta']" : "[data-ent='gjunta']"); if (bt) bt.click(); } }, true);
  D.addEventListener("keydown", function (e) { if (e.key === "Escape" && D.getElementById("ipr-ent-wiz")) { if (S.sujo && PODE) guardar(D.querySelector("#ipr-ent-wiz [data-ent='sair']")); else wiz(false); } });

  // ---------- Arranque ----------
  try { orgCarregar(); } catch (e) {} // as camadas da organização pedem-se logo, sem esperar pelo mapa
  espera(function () {
    aplicar(true);
    try { orgMapa(); if (ORG) { marcarEsq(); painel(); } } catch (e) {}
    // O mapa é da organização: fecha o tema que o Atlas abre sozinho ao arrancar, enquanto a pessoa não mexer.
    [2500, 6000, 11000].forEach(function (ms) { setTimeout(function () { var x = D.querySelector("#ipr-t62 .ipr-t62-x"); if (x && x.offsetParent !== null) try { x.click(); } catch (e) {} }, ms); });
    // O arranque do Atlas (vista inicial, camadas guardadas da visita anterior) corre depois e repõe o país inteiro e as
    // camadas de sempre. Nos primeiros 10 s volta-se a pôr a zona e as camadas de partida, enquanto a pessoa não mexer no mapa.
    var mexeu = false, m0 = W.__ipe.mapa;
    if (m0 && m0.on) m0.on("movestart", function (e) { if (e && e.originalEvent) mexeu = true; });
    // Se o Atlas afastar o mapa sozinho (vista do país ao arrancar, mesmo com o separador em segundo plano), volta à zona.
    var t0 = Date.now();
    if (ZONA && m0 && m0.on) m0.on("moveend", function (e) {
      if (mexeu || (e && e.originalEvent) || Date.now() - t0 > 45000) return;
      if (m0.getZoom() < 7.5) setTimeout(function () { if (!mexeu) try { m0.fitBounds(ZONA, {padding: 40, duration: 0}); } catch (x) {} }, 50);
    });
    [1500, 3500, 6500, 10000].forEach(function (ms) {
      setTimeout(function () {
        if (mexeu) return;
        var v = viz(), a = act(), falta = false;
        activos().forEach(function (m) { (m.liga || []).forEach(function (i) { if (existe(i) && a.indexOf(i) < 0) { falta = true; try { v.ligar(i, true); } catch (e) {} } }); });
        // 17/11/2026: o Atlas repõe ao arrancar as camadas da visita anterior; as de módulos que a organização desligou
        // no configurador voltam a desligar-se (só as do catálogo do configurador, como no aplicar()).
        var setE2 = {}; camadasEnt().forEach(function (i) { setE2[i] = 1; }); apoio().forEach(function (i) { setE2[i] = 1; });
        var conh = conhecidas();
        act().forEach(function (i) { if (conh[i] && !setE2[i]) { falta = true; try { v.ligar(i, false); } catch (e) {} } });
        if (ZONA && m0 && m0.getZoom && m0.getZoom() < 7.5) try { m0.fitBounds(ZONA, {padding: 40, duration: 0}); } catch (e) {}
        if (falta) painel();
      }, ms);
    });
    // A árvore de camadas redesenha-se (pesquisa, grupos, línguas): voltar a marcar o que é da entidade.
    var esq = D.getElementById("ipe-esq"), tm = 0;
    if (esq && W.MutationObserver) new MutationObserver(function (ms) {
      var deles = ms.some(function (m) { var n = m.target; return !(n && n.closest && n.closest("#ipr-ent-esq")); });
      if (!deles) return;
      clearTimeout(tm); tm = setTimeout(marcarEsq, 120);
    }).observe(esq, {childList: true, subtree: true});
    var mp = W.__ipe.mapa; if (mp && mp.on) mp.on("idle", function () { if (D.getElementById("ipr-ent-dir")) { var x = D.activeElement; if (!x || !x.closest || !x.closest("#ipr-ent-dir")) painel(); } });
    if (!S.feito && PODE && !ENT.admin) wiz(true);
  });
})();
