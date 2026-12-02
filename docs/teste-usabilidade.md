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
