# Memória de cálculo (exemplos do enunciado, FICTÍCIOS) · tabela v1.1

Regra de arredondamento: metade para cima, ao centavo. Parâmetros em [`parametros.md`](parametros.md).

## Exemplo A — aporte R$ 10.200,00, dólar de tela R$ 5,00 → **197 cotas**

| # | Etapa | A conta | Resultado |
|---|---|---|---|
| 1 | Aporte | — | R$ 10.200,00 |
| 2 | IOF 1% | 10.200,00 × 1% = 102,00 → 10.200,00 − 102,00 | R$ 10.098,00 |
| 3 | Câmbio efetivo | 5,00 × (1 + 2%) = 5,10 R$/US$ | — |
| 4 | Conversão | 10.098,00 ÷ 5,10 | US$ 1.980,00 |
| 5 | Taxa da estrutura | 1.980,00 − 10,00 | US$ 1.970,00 |
| 6 | Cotas | 1.970,00 ÷ 10,00 = 197 · sobra US$ 0,00 | **197 cotas** |

Custos em reais ao dólar de tela: IOF R$ 102,00 + spread R$ 198,00 (10.098,00 − 1.980 × 5,00) + taxa R$ 50,00 (10 × 5,00) = **R$ 350,00** (3,43%). Cotas: 1.970 × 5,00 = R$ 9.850,00.
Conferência: 10.200,00 = 350,00 + 9.850,00 + 0,00 ✓
Custo efetivo por dólar (câmbio + IOF, sem a taxa da estrutura): 10.200,00 ÷ 1.980,00 = **R$ 5,1515** por dólar, contra R$ 5,0000 do dólar de tela.

Por que 3,43% e não 1% + 2% = 3%: os percentuais têm bases diferentes (o IOF é sobre o aporte; o spread é sobre a cotação e pesa no que sobrou depois do IOF) e a taxa é um valor fixo em dólar. Por isso somamos os valores em reais, não os percentuais.

## Exemplo B — mesmo aporte, dólar de tela R$ 5,50 → **179 cotas** (só a cotação muda)

| # | Etapa | A conta | Resultado |
|---|---|---|---|
| 1 | Aporte | — | R$ 10.200,00 |
| 2 | IOF 1% | 10.200,00 − 102,00 | R$ 10.098,00 |
| 3 | Câmbio efetivo | 5,50 × 1,02 = 5,61 R$/US$ | — |
| 4 | Conversão | 10.098,00 ÷ 5,61 | US$ 1.800,00 |
| 5 | Taxa | 1.800,00 − 10,00 | US$ 1.790,00 |
| 6 | Cotas | 1.790,00 ÷ 10,00 = 179 | **179 cotas** |

Custos: IOF R$ 102,00 + spread R$ 198,00 + taxa R$ 55,00 (10 × 5,50) = **R$ 355,00** (3,48%). Cotas: 1.790 × 5,50 = R$ 9.845,00.
Conferência: 10.200,00 = 355,00 + 9.845,00 + 0,00 ✓
Custo efetivo por dólar: 10.200,00 ÷ 1.800,00 = R$ 5,6667.

## Cenário C — mesmo aporte, dólar R$ 5,00, spread 1%, taxa US$ 5,00 → **199 cotas** (mostra o troco)

| # | Etapa | A conta | Resultado |
|---|---|---|---|
| 2 | IOF | 10.200,00 − 102,00 | R$ 10.098,00 |
| 3 | Câmbio efetivo | 5,00 × 1,01 = 5,05 | — |
| 4 | Conversão | 10.098,00 ÷ 5,05 = 1.999,60 | US$ 1.999,60 |
| 5 | Taxa | 1.999,60 − 5,00 | US$ 1.994,60 |
| 6 | Cotas | 1.994,60 ÷ 10,00 = 199 · sobra 4,60 | **199 cotas + US$ 4,60 de troco** |

Custos em reais ao dólar de tela: IOF R$ 102,00 + spread R$ 100,00 (10.098,00 − 1.999,60 × 5,00) + taxa R$ 25,00 (5 × 5,00) = **R$ 227,00** (2,23%). Cotas: 1.990,00 × 5,00 = R$ 9.950,00. Troco: 4,60 × 5,00 = R$ 23,00.
Conferência: 10.200,00 = 227,00 + 9.950,00 + 23,00 ✓

## Valor insuficiente — operação bloqueada (cenário A)

| Aporte | Conta de teste (não executada) | Motivo | Resultado |
|---|---|---|---|
| R$ 30,00 | 30,00 − 0,30 = 29,70 → 29,70 ÷ 5,10 = US$ 5,82 | US$ 5,82 não cobre a taxa fixa de US$ 10,00 (faltam US$ 14,18 para taxa + 1 cota) | **Bloqueada. Custo R$ 0,00. R$ 30,00 continuam com a pessoa** |
| R$ 52,00 | 52,00 − 0,52 = 51,48 → 51,48 ÷ 5,10 = US$ 10,09 → − 10,00 = US$ 0,09 | US$ 0,09 é menos que 1 cota (US$ 10,00) | **Bloqueada. Custo R$ 0,00. R$ 52,00 continuam com a pessoa** |
| R$ 103,01 | 103,01 − 1,03 = 101,98 → 101,98 ÷ 5,10 = US$ 20,00 → − 10,00 = US$ 10,00 | — | 1 cota (é o mínimo do cenário A) |

## Valor que gera fração de cota — cenário A, R$ 7.345,67

7.345,67 − 73,46 = 7.272,21 → ÷ 5,10 = US$ 1.425,92 → − 10,00 = US$ 1.415,92 → 141 cotas (US$ 1.410,00) e **troco de US$ 5,92**, que fica com a pessoa.
Custos: IOF 73,46 + spread 142,61 + taxa 50,00 = R$ 266,07. Cotas R$ 7.050,00 + troco R$ 29,60. Conferência: 266,07 + 7.050,00 + 29,60 = 7.345,67 ✓

## Resgate (premissas didáticas) — exemplo A

197 cotas × US$ 10,00 = US$ 1.970,00 − taxa US$ 10,00 = US$ 1.960,00 → × (5,00 × 0,98 = 4,90) = **R$ 9.604,00**. Ida e volta no mesmo dia: R$ 10.200,00 → R$ 9.604,00 (custo de R$ 596,00, 5,84%).

## Como conferimos

1. O motor reproduz, passo a passo, os exemplos A e B do enunciado (teste automatizado).
2. `conferencia/conferencia.xlsx` refaz a conta só com fórmulas: compara A e B com o enunciado e 54 casos com o motor (0 divergências).
3. `conferencia/conferir.py` refaz a conta em outra linguagem, com frações exatas, em 54 combinações de aporte e cenário, e o teste compara com o motor.
4. Em todo recibo: aporte = custos + cotas + troco (ou, se a operação foi bloqueada, aporte = valor que continua com a pessoa).
