/* IPR Atlas · Balcão: vender no local Planta de Localização, Leitura Territorial e Base Cartográfica para outra pessoa, com
   referência Multibanco, pedido MB WAY ou ligação de pagamento, e enviar tudo por WhatsApp, SMS ou e-mail.
   Nuno, 3/12/2026, 20h50: «a Lotte lida com bué de pessoas in loco [...] conseguir fazer encomendas para outras pessoas e mandar
   as referências de pagamento de uma forma muito intuitiva e fácil». Comissão de 20 % a favor da Azenhas e Castelos.
   Só aparece com window.IPR_BALCAO (servidor, m120145). O terreno é o que está marcado no mapa (parcelas ou desenho), o mesmo
   que o assistente de compra usa. Os preços e a área vêm sempre do servidor. Terracrua Design. */
(function () {
  "use strict";
  var W = window, D = document, B = W.IPR_BALCAO;
  if (!B || W.__iprBalcao) return; W.__iprBalcao = 1;
  var IVA = 0.23, S = {aba: "nova", prod: {planta: true, leitura: false, base: false}, pag: "multibanco", r: null, lista: null, preco: null, ocupado: false, erro: "", cli: {nome: "", email: "", telefone: "", nif: "", pais: "PT", consentimento: false}, notas: "", mbway: ""};

  // Pago em dinheiro (4/12/2026): a encomenda nasce paga e com factura; nome, e-mail, telefone e NIF ficam opcionais.
  function emailOk(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || "").trim()); }
  function cliOk() {
    if (S.pag === "dinheiro") { var em = S.cli.email.trim(); return !em || (emailOk(em) && S.cli.consentimento); }
    return S.cli.nome.trim() && emailOk(S.cli.email) && S.cli.consentimento;
  }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); }
  function euros(v) { v = Math.round(v * 100) / 100; return v.toLocaleString("pt-PT", {minimumFractionDigits: 2, maximumFractionDigits: 2}) + " €"; }
  function api(m, rota, corpo) {
    return fetch("/wp-json/tcd/v1/balcao/" + rota, {method: m, credentials: "same-origin", headers: {"Content-Type": "application/json", "X-WP-Nonce": B.nonce}, body: corpo ? JSON.stringify(corpo) : undefined})
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j && j.message || "Erro " + r.status); return j; }); });
  }
  function mapa() { return W.__ipe && W.__ipe.mapa || null; }
  function terreno() {
    var m = mapa(), fs = [];
    if (m && m._controls) for (var i = 0; i < m._controls.length; i++) { var c = m._controls[i]; if (c && typeof c.getAll === "function" && typeof c.add === "function") { try { fs = c.getAll().features || []; } catch (e) {} break; } }
    if (!fs.length) { try { var s = JSON.parse(localStorage.getItem("ipe_terreno_v1") || "null"); if (s && s.f) fs = s.f; } catch (e) {} }
    fs = fs.filter(function (f) { var t = f && f.geometry && f.geometry.type; return t === "Polygon" || t === "MultiPolygon"; });
    return fs.length ? {type: "FeatureCollection", features: fs.map(function (f) { return {type: "Feature", properties: {}, geometry: f.geometry}; })} : null;
  }

  // ---------- estilo
  var css = "#ipr-bal{position:fixed;inset:0;z-index:2147483000;background:rgba(10,11,8,.72);display:flex;align-items:center;justify-content:center;font:14px/1.45 system-ui,-apple-system,'Segoe UI',sans-serif;color:#E6E7E0}" +
    "#ipr-bal .cx{background:#16170f;border:1px solid #383A33;border-radius:4px;width:min(760px,96vw);max-height:92vh;display:flex;flex-direction:column}" +
    "#ipr-bal .hd{padding:14px 18px 0;border-bottom:1px solid #2a2c25}#ipr-bal .hd h2{margin:0 0 2px;font-size:18px}#ipr-bal .hd p{margin:0 0 10px;color:#A9AC9F;font-size:12.5px}" +
    "#ipr-bal .tb{display:flex;gap:4px}#ipr-bal .tb button{all:unset;cursor:pointer;padding:8px 14px;border-bottom:2px solid transparent;color:#A9AC9F}#ipr-bal .tb button[aria-pressed=true]{border-color:#94BE39;color:#E6E7E0}" +
    "#ipr-bal .bd{padding:16px 18px;overflow:auto}#ipr-bal .ft{padding:12px 18px;border-top:1px solid #2a2c25;display:flex;gap:8px;justify-content:flex-end;align-items:center;flex-wrap:wrap}" +
    "#ipr-bal h3{margin:14px 0 8px;font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:#8E9186}#ipr-bal h3:first-child{margin-top:0}" +
    "#ipr-bal .op{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border:1px solid #383A33;border-radius:2px;margin-bottom:6px;cursor:pointer}#ipr-bal .op[aria-pressed=true]{border-color:#94BE39;background:#1d2014}" +
    "#ipr-bal .op b{display:block}#ipr-bal .op span{color:#A9AC9F;font-size:12.5px}#ipr-bal .op .pr{margin-left:auto;white-space:nowrap;font-weight:600;color:#E6E7E0}" +
    "#ipr-bal .op .ck{width:16px;height:16px;border:1px solid #6b6f5c;border-radius:2px;flex:none;margin-top:2px}#ipr-bal .op[aria-pressed=true] .ck{background:#94BE39;border-color:#94BE39}" +
    "#ipr-bal .gr{display:grid;grid-template-columns:1fr 1fr;gap:8px}#ipr-bal label.f{display:flex;flex-direction:column;gap:3px;font-size:12.5px;color:#A9AC9F}" +
    "#ipr-bal input[type=text],#ipr-bal input[type=email],#ipr-bal input[type=tel],#ipr-bal textarea{background:#0f100b;color:#E6E7E0;border:1px solid #383A33;border-radius:2px;padding:9px;font:inherit;font-size:15px}" +
    "#ipr-bal .b{all:unset;cursor:pointer;padding:9px 14px;border:1px solid #383A33;border-radius:2px;font-size:13.5px;text-align:center}#ipr-bal .b.p{background:#94BE39;border-color:#94BE39;color:#0f100b;font-weight:600}#ipr-bal .b[disabled]{opacity:.45;cursor:default}" +
    "#ipr-bal .tot{margin-right:auto;font-size:13px;color:#A9AC9F}#ipr-bal .tot b{color:#E6E7E0;font-size:16px}" +
    "#ipr-bal .av{background:#2a2715;border:1px solid #6b5f24;color:#E3D49A;padding:8px 10px;border-radius:2px;margin:8px 0;font-size:13px}" +
    "#ipr-bal .mb{display:grid;grid-template-columns:auto 1fr;gap:4px 16px;font-size:20px;background:#0f100b;border:1px solid #383A33;padding:14px 16px;border-radius:2px;margin:10px 0}#ipr-bal .mb span{color:#A9AC9F;font-size:13px;align-self:center}#ipr-bal .mb b{font-variant-numeric:tabular-nums;letter-spacing:.04em}" +
    "#ipr-bal .env{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}#ipr-bal table{width:100%;border-collapse:collapse;font-size:13px}#ipr-bal td,#ipr-bal th{text-align:left;padding:7px 6px;border-bottom:1px solid #2a2c25;vertical-align:top}#ipr-bal th{color:#8E9186;font-weight:500}" +
    "#ipr-bal .est{font-size:11.5px;padding:2px 6px;border-radius:2px;border:1px solid #383A33;white-space:nowrap}#ipr-bal .est.pago{border-color:#94BE39;color:#94BE39}" +
    "#ipr-bal-bt{all:unset;cursor:pointer;padding:6px 12px;border:1px solid #94BE39;color:#94BE39;border-radius:2px;font:600 12.5px system-ui,sans-serif;margin-left:8px;white-space:nowrap}" +
    "@media (max-width:640px){#ipr-bal .cx{width:100vw;height:100vh;max-height:none;border:0;border-radius:0}#ipr-bal .gr{grid-template-columns:1fr}}";
  var st = D.createElement("style"); st.textContent = css; D.head.appendChild(st);

  // ---------- botão na barra de cima do Atlas
  (function por(n) {
    var top = D.querySelector("#ipe .ipe-top");
    if (!top) { if (n < 240) setTimeout(function () { por(n + 1); }, 500); return; }
    if (D.getElementById("ipr-bal-bt")) return;
    var b = D.createElement("button"); b.id = "ipr-bal-bt"; b.type = "button"; b.textContent = "Balcão"; b.title = "Vender no local: Planta, Leitura e Base para um cliente, com referência de pagamento";
    b.addEventListener("click", abrir); top.appendChild(b);
  })(0);

  function abrir() { S.aba = "nova"; S.r = null; S.erro = ""; S.preco = null; desenhar(); precos(); }
  function fechar() { var e = D.getElementById("ipr-bal"); if (e) e.remove(); }

  function precos() {
    var fc = terreno(); S.fc = fc;
    if (!fc) { S.preco = null; desenhar(); return; }
    api("POST", "preco", {geojson: fc}).then(function (j) { S.preco = j; if (j.precos.base == null) S.prod.base = false; if (j.precos.leitura == null) S.prod.leitura = false; desenhar(); })
      .catch(function (e) { S.erro = e.message; desenhar(); });
  }
  function totalSemIva() { var p = S.preco && S.preco.precos; if (!p) return 0; var t = 0; ["planta", "leitura", "base"].forEach(function (k) { if (S.prod[k] && p[k] != null) t += p[k]; }); return t; }

  function opc(attr, val, on, tit, sub, dir) { return '<div class="op" role="button" tabindex="0" ' + attr + '="' + val + '" aria-pressed="' + !!on + '"><span class="ck"></span><span><b>' + esc(tit) + "</b><span>" + sub + "</span></span>" + (dir ? '<span class="pr">' + dir + "</span>" : "") + "</div>"; }

  function corpoNova() {
    if (S.r) return corpoFeito();
    var p = S.preco, h = "";
    h += "<h3>1 · Terreno</h3>";
    if (!S.fc) h += "<div class='av'>Ainda não há terreno marcado. Feche o balcão, marque o terreno no mapa (clique nas parcelas do cadastro, procure o número do prédio ou desenhe o limite) e volte a abrir.</div>";
    else if (!p) h += "<p>A calcular a área e os preços…</p>";
    else h += "<p>Terreno marcado no mapa: <b>" + esc(p.ha.toLocaleString("pt-PT")) + " ha</b>." + (p.continente ? "" : " Fora de Portugal continental: a Base Cartográfica não se vende no balcão.") + "</p>";
    if (p) {
      h += "<h3>2 · O que o cliente leva</h3>" +
        opc("data-bal-prod", "planta", S.prod.planta, "Planta de Localização", "Para entregar na câmara; chega por e-mail.", euros(p.precos.planta) + " + IVA") +
        (p.precos.leitura != null ? opc("data-bal-prod", "leitura", S.prod.leitura, "Leitura Territorial", "Relatório do terreno: condicionantes, água, solo, fogo.", euros(p.precos.leitura) + " + IVA") : "") +
        (p.precos.base != null ? opc("data-bal-prod", "base", S.prod.base, "Base Cartográfica", "LiDAR, curvas, declives e camadas para QGIS e AutoCAD; com conta no IPR Atlas.", euros(p.precos.base) + " + IVA") : "");
      h += "<h3>3 · Cliente</h3><div class='gr'>" +
        "<label class='f'>Nome" + (S.pag === "dinheiro" ? " (opcional)" : " *") + "<input type='text' data-bal-cli='nome' autocomplete='off' value='" + esc(S.cli.nome) + "'></label>" +
        "<label class='f'>E-mail" + (S.pag === "dinheiro" ? " (opcional, para enviar os documentos)" : " *") + "<input type='email' data-bal-cli='email' autocomplete='off' value='" + esc(S.cli.email) + "'></label>" +
        "<label class='f'>Telemóvel<input type='tel' data-bal-cli='telefone' autocomplete='off' value='" + esc(S.cli.telefone) + "'></label>" +
        "<label class='f'>NIF (para a factura)<input type='text' inputmode='numeric' data-bal-cli='nif' autocomplete='off' value='" + esc(S.cli.nif) + "'></label></div>" +
        opc("data-bal-cons", "1", S.cli.consentimento, "O cliente aceita a política de privacidade", "Leia-lha ou mostre-lha: terracruadesign.pt/politica-de-privacidade. Recebe uma conta para ver as encomendas.", "");
      h += "<h3>4 · Pagamento</h3>" +
        opc("data-bal-pag", "multibanco", S.pag === "multibanco", "Referência Multibanco", "Entidade, referência e valor no ecrã, para enviar ao cliente.", "") +
        opc("data-bal-pag", "mbway", S.pag === "mbway", "MB WAY agora", "O cliente aprova no telemóvel, à sua frente.", "") +
        (S.pag === "mbway" ? "<label class='f' style='margin:0 0 8px'>Telemóvel MB WAY<input type='tel' data-bal-mbw='1' value='" + esc(S.mbway || S.cli.telefone) + "'></label>" : "") +
        opc("data-bal-pag", "ligacao", S.pag === "ligacao", "Ligação de pagamento", "O cliente paga depois, por Multibanco, MB WAY ou cartão.", "") +
        opc("data-bal-pag", "dinheiro", S.pag === "dinheiro", "Pago em dinheiro", "Recebido agora, no local. Sai sempre a factura: sem NIF, em nome de consumidor final. Sem e-mail, os documentos descarregam-se aqui, em «As minhas vendas».", "");
      if (B.admin) h += opc("data-bal-teste", "1", S.teste, "Encomenda de teste", "Só administrador: sem factura.", "");
    }
    if (S.erro) h += "<div class='av' role='alert'>" + esc(S.erro) + "</div>";
    return h;
  }
  function msgCliente(r) {
    var t = "Olá " + (r.cliente || "").split(" ")[0] + ", segue o pagamento da sua encomenda n.º " + r.encomenda + " no IPR Atlas (" + r.produtos.join(", ") + ", " + String(r.ha).replace(".", ",") + " ha).\n";
    if (r.dinheiro) return "Olá" + ((r.cliente || "") && r.cliente !== "Consumidor final" ? " " + r.cliente.split(" ")[0] : "") + ", obrigado. Recebemos em dinheiro o pagamento da encomenda n.º " + r.encomenda + " no IPR Atlas (" + r.produtos.join(", ") + ", " + euros(+r.total) + ").\n" + (r.email ? "Os documentos seguem para o seu e-mail." : "Os documentos ficam disponíveis aqui: " + (r.documentos || "")) + "\n" + B.nome + " · " + B.a_favor;
    if (r.multibanco) t += "Multibanco · Entidade " + r.multibanco.entidade + " · Referência " + r.multibanco.referencia.replace(/(\d{3})(?=\d)/g, "$1 ") + " · Valor " + euros(+r.multibanco.valor) + "\n";
    else t += "Valor: " + euros(+r.total) + "\n";
    t += "Também pode pagar aqui: " + r.ligacao + "\nDepois do pagamento os documentos seguem para o seu e-mail.\n" + B.nome + " · " + B.a_favor;
    return t;
  }
  function corpoFeito() {
    var r = S.r, h = "<h3>Encomenda n.º " + esc(r.encomenda) + " criada</h3><p>" + esc(r.cliente) + " · " + esc(r.produtos.join(", ")) + " · <b>" + euros(+r.total) + "</b> com IVA</p>";
    if (r.erro) h += "<div class='av'>" + esc(r.erro) + "</div>";
    if (r.multibanco) h += "<div class='mb'><span>Entidade</span><b>" + esc(r.multibanco.entidade) + "</b><span>Referência</span><b>" + esc(r.multibanco.referencia.replace(/(\d{3})(?=\d)/g, "$1 ")) + "</b><span>Valor</span><b>" + euros(+r.multibanco.valor) + "</b></div><p style='color:#A9AC9F;font-size:12.5px'>O cliente também recebe esta referência por e-mail.</p>";
    if (r.mbway) h += "<div class='mb'><span>MB WAY</span><b>pedido enviado</b><span>Telemóvel</span><b>" + esc(r.mbway.telefone) + "</b></div><p>O cliente tem " + (r.mbway.minutos || 5) + " minutos para aprovar na aplicação. <button type='button' class='b' data-bal='ver'>Ver se já pagou</button></p>";
    if (r.pago) h += "<div class='mb'><span>Estado</span><b style='color:#94BE39'>" + (r.dinheiro ? "pago em dinheiro" : "pago") + "</b></div>";
    if (r.pago && r.documentos) h += "<p><a class='b' target='_blank' rel='noopener' href='" + esc(r.documentos) + "'>Documentos e factura</a>" + (r.email ? "" : " <span style='color:#A9AC9F;font-size:12.5px'>Sem e-mail: os documentos aparecem nesta página quando estiverem prontos.</span>") + "</p>";
    var m = msgCliente(r), tel = (r.telefone || "").replace(/\D/g, ""); if (tel.length === 9) tel = "351" + tel;
    h += "<h3>Enviar ao cliente</h3><div class='env'>" +
      "<a class='b p' target='_blank' rel='noopener' href='https://wa.me/" + tel + "?text=" + encodeURIComponent(m) + "'>WhatsApp</a>" +
      "<a class='b' href='sms:" + esc(r.telefone || "") + "?&body=" + encodeURIComponent(m) + "'>SMS</a>" +
      "<a class='b' href='mailto:" + esc(r.email) + "?subject=" + encodeURIComponent("Pagamento da encomenda n.º " + r.encomenda + " · IPR Atlas") + "&body=" + encodeURIComponent(m) + "'>E-mail</a>" +
      "<button type='button' class='b' data-bal='copiar'>Copiar a mensagem</button></div>" +
      (!r.pago ? "<h3>Mudar a forma de pagamento</h3><div class='env'><button type='button' class='b' data-bal-repag='multibanco'>Nova referência Multibanco</button><button type='button' class='b' data-bal-repag='mbway'>Novo pedido MB WAY</button><button type='button' class='b' data-bal-repag='dinheiro'>Recebi em dinheiro</button></div>" : "") +
      ""
    return h;
  }
  function corpoLista() {
    var L = S.lista;
    if (!L) return "<p>A carregar as vendas…</p>";
    var t = L.totais, h = "<p>Pago: <b>" + euros(t.pago) + "</b> · Por pagar: <b>" + euros(t.por_pagar) + "</b> · Comissão da " + esc(L.a_favor) + " (" + L.pct + " %, sem IVA): <b>" + euros(t.comissao) + "</b>" + (t.dinheiro ? " · Recebido em dinheiro: <b>" + euros(t.dinheiro) + "</b>" : "") + "</p>";
    if (L.caixa && L.caixa.length) h += "<h3>Recebido em dinheiro</h3><table><tr><th>Dia</th><th>Conta</th><th>Vendas</th><th>Total</th></tr>" + L.caixa.map(function (c) { return "<tr><td>" + esc(c.dia) + "</td><td>" + esc(c.por) + "</td><td>" + c.n + "</td><td>" + euros(+c.total) + "</td></tr>"; }).join("") + "</table>";
    if (!L.vendas.length) return h + "<p>Ainda não há vendas no balcão.</p>";
    h += "<table><tr><th>N.º</th><th>Data</th><th>Cliente</th><th>Produtos</th><th>Total</th><th>Estado</th><th></th></tr>" + L.vendas.map(function (v) {
      var e = v.pago ? "<span class='est pago'>" + (v.dinheiro ? "dinheiro" : "pago") + "</span>" : v.estado === "cancelled" ? "<span class='est'>cancelada</span>" : "<span class='est'>por pagar</span>";
      return "<tr><td>" + esc(v.encomenda) + (v.teste ? " <span class='est'>teste</span>" : "") + "</td><td>" + esc(v.data) + (B.admin && v.por ? "<br><span style='color:#8E9186'>" + esc(v.por) + "</span>" : "") + "</td><td>" + esc(v.cliente) + "</td><td>" + esc(v.produtos.join(", ")) + "</td><td>" + euros(+v.total) + "</td><td>" + e + "</td><td>" + (!v.pago && v.estado !== "cancelled" ? "<button type='button' class='b' data-bal-abrir='" + v.id + "'>Enviar de novo</button>" : "") + "</td></tr>";
    }).join("") + "</table>";
    return h;
  }

  function desenhar() {
    var e = D.getElementById("ipr-bal"), y = 0;
    if (e) { var bd0 = e.querySelector(".bd"); y = bd0 ? bd0.scrollTop : 0; } else { e = D.createElement("div"); e.id = "ipr-bal"; e.setAttribute("role", "dialog"); e.setAttribute("aria-label", "Balcão"); D.body.appendChild(e); }
    var nova = S.aba === "nova", podeCriar = nova && !S.r && S.preco && totalSemIva() > 0 && cliOk() && !S.ocupado;
    e.innerHTML = "<div class='cx'><div class='hd'><h2>Balcão</h2><p>Vender no local.</p>" +
      "<div class='tb'><button type='button' data-bal-aba='nova' aria-pressed='" + nova + "'>Nova venda</button><button type='button' data-bal-aba='lista' aria-pressed='" + !nova + "'>As minhas vendas</button></div></div>" +
      "<div class='bd'>" + (nova ? corpoNova() : corpoLista()) + "</div>" +
      "<div class='ft'>" + (nova && !S.r && S.preco ? "<span class='tot'>Total: <b>" + euros(totalSemIva() * (1 + IVA)) + "</b> com IVA</span>" : "") +
      (nova && S.r ? "<button type='button' class='b' data-bal='outra'>Nova venda</button>" : "") +
      "<button type='button' class='b' data-bal='fechar'>Fechar</button>" +
      (nova && !S.r ? "<button type='button' class='b p' data-bal='criar'" + (podeCriar ? "" : " disabled") + ">" + (S.ocupado ? "A criar…" : S.pag === "dinheiro" ? "Criar encomenda paga em dinheiro" : "Criar encomenda e pagamento") + "</button>" : "") + "</div></div>";
    var bd = e.querySelector(".bd"); if (bd) bd.scrollTop = y;
  }
  function lista() { S.lista = null; desenhar(); api("GET", "lista").then(function (j) { S.lista = j; desenhar(); }).catch(function (er) { S.lista = {vendas: [], totais: {pago: 0, por_pagar: 0, comissao: 0}, pct: B.pct, a_favor: B.a_favor}; S.erro = er.message; desenhar(); }); }

  D.addEventListener("click", function (ev) {
    var box = D.getElementById("ipr-bal"); if (!box || !box.contains(ev.target)) return;
    if (ev.target === box) return;
    var t = ev.target.closest("[data-bal],[data-bal-aba],[data-bal-prod],[data-bal-pag],[data-bal-cons],[data-bal-teste],[data-bal-abrir],[data-bal-repag]"); if (!t) return;
    var a = t.getAttribute("data-bal");
    if (a === "fechar") { fechar(); return; }
    if (a === "outra") { S.r = null; S.cli = {nome: "", email: "", telefone: "", nif: "", pais: "PT", consentimento: false}; S.mbway = ""; S.erro = ""; precos(); return; }
    if (a === "copiar") { try { navigator.clipboard.writeText(msgCliente(S.r)); t.textContent = "Copiada"; } catch (e) {} return; }
    if (a === "ver") { api("GET", "lista").then(function (j) { var v = (j.vendas || []).filter(function (x) { return x.id === S.r.id; })[0]; if (v) { v.ligacao = v.ligacao || S.r.ligacao; v.telefone = S.r.telefone; S.r = Object.assign({}, S.r, v); } desenhar(); }); return; }
    if (a === "criar") { criar(); return; }
    if (t.hasAttribute("data-bal-aba")) { S.aba = t.getAttribute("data-bal-aba"); S.erro = ""; if (S.aba === "lista") lista(); else desenhar(); return; }
    if (t.hasAttribute("data-bal-prod")) { var k = t.getAttribute("data-bal-prod"); S.prod[k] = !S.prod[k]; }
    else if (t.hasAttribute("data-bal-pag")) S.pag = t.getAttribute("data-bal-pag");
    else if (t.hasAttribute("data-bal-cons")) S.cli.consentimento = !S.cli.consentimento;
    else if (t.hasAttribute("data-bal-teste")) S.teste = !S.teste;
    else if (t.hasAttribute("data-bal-abrir")) { var id = +t.getAttribute("data-bal-abrir"), v = (S.lista.vendas || []).filter(function (x) { return x.id === id; })[0]; if (v) { S.r = v; S.aba = "nova"; } }
    else if (t.hasAttribute("data-bal-repag")) {
      var pg = t.getAttribute("data-bal-repag"), mb = S.r.telefone || "";
      if (pg === "dinheiro" && !W.confirm("Confirma que recebeu " + euros(+S.r.total) + " em dinheiro? A encomenda fica paga e sai a factura.")) return;
      if (pg === "mbway") { mb = W.prompt("Telemóvel MB WAY do cliente (9 algarismos):", (S.r.mbway && S.r.mbway.telefone) || mb) || ""; if (!mb) return; }
      t.disabled = true;
      api("POST", "pagar", {id: S.r.id, pagamento: pg, mbway: mb}).then(function (j) { S.r = j; desenhar(); }).catch(function (er) { S.r.erro = er.message; desenhar(); });
      return;
    }
    desenhar();
  });
  D.addEventListener("keydown", function (ev) { var box = D.getElementById("ipr-bal"); if (!box) return; if (ev.key === "Escape") fechar(); if ((ev.key === "Enter" || ev.key === " ") && ev.target.classList && ev.target.classList.contains("op")) { ev.preventDefault(); ev.target.click(); } });
  D.addEventListener("input", function (ev) {
    var el = ev.target, box = D.getElementById("ipr-bal"); if (!box || !box.contains(el)) return;
    var k = el.getAttribute("data-bal-cli"); if (k) S.cli[k] = el.value;
    if (el.hasAttribute("data-bal-mbw")) S.mbway = el.value;
    var b = box.querySelector("[data-ent='x'],[data-bal='criar']");
    if (b) { var ok = S.preco && totalSemIva() > 0 && cliOk() && !S.ocupado; if (ok) b.removeAttribute("disabled"); else b.setAttribute("disabled", ""); }
  });

  function criar() {
    if (S.ocupado) return; S.ocupado = true; S.erro = ""; desenhar();
    var corpo = {produtos: S.prod, geojson: S.fc, cliente: S.cli, pagamento: S.pag, mbway: S.mbway || S.cli.telefone, notas: S.notas, teste: S.teste ? 1 : 0};
    api("POST", "encomenda", corpo).then(function (j) { S.ocupado = false; S.r = j; desenhar(); })
      .catch(function (er) { S.ocupado = false; S.erro = er.message; desenhar(); });
  }

  // ======================================================================================================================
  // Balcão do cadastro (Nuno, 3/12/2026, 20h58 e 21h06: «transformar o Atlas da Lotte [...] num balcão de venda de encontrar
  // cadastro e extrair fichas grátis, encomendar plantas e bases e leituras [...] Todos os projetos dela começam assim»).
  // Procurar o prédio (NIC, morada, coordenadas, «Estou aqui» ou tocar no mapa) → ficha grátis → enviar ficha, vender ou guardar
  // como propriedade. Na Lotte (perfil imobiliário, window.TCD_IMOB) fica no topo do painel «O meu Atlas»; nas outras contas do
  // balcão é o separador «Prédio» do Balcão. Histórico no servidor (m120145: tcd/v1/balcao/historico).
  // ======================================================================================================================
  var K = {q: "", res: [], msg: "", ultimo: "", nic: "", ha: 0, nome: "", guardado: "", hist: null, ocupado: false};
  function ferramentaParcelas() {
    var b = D.querySelector('#ipe .ipe-t[data-tool="parcelas"]');
    if (b && b.getAttribute("aria-pressed") !== "true") try { b.click(); } catch (e) {}
  }
  function clicarEm(lon, lat) {
    var m = mapa(); if (!m) return; ferramentaParcelas(); K.espera = Date.now(); K.antes = K.ultimo;
    try { m.jumpTo({center: [lon, lat], zoom: Math.max(16.5, m.getZoom())}); } catch (e) {}
    var feito = false;
    function vai() { if (feito) return; feito = true; try { var pt = m.project([lon, lat]); m.fire("click", {lngLat: W.maplibregl ? new W.maplibregl.LngLat(lon, lat) : {lng: lon, lat: lat}, point: pt, originalEvent: {}}); } catch (e) {} }
    try { m.once("idle", vai); } catch (e) {}
    setTimeout(vai, 1800);
  }
  function nicDe() {
    var m = mapa(), fs = [];
    if (m && m._controls) for (var i = 0; i < m._controls.length; i++) { var c = m._controls[i]; if (c && typeof c.getAll === "function" && typeof c.add === "function") { try { fs = c.getAll().features || []; } catch (e) {} break; } }
    var o = [];
    fs.forEach(function (f) { var p = f && f.properties || {}; Object.keys(p).forEach(function (k) { var v = String(p[k] || ""); if (/^[A-Z]{3}\d{9}$/.test(v) && o.indexOf(v) < 0) o.push(v); }); });
    return o;
  }
  function chaveFc(fc) { if (!fc) return ""; var s = JSON.stringify(fc.features.map(function (f) { return f.geometry.coordinates; })); var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return String(h); }
  function polis(g) { return g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : []; }
  function b64u(t) { return btoa(unescape(encodeURIComponent(t))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function fichaUrl(F) {
    var passo = 1, txt = "";
    for (var tent = 0; tent < 6; tent++) {
      txt = F.features.map(function (f) { return polis(f.geometry).map(function (p) { return p.map(function (r) {
        var o = r.filter(function (q, i) { return i % passo === 0 || i === r.length - 1; });
        return o.map(function (q) { return q[0].toFixed(5) + "," + q[1].toFixed(5); }).join(" "); }).join("|"); }).join("!"); }).join("!");
      if (txt.length < 5000) break; passo *= 2;
    }
    return location.origin + "/atlas/?ficha=" + b64u(txt);
  }
  function areaHa(F) {
    var R = 6378137, t = 0;
    F.features.forEach(function (f) { polis(f.geometry).forEach(function (p) { p.forEach(function (r, ri) { var a = 0; for (var i = 0; i < r.length - 1; i++) { var x1 = r[i][0] * Math.PI / 180, x2 = r[i + 1][0] * Math.PI / 180, y1 = r[i][1] * Math.PI / 180, y2 = r[i + 1][1] * Math.PI / 180; a += (x2 - x1) * (2 + Math.sin(y1) + Math.sin(y2)); } a = Math.abs(a * R * R / 2); t += ri ? -a : a; }); }); });
    return Math.round(t / 100) / 100;
  }
  function hist(accao, extra) {
    var F = terreno(); if (!F) return;
    var d = Object.assign({accao: accao, nic: K.nic, ha: K.ha, nome: K.nome || "", ficha: fichaUrl(F), c: F.features[0] && polis(F.features[0].geometry)[0] && polis(F.features[0].geometry)[0][0] && polis(F.features[0].geometry)[0][0][0]}, extra || {});
    api("POST", "historico", d).then(function () { K.hist = null; if (K.histAberto) carregarHist(); }).catch(function () {});
  }
  function carregarHist() {
    var n = (K.histN = (K.histN || 0) + 1);
    api("GET", "historico").then(function (j) { if (n === K.histN) { K.hist = j.lista || []; pintar(); } }).catch(function () { if (n === K.histN) { K.hist = []; pintar(); } });
  }
  function procurar(q) {
    q = String(q || "").trim(); if (!q) return;
    K.q = q; K.res = []; K.msg = "A procurar…"; pintar();
    var gps = /^\s*(-?\d{1,2}[.,]\d+)\s*[, ;]\s*(-?\d{1,3}[.,]\d+)\s*$/.exec(q);
    if (gps) { var a = +gps[1].replace(",", "."), b = +gps[2].replace(",", "."), lat = Math.abs(a) <= 60 && b < 0 ? a : b, lon = lat === a ? b : a; K.msg = "A escolher a parcela nesse ponto…"; pintar(); clicarEm(lon, lat); return; }
    var inp = D.getElementById("ipe-q"), fm = D.getElementById("ipe-busca"), lst = D.getElementById("ipe-qres");
    if (!inp || !fm) { K.msg = "A procura do Atlas ainda não está pronta. Tente daqui a pouco."; pintar(); return; }
    if (lst) lst.innerHTML = "";
    inp.value = q; try { inp.dispatchEvent(new Event("input", {bubbles: true})); } catch (e) {}
    try { if (fm.requestSubmit) fm.requestSubmit(); else fm.dispatchEvent(new Event("submit", {bubbles: true, cancelable: true})); } catch (e) {}
    var nic = /^[A-Za-z]{3}\s?\d{9}$/.test(q.replace(/\s/g, ""));
    var t0 = Date.now();
    (function ver() {
      var li = lst ? Array.prototype.slice.call(lst.querySelectorAll("li")) : [];
      li = li.filter(function (x) { return (x.textContent || "").trim() && !x.querySelector("li"); });
      if (li.length) { K.res = li.slice(0, 8).map(function (x, i) { x.setAttribute("data-bal-res", String(i)); return (x.textContent || "").replace(/\s+/g, " ").trim(); }); K.msg = li.length === 1 ? "" : "Escolha o resultado:"; pintar(); if (li.length === 1 || nic) escolherRes(0); return; }
      if (Date.now() - t0 < 7000) { setTimeout(ver, 300); return; }
      K.msg = nic ? "O mapa foi para o prédio. Se a parcela não ficar marcada, toque nela." : "Sem resultados. Experimente o número do prédio, o concelho ou as coordenadas.";
      ferramentaParcelas(); pintar();
    })();
  }
  function escolherRes(i) {
    var li = D.querySelector('#ipe-qres li[data-bal-res="' + i + '"]'); if (!li) return;
    var a = li.querySelector("a,button") || li; try { a.click(); } catch (e) {}
    K.res = []; K.msg = "Toque na parcela do terreno no mapa (pode juntar várias).";
    setTimeout(function () { ferramentaParcelas(); var m = mapa(); if (m && !terreno()) { try { m.once("moveend", function () { setTimeout(function () { if (!terreno()) { var c = m.getCenter(); if (/^[A-Za-z]{3}\d{9}$/.test(K.q.replace(/\s/g, ""))) clicarEm(c.lng, c.lat); } }, 400); }); } catch (e) {} } }, 300);
    pintar();
  }
  function aqui() {
    if (!navigator.geolocation) { K.msg = "Este aparelho não dá a localização."; pintar(); return; }
    K.msg = "A obter a sua localização…"; pintar();
    navigator.geolocation.getCurrentPosition(function (p) { K.msg = "A escolher a parcela onde está…"; pintar(); clicarEm(p.coords.longitude, p.coords.latitude); },
      function () { K.msg = "Não foi possível obter a localização. Autorize-a no navegador ou procure pelo número do prédio."; pintar(); }, {enableHighAccuracy: true, timeout: 15000});
  }
  function guardar() {
    var F = terreno(); if (!F || K.ocupado) return;
    var nome = (K.nome || "").trim() || (K.nic.length ? "Prédio " + K.nic.join(", ") : "Prédio de " + String(K.ha).replace(".", ",") + " ha");
    var imob = W.TCD_IMOB, url = imob ? imob.rest + "guardar" : "/wp-json/tcd/v1/equipa/imoveis";
    K.ocupado = true; K.msg = "A guardar…"; pintar();
    fetch(url, {method: "POST", credentials: "same-origin", headers: {"Content-Type": "application/json", "X-WP-Nonce": imob ? imob.nonce : B.nonce}, body: JSON.stringify({nome: nome, geo: F, metodo: K.nic.length ? "cadastro" : "desenho", nics: K.nic.length ? K.nic : undefined})})
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j && j.message || "Erro " + r.status); return j; }); })
      .then(function () { K.ocupado = false; K.guardado = K.ultimo; K.msg = "Guardado nas suas propriedades como «" + nome + "»."; hist("guardar", {nome: nome}); pintar(); })
      .catch(function (e) { K.ocupado = false; K.msg = "Não foi possível guardar: " + e.message; pintar(); });
  }
  function htmlBloco() {
    var F = terreno(), h = "<div class='kb-cab'><b>Balcão do cadastro</b><span>procurar o prédio, ficha grátis, vender</span></div>";
    h += "<form class='kb-f' data-bal-form='1'><input type='search' data-bal-q='1' placeholder='Número do prédio, morada, lugar ou coordenadas' value='" + esc(K.q) + "' aria-label='Procurar prédio'><button type='submit' class='kb-b p'>Procurar</button></form>" +
      "<div class='kb-l'><button type='button' class='kb-b' data-bal-k='aqui'>Estou aqui (GPS)</button><button type='button' class='kb-b' data-bal-k='tocar'>Tocar no mapa</button>" + (F ? "<button type='button' class='kb-b' data-bal-k='limpar'>Limpar</button>" : "") + "</div>";
    if (K.res.length) h += "<div class='kb-res'>" + K.res.map(function (t, i) { return "<button type='button' class='kb-r' data-bal-r='" + i + "'>" + esc(t) + "</button>"; }).join("") + "</div>";
    if (K.msg) h += "<p class='kb-m'>" + esc(K.msg) + "</p>";
    if (F) {
      h += "<div class='kb-p'><div class='kb-pt'><b>" + (K.nic.length ? esc(K.nic.join(", ")) : "Prédio marcado") + "</b><span>" + esc(String(K.ha).replace(".", ",")) + " ha</span></div>" +
        "<div class='kb-g'><button type='button' class='kb-b p' data-bal-k='ficha'>Ficha grátis</button><button type='button' class='kb-b' data-bal-k='enviar'>Enviar ficha</button>" +
        "<button type='button' class='kb-b p' data-bal-k='vender'>Vender Planta, Leitura ou Base</button>" +
        (K.guardado === K.ultimo ? "<span class='kb-ok'>Guardado</span>" : "<button type='button' class='kb-b' data-bal-k='guardar'>Guardar como propriedade</button>") + "</div>" +
        (K.guardado === K.ultimo ? "" : "<input type='text' class='kb-n' data-bal-nome='1' placeholder='Nome (opcional): ex. Monte do Vale, Odemira' value='" + esc(K.nome) + "'>") + "</div>";
    }
    h += "<details class='kb-h' data-bal-hist='1'" + (K.histAberto ? " open" : "") + "><summary>Prédios consultados</summary>" + (K.hist ? (K.hist.length ? "<ul>" + K.hist.slice(0, 30).map(function (x) {
      return "<li><span>" + esc(x.data) + "</span> " + esc(x.nome || (x.nic && x.nic.length ? x.nic.join(", ") : "Prédio")) + " · " + esc(String(x.ha || "").replace(".", ",")) + " ha · " + esc({ficha: "ficha", enviar: "ficha enviada", venda: "venda", guardar: "guardado"}[x.accao] || x.accao) + (x.ficha ? " · <a href='" + esc(x.ficha) + "' target='_blank' rel='noopener'>abrir</a>" : "") + "</li>"; }).join("") + "</ul>" : "<p>Ainda nada.</p>") : "<p>A carregar…</p>") + "</details>";
    return h;
  }
  var cssK = "#ipr-balc{font:13px/1.45 Inter,system-ui,sans-serif;color:#e9e6da;border:1px solid #94BE39;border-radius:12px;background:rgba(20,26,16,.7);padding:10px 11px;margin:0 0 12px}" +
    "html.ipr-imob #ipe-corpo>[data-pane=proj]>div#ipr-balc{display:block!important}" +
    "#ipr-balc .kb-cab{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin:0 0 8px}#ipr-balc .kb-cab b{font:600 11px 'IBM Plex Mono',monospace;letter-spacing:.08em;text-transform:uppercase;color:#cfe3a0}#ipr-balc .kb-cab span{font-size:11.5px;color:#a6aa95}" +
    "#ipr-balc .kb-f{display:flex;gap:6px}#ipr-balc input{flex:1;min-width:0;box-sizing:border-box;padding:9px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.05);color:#e9e6da;font:14px Inter,sans-serif}" +
    "#ipr-balc .kb-n{width:100%;margin-top:8px;font-size:13px}" +
    "#ipr-balc .kb-b{display:inline-flex;align-items:center;justify-content:center;min-height:34px;padding:0 11px;border-radius:8px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.05);color:#e9e6da;font:600 12.5px Inter,sans-serif;cursor:pointer}" +
    "#ipr-balc .kb-b.p{border-color:#94BE39;background:rgba(148,190,57,.2);color:#eef6d6}#ipr-balc .kb-l,#ipr-balc .kb-g{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 0}" +
    "#ipr-balc .kb-res{display:flex;flex-direction:column;gap:4px;margin:8px 0 0}#ipr-balc .kb-r{all:unset;cursor:pointer;padding:7px 9px;border-radius:7px;background:rgba(255,255,255,.05);font-size:12.5px}#ipr-balc .kb-r:hover{background:rgba(148,190,57,.16)}" +
    "#ipr-balc .kb-m{margin:8px 0 0;color:#c9cbb8;font-size:12.5px}#ipr-balc .kb-p{margin:10px 0 0;padding:9px;border-radius:9px;background:rgba(148,190,57,.08);border:1px solid rgba(148,190,57,.35)}" +
    "#ipr-balc .kb-pt{display:flex;justify-content:space-between;gap:8px}#ipr-balc .kb-pt b{font-size:14px}#ipr-balc .kb-pt span{color:#cfe3a0;font-weight:600}#ipr-balc .kb-ok{align-self:center;color:#94BE39;font-weight:600;font-size:12.5px}" +
    "#ipr-balc .kb-h{margin:10px 0 0;font-size:12px}#ipr-balc .kb-h summary{cursor:pointer;color:#a6aa95}#ipr-balc .kb-h ul{list-style:none;margin:6px 0 0;padding:0;display:grid;gap:4px}#ipr-balc .kb-h li span{color:#a6aa95}#ipr-balc .kb-h a{color:#94BE39}" +
    "#ipr-bal #ipr-balc{border:0;background:none;padding:0;margin:0}";
  var stK = D.createElement("style"); stK.textContent = cssK; D.head.appendChild(stK);

  function pintar() {
    var box = D.getElementById("ipr-balc"); if (!box) return;
    var a = D.activeElement, foco = a && box.contains(a) ? (a.getAttribute("data-bal-q") ? "q" : a.getAttribute("data-bal-nome") ? "n" : "") : "", pos = foco ? a.selectionStart : 0;
    box.innerHTML = htmlBloco();
    if (foco) { var e = box.querySelector(foco === "q" ? "[data-bal-q]" : "[data-bal-nome]"); if (e) { e.focus(); try { e.setSelectionRange(pos, pos); } catch (x) {} } }
  }
  function verTerreno() {
    var F = terreno(), k = chaveFc(F);
    if (k !== K.ultimo) { K.ultimo = k; K.nic = F ? nicDe() : []; K.ha = F ? areaHa(F) : 0; if (F) { K.msg = ""; K.res = []; } S.fc = F; S.preco = null; pintar(); }
    if (K.espera) {
      var d = mapa() && mapa()._controls ? mapa()._controls.filter(function (c) { return c && typeof c.getAll === "function" && typeof c.add === "function"; })[0] : null, n = 0;
      try { n = d ? d.getAll().features.length : 0; } catch (e) {}
      if (n && (Date.now() - K.espera > 1500 || k !== K.antes)) { K.espera = 0; K.msg = ""; K.res = []; K.nic = nicDe(); pintar(); }
      else if (Date.now() - K.espera > 9000) { K.espera = 0; K.msg = "Não apareceu nenhuma parcela do cadastro nesse ponto (pode não haver cadastro geométrico ali). Toque no mapa noutro sítio ou desenhe o limite."; pintar(); }
    }
  }
  function lugar() {
    var box = D.getElementById("ipr-balc");
    {
      var pane = D.querySelector('#ipe-corpo>[data-pane="proj"]'); if (!pane) return;
      if (!box) { box = D.createElement("div"); box.id = "ipr-balc"; }
      if (box.parentNode !== pane || pane.firstChild !== box) { pane.insertBefore(box, pane.firstChild); pintar(); }
    }
  }
  setInterval(function () { try { lugar(); if (D.getElementById("ipr-balc")) verTerreno(); } catch (e) {} }, 700);

  D.addEventListener("submit", function (ev) { var f = ev.target; if (!f || !f.getAttribute || !f.getAttribute("data-bal-form")) return; ev.preventDefault(); var q = f.querySelector("[data-bal-q]"); procurar(q && q.value); }, true);
  D.addEventListener("input", function (ev) { var el = ev.target; if (!el || !el.getAttribute) return; if (el.getAttribute("data-bal-q")) K.q = el.value; if (el.getAttribute("data-bal-nome")) K.nome = el.value; }, true);
  D.addEventListener("toggle", function (ev) { var el = ev.target; if (el && el.getAttribute && el.getAttribute("data-bal-hist")) { if (el.open === !!K.histAberto) return; K.histAberto = el.open; if (el.open) carregarHist(); } }, true);
  D.addEventListener("click", function (ev) {
    var t = ev.target.closest && ev.target.closest("#ipr-balc [data-bal-k],#ipr-balc [data-bal-r]"); if (!t) return;
    ev.preventDefault();
    if (t.hasAttribute("data-bal-r")) { escolherRes(t.getAttribute("data-bal-r")); return; }
    var a = t.getAttribute("data-bal-k"), F = terreno();
    if (a === "aqui") aqui();
    else if (a === "tocar") { ferramentaParcelas(); K.msg = "Toque na parcela do terreno no mapa (pode juntar várias)."; pintar(); var bx = D.getElementById("ipr-bal"); if (bx) bx.remove(); }
    else if (a === "limpar") { var m = mapa(); if (m && m._controls) for (var i = 0; i < m._controls.length; i++) { var c = m._controls[i]; if (c && typeof c.deleteAll === "function") { try { c.deleteAll(); m.fire("draw.delete", {features: []}); } catch (e) {} } } try { localStorage.removeItem("ipe_terreno_v1"); } catch (e) {} K.msg = ""; verTerreno(); pintar(); }
    else if (a === "ficha" && F) { var fl = D.getElementById("ipr-fg-flut"); if (fl) { try { fl.click(); } catch (e) {} } else W.open(fichaUrl(F), "_blank", "noopener"); hist("ficha"); }
    else if (a === "enviar" && F) {
      var url = fichaUrl(F), txt = "Ficha gratuita do terreno" + (K.nic.length ? " " + K.nic.join(", ") : "") + " (" + String(K.ha).replace(".", ",") + " ha), no IPR Atlas: " + url;
      hist("enviar");
      if (navigator.share && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) { navigator.share({title: "Ficha do terreno · IPR Atlas", text: txt, url: url}).catch(function () {}); return; }
      K.msg = ""; var bx2 = D.getElementById("ipr-balc"); pintar();
      bx2 = D.getElementById("ipr-balc"); var d = D.createElement("div"); d.className = "kb-l";
      d.innerHTML = "<a class='kb-b p' target='_blank' rel='noopener' href='https://wa.me/?text=" + encodeURIComponent(txt) + "'>WhatsApp</a><a class='kb-b' href='mailto:?subject=" + encodeURIComponent("Ficha do terreno · IPR Atlas") + "&body=" + encodeURIComponent(txt) + "'>E-mail</a><a class='kb-b' href='sms:?&body=" + encodeURIComponent(txt) + "'>SMS</a>";
      var p = bx2 && bx2.querySelector(".kb-p"); if (p) p.appendChild(d);
      try { navigator.clipboard.writeText(url).catch(function () {}); } catch (e) {}
    }
    else if (a === "vender" && F) { hist("venda"); abrir(); }
    else if (a === "guardar" && F) guardar();
  });

  // «Vender a cliente» nos cartões das propriedades da Lotte (nt1128): limite usado como terreno e abre o balcão.
  var ultCart = 0;
  function cartoes() {
    if (!W.iprImobEscolher) return;
    D.querySelectorAll("#ipr-imob .ct[data-im]").forEach(function (c) {
      if (c.querySelector("[data-bal-vk]")) return;
      var tem = c.querySelector("[data-im-fazer]:not([disabled])"); if (!tem) return;
      var b = D.createElement("button"); b.type = "button"; b.className = "b"; b.setAttribute("data-bal-vk", c.getAttribute("data-im")); b.textContent = "Vender a cliente";
      b.style.cssText = "border-color:#94BE39;margin:6px 0 0";
      tem.parentNode.appendChild(b);
    });
  }
  new MutationObserver(function () { var t = Date.now(); if (t - ultCart < 250) { clearTimeout(cartoes.t); cartoes.t = setTimeout(cartoes, 260); return; } ultCart = t; cartoes(); }).observe(D.documentElement, {childList: true, subtree: true});
  D.addEventListener("click", function (ev) {
    var t = ev.target.closest && ev.target.closest("[data-bal-vk]"); if (!t) return;
    ev.preventDefault(); ev.stopPropagation();
    if (!W.iprImobEscolher(t.getAttribute("data-bal-vk"))) return;
    setTimeout(function () { hist("venda", {nome: (t.closest(".ct") && (t.closest(".ct").querySelector("h4,b,strong") || {}).textContent) || ""}); abrir(); }, 500);
  }, true);
})();
