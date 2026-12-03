# Teste com pessoa que nunca investiu

**O enunciado exige: ao menos 1 pessoa que nunca investiu deve entender o recibo sem ajuda.** O guia do desafio pede para registrar a **compreensão**, não apenas se o botão funcionou.
Este arquivo é o roteiro e o registro. **Os campos abaixo estão em branco de propósito: só preencha com o que realmente aconteceu.** Resultado inventado desclassifica por informação falsa (edital, item 18.1 ii).

## Como aplicar (10 minutos por pessoa)

1. Escolha alguém que **nunca investiu** (de preferência, fora da área de tecnologia). Peça autorização para usar as respostas, sem nome.
2. Abra o simulador em `?v=1020000&c=A` e mostre **só o recibo**, sem explicar nada.
3. Diga: *"Imagine que você mandou esse dinheiro. Leia o recibo em voz alta, do seu jeito, e me diga o que cada linha quer dizer."* Não ajude. Anote onde ela hesita.
4. Faça as 6 perguntas. As duas primeiras são as que o guia do desafio pede:
   1. **"Quanto você pagou de custo?"** (esperado: R$ 350,00)
   2. **"Por que você recebeu essa quantidade de cotas?"** (esperado: depois dos custos sobraram US$ 1.970,00 e cada cota custa US$ 10,00)
   3. "Quanto você mandou e quantas cotas recebeu?"
   4. "Para onde foi a diferença entre o que você mandou e o que virou cota?"
   5. "O que é o troco? É custo?"
   6. "Se o dólar subisse, você entenderia por que recebe menos cotas?" (mostre a comparação A × B)

   Não mostre o miniquiz "Entendeu?" antes dessas perguntas: ele entrega as respostas. Use-o depois, para ver se a pessoa confirma o que disse.
5. Pergunte: "Qual palavra você não entendeu?" e "O que você mudaria?"

## Registro (preencher)

| Campo | Resposta |
|---|---|
| Data do teste | |
| Perfil (idade aproximada, profissão, nunca investiu: sim/não) | |
| Entendeu o recibo sem ajuda? (sim / parcialmente / não) | |
| Pergunta 1 (quanto pagou de custo): o que respondeu, com as palavras dela | |
| Pergunta 2 (por que essa quantidade de cotas): o que respondeu | |
| Respondeu corretamente 3, 4, 5, 6? | |
| Acertos no miniquiz, depois das perguntas (0, 1 ou 2) | |
| Termos que causaram dúvida | |
| Onde hesitou | |
| O que pediu para mudar | |
| O que o time mudou depois do teste | |

## O que fazer com o resultado

- Se houve dúvida, ajuste o texto da Lina daquela linha em `js/app.js` (função `renderRecibo`) e **teste de novo** com outra pessoa.
- Cite no vídeo e na página do projeto: quantas pessoas testaram, o que entenderam e o que mudou. Isso alimenta os critérios de **Validação** e **Apresentação**.
- Não escreva "testado com X pessoas" se não testou.

---

## Rodada 1 · 02/12/2026 · 2 pessoas que nunca investiram

> Registro do que a equipe relatou. Completar com o perfil de cada pessoa e as respostas das perguntas 1 e 2 com as palavras delas, se tiverem sido anotadas.

**Resultado geral:** compreensão **parcial**. As duas pessoas acertaram algumas perguntas, mas não pareceram entender bem o recibo sozinhas.

| Pessoa | Perfil | Entendeu o recibo sem ajuda? | Observações |
|---|---|---|---|
| 1 | `<idade, profissão>` | Em parte | `<o que respondeu nas perguntas 1 e 2>` |
| 2 | `<idade, profissão>` | Em parte | `<o que respondeu nas perguntas 1 e 2>` |

**O que confundiu (relatado pela equipe):**

1. **"Spread"**: as pessoas não sabiam o que era.
2. **Preço da cota**: não entenderam por que cada cota custa US$ 10,00.
3. **Mudança de cenário**: não ficou claro o que mudava ao trocar de A para B ou C.
4. **Excesso de dígitos**: valores como "R$ 5,0000" pareceram estranhos ("o dinheiro tinha muito dígito").

**O que mudamos por causa do teste:**

| Problema | Mudança |
|---|---|
| "Spread" | Agora aparece como **"margem da corretora (spread)"**, com a explicação "a corretora vende o dólar um pouco mais caro que o preço do dia; essa diferença é o lucro dela". |
| Preço da cota | O recibo e o caminho explicam que **cota é um pedacinho do investimento** e que, neste exemplo, cada uma custa US$ 10,00; a linha "Suas cotas" mostra a conta (US$ 1.970,00 ÷ US$ 10,00 = 197). |
| Mudança de cenário | Cada cenário ganhou **cor e etiqueta próprias**. Ao trocar, o resultado e o recibo piscam e dizem **o que mudou** ("o dólar subiu de R$ 5,00 para R$ 5,50; os custos são os mesmos do A") e quantas cotas a mais ou a menos que no A, e a Lina conta a diferença ("Antes, no A, eram 197 cotas; agora são 179"). |
| Muitos dígitos | Preço do dólar agora aparece **como dinheiro, com 2 casas** (R$ 5,00, R$ 5,10). As 4 casas ficaram só na seção técnica "Como calculamos". "Dólar de tela" virou **"dólar do dia"**. |
| Palavras difíceis em geral | **A Lina explica:** palavras difíceis ficam sublinhadas, e as linhas do recibo, as etapas, a tabela de cenários e o checklist também respondem. Ao passar o ponteiro, tocar ou usar Tab, o item fica em destaque e a Lina explica no balão dela. |

## Rodada 2 · 02/12/2026 · com as mudanças acima

> Repetir o roteiro com **outra pessoa** que nunca investiu e registrar aqui, para mostrar se as mudanças resolveram.

**Resultado geral:** compreensão ainda **parcial**. As 3 pessoas nunca tinham investido. Todas acertaram a pergunta 1 (quanto pagou de custo); só a pessoa 2 também acertou a pergunta 2 (por que essa quantidade de cotas). A maioria reclamou do mesmo problema: muito texto para ler, de forma espontânea, sem que a equipe tivesse perguntado especificamente sobre isso.

| Pessoa | Perfil | Entendeu o recibo sem ajuda? | Pergunta 1 (custo) | Pergunta 2 (por que essa quantidade) | Ainda confundiu |
|---|---|---|---|---|---|
| 3 | ~15 anos, nunca investiu | Parcialmente | Acertou | Não acertou | "Tem muito texto" |
| 4 | ~40 anos, nunca investiu | Sim | Acertou | Acertou | "O que significa isso?" |
| 5 | ~60 anos, nunca investiu | Parcialmente | Acertou | Não acertou | "Não entendi isso" / "isso era o quê mesmo?" |

**O que mudamos por causa do teste:**

| Problema | Mudança |
|---|---|
| "Tem muito texto" / "o que significa isso?" / "não entendi isso" / "isso era o quê mesmo?" | O texto sozinho não bastava, mesmo já simplificado. Demos à Lina **uma voz própria** (dublagem gravada, uma frase por explicação): quem não quer ler o balão pode ligar o som e só passar o mouse ou tocar — ela lê a explicação em voz alta, uma por vez. |
