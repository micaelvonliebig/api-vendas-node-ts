import express from "express";
import { logEvent } from "./logger.js";
import { dlq, enqueueVenda, mainQueue } from "./queue.js";
import { criarVenda, vendasStore } from "./store.js";

const app = express();
app.use(express.json());

// Health check (equivalente ao GET /health)
app.get("/health", (req, res) => {
  return res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
});

// Lista todas as vendas
app.get("/vendas", (req, res) => {
  return res.status(200).json(Array.from(vendasStore.values()));
});

// Consulta o status de uma venda específica (GET /vendas/:id)
app.get("/vendas/:id", (req, res) => {
  const venda = vendasStore.get(req.params.id);

  if (!venda) {
    return res.status(404).json({ erro: "Venda não encontrada" });
  }

  return res.status(200).json(venda);
});

// Cria venda de forma assíncrona (equivalente ao POST /inscricoes)
app.post("/vendas", (req, res) => {
  const { produto, valor, cenario = "ok" } = req.body;

  if (!produto || typeof valor !== "number" || valor <= 0) {
    return res.status(400).json({
      erro: "produto (string) e valor (número > 0) são obrigatórios",
    });
  }

  const { venda, duplicada } = criarVenda(produto, valor, cenario);

  if (duplicada) {
    logEvent("sale_idempotent_hit", { id: venda.id, status: venda.status });
    return res.status(202).json({
      id: venda.id,
      status: venda.status,
      duplicada: true,
    });
  }

  // Marca como NA_FILA e despacha para o "SQS"
  venda.status = "NA_FILA";
  enqueueVenda(venda.id);

  return res.status(202).json({
    id: venda.id,
    status: venda.status,
    duplicada: false,
  });
});

// Remove uma venda pelo ID
app.delete("/vendas/:id", (req, res) => {
  const removido = vendasStore.delete(req.params.id);

  if (!removido) {
    return res.status(404).json({ erro: "Venda não encontrada" });
  }

  return res.status(204).send();
});

// Inspeciona a fila principal e a DLQ (ótimo para testar!)
app.get("/admin/status", (req, res) => {
  return res.status(200).json({
    filaPrincipal: mainQueue.length,
    dlq: dlq.length,
    mensagensDlq: dlq,
  });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});