# Tabela de parâmetros (todos FICTÍCIOS) · versão 1.1

A versão desta tabela aparece no rodapé de todo recibo e entra no código de conferência. Se um parâmetro ou regra mudar, a versão e o código mudam junto.

| Versão | Data | O que mudou |
|---|---|---|
| 1.0 | 29/11/2026 | Primeira versão: parâmetros do catálogo, arredondamentos, saldo residual, cenário C e resgate |
| 1.1 | 29/11/2026 | Bloqueio por valor insuficiente (nada é cobrado), custo efetivo por dólar (informativo) e versão publicada no recibo |

Fonte dos parâmetros: catálogo oficial "Hacklab Glina · Os 10 desafios · v3", desafio 2, seção "Parâmetros fictícios fornecidos". O catálogo diz que são "parâmetros didáticos, não alíquotas ou condições reais".

## Unidades usadas no motor

- Dinheiro em **centavos inteiros** (BRL e USD). Sem ponto flutuante.
- Cotação em décimos de milésimo: R$ 5,0000 = `50000`.
- Percentuais em pontos-base: 1% = `100`.

## Parâmetros

| Parâmetro | Valor | Moeda e base | Quando entra | Origem |
|---|---|---|---|---|
| Aporte | o que a pessoa digita | R$ | entrada única | — |
| IOF simulado | 1,00% (hipótese didática, não a alíquota real) | sobre o aporte, em R$ | 1º — antes da conversão | Catálogo |
| Dólar de tela | A: R$ 5,0000 · B: R$ 5,5000 · C: R$ 5,0000 | R$ por US$ | 2º — conversão | Catálogo (C repete A) |
| Spread da corretora | A e B: 2,00% · C: 1,00% | sobre a cotação | 2º — conversão | Catálogo (C: time) |
| Câmbio efetivo | cotação × (1 + spread) → A 5,1000 · B 5,6100 · C 5,0500 | R$ por US$ | 2º — conversão | Catálogo |
| Taxa da estrutura | A e B: US$ 10,00 · C: US$ 5,00 | fixa, em US$ | 3º — depois da conversão | Catálogo (C: time) |
| Preço da cota | US$ 10,00 | US$ por cota | 4º — emissão | Catálogo |
| **Arredondamento do dinheiro** | metade para cima, ao centavo | IOF e conversão | 1º e 2º | **Time** |
| **Arredondamento da cota** | para baixo (só cota inteira) | cotas | 4º — emissão | **Time** |
| **Destino do saldo residual** | fica como saldo (troco) em US$ do investidor; não é custo | US$ | 4º — depois das cotas | **Time** |
| **Bloqueio por valor insuficiente** | se o aporte não fecha 1 cota inteira, a operação não é feita e nada é cobrado | R$ | antes de qualquer cobrança | **Time** |
| Custo efetivo por dólar | aporte ÷ dólares comprados, com 4 casas (câmbio com spread + IOF simulado; sem a taxa da estrutura) | R$ por US$ | só informativo | Time, inspirado no VET do Banco Central |
| Limite da simulação | R$ 0,01 a R$ 10.000.000,00 | R$ | validação da entrada | Time |

### Por que essas decisões

O catálogo exige que o time defina arredondamento e destino do saldo residual, e não os fornece.

1. **Metade para cima, ao centavo:** é a regra que uma pessoa leiga reproduz na calculadora.
2. **Cota inteira, para baixo:** não se emite fração de cota; arredondar para cima cobraria do investidor um valor que ele não pagou.
3. **Troco fica com o investidor, em dólar:** é dele. Tratar como custo esconderia dinheiro dele. Aparece em linha própria no recibo e entra na conferência.
4. **Bloqueio abaixo do mínimo:** com os custos padrão, a taxa fixa (US$ 10,00) mais 1 cota (US$ 10,00) pedem US$ 20,00 depois do câmbio. Abaixo disso, executar a operação cobraria custos sem entregar nenhuma cota, ou faria o dinheiro sumir na taxa. Por isso a operação não é feita, nada é cobrado e a tela mostra o motivo, a conta de teste e o mínimo do cenário (A: R$ 103,01). Há dois motivos possíveis: `taxa` (os dólares nem cobrem a taxa fixa) e `cota` (cobrem a taxa, mas não fecham 1 cota).

## Cenários

| Cenário | Descrição | O que muda em relação ao A |
|---|---|---|
| A · Dólar a R$ 5,00 | Custos padrão: spread de 2% e taxa de US$ 10,00 | — (exemplo A do catálogo) |
| B · Dólar a R$ 5,50 | O dólar subiu. Mesmos custos do A | só a cotação (exemplo B do catálogo) |
| C · Custos menores | Dólar a R$ 5,00, com spread de 1% e taxa de US$ 5,00 | tabela de custo (premissa do time, para o requisito "duas tabelas de custo") |

## Ordem das cobranças

1. IOF sobre o aporte, em reais.
2. O que sobrou vira dólar pelo câmbio efetivo (cotação com spread).
3. Taxa fixa da estrutura, em dólar.
4. Emissão de cotas inteiras; o troco fica em dólar.

## Como o custo é mostrado em reais

Para somar tudo com o aporte, cada custo é expresso em reais ao **dólar de tela** (sem spread):

- **IOF:** valor cobrado, em R$.
- **Spread:** reais pagos a mais pela conversão = (R$ após o IOF) − (dólares comprados × dólar de tela).
- **Taxa da estrutura:** US$ da taxa × dólar de tela.
- **Cotas e troco:** US$ × dólar de tela.
- **Diferença de centavos:** o que sobrar de arredondamento (quase sempre R$ 0,00; no máximo 2 centavos).

Identidade conferida em todo recibo: **aporte = IOF + spread + taxa + centavos + valor das cotas + troco**.

## Premissas do resgate (didáticas, definidas pelo time)

- Mesmo dia, mesma cotação de tela do cenário escolhido.
- Valor bruto = cotas × US$ 10,00 (+ troco se resgatar todas).
- Taxa fixa de saída: US$ 10,00.
- Dólar comprado de volta a cotação × (1 − spread). Sem IOF na volta.
