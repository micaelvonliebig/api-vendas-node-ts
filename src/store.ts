import { createHash, randomUUID } from "node:crypto";

export type StatusVenda = "RECEBIDA" | "NA_FILA" | "CONCLUIDA" | "FALHA_PROCESSAMENTO";

export interface Venda {
  id: string;
  produto: string;
  valor: number;
  status: StatusVenda;
  cenario?: "ok" | "falha";
  hashIdempotencia: string;
  ttl: number; // timestamp em ms (expira em 24h)
  tentativas: number;
}

const TTL_24H_MS = 24 * 60 * 60 * 1000;

export const vendasStore = new Map<string, Venda>();
const idempotencyIndex = new Map<string, string>(); // hash -> id da venda

export function gerarHashPayload(produto: string, valor: number): string {
  return createHash("sha256")
    .update(`${produto.trim().toLowerCase()}:${valor}`)
    .digest("hex");
}

export function buscarPorHash(hash: string): Venda | undefined {
  const id = idempotencyIndex.get(hash);
  if (!id) return undefined;

  const venda = vendasStore.get(id);
  if (!venda || venda.ttl < Date.now()) {
    idempotencyIndex.delete(hash);
    return undefined;
  }

  return venda;
}

export function criarVenda(
  produto: string,
  valor: number,
  cenario: "ok" | "falha" = "ok"
): { venda: Venda; duplicada: boolean } {
  const hash = gerarHashPayload(produto, valor);
  const existente = buscarPorHash(hash);

  if (existente) {
    return { venda: existente, duplicada: true };
  }

  const novaVenda: Venda = {
    id: randomUUID(),
    produto,
    valor,
    status: "RECEBIDA",
    cenario,
    hashIdempotencia: hash,
    ttl: Date.now() + TTL_24H_MS,
    tentativas: 0,
  };

  vendasStore.set(novaVenda.id, novaVenda);
  idempotencyIndex.set(hash, novaVenda.id);

  return { venda: novaVenda, duplicada: false };
}