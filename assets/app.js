/* Imobiliária Malaquias — funções comuns do site.
   Os dados vêm de dados/config.json e dados/imoveis.json, que são
   editados pelo painel (Pages CMS). Não é preciso mexer neste arquivo
   para cadastrar ou alterar imóveis. */
const App = (() => {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const n = (v) => Number(v) || 0;
  const numero = (v) => n(v).toLocaleString("pt-BR", { maximumFractionDigits: 2 });
  const brl = (v) => n(v) > 0 ? n(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 0, maximumFractionDigits: n(v) % 1 ? 2 : 0 }) : "";
  const digitos = (s) => String(s || "").replace(/\D/g, "");
  const slug = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

  // Caminho de imagem: aceita "/uploads/x.jpg" (do painel), "uploads/x.jpg" ou link https.
  const img = (p) => {
    p = String(p || "").trim();
    if (!p) return "";
    if (/^https:\/\//i.test(p)) return p;
    if (/^[a-z]+:/i.test(p)) return "";
    return p.replace(/^\/+/, "");
  };

  // Miniatura: versão menor da foto, gerada automaticamente na pasta miniaturas/.
  // Se ainda não existir (foto acabou de ser enviada), a página usa a foto original.
  const mini = (p) => { const u = img(p); return /^uploads\//.test(u) ? "miniaturas/" + u.slice(8) : u; };
  const foto = (p, alt = "", extra = "", usarMini = true) => {
    const o = img(p), m = usarMini ? mini(p) : o;
    return `<img src="${esc(m)}"${m !== o ? ` data-orig="${esc(o)}" onerror="App.semMini(this)"` : ""} alt="${esc(alt)}" ${extra}>`;
  };
  const semMini = (el) => { if (el.dataset.orig && !el.src.endsWith(el.dataset.orig)) el.src = el.dataset.orig; };
  const celular = () => matchMedia("(max-width: 900px)").matches;

  const svg = (d, extra = "") => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
  const icones = {
    zap: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>',
    cama: svg('<path d="M3 18V7M3 13h18v5M21 13a3 3 0 0 0-3-3h-7v3M7 10.5a1.5 1.5 0 1 1 0 .01"/>'),
    carro: svg('<path d="M5 16v2M19 16v2M3 16h18v-4l-2-5H5l-2 5v4ZM3 12h18M7 14h.01M17 14h.01"/>'),
    area: svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
    banho: svg('<path d="M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-3ZM6 12V6a2 2 0 0 1 4 0M7 19l-1 2M17 19l1 2"/>'),
    casa: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M10 30 32 12l22 18M16 26v26h32V26M27 52V38h10v14"/></svg>',
    terreno: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M6 48h52M10 48l12-18 8 10 8-14 16 22M44 14a4 4 0 1 1 0 .01"/></svg>',
    galpao: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M8 52V24l24-12 24 12v28M8 52h48M20 52V34h24v18M20 40h24M20 46h24"/></svg>',
    local: svg('<path d="M12 21s7-6 7-12a7 7 0 1 0-14 0c0 6 7 12 7 12Z"/><circle cx="12" cy="9" r="2.5"/>'),
    fone: svg('<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z"/>'),
    email: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
    relogio: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    grafico: svg('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    megafone: svg('<path d="M3 10v4h4l6 4V6L7 10H3ZM17 8a5 5 0 0 1 0 8M20 5a9 9 0 0 1 0 14"/>'),
    chave: svg('<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M14 9l2 2"/>'),
    escudo: svg('<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z"/><path d="m9 12 2 2 4-4"/>'),
  };

  const ehTerra = (tipo) => /terreno|area|chacara|sitio|fazenda/.test(slug(tipo));
  const iconeTipo = (tipo) => {
    const t = slug(tipo);
    if (ehTerra(t)) return icones.terreno;
    if (/barracao|galpao|sala|loja|comercial/.test(t)) return icones.galpao;
    return icones.casa;
  };
  const semFoto = (tipo) => `<div class="sem-foto">${iconeTipo(tipo)}<span>Fotos em breve</span></div>`;

  let _config, _imoveis;
  async function carregarJSON(url) {
    const r = await fetch(url, { cache: "no-cache" });
    if (!r.ok) throw new Error("Não foi possível carregar " + url);
    return r.json();
  }
  async function config() { return _config ??= await carregarJSON("dados/config.json"); }
  async function imoveis() {
    if (!_imoveis) {
      const lista = await carregarJSON("dados/imoveis.json");
      _imoveis = (Array.isArray(lista) ? lista : []).filter((i) => i && i.mostrar !== false && i.codigo);
    }
    return _imoveis;
  }

  const linkZap = (cfg, msg) => `https://wa.me/${digitos(cfg.whatsapp)}?text=${encodeURIComponent(msg || "Olá! Vim pelo site da " + cfg.nome + ".")}`;
  const cidadeCurta = (c) => String(c || "").split("/")[0];
  const local = (i) => [i.bairro, cidadeCurta(i.cidade)].filter(Boolean).filter((v, k, a) => a.indexOf(v) === k).join(", ");
  const ehAluguel = (i) => slug(i.finalidade) === "aluguel";
  const capa = (i) => img((i.fotos || [])[0]);

  // Aluguel com desconto de pontualidade: vale o desconto só se for menor que o valor cheio
  const desconto = (i) => ehAluguel(i) && n(i.preco_desconto) > 0 && (!n(i.preco) || n(i.preco_desconto) < n(i.preco)) ? n(i.preco_desconto) : 0;
  const valorBase = (i) => desconto(i) || n(i.preco);

  // Selo escolhido no painel. "Novo" e "Baixou o preço" somem sozinhos depois de 30 dias.
  const encerrado = (i) => /^(alugado|vendido)$/.test(slug(i.selo));
  const selo = (i) => {
    if (!i.selo || encerrado(i)) return i.selo || "";
    const d = Date.parse(i.selo_desde);
    return d && Date.now() - d > 30 * 864e5 ? "" : i.selo;
  };
  // Página própria do imóvel (criada pela automação), que mostra foto e valor no WhatsApp
  const link = (i) => `imovel/${encodeURIComponent(String(i.codigo).toLowerCase())}.html`;

  function precoHTML(i) {
    const p = brl(valorBase(i));
    if (!p) return "Consulte";
    return ehAluguel(i) ? `${p} <small>/mês</small>` : p;
  }

  // Linha pequena abaixo do preço: "pagando em dia · sem desconto R$ 2.000"
  function precoObs(i) {
    if (!desconto(i)) return "";
    return `pagando em dia${n(i.preco) ? " · sem desconto " + brl(i.preco) : ""}`;
  }

  // Custos mensais do aluguel (ou condomínio/IPTU da venda) e total
  function custos(i) {
    const al = ehAluguel(i), c = [];
    if (al && valorBase(i)) c.push([desconto(i) ? "Aluguel pagando em dia" : "Aluguel", valorBase(i)]);
    if (n(i.condominio)) c.push([al ? "Condomínio" : "Condomínio por mês", n(i.condominio)]);
    if (n(i.iptu)) c.push([al ? "IPTU" : "IPTU por ano", n(i.iptu)]);
    if (al && n(i.seguro_incendio)) c.push(["Seguro incêndio", n(i.seguro_incendio)]);
    if (al && n(i.outras_taxas)) c.push([String(i.outras_taxas_desc || "").trim() || "Outras taxas", n(i.outras_taxas)]);
    const total = al && c.length > 1 ? c.reduce((t, [, v]) => t + v, 0) : 0;
    return { linhas: c, total };
  }

  function specsHTML(i) {
    const s = [];
    if (n(i.quartos)) s.push(`<span title="Quartos">${icones.cama}${n(i.quartos)} ${n(i.quartos) > 1 ? "quartos" : "quarto"}</span>`);
    if (n(i.vagas)) s.push(`<span title="Vagas">${icones.carro}${n(i.vagas)} ${n(i.vagas) > 1 ? "vagas" : "vaga"}</span>`);
    const a = ehTerra(i.tipo) ? (n(i.area_terreno) || n(i.area_util)) : (n(i.area_util) || n(i.area_terreno));
    if (a) s.push(`<span title="Área">${icones.area}${numero(a)} m²</span>`);
    return s.length ? `<div class="specs">${s.join("")}</div>` : "";
  }

  function cartao(i) {
    const c = capa(i);
    return `<a class="cartao surge ${encerrado(i) ? "encerrado" : ""}" href="${link(i)}">
      <div class="cartao-foto">
        ${c ? foto(c, i.titulo, 'loading="lazy" decoding="async"') : semFoto(i.tipo)}
        <span class="etiqueta ${ehAluguel(i) ? "aluguel" : ""}">${ehAluguel(i) ? "Aluguel" : "Venda"}</span>
        ${selo(i) ? `<span class="selo-imovel">${esc(selo(i))}</span>` : ""}
        <span class="cod">${esc(i.codigo)}</span>
      </div>
      <div class="cartao-corpo">
        <div class="cartao-local">${esc(i.tipo)} · ${esc(local(i))}</div>
        <h3>${esc(i.titulo)}</h3>
        ${specsHTML(i)}
        <div class="preco">${encerrado(i) ? esc(i.selo) : precoHTML(i)}${!encerrado(i) && precoObs(i) ? `<span class="preco-obs">${esc(precoObs(i))}</span>` : ""}</div>
      </div>
    </a>`;
  }

  function marcaHTML(cfg) {
    const logo = img(cfg.logo);
    if (logo) return `<img src="${esc(logo)}" alt="${esc(cfg.nome)}">`;
    const partes = String(cfg.nome || "").split(" ");
    const ultimo = partes.pop();
    return `<span class="marca-nome">${esc(ultimo)}<small>${esc(partes.join(" ") || "Imobiliária")}</small></span>`;
  }

  // Faz os elementos com a classe "surge" aparecerem suavemente ao rolar a página
  let observador;
  function animar(raiz = document) {
    const els = raiz.querySelectorAll(".surge:not(.visivel)");
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("visivel")); return; }
    observador ??= new IntersectionObserver((entradas) => entradas.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("visivel"); observador.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach((e) => observador.observe(e));
  }

  async function montarTopoERodape() {
    const cfg = await config();
    let lista = [];
    try { lista = await imoveis(); } catch (e) { /* a página trata o erro */ }
    const pagina = document.body.dataset.pagina;
    const fin = new URLSearchParams(location.search).get("finalidade");
    const ativo = (nome) => (nome === pagina || (pagina === "imoveis" && nome === fin)) ? "ativo" : "";

    const topo = document.getElementById("topo");
    topo.innerHTML = `
      <div class="container">
        <a class="marca" href="index.html">${marcaHTML(cfg)}</a>
        <nav class="menu" id="menu">
          <a class="${ativo("inicio")}" href="index.html">Home</a>
          <a class="${ativo("venda")}" href="imoveis.html?finalidade=venda">Comprar</a>
          <a class="${ativo("aluguel")}" href="imoveis.html?finalidade=aluguel">Alugar</a>
          <a class="${ativo("anuncie")} so-celular" href="anuncie.html">Anuncie seu imóvel</a>
          <a class="${ativo("empresa")}" href="empresa.html">A Imobiliária</a>
          <a class="${ativo("contato")}" href="contato.html">Contato</a>
        </nav>
        <div class="topo-acoes">
          <a class="btn btn-linha" href="anuncie.html">Anuncie seu imóvel</a>
          <a class="icone-zap" href="${esc(linkZap(cfg))}" target="_blank" rel="noopener" aria-label="WhatsApp">${icones.zap}</a>
        </div>
        <button class="menu-botao" aria-label="Abrir menu" aria-expanded="false">${icones.menu}</button>
      </div>`;
    const botao = topo.querySelector(".menu-botao");
    botao.addEventListener("click", () => {
      const aberto = document.getElementById("menu").classList.toggle("aberto");
      botao.setAttribute("aria-expanded", aberto);
    });
    const marcarRolagem = () => topo.classList.toggle("rolou", scrollY > 10);
    addEventListener("scroll", marcarRolagem, { passive: true });
    marcarRolagem();

    // Cidades com imóveis, para o rodapé
    const contagem = {};
    lista.forEach((i) => { const c = cidadeCurta(i.cidade); if (c) contagem[c] = (contagem[c] || 0) + 1; });
    const cidades = Object.entries(contagem).sort((a, b) => b[1] - a[1]).slice(0, 6);

    const rede = (url, nome) => /^https:\/\//i.test(url || "") ? `<li><a href="${esc(url)}" target="_blank" rel="noopener">${nome}</a></li>` : "";
    const anos = new Date().getFullYear() - 1993;
    document.getElementById("rodape").innerHTML = `
      <div class="container">
        <div>
          <div class="nome">${esc(cfg.nome)}</div>
          <p>${esc(cfg.slogan)}</p>
          <div class="selos"><span>${esc(cfg.creci)}</span><span>${anos} anos de mercado</span></div>
        </div>
        <div>
          <h3>Navegue</h3>
          <ul>
            <li><a href="imoveis.html?finalidade=venda">Imóveis à venda</a></li>
            <li><a href="imoveis.html?finalidade=aluguel">Imóveis para alugar</a></li>
            <li><a href="avise.html">Avise-me quando aparecer</a></li>
            <li><a href="anuncie.html">Anuncie seu imóvel</a></li>
            <li><a href="empresa.html">A Imobiliária</a></li>
            <li><a href="contato.html">Contato</a></li>
          </ul>
        </div>
        <div>
          <h3>Cidades</h3>
          <ul>${cidades.map(([c]) => `<li><a href="imoveis.html?local=${encodeURIComponent(c)}">${esc(c)}</a></li>`).join("")}</ul>
        </div>
        <div>
          <h3>Contato</h3>
          <ul>
            <li><a href="tel:+55${digitos(cfg.telefone)}">${esc(cfg.telefone)}</a></li>
            ${cfg.plantao ? `<li>Plantão <a href="tel:+55${digitos(cfg.plantao)}">${esc(cfg.plantao)}</a></li>` : ""}
            <li><a href="mailto:${esc(cfg.email)}">${esc(cfg.email)}</a></li>
            <li>${esc(cfg.endereco)}</li>
            ${rede(cfg.instagram, "Instagram")}
            ${rede(cfg.facebook, "Facebook")}
          </ul>
        </div>
        <div class="rodape-base">
          <span>© ${new Date().getFullYear()} ${esc(cfg.nome)} · ${esc(cfg.creci)}</span>
          <a href="painel.html">Área do corretor</a>
        </div>
      </div>`;

    const zap = document.createElement("a");
    zap.className = "zap-flutuante";
    zap.href = linkZap(cfg);
    zap.target = "_blank";
    zap.rel = "noopener";
    zap.setAttribute("aria-label", "Falar no WhatsApp");
    zap.innerHTML = icones.zap;
    document.body.appendChild(zap);

    // Botão "voltar ao topo": aparece depois de rolar um pouco a página
    const subir = document.createElement("button");
    subir.type = "button";
    subir.className = "subir";
    subir.setAttribute("aria-label", "Voltar ao topo");
    subir.innerHTML = svg('<path d="M12 19V5M5 12l7-7 7 7"/>');
    subir.addEventListener("click", () => scrollTo({ top: 0, behavior: "smooth" }));
    document.body.appendChild(subir);
    const mostrarSubir = () => subir.classList.toggle("visivel", scrollY > 600);
    addEventListener("scroll", mostrarSubir, { passive: true });
    mostrarSubir();
    return cfg;
  }

  // Grupos de tipos usados nas categorias da página inicial
  const GRUPOS = {
    casas: { nome: "Casas", tipos: ["Casa"] },
    sobrados: { nome: "Sobrados", tipos: ["Sobrado", "Sobrado em condomínio"] },
    apartamentos: { nome: "Apartamentos", tipos: ["Apartamento", "Kitnet"] },
    terrenos: { nome: "Terrenos", tipos: ["Terreno"] },
    rurais: { nome: "Chácaras e áreas", tipos: ["Chácara", "Área"] },
    comerciais: { nome: "Comerciais", tipos: ["Barracão/Galpão", "Sala comercial", "Loja"] },
  };

  return { GRUPOS, mini, foto, semMini, celular, esc, n, numero, brl, digitos, slug, img, icones, semFoto, ehTerra, config, imoveis, linkZap, local, cidadeCurta, ehAluguel, encerrado, selo, link, capa, desconto, valorBase, precoHTML, precoObs, custos, specsHTML, cartao, animar, montarTopoERodape };
})();
