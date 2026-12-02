# Referências e versões consultadas

Datas no formato dia/mês/ano. Referências externas podem mudar.

## Material do evento

| Fonte | Versão | Consultada em | Para quê |
|---|---|---|---|
| Edital nº 01/2026 do Hacklab Glina 2026 (PDF da organização) | Edital nº 01/2026 | 29/11/2026 | Prazos, critérios de avaliação, itens obrigatórios da submissão e propriedade intelectual |
| Catálogo "Hacklab Glina · Os 10 desafios" (`hacklabglina.com/assets/docs/desafios-v3.pdf`) | v3 | 29/11/2026 | Parâmetros fictícios, exemplos A e B, níveis de solução |
| Enunciado do Desafio 2 "Quanto vira em dólar?" (aba Enunciado do site) | texto do site | 29/11/2026 | O que é esperado na solução |
| Guia de apoio "02 · Quanto vira em dólar?" (aba de materiais do site) | pesquisa e revisão de 28/10/2026 | 29/11/2026 | Recibo, bases dos percentuais, KYC com três estados e três casos, casos de teste |
| Kit da Lina para os participantes (imagens e LEIA-ME) | kit do Hacklab Glina 2026 | 29/11/2026 | Imagens da mascote e regras de uso (manter proporções e cores) |
| Kit do desafio citado no guia (parâmetros, resultados esperados e modelos de KYC) | — | **não consultado nesta versão** | O time deve baixar e comparar com `docs/parametros.md` e `docs/kyc/` |

## Referências externas indicadas pelo guia

| Fonte | Consultada em | Como usamos |
|---|---|---|
| Banco Central do Brasil · "Valor efetivo total cobrado nas operações de câmbio" (`bcb.gov.br/rex/vet/vet.asp`) | 29/11/2026 | Definição do VET: custo da operação de câmbio em reais por moeda estrangeira, com taxa de câmbio, tarifas e tributos. Inspirou o nosso "custo efetivo por dólar" |
| Banco Central do Brasil · Resolução nº 4.198, de 15/03/2013 (revogada pela Resolução BCB nº 277, de 31/12/2022) | 29/11/2026 | Texto histórico que define o VET como o valor total da operação, em reais por unidade de moeda estrangeira |
| Banco Central do Brasil · FAQ "O que é Valor Efetivo Total (VET)" (link do guia) | 29/11/2026 | Página indicada pelo guia. Não foi possível ler o conteúdo por ferramenta automática; o time deve abrir no navegador e conferir |
| FATF/GAFI · Guidance on Digital Identity (PDF, inglês) | não consultada | Referência conceitual indicada pelo guia. O conjunto de documentos KYC do projeto é didático e definido pelo time |
| Python · módulo `decimal` (inglês) | não consultada | O guia indica como exemplo de cuidado com arredondamento. O projeto usa inteiros (centavos, BigInt) no motor e frações exatas (`fractions.Fraction`) na conta de conferência |

## Como o "custo efetivo por dólar" difere do VET oficial

- O nosso número é **didático**: aporte em reais ÷ dólares comprados, com o câmbio com spread e o IOF simulado de 1%.
- Ele **não** inclui a taxa da estrutura, que é cobrada depois da conversão, em dólar. Ela aparece em outra linha.
- Não é o VET de nenhuma instituição nem usa alíquota real.

## Licenças

- Imagens da Lina: da Glina, usadas conforme o kit do evento.
- Código do projeto: escrito pelo time, sem bibliotecas de terceiros na entrega.
