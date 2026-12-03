# Dublagem da Lina (ElevenLabs)

**Status:** feito. As 55 falas estão em `assets/voz/`, geradas com a voz da biblioteca **"Amyra K"** (modelo Multilingual v2), escolhida pela equipe depois de comparar trechos de teste com outra voz. O botão 🔈 ao lado da Lina liga e desliga o som no site (`js/app.js`, funções `tocarVoz`/`agendarVoz`/`alternarVoz`).

Cada linha abaixo virou **um arquivo .mp3** com exatamente o nome indicado. As falas não têm números que mudam com o valor digitado: os números ficam no balão, a voz explica a ideia.

Os arquivos ficam em `assets/voz/`. Se algum arquivo faltar, o site simplesmente não toca aquela fala.

## 1. Essenciais: seções e reações (20)

| Arquivo | Fala |
|---|---|
| `s01-inicio.mp3` | Oi, eu sou a Lina! Digite quanto você quer investir, e eu te mostro o caminho de cada centavo. |
| `s02-resultado.mp3` | Pronto! Aqui está quantas cotas você recebe. Desce comigo, que eu te mostro para onde foi cada real. |
| `s03-resultado-bloqueado.mp3` | Hmm, com esse valor não dá para comprar nem uma cota. Então a operação não é feita, e nada é cobrado. O valor mínimo está no balão. |
| `s04-resultado-alerta.mp3` | Opa! O custo passou do limite que você marcou. Vale comparar os cenários antes de decidir. |
| `s05-nota.mp3` | Essa nota é o seu dinheiro. A parte azul virou cotas. As tiras da ponta ficaram pelo caminho. Passa o dedo ou o mouse em cada pedaço, que eu te conto o que é. |
| `s06-nota-bloqueada.mp3` | Como a operação não foi feita, a nota continua inteirinha com você. Nada foi cobrado. |
| `s07-caminho.mp3` | O dinheiro passa por cinco etapas, sempre na mesma ordem. Em cada uma, você vê quanto entrou, quanto saiu e o que ficou pelo caminho. |
| `s08-caminho-bloqueado.mp3` | Aqui a conta para antes de começar: o valor não dá para pagar a taxa e ainda comprar uma cota. |
| `s09-cenarios.mp3` | Agora compare: o mesmo dinheiro, em três situações diferentes. Repara como o preço do dólar e os custos mudam o número de cotas. |
| `s10-recibo.mp3` | Esse é o seu recibo, tudo numa tela só. Cada linha tem uma explicação curtinha. Passa o mouse ou toca numa linha, que eu leio com você. |
| `s11-recibo-bloqueado.mp3` | O recibo mostra que nada foi cobrado, e qual é o valor mínimo para investir. |
| `s12-resgate.mp3` | E se você quiser o dinheiro de volta? Voltar para reais também tem custo. Mexe no controle e veja quanto retorna. |
| `s13-kyc-pendente.mp3` | Falta o comprovante de endereço. Isso trava o cadastro, mas não é custo: as suas cotas continuam as mesmas. |
| `s14-kyc-revisao.mp3` | O endereço do comprovante não bate com o da ficha. Precisa de revisão, mas também não é custo. |
| `s15-kyc-ok.mp3` | Cadastro em dia! E repara: os documentos não mudam em nada as suas cotas. |
| `s16-como.mp3` | Desconfiou de algum número? Aqui estão todas as regras e a conta, linha por linha. |
| `s17-fim.mp3` | Chegamos ao fim! Muda o valor lá em cima e veja tudo se refazer. |
| `t01-cenario-a.mp3` | Voltamos ao cenário A, o de referência. O balão mostra o que mudou nas suas cotas. |
| `t02-cenario-b.mp3` | Cenário B: o dólar subiu. Os custos são os mesmos, então o mesmo dinheiro compra menos dólares, e você recebe menos cotas. |
| `t03-cenario-c.mp3` | Cenário C: o dólar é o mesmo, mas a corretora cobra menos. Sobra mais dinheiro, e você recebe mais cotas. |

## 2. Essenciais: pedaços da nota (7)

| Arquivo | Fala |
|---|---|
| `f-cotas.mp3` | Essa é a parte que virou investimento: as suas cotas. |
| `f-troco.mp3` | Esse é o troco: o que não completou uma cota inteira. Ele é seu, fica na sua conta em dólar, e não é custo. |
| `f-iof.mp3` | Esse pedaço é o imposto. Aqui usamos um por cento só como exemplo, e ele é tirado antes de trocar por dólar. |
| `f-spread.mp3` | Esse pedaço é a margem da corretora. Ela vende o dólar um pouco mais caro que o preço do dia, e essa diferença é o lucro dela. |
| `f-taxa.mp3` | Essa é a taxa fixa, cobrada em dólar por quem organiza o investimento. É a mesma para qualquer valor. |
| `f-centavos.mp3` | Essa tirinha é só arredondamento de centavos. Nunca passa de dois centavos. |
| `f-continua.mp3` | Como a operação não foi feita, esse dinheiro continua todo com você. |

## 3. Essenciais: linhas do recibo (8)

| Arquivo | Fala |
|---|---|
| `r-enviou.mp3` | É o valor que saiu da sua conta, em reais, antes de qualquer custo. |
| `r-iof.mp3` | Primeiro sai o imposto. É um imposto de exemplo, de um por cento do que você enviou. |
| `r-virou-dolar.mp3` | Aqui o seu dinheiro virou dólar. A corretora vende o dólar um pouco mais caro que o preço do dia: essa é a margem dela. |
| `r-taxa.mp3` | Depois vem a taxa fixa, em dólar. Ela é igual para qualquer valor investido. |
| `r-preco-cota.mp3` | Cota é um pedacinho do investimento. Aqui, cada uma custa dez dólares. |
| `r-cotas.mp3` | Essas são as suas cotas. A gente divide os dólares que sobraram pelo preço de cada cota, e só conta as inteiras. |
| `r-troco.mp3` | O que não completou uma cota é o troco. Ele é seu, e não é custo. |
| `r-custo-total.mp3` | Esse é o custo total: o imposto, a margem da corretora e a taxa, somados. |

## 4. Importantes: palavras sublinhadas (12)

| Arquivo | Fala |
|---|---|
| `p-spread.mp3` | Spread é a margem da corretora. Ela vende o dólar um pouco mais caro que o preço do dia, e essa diferença é o lucro dela. |
| `p-iof.mp3` | IOF é um imposto sobre operações financeiras. Aqui usamos um por cento só como exemplo. |
| `p-cota.mp3` | Cota é um pedacinho do investimento. Só dá para comprar cotas inteiras. |
| `p-cambio.mp3` | Câmbio é a troca de reais por dólares. |
| `p-taxa.mp3` | A taxa da estrutura é um valor fixo, em dólar, cobrado por quem organiza e guarda o investimento. |
| `p-troco.mp3` | Troco é o que sobra e não completa uma cota. Ele fica com você, em dólar, e não é custo. |
| `p-dolar-do-dia.mp3` | Dólar do dia é quanto custa um dólar em reais naquele dia, sem nenhum extra. Também se chama cotação. |
| `p-cenario.mp3` | Cenário é uma situação de exemplo. A gente muda o preço do dólar ou os custos, para você comparar. |
| `p-aporte.mp3` | Aporte é o valor que você coloca para investir. |
| `p-resgate.mp3` | Resgate é vender as cotas e trazer o dinheiro de volta para reais. |
| `p-kyc.mp3` | KYC quer dizer "conheça seu cliente": são os documentos que a corretora pede para saber quem você é. |
| `p-custo-efetivo.mp3` | Custo efetivo é quanto saiu da sua conta para cada dólar comprado, contando o imposto e a margem da corretora. |

## 5. Se der tempo: etapas do caminho (5)

| Arquivo | Fala |
|---|---|
| `e1-envio.mp3` | Etapa um: você envia o dinheiro. É a única informação que você precisa dar. |
| `e2-iof.mp3` | Etapa dois: sai o imposto, antes de trocar por dólar. |
| `e3-cambio.mp3` | Etapa três: o dinheiro vira dólar. Você paga o preço do dia, mais a margem da corretora. |
| `e4-taxa.mp3` | Etapa quatro: sai a taxa fixa, em dólar. |
| `e5-cotas.mp3` | Etapa cinco: o que sobrou vira cotas inteiras. O que não completa uma cota é o seu troco. |

## 6. Se der tempo: documentos (3)

| Arquivo | Fala |
|---|---|
| `d-recebido.mp3` | Esse documento foi recebido. Está tudo certo com ele. |
| `d-pendente.mp3` | Esse documento ainda não chegou. Envie uma conta de luz, água ou internet recente, no nome de quem está na ficha. |
| `d-revisao.mp3` | Esse documento chegou, mas um dado não bate com a ficha. Envie um comprovante atual, ou corrija a ficha. |

**Total:** 35 essenciais (seções 1 a 3), 12 importantes (seção 4) e 8 se der tempo (seções 5 e 6) = 55 arquivos.
