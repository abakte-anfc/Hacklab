# Textos para a aba "Meu projeto" (hacklabglina.com/times)

A Plataforma pede 7 campos (edital, item 9.2). Abaixo, o rascunho de cada um. **Troque o que estiver entre `<...>` e remova o que não for verdade.** Prazo: sexta, 4/12, 23h59 (horário de Brasília). Vale a versão salva no encerramento.

## (i) Nome do projeto
Quanto vira em dólar?

## (ii) Resumo
Quem investe fora do país envia reais e recebe menos cotas do que esperava, porque ninguém explica o caminho do dinheiro. Cada custo é pequeno e legítimo (IOF, câmbio, spread, taxa da estrutura, arredondamento), mas juntos geram a pergunta "para onde foi meu dinheiro?". Criamos um simulador com **um único campo**: a pessoa digita quanto quer investir e vê, em cinco etapas, o valor antes e depois de cada custo, uma nota de dólar fatiada com o destino de cada centavo, a comparação de três cenários, um recibo de uma tela com a Lina explicando cada linha, o caminho de volta (resgate), documentos de cadastro fictícios e a memória de cálculo completa. A Lina acompanha a pessoa pela página e explica cada parte com os números dela. O motor de cálculo é separado da interface, usa só inteiros (centavos) e é testado contra os exemplos do enunciado, contra uma planilha com fórmulas e contra uma conta independente. Dados 100% fictícios.

## (iii) Vídeo pitch (até 3 min) ou slides
Link público, não listado ou público, nunca privado: `<COLE O LINK>`. Roteiro em [`roteiro-video.md`](roteiro-video.md).

## (iv) Código-fonte (repositório público)
https://github.com/abakte-anfc/Hacklab

## (v) Demo (abre no navegador, sem login nem instalação)
https://abakte-anfc.github.io/Hacklab/ — abra em aba anônima antes de enviar.

## (vi) Detalhes do projeto (documentação técnica)

**O que a solução faz.** Simula, com dados fictícios, o caminho de um aporte em reais até virar cotas: IOF → câmbio com spread → taxa da estrutura → cotas inteiras (troco fica em dólar). Mostra valor antes e depois de cada etapa, o destino de cada centavo em uma nota de dólar interativa, 3 cenários lado a lado, recibo de uma tela (com valor convertido, preço da cota, quantidade, troco e versão da tabela), resgate, alerta de custo, custo efetivo por dólar, documentos KYC fictícios com checklist de três estados e memória de cálculo para baixar. Se o valor não fecha 1 cota, a operação é bloqueada e nada é cobrado.

**Como testar.** Abra a demo e digite 10.200,00 (ou use os atalhos R$ 1.000 / 10.200 / 50.000). Esperado: 197 cotas no cenário A, 179 no B e 199 no C. Troque de cenário nas abas; passe o mouse nas fatias da nota; use "Ver recibo" nos três aportes; copie o link do recibo; responda ao miniquiz; mova o controle de resgate; troque entre os três casos de documentos (tudo recebido, comprovante ausente, dados inconsistentes). Digite 30 para ver o bloqueio por valor insuficiente.

**Tecnologias.** HTML, CSS e JavaScript puros, sem dependências. Motor em `js/engine.js` (BigInt, centavos). Testes com `node --test`, planilha de conferência com fórmulas (`conferencia/conferencia.xlsx`), conta independente em Python (frações exatas) e teste de interface com Playwright.

**Testes realizados.** 17 testes automatizados do motor (exemplos A e B do enunciado, reprodutibilidade em 2.000 execuções, conservação do total em 9.000 aportes aleatórios, monotonia, aporte mínimo, bloqueio por valor insuficiente, custo efetivo por dólar, entradas inválidas, leitura de valores) + planilha com fórmulas (A e B contra o enunciado e 54 casos contra o motor, 0 divergências) + conferência cruzada com Python em 54 combinações + teste de interface (entradas inválidas, bloqueio, recibo, três casos de KYC, link compartilhável, celular). Teste com pessoa leiga: `<descreva quantas pessoas e o que entenderam, SÓ SE FEZ>`.

**Limitações.** Parâmetros fictícios do catálogo; resgate com premissas didáticas do time; não valida identidade; limite de R$ 0,01 a R$ 10.000.000,00; aporte que não fecha 1 cota é bloqueado sem custo (a tela explica e mostra o mínimo); a leitura em voz alta depende do navegador.

**Dados fictícios.** Cotação, IOF, spread, taxa, preço da cota, pessoa (identificador TESTE-001), endereço e documentos são inventados e marcados como FICTÍCIO. O IOF de 1% é hipótese didática, não a alíquota real.

**Componentes de terceiros e licenças.** Imagens da Lina, do kit oficial do evento (direitos da Glina; proporções e cores mantidas). Fonte Inter (SIL Open Font License 1.1), embutida no projeto. Nenhuma biblioteca ou CDN de terceiros. Fontes consultadas em `docs/referencias.md`.

## (vii) Declaração de uso de IA
Ver a seção "Uso de inteligência artificial" do README. Informe as ferramentas e para quê (por exemplo, Claude para leitura do edital, arquitetura, primeira versão do código, testes e documentação), e o que o time revisou e decidiu. Se não usou IA, escreva que não usou.
