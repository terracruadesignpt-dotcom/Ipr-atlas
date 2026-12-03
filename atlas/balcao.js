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
        "<label class='f'>Nome *<input type='text' data-bal-cli='nome' autocomplete='off' value='" + esc(S.cli.nome) + "'></label>" +
        "<label class='f'>E-mail *<input type='email' data-bal-cli='email' autocomplete='off' value='" + esc(S.cli.email) + "'></label>" +
        "<label class='f'>Telemóvel<input type='tel' data-bal-cli='telefone' autocomplete='off' value='" + esc(S.cli.telefone) + "'></label>" +
        "<label class='f'>NIF (para a factura)<input type='text' inputmode='numeric' data-bal-cli='nif' autocomplete='off' value='" + esc(S.cli.nif) + "'></label></div>" +
        opc("data-bal-cons", "1", S.cli.consentimento, "O cliente aceita a política de privacidade", "Leia-lha ou mostre-lha: terracruadesign.pt/politica-de-privacidade. Recebe uma conta para ver as encomendas.", "");
      h += "<h3>4 · Pagamento</h3>" +
        opc("data-bal-pag", "multibanco", S.pag === "multibanco", "Referência Multibanco", "Entidade, referência e valor no ecrã, para enviar ao cliente.", "") +
        opc("data-bal-pag", "mbway", S.pag === "mbway", "MB WAY agora", "O cliente aprova no telemóvel, à sua frente.", "") +
        (S.pag === "mbway" ? "<label class='f' style='margin:0 0 8px'>Telemóvel MB WAY<input type='tel' data-bal-mbw='1' value='" + esc(S.mbway || S.cli.telefone) + "'></label>" : "") +
        opc("data-bal-pag", "ligacao", S.pag === "ligacao", "Ligação de pagamento", "O cliente paga depois, por Multibanco, MB WAY ou cartão.", "");
      if (B.admin) h += opc("data-bal-teste", "1", S.teste, "Encomenda de teste", "Só administrador: sem factura.", "");
    }
    if (S.erro) h += "<div class='av' role='alert'>" + esc(S.erro) + "</div>";
    return h;
  }
  function msgCliente(r) {
    var t = "Olá " + (r.cliente || "").split(" ")[0] + ", segue o pagamento da sua encomenda n.º " + r.encomenda + " no IPR Atlas (" + r.produtos.join(", ") + ", " + String(r.ha).replace(".", ",") + " ha).\n";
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
    if (r.pago) h += "<div class='mb'><span>Estado</span><b style='color:#94BE39'>pago</b></div>";
    var m = msgCliente(r), tel = (r.telefone || "").replace(/\D/g, ""); if (tel.length === 9) tel = "351" + tel;
    h += "<h3>Enviar ao cliente</h3><div class='env'>" +
      "<a class='b p' target='_blank' rel='noopener' href='https://wa.me/" + tel + "?text=" + encodeURIComponent(m) + "'>WhatsApp</a>" +
      "<a class='b' href='sms:" + esc(r.telefone || "") + "?&body=" + encodeURIComponent(m) + "'>SMS</a>" +
      "<a class='b' href='mailto:" + esc(r.email) + "?subject=" + encodeURIComponent("Pagamento da encomenda n.º " + r.encomenda + " · IPR Atlas") + "&body=" + encodeURIComponent(m) + "'>E-mail</a>" +
      "<button type='button' class='b' data-bal='copiar'>Copiar a mensagem</button></div>" +
      (!r.pago ? "<h3>Mudar a forma de pagamento</h3><div class='env'><button type='button' class='b' data-bal-repag='multibanco'>Nova referência Multibanco</button><button type='button' class='b' data-bal-repag='mbway'>Novo pedido MB WAY</button></div>" : "") +
      "<p style='color:#A9AC9F;font-size:12.5px;margin-top:12px'>Comissão de " + B.pct + " % para a " + esc(B.a_favor) + ": " + euros(r.comissao) + " sem IVA, quando a encomenda for paga.</p>";
    return h;
  }
  function corpoLista() {
    var L = S.lista;
    if (!L) return "<p>A carregar as vendas…</p>";
    var t = L.totais, h = "<p>Pago: <b>" + euros(t.pago) + "</b> · Por pagar: <b>" + euros(t.por_pagar) + "</b> · Comissão da " + esc(L.a_favor) + " (" + L.pct + " %, sem IVA): <b>" + euros(t.comissao) + "</b></p>";
    if (!L.vendas.length) return h + "<p>Ainda não há vendas no balcão.</p>";
    h += "<table><tr><th>N.º</th><th>Data</th><th>Cliente</th><th>Produtos</th><th>Total</th><th>Estado</th><th></th></tr>" + L.vendas.map(function (v) {
      var e = v.pago ? "<span class='est pago'>pago</span>" : v.estado === "cancelled" ? "<span class='est'>cancelada</span>" : "<span class='est'>por pagar</span>";
      return "<tr><td>" + esc(v.encomenda) + (v.teste ? " <span class='est'>teste</span>" : "") + "</td><td>" + esc(v.data) + (B.admin && v.por ? "<br><span style='color:#8E9186'>" + esc(v.por) + "</span>" : "") + "</td><td>" + esc(v.cliente) + "</td><td>" + esc(v.produtos.join(", ")) + "</td><td>" + euros(+v.total) + "</td><td>" + e + "</td><td>" + (!v.pago && v.estado !== "cancelled" ? "<button type='button' class='b' data-bal-abrir='" + v.id + "'>Enviar de novo</button>" : "") + "</td></tr>";
    }).join("") + "</table>";
    return h;
  }

  function desenhar() {
    var e = D.getElementById("ipr-bal"), y = 0;
    if (e) { var bd0 = e.querySelector(".bd"); y = bd0 ? bd0.scrollTop : 0; } else { e = D.createElement("div"); e.id = "ipr-bal"; e.setAttribute("role", "dialog"); e.setAttribute("aria-label", "Balcão"); D.body.appendChild(e); }
    var nova = S.aba === "nova", podeCriar = nova && !S.r && S.preco && totalSemIva() > 0 && S.cli.nome.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(S.cli.email.trim()) && S.cli.consentimento && !S.ocupado;
    e.innerHTML = "<div class='cx'><div class='hd'><h2>Balcão</h2><p>Vender no local. A encomenda fica em nome do cliente e o pagamento segue para ele; a comissão é da " + esc(B.a_favor) + ".</p>" +
      "<div class='tb'><button type='button' data-bal-aba='nova' aria-pressed='" + nova + "'>Nova venda</button><button type='button' data-bal-aba='lista' aria-pressed='" + !nova + "'>As minhas vendas</button></div></div>" +
      "<div class='bd'>" + (nova ? corpoNova() : corpoLista()) + "</div>" +
      "<div class='ft'>" + (nova && !S.r && S.preco ? "<span class='tot'>Total: <b>" + euros(totalSemIva() * (1 + IVA)) + "</b> com IVA</span>" : "") +
      (nova && S.r ? "<button type='button' class='b' data-bal='outra'>Nova venda</button>" : "") +
      "<button type='button' class='b' data-bal='fechar'>Fechar</button>" +
      (nova && !S.r ? "<button type='button' class='b p' data-bal='criar'" + (podeCriar ? "" : " disabled") + ">" + (S.ocupado ? "A criar…" : "Criar encomenda e pagamento") + "</button>" : "") + "</div></div>";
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
    if (b) { var ok = S.preco && totalSemIva() > 0 && S.cli.nome.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(S.cli.email.trim()) && S.cli.consentimento && !S.ocupado; if (ok) b.removeAttribute("disabled"); else b.setAttribute("disabled", ""); }
  });

  function criar() {
    if (S.ocupado) return; S.ocupado = true; S.erro = ""; desenhar();
    var corpo = {produtos: S.prod, geojson: S.fc, cliente: S.cli, pagamento: S.pag, mbway: S.mbway || S.cli.telefone, notas: S.notas, teste: S.teste ? 1 : 0};
    api("POST", "encomenda", corpo).then(function (j) { S.ocupado = false; S.r = j; desenhar(); })
      .catch(function (er) { S.ocupado = false; S.erro = er.message; desenhar(); });
  }
})();
