# Checklist de conferência e casos de teste — FICTÍCIO

Cada documento fica em um de três estados, sempre com uma orientação que a pessoa entende:

| Estado | Quando | Orientação mostrada |
|---|---|---|
| **Recebido** | O documento foi entregue e os dados batem | Nada a fazer. |
| **Pendente** | O documento não foi entregue | Envie uma conta de luz, água ou internet recente, no nome de quem está na ficha. |
| **Precisa de revisão** | O documento foi entregue, mas um dado não bate com a ficha | O endereço do comprovante (Avenida do Teste, 45) é diferente do da ficha (Rua do Exemplo, 123). Envie um comprovante atual ou corrija a ficha. |

## Os três casos de teste

| Documento | Caso 1 · Tudo recebido | Caso 2 · Comprovante ausente | Caso 3 · Dados inconsistentes |
|---|---|---|---|
| Ficha cadastral (TESTE-001) | Recebido | Recebido | Recebido |
| Comprovante de endereço | Recebido | **Pendente** | **Precisa de revisão** |
| Declaração de origem dos recursos | Recebido | Recebido | Recebido |
| Mensagem ao usuário | Cadastro em dia: 3 de 3 documentos recebidos. | 2 de 3 recebidos, 1 pendente. O cadastro fica parado, mas isso não é custo. | 2 de 3 recebidos, 1 precisa de revisão. É conferência de cadastro, não é custo. |

## O que conferimos em cada caso (teste automatizado em `tests/ui_smoke.py`)

- O estado do comprovante no checklist é o esperado e vem com orientação.
- **O número de cotas e o custo não mudam** ao trocar de caso: a pendência é explicada separadamente dos custos.
- Nenhum caso aprova ou reprova identidade de verdade.
