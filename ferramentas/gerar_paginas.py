"""Cria uma página por imóvel em imovel/<código>.html a partir do modelo imovel.html.
Serve para o link mandado no WhatsApp e nas redes mostrar foto, título e valor.
Roda sozinho na automação do site; não edite a pasta imovel/ à mão."""
import glob, json, os, re
from html import escape
from urllib.parse import quote

BASE = "https://www.imobiliariamalaquias.com.br"
n = lambda v: float(v or 0)

def reais(v):
    s = f"{v:,.2f}".replace(",", "_").replace(".", ",").replace("_", ".")
    return "R$ " + (s[:-3] if s.endswith(",00") else s)

def resumo(d):
    aluguel = d.get("finalidade") == "Aluguel"
    preco, desc = n(d.get("preco")), n(d.get("preco_desconto"))
    if aluguel and desc and (not preco or desc < preco):
        preco = desc
    selo = str(d.get("selo") or "")
    if selo in ("Alugado", "Vendido"):
        valor = selo
    else:
        valor = reais(preco) + ("/mês" if aluguel else "") if preco else ""
    plural = lambda c, um, mais: [f"{int(n(d.get(c)))} {um if n(d.get(c)) == 1 else mais}"] if n(d.get(c)) else []
    area = n(d.get("area_terreno")) or n(d.get("area_util")) if d.get("tipo") in ("Terreno", "Área", "Chácara") else n(d.get("area_util")) or n(d.get("area_terreno"))
    itens = [f"{d.get('tipo') or 'Imóvel'} {'para alugar' if aluguel else 'à venda'}"]
    itens += plural("quartos", "quarto", "quartos") + plural("vagas", "vaga", "vagas")
    if area:
        itens.append(f"{area:,.2f}".replace(",", "_").replace(".", ",").replace("_", ".").removesuffix(",00") + " m²")
    itens.append(", ".join(dict.fromkeys(x for x in (d.get("bairro"), str(d.get("cidade") or "").split("/")[0]) if x)))
    return valor, " · ".join(x for x in itens if x) + f" · Código {d['codigo']}"

def capa(d):
    for f in (d.get("fotos") or [])[:1]:
        f = str(f).lstrip("/")
        for c in ("miniaturas/" + f[8:] if f.startswith("uploads/") else f, f):
            if os.path.exists(c):
                return f"{BASE}/{quote(c)}"
    return f"{BASE}/{quote('miniaturas/curitiba/cidade-por-do-sol.jpg')}"

modelo = open("imovel.html", encoding="utf-8").read()
os.makedirs("imovel", exist_ok=True)
feitas = set()
for arq in sorted(glob.glob("imoveis/*.json")):
    try:
        d = json.load(open(arq, encoding="utf-8"))
        if d.get("mostrar") is False or not re.fullmatch(r"[A-Za-z0-9-]+", d.get("codigo") or ""):
            continue
        nome = d["codigo"].lower() + ".html"
        valor, texto = resumo(d)
        titulo = str(d.get("titulo") or d["codigo"]).strip()
        previa = f"{titulo} | {valor}" if valor else titulo
        e = lambda s: escape(s, quote=True)
        cab = "\n".join([
            f"<title>{e(titulo)} – {e(d['codigo'])} | Imobiliária Malaquias</title>",
            f'<meta name="description" content="{e(texto)}">',
            f'<link rel="canonical" href="{BASE}/imovel/{nome}">',
            '<meta property="og:type" content="website">',
            '<meta property="og:locale" content="pt_BR">',
            '<meta property="og:site_name" content="Imobiliária Malaquias">',
            f'<meta property="og:title" content="{e(previa)}">',
            f'<meta property="og:description" content="{e(texto)}">',
            f'<meta property="og:url" content="{BASE}/imovel/{nome}">',
            f'<meta property="og:image" content="{e(capa(d))}">',
            '<meta name="twitter:card" content="summary_large_image">',
        ])
        p = modelo.replace('<html lang="pt-BR">', f'<html lang="pt-BR" data-cod="{e(d["codigo"])}">', 1)
        p = p.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="/">', 1)
        p, k = re.subn(r"<title>.*?</title>", lambda m: cab, p, count=1, flags=re.S)
        if not k:
            raise ValueError("modelo sem <title>")
        with open("imovel/" + nome, "w", encoding="utf-8") as f:
            f.write(p)
        feitas.add(nome)
    except Exception as x:
        print("Página não criada:", arq, x)
for f in os.listdir("imovel"):
    if f.endswith(".html") and f not in feitas:
        os.remove("imovel/" + f)
print(f"Páginas de imóveis: {len(feitas)}")

# Lista de páginas para o Google (sitemap.xml)
fixas = ["", "imoveis.html", "imoveis.html?finalidade=venda", "imoveis.html?finalidade=aluguel", "anuncie.html", "avise.html", "empresa.html", "contato.html"]
urls = [f"{BASE}/{p}" for p in fixas] + [f"{BASE}/imovel/{f}" for f in sorted(feitas)]
with open("sitemap.xml", "w", encoding="utf-8") as f:
    f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
            + "".join(f"  <url><loc>{escape(u)}</loc></url>\n" for u in urls) + "</urlset>\n")
