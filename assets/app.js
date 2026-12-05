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

  const icones = {
    zap: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>',
    cama: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 18V7M3 13h18v5M21 13a3 3 0 0 0-3-3h-7v3M7 10.5a1.5 1.5 0 1 1 0 .01"/></svg>',
    carro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 16v2M19 16v2M3 16h18v-4l-2-5H5l-2 5v4ZM3 12h18M7 14h.01M17 14h.01"/></svg>',
    area: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    casa: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" aria-hidden="true"><path d="M10 30 32 12l22 18M16 26v26h32V26M27 52V38h10v14"/></svg>',
    terreno: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" aria-hidden="true"><path d="M6 48h52M10 48l12-18 8 10 8-14 16 22M44 14a4 4 0 1 1 0 .01"/></svg>',
    galpao: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" aria-hidden="true"><path d="M8 52V24l24-12 24 12v28M8 52h48M20 52V34h24v18M20 40h24M20 46h24"/></svg>',
    local: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 21s7-6 7-12a7 7 0 1 0-14 0c0 6 7 12 7 12Z"/><circle cx="12" cy="9" r="2.5"/></svg>',
    fone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z"/></svg>',
    email: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    relogio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  };

  const iconeTipo = (tipo) => {
    const t = slug(tipo);
    if (/terreno|area|chacara|sitio|fazenda/.test(t)) return icones.terreno;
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
  const local = (i) => [i.bairro, i.cidade].filter(Boolean).join(", ");
  const ehAluguel = (i) => slug(i.finalidade) === "aluguel";

  function precoHTML(i) {
    const p = brl(i.preco);
    if (!p) return "Consulte";
    return ehAluguel(i) ? `${p} <small>/mês</small>` : p;
  }

  function specsHTML(i) {
    const s = [];
    if (n(i.quartos)) s.push(`<span title="Quartos">${icones.cama}${n(i.quartos)} ${n(i.quartos) > 1 ? "quartos" : "quarto"}</span>`);
    if (n(i.vagas)) s.push(`<span title="Vagas">${icones.carro}${n(i.vagas)} ${n(i.vagas) > 1 ? "vagas" : "vaga"}</span>`);
    const terra = /terreno|area|chacara|sitio|fazenda/.test(slug(i.tipo));
    const a = terra ? (n(i.area_terreno) || n(i.area_util)) : (n(i.area_util) || n(i.area_terreno));
    if (a) s.push(`<span title="Área">${icones.area}${numero(a)} m²</span>`);
    return s.length ? `<div class="specs">${s.join("")}</div>` : "";
  }

  function cartao(i) {
    const foto = img((i.fotos || [])[0]);
    return `<a class="cartao" href="imovel.html?cod=${encodeURIComponent(i.codigo)}">
      <div class="cartao-foto">
        ${foto ? `<img src="${esc(foto)}" alt="${esc(i.titulo)}" loading="lazy">` : semFoto(i.tipo)}
        <span class="etiqueta ${ehAluguel(i) ? "aluguel" : ""}">${ehAluguel(i) ? "Aluguel" : "Venda"}</span>
        <span class="cod">Cód. ${esc(i.codigo)}</span>
      </div>
      <div class="cartao-corpo">
        <div class="cartao-local">${esc(i.tipo)} · ${esc(local(i))}</div>
        <h3>${esc(i.titulo)}</h3>
        <div class="preco">${precoHTML(i)}</div>
        ${specsHTML(i)}
      </div>
    </a>`;
  }

  function marcaHTML(cfg) {
    const logo = img(cfg.logo);
    if (logo) return `<img src="${esc(logo)}" alt="${esc(cfg.nome)}">`;
    const partes = String(cfg.nome || "").split(" ");
    const ultimo = partes.pop();
    return `<span class="marca-sinal">${esc((ultimo || "M")[0])}</span>
      <span class="marca-nome">${esc(ultimo)}<small>${esc(partes.join(" ") || "Imobiliária")}</small></span>`;
  }

  async function montarTopoERodape() {
    const cfg = await config();
    const pagina = document.body.dataset.pagina;
    const fin = new URLSearchParams(location.search).get("finalidade");
    const ativo = (nome) => (nome === pagina || (pagina === "imoveis" && nome === fin)) ? "ativo" : "";
    document.getElementById("topo").innerHTML = `
      <div class="container">
        <a class="marca" href="index.html">${marcaHTML(cfg)}</a>
        <nav class="menu" id="menu">
          <a class="${ativo("inicio")}" href="index.html">Início</a>
          <a class="${ativo("aluguel")}" href="imoveis.html?finalidade=aluguel">Alugar</a>
          <a class="${ativo("venda")}" href="imoveis.html?finalidade=venda">Comprar</a>
          <a class="${ativo("empresa")}" href="empresa.html">A Imobiliária</a>
          <a class="${ativo("contato")}" href="contato.html">Contato</a>
        </nav>
        <a class="btn btn-zap" href="${esc(linkZap(cfg))}" target="_blank" rel="noopener">${icones.zap}WhatsApp</a>
        <button class="menu-botao" aria-label="Abrir menu" aria-expanded="false">${icones.menu}</button>
      </div>`;
    const botao = document.querySelector(".menu-botao");
    botao.addEventListener("click", () => {
      const aberto = document.getElementById("menu").classList.toggle("aberto");
      botao.setAttribute("aria-expanded", aberto);
    });

    const rede = (url, nome) => /^https:\/\//i.test(url || "") ? `<li><a href="${esc(url)}" target="_blank" rel="noopener">${nome}</a></li>` : "";
    document.getElementById("rodape").innerHTML = `
      <div class="container">
        <div>
          <h3>${esc(cfg.nome)}</h3>
          <p>${esc(cfg.slogan)}</p>
          <p>${esc(cfg.endereco)}<br>${esc(cfg.creci)}</p>
        </div>
        <div>
          <h3>Fale com a gente</h3>
          <ul>
            <li><a href="tel:+55${digitos(cfg.telefone)}">${esc(cfg.telefone)}</a></li>
            ${cfg.plantao ? `<li>Plantão: <a href="tel:+55${digitos(cfg.plantao)}">${esc(cfg.plantao)}</a></li>` : ""}
            <li><a href="${esc(linkZap(cfg))}" target="_blank" rel="noopener">WhatsApp</a></li>
            <li><a href="mailto:${esc(cfg.email)}">${esc(cfg.email)}</a></li>
          </ul>
        </div>
        <div>
          <h3>Navegue</h3>
          <ul>
            <li><a href="imoveis.html?finalidade=aluguel">Imóveis para alugar</a></li>
            <li><a href="imoveis.html?finalidade=venda">Imóveis à venda</a></li>
            ${rede(cfg.instagram, "Instagram")}
            ${rede(cfg.facebook, "Facebook")}
          </ul>
        </div>
        <div class="rodape-base">
          <span>© ${new Date().getFullYear()} ${esc(cfg.nome)} · ${esc(cfg.creci)}</span>
          <a href="https://app.pagescms.org" target="_blank" rel="noopener">Área do corretor</a>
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
    return cfg;
  }

  return { esc, n, numero, brl, digitos, slug, img, icones, semFoto, config, imoveis, linkZap, local, ehAluguel, precoHTML, specsHTML, cartao, montarTopoERodape };
})();
