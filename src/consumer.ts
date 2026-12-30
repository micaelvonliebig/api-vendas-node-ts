import { logEvent } from "./logger.js";
import { vendasStore, type Venda } from "./store.js";

// Equivalente ao tópico SNS (informativo / best effort)
function publicarConfirmacaoSNS(venda: Venda) {
  logEvent("sns_confirmation_published", {
    topic: "api-vendas-confirmacoes",
    id: venda.id,
    produto: venda.produto,
    valor: venda.valor,
  });
}

// Equivalente à Lambda Consumidora acionada pelo SQS
export function processarVenda(id: string): void {
  const venda = vendasStore.get(id);

  if (!venda) {
    throw new Error(`Venda ${id} não encontrada no store`);
  }

  venda.tentativas += 1;

  // Simula erro igual ao `cenario = falha` do seu projeto g03-conecta
  if (venda.cenario === "falha") {
    venda.status = "FALHA_PROCESSAMENTO";
    throw new Error(`Falha simulada ao processar venda ${id}`);
  }

  venda.status = "CONCLUIDA";
  publicarConfirmacaoSNS(venda);

  logEvent("sale_processed", {
    id: venda.id,
    status: venda.status,
    tentativas: venda.tentativas,
  });
}