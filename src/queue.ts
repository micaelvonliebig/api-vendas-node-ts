import { processarVenda } from "./consumer.js";
import { logEvent, triggerDlqAlarm } from "./logger.js";

export interface MensagemFila {
  id: string;
  receiveCount: number;
  enqueuedAt: string;
}

const MAX_RECEIVE_COUNT = 2;

export const mainQueue: MensagemFila[] = [];
export const dlq: MensagemFila[] = [];

export function enqueueVenda(id: string) {
  const mensagem: MensagemFila = {
    id,
    receiveCount: 0,
    enqueuedAt: new Date().toISOString(),
  };

  mainQueue.push(mensagem);
  logEvent("sqs_enqueued", { queue: "principal", id });

  // Agenda o consumo de forma assíncrona (fora do ciclo da resposta HTTP 202)
  setTimeout(processarFila, 50);
}

function processarFila() {
  const mensagem = mainQueue.shift();
  if (!mensagem) return;

  mensagem.receiveCount += 1;

  try {
    processarVenda(mensagem.id);
  } catch (err) {
    const erro = err instanceof Error ? err.message : String(err);

    logEvent("consumer_batch_item_failure", {
      id: mensagem.id,
      receiveCount: mensagem.receiveCount,
      error: erro,
    });

    if (mensagem.receiveCount >= MAX_RECEIVE_COUNT) {
      dlq.push(mensagem);
      logEvent("sqs_moved_to_dlq", {
        id: mensagem.id,
        receiveCount: mensagem.receiveCount,
      });
      triggerDlqAlarm(dlq.length);
    } else {
      // Devolve para a fila principal para a 2ª tentativa
      mainQueue.push(mensagem);
      setTimeout(processarFila, 200);
    }
  }
}