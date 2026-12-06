import { supabase } from "../supabase.js";

let userAtual = null;
let estoque = [];

const addProductButton = document.querySelector("#addProductButton");
const searchInput = document.querySelector("#searchInput");
const toggleStockButton = document.querySelector("#toggleStockButton");

addProductButton?.addEventListener("click", abastecerEstoque);
searchInput?.addEventListener("input", exibirEstoque);
toggleStockButton?.addEventListener("click", toggleEstoque);

testarConexao();

async function testarConexao() {
    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user || !data.user.email_confirmed_at) {
        console.error(
            "Usuário não autenticado ou e-mail não confirmado:",
            error?.message || "A confirmação do e-mail é necessária."
        );
        alert("Faça login com uma conta cujo e-mail já foi confirmado.");
        window.location.replace("login.html");
        return;
    }

    userAtual = data.user;
    await carregarEstoque();
}

async function carregarEstoque() {
    const { data, error } = await supabase
        .from("produtos")
        .select("id, nome, preco, quantidade, user_id")
        .eq("user_id", userAtual.id)
        .order("nome", { ascending: true });

    if (error) {
        console.error("Erro ao carregar produtos:", error);
        alert("Não foi possível carregar o estoque: " + error.message);
        return;
    }

    estoque = (data || []).map(produto => ({
        ...produto,
        preco: Number(produto.preco),
        quantidade: Number(produto.quantidade)
    }));

    exibirEstoque();
}

async function abastecerEstoque() {
    if (!userAtual) {
        alert("Sua conta ainda não foi identificada. Tente novamente.");
        return;
    }

    const nomeProduto = prompt("Digite o nome do produto:");
    if (!nomeProduto || !nomeProduto.trim()) return;

    const preco = Number.parseFloat(prompt("Digite o preço unitário do produto:"));
    if (!Number.isFinite(preco) || preco < 0) {
        alert("Preço inválido. Digite um valor igual ou maior que zero.");
        return;
    }

    const quantidade = Number.parseInt(prompt("Digite a quantidade em estoque:"), 10);
    if (!Number.isInteger(quantidade) || quantidade < 0) {
        alert("Quantidade inválida. Digite um número igual ou maior que zero.");
        return;
    }

    const { data, error } = await supabase
        .from("produtos")
        .insert([{
            nome: nomeProduto.trim(),
            preco,
            quantidade,
            user_id: userAtual.id
        }])
        .select("id, nome, preco, quantidade, user_id")
        .single();

    if (error) {
        console.error("Erro ao cadastrar produto:", error);
        alert("Não foi possível cadastrar o produto: " + error.message);
        return;
    }

    estoque.push({
        ...data,
        preco: Number(data.preco),
        quantidade: Number(data.quantidade)
    });
    estoque.sort((a, b) => a.nome.localeCompare(b.nome));
    exibirEstoque();
    alert("Produto adicionado com sucesso!");
}

function toggleEstoque() {
    const estoqueSection = document.getElementById("estoqueSection");
    if (!estoqueSection) return;

    const estaOculto = getComputedStyle(estoqueSection).display === "none";
    estoqueSection.style.display = estaOculto ? "block" : "none";
    toggleStockButton?.setAttribute("aria-expanded", String(estaOculto));
    exibirEstoque();
}

function exibirEstoque() {
    const estoqueTableBody = document.getElementById("estoqueTableBody");
    if (!estoqueTableBody) return;

    const termo = searchInput?.value.trim().toLocaleLowerCase("pt-BR") || "";
    const produtosFiltrados = estoque.filter(produto =>
        produto.nome.toLocaleLowerCase("pt-BR").includes(termo)
    );

    estoqueTableBody.replaceChildren();

    produtosFiltrados.forEach(produto => {
        const row = document.createElement("tr");
        const nomeCell = document.createElement("td");
        const precoCell = document.createElement("td");
        const quantidadeCell = document.createElement("td");
        const acoesCell = document.createElement("td");
        const editarButton = document.createElement("button");
        const excluirButton = document.createElement("button");

        nomeCell.textContent = produto.nome;
        precoCell.textContent = `R$ ${produto.preco.toFixed(2)}`;
        quantidadeCell.textContent = String(produto.quantidade);
        editarButton.type = "button";
        editarButton.textContent = "Editar";
        editarButton.addEventListener("click", () => editarProduto(produto));
        excluirButton.type = "button";
        excluirButton.textContent = "Excluir";
        excluirButton.addEventListener("click", () => excluirProduto(produto));

        acoesCell.append(editarButton, excluirButton);
        row.append(nomeCell, precoCell, quantidadeCell, acoesCell);
        estoqueTableBody.appendChild(row);
    });
}

async function editarProduto(produto) {
    const novoEstoque = Number.parseInt(
        prompt("Digite a nova quantidade em estoque:", String(produto.quantidade)),
        10
    );

    if (!Number.isInteger(novoEstoque) || novoEstoque < 0) {
        alert("Quantidade inválida. Digite um número igual ou maior que zero.");
        return;
    }

    const { error } = await supabase
        .from("produtos")
        .update({ quantidade: novoEstoque })
        .eq("id", produto.id)
        .eq("user_id", userAtual.id);

    if (error) {
        console.error("Erro ao editar produto:", error);
        alert("Não foi possível editar o produto: " + error.message);
        return;
    }

    produto.quantidade = novoEstoque;
    exibirEstoque();
    alert("Produto editado com sucesso!");
}

async function excluirProduto(produto) {
    if (!confirm("Tem certeza que deseja excluir este produto?")) return;

    const { error } = await supabase
        .from("produtos")
        .delete()
        .eq("id", produto.id)
        .eq("user_id", userAtual.id);

    if (error) {
        console.error("Erro ao excluir produto:", error);
        alert("Não foi possível excluir o produto: " + error.message);
        return;
    }

    estoque = estoque.filter(item => item.id !== produto.id);
    exibirEstoque();
    alert("Produto excluído com sucesso!");
}
