/* IPR Atlas · camadas dos Açores e da Madeira, 3/11/2026. Só acrescenta; não mexe noutros ficheiros (mesmo modelo do
   edia-camadas.js). Pedido do Nuno (3/11, 13h53): «Avança com tudo para as ilhas, máxima qualidade como no continente».
   Só entram camadas com licença que permite uso comercial (levantamento em atlas/ilhas-fontes-2026-11-03.md no projecto):
   · Açores: relevo sombreado 1:1000 (SRAAC, «acesso e uso sem condições»), COS.A 2018 e 2007, Rede Natura 2000 e áreas
     protegidas (SRAAC, CC BY 4.0, metadados de 29/10/2026).
   · Madeira: COSRAM 2018 (DROTe, CC BY 4.0) e Rede Natura 2000 (Agência Europeia do Ambiente, CC BY 4.0).
   As camadas de licença não comercial (ortofotos, MDT 10 m, cadastro, cheias da Madeira) ficam de fora até haver
   autorização escrita (pedidos enviados a 3/11 à SRAAC e ao IFCN; DROTe e DRAM a seguir).
   4/11/2026: a SRAAC respondeu (IDEA, 4/11, 16h49) que os dados geográficos pedidos estão em CC BY 4.0, uso comercial sem
     autorização específica, com a atribuição «© SRAAC/GRA». Entram os habitats, os sítios protegidos, a Reserva da Biosfera,
     as zonas de risco de inundação (PGRIA), as zonas de protecção às captações e as zonas vulneráveis. Ortofotos, MDT de
     10 m e cadastro não estavam no pedido: continuam de fora. Cada camada ligada mostra a fonte e a legenda do serviço.
   Os GeoServer wssig3 e wssig4 dos Açores não aceitam pedidos de outros sítios (sem CORS): passam pelo Worker ipr-ilhas
   (Cloudflare, cache de 7 dias). O grupo só aparece quando o mapa está sobre um dos arquipélagos.
   5/11/2026: segunda resposta da IDEA (Marta Medeiros, 16h03). Entram, em CC BY 4.0 com «© SRAAC/GRA»: os ortofotomapas
     de 2024 das 9 ilhas (qgisserver do ambiente.azores.gov.pt, pelo relé) e os de 2004 a 2008 (wssig4, pelo relé); os
     planos especiais POOC (7 ilhas), POBHL (Flores, Pico, São Miguel) e POPPVIP (Paisagem da Vinha do Pico), planta de
     síntese de cada um. Ficam de fora: as ortoimagens de 2017/2018 (só para entidades do Governo dos Açores) e a
     cartografia cadastral (acesso restrito). O MDT do LiDAR de 2024 está em CC BY 4.0 no Centro de Dados da DGT e entra
     pelo worker da Base (adaptador dos Açores), não por aqui.
   Desligar: ?ilhas=0 ou localStorage ipr_ilhas_off = 1. */
(function () {
  "use strict";
  var W = window, D = document;
  try { if (/[?&]ilhas=0(&|$)/.test(location.search) || W.localStorage.getItem("ipr_ilhas_off") === "1") return; } catch (e) {}
  var EN = (W.IPR_LINGUA === "en" || W.IPR_LANG === "en");
  function t(pt, en) { return EN ? en : pt; }
  var RELE = "https://ipr-ilhas.terracrua-ipr.workers.dev/";
  var CCBY = '<a href="https://creativecommons.org/licenses/by/4.0/deed.pt" target="_blank" rel="noopener">CC BY 4.0</a>';
  var A_SRAAC = "© SRAAC/GRA (Secretaria Regional do Ambiente e Ação Climática, Governo dos Açores) · " + CCBY;
  var A_RELEVO = "© SRAAC/GRA (relevo VRICON, 2012–2017) · " + CCBY;
  var A_DROTE = "© Direção Regional do Ordenamento do Território / Governo Regional da Madeira · " + CCBY;
  var A_DROTE_C = "© Direção Regional do Ordenamento do Território / Governo Regional da Madeira · cópia IPR Atlas";
  var MDPMT = "https://camadas.terracruadesign.pt/pmtiles/madeira/";
  var A_AEA = "© Agência Europeia do Ambiente (Natura 2000) · " + CCBY;
  // 3/12/2026 (Nuno: «Madeira, vamos afinar e aumentar e melhorar os conteúdos»; «melhora as camadas do município de Porto
  // Santo… disponibiliza no essencial todas as que há»; «queremos isto [geologia do LNEG] para todo o país e já nas ilhas»).
  // IRIG-SIG da DROTe (irig-sig.madeira.gov.pt, QGIS Server, lista em themes.json, lida a 3/12/2026). Todos respondem em
  // EPSG:3857 com CORS a partir de terracruadesign.pt (testado a 3/12, 12h). Regra do Nuno para a DROTe: só para ver no
  // Atlas, nunca para vender; uso comercial só com autorização escrita da DROTe (ortoimagens 2023: CC BY não comercial).
  var IRIG = "https://irig-sig.madeira.gov.pt/ows/pg/qwc_config/";
  var A_IRIG = "DROTe, IRIG-SIG da Região Autónoma da Madeira · só para visualização; uso comercial sujeito a autorização escrita da DROTe";
  var A_ORTO23 = "DROTe · ortoimagens de 2023 (10 cm) · CC BY, uso não comercial";
  var A_DRAM = "Direção Regional do Ambiente e Mar, IRIG-SIG · só para visualização; uso comercial sujeito a autorização escrita";
  var LNEGR = "https://sig.lneg.pt/server/rest/services/";
  var A_LNEG = "LNEG · geoPortal da Energia e Geologia · só para visualização";
  // 3/12/2026, 12h50 (Nuno: «para as ilhas era muito fixe, temos a batimetria»): EMODnet Bathymetry, GeoServer com CORS
  // (testado a partir de terracruadesign.pt): mean_multicolour (só o mar, sem terra) e contours. Dados EMODnet, CC BY 4.0.
  var EMOD = "https://ows.emodnet-bathymetry.eu/wms";
  var A_EMOD = "EMODnet Bathymetry Consortium · EMODnet Digital Bathymetry (DTM) · " + CCBY;
  // 3/12/2026, 16h (Nuno: «a batimetria e tudo o que seja camadas de informação subaquática é interessante. Sejam zonas
  // protegidas ou navios piratas naufragados»; «testa todas as possibilidades»). Todos testados a partir de
  // terracruadesign.pt a 3/12 (CORS e imagem em EPSG:3857):
  // · PSOEM da Madeira (DGRM, ArcGIS webgis.dgrm.mm.gov.pt, pasta PSOEM_RAM): áreas marinhas protegidas, património cultural
  //   subaquático (naufrágios Ruelle e Margaret L. Roberts de 1917, Achadas da Cruz 1909, Baía do Guilherme…), recifes
  //   artificiais (corveta General Pereira d'Eça, Madeirense), cabos, fundeadouros, usos e servidões no mar, isobatimétricas;
  // · PSOEM-Açores (DRPM, GeoServer do SIGMAR, geoportal.mar.azores.gov.pt, 137 camadas): parques arqueológicos
  //   subaquáticos, salvaguarda do património subaquático, navios afundados para mergulho, locais de mergulho, Parque
  //   Marinho, geossítios marinhos, fontes hidrotermais, maërl, morfologia dos fundos, IH (isobatimétricas, baixios, perigos);
  //   licença DRPM: CC BY 4.0 só para uso não comercial;
  // · EMODnet: naufrágios do UK Hydrographic Office (Open Government Licence; 13 na Madeira, 35 nos Açores), corais e
  //   esponjas de profundidade (VME), habitats do fundo (EUSeaMap, só cobre os Açores), densidade de navios.
  var DGRM = "https://webgis.dgrm.mm.gov.pt/arcgis/rest/services/";
  var A_PSOEM = "DGRM e DROTA · Plano de Situação do Ordenamento do Espaço Marítimo (PSOEM), subdivisão da Madeira · só para visualização";
  var SIGMAR = "https://geoportal.mar.azores.gov.pt/geoserver/wms";
  var A_DRPM = "© DRPM/GRA (Direção Regional de Políticas Marítimas, Governo dos Açores) · PSOEM-Açores, geoportal SIGMAR · CC BY 4.0, uso não comercial; uso comercial só com autorização escrita";
  var EMHA = "https://ows.emodnet-humanactivities.eu/wms";
  var A_UKHO = "UK Hydrographic Office, via EMODnet Human Activities · Open Government Licence";
  var A_EMHA = "EMODnet Human Activities · " + CCBY;
  var EMSBH = "https://ows.emodnet-seabedhabitats.eu/geoserver/emodnet_view/wms";
  var A_SBH = "EMODnet Seabed Habitats · " + CCBY;
  function agd(svc, ids) { return DGRM + svc.split("/").map(encodeURIComponent).join("/") + "/MapServer/export?bbox={bbox-epsg-3857}&bboxSR=3857&imageSR=3857&size=256,256&dpi=96&format=png32&transparent=true&f=image" + (ids ? "&layers=show:" + ids : ""); }
  function sg(nomes) { return wms(SIGMAR, nomes.join(",")); }
  var PRAM = "PSOEM_RAM/PSOEM_RAM";
  var HIPSO = "Ilha da Madeira - MDT,Ilha do Porto Santo - MDT,Ilhas Desertas - MDT,Ilhas Selvagens - MDT";
  var SOMB = "Ilha da Madeira - Sombreamento,Ilha do Porto Santo - Sombreamento,Ilhas Desertas - Sombreamento,Ilhas Selvagens - Sombreamento";
  function irig(tema, camadas) { return wms(IRIG + tema, camadas); }
  function ags(svc) { return LNEGR + svc + "/MapServer/export?bbox={bbox-epsg-3857}&bboxSR=3857&imageSR=3857&size=256,256&dpi=96&format=png32&transparent=true&f=image"; }
  var PDM_C = ["funchal", "camaralobos", "machico", "pontadosol", "portomoniz", "portosanto", "santacruz", "santana", "saovicente", "ribeirabrava", "calheta"];
  var RAMcx = [-17.4, 32.3, -16.1, 33.2];
  function wms(base, camada) {
    return base + (base.indexOf("?") < 0 ? "?" : "&") + "service=WMS&version=1.3.0&request=GetMap&layers=" + encodeURIComponent(camada) +
      "&styles=&crs=EPSG:3857&bbox={bbox-epsg-3857}&width=256&height=256&format=image/png&transparent=true";
  }
  var COSA = "https://visualizador-idea.ambiente.azores.gov.pt/postgresql/idea/public/cosa/cgi-bin/qgis_mapserv.fcgi";
  var AEA = "https://bio.discomap.eea.europa.eu/arcgis/rest/services/ProtectedSites/Natura2000Sites/MapServer/export" +
    "?bbox={bbox-epsg-3857}&bboxSR=3857&imageSR=3857&size=256,256&dpi=96&format=png32&transparent=true&f=image";
  // Ilhas: limites [oeste, este, sul, norte] tirados das capacidades WMS dos ortofotomapas de 2024 (5/11/2026).
  var ILHAS = {
    cor: ["Corvo", [-31.175, -31.036, 39.663, 39.732]], flo: ["Flores", [-31.359, -31.019, 39.359, 39.544]],
    fai: ["Faial", [-28.86, -28.572, 38.506, 38.652]], pic: ["Pico", [-28.566, -28.008, 38.33, 38.614]],
    sjo: ["São Jorge", [-28.432, -27.638, 38.427, 38.864]], gra: ["Graciosa", [-28.11, -27.9, 39.002, 39.103]],
    ter: ["Terceira", [-27.442, -26.98, 38.601, 38.83]], smg: ["São Miguel", [-25.863, -25.127, 37.697, 37.915]],
    sma: ["Santa Maria", [-25.202, -24.996, 36.912, 37.039]]
  };
  function cx4(b) { return [b[0], b[2], b[1], b[3]]; }
  function wmsF(base, camada, fmt) { return wms(base, camada).replace("format=image/png", "format=" + encodeURIComponent(fmt)); }
  var A_ORTO24 = "© SRAAC/GRA · ortofotomapas de 2024 · " + CCBY;
  var A_ORTOV = "© SRAAC/GRA · ortofotomapas de 2004 a 2008 · " + CCBY;
  var ORTO24 = Object.keys(ILHAS).map(function (k) { return { url: wmsF(RELE + "ambiente.azores.gov.pt/qgisserver/" + k + "/orto2024/qgis_mapserv.fcgi", "ortofotomapa_2024_" + k, "image/webp"), cx: cx4(ILHAS[k][1]) }; });
  var ORTOV = [["smg", "ortofoto_2004_smg"], ["sma", "ortofoto_2005_sma"], ["pic", "ortofoto_2007_pic"], ["ter", "ortofoto_2004_ter"], ["fai", "ortofoto_2004_fai"],
    ["cor", "ortofoto_2008_cor"], ["flo", "ortoimagem_2004_flo"], ["gra", "ortofoto_2007_gra"], ["sjo", "ortofoto_2004_sjo"]].map(function (a) {
    return { url: wmsF(RELE + "wssig4.azores.gov.pt/geoserver/" + a[1] + "/wms", a[1], "image/jpeg"), cx: cx4(ILHAS[a[0]][1]) }; });
  var IDEA = "https://visualizador-idea.ambiente.azores.gov.pt/postgresql/idea/public/";
  function plano(srv, camada, b) { return { url: wms(IDEA + srv + "/cgi-bin/qgis_mapserv.fcgi", camada), cx: cx4(b) }; }
  var POOC = [plano("pooc_cor", "planta_sintese", [-31.204, -30.997, 39.651, 39.748]), plano("pooc_flo", "planta_sintese_pooc_ps", [-31.415, -30.991, 39.35, 39.548]),
    plano("pooc_fai", "pooc_fai_ps", [-28.872, -28.56, 38.508, 38.655]), plano("pooc_pic", "pooc_pic_ps", [-28.57, -28.003, 38.316, 38.633]),
    plano("pooc_sjo", "pooc_sjo_ps", [-28.357, -27.721, 38.494, 38.797]), plano("pooc_gra", "pooc_gra_ps", [-28.137, -27.872, 38.995, 39.11])];
  var POBHL = [plano("pobhl_flo", "Planta de Síntese", [-31.406, -30.969, 39.35, 39.541]), plano("pobhl_pic", "Plano de Ordenamento das Bacias Hidrográficas (POBHLP)", [-28.562, -28.014, 38.352, 38.592]),
    plano("pobhl_smg", "pobhl_smg", [-26.116, -24.87, 37.528, 38.081])];
  var POPPVIP = [plano("poppvip", "plantasintese1alt_poppvip", [-28.561, -28.014, 38.323, 38.622])];
  var REG = {
    acores: { nome: t("Açores · camadas regionais", "Azores · regional layers"), cx: [-31.6, 36.8, -24.8, 39.95] },
    madeira: { nome: t("Madeira e Porto Santo · camadas regionais", "Madeira and Porto Santo · regional layers"), cx: [-17.4, 32.3, -16.1, 33.2] }
  };
  var CAT = [
    { reg: "acores", sub: t("Açores · ortofotomapas", "Azores · orthophotos"), itens: [
      { id: "ilh-az-orto24", nome: t("Ortofotomapas de 2024 (9 ilhas)", "Orthophotos 2024 (9 islands)"), partes: ORTO24, op: 1, min: 9, at: A_ORTO24, fundo: 1 },
      { id: "ilh-az-ortov", nome: t("Ortofotomapas de 2004 a 2008 (histórico)", "Orthophotos 2004–2008 (historical)"), partes: ORTOV, op: 1, min: 9, at: A_ORTOV, fundo: 1 }
    ] },
    { reg: "acores", sub: t("Açores · planos especiais", "Azores · special plans"), itens: [
      { id: "ilh-az-pooc", nome: t("POOC · orla costeira, planta de síntese (6 ilhas)", "POOC · coastal plans, summary map (6 islands)"), partes: POOC, op: 0.75, min: 10, at: A_SRAAC },
      { id: "ilh-az-pobhl", nome: t("POBHL · bacias das lagoas (Flores, Pico, São Miguel)", "POBHL · lake basins (Flores, Pico, São Miguel)"), partes: POBHL, op: 0.75, min: 10, at: A_SRAAC },
      { id: "ilh-az-poppvip", nome: t("POPPVIP · Paisagem da Cultura da Vinha do Pico", "POPPVIP · Pico Vineyard Culture Landscape"), partes: POPPVIP, op: 0.75, min: 10, at: A_SRAAC }
    ] },
    { reg: "acores", sub: t("Açores · relevo e ocupação", "Azores · relief and land cover"), itens: [
      { id: "ilh-az-relevo", nome: t("Relevo sombreado 1:1000 (9 ilhas)", "Hillshade 1:1,000 (9 islands)"), url: wms(RELE + "wssig4.azores.gov.pt/geoserver/relevo/wms", "azo"), op: 0.75, min: 8, at: A_RELEVO },
      { id: "ilh-az-cosa18", nome: t("Ocupação do solo COS.A 2018 (nível 1)", "Land cover COS.A 2018 (level 1)"), url: wms(COSA, "cosa2018_n1"), op: 0.6, min: 9, at: A_SRAAC },
      { id: "ilh-az-cosa07", nome: t("Ocupação do solo COS.A 2007", "Land cover COS.A 2007"), url: wms(COSA, "cosa_2007"), op: 0.6, min: 9, at: A_SRAAC }
    ] },
    { reg: "acores", sub: t("Açores · conservação da natureza", "Azores · nature conservation"), itens: [
      { id: "ilh-az-n2000", nome: t("Rede Natura 2000 (ZEC e ZPE)", "Natura 2000 (SAC and SPA)"), url: wms(RELE + "wssig3.azores.gov.pt/geoserver/ps/wms", "PS.ProtectedSitesNatura2000"), op: 0.7, min: 7, at: A_SRAAC },
      { id: "ilh-az-ap", nome: t("Áreas protegidas (parques naturais de ilha)", "Protected areas (island natural parks)"), url: wms(RELE + "wssig3.azores.gov.pt/geoserver/ps/wms", "PS.ProtectedSitesNatureConservation"), op: 0.7, min: 7, at: A_SRAAC },
      { id: "ilh-az-sitios", nome: t("Sítios protegidos (todas as figuras)", "Protected sites (all designations)"), url: wms(RELE + "wssig3.azores.gov.pt/geoserver/ps/wms", "PS.ProtectedSites"), op: 0.7, min: 7, at: A_SRAAC },
      { id: "ilh-az-biosfera", nome: t("Reservas da Biosfera", "Biosphere reserves"), url: wms(RELE + "wssig3.azores.gov.pt/geoserver/ps/wms", "PS.ProtectedSitesBiosphereReserve"), op: 0.6, min: 7, at: A_SRAAC },
      { id: "ilh-az-hab", nome: t("Habitats da Directiva (relatório 2013-2018)", "Habitats Directive (2013-2018 report)"), url: wms(RELE + "wssig3.azores.gov.pt/geoserver/hbd/wms", "HBD.HabitatDistribution_2013_2018"), op: 0.7, min: 8, at: A_SRAAC },
      { id: "ilh-az-biotopos", nome: t("Biótopos Corine", "Corine biotopes"), url: wms(RELE + "wssig3.azores.gov.pt/geoserver/hb/wms", "HB.Habitat"), op: 0.6, min: 8, at: A_SRAAC }
    ] },
    { reg: "acores", sub: t("Açores · água e riscos", "Azores · water and hazards"), itens: [
      { id: "ilh-az-inund", nome: t("Zonas com risco de inundação (PGRIA)", "Flood risk zones (PGRIA)"), url: wms(RELE + "wssig3.azores.gov.pt/geoserver/nz/wms", "NZ.RiskZone"), op: 0.7, min: 8, at: A_SRAAC },
      { id: "ilh-az-capt", nome: t("Zonas de protecção às captações de água", "Drinking water protection zones"), url: wms(RELE + "wssig3.azores.gov.pt/geoserver/am/wms", "AM.DrinkingWaterProtectionArea"), op: 0.7, min: 8, at: A_SRAAC },
      { id: "ilh-az-nitr", nome: t("Zonas vulneráveis a nitratos", "Nitrate vulnerable zones"), url: wms(RELE + "wssig3.azores.gov.pt/geoserver/am/wms", "AM.NitrateVulnerableZone"), op: 0.6, min: 7, at: A_SRAAC }
    ] },
    { reg: "madeira", sub: t("Madeira e Porto Santo", "Madeira and Porto Santo"), itens: [
      { id: "ilh-md-cosram", nome: t("Ocupação do solo COSRAM 2018", "Land cover COSRAM 2018"), url: wms("https://geoservices.madeira.gov.pt/geoserver/LC_COSRAM_2018/wms", "LC.LandCoverSurfaces"), op: 0.6, min: 9, at: A_DROTE },
      { id: "ilh-md-n2000", nome: t("Rede Natura 2000 (Agência Europeia do Ambiente)", "Natura 2000 (European Environment Agency)"), url: AEA, op: 0.7, min: 7, at: A_AEA },
      // 26/11/2026 (Nuno: «temos tudo o que é possível da Madeira, Porto Santo?»): cópia própria das camadas vectoriais da DROTe
      // (fluxo dados-madeira, R2 pmtiles/madeira/). Condições nos serviços: «NONE» (sem restrições indicadas).
      { id: "ilh-md-rib", nome: t("Ribeiras", "Streams"), pmt: ["md-Ribeiras"], g: "line", cor: "#2f7fc1", min: 8, at: A_DROTE_C },
      { id: "ilh-md-bac", nome: t("Bacias hidrográficas (Madeira 2024 e Porto Santo)", "River basins (Madeira 2024 and Porto Santo)"), pmt: ["md-BaciasHidrograficas_Madeira_2024", "md-BaciasHidrograficas_PortoSanto"], g: "fill", cor: "#3a8fd0", min: 8, at: A_DROTE_C },
      { id: "ilh-md-sub", nome: t("Massas de água subterrânea", "Groundwater bodies"), pmt: ["md-PTMDMC_MacicoCentral", "md-PTMDPS_PaulSerra", "md-PTMDC_Canical", "md-PTMDPS_PortoSanto"], g: "fill", cor: "#7a5fb0", min: 8, at: A_DROTE_C },
      { id: "ilh-md-msup", nome: t("Massas de água superficiais e costeiras", "Surface and coastal water bodies"), pmt: ["md-AguasSuperficiaisTerrestres", "md-AguasSuperficiaisCosteiras"], g: "fill", cor: "#1f9fa8", min: 8, at: A_DROTE_C },
      { id: "ilh-md-est", nome: t("Estações udométricas, meteorológicas, hidrométricas e de águas subterrâneas", "Rain, weather, river and groundwater stations"), pmt: ["md-EStacoesUdometricas_ARM", "md-EstacoesMeteorologicas_LREC", "md-RedeHidrometrica_ARM", "md-RedeHidrometrica_LREC", "md-MonitorizacaoAguasSubterraneas"], g: "circle", cor: "#0d5c91", min: 9, at: A_DROTE_C },
      { id: "ilh-md-via", nome: t("Rede viária regional", "Regional road network"), pmt: ["md-TN_RedeVi_riaAMRAM"], g: "line", cor: "#8a6d3b", min: 10, at: A_DROTE_C },
      { id: "ilh-md-ap", nome: t("Áreas protegidas (DROTe)", "Protected areas (DROTe)"), pmt: ["md-PS_AreasProtegidas"], g: "fill", cor: "#3f8f3f", min: 8, at: A_DROTE_C }
    ] },
    // 3/12/2026: camadas do IRIG-SIG (ver o comentário de A_IRIG). Só visualização.
    { reg: "madeira", sub: t("Madeira · imagem", "Madeira · imagery"), itens: [
      { id: "ilh-md-orto23", nome: t("Ortoimagens 2023 · 10 cm (Madeira, Porto Santo, Desertas)", "Orthoimagery 2023 · 10 cm"), url: irig("DIR_orto_mosaico", "madeira_p1,madeira_p2,madeira_p3,madeira_p4,portosanto,desertas"), op: 1, min: 9, at: A_ORTO23, fundo: 1 },
      { id: "ilh-md-sat26", nome: t("Imagem de satélite 2026", "Satellite image 2026"), url: irig("FIS_Imagem_Satelite", "Madeira26,Porto Santo26,Desertas26,Selvagem Pequena26"), op: 1, min: 8, at: A_IRIG, fundo: 1 }
    ] },
    { reg: "madeira", sub: t("Madeira · ordenamento", "Madeira · planning"), itens: [
      { id: "ilh-md-crus", nome: t("PDM · ordenamento dos 11 concelhos (Carta do Regime do Uso do Solo)", "Municipal plans · land-use regime, 11 municipalities"),
        url: irig("ORD_CRUS", "Solo Urbano,Solo Rústico,Ordenamento Câmara de Lobos,Plano de Urbanização Funchal,Plano de Pormenor,Ordenamento Funchal,Ordenamento Machico,Plano de Urbanização Ponta do Sol,Ordenamento Ponta do Sol,Ordenamento Porto Moniz,Ordenamento Porto Santo,Solo Urbano Ribeira Brava,Solo Rústico Ribeira Brava,Plano de Urbanização Santa Cruz,Ordenamento Santa Cruz,Ordenamento Santana,Ordenamento São Vicente"),
        op: 0.65, min: 10, at: A_IRIG + " · indicativo: faz fé o PDM publicado" },
      { id: "ilh-md-uopg", nome: t("PDM · perímetros urbanos e UOPG", "Municipal plans · urban perimeters and planning units"),
        partes: PDM_C.filter(function (c) { return c !== "calheta" && c !== "ribeirabrava"; }).map(function (c) { return { url: irig("pdm_ord_" + c, "Perímetro Urbano"), cx: RAMcx }; }), op: 0.8, min: 11, at: A_IRIG },
      { id: "ilh-md-pocmad", nome: t("POCMAD · orla costeira (modelo territorial)", "POCMAD · coastal programme"), url: irig("ORD_POCMAD_DRAM", "Modelo Territorial"), op: 0.7, min: 10, at: A_DRAM },
      { id: "ilh-md-protram", nome: t("PROTRAM · sistema de povoamento", "PROTRAM · settlement system"), url: irig("ORD_PROTRAM", "Sistema de Povoamento"), op: 0.6, min: 9, at: A_IRIG },
      { id: "ilh-md-pgri", nome: t("Inundações ribeirinhas e costeiras (PGRI 2022–2027)", "River and coastal flooding (PGRI 2022–2027)"), url: irig("ORD_PGRI", "Inundações Ribeirinhas,Inundações Costeiras"), op: 0.7, min: 10, at: A_DRAM }
    ] },
    { reg: "madeira", sub: t("Madeira · relevo, solo e geologia", "Madeira · relief, soil and geology"), itens: [
      // 12h50 (Nuno: «o MDT é para ter logo os estilos, os hipsométricos»): o 5 m cinzento dá lugar ao Mapa Hipsométrico da RAM
      // (TEM_Hipsometria_RAM), com cores e relevo sombreado próprios da DROTe.
      // o MDT hipsométrico em si fica no painel «Madeira · relevo e ordenamento» (nt1202), para não aparecer duas vezes.
      { id: "ilh-md-somb", nome: t("Relevo sombreado (DROTe)", "Hillshade (DROTe)"), url: irig("TEM_Hipsometria_RAM", SOMB), op: 0.45, min: 8, at: A_IRIG, semLeg: 1 },
      { id: "ilh-md-curvas", nome: t("Curvas de nível (cartografia 1:5000, a partir do zoom 16)", "Contour lines (1:5,000 mapping, from zoom 16)"), url: irig("DIR_cartografia_topografica_Nd2", "curva_de_nivel"), op: 1, min: 16, at: A_IRIG, semLeg: 1 },
      { id: "ilh-md-cotas", nome: t("Pontos cotados", "Spot heights"), url: irig("DIR_cartografia_topografica_Nd2", "ponto_cotado"), op: 1, min: 14, at: A_IRIG },
      { id: "ilh-md-solos", nome: t("Carta de solos (Madeira 1:50 000, Porto Santo 1:25 000)", "Soil map (Madeira 1:50,000, Porto Santo 1:25,000)"), url: irig("TEM_CartaSolos_Ram", "Carta_dos_Solos"), op: 0.65, min: 9, at: A_IRIG },
      { id: "ilh-md-geolneg", nome: t("Carta geológica do arquipélago (LNEG)", "Geological map of the archipelago (LNEG)"), url: ags("CGMadeira"), op: 0.65, min: 8, at: A_LNEG },
      { id: "ilh-md-geops", nome: t("Carta geológica do Porto Santo (1996)", "Geological map of Porto Santo (1996)"), url: irig("HIST_CartaGeologica_PXO", "Carta Geológica do Porto Santo"), op: 0.7, min: 10, at: A_IRIG },
      { id: "ilh-md-cos23", nome: t("Ocupação do solo 2023 (COSRAM, por inteligência artificial)", "Land cover 2023 (COSRAM, AI)"), url: irig("DIR_COSRAM_AI", "Madeira,Porto Santo,Desertas"), op: 0.6, min: 10, at: A_IRIG }
    ] },
    { reg: "madeira", sub: t("Madeira · água, natureza e redes", "Madeira · water, nature and networks"), itens: [
      { id: "ilh-md-hidro2", nome: t("Linhas de água, nascentes e quedas de água (cartografia de pormenor)", "Watercourses, springs and waterfalls (detailed mapping)"), url: irig("DRE_Hidrografia", "Curso_Agua_Nd2,Nascente_Nd2,Queda_de_Agua_Nd2,Agua_Lentica_Nd2"), op: 0.9, min: 11, at: A_IRIG },
      { id: "ilh-md-bios", nome: t("Reservas da Biosfera (Santana e Porto Santo)", "Biosphere reserves (Santana and Porto Santo)"), partes: [{ url: irig("TEM_biosferasantana", "biosfera_santana"), cx: RAMcx }, { url: irig("TEM_biosferaportosanto", "Biosfera do Porto Santo"), cx: RAMcx }], op: 0.5, min: 8, at: A_IRIG },
      { id: "ilh-md-monum", nome: t("Monumentos naturais", "Natural monuments"), url: irig("TEM_Areas_Classificadas", "Rede de Monumentos Naturais"), op: 0.8, min: 9, at: A_IRIG },
      { id: "ilh-md-edif", nome: t("Edifícios (2024)", "Buildings (2024)"), url: irig("TEM_EdificiosNd1_ValorUtilizacao_2024", "EdifíciosNd1_ValorUtilização"), op: 0.8, min: 14, at: A_IRIG },
      { id: "ilh-md-eletr", nome: t("Rede eléctrica (linhas de tensão)", "Power lines"), url: irig("TEM_Eletricidade", "Linhas de Tensão (Nd1)"), op: 0.9, min: 11, at: A_IRIG },
      { id: "ilh-md-transp", nome: t("Portos, cais e teleféricos (cartografia de pormenor)", "Ports, piers and cable cars (detailed mapping)"), url: irig("DIR_cartografia_topografica_Nd2", "area_infra_trans_via_navegavel,infra_trans_via_navegavel,area_infra_trans_cabo,seg_via_cabo"), op: 0.9, min: 12, at: A_IRIG },
      { id: "ilh-md-tel", nome: t("Telecomunicações (antenas e elementos associados)", "Telecommunications"), url: irig("TEM_Telecomunicacoes", "Elementos Associados às Telecomunicações (Nd1)"), op: 0.9, min: 12, at: A_IRIG },
      { id: "ilh-md-geod", nome: t("Rede geodésica (vértices)", "Geodetic network (survey points)"), url: irig("DIR_redegeodesica", "Rede Geodésica"), op: 1, min: 11, at: A_IRIG },
      { id: "ilh-md-cad", nome: t("Cadastro predial (a partir do zoom 17)", "Land registry parcels (from zoom 17)"), url: irig("DIR_cadastro", "CP.Prédios"), op: 0.9, min: 17, at: A_IRIG + " · indicativo, não substitui a certidão" },
      { id: "ilh-md-freg", nome: t("Concelhos e freguesias", "Municipalities and parishes"), url: irig("DIR_baram", "Concelhos,Freguesias"), op: 0.9, min: 8, at: A_IRIG }
    ] },
    { reg: "madeira", sub: t("Madeira · mar", "Madeira · sea"), itens: [
      { id: "ilh-md-bat", nome: t("Batimetria · profundidade do mar (EMODnet)", "Bathymetry · sea depth (EMODnet)"), url: wms(EMOD, "emodnet:mean_multicolour"), op: 0.85, min: 6, at: A_EMOD },
      { id: "ilh-md-batc", nome: t("Curvas batimétricas (EMODnet)", "Depth contours (EMODnet)"), url: wms(EMOD, "emodnet:contours"), op: 0.9, min: 7, at: A_EMOD, semLeg: 1 },
      { id: "ilh-md-isob", nome: t("Curvas isobatimétricas (PSOEM)", "Isobaths (PSOEM)"), url: agd(PRAM, "28"), op: 0.9, min: 8, at: A_PSOEM, semLeg: 1 },
      { id: "ilh-md-amp", nome: t("Áreas marinhas protegidas (existentes e propostas)", "Marine protected areas (existing and proposed)"), url: agd(PRAM, "23,24"), op: 0.55, min: 7, at: A_PSOEM },
      { id: "ilh-md-cet", nome: t("Sítio de cetáceos da Madeira (Rede Natura, mar)", "Madeira cetacean site (Natura 2000, sea)"), url: agd("PSOEM_RAM/Geoportal_RAM_atualização", "11,12"), op: 0.35, min: 6, at: A_PSOEM },
      { id: "ilh-md-pcs", nome: t("Património cultural subaquático e naufrágios", "Underwater cultural heritage and shipwrecks"), url: agd(PRAM, "19"), op: 0.9, min: 9, at: A_PSOEM + " · DGPC" },
      { id: "ilh-md-recif", nome: t("Recifes artificiais e navios afundados", "Artificial reefs and scuttled ships"), url: agd(PRAM, "8"), op: 0.9, min: 9, at: A_PSOEM + " · Direção Regional de Pescas" },
      { id: "ilh-md-wrk", nome: t("Naufrágios registados (UK Hydrographic Office)", "Charted wrecks (UK Hydrographic Office)"), url: wms(EMHA, "wwshipwrecks"), op: 1, min: 7, at: A_UKHO },
      { id: "ilh-md-vme", nome: t("Corais e esponjas de profundidade (ecossistemas marinhos vulneráveis)", "Deep-sea corals and sponges (vulnerable marine ecosystems)"), url: wms(EMSBH, "potential_vmes_poly_2025,potential_vmes_points_2025"), op: 0.7, min: 6, at: A_SBH },
      { id: "ilh-md-cabos", nome: t("Cabos e ductos submarinos, com área de protecção", "Submarine cables and pipelines, with protection zone"), url: agd(PRAM, "4,5,22"), op: 0.9, min: 7, at: A_PSOEM },
      { id: "ilh-md-fund", nome: t("Fundeadouros e áreas de pilotagem", "Anchorages and pilotage areas"), url: agd(PRAM, "20,21,26"), op: 0.7, min: 9, at: A_PSOEM },
      { id: "ilh-md-usos", nome: t("Usos do mar: emissários, dragados, inertes e aquicultura", "Sea uses: outfalls, dredging, aggregates and aquaculture"), url: agd(PRAM, "1,2,3,6,7"), op: 0.8, min: 9, at: A_PSOEM },
      { id: "ilh-md-pot", nome: t("Usos potenciais: energia renovável e aquicultura", "Potential uses: offshore renewables and aquaculture"), url: agd(PRAM, "10,11"), op: 0.6, min: 8, at: A_PSOEM },
      { id: "ilh-md-serv", nome: t("Servidões no mar: exercícios militares, aeronáutica e aproximação portuária", "Sea easements: military exercises, aviation and port approaches"), url: agd(PRAM, "14,16,17,18"), op: 0.5, min: 8, at: A_PSOEM },
      { id: "ilh-md-dpm", nome: t("Domínio público marítimo: preia-mar, arribas e núcleos tradicionais", "Maritime public domain: high-water line, cliffs, traditional settlements"), url: irig("TEM_DPM_DRAM", "Linha máxima de preia-mar de águas vivas equinociais (lmpmave),Arribas Alcantiladas,Núcleos Urbanos Consolidados Tradicionalmente Existentes  (NUCTE)"), op: 0.85, min: 12, at: A_DRAM },
      { id: "ilh-md-navios", nome: t("Densidade de navios (média anual)", "Vessel density (annual average)"), url: wms(EMHA, "vesseldensity_allavg"), op: 0.6, min: 5, at: A_EMHA }
    ] },
    { reg: "acores", sub: t("Açores · geologia e mar", "Azores · geology and sea"), itens: [
      { id: "ilh-az-bat", nome: t("Batimetria · profundidade do mar (EMODnet)", "Bathymetry · sea depth (EMODnet)"), url: wms(EMOD, "emodnet:mean_multicolour"), op: 0.85, min: 6, at: A_EMOD },
      { id: "ilh-az-batc", nome: t("Curvas batimétricas (EMODnet)", "Depth contours (EMODnet)"), url: wms(EMOD, "emodnet:contours"), op: 0.9, min: 7, at: A_EMOD, semLeg: 1 },
      { id: "ilh-az-geolneg", nome: t("Carta geológica do arquipélago (LNEG)", "Geological map of the archipelago (LNEG)"), url: ags("CGAcores"), op: 0.65, min: 8, at: A_LNEG }
    ] },
    { reg: "acores", sub: t("Açores · mar e património subaquático", "Azores · sea and underwater heritage"), itens: [
      { id: "ilh-az-pas", nome: t("Parques arqueológicos subaquáticos", "Underwater archaeological parks"), url: sg(["PSOEM_A_V1_Condicionantes:psoem_a_v1_0_parques_arqueologicos_subaquaticos_dram_drc"]), op: 0.8, min: 8, at: A_DRPM + " · Direção Regional da Cultura" },
      { id: "ilh-az-pcs", nome: t("Salvaguarda do património cultural subaquático (naufrágios)", "Underwater cultural heritage safeguard areas (shipwrecks)"), url: sg(["PSOEM_A_V1_Condicionantes:psoem_a_v1_0_areas_salvaguarda_patrimonio_cultural_subaquatico_"]), op: 0.8, min: 9, at: A_DRPM },
      { id: "ilh-az-afund", nome: t("Navios afundados para mergulho e locais propostos", "Ships scuttled for diving and proposed sites"), url: sg(["PSOEM_A_V1_Uso_Privativo:psoem_a_v1_0_localizacao_afundamentos_controlados_navios_faial_", "PSOEM_A_V1_Uso_Privativo:psoem_a_v1_0_situacao_potencial_afundamentos_navios_dram"]), op: 1, min: 8, at: A_DRPM },
      { id: "ilh-az-wrk", nome: t("Naufrágios registados (UK Hydrographic Office)", "Charted wrecks (UK Hydrographic Office)"), url: wms(EMHA, "wwshipwrecks"), op: 1, min: 7, at: A_UKHO },
      { id: "ilh-az-merg", nome: t("Locais de mergulho", "Dive sites"), url: sg(["PSOEM_A_V1_Uso_Comum:psoem_a_v1_0_locais_indicativos_mergulho_locaqua_art_ata_betten"]), op: 1, min: 8, at: A_DRPM },
      { id: "ilh-az-pma", nome: t("Parque Marinho dos Açores", "Azores Marine Park"), url: sg(["PSOEM_A_V1_Condicionantes:psoem_a_v1_0_parque_marinho_acores_dram"]), op: 0.5, min: 5, at: A_DRPM },
      { id: "ilh-az-meros", nome: t("Reserva voluntária do Caneiro dos Meros", "Caneiro dos Meros voluntary reserve"), url: sg(["PSOEM_A_V1_Condicionantes:psoem_a_v1_0_reserva_voluntaria_caneiro_meros_dram"]), op: 0.7, min: 9, at: A_DRPM },
      { id: "ilh-az-geomar", nome: t("Geossítios marinhos (Geoparque Açores)", "Marine geosites (Azores Geopark)"), url: sg(["PSOEM_A_V1_Condicionantes:psoem_a_v1_0_geossitios_marinhos_acores_geoparqueacores"]), op: 0.8, min: 7, at: A_DRPM },
      { id: "ilh-az-hidrot", nome: t("Fontes hidrotermais, maërl e paleoparque de Santa Maria", "Hydrothermal vents, maërl and Santa Maria palaeopark"), url: sg(["PSOEM_A_V1_Condicionantes:psoem_a_v1_0_areas_salvaguarda_fontes_hidrotermais_baixa_profun", "PSOEM_A_V1_Condicionantes:psoem_a_v1_0_areas_salvaguarda_ocorrencias_maerl_200m_dram", "PSOEM_A_V1_Condicionantes:psoem_a_v1_0_areas_salvaguarda_paleoparque_sma_dram"]), op: 0.8, min: 8, at: A_DRPM },
      { id: "ilh-az-morf", nome: t("Morfologia dos fundos (9 ilhas)", "Seabed morphology (9 islands)"), url: sg(["PSOEM_A_raster:PSOEM_A_v1_0_Morfologia_Fundos_Corvo","PSOEM_A_raster:PSOEM_A_v1_0_Morfologia_Fundos_Faial","PSOEM_A_raster:PSOEM_A_v1_0_Morfologia_Fundos_Flores","PSOEM_A_raster:PSOEM_A_v1_0_Morfologia_Fundos_Graciosa","PSOEM_A_raster:PSOEM_A_v1_0_Morfologia_Fundos_Pico","PSOEM_A_raster:PSOEM_A_v1_0_Morfologia_Fundos_SantaMaria","PSOEM_A_raster:PSOEM_A_v1_0_Morfologia_Fundos_SaoJorge","PSOEM_A_raster:PSOEM_A_v1_0_Morfologia_Fundos_SaoMiguel","PSOEM_A_raster:PSOEM_A_v1_0_Morfologia_Fundos_Terceira"]), op: 0.85, min: 8, at: A_DRPM },
      { id: "ilh-az-sed", nome: t("Espessura de sedimentos (Faial, Pico, São Miguel)", "Sediment thickness (Faial, Pico, São Miguel)"), url: sg(["PSOEM_A_V1_Caracterizacao:psoem_a_v1_0_espessura_sedimentos_faial_gemas2006_ptra08", "PSOEM_A_V1_Caracterizacao:psoem_a_v1_0_espessura_sedimentos_pico_gemas2003_ptra08", "PSOEM_A_V1_Caracterizacao:psoem_a_v1_0_espessura_sedimentos_saomiguel_gemas2006"]), op: 0.75, min: 9, at: A_DRPM },
      { id: "ilh-az-habf", nome: t("Habitats do fundo do mar (EUSeaMap)", "Seabed habitats (EUSeaMap)"), url: wms(EMSBH, "eusm2025_msfd_full"), op: 0.6, min: 6, at: A_SBH },
      { id: "ilh-az-vme", nome: t("Corais e esponjas de profundidade (ecossistemas marinhos vulneráveis)", "Deep-sea corals and sponges (vulnerable marine ecosystems)"), url: wms(EMSBH, "potential_vmes_poly_2025,potential_vmes_points_2025"), op: 0.7, min: 5, at: A_SBH },
      { id: "ilh-az-isob", nome: t("Isobatimétricas (Instituto Hidrográfico)", "Isobaths (Hydrographic Institute)"), url: sg(["PSOEM_A_V1_Caracterizacao:psoem_a_v1_0_isobatimetria_cn_pt4_depcnt_ih"]), op: 0.9, min: 8, at: A_DRPM + " · Instituto Hidrográfico", semLeg: 1 },
      { id: "ilh-az-perig", nome: t("Baixios e perigos à navegação", "Shoals and navigation hazards"), url: sg(["PSOEM_A_V1_Condicionantes:psoem_a_v1_0_baixios_dram_ih", "PSOEM_A_V1_Condicionantes:psoem_a_v1_0_perigos_navegacao_ih"]), op: 1, min: 8, at: A_DRPM + " · Instituto Hidrográfico" },
      { id: "ilh-az-cabos", nome: t("Protecção de cabos submarinos", "Submarine cable protection"), url: sg(["PSOEM_A_V1_Condicionantes:psoem_a_v1_0_areas_protecao_cabos_submarinos_cartas_nauticas_ed"]), op: 0.7, min: 8, at: A_DRPM },
      { id: "ilh-az-cet", nome: t("Cetáceos: zonas de observação e vigias da baleia", "Cetaceans: whale-watching zones and lookouts"), url: sg(["PSOEM_A_V1_Uso_Comum:PSOEM_A_v1_1_Zonas_Observacao_Cetaceos_adpPortaria5_2004", "PSOEM_A_V1_Caracterizacao:psoem_a_v1_0_localizacao_vigias_baleias_potraa"]), op: 0.45, min: 7, at: A_DRPM },
      { id: "ilh-az-aves", nome: t("Aves marinhas (IBA) e áreas marinhas ecológica ou biologicamente significativas (EBSA)", "Marine IBAs and EBSAs"), url: sg(["PSOEM_A_V1_Caracterizacao:psoem_a_v1_0_ibas_marinhas_azores_ramirez", "PSOEM_A_V1_Caracterizacao:psoem_a_v1_0_ne_ebsa_pt_cbd"]), op: 0.4, min: 5, at: A_DRPM },
      { id: "ilh-az-farois", nome: t("Faróis e farolins", "Lighthouses and beacons"), url: sg(["PSOEM_A_V1_Condicionantes:psoem_a_v1_0_localizacao_farois_farolins_adpih_dram"]), op: 1, min: 8, at: A_DRPM },
      { id: "ilh-az-surf", nome: t("Surf, SUP e windsurf", "Surf, SUP and windsurf"), url: sg(["PSOEM_A_V1_Uso_Comum:psoem_a_v1_0_locais_pratica_surf_sup_windsurf_ata"]), op: 1, min: 9, at: A_DRPM },
      { id: "ilh-az-navios", nome: t("Densidade de navios (média anual)", "Vessel density (annual average)"), url: wms(EMHA, "vesseldensity_allavg"), op: 0.6, min: 5, at: A_EMHA }
    ] }
  ];
  // 3/12/2026, 16h48 (Nuno: «não feche os grupos, isto é transversal para todas as visualizações, organiza a informação.
  // Organiza em categorias, subcategorias e obviamente não deve ficar tudo ligado a priori. Essas camadas estão disponíveis
  // para qualquer utilizador do Intelligence, algumas do Explorer… E é configurado o município, o perfil do município com os
  // que fazem sentido»). Os itens continuam definidos acima; aqui só se arrumam: região › categoria › subcategoria.
  // Nada liga sozinho (só o que a própria pessoa deixou ligado). Explorer: vê tudo o que existe, mas as camadas técnicas
  // (ordenamento, água, solo, cadastro, usos do mar…) aparecem trancadas com a etiqueta «Intelligence», como no mundo-camadas.
  // Num município (IPR_ENTIDADE com nome «Município…»/«Câmara Municipal…»), as camadas úteis à Câmara sobem para a primeira
  // categoria «Para o município» (o Bernardo revê esta lista a 4/12).
  var ORDEM = {
    madeira: [
      [t("Imagem e limites", "Imagery and boundaries"), [[t("Imagem", "Imagery"), ["orto23", "sat26"]], [t("Limites administrativos", "Administrative boundaries"), ["freg"]]]],
      [t("Relevo, geologia e solo", "Relief, geology and soil"), [[t("Relevo", "Relief"), ["somb", "curvas", "cotas"]], [t("Geologia", "Geology"), ["geolneg", "geops"]], [t("Solo e ocupação", "Soil and land cover"), ["solos", "cos23", "cosram"]]]],
      [t("Ordenamento e propriedade", "Planning and property"), [[t("Planos", "Plans"), ["crus", "uopg", "pocmad", "protram"]], [t("Riscos", "Hazards"), ["pgri"]], [t("Propriedade e topografia", "Property and survey"), ["cad", "geod"]]]],
      [t("Água", "Water"), [[t("Rede hidrográfica", "River network"), ["rib", "hidro2", "bac"]], [t("Massas de água e monitorização", "Water bodies and monitoring"), ["sub", "msup", "est"]]]],
      [t("Natureza", "Nature"), [[t("Áreas classificadas", "Protected areas"), ["ap", "n2000", "bios", "monum"]]]],
      [t("Infra-estruturas", "Infrastructure"), [[t("Transportes", "Transport"), ["via", "transp"]], [t("Edifícios e redes", "Buildings and networks"), ["edif", "eletr", "tel"]]]],
      [t("Mar", "Sea"), [[t("Fundo do mar", "Seabed"), ["bat", "batc", "isob", "vme"]], [t("Protecção marinha", "Marine protection"), ["amp", "cet"]], [t("Património subaquático e naufrágios", "Underwater heritage and wrecks"), ["pcs", "recif", "wrk"]], [t("Usos e servidões", "Uses and easements"), ["cabos", "fund", "usos", "pot", "serv", "dpm", "navios"]]]]
    ],
    acores: [
      [t("Imagem", "Imagery"), [[t("Ortofotomapas", "Orthophotos"), ["orto24", "ortov"]]]],
      [t("Relevo, geologia e solo", "Relief, geology and soil"), [[t("Geologia", "Geology"), ["geolneg"]], [t("Ocupação do solo", "Land cover"), ["cosa07"]]]],
      [t("Ordenamento", "Planning"), [[t("Planos especiais", "Special plans"), ["pooc", "pobhl", "poppvip"]], [t("Riscos", "Hazards"), ["inund"]]]],
      [t("Água", "Water"), [[t("Protecção da água", "Water protection"), ["nitr"]]]],
      [t("Natureza", "Nature"), [[t("Áreas classificadas", "Protected areas"), ["n2000", "ap", "biosfera"]], [t("Habitats", "Habitats"), ["hab", "biotopos"]]]],
      [t("Mar", "Sea"), [[t("Fundo do mar", "Seabed"), ["bat", "batc", "isob", "morf", "sed", "habf", "vme", "perig"]], [t("Protecção e biodiversidade marinha", "Marine protection and biodiversity"), ["pma", "meros", "geomar", "hidrot", "aves", "cet"]], [t("Património subaquático e naufrágios", "Underwater heritage and wrecks"), ["pas", "pcs", "afund", "wrk", "merg"]], [t("Usos e navegação", "Uses and navigation"), ["cabos", "farois", "surf", "navios"]]]]
    ]
  };
  // Só no Intelligence (o resto vê-se também no Explorer).
  var SO_INT = { madeira: "crus uopg pocmad protram pgri curvas cotas solos geolneg geops cos23 cosram cad geod rib hidro2 bac sub msup est via transp edif eletr tel isob vme cabos fund usos pot serv dpm navios",
    acores: "pooc pobhl poppvip cosa18 cosa07 inund capt nitr hab biotopos geolneg isob morf sed habf vme perig cabos navios" };
  // Perfil do município: camadas postas à frente (não ligadas).
  var MUNI = { madeira: "crus uopg pgri cad edif via rib dpm ap freg", acores: "pooc pobhl inund n2000 ap" };
  var EXPL = W.IPR_NIVEL === "explorer";
  var ENTM = W.IPR_ENTIDADE && /^(Município|Municipio|Câmara Municipal)\b/i.test(W.IPR_ENTIDADE.nome || "");
  (function arrumar() {
    var porId = {}, pref = { madeira: "ilh-md-", acores: "ilh-az-" };
    CAT.forEach(function (g) { g.itens.forEach(function (it) { porId[it.id] = it; }); });
    var novo = [], usados = {};
    Object.keys(ORDEM).forEach(function (reg) {
      var intl = {}; SO_INT[reg].split(" ").forEach(function (k) { intl[pref[reg] + k] = 1; });
      var muni = ENTM ? MUNI[reg].split(" ").map(function (k) { return pref[reg] + k; }).filter(function (id) { return porId[id]; }) : [];
      function itens(ks) { return ks.map(function (k) { return pref[reg] + k; }).filter(function (id) { return porId[id] && !usados[id] && muni.indexOf(id) < 0; }).map(function (id) { usados[id] = 1; porId[id].intel = !!intl[id]; return porId[id]; }); }
      if (muni.length) { muni.forEach(function (id) { usados[id] = 1; porId[id].intel = !!intl[id]; }); novo.push({ reg: reg, cat: t("Para o município", "For the municipality"), sub: t("Mais usadas pela Câmara", "Most used by the council"), itens: muni.map(function (id) { return porId[id]; }) }); }
      ORDEM[reg].forEach(function (c) { c[1].forEach(function (sc) { var l = itens(sc[1]); if (l.length) novo.push({ reg: reg, cat: c[0], sub: sc[0], itens: l }); }); });
    });
    // Repetidas no painel «Açores · dados abertos» (nt1117-acores, com cópia própria e atributos): ficam só lá.
    ["ilh-az-relevo", "ilh-az-cosa18", "ilh-az-capt", "ilh-az-sitios"].forEach(function (id) { usados[id] = 1; });
    // O que não estiver na ORDEM não se perde: vai para «Outras» da sua região.
    CAT.forEach(function (g) { var l = g.itens.filter(function (it) { return !usados[it.id]; }); if (l.length) novo.push({ reg: g.reg, cat: t("Outras", "Other"), sub: g.sub, itens: l }); });
    CAT = novo;
  })();
  function tranc(it) { return EXPL && it.intel; }
  // Legenda do próprio serviço (WMS GetLegendGraphic) para as camadas WMS; a Natura 2000 da AEA é ArcGIS (legenda simples).
  // 3/12/2026, 12h50 (Nuno: «essas legendas estão todas muito foleiras»): nos QGIS Server (IRIG-SIG da Madeira, IDEiA dos
  // Açores) a legenda vem em JSON (GetLegendGraphic format=application/json) e é desenhada aqui, no grafismo do Atlas:
  // quadradinho de cor e nome limpo, no máximo 14 linhas. Nos GeoServer pede-se a imagem com fundo transparente e letra clara.
  // Ortoimagens, satélite, sombreados e curvas não levam legenda.
  function legUrl(it) {
    var u = it.partes ? it.partes[0].url : it.url;
    if (!u || it.semLeg || it.fundo || /ilh-az-relevo/.test(it.id)) return null;
    // 3/12/2026, 16h: ArcGIS (LNEG, PSOEM da DGRM): legenda em JSON (/MapServer/legend), desenhada como a dos QGIS Server.
    if (/\/MapServer\/export/.test(u)) { var sh = /layers=show:([\d,]+)/.exec(u); return { ags: 1, u: u.split("/export")[0] + "/legend?f=json", ids: sh ? sh[1].split(",") : null }; }
    if (!/request=GetMap/.test(u)) return null;
    var m = /layers=([^&]+)/.exec(u), lay = m ? decodeURIComponent(m[1]) : "", base = u.split("?")[0];
    var qgis = /irig-sig\.madeira|qgis_mapserv|qgisserver/.test(base);
    if (qgis && /Hipsometria|_mosaico|Imagem_Satelite/.test(base)) lay = lay.split(",")[0]; // legenda de uma só camada
    return { qgis: qgis, u: base + "?service=WMS&version=1.3.0&request=GetLegendGraphic&layer=" + encodeURIComponent(lay) +
      (qgis ? "&format=application%2Fjson" : "&format=image%2Fpng&transparent=true&LEGEND_OPTIONS=" + encodeURIComponent("fontName:Sans;fontAntiAliasing:true;fontColor:0xC9CBBE;fontSize:10;bgColor:0x000000;dpi:110;forceLabels:on")) };
  }
  function legImg(it) { return legUrl(it) ? '<span class="lgv" data-lgv="' + it.id + '"></span>' : ""; }
  function limpa(t) { return String(t || "").replace(/_/g, " ").replace(/\s+/g, " ").trim(); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function preencher(it, alvo) {
    var L = legUrl(it); if (!L || !alvo || alvo.childNodes.length || alvo.getAttribute("data-pd")) return; alvo.setAttribute("data-pd", "1");
    if (L.ags) {
      fetch(L.u).then(function (r) { return r.json(); }).then(function (j) {
        var vistos = {}, it3 = [];
        (j.layers || []).forEach(function (c) {
          if (L.ids && L.ids.indexOf(String(c.layerId)) < 0) return;
          (c.legend || []).forEach(function (e) { var tt = limpa(e.label || c.layerName); if (!e.imageData || vistos[tt]) return; vistos[tt] = 1; it3.push({ i: e.imageData, t: tt }); });
        });
        var h = "";
        it3.slice(0, 14).forEach(function (x) { h += '<span class="lgi"><img alt="" src="data:image/png;base64,' + x.i + '">' + esc(x.t) + "</span>"; });
        if (it3.length > 14) h += '<span class="lgi lgmais">' + t("e mais ", "and ") + (it3.length - 14) + t(" classes", " more classes") + "</span>";
        alvo.innerHTML = h;
      }).catch(function () { alvo.removeAttribute("data-pd"); });
      return;
    }
    if (!L.qgis) { alvo.innerHTML = '<img alt="" loading="lazy" src="' + L.u + '" onerror="this.remove()">'; return; }
    fetch(L.u).then(function (r) { return r.json(); }).then(function (j) {
      var it2 = [], rampa = null, mm = null;
      (function andar(n) {
        if (!n) return;
        if (n.min != null && n.max != null) mm = [n.min, n.max];
        if (n.icon && n.title != null) {
          var tt = limpa(n.title);
          if (/^band \d/i.test(tt)) { /* nome da banda: ignorar */ }
          else if (/^-?[\d.,]+$/.test(tt)) { if (!rampa) rampa = { icon: null, v: [] }; rampa.v.push(tt); }
          else it2.push({ i: n.icon, t: tt });
        }
        if (n.icon && n.title != null && /^band \d/i.test(limpa(n.title))) rampa = rampa || { icon: null, v: [] };
        (n.nodes || []).concat(n.symbols || []).forEach(andar);
        if (!n.title && n.icon && rampa && !rampa.icon) rampa.icon = n.icon;
      })(j);
      var h = "";
      if (!it2.length && mm) { var f = function (v) { return Math.round(v).toLocaleString("pt-PT") + " m"; }; h = '<span class="lgr"><i></i><b>' + f(mm[0]) + "</b><b>" + f(mm[1]) + "</b></span>"; }
      it2.slice(0, 14).forEach(function (x) { h += '<span class="lgi"><img alt="" src="data:image/png;base64,' + x.i + '">' + esc(x.t) + "</span>"; });
      if (it2.length > 14) h += '<span class="lgi lgmais">' + t("e mais ", "and ") + (it2.length - 14) + t(" classes", " more classes") + "</span>";
      alvo.innerHTML = h;
    }).catch(function () { alvo.removeAttribute("data-pd"); });
  }
  var CHAVE = "tcd_atlas_ilhas";
  var ligados = {};
  try { ligados = JSON.parse(W.localStorage.getItem(CHAVE) || "{}") || {}; } catch (e) { ligados = {}; }
  function guardar() { try { W.localStorage.setItem(CHAVE, JSON.stringify(ligados)); } catch (e) {} }
  function mapa() { return W.__ipe && W.__ipe.mapa ? W.__ipe.mapa : null; }
  function itemPor(id) { for (var g = 0; g < CAT.length; g++) for (var i = 0; i < CAT[g].itens.length; i++) if (CAT[g].itens[i].id === id) return { it: CAT[g].itens[i], reg: CAT[g].reg }; return null; }
  // 5/11/2026: as camadas entram por cima dos fundos do Atlas (iprv-f_*). Antes entravam antes de tme-pedidos, que fica por
  // baixo do fundo, e não se viam. Ortofotomapas: logo acima do fundo; restantes: por baixo das curvas, do cadastro e do desenho.
  function antes(I, fundo) {
    var L = (I.getStyle() && I.getStyle().layers) || [], re = fundo ? /^ipr-longe-relevo|^iprv-s-raster|^iprv-r_|^iprv-s-fill/ : /^iprv-s-fill|^iprv-s-line|^iprv-r_curvas|^iprv-cad|^gl-draw|^tcd-terreno/;
    for (var i = 0; i < L.length; i++) if (re.test(L[i].id)) return L[i].id;
    for (var j = 0; j < L.length; j++) if (/^gl-draw|^tcd-terreno/.test(L[j].id)) return L[j].id;
    return undefined;
  }
  var falhas = {};
  function ligar(x) {
    var it = x.it, cx = REG[x.reg].cx, I = mapa(); if (!I || !I.getStyle) return;
    if (tranc(it)) return; // camada do Intelligence numa conta Explorer
    if (I.style ? I.style._loaded === false : (I.isStyleLoaded && !I.isStyleLoaded())) { if (I.once) I.once("styledata", function () { setTimeout(function () { if (ligados[it.id]) ligar(x); }, 0); }); return; }
    if (it.pmt) return ligarPmt(it, I);
    var partes = it.partes ? it.partes.map(function (p, i) { return { id: it.id + "-" + i, url: p.url, cx: p.cx }; }) : [{ id: it.id, url: it.url, cx: cx }];
    var pos = antes(I, it.fundo);
    // Ortofotomapas por baixo das outras camadas das ilhas, para não as tapar
    if (it.fundo) { var L = (I.getStyle() && I.getStyle().layers) || []; for (var j = 0; j < L.length; j++) if (/^ilh-/.test(L[j].id) && !/^ilh-(az-orto|md-orto|md-sat)/.test(L[j].id)) { pos = L[j].id; break; } }
    partes.forEach(function (p) {
      try {
        if (!I.getSource(p.id)) I.addSource(p.id, { type: "raster", tiles: [p.url], tileSize: 256, attribution: it.at, minzoom: 6, maxzoom: 20, bounds: p.cx });
        if (!I.getLayer(p.id)) I.addLayer({ id: p.id, type: "raster", source: p.id, minzoom: it.min, paint: { "raster-opacity": it.op, "raster-fade-duration": 150 } }, pos);
      } catch (e) { if (W.console) console.warn("[ilhas-camadas]", p.id, e && e.message); }
    });
  }
  // Camadas vectoriais (PMTiles no R2): o protocolo pmtiles pode já estar registado pelo dgt-proprio.js; se não, regista-se aqui.
  var PMTJS = "https://cdn.jsdelivr.net/npm/pmtiles@3.2.1/dist/pmtiles.js", pmtOk = false, pmtEspera = [];
  function comPmt(fn) {
    if (pmtOk) return fn();
    pmtEspera.push(fn); if (pmtEspera.length > 1) return;
    function reg() { try { if (!W.__iprPmtProto) { W.__iprPmtProto = new W.pmtiles.Protocol(); W.maplibregl.addProtocol("pmtiles", W.__iprPmtProto.tile); } } catch (e) {} pmtOk = true; var l = pmtEspera; pmtEspera = []; l.forEach(function (f) { try { f(); } catch (e) {} }); }
    if (W.pmtiles) return reg();
    var sc = D.createElement("script"); sc.src = PMTJS; sc.onload = reg; sc.onerror = function () { pmtEspera = []; }; D.head.appendChild(sc);
  }
  function ligarPmt(it, I) {
    comPmt(function () {
      var pos = antes(I, false);
      it.pmt.forEach(function (n, k) {
        var id = it.id + "-" + k;
        try {
          if (!I.getSource(id)) I.addSource(id, { type: "vector", url: "pmtiles://" + MDPMT + n + ".pmtiles", attribution: it.at });
          if (I.getLayer(id)) return;
          if (it.g === "line") I.addLayer({ id: id, type: "line", source: id, "source-layer": n, minzoom: it.min, paint: { "line-color": it.cor, "line-width": ["interpolate", ["linear"], ["zoom"], 9, 0.8, 15, 2.4], "line-opacity": 0.9 } }, pos);
          else if (it.g === "circle") I.addLayer({ id: id, type: "circle", source: id, "source-layer": n, minzoom: it.min, paint: { "circle-color": it.cor, "circle-radius": 4, "circle-stroke-color": "#fff", "circle-stroke-width": 1 } }, pos);
          else {
            I.addLayer({ id: id, type: "fill", source: id, "source-layer": n, minzoom: it.min, paint: { "fill-color": it.cor, "fill-opacity": 0.18 } }, pos);
            I.addLayer({ id: id + "-l", type: "line", source: id, "source-layer": n, minzoom: it.min, paint: { "line-color": it.cor, "line-width": 1.2, "line-opacity": 0.85 } }, pos);
          }
        } catch (e) { if (W.console) console.warn("[ilhas-camadas]", id, e && e.message); }
      });
    });
  }
  function desligar(x) {
    var it = x.it, I = mapa(); if (!I || !I.getLayer) return;
    if (it.pmt) { it.pmt.forEach(function (n, k) { var id = it.id + "-" + k; [id + "-l", id].forEach(function (l) { try { if (I.getLayer(l)) I.removeLayer(l); } catch (e) {} }); try { if (I.getSource(id)) I.removeSource(id); } catch (e) {} }); return; }
    var ids = it.partes ? it.partes.map(function (p, i) { return it.id + "-" + i; }) : [it.id];
    ids.forEach(function (id) {
      try { if (I.getLayer(id)) I.removeLayer(id); } catch (e) {}
      try { if (I.getSource(id)) I.removeSource(id); } catch (e) {}
    });
  }
  var CSS = ".tilh:not(.aberto)>*:not(h4){display:none}.tilh h4{cursor:pointer;display:flex;align-items:center;gap:8px;margin:0!important;font:600 13px Inter,system-ui,sans-serif;color:var(--tx,#222)}" +
    ".tilh h4::before{content:\"\";width:0;height:0;border-left:5px solid currentColor;border-top:4px solid transparent;border-bottom:4px solid transparent;transition:transform .15s}.tilh.aberto h4::before{transform:rotate(90deg)}" +
    ".tilh h4 em{font:500 10.5px Inter,system-ui,sans-serif;font-style:normal;color:var(--mu,#777);margin-left:auto}" +
    ".tilh h5{margin:12px 0 2px;font:600 11.5px Inter,system-ui,sans-serif;color:var(--mu,#666);text-transform:uppercase;letter-spacing:.04em}" +
    ".tilh label{display:flex;gap:7px;align-items:flex-start;font:13px/1.35 Inter,system-ui,sans-serif;color:var(--tx,#222);padding:3px 0;cursor:pointer}.tilh label input{margin-top:2px}" +
    ".tilh small{display:block;margin-top:6px;font-size:11px;line-height:1.4;color:var(--mu,#777)}.tilh small a{color:inherit}" +
    ".tilh .lg{display:block;margin:2px 0 6px 22px;font-size:10.5px;line-height:1.35;color:var(--mu,#777)}.tilh .lg img{display:block;max-width:100%;max-height:200px;object-fit:contain;object-position:left top;margin-top:4px}.tilh .lgv{display:block;margin-top:4px}.tilh .lgi{display:flex;align-items:center;gap:6px;font-size:10.5px;line-height:1.3;padding:1px 0;color:var(--mu,#9a9c90)}.tilh .lgi img{display:inline-block;width:11px;height:11px;margin:0;border-radius:2px;flex:0 0 11px}.tilh .lgmais{opacity:.75;font-style:italic}.tilh .lgr{display:grid;grid-template-columns:1fr auto;gap:2px 6px;align-items:center;margin-top:2px}.tilh .lgr i{grid-column:1/3;height:8px;border-radius:4px;background:linear-gradient(90deg,#118e7b,#41a999,#70c4b7,#9dd7ce,#c9e6e2,#f5f5f5,#ede2c8,#e5cf9b,#d8b671,#c3924c,#ad6d26)}.tilh .lgr b{font-weight:500;font-size:10px;color:var(--mu,#9a9c90)}.tilh .lgr b:last-child{text-align:right}.tilh .lg[hidden]{display:none}" +
    ".tilh h6{margin:5px 0 2px;font:600 11px Inter,system-ui,sans-serif;color:var(--mu,#8a8c82)}.tilh label.bl{opacity:.6;cursor:default}.tilh label i{display:block;font-style:normal;font-size:11px;color:var(--mu,#777)}" +
    ".tilh .av{display:none;margin-top:6px;font-size:11.5px;color:#b6432e}.tilh.falha .av{display:block}.tilh [data-reg][hidden]{display:none}";
  function montar() {
    var cam = D.getElementById("ipe-cam"); if (!cam) return false;
    if (D.getElementById("tilh")) return true;
    var st = D.createElement("style"); st.textContent = CSS; D.head.appendChild(st);
    var d = D.createElement("div"); d.id = "tilh"; // 3/12/2026, 12h30: sem a classe ipr-g nem data-g, porque o arrumador das camadas devolvia o painel à árvore completa e ele
    // «saltava» sobre as ilhas (o Nuno viu-o no Porto Santo).
    d.className = "tilh"; d.hidden = true;
    var h = "<h4><span class=\"tilh-t\">" + t("Açores e Madeira", "Azores and Madeira") + "</span><em>" + t("dados regionais", "regional data") + "</em></h4>";
    var catAnt = {};
    CAT.forEach(function (g) {
      h += '<div data-reg="' + g.reg + '">' + (catAnt[g.reg] !== g.cat ? '<h5>' + g.cat + "</h5>" : "") + "<h6>" + g.sub + "</h6>";
      catAnt[g.reg] = g.cat;
      g.itens.forEach(function (it) {
        if (tranc(it)) { h += '<label class="bl" title="' + t("Do IPR Atlas Intelligence", "IPR Atlas Intelligence") + '"><input type="checkbox" disabled><span>' + it.nome + "<i>Intelligence</i></span></label>"; return; }
        h += '<label><input type="checkbox" data-tilh="' + it.id + '"' + (ligados[it.id] ? " checked" : "") + "> <span>" + it.nome + "</span></label>" + '<span class="lg" data-lg="' + it.id + '"' + (ligados[it.id] ? "" : " hidden") + ">" + t("Fonte: ", "Source: ") + it.at + legImg(it) + "</span>"; });
      h += "</div>";
    });
    h += '<p class="av" role="status">' + t("Um dos serviços regionais não respondeu. Tente mais tarde.", "One of the regional services did not respond. Please try later.") + "</p>";
    h += "<small>" + t("Dados dos governos regionais dos Açores e da Madeira e da Agência Europeia do Ambiente, com as licenças indicadas em cada mapa. As entidades não estão associadas ao IPR Atlas. Informação indicativa: não substitui a consulta às entidades. Os planos especiais mostram-se como informação; quem decide é a Câmara, pelo PIP.",
      "Data from the regional governments of the Azores and Madeira and the European Environment Agency, under the licences shown on each map. These bodies are not associated with IPR Atlas. Indicative information: it does not replace consulting the authorities.") + "</small>";
    d.innerHTML = h;
    cam.insertBefore(d, cam.firstChild);
    Object.keys(ligados).forEach(function (id) { var x = itemPor(id), lg = d.querySelector('[data-lg="' + id + '"]'); if (x && lg) preencher(x.it, lg.querySelector(".lgv")); });
    try { if (W.localStorage.getItem(CHAVE + "_ab") !== "0") d.classList.add("aberto"); /* aberto por omissão (Nuno, 3/12: «não feche os grupos») */ } catch (e) {}
    d.addEventListener("click", function (e) { if (!e.target.closest("h4")) return; var a = d.classList.toggle("aberto"); try { W.localStorage.setItem(CHAVE + "_ab", a ? "1" : "0"); } catch (x) {} });
    d.addEventListener("change", function (e) {
      var c = e.target.closest("[data-tilh]"); if (!c) return;
      var x = itemPor(c.getAttribute("data-tilh")); if (!x) return;
      if (c.checked) { ligados[x.it.id] = 1; ligar(x); } else { delete ligados[x.it.id]; desligar(x); }
      var lg = d.querySelector('[data-lg="' + x.it.id + '"]'); if (lg) { lg.hidden = !c.checked; if (c.checked) preencher(x.it, lg.querySelector(".lgv")); }
      guardar();
    });
    return true;
  }
  function regiao(c) { for (var k in REG) { var b = REG[k].cx; if (c.lng >= b[0] && c.lng <= b[2] && c.lat >= b[1] && c.lat <= b[3]) return k; } return null; }
  function verificar() {
    var I = mapa(), d = D.getElementById("tilh"); if (!I || !d || !I.getCenter) return;
    var r = regiao(I.getCenter());
    if (d.hidden === !!r) d.hidden = !r;
    if (!r) d.style.removeProperty("display");
    if (r) {
      // 3/12/2026 (Nuno: no Porto Santo, «disponibiliza no essencial todas as que há»): sobre as ilhas o painel sai da árvore
      // completa (#ipr-arv, escondida no modo «O essencial») e fica logo a seguir ao painel da Madeira (#tmad, nt1202) ou no topo.
      var cam = D.getElementById("ipe-cam");
      if (cam && d.parentElement !== cam) { var md = D.getElementById("tmad"); if (md && md.parentElement === cam) cam.insertBefore(d, md.nextSibling); else cam.insertBefore(d, cam.firstChild); }
      d.style.setProperty("display", "block", "important"); // como o #tmad (m94086): o modo «O essencial» esconde os filhos de #ipe-cam
      d.querySelectorAll("[data-reg]").forEach(function (n) { n.hidden = n.getAttribute("data-reg") !== r; });
      var tt = d.querySelector(".tilh-t"); if (tt) tt.textContent = REG[r].nome;
      Object.keys(ligados).forEach(function (id) { var x = itemPor(id), a = d.querySelector('[data-lgv="' + id + '"]'); if (x && a) preencher(x, a); }); // legendas: se a montagem falhou ou o painel foi refeito, volta a tentar
    }
  }
  function repor() { Object.keys(ligados).forEach(function (id) { var x = itemPor(id); if (x) ligar(x); }); }
  function arrancar(n) {
    if (!montar() || !mapa()) { if (n < 60) setTimeout(function () { arrancar(n + 1); }, 500); return; }
    var I = mapa();
    verificar(); repor();
    if (I.on) {
      I.on("moveend", verificar);
      I.on("styledata", function () { setTimeout(repor, 0); });
      I.on("error", function (e) {
        var sid = e && (e.sourceId || (e.source && e.source.id)); if (!sid || !/^ilh-/.test(sid)) return;
        falhas[sid] = (falhas[sid] || 0) + 1;
        if (falhas[sid] === 6) { var d = D.getElementById("tilh"); if (d) d.classList.add("falha"); }
      });
    }
  }
  W.__tcdIlhasCamadas = { CAT: CAT, regiao: regiao };
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", function () { arrancar(0); }); else arrancar(0);
})();
