#!/usr/bin/env python3
"""
Conta de conferência independente — Hacklab Glina · D-2.

Reimplementa o cálculo do zero, em outra linguagem e com outra técnica
(frações exatas, `fractions.Fraction`), SEM reutilizar nada do motor em JavaScript.
Gera `conferencia.csv`; o teste `tests/engine.test.js` compara linha a linha o
resultado do motor com este arquivo.

Uso:  python3 conferencia/conferir.py
"""
import csv
import math
import os
from fractions import Fraction as F

IOF = F(1, 100)          # 1% sobre o aporte, antes da conversão
PRECO_COTA_USD = F(10)   # US$ 10,00 por cota

# id: (cotação de tela R$/US$, spread, taxa fixa em US$)
CENARIOS = {
    "A": (F(5), F(2, 100), F(10)),
    "B": (F("5.5"), F(2, 100), F(10)),
    "C": (F(5), F(1, 100), F(5)),
}

# Aportes em centavos de real (inclui os exemplos do catálogo e casos de borda)
APORTES = [100, 999, 3000, 5000, 5200, 10000, 49999, 50000, 100000, 123456, 500000, 1020000,
           1020001, 2500000, 5000000, 9999999, 100000000, 1000000000]


def meio_para_cima(x: F) -> int:
    """Arredonda para o inteiro mais próximo; metade sobe."""
    return math.floor(x + F(1, 2))


def calcular(aporte_cent: int, cen: str):
    cotacao, spread, taxa = CENARIOS[cen]
    aporte = F(aporte_cent, 100)                      # em reais
    iof = F(meio_para_cima(aporte * IOF * 100), 100)  # arredonda ao centavo
    liquido = aporte - iof
    cambio_efetivo = cotacao * (1 + spread)           # R$ por US$
    usd = F(meio_para_cima(liquido / cambio_efetivo * 100), 100)  # arredonda ao centavo de dólar
    taxa_cobrada = min(taxa, usd)
    apos_taxa = usd - taxa_cobrada
    cotas = math.floor(apos_taxa / PRECO_COTA_USD)    # só cotas inteiras
    residual = apos_taxa - cotas * PRECO_COTA_USD
    # Bloqueio: sem 1 cota inteira a operação não é feita e nada é cobrado.
    bloqueio = "" if cotas >= 1 else ("taxa" if usd <= taxa else "cota")
    # Custo efetivo por dólar (4 casas): reais que saíram da conta ÷ dólares comprados.
    custo_efetivo = meio_para_cima(aporte / usd * 10000) if usd > 0 else 0
    return {
        "aporte_centavos": aporte_cent,
        "cenario": cen,
        "iof_centavos": int(iof * 100),
        "liquido_centavos": int(liquido * 100),
        "usd_convertido_centavos": int(usd * 100),
        "usd_apos_taxa_centavos": int(apos_taxa * 100),
        "cotas": cotas,
        "saldo_residual_usd_centavos": int(residual * 100),
        "bloqueio": bloqueio,
        "custo_efetivo_por_usd_x10000": custo_efetivo,
    }


def main():
    saida = os.path.join(os.path.dirname(os.path.abspath(__file__)), "conferencia.csv")
    linhas = [calcular(a, c) for c in CENARIOS for a in APORTES]
    with open(saida, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(linhas[0].keys()))
        w.writeheader()
        w.writerows(linhas)
    print(f"{len(linhas)} linhas gravadas em {saida}")
    # Autoverificação com os exemplos oficiais do catálogo
    a = calcular(1020000, "A")
    b = calcular(1020000, "B")
    assert (a["iof_centavos"], a["liquido_centavos"], a["usd_convertido_centavos"], a["cotas"]) == (10200, 1009800, 198000, 197), a
    assert (b["usd_convertido_centavos"], b["cotas"]) == (180000, 179), b
    print("Exemplos A (197 cotas) e B (179 cotas) do catálogo: OK")


if __name__ == "__main__":
    main()
