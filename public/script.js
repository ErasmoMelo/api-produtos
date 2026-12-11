// script.js - consome a nossa API (/api/produtos e /api/categorias)

let paginaAtual = 1;

const inputNome = document.getElementById("nome");
const selectCategoria = document.getElementById("categoria");
const selectOrdenar = document.getElementById("ordenar");
const selectOrdem = document.getElementById("ordem");
const selectLimit = document.getElementById("limit");
const lista = document.getElementById("lista");
const mensagem = document.getElementById("mensagem");
const infoPagina = document.getElementById("infoPagina");
const btnAnterior = document.getElementById("btnAnterior");
const btnProxima = document.getElementById("btnProxima");

// carrega as categorias no select
async function carregarCategorias() {
  try {
    const response = await fetch("/api/categorias");
    const dados = await response.json();

    for (let i = 0; i < dados.categorias.length; i++) {
      const option = document.createElement("option");
      option.value = dados.categorias[i];
      option.textContent = dados.categorias[i];
      selectCategoria.appendChild(option);
    }
  } catch (erro) {
    mensagem.textContent = "Erro ao carregar as categorias";
  }
}

// busca os produtos de acordo com os filtros
async function carregarProdutos() {
  mensagem.textContent = "";

  // monta a url com os parâmetros
  let url = "/api/produtos?page=" + paginaAtual + "&limit=" + selectLimit.value;

  if (inputNome.value.trim() !== "") {
    url += "&nome=" + encodeURIComponent(inputNome.value.trim());
  }
  if (selectCategoria.value !== "") {
    url += "&categoria=" + selectCategoria.value;
  }
  if (selectOrdenar.value !== "") {
    url += "&ordenar=" + selectOrdenar.value + "&ordem=" + selectOrdem.value;
  }

  try {
    const response = await fetch(url);
    const dados = await response.json();

    if (!response.ok) {
      mensagem.textContent = dados.erro;
      return;
    }

    mostrarProdutos(dados.produtos);
    atualizarPaginacao(dados.paginacao);
  } catch (erro) {
    mensagem.textContent = "Erro ao conectar com o servidor";
  }
}

// mostra os cards na tela
function mostrarProdutos(produtos) {
  lista.innerHTML = "";

  if (produtos.length === 0) {
    mensagem.textContent = "Nenhum produto encontrado";
    return;
  }

  for (let i = 0; i < produtos.length; i++) {
    const p = produtos[i];
    lista.innerHTML +=
      '<div class="card">' +
      '<img src="' + p.imagem + '" alt="' + p.titulo + '">' +
      "<h3>" + p.titulo + "</h3>" +
      "<p>" + p.categoria + "</p>" +
      '<p class="preco">$ ' + p.preco + "</p>" +
      "<p>Estoque: " + p.estoque + "</p>" +
      "</div>";
  }
}

// atualiza os botões e o texto da página
function atualizarPaginacao(paginacao) {
  infoPagina.textContent =
    "Página " + paginacao.paginaAtual + " de " + paginacao.totalPaginas +
    " (" + paginacao.totalItens + " produtos)";

  btnAnterior.disabled = !paginacao.temAnterior;
  btnProxima.disabled = !paginacao.temProxima;
}

// eventos
document.getElementById("btnBuscar").addEventListener("click", function () {
  paginaAtual = 1;
  carregarProdutos();
});

btnAnterior.addEventListener("click", function () {
  paginaAtual--;
  carregarProdutos();
});

btnProxima.addEventListener("click", function () {
  paginaAtual++;
  carregarProdutos();
});

// quando abre a página
carregarCategorias();
carregarProdutos();
