/* Painel de imóveis da Imobiliária Malaquias.
   Lê e grava as fichas (imoveis/*.json), as fotos (uploads/) e dados/config.json
   direto no GitHub. Depois de salvar, a automação do site atualiza a lista em 1 a 2 minutos.
   A chave de acesso fica guardada só no navegador de quem entrou, trancada com a senha do painel. */
(() => {
  "use strict";
  const DONO = "imobiliariamalaquias", REPO = "site", RAMO = "main";
  const API = "https://api.github.com", R = `/repos/${DONO}/${REPO}`;
  const GUARDA = "malaquias-painel-chave", COFRE = "malaquias-painel-cofre", MAX_FOTOS = 30, MIN_SENHA = 6, AUTOTRAVA_MIN = 20;
  const LINK_CHAVE = "https://github.com/settings/personal-access-tokens/new?name=Painel+do+site&description=Painel+de+imoveis&target_name=" + DONO + "&expires_in=365&contents=write";

  const TIPOS = ["Casa", "Sobrado", "Sobrado em condomínio", "Apartamento", "Kitnet", "Terreno", "Área", "Chácara", "Barracão/Galpão", "Sala comercial", "Loja"];
  const INCLUSO = ["Água", "Luz", "Gás", "Internet", "Condomínio", "IPTU"];
  const GARANTIAS = ["Caução", "Fiador", "Seguro fiança", "Título de capitalização", "Sem garantia"];
  const COMODIDADES = ["Churrasqueira", "Piscina", "Salão de festas", "Academia", "Playground", "Elevador", "Portaria 24h", "Interfone", "Portão eletrônico", "Sacada", "Ático", "Quintal", "Edícula", "Área de serviço", "Armários embutidos", "Ar-condicionado", "Aquecimento a gás", "Lareira", "Escritório", "Despensa", "Vaga coberta", "Câmeras de segurança"];
  const DOCS = ["Escriturado e averbado", "Escritura com área não averbada", "Contrato de compra e venda", "Em inventário", "Consultar"];
  const PADRAO = { codigo: "", selo: "", mostrar: true, destaque: false, finalidade: "", tipo: "", titulo: "", bairro: "", cidade: "Curitiba/PR", preco: 0, preco_desconto: 0, condominio: 0, iptu: 0, seguro_incendio: 0, outras_taxas: 0, outras_taxas_desc: "", incluso: [], garantias: [], mobilia: "Sem mobília", pets: "Consultar", disponivel: "", financiamento: false, fgts: false, permuta: false, documentacao: "", quartos: 0, suites: 0, banheiros: 0, vagas: 0, area_util: 0, area_terreno: 0, andar: 0, endereco: "", numero: "", mostrar_numero: false, mapa: "Aproximada", comodidades: [], descricao: "", video: "", fotos: [] };

  const $ = (s, r = document) => r.querySelector(s);
  const app = $("#app");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const semAcento = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const copia = (o) => JSON.parse(JSON.stringify(o));
  const ehTerra = (t) => ["Terreno", "Área", "Chácara"].includes(t);

  /* ---------- Números no jeito brasileiro ---------- */
  function lerNumero(s) {
    s = String(s ?? "").replace(/[^\d.,]/g, "");
    if (!s) return 0;
    if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
    else if (!/^\d{1,3}(\.\d{3})+$/.test(s) && (s.match(/\./g) || []).length === 1) { /* 72.5 = decimal */ }
    else s = s.replace(/\./g, "");
    return Math.round((parseFloat(s) || 0) * 100) / 100;
  }
  const fmt = (v, dinheiro) => Number(v) ? Number(v).toLocaleString("pt-BR", { minimumFractionDigits: dinheiro && v % 1 ? 2 : 0, maximumFractionDigits: 2 }) : "";

  /* ---------- GitHub ---------- */
  // A chave do GitHub nunca fica guardada aberta: só trancada com a senha do painel (AES-GCM, senha → PBKDF2).
  // Quem abrir o painel num aparelho já usado precisa da senha; sem ela a chave não serve para nada.
  let chave = "", legado = "";
  try { legado = localStorage.getItem(GUARDA) || ""; } catch (e) { /* sem armazenamento: vale só nesta visita */ }
  function guardar(v) { chave = v; if (!v) { legado = ""; try { localStorage.removeItem(GUARDA); localStorage.removeItem(COFRE); } catch (e) { /* idem */ } } }
  const temCofre = () => { try { return !!localStorage.getItem(COFRE); } catch (e) { return false; } };
  const b64 = (u) => { let t = ""; u.forEach((x) => { t += String.fromCharCode(x); }); return btoa(t); };
  const deb64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
  async function derivar(senha, sal) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(senha), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt: sal, iterations: 250000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  async function trancar(token, senha) {
    if (!(window.crypto && crypto.subtle)) throw new Falha("Este navegador não consegue proteger a chave com senha. Abra o painel pelo endereço https do site.", 0);
    const sal = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const c = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await derivar(senha, sal), new TextEncoder().encode(token));
    localStorage.setItem(COFRE, JSON.stringify({ v: 1, s: b64(sal), i: b64(iv), c: b64(new Uint8Array(c)) }));
    localStorage.removeItem(GUARDA); legado = "";
  }
  async function destrancar(senha) {
    const o = JSON.parse(localStorage.getItem(COFRE));
    const t = await crypto.subtle.decrypt({ name: "AES-GCM", iv: deb64(o.i) }, await derivar(senha, deb64(o.s)), deb64(o.c));
    return new TextDecoder().decode(t);
  }

  class Falha extends Error { constructor(m, status) { super(m); this.status = status; } }
  async function gh(caminho, metodo = "GET", corpo) {
    let r;
    try {
      r = await fetch(API + caminho, {
        method: metodo, cache: "no-store",
        headers: { Authorization: "Bearer " + chave, Accept: "application/vnd.github+json" },
        body: corpo ? JSON.stringify(corpo) : undefined,
      });
    } catch (e) { throw new Falha("Sem conexão com a internet. Tente de novo.", 0); }
    if (r.ok) return r.status === 204 ? null : r.json();
    if (r.status === 401) throw new Falha("A chave de acesso venceu ou foi digitada errada. Crie uma nova.", 401);
    if (r.status === 429 || (r.status === 403 && r.headers.get("x-ratelimit-remaining") === "0")) throw new Falha("Muitas alterações seguidas. Espere alguns minutos e tente de novo.", 429);
    if (r.status === 403) throw new Falha("A chave não tem permissão para gravar no site. Crie outra seguindo os passos.", 403);
    throw new Falha("O GitHub não aceitou a operação (erro " + r.status + "). Tente de novo.", r.status);
  }

  async function shaDoTexto(txt) {
    const b = new TextEncoder().encode(txt), h = new TextEncoder().encode(`blob ${b.length}\0`);
    const t = new Uint8Array(h.length + b.length); t.set(h); t.set(b, h.length);
    return [...new Uint8Array(await crypto.subtle.digest("SHA-1", t))].map((x) => x.toString(16).padStart(2, "0")).join("");
  }

  // Grava um arquivo de texto (ou apaga, se texto for null) sem passar por cima de mudança feita em outro lugar.
  // Sem fotos novas é um pedido só ao GitHub; com fotos, elas entram na mesma gravação da ficha.
  let fila = Promise.resolve();
  function gravar(...a) { const p = fila.then(() => gravarJa(...a)); fila = p.catch(() => {}); return p; }
  const pausa = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const MUDOU = "Esta ficha foi alterada em outro aparelho enquanto estava aberta aqui. Recarregue a página e refaça a mudança.";
  async function shaAtual(caminho, ref) {
    try { return (await gh(`${R}/contents/${encodeURI(caminho)}?ref=${ref}`)).sha; } catch (e) { if (e.status === 404) return null; throw e; }
  }
  const textoBase64 = (t) => { let s = ""; for (const b of new TextEncoder().encode(t)) s += String.fromCharCode(b); return btoa(s); };
  async function gravarJa(caminho, texto, mensagem, shaDe, novas = []) {
    for (let t = 0; ; t++) {
      try {
        if (novas.length) return await gravarComFotos(caminho, texto, mensagem, shaDe, novas);
        const corpo = { message: mensagem, branch: RAMO }, sha = shaDe();
        if (sha) corpo.sha = sha;
        if (texto !== null) corpo.content = textoBase64(texto);
        const r = await gh(`${R}/contents/${encodeURI(caminho)}`, texto === null ? "DELETE" : "PUT", corpo);
        return texto === null ? null : r.content.sha;
      } catch (e) {
        if (![409, 422].includes(e.status) || e.definitivo) throw e;
        // Ou a automação do site gravou no meio (tenta de novo), ou a ficha mudou em outro aparelho (avisa).
        const atual = await shaAtual(caminho, RAMO);
        if (atual === (texto === null ? null : await shaDoTexto(texto))) return atual; // já tinha sido gravado
        if (atual !== shaDe()) throw new Falha(MUDOU, 409);
        if (t >= 4) throw e;
        await pausa(500 * (t + 1));
      }
    }
  }
  async function gravarComFotos(caminho, texto, mensagem, shaDe, novas) {
    const base = (await gh(`${R}/git/ref/heads/${RAMO}`)).object.sha;
    const [atual, pai] = await Promise.all([shaAtual(caminho, base), gh(`${R}/git/commits/${base}`)]);
    if (atual !== shaDe()) { const f = new Falha(MUDOU, 409); f.definitivo = true; throw f; }
    const tree = novas.map((f) => ({ path: f.destino, mode: "100644", type: "blob", sha: f.enviada }));
    tree.push({ path: caminho, mode: "100644", type: "blob", content: texto });
    const arv = await gh(`${R}/git/trees`, "POST", { base_tree: pai.tree.sha, tree });
    const c = await gh(`${R}/git/commits`, "POST", { message: mensagem, tree: arv.sha, parents: [base] });
    await gh(`${R}/git/refs/heads/${RAMO}`, "PATCH", { sha: c.sha });
    return shaDoTexto(texto);
  }

  /* ---------- Dados ---------- */
  let imoveis = [], config = null, carregado = false;
  async function carregar() {
    const q = `{repository(owner:"${DONO}",name:"${REPO}"){lista:object(expression:"${RAMO}:imoveis"){...on Tree{entries{name oid object{...on Blob{text}}}}} cfg:object(expression:"${RAMO}:dados/config.json"){...on Blob{oid text}}}}`;
    const r = await gh("/graphql", "POST", { query: q });
    const rep = r.data && r.data.repository;
    if (!rep || !rep.cfg) throw new Falha("A chave não dá acesso ao repositório \"site\". Crie outra seguindo os passos.", 403);
    imoveis = [];
    for (const e of (rep.lista ? rep.lista.entries : [])) {
      if (!e.name.endsWith(".json")) continue;
      try { imoveis.push({ arq: "imoveis/" + e.name, sha: e.oid, d: JSON.parse(e.object.text) }); }
      catch (x) { console.warn("Ficha com erro:", e.name); }
    }
    ordenar();
    config = { arq: "dados/config.json", sha: rep.cfg.oid, d: JSON.parse(rep.cfg.text) };
    carregado = true;
  }
  const ordenar = () => imoveis.sort((a, b) => String(a.d.codigo).localeCompare(String(b.d.codigo), "pt-BR", { numeric: true }));
  const texto = (d) => JSON.stringify(d, null, 2) + "\n";
  async function salvarRegistro(reg, d, msg, novas) {
    reg.sha = await gravar(reg.arq, texto(d), msg, () => reg.sha, novas);
    reg.d = d;
  }

  /* ---------- Avisos ---------- */
  let tAviso;
  function avisar(m, ruim) {
    const a = $("#aviso"); a.textContent = m; a.className = "aviso" + (ruim ? " ruim" : ""); a.hidden = false;
    clearTimeout(tAviso); tAviso = setTimeout(() => { a.hidden = true; }, ruim ? 9000 : 5000);
  }
  function perguntar(titulo, txt, botoes) {
    return new Promise((ok) => {
      const d = $("#dialogo");
      d.innerHTML = `<h2>${esc(titulo)}</h2><p>${esc(txt)}</p><div class="bts">${botoes.map(([v, n, c]) => `<button type="button" class="btn ${c || ""}" value="${v}">${esc(n)}</button>`).join("")}</div>`;
      d.onclick = (e) => { const b = e.target.closest("button"); if (b) d.close(b.value); };
      d.onclose = () => ok(d.returnValue);
      d.returnValue = ""; d.showModal();
    });
  }
  function tratar(e) {
    console.error(e);
    if (e.status === 401) { guardar(""); telaEntrar(e.message); return; }
    avisar(e instanceof Falha ? e.message : "Algo deu errado. Recarregue a página e tente de novo.", true);
  }

  /* ---------- Imagens ---------- */
  const url = (p) => /^https:\/\//.test(p) ? p : encodeURI(String(p).replace(/^\/+/, ""));
  // Ordem: miniatura > foto original no site > foto direto do repositório (recém-enviada)
  function fontes(p) {
    if (/^https:\/\//.test(p)) return [p];
    const u = url(p), l = [u, `https://raw.githubusercontent.com/${DONO}/${REPO}/${RAMO}/${u}`];
    if (/^uploads\//.test(u)) l.unshift("miniaturas/" + u.slice(8));
    return l;
  }
  const imagem = (p) => { const f = fontes(p); return `<img src="${esc(f[0])}" data-prox="${esc(f.slice(1).join("|"))}" alt="" loading="lazy">`; };
  document.addEventListener("error", (e) => {
    const i = e.target; if (i.tagName !== "IMG" || !i.dataset.prox) return;
    const f = i.dataset.prox.split("|"); i.dataset.prox = f.slice(1).join("|"); i.src = f[0];
  }, true);

  // Diminui a foto antes de enviar (celular manda fotos de 5 MB ou mais)
  async function preparar(arquivo, lado = 1920, qualidade = .85) {
    if (!/^image\//.test(arquivo.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(arquivo.name)) throw new Falha(`"${arquivo.name}" não é uma foto.`);
    const u = URL.createObjectURL(arquivo), im = new Image();
    try {
      im.src = u;
      try { await im.decode(); } catch (e) { throw new Falha(`Não consegui abrir "${arquivo.name}". Envie em JPG ou PNG.`); }
      const k = Math.min(1, lado / Math.max(im.naturalWidth, im.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
      const blob = await new Promise((ok) => c.toBlob(ok, "image/jpeg", qualidade));
      if (!blob) throw new Falha(`Não consegui preparar "${arquivo.name}".`);
      return blob;
    } finally { URL.revokeObjectURL(u); }
  }
  const base64 = (b) => new Promise((ok, no) => { const l = new FileReader(); l.onload = () => ok(l.result.split(",")[1]); l.onerror = no; l.readAsDataURL(b); });

  // As fotos começam a subir assim que são escolhidas (3 por vez), para o "Salvar" ser rápido.
  // Só aparecem no site depois de salvar; se uma falhar, é mandada de novo na hora de salvar.
  let livres = 3; const espera = [];
  function subirFoto(f) {
    if (f.enviada) return Promise.resolve();
    if (!f.indo) f.indo = (async () => {
      if (livres > 0) { livres--; await null; } else await new Promise((ok) => espera.push(ok));
      try { f.enviada = (await gh(`${R}/git/blobs`, "POST", { content: await base64(f.blob), encoding: "base64" })).sha; }
      finally { f.indo = null; const p = espera.shift(); if (p) p(); else livres++; }
    })();
    return f.indo;
  }
  async function enviarFotos(lista, pasta, progresso) {
    const novas = lista.filter((f) => f.blob);
    const diz = () => { const k = novas.filter((f) => f.enviada).length; if (k < novas.length) progresso(`Enviando fotos: ${k} de ${novas.length}…`); };
    diz();
    await Promise.all(novas.map((f) => subirFoto(f).catch(() => subirFoto(f)).then(diz)));
    novas.forEach((f, k) => { f.destino = `uploads/${pasta}/${Date.now().toString(36)}-${String(k + 1).padStart(2, "0")}.jpg`; });
    return novas;
  }
  const caminhos = (lista) => lista.map((f) => f.path || "/" + f.destino);

  /* ---------- Entrar ---------- */
  function telaEntrar(erro) {
    aberto = null; $("#nav").hidden = true;
    app.innerHTML = `<section class="entrar bloco">
      <h1>Entrar no painel</h1>
      <p class="ajuda" style="margin-top:8px">Você faz isto uma vez em cada aparelho. A chave vale por 1 ano.</p>
      <ol>
        <li><a href="${esc(LINK_CHAVE)}" target="_blank" rel="noopener">Abra a página de criar chave</a> e entre com a conta do GitHub da imobiliária.</li>
        <li>Em <b>Repository access</b>, marque <b>Only select repositories</b> e escolha <b>site</b>.</li>
        <li>Em <b>Permissions</b>, confira se aparece <b>Contents: Read and write</b>.</li>
        <li>Clique em <b>Generate token</b>, copie o código e cole aqui embaixo.</li>
      </ol>
      <form id="f-entrar"><div class="campo ${erro ? "erro" : ""}">
        <label for="chave">Chave de acesso</label>
        <input id="chave" type="password" autocomplete="off" placeholder="github_pat_…" required>
        <p class="msg" role="alert">${esc(erro || "")}</p></div>
        <div class="campo"><label for="senha1">Crie uma senha para este painel</label>
        <input id="senha1" type="password" autocomplete="new-password" minlength="${MIN_SENHA}" required>
        <p class="ajuda">Mínimo ${MIN_SENHA} caracteres. Ela vai ser pedida toda vez que alguém abrir o painel neste aparelho.</p></div>
        <div class="campo"><label for="senha2">Repita a senha</label>
        <input id="senha2" type="password" autocomplete="new-password" minlength="${MIN_SENHA}" required><p class="msg" id="msg-senha" role="alert"></p></div>
        <button class="btn forte">Entrar</button>
      </form>
      <p class="ajuda" style="margin-top:16px">Não mande essa chave para ninguém: quem tem a chave consegue mudar o site.</p>
    </section>`;
    $("#f-entrar").onsubmit = async (e) => {
      e.preventDefault();
      const s1 = $("#senha1").value, s2 = $("#senha2").value;
      if (s1.length < MIN_SENHA) { $("#msg-senha").textContent = `A senha precisa ter pelo menos ${MIN_SENHA} caracteres.`; return; }
      if (s1 !== s2) { $("#msg-senha").textContent = "As duas senhas não são iguais."; return; }
      const b = $("#f-entrar button"); b.disabled = true; b.textContent = "Conferindo…";
      guardar($("#chave").value.trim());
      try {
        await gh(`${R}/git/blobs`, "POST", { content: "teste de acesso", encoding: "utf-8" }); // confirma que pode gravar; não muda o site
        await trancar(chave, s1);
        await carregar(); rota();
      } catch (x) { guardar(""); telaEntrar(x.status === 404 ? "A chave não dá acesso ao repositório \"site\". Confira o passo 2." : x.message); }
    };
  }

  /* ---------- Senha do painel ---------- */
  function telaSenha(erro) {
    aberto = null; $("#nav").hidden = true;
    app.innerHTML = `<section class="entrar bloco">
      <h1>Painel protegido</h1>
      <p class="ajuda" style="margin-top:8px">Digite a senha do painel para continuar.</p>
      <form id="f-senha"><div class="campo ${erro ? "erro" : ""}">
        <label for="senha">Senha</label>
        <input id="senha" type="password" autocomplete="current-password" required autofocus>
        <p class="msg" role="alert">${esc(erro || "")}</p></div>
        <button class="btn forte">Entrar</button>
      </form>
      <p class="ajuda" style="margin-top:16px"><button type="button" class="btn" id="esqueci">Esqueci a senha</button></p>
    </section>`;
    $("#senha").focus();
    $("#f-senha").onsubmit = async (e) => {
      e.preventDefault();
      const b = $("#f-senha button"); b.disabled = true; b.textContent = "Conferindo…";
      try { chave = await destrancar($("#senha").value); }
      catch (x) { await new Promise((ok) => setTimeout(ok, 1200)); return telaSenha("Senha incorreta."); }
      iniciar();
    };
    $("#esqueci").onclick = async () => {
      if (await perguntar("Esqueceu a senha?", "Para criar uma senha nova você vai precisar entrar de novo com a chave de acesso do GitHub.", [["", "Cancelar"], ["sim", "Continuar", "forte"]]) === "sim") { guardar(""); telaEntrar(); }
    };
  }
  function telaSenhaNova(erro) {
    aberto = null; $("#nav").hidden = true;
    app.innerHTML = `<section class="entrar bloco">
      <h1>Crie uma senha para o painel</h1>
      <p class="ajuda" style="margin-top:8px">A partir de agora o painel pede senha toda vez que for aberto neste aparelho. Escolha uma senha que só você e seu irmão saibam.</p>
      <form id="f-nova">
        <div class="campo ${erro ? "erro" : ""}"><label for="senha1">Senha</label><input id="senha1" type="password" autocomplete="new-password" minlength="${MIN_SENHA}" required>
        <p class="ajuda">Mínimo ${MIN_SENHA} caracteres.</p></div>
        <div class="campo ${erro ? "erro" : ""}"><label for="senha2">Repita a senha</label><input id="senha2" type="password" autocomplete="new-password" minlength="${MIN_SENHA}" required>
        <p class="msg" role="alert">${esc(erro || "")}</p></div>
        <button class="btn forte">Salvar senha e entrar</button>
      </form></section>`;
    $("#senha1").focus();
    $("#f-nova").onsubmit = async (e) => {
      e.preventDefault();
      const s1 = $("#senha1").value, s2 = $("#senha2").value;
      if (s1.length < MIN_SENHA) return telaSenhaNova(`A senha precisa ter pelo menos ${MIN_SENHA} caracteres.`);
      if (s1 !== s2) return telaSenhaNova("As duas senhas não são iguais.");
      try { const t = legado; await trancar(t, s1); chave = t; legado = ""; }
      catch (x) { return telaSenhaNova(x.message); }
      iniciar();
    };
  }
  // Quem não é da equipe só vê "área restrita". A tela de liberar um aparelho novo (com a chave do GitHub)
  // abre pelo endereço terminado em #/chave, que só a equipe conhece.
  function telaRestrita() {
    aberto = null; $("#nav").hidden = true;
    app.innerHTML = `<section class="entrar bloco">
      <h1>Área restrita</h1>
      <p class="ajuda" style="margin-top:8px">Este painel é de uso exclusivo da equipe da Imobiliária Malaquias.</p>
      <p style="margin-top:18px"><a class="btn forte" href="index.html" style="display:block;text-align:center;text-decoration:none">Voltar ao site</a></p>
    </section>`;
  }
  function telaInicial() {
    if (temCofre()) return telaSenha();
    if (legado) return telaSenhaNova();
    if (location.hash === "#/chave") return telaEntrar();
    return telaRestrita();
  }
  // Tranca de novo (botão Bloquear ou 20 minutos sem mexer): a chave sai da memória e a senha é pedida outra vez.
  function bloquear() { if (!temCofre()) return; chave = ""; carregado = false; aberto = null; telaSenha(); }
  let relogio = 0;
  const reiniciaRelogio = () => { clearTimeout(relogio); if (!chave) return; relogio = setTimeout(() => { if (chave && !mudou()) bloquear(); else reiniciaRelogio(); }, AUTOTRAVA_MIN * 60000); };
  ["pointerdown", "keydown", "scroll"].forEach((ev) => addEventListener(ev, reiniciaRelogio, { passive: true, capture: true }));

  /* ---------- Lista ---------- */
  // Guarda filtro, busca e altura da página para voltar exatamente de onde parou.
  let volta = { filtro: "todos", busca: "", y: 0, cod: "" };
  try { volta = { ...volta, ...JSON.parse(sessionStorage.getItem("malaquias-lista") || "{}") }; } catch (e) { /* começa do zero */ }
  let filtro = volta.filtro, busca = volta.busca;
  try { history.scrollRestoration = "manual"; } catch (e) { /* navegador antigo */ }
  function marcarPosicao() {
    if (!$("#lista")) return;
    Object.assign(volta, { filtro, busca, y: scrollY });
    try { sessionStorage.setItem("malaquias-lista", JSON.stringify(volta)); } catch (e) { /* idem */ }
  }
  addEventListener("pagehide", marcarPosicao);
  // Botão "Topo", no canto direito: aparece depois de rolar um pouco
  const irTopo = $("#ir-topo");
  irTopo.onclick = () => scrollTo({ top: 0, behavior: "smooth" });
  addEventListener("scroll", () => { irTopo.hidden = scrollY < 400; }, { passive: true });
  function voltarPosicao() {
    scrollTo(0, volta.y);
    const it = volta.cod && $(`[data-item="${CSS.escape(volta.cod)}"]`);
    if (!it) return;
    const r = it.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) it.scrollIntoView({ block: "center" });
    it.classList.add("recente");
  }
  const FILTROS = { todos: ["Todos", () => true], aluguel: ["Aluguel", (d) => d.finalidade === "Aluguel"], venda: ["Venda", (d) => d.finalidade === "Venda"], fora: ["Fora do site", (d) => d.mostrar === false] };
  const faltando = (d) => [[!(d.fotos || []).length, "fotos"], [!d.preco && !(d.finalidade === "Aluguel" && d.preco_desconto), "valor"], [!d.bairro, "bairro"], [!d.descricao, "descrição"]].filter((x) => x[0]).map((x) => x[1]);
  function precoTexto(d) {
    const al = d.finalidade === "Aluguel", v = (al && d.preco_desconto) || d.preco;
    return v ? "R$ " + fmt(v, true) + (al ? " por mês" : "") : "Valor: consulte";
  }
  function telaLista() {
    app.innerHTML = `<div class="cab"><h1>Imóveis</h1><a class="btn forte" href="#/novo">Cadastrar imóvel</a></div>
      <div class="filtros" id="filtros"></div>
      <div class="busca"><input type="search" id="busca" aria-label="Buscar imóvel" placeholder="Buscar por código, título, bairro ou rua" value="${esc(busca)}"></div>
      <div id="lista"></div>`;
    $("#busca").oninput = (e) => { busca = e.target.value; pintarLista(); };
    pintarLista();
  }
  function pintarLista() {
    $("#filtros").innerHTML = Object.entries(FILTROS).map(([k, [n, f]]) => `<button type="button" data-filtro="${k}" aria-pressed="${k === filtro}">${n} (${imoveis.filter((i) => f(i.d)).length})</button>`).join("");
    const q = semAcento(busca).split(/\s+/).filter(Boolean);
    const l = imoveis.filter(({ d }) => FILTROS[filtro][1](d) && q.every((p) => semAcento([d.codigo, d.titulo, d.bairro, d.cidade, d.endereco, d.numero, d.tipo].join(" ")).includes(p)));
    $("#lista").innerHTML = l.length ? l.map(({ d }) => {
      const f = faltando(d), h = "#/imovel/" + encodeURIComponent(d.codigo);
      return `<article class="item ${d.mostrar === false ? "fora" : ""}" data-item="${esc(d.codigo)}">
        <a class="foto" href="${h}" tabindex="-1" aria-hidden="true">${(d.fotos || [])[0] ? imagem(d.fotos[0]) : "Sem foto"}</a>
        <a class="info" href="${h}"><span class="meta">${esc(d.codigo)} · ${esc(d.finalidade)} · ${esc(d.tipo)}${d.selo ? ` · <strong>${esc(d.selo)}</strong>` : ""}</span><b>${esc(d.titulo)}</b>
          <span class="meta">${esc([d.bairro, d.cidade].filter(Boolean).join(", "))}</span><br><span class="valor">${esc(precoTexto(d))}</span>
          ${f.length ? `<br><span class="falta">Falta: ${f.join(", ")}</span>` : ""}</a>
        <div class="acoes">
          <button type="button" class="chave" role="switch" aria-checked="${d.mostrar !== false}" data-liga="mostrar" data-cod="${esc(d.codigo)}"><i></i>No site</button>
          <button type="button" class="chave" role="switch" aria-checked="${!!d.destaque}" data-liga="destaque" data-cod="${esc(d.codigo)}"><i></i>Destaque</button>
          <a class="btn" href="${h}">Editar</a>
        </div></article>`;
    }).join("") : `<p class="vazio">Nenhum imóvel encontrado.</p>`;
  }
  async function ligar(campo, cod) {
    const reg = imoveis.find((i) => i.d.codigo === cod); if (!reg || reg.ocupado) return;
    reg.ocupado = true;
    const antes = reg.d, d = copia(antes), novo = campo === "mostrar" ? antes.mostrar === false : !antes.destaque;
    d[campo] = novo; reg.d = d; pintarLista();
    $(`[data-liga="${campo}"][data-cod="${CSS.escape(cod)}"]`)?.focus();
    try {
      await salvarRegistro(reg, d, `Painel: ${cod} ${campo === "mostrar" ? (novo ? "no site" : "fora do site") : (novo ? "em destaque" : "sem destaque")}`);
      avisar(`${cod}: ${campo === "mostrar" ? (novo ? "volta para o site" : "sai do site") : (novo ? "entra nos destaques" : "sai dos destaques")} em 1 a 2 minutos.`);
    } catch (e) { reg.d = antes; if ($("#lista")) pintarLista(); tratar(e); }
    finally { reg.ocupado = false; }
  }

  /* ---------- Ficha (imóvel ou dados da imobiliária) ---------- */
  let aberto = null; // { tipo, reg, d, fotos, logo, original, erros, salvando }
  const instantaneo = () => JSON.stringify([aberto.d, aberto.fotos.map((f) => f.path || f.id), aberto.logo ? aberto.logo.path || aberto.logo.id : ""]);
  const mudou = () => !!aberto && instantaneo() !== aberto.original;

  const campo = (id, rot, html, o = {}) => {
    const er = aberto.erros[id];
    return `<div class="campo ${o.inteiro ? "inteiro" : ""} ${er ? "erro" : ""}"><label for="c-${id}">${rot}</label>${html}${o.ajuda ? `<p class="ajuda">${o.ajuda}</p>` : ""}${er ? `<p class="msg">${esc(er)}</p>` : ""}</div>`;
  };
  const txt = (id, rot, o = {}) => campo(id, rot, `<input id="c-${id}" data-c="${id}" value="${esc(aberto.d[id])}" placeholder="${o.ex ? "Ex.: " + esc(o.ex) : ""}" ${o.lista ? `list="l-${id}"` : ""} autocomplete="off">${o.lista ? `<datalist id="l-${id}">${o.lista.map((x) => `<option value="${esc(x)}">`).join("")}</datalist>` : ""}`, o);
  const area = (id, rot, o = {}) => campo(id, rot, `<textarea id="c-${id}" data-c="${id}" ${o.baixo ? 'style="min-height:100px"' : ""}>${esc(aberto.d[id])}</textarea>`, { inteiro: true, ...o });
  const din = (id, rot, o = {}) => campo(id, rot, `<div class="prefixo"><span>R$</span><input id="c-${id}" data-n="${id}" inputmode="decimal" value="${fmt(aberto.d[id], true)}" autocomplete="off"></div>`, o);
  const met = (id, rot, o = {}) => campo(id, rot, `<div class="sufixo"><input id="c-${id}" data-n="${id}" inputmode="decimal" value="${fmt(aberto.d[id])}" autocomplete="off"><span>m²</span></div>`, o);
  const passo = (id, rot) => campo(id, rot, `<div class="passo"><button type="button" data-soma="-1" data-de="${id}" aria-label="Diminuir ${esc(rot)}">−</button><input id="c-${id}" data-n="${id}" inputmode="numeric" value="${Number(aberto.d[id]) || 0}" autocomplete="off"><button type="button" data-soma="1" data-de="${id}" aria-label="Aumentar ${esc(rot)}">+</button></div>`);
  const sel = (id, rot, op, o = {}) => {
    const v = aberto.d[id] || "", l = v && !op.includes(v) ? [v, ...op] : op;
    return campo(id, rot, `<select id="c-${id}" data-c="${id}" ${o.refaz ? "data-refaz" : ""}>${o.vazio ? `<option value="">${o.vazio}</option>` : ""}${l.map((x) => `<option ${x === v ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>`, o);
  };
  const multi = (id, rot, op, ajuda) => {
    const v = aberto.d[id] || [], l = [...op, ...v.filter((x) => !op.includes(x))];
    return `<div class="inteiro" role="group" aria-label="${esc(rot)}"><span class="rotulo">${rot}</span>${ajuda ? `<p class="ajuda">${ajuda}</p>` : ""}<div class="opcoes">${l.map((x) => `<button type="button" data-multi="${id}" value="${esc(x)}" aria-pressed="${v.includes(x)}">${esc(x)}</button>`).join("")}</div></div>`;
  };
  const liga = (id, rot) => `<button type="button" class="chave" role="switch" aria-checked="${!!aberto.d[id]}" data-chave="${id}"><i></i>${rot}</button>`;

  function abrirImovel(reg) {
    const d = reg ? { ...copia(PADRAO), ...copia(reg.d) } : copia(PADRAO);
    aberto = { tipo: "imovel", reg, d, fotos: (d.fotos || []).map((p) => ({ path: p })), erros: {} };
    aberto.original = instantaneo();
    telaImovel(); scrollTo(0, 0);
  }
  // Mesmo imóvel para venda e locação: abre uma ficha nova já preenchida, só faltando o valor.
  function duplicar(reg) {
    const aluga = reg.d.finalidade !== "Aluguel";
    const d = { ...copia(PADRAO), ...copia(reg.d), finalidade: aluga ? "Aluguel" : "Venda", codigo: reg.d.codigo + (aluga ? "L" : "V"), selo: "", destaque: false, mostrar: true, preco: 0, preco_desconto: 0, iptu: 0 };
    aberto = { tipo: "imovel", reg: null, d, fotos: (d.fotos || []).map((p) => ({ path: p })), erros: {}, original: "" };
    telaImovel(); scrollTo(0, 0);
    avisar(`Cópia de ${reg.d.codigo} para ${aluga ? "locação" : "venda"}. Preencha o valor, confira a descrição e salve.`);
  }
  function blocoFotos(titulo, max, ajuda) {
    return `<section class="bloco"><div class="linha-entre"><h2>${titulo}</h2><span class="ajuda" id="conta-fotos"></span></div>
      <div class="solta" id="solta"><button type="button" class="btn" id="escolher">Escolher fotos</button><input type="file" id="arquivos" accept="image/*" multiple hidden>
      <p class="ajuda" style="margin:10px 0 0">${ajuda}</p></div><div class="fotos" id="fotos" data-max="${max}"></div></section>`;
  }
  function telaImovel() {
    const { d, reg, erros } = aberto, al = d.finalidade === "Aluguel", ve = d.finalidade === "Venda", terra = ehTerra(d.tipo);
    const bairros = [...new Set(imoveis.map((i) => i.d.bairro).filter(Boolean))].sort(), cidades = [...new Set(["Curitiba/PR", ...imoveis.map((i) => i.d.cidade).filter(Boolean)])];
    const maisAberto = $("#mais")?.open;
    app.innerHTML = `<a class="voltar" href="#/">← Voltar para a lista</a>
      <div class="linha-entre"><h1>${reg ? "Editar " + esc(reg.d.codigo) : "Cadastrar imóvel"}</h1>
      ${reg && reg.d.mostrar !== false ? `<a href="imovel.html?cod=${encodeURIComponent(reg.d.codigo)}" target="_blank" rel="noopener">Ver no site</a>` : ""}</div>
      ${reg ? `<a class="btn" href="#/duplicar/${encodeURIComponent(reg.d.codigo)}">Anunciar também para ${reg.d.finalidade === "Aluguel" ? "venda" : "locação"}</a>` : ""}

      <section class="bloco"><h2>O imóvel</h2><div class="grade">
        <div class="inteiro ${erros.finalidade ? "erro" : ""}" role="group" aria-label="Finalidade" id="c-finalidade" tabindex="-1"><div class="opcoes grandes">
          <button type="button" data-fin="Aluguel" aria-pressed="${al}">Para alugar</button><button type="button" data-fin="Venda" aria-pressed="${ve}">À venda</button></div>
          ${erros.finalidade ? `<p class="msg">${erros.finalidade}</p>` : ""}</div>
        ${sel("tipo", "Tipo", TIPOS, { vazio: "Escolha", refaz: true })}
        ${txt("codigo", "Código", { ex: "MGS-002" })}
        ${al || ve ? sel("selo", "Selo no anúncio", ["Novo", "Baixou o preço", al ? "Alugado" : "Vendido"], { vazio: "Sem selo", ajuda: `“Novo” e “Baixou o preço” somem em 30 dias. “${al ? "Alugado" : "Vendido"}” vai para o fim da lista, sem o valor, e sai do Chaves na Mão.` }) : ""}
        <div class="inteiro">${liga("mostrar", "Mostrar no site")}${liga("destaque", "Destaque na página inicial")}</div>
      </div></section>

      ${blocoFotos("Fotos", MAX_FOTOS, "Ou arraste as fotos para cá. A primeira é a capa. Fotos pesadas são diminuídas sozinhas.")}

      <section class="bloco"><h2>Valores</h2>${!al && !ve ? `<p class="ajuda">Escolha primeiro se é para alugar ou à venda.</p>` : `<div class="grade">
        ${al ? din("preco", "Aluguel cheio por mês") + din("preco_desconto", "Aluguel pagando em dia", { ajuda: "Deixe vazio se não houver desconto." }) + din("condominio", "Condomínio por mês") + din("iptu", "IPTU por mês") + din("seguro_incendio", "Seguro incêndio por mês") + din("outras_taxas", "Outras taxas por mês") + (d.outras_taxas || d.outras_taxas_desc ? txt("outras_taxas_desc", "Quais taxas", { ex: "Taxa de lixo" }) : "")
        : din("preco", "Preço de venda", { ajuda: "Vazio, o site mostra “Consulte”." }) + din("condominio", "Condomínio por mês") + din("iptu", "IPTU por ano")}
      </div>`}</section>

      <section class="bloco"><h2>Localização</h2><div class="grade">
        ${txt("endereco", "Rua", { ex: "Rua Pedro Eloy de Souza" })}${txt("numero", "Número", { ex: "123" })}${txt("bairro", "Bairro", { lista: bairros })}${txt("cidade", "Cidade", { lista: cidades })}
        <div class="inteiro">${liga("mostrar_numero", "Mostrar o número no anúncio")}</div>
        ${sel("mapa", "Mapa do Google no anúncio", ["Aproximada", "Exata"], { ajuda: "Aproximada: mostra só a região da rua e do bairro. Exata: aponta o número do imóvel (precisa do campo Número preenchido; o número aparece no mapa mesmo com “Mostrar o número” desligado)." })}
      </div></section>

      <section class="bloco"><h2>Tamanho e cômodos</h2><div class="grade">
        ${terra ? met("area_terreno", "Área do terreno") + met("area_util", "Área construída") : met("area_util", "Área útil ou construída") + met("area_terreno", "Área do terreno")}
        ${terra && d.tipo !== "Chácara" ? "" : passo("quartos", "Quartos") + passo("suites", "Suítes") + passo("banheiros", "Banheiros") + passo("vagas", "Vagas de garagem")}
        ${["Apartamento", "Kitnet", "Sala comercial"].includes(d.tipo) ? passo("andar", "Andar") : ""}
      </div></section>

      <section class="bloco"><h2>Anúncio</h2><div class="grade">
        ${txt("titulo", "Título", { inteiro: true, ex: "Casa com 3 quartos no Bairro Alto" })}
        <div class="inteiro"><button type="button" class="link" id="sugerir">Montar o título com os dados preenchidos</button></div>
        ${area("descricao", "Descrição", { ajuda: "Não precisa repetir o endereço aqui." })}
      </div></section>

      <details class="bloco" id="mais" ${maisAberto ? "open" : ""}><summary>Mais detalhes (opcional)</summary><div class="grade">
        ${terra ? "" : multi("comodidades", "O que o imóvel tem", COMODIDADES)}
        ${al ? multi("incluso", "Já incluso no aluguel", INCLUSO, "O que o inquilino não paga à parte.") + multi("garantias", "Garantias aceitas", GARANTIAS) + txt("disponivel", "Disponível a partir de", { ex: "Imediato" }) : ""}
        ${terra ? "" : sel("mobilia", "Mobília", ["Sem mobília", "Semimobiliado", "Mobiliado"]) + sel("pets", "Animais", ["Consultar", "Aceita", "Não aceita"])}
        ${ve ? sel("documentacao", "Documentação", DOCS, { vazio: "Não informar" }) + `<div class="inteiro">${liga("financiamento", "Aceita financiamento")}${liga("fgts", "Aceita FGTS")}${liga("permuta", "Aceita permuta")}</div>` : ""}
        ${txt("video", "Link do vídeo ou tour virtual", { inteiro: true, ex: "https://" })}
      </div></details>
      ${reg ? `<button type="button" class="btn perigo" id="excluir">Excluir este imóvel</button>` : ""}
      ${barraSalvar()}`;
    ligarFotos(); pintarFotos(); estado();
  }
  const barraSalvar = () => `<div class="salvar"><div class="larg"><span class="estado" id="estado" role="status"></span><div class="bts"><a class="btn" href="#/">Cancelar</a><button type="button" class="btn forte" id="salvar">Salvar</button></div></div></div>`;
  function estado() {
    const e = $("#estado"); if (!e || !aberto || aberto.salvando) return;
    const m = mudou(); e.textContent = m ? "Alterações ainda não salvas" : "Nada para salvar"; $("#salvar").disabled = !m;
  }

  /* Fotos da ficha */
  let seq = 0;
  function pintarFotos() {
    const cx = $("#fotos"); if (!cx) return;
    const n = aberto.fotos.length;
    $("#conta-fotos").textContent = `${n} de ${cx.dataset.max}`;
    cx.innerHTML = aberto.fotos.map((f, k) => `<div class="ft" draggable="true" data-k="${k}"><div class="im">${f.path ? imagem(f.path) : `<img src="${f.url}" alt="">`}${k === 0 ? `<span class="capa">${aberto.tipo === "imovel" ? "Capa" : "Primeira"}</span>` : ""}</div>
      <div class="bt"><button type="button" data-foto="antes" data-k="${k}" aria-label="Mover foto ${k + 1} para antes" ${k ? "" : "disabled"}>←</button><button type="button" data-foto="depois" data-k="${k}" aria-label="Mover foto ${k + 1} para depois" ${k < n - 1 ? "" : "disabled"}>→</button>${k ? `<button type="button" data-foto="capa" data-k="${k}">Capa</button>` : ""}<button type="button" data-foto="tirar" data-k="${k}" aria-label="Tirar foto ${k + 1}">Tirar</button></div></div>`).join("");
  }
  async function juntarFotos(arqs) {
    const dona = aberto, max = Number($("#fotos").dataset.max), ruins = [];
    for (const a of [...arqs]) {
      if (dona.fotos.length >= max) { ruins.push(`O limite é de ${max} fotos.`); break; }
      try { const blob = await (dona.tipo === "dados" ? preparar(a, 2560, .92) : preparar(a)), f = { blob, id: ++seq, url: URL.createObjectURL(blob) };
        dona.fotos.push(f); subirFoto(f).catch(() => { /* tenta de novo ao salvar */ }); }
      catch (e) { ruins.push(e.message); }
      if (aberto !== dona) return;
      pintarFotos(); estado();
    }
    if (ruins.length) avisar(ruins.slice(0, 2).join(" "), true);
  }
  function ligarFotos() {
    const solta = $("#solta"), arq = $("#arquivos"), cx = $("#fotos"); let de = null;
    $("#escolher").onclick = () => arq.click();
    arq.onchange = () => { const l = [...arq.files]; arq.value = ""; juntarFotos(l); };
    solta.ondragover = (e) => { e.preventDefault(); solta.classList.add("sobre"); };
    solta.ondragleave = () => solta.classList.remove("sobre");
    solta.ondrop = (e) => { e.preventDefault(); solta.classList.remove("sobre"); if (e.dataTransfer.files.length) juntarFotos(e.dataTransfer.files); };
    cx.ondragstart = (e) => { const f = e.target.closest(".ft"); if (!f) return; de = +f.dataset.k; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", ""); f.classList.add("arrastando"); };
    cx.ondragover = (e) => { if (de !== null) e.preventDefault(); };
    cx.ondragend = () => { de = null; pintarFotos(); };
    cx.ondrop = (e) => { const f = e.target.closest(".ft"); if (de === null || !f) return; e.preventDefault(); const [x] = aberto.fotos.splice(de, 1); aberto.fotos.splice(+f.dataset.k, 0, x); de = null; pintarFotos(); estado(); };
  }
  function mexerFoto(acao, k) {
    const l = aberto.fotos;
    if (acao === "tirar") l.splice(k, 1);
    else { const [x] = l.splice(k, 1); l.splice(acao === "capa" ? 0 : acao === "antes" ? k - 1 : k + 1, 0, x); }
    pintarFotos(); estado();
  }

  function sugerirTitulo() {
    const d = aberto.d, p = [d.tipo || "Imóvel"], m2 = ehTerra(d.tipo) ? d.area_terreno : 0;
    if (m2) p.push(`de ${fmt(m2)} m²`);
    if (!ehTerra(d.tipo) && d.quartos) p.push(`com ${d.quartos} ${d.quartos > 1 ? "quartos" : "quarto"}`);
    d.titulo = p.join(" ") + (d.bairro ? ` – ${d.bairro}` : "");
    $("#c-titulo").value = d.titulo; estado();
  }

  function conferir() {
    const { d, reg } = aberto, e = {};
    ["codigo", "titulo", "bairro", "cidade", "endereco", "numero"].forEach((k) => { d[k] = String(d[k] || "").trim(); });
    if (!d.finalidade) e.finalidade = "Escolha: para alugar ou à venda.";
    if (!d.tipo) e.tipo = "Escolha o tipo do imóvel.";
    if (!d.codigo) e.codigo = "Preencha o código.";
    else if (!/^[A-Za-z0-9][A-Za-z0-9-]*$/.test(d.codigo)) e.codigo = "Use só letras, números e hífen.";
    else if (imoveis.some((i) => i !== reg && semAcento(i.d.codigo) === semAcento(d.codigo))) e.codigo = "Já existe um imóvel com este código.";
    if (!d.titulo) e.titulo = "Preencha o título.";
    if (d.finalidade === "Aluguel" && d.preco && d.preco_desconto >= d.preco) e.preco_desconto = "Precisa ser menor que o aluguel cheio.";
    return e;
  }

  async function salvar() {
    if (!aberto || aberto.salvando) return;
    const a = aberto;
    if (a.tipo === "imovel") {
      a.erros = conferir();
      telaImovel();
      const p = Object.keys(a.erros)[0];
      if (p) { const c = $("#c-" + p); c.scrollIntoView({ block: "center" }); c.focus({ preventScroll: true }); avisar("Confira os campos marcados em vermelho.", true); return; }
    }
    a.salvando = true; $("#salvar").disabled = true;
    app.inert = true;
    const diz = (m) => { const e = $("#estado"); if (e) e.textContent = m; $("#salvar").textContent = m.length < 34 ? m : "Salvando…"; };
    try {
      if (a.tipo === "imovel") {
        const cod = a.d.codigo, novas = await enviarFotos(a.fotos, cod.toLowerCase(), diz), fotos = caminhos(a.fotos);
        diz("Salvando…");
        if ((a.d.selo || "") !== ((a.reg && a.reg.d.selo) || "")) a.d.selo_desde = a.d.selo ? new Date().toISOString().slice(0, 10) : "";
        const antes = a.reg ? a.reg.d : null, d = antes ? copia(antes) : {};
        // Mantém a ficha enxuta: campo que não existia e continua no valor padrão não é criado.
        for (const [k, v] of Object.entries({ ...a.d, fotos })) if (!antes || k in antes || JSON.stringify(v) !== JSON.stringify(PADRAO[k])) d[k] = v;
        const reg = a.reg || { arq: `imoveis/${cod.toLowerCase()}.json`, sha: null };
        await salvarRegistro(reg, d, `Painel: ${a.reg ? "altera" : "cadastra"} ${cod}`, novas);
        volta.cod = cod;
        if (!a.reg) imoveis.push(reg);
        ordenar();
        avisar(d.mostrar === false ? `${cod} salvo. Ele está fora do site.` : `${cod} salvo. Aparece no site em 1 a 2 minutos.`);
      } else {
        const novas = await enviarFotos(a.fotos, "topo", diz), fotos_topo = caminhos(a.fotos);
        diz("Salvando…");
        await salvarRegistro(config, { ...a.d, fotos_topo }, "Painel: altera dados da imobiliária", novas);
        avisar("Dados salvos. O site atualiza em 1 a 2 minutos.");
      }
      aberto = null; app.inert = false;
      if (location.hash === "#/" || !location.hash) rota(); else location.hash = "#/";
    } catch (e) {
      a.salvando = false; app.inert = false;
      if ($("#salvar")) $("#salvar").textContent = "Salvar";
      estado(); tratar(e);
    }
  }

  async function excluir() {
    const reg = aberto.reg, cod = reg.d.codigo;
    const r = await perguntar(`Excluir ${cod}?`, "O imóvel some do site e do painel. Se ele só foi alugado ou vendido, prefira tirar do site: a ficha fica guardada para usar de novo.", [["", "Cancelar"], ["fora", "Só tirar do site"], ["excluir", "Excluir", "perigo"]]);
    if (!r) return;
    try {
      app.inert = true;
      if (r === "fora") { const d = copia(reg.d); d.mostrar = false; await salvarRegistro(reg, d, `Painel: ${cod} fora do site`); avisar(`${cod} sai do site em 1 a 2 minutos.`); }
      else { await gravar(reg.arq, null, `Painel: exclui ${cod}`, () => reg.sha); imoveis = imoveis.filter((i) => i !== reg); avisar(`${cod} excluído.`); }
      aberto = null; location.hash = "#/";
    } catch (e) { tratar(e); } finally { app.inert = false; }
  }

  /* ---------- Dados da imobiliária ---------- */
  function abrirDados() {
    const d = copia(config.d);
    aberto = { tipo: "dados", d, fotos: (d.fotos_topo || []).map((p) => ({ path: p })), erros: {} };
    aberto.original = instantaneo();
    app.innerHTML = `<a class="voltar" href="#/">← Voltar para a lista</a><h1>Dados da imobiliária</h1>
      <section class="bloco"><h2>Contato</h2><div class="grade">
        ${txt("telefone", "Telefone")}${txt("whatsapp", "WhatsApp", { ajuda: "Só números, com 55 e DDD. Ex.: 554133676064" })}${txt("plantao", "Telefone do plantão")}${txt("email", "E-mail")}
        ${txt("endereco", "Endereço", { inteiro: true })}${txt("horario", "Horário de atendimento", { inteiro: true })}${txt("instagram", "Link do Instagram")}${txt("facebook", "Link do Facebook")}
      </div></section>
      <section class="bloco"><h2>Textos</h2><div class="grade">${txt("nome", "Nome da imobiliária")}${txt("creci", "CRECI")}${txt("slogan", "Frase curta do rodapé", { inteiro: true })}${area("chamada", "Frase da página inicial", { baixo: true })}${area("sobre", "Texto da página A Imobiliária")}</div></section>
      ${blocoFotos("Fotos do topo da página inicial", 6, "Use fotos na horizontal e grandes (2560 px de largura ou mais). Foto recebida pelo WhatsApp perde qualidade.")}
      ${barraSalvar()}`;
    ligarFotos(); pintarFotos(); estado(); scrollTo(0, 0);
  }

  /* ---------- Eventos ---------- */
  app.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const s = b.dataset;
    if (s.filtro) { filtro = s.filtro; pintarLista(); }
    else if (s.liga) ligar(s.liga, s.cod);
    else if (s.fin) { aberto.d.finalidade = s.fin; delete aberto.erros.finalidade; telaImovel(); $(`[data-fin="${s.fin}"]`).focus(); }
    else if (s.multi) { const l = aberto.d[s.multi] || [], v = b.value; aberto.d[s.multi] = l.includes(v) ? l.filter((x) => x !== v) : [...l, v]; b.setAttribute("aria-pressed", !l.includes(v)); estado(); }
    else if (s.chave) { aberto.d[s.chave] = !aberto.d[s.chave]; b.setAttribute("aria-checked", aberto.d[s.chave]); estado(); }
    else if (s.soma) { const v = Math.max(0, (Number(aberto.d[s.de]) || 0) + Number(s.soma)); aberto.d[s.de] = v; $("#c-" + s.de).value = v; estado(); }
    else if (s.foto) mexerFoto(s.foto, Number(s.k));
    else if (b.id === "salvar") salvar();
    else if (b.id === "sugerir") sugerirTitulo();
    else if (b.id === "excluir") excluir();
  });
  app.addEventListener("input", (e) => {
    const s = e.target.dataset; if (!aberto) return;
    if (s.c) { aberto.d[s.c] = e.target.value; if ("refaz" in s) { delete aberto.erros[s.c]; telaImovel(); $("#c-" + s.c).focus(); } }
    else if (s.n) aberto.d[s.n] = lerNumero(e.target.value);
    else return;
    const id = s.c || s.n, cx = e.target.closest(".erro");
    if (cx) { delete aberto.erros[id]; cx.classList.remove("erro"); $(".msg", cx)?.remove(); }
    estado();
  });
  app.addEventListener("change", (e) => {
    const n = e.target.dataset.n; if (!n || !aberto) return;
    e.target.value = e.target.closest(".passo") ? aberto.d[n] : fmt(aberto.d[n], !!e.target.closest(".prefixo"));
    if (n === "outras_taxas" && !!aberto.d[n] !== !!$("#c-outras_taxas_desc")) { telaImovel(); $("#c-outras_taxas_desc")?.focus(); }
  });
  $("#bloquear").onclick = async () => {
    if (mudou() && await perguntar("Bloquear o painel?", "Você tem alterações que ainda não foram salvas. Se bloquear agora, elas serão perdidas.", [["", "Cancelar"], ["sim", "Bloquear mesmo assim", "forte"]]) !== "sim") return;
    if (aberto) aberto = null; bloquear();
  };
  $("#sair").onclick = async () => {
    if (await perguntar("Sair do painel?", "Para entrar de novo neste aparelho você vai precisar da chave de acesso.", [["", "Cancelar"], ["sim", "Sair", "forte"]]) === "sim") { guardar(""); carregado = false; aberto = null; telaEntrar(); }
  };
  addEventListener("beforeunload", (e) => { if (mudou()) e.preventDefault(); });

  /* ---------- Navegação ---------- */
  let ultimo = location.hash || "#/";
  function rota() {
    if (!chave) return telaInicial();
    if (!carregado) return iniciar();
    marcarPosicao();
    ultimo = location.hash || "#/";
    $("#nav").hidden = false;
    document.querySelectorAll("[data-aba]").forEach((a) => a.classList.toggle("ativo", (a.dataset.aba === "dados") === (ultimo === "#/dados")));
    if (ultimo === "#/novo") return abrirImovel(null);
    if (ultimo === "#/dados") return abrirDados();
    if (ultimo.startsWith("#/imovel/")) {
      let cod = ""; try { cod = decodeURIComponent(ultimo.slice(9)); } catch (e) { /* endereço quebrado */ }
      const reg = imoveis.find((i) => i.d.codigo === cod);
      if (reg) { volta.cod = cod; return abrirImovel(reg); }
    }
    if (ultimo.startsWith("#/duplicar/")) {
      let cod = ""; try { cod = decodeURIComponent(ultimo.slice(11)); } catch (e) { /* endereço quebrado */ }
      const reg = imoveis.find((i) => i.d.codigo === cod);
      if (reg) return duplicar(reg);
    }
    aberto = null; telaLista(); voltarPosicao();
  }
  addEventListener("hashchange", async () => {
    if ((location.hash || "#/") === ultimo) return;
    if (aberto && aberto.salvando) { history.replaceState(null, "", ultimo); return; }
    if (mudou()) {
      const quer = location.hash;
      history.replaceState(null, "", ultimo);
      const r = await perguntar("Sair sem salvar?", "As alterações desta ficha ainda não foram salvas.", [["", "Continuar editando", "forte"], ["sair", "Sair sem salvar", "perigo"]]);
      if (r !== "sair") return;
      aberto = null; history.replaceState(null, "", quer || "#/");
    }
    rota();
  });
  async function iniciar() {
    reiniciaRelogio();
    app.innerHTML = `<p class="vazio">Carregando os imóveis…</p>`;
    try { await carregar(); rota(); }
    catch (e) {
      if (e.status === 401 || e.status === 403) { guardar(""); return telaEntrar(e.message); }
      app.innerHTML = `<div class="vazio"><p>${esc(e.message)}</p><button type="button" class="btn" id="denovo">Tentar de novo</button></div>`;
      $("#denovo").onclick = iniciar;
    }
  }
  rota();
})();
