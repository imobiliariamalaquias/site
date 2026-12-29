"""Gera chavesnamao.xml (formato oficial do Chaves na Mão) a partir das fichas em imoveis/.
Quando o domínio próprio for ligado ao site, troque BASE pelo endereço novo."""
import glob, json, os
from urllib.parse import quote
from xml.sax.saxutils import escape

BASE = "https://www.imobiliariamalaquias.com.br"
TIPOS = {  # tipo no painel: (finalidade, tipo no portal)
    "Apartamento": ("RE", "Apartamento"), "Casa": ("RE", "Casa / Sobrado"),
    "Sobrado": ("RE", "Casa / Sobrado"), "Sobrado em condomínio": ("RE", "Casa / Sobrado em Condomínio"),
    "Kitnet": ("RE", "Kitnet / Stúdio"), "Terreno": ("RE", "Terreno / Lote"), "Área": ("RE", "Terreno / Lote"),
    "Chácara": ("RE", "Sítio / Chácara"), "Barracão/Galpão": ("CO", "Galpão / Depósito"),
    "Sala comercial": ("CO", "Conj. Comercial / Sala"), "Loja": ("CO", "Ponto Comercial"),
}
limpa = lambda s: "".join(c for c in str(s) if c in "\n\t" or ord(c) >= 32)

def imovel(d):
    falta = [n for n in ("codigo", "bairro", "cidade", "preco", "descricao") if not d.get(n)]
    if d.get("tipo") not in TIPOS:
        falta.append("tipo")
    if falta:
        return None, falta
    finalidade, tipo = TIPOS[d["tipo"]]
    cidade, _, uf = d["cidade"].partition("/")
    aluguel = d.get("finalidade") == "Aluguel"
    area = lambda c: d.get(c) if (d.get(c) or 0) >= 10 else None  # ignora área digitada errada (ex.: 1.23)
    util, terreno = area("area_util"), area("area_terreno")
    campos = [
        ("referencia", d["codigo"]), ("codigo_cliente", d["codigo"]),
        ("link_cliente", f"{BASE}/imovel.html?cod={quote(d['codigo'])}"), ("titulo", d.get("titulo")),
        ("transacao", "L" if aluguel else "V"), ("finalidade", finalidade),
        ("destaque", 1 if d.get("destaque") else 0), ("tipo", tipo), ("valor", d["preco"]),
        ("valor_iptu", d.get("iptu") or None), ("valor_condominio", d.get("condominio") or None),
        ("area_total", terreno or util), ("area_util", util),
        ("quartos", d.get("quartos") or None), ("suites", d.get("suites") or None),
        ("garagem", d.get("vagas") or None), ("banheiro", d.get("banheiros") or None),
        ("aceita_pet", {"Aceita": 1, "Não aceita": 0}.get(d.get("pets"))),
        ("estado", uf.strip() or "PR"), ("cidade", cidade.strip()), ("bairro", d["bairro"]),
        ("endereco", d.get("endereco")), ("descritivo", d["descricao"].strip()[:3000]),
    ]
    if aluguel:
        campos.append(("periodo_locacao", 1))
    if d.get("permuta"):
        campos.append(("aceita_troca", 1))
    if "youtu" in (d.get("video") or ""):
        campos.append(("video", d["video"]))
    linhas = [f"      <{k}>{escape(limpa(v))}</{k}>" for k, v in campos if v is not None and v != ""]
    fotos = [f for f in d.get("fotos") or [] if f.lower().endswith((".jpg", ".jpeg", ".webp"))][:30]
    linhas.append("      <fotos_imovel>")
    linhas += [f"        <foto><url>{escape(BASE + quote(f))}</url></foto>" for f in fotos]
    linhas.append("      </fotos_imovel>")
    return "    <imovel>\n" + "\n".join(linhas) + "\n    </imovel>", []

saida = []
for arq in sorted(glob.glob("imoveis/*.json")):
    try:
        d = json.load(open(arq, encoding="utf-8"))
        if d.get("mostrar") is False or d.get("selo") in ("Alugado", "Vendido"):
            continue
        xml, falta = imovel(d)
    except Exception as e:
        print("Ficha com erro, ignorada:", arq, e)
        continue
    if xml:
        saida.append(xml)
    else:
        print("Fora do XML:", os.path.basename(arq), "- falta", ", ".join(falta))
with open("chavesnamao.xml", "w", encoding="utf-8") as f:
    f.write('<?xml version="1.0" encoding="UTF-8"?>\n<Document>\n  <imoveis>\n' + "\n".join(saida) + "\n  </imoveis>\n</Document>\n")
print(f"XML do Chaves na Mão: {len(saida)} imóveis")
