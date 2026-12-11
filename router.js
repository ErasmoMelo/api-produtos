// router.js - rotas da API de produtos
const express = require("express");
const router = express.Router();

const URL_API = "https://dummyjson.com";

// ---------- funções auxiliares ----------

// faz a requisição na API externa e trata a resposta
async function buscarNaApi(url) {
  const response = await fetch(url);

  if (!response.ok) {
    const erro = new Error("Erro na API externa");
    erro.status = response.status;
    throw erro;
  }

  const dados = await response.json();
  return dados;
}

// deixa só os atributos que o professor pediu
function formatarProduto(p) {
  return {
    id: p.id,
    titulo: p.title,
    descricao: p.description,
    preco: p.price,
    categoria: p.category,
    estoque: p.stock,
    imagem: p.thumbnail
  };
}

// busca a lista de categorias (slugs)
async function buscarCategorias() {
  const dados = await buscarNaApi(URL_API + "/products/categories");
  // a API retorna objetos com slug e name
  return dados.map((c) => (typeof c === "string" ? c : c.slug));
}

// trata os erros nas rotas
function tratarErro(erro, res) {
  console.log("Erro:", erro.message);

  if (erro.status === 404) {
    return res.status(404).json({ erro: "Recurso não encontrado na API externa" });
  }
  if (erro.status) {
    return res.status(502).json({
      erro: "A API externa retornou um erro",
      statusApiExterna: erro.status
    });
  }
  // erro de rede, por exemplo
  return res.status(500).json({ erro: "Erro interno ao consultar a API externa" });
}

// ---------- função que lista os produtos ----------
// serve para /produtos e /produtos/buscar
async function listarProdutos(req, res, exigirNome) {
  try {
    const { nome, categoria, ordenar, ordem } = req.query;

    // valida o nome
    if (exigirNome && (!nome || nome.trim() === "")) {
      return res.status(400).json({ erro: "Informe o parâmetro nome. Ex: ?nome=phone" });
    }

    // valida page e limit
    const page = req.query.page === undefined ? 1 : Number(req.query.page);
    const limit = req.query.limit === undefined ? 10 : Number(req.query.limit);

    if (!Number.isInteger(page) || page < 1) {
      return res.status(400).json({ erro: "page deve ser um número inteiro maior que 0" });
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      return res.status(400).json({ erro: "limit deve ser um número inteiro entre 1 e 100" });
    }

    // valida ordenação
    if (ordenar !== undefined && ordenar !== "titulo" && ordenar !== "preco") {
      return res.status(400).json({ erro: "ordenar deve ser titulo ou preco" });
    }
    if (ordem !== undefined && ordem !== "asc" && ordem !== "desc") {
      return res.status(400).json({ erro: "ordem deve ser asc ou desc" });
    }

    // valida a categoria
    if (categoria !== undefined) {
      const categorias = await buscarCategorias();
      if (!categorias.includes(categoria)) {
        return res.status(400).json({ erro: "Categoria inválida: " + categoria });
      }
    }

    // escolhe o endpoint da API externa (limit=0 traz todos os produtos)
    let url = URL_API + "/products?limit=0";
    if (nome) {
      url = URL_API + "/products/search?q=" + encodeURIComponent(nome.trim()) + "&limit=0";
    } else if (categoria) {
      url = URL_API + "/products/category/" + encodeURIComponent(categoria) + "?limit=0";
    }

    const dados = await buscarNaApi(url);
    let produtos = dados.products.map(formatarProduto);

    // se veio nome e categoria juntos, filtra a categoria aqui
    if (nome && categoria) {
      produtos = produtos.filter((p) => p.categoria === categoria);
    }

    // ordenação
    if (ordenar) {
      produtos.sort((a, b) => {
        if (ordenar === "titulo") {
          return a.titulo.localeCompare(b.titulo);
        }
        return a.preco - b.preco;
      });
      if (ordem === "desc") {
        produtos.reverse();
      }
    }

    // paginação
    const totalItens = produtos.length;
    const totalPaginas = Math.ceil(totalItens / limit);
    const inicio = (page - 1) * limit;
    const fim = inicio + limit;
    const pagina = produtos.slice(inicio, fim);

    return res.status(200).json({
      paginacao: {
        paginaAtual: page,
        limite: limit,
        totalItens: totalItens,
        totalPaginas: totalPaginas,
        temProxima: page < totalPaginas,
        temAnterior: page > 1
      },
      produtos: pagina
    });
  } catch (erro) {
    return tratarErro(erro, res);
  }
}

// ---------- rotas ----------

// GET /api/produtos  (aceita categoria, nome, ordenar, ordem, page, limit)
router.get("/produtos", (req, res) => {
  listarProdutos(req, res, false);
});

// GET /api/produtos/buscar?nome=phone
// (precisa vir ANTES da rota /produtos/:id)
router.get("/produtos/buscar", (req, res) => {
  listarProdutos(req, res, true);
});

// GET /api/produtos/:id
router.get("/produtos/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ erro: "O id deve ser um número inteiro maior que 0" });
    }

    const produto = await buscarNaApi(URL_API + "/products/" + id);
    return res.status(200).json(formatarProduto(produto));
  } catch (erro) {
    if (erro.status === 404) {
      return res.status(404).json({ erro: "Produto não encontrado" });
    }
    return tratarErro(erro, res);
  }
});

// GET /api/categorias
router.get("/categorias", async (req, res) => {
  try {
    const categorias = await buscarCategorias();
    return res.status(200).json({ total: categorias.length, categorias: categorias });
  } catch (erro) {
    return tratarErro(erro, res);
  }
});

module.exports = router;
