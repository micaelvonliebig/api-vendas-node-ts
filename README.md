# API de Vendas — Node.js, TypeScript e Express

API REST assíncrona desenvolvida com **Node.js**, **TypeScript** e **Express**, replicando em código simplificado uma arquitetura orientada a eventos originalmente implantada na AWS (`CloudFront/S3`, `Lambda`, `DynamoDB`, `SQS + DLQ`, `SNS` e `CloudWatch`).

## Arquitetura (AWS → Código Local)

| Componente AWS               | Implementação no Projeto                                                                                      |
| :--------------------------- | :------------------------------------------------------------------------------------------------------------ |
| **Lambda API**               | `src/server.ts` (`GET /health`, `POST /vendas`, `GET /vendas/:id`, `DELETE /vendas/:id`, `GET /admin/status`) |
| **DynamoDB**                 | `src/store.ts` (`Map` em memória com TTL de 24h e índice de idempotência SHA-256)                             |
| **SQS Principal + DLQ**      | `src/queue.ts` (fila em memória com `maxReceiveCount = 2` e isolamento em DLQ)                                |
| **Lambda Consumidor + SNS**  | `src/consumer.ts` (consumo desacoplado e publicação de confirmação _best-effort_)                             |
| **CloudWatch Logs + Alarme** | `src/logger.ts` (logs estruturados em JSON e disparo de alarme `ALARM` ao detectar mensagem na DLQ)           |

## Fluxo Principal

1. `POST /vendas` valida o payload (`400` se inválido), aplica **idempotência** via hash `SHA-256` e grava o registro com TTL de 24h.
2. Enfileira `{ id }` na fila principal e retorna **`202 Accepted`** imediatamente com `status: "NA_FILA"`.
3. O consumidor processa a venda de forma assíncrona:
   - Em caso de sucesso: atualiza para `CONCLUIDA`, publica confirmação no tópico SNS simulado e registra `sale_processed`.
   - Em caso de falha (`"cenario": "falha"`): grava `FALHA_PROCESSAMENTO` e devolve para retry. Após 2 tentativas, move para a **DLQ** e dispara o alarme `api-vendas-dlq-visiveis`.

## Como rodar localmente

```bash
npm install
npm run dev
```
