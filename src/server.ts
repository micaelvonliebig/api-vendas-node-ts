import express from "express";

const app = express();
app.use(express.json());

const vendas = [
  { id: 1, produto: "Curso SQL", valor: 197 },
  { id: 2, produto: "Livro Head First", valor: 150 },
];

app.get("/vendas", (req, res) => {
  return res.status(200).json(vendas);
});

app.listen(3000, () => {
  console.log("Servidor rodando em http://localhost:3000");
});

app.post("/vendas", (req, res) => {
  const { produto, valor } = req.body;

  if (!produto || !valor) {
    return res.status(400).json({ erro: "Produto e valor são obrigatórios"});
  }

  const novaVenda = {
    id: vendas.length + 1,
    produto,
    valor
  };

  vendas.push(novaVenda);

  return res.status(201).json(novaVenda);
});

app.delete("/vendas/:id", (req, res) => {
  const id = Number(req.params.id);
  const index = vendas.findIndex((venda) => venda.id === id);

  if (index === -1) {
    return res.status(404).json({ erro: "Venda não encontrada" });
  }

  vendas.splice(index, 1);

  return res.status(204).send();
});
