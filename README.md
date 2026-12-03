# Quanto vira em dólar? — Hacklab Glina 2026 · Desafio 2

Simulador didático e **fictício**: a pessoa digita um único valor em reais e vê, passo a passo, para onde vai cada centavo até virar cotas (IOF simulado, câmbio com spread, taxa da estrutura e arredondamento), com um recibo de uma tela explicado em linguagem simples pela Lina.

> Tudo aqui é fictício. Sem cotação real, sem oferta, sem recomendação e sem promessa de rentabilidade. O IOF de 1% é uma hipótese didática, não a alíquota real.

**Demo:** https://abakte-anfc.github.io/Hacklab/ · **Recibo do exemplo A:** https://abakte-anfc.github.io/Hacklab/?v=1020000&c=A · **Vídeo pitch:** https://youtu.be/lXt7RZn_Lz4

## O que entrega (nível "Difícil", com os níveis Fácil e Médio incluídos)

| Pedido do desafio | Onde está |
|---|---|
| Entrada com um único campo ("quanto você quer investir?") | Topo da página e barra compacta que acompanha a rolagem |
| Cada custo com valor antes e depois | Seção "O caminho do dinheiro" (5 etapas) |
| Explicação visual de cada transformação | Nota de dólar fatiada ("Para onde foi o seu dinheiro?") e barra "ainda é seu" em cada etapa |
| Resultado reproduzível | Motor puro, só inteiros; código de conferência no recibo; teste de 2.000 repetições |
| Tabela de parâmetros e memória de cálculo | Seção "Como calculamos" + [`docs/parametros.md`](docs/parametros.md) + [`docs/memoria-calculo.md`](docs/memoria-calculo.md) + CSV para baixar |
| Comparação de cenários | 3 cenários lado a lado (A, B, C), tabela, barras e "o que mudou" |
| Recibo de uma tela, Lina explica cada linha | Seção "Seu recibo": valor enviado, cada desconto, valor convertido, preço da cota, quantidade e troco, com nome e moeda em cada linha e a versão da tabela no rodapé |
| Documentos KYC fictícios + checklist, separados do custo | Seção "Documentos de cadastro (fictícios)" + [`docs/kyc/`](docs/kyc/) |
| Teste com pessoa leiga | Roteiro e registro em [`docs/teste-usabilidade.md`](docs/teste-usabilidade.md) |
| **Fácil:** recibo explicado para 3 valores de aporte | Tabela "três aportes" com o botão **Ver recibo** em cada um (R$ 1.000, R$ 10.200 e R$ 50.000) |
| **Médio:** gráfico, recibo compartilhável por link, validação contra planilha | Nota de dólar interativa + barras de cenários; `?v=<centavos>&c=<cenário>`; [`conferencia/conferencia.xlsx`](conferencia/conferencia.xlsx) |
| **Difícil:** motor separado, testes automatizados, trilha, caminho inverso, alerta de limite | `js/engine.js`; `tests/`; memória de cálculo; "E se eu quiser sair?"; "Alerta de custo (opcional)" |

### Além do pedido

- **Custo efetivo por dólar:** quanto saiu da conta, em reais, para cada dólar comprado, contando câmbio, spread e IOF simulado (exemplo A: R$ 5,1515, contra R$ 5,0000 do dólar de tela). A ideia vem do Valor Efetivo Total (VET) do Banco Central. A taxa da estrutura fica de fora, porque é cobrada depois, em dólar.
- **"Por que 3,43% e não 3%?":** explica que 1% e 2% têm bases diferentes e não se somam.
- **Miniquiz "Entendeu?":** as duas perguntas do teste com leigo (quanto custou e por que essa quantidade de cotas), com dica de qual linha do recibo reler.
- **Ouvir o recibo:** leitura em voz alta pela voz do próprio navegador (o botão só aparece quando o navegador oferece voz).
- **A Lina explica palavras e linhas:** palavras como spread, IOF, cota, câmbio, taxa da estrutura, troco e cenário ficam sublinhadas, e as linhas do recibo, as etapas do caminho, a tabela de cenários, o checklist e as tabelas de "Como calculamos" (parâmetros, memória de cálculo e conferência) também respondem, em palavras simples. Ao passar o ponteiro, tocar ou usar Tab, o item fica em destaque e a Lina explica no balão dela; a explicação continua lá até a pessoa olhar outra coisa ou mudar de seção. Criado depois do teste com pessoas que nunca investiram (ver `docs/teste-usabilidade.md`).
- **Cenários com cor e aviso:** cada cenário tem a sua cor (A petróleo, B terracota, C verde), aplicada às abas, à barra do topo, ao resultado e ao recibo, com uma etiqueta "Cenário B · Dólar a R$ 5,50". Ao trocar, o resultado e o recibo piscam, a página diz quantas cotas a mais ou a menos que no A, e a Lina conta o que mudou ("Antes, no A, eram 197 cotas; agora são 179").
- **Lina espelhada:** ela vira para o lado do conteúdo quando aponta e alterna o lado nas outras poses, o que dá mais variedade.
- **Lina guia:** a mascote acompanha a pessoa pela página e troca de pose e de fala a cada seção, usando os números da simulação atual. Em telas largas ocupa uma coluna reservada à direita; em telas estreitas, uma bancada fixa no rodapé. Ela nunca cobre conteúdo, e o × a dispensa.
- **Lina dublada:** o botão 🔈 ao lado da Lina liga a voz dela (dublagem gerada com ElevenLabs, voz Amyra K, ver `docs/dublagem-lina.md`). Com o som ligado, cada fala — a de cada seção, a de cada palavra ou linha explicada e a de troca de cenário — é falada em voz alta, uma por vez (a nova interrompe a anterior), com meio segundo de espera antes de tocar. O áudio só é carregado quando o som está ligado, e um item sem arquivo de voz simplesmente não toca nada. Criado depois da 2ª rodada de teste, em que as pessoas disseram preferir ouvir a ler.
- **Barra compacta:** ao rolar além do formulário, o campo de valor, os cenários A/B/C e o resultado ficam sempre à vista.

### Sobre a "única entrada"

O valor do aporte é a única entrada da simulação. Existem só dois controles a mais, ambos exigidos pelo nível Difícil e separados do campo principal: o limite do alerta de custo (definido pelo investidor) e a quantidade de cotas no resgate. A situação dos documentos é escolhida em casos de teste e não entra na conta.

## Como rodar

Não precisa instalar nada. Abra `index.html` no navegador, ou publique a pasta inteira em qualquer hospedagem estática (GitHub Pages, Netlify, Vercel). Não há login, build, backend, CDN nem biblioteca de terceiros. As fontes vão junto, em `assets/fonts/`.

## Como testar

```bash
node --test tests/engine.test.js       # 17 testes do motor (Node 18+; sem dependências)
python3 conferencia/conferir.py        # refaz a conta independente (Python, frações exatas) e grava o CSV
python3 conferencia/gerar_planilha.py  # refaz a planilha de conferência (precisa de openpyxl)
python3 tests/ui_smoke.py              # teste de interface (precisa de Playwright e Chrome/Chromium)
```

O que os testes do motor cobrem: os exemplos A (197 cotas) e B (179 cotas) do enunciado, passo a passo; o cenário C (199 cotas, troco de US$ 4,60); reprodutibilidade (2.000 execuções); conservação (aporte = custos + cotas + troco, em centavos, para 9.000 aportes aleatórios); monotonia; aporte mínimo; bloqueio por valor insuficiente; custo efetivo por dólar; versão da tabela; entradas inválidas; leitura de "10.200,00" e variações; conferência cruzada com a conta em Python (54 combinações).

Casos de teste pedidos pelo guia e onde estão:

| Caso | Resultado |
|---|---|
| Aporte zero, negativo ou texto inválido | Mensagem de erro clara; nada é calculado |
| Valor insuficiente para a taxa (ex.: R$ 30,00) | Operação bloqueada, nada é cobrado, a tela explica e mostra o mínimo |
| Valor que não fecha 1 cota (ex.: R$ 52,00) | Idem, com o motivo "menos que 1 cota" |
| Valor que gera fração de cota (ex.: R$ 7.345,67) | Cotas arredondadas para baixo e troco em dólar mostrado no recibo |

## Conferência sem usar o código como gabarito

- **Planilha** [`conferencia/conferencia.xlsx`](conferencia/conferencia.xlsx): refaz a conta só com fórmulas. A aba "Exemplos A e B" compara com os números do enunciado; a aba "Simule" aceita qualquer aporte; a aba "Motor x Planilha" compara 54 casos com as respostas do motor (0 divergências).
- **Conta em outra linguagem** `conferencia/conferir.py`: Python com frações exatas, sem reutilizar nada do motor.
- **Conta à mão** em [`docs/memoria-calculo.md`](docs/memoria-calculo.md).

## Decisões do time (o enunciado não define)

- **Arredondamento do dinheiro:** metade para cima, ao centavo (IOF e conversão).
- **Cotas:** só inteiras, arredondadas para baixo.
- **Saldo residual:** o que não completa uma cota fica como **troco em dólar na conta do investidor**. Não é custo e aparece separado.
- **Bloqueio:** se o aporte não fecha 1 cota inteira, a operação não é feita e **nada é cobrado**. Nenhum centavo desaparece.
- **Cenário C** (spread de 1% e taxa de US$ 5,00) e o **resgate** são premissas didáticas nossas, rotuladas como tal.

Detalhes e histórico de versões em [`docs/parametros.md`](docs/parametros.md).

## Estrutura

```
index.html            página única
css/styles.css        estilos (sem recursos externos)
js/engine.js          motor de cálculo (puro, BigInt, centavos; roda no navegador e no Node)
js/app.js             interface
assets/lina/          poses da Lina (kit oficial do evento)
assets/fonts/         fontes Inter (SIL OFL 1.1)
tests/                testes do motor (Node) e de interface (Playwright)
conferencia/          planilha com fórmulas, conta independente em Python e CSV
docs/                 parâmetros, memória de cálculo, documentos KYC, referências, teste com leigo, roteiro e textos da página do projeto
```

## Limitações

- Parâmetros fictícios do enunciado; nada é cotação, imposto ou taxa reais.
- O resgate usa premissas do time (mesmo dia, mesma cotação, taxa de saída igual, sem IOF).
- Não valida identidade: os documentos KYC são exemplos inventados e os três casos são escolhidos à mão.
- Limite da simulação: R$ 0,01 a R$ 10.000.000,00.
- A leitura em voz alta depende da voz instalada no navegador de quem usa.
- O teste com pessoa leiga precisa ser feito e registrado pela equipe (ver `docs/teste-usabilidade.md`).

## Componentes de terceiros e licenças

- **Imagens da Lina** (`assets/lina/`): mascote da Glina, do kit oficial distribuído aos participantes do Hacklab Glina 2026. Usadas conforme o LEIA-ME do kit (proporções e cores mantidas; só recorte e conversão para WebP). Os direitos são da Glina.
- **Dublagem da Lina** (`assets/voz/`): 55 falas geradas com o **ElevenLabs** (voz da biblioteca "Amyra K", modelo Multilingual v2), a partir do roteiro em `docs/dublagem-lina.md`. A equipe escolheu a voz ouvindo trechos de teste antes de gerar as 55 falas completas.
- **Fontes:** "Inter 18pt" (títulos e destaques) e "Inter 18pt Regular" (texto). Se a pessoa já tem a Inter 18pt instalada, o navegador usa a dela; senão, usa os arquivos em `assets/fonts/` (Inter 4.0, só caracteres latinos, em WOFF). Licença **SIL Open Font License 1.1**, texto em `assets/fonts/OFL.txt`. A OFL permite usar e distribuir a fonte junto com o projeto; ela só exige que a própria fonte, se modificada, continue sob a OFL.
- **Código:** nenhuma biblioteca ou CDN de terceiros. Playwright e openpyxl são usados só em desenvolvimento e não fazem parte da entrega.
- **Fontes consultadas** e datas: [`docs/referencias.md`](docs/referencias.md).

## Uso de inteligência artificial

> **Ajuste esta declaração para refletir o que o time realmente fez.**

Usamos o **Claude (Anthropic)** como assistente para: ler o edital, o enunciado e o guia do desafio, propor a arquitetura (motor separado da interface), escrever a primeira versão do código, dos testes, da planilha e da documentação, e revisar os cálculos. Usamos também o **ElevenLabs** para gerar a dublagem da Lina (55 falas, voz "Amyra K", escolhida pelo time depois de ouvir trechos de teste com mais de uma voz) e a narração em áudio usada no vídeo de apresentação. O time revisou, executou os testes, `<descreva aqui o que a equipe revisou, alterou e decidiu>`. Os números foram conferidos contra os exemplos oficiais do enunciado, contra uma planilha com fórmulas e contra uma conta independente em Python. Nenhum dado pessoal real foi usado.

## Evento

Hacklab Glina 2026 · Edital nº 01/2026 · Desafio 2 ("Quanto vira em dólar?"). Equipe **R&V**: Rikelme Batista e João Vitor Gonçalves.
