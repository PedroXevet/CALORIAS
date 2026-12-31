"""Baixa o Open Food Facts e guarda só os produtos brasileiros em src/produtos.json.
Dados: Open Food Facts, licença ODbL (https://world.openfoodfacts.org/terms-of-use)."""
import csv, gzip, io, json, sys, urllib.request

URL = "https://static.openfoodfacts.org/data/en.openfoodfacts.org.products.csv.gz"
csv.field_size_limit(sys.maxsize)

def numero(v, maximo):
    try:
        n = float(v)
    except (TypeError, ValueError):
        return None
    return round(n, 1) if 0 <= n <= maximo else None

req = urllib.request.Request(URL, headers={"User-Agent": "BalancaKcal/1.0 (github.com/PedroXevet/CALORIAS)"})
produtos = {}
with urllib.request.urlopen(req, timeout=300) as r:
    linhas = io.TextIOWrapper(gzip.GzipFile(fileobj=r), encoding="utf-8", errors="replace", newline="")
    for x in csv.DictReader(linhas, delimiter="\t", quoting=csv.QUOTE_NONE):
        cod = (x.get("code") or "").strip().lstrip("0")
        if not (cod.isdigit() and 7 <= len(cod) <= 14):
            continue
        if "en:brazil" not in (x.get("countries_tags") or "") and not (len(cod) == 13 and cod[:3] in ("789", "790")):
            continue
        nome = " ".join((x.get("product_name") or "").split())
        kcal = numero(x.get("energy-kcal_100g"), 950)
        if not nome or kcal is None:
            continue
        marca = (x.get("brands") or "").split(",")[0].strip()
        if marca and marca.lower() not in nome.lower():
            nome += " - " + marca
        produtos[cod] = [cod, nome[:90], kcal] + [numero(x.get(k), 100) or 0 for k in ("proteins_100g", "carbohydrates_100g", "fat_100g")]

if len(produtos) < 1000:
    sys.exit(f"Só {len(produtos)} produtos: algo mudou no arquivo de origem, nada foi gravado.")
with open("src/produtos.json", "w", encoding="utf-8") as f:
    f.write("[\n" + ",\n".join(json.dumps(p, ensure_ascii=False, separators=(",", ":")) for p in produtos.values()) + "\n]\n")
print(len(produtos), "produtos gravados")
