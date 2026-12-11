// app.js - arquivo principal do servidor
const express = require("express");
const router = require("./router");

const app = express();
const PORT = 3000;

app.use(express.json());

// serve a página HTML da pasta public
app.use(express.static("public"));

// todas as rotas da API começam com /api
app.use("/api", router);

// rota que não existe
app.use((req, res) => {
  res.status(404).json({ erro: "Rota não encontrada" });
});

app.listen(PORT, () => {
  console.log("Servidor rodando em http://localhost:" + PORT);
});
