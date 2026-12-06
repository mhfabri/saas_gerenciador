
// Cliente Supabase disponibilizado pelo auth.js antes de carregar este arquivo.
const supabaseClient = window.supabaseClient;

// Usuário autenticado, clientes e produtos usados nos lançamentos.
let userAtual = null;
let clientes = [];
let estoque = [];
let clienteSelecionadoParaGasto = null;

// Elementos da página.
const searchInput = document.querySelector("#searchInput");
const newClientButton = document.querySelector("#newClientButton");

searchInput.addEventListener("input", pesquisarCliente);
newClientButton.addEventListener("click", novoCliente);

// Inicializa a página: valida a sessão e busca os dados da conta.
async function testarConexao() {
    if (!supabaseClient) {
        console.error("Supabase não encontrado. Verifique window.supabaseClient no auth.js.");
        alert("Não foi possível conectar ao Supabase.");
        return;
    }

    const { data, error } = await supabaseClient.auth.getUser();

    if (error || !data.user) {
        console.error("Erro ao verificar usuário:", error?.message || "Usuário não autenticado.");
        alert("Não foi possível identificar sua conta. Faça login novamente.");
        return;
    }

    userAtual = data.user;

    console.log("Supabase conectado. Usuário:", userAtual.id);

    // Carrega clientes e produtos da conta autenticada.
    await carregarClientes();
    await carregarEstoque();
}

// Busca somente os clientes que pertencem ao usuário logado.
async function carregarClientes() {
    if (!userAtual) return;

    const { data, error } = await supabaseClient
        .from("clientes")
        .select("id, nome, email, telefone, user_id, gastos, pagamentos")
        .eq("user_id", userAtual.id)
        .order("nome", { ascending: true });

    if (error) {
        console.error("Erro ao carregar clientes:", error);
        alert("Não foi possível carregar os clientes: " + error.message);
        return;
    }

    clientes = (data || []).map(cliente => ({
        ...cliente,
        gastos: Array.isArray(cliente.gastos) ? cliente.gastos : [],
        pagamentos: Array.isArray(cliente.pagamentos) ? cliente.pagamentos : []
    }));

    exibirClientes();
}

// Salva os gastos e pagamentos do cliente no registro correspondente do Supabase.
async function salvarCliente(cliente) {
    if (!userAtual || !cliente) return false;

    const { error } = await supabaseClient
        .from("clientes")
        .update({
            gastos: cliente.gastos,
            pagamentos: cliente.pagamentos
        })
        .eq("id", cliente.id)
        .eq("user_id", userAtual.id);

    if (error) {
        console.error("Erro ao salvar alterações do cliente:", error);
        alert("Não foi possível salvar as alterações: " + error.message);
        return false;
    }

    return true;
}

// Carrega produtos do Supabase para permitir registrar gastos dos clientes.
async function carregarEstoque() {
    if (!userAtual) return;

    const { data, error } = await supabaseClient
        .from("produtos")
        .select("id, nome, preco, quantidade, user_id")
        .eq("user_id", userAtual.id)
        .order("nome", { ascending: true });

    if (error) {
        console.error("Erro ao carregar produtos:", error);
        alert("Não foi possível carregar os produtos: " + error.message);
        return;
    }

    estoque = (data || []).map(produto => ({
        ...produto,
        preco: Number(produto.preco),
        quantidade: Number(produto.quantidade)
    }));
}

function formatarDataParaExibicao(dataISO) {
    let [ano, mes, dia] = dataISO.split("-");
    return `${dia}/${mes}/${ano}`;
}

function formatarDataParaSalvar(dataBR) {
    let [dia, mes, ano] = dataBR.split("/");
    return `${ano}-${mes}-${dia}`;
}

// Cadastra o cliente diretamente no Supabase.
async function novoCliente() {
    if (!userAtual) {
        alert("Aguarde a identificação da sua conta.");
        return;
    }

    const nome = prompt("Digite o nome do cliente:");
    if (!nome || !nome.trim()) return;

    // O id é gerado pelo próprio Supabase (coluna id do tipo int8).
    const { data, error } = await supabaseClient
        .from("clientes")
        .insert([{
            nome: nome.trim(),
            user_id: userAtual.id,
            gastos: [],
            pagamentos: []
        }])
        .select("id, nome, email, telefone, user_id, gastos, pagamentos")
        .single();

    if (error) {
        console.error("Erro ao cadastrar cliente:", error);
        alert("Não foi possível cadastrar o cliente: " + error.message);
        return;
    }

    clientes.push({
        ...data,
        gastos: Array.isArray(data.gastos) ? data.gastos : [],
        pagamentos: Array.isArray(data.pagamentos) ? data.pagamentos : []
    });

    exibirClientes();
    alert("Cliente adicionado com sucesso!");
}

function pesquisarCliente() {
    let input = document.getElementById("searchInput").value.toLowerCase();

    let clientesFiltrados = clientes.filter(cliente =>
        cliente.nome.toLowerCase().includes(input)
    );

    exibirClientes(clientesFiltrados);
}

function handleKeyPress(event) {
    if (event.keyCode === 13 || event.which === 13) {
        event.target.classList.add("search-activated");

        setTimeout(() => {
            event.target.classList.remove("search-activated");
        }, 200);

        pesquisarCliente();
    }
}

function toggleSelecaoProduto(idCliente) {
    // Fecha todas as outras seleções de produto.
    document.querySelectorAll('.selecao-produto').forEach(el => {
        el.style.display = 'none';
    });

    // Se já está aberto, fecha.
    let selecaoAtual = document.getElementById(`selecao-produto-${idCliente}`);

    if (selecaoAtual && selecaoAtual.style.display === 'block') {
        selecaoAtual.style.display = 'none';
        return;
    }

    // Abre a seleção para este cliente.
    if (estoque.length === 0) {
        alert("Não há produtos cadastrados. Adicione produtos primeiro.");
        return;
    }

    let select = document.createElement('select');
    select.id = `produto-select-${idCliente}`;

    estoque.forEach((produto, index) => {
        let option = document.createElement('option');

        option.value = index;
        option.textContent = `${produto.nome} (R$ ${produto.preco.toFixed(2)})`;

        select.appendChild(option);
    });

    // Container para quantidade com botões + e -.
    let quantidadeContainer = document.createElement('div');
    quantidadeContainer.className = 'quantidade-container';

    let diminuirBtn = document.createElement('button');
    diminuirBtn.className = 'quantidade-btn';
    diminuirBtn.textContent = '-';
    diminuirBtn.onclick = () => ajustarQuantidade(idCliente, -1);

    let quantidadeInput = document.createElement('input');
    quantidadeInput.type = 'number';
    quantidadeInput.id = `quantidade-input-${idCliente}`;
    quantidadeInput.className = 'quantidade-input';
    quantidadeInput.min = '1';
    quantidadeInput.value = '1';
    quantidadeInput.onchange = () => atualizarValorTotal(idCliente);

    let aumentarBtn = document.createElement('button');
    aumentarBtn.className = 'quantidade-btn';
    aumentarBtn.textContent = '+';
    aumentarBtn.onclick = () => ajustarQuantidade(idCliente, 1);

    quantidadeContainer.appendChild(diminuirBtn);
    quantidadeContainer.appendChild(quantidadeInput);
    quantidadeContainer.appendChild(aumentarBtn);

    // Container para mostrar o valor total.
    let valorTotalContainer = document.createElement('div');
    valorTotalContainer.id = `valor-total-${idCliente}`;
    valorTotalContainer.className = 'valor-total';
    valorTotalContainer.textContent = 'Total: R$ 0.00';

    let confirmarBtn = document.createElement('button');
    confirmarBtn.textContent = 'Confirmar';
    confirmarBtn.onclick = () => confirmarGasto(idCliente);

    let cancelarBtn = document.createElement('button');
    cancelarBtn.textContent = 'Cancelar';
    cancelarBtn.onclick = () => selecaoAtual.style.display = 'none';

    selecaoAtual = document.createElement('div');
    selecaoAtual.id = `selecao-produto-${idCliente}`;
    selecaoAtual.className = 'selecao-produto';

    selecaoAtual.appendChild(select);
    selecaoAtual.appendChild(quantidadeContainer);
    selecaoAtual.appendChild(valorTotalContainer);
    selecaoAtual.appendChild(confirmarBtn);
    selecaoAtual.appendChild(cancelarBtn);

    let clienteRow = document.querySelector(`tr.cliente[data-id="${idCliente}"]`);

    if (clienteRow) {
        clienteRow.parentNode.insertBefore(selecaoAtual, clienteRow.nextSibling);
    }

    selecaoAtual.style.display = 'block';

    // Atualiza o valor total inicial.
    atualizarValorTotal(idCliente);
}

function ajustarQuantidade(idCliente, delta) {
    let input = document.getElementById(`quantidade-input-${idCliente}`);
    let novaQuantidade = parseInt(input.value) + delta;

    if (novaQuantidade < 1) novaQuantidade = 1;

    input.value = novaQuantidade;

    atualizarValorTotal(idCliente);
}

function atualizarValorTotal(idCliente) {
    let select = document.getElementById(`produto-select-${idCliente}`);
    let quantidadeInput = document.getElementById(`quantidade-input-${idCliente}`);
    let valorTotalContainer = document.getElementById(`valor-total-${idCliente}`);

    if (!select || !quantidadeInput || !valorTotalContainer) return;

    let indexProduto = select.value;
    let quantidade = parseInt(quantidadeInput.value);

    if (isNaN(quantidade) || quantidade < 1) {
        quantidadeInput.value = 1;
        quantidade = 1;
    }

    let produto = estoque[indexProduto];
    let valorTotal = quantidade * produto.preco;

    valorTotalContainer.textContent = `Total: R$ ${valorTotal.toFixed(2)}`;
}

// Registra o gasto no JSONB do cliente no Supabase.
async function confirmarGasto(idCliente) {
    let select = document.getElementById(`produto-select-${idCliente}`);
    let quantidadeInput = document.getElementById(`quantidade-input-${idCliente}`);

    if (!select || !quantidadeInput) return;

    let indexProduto = select.value;
    let quantidade = parseInt(quantidadeInput.value);

    if (isNaN(quantidade) || quantidade <= 0) {
        alert("Quantidade inválida.");
        return;
    }

    let produto = estoque[indexProduto];
    let valorTotal = quantidade * produto.preco;
    let dataHora = new Date().toISOString().split('T')[0];

    let cliente = clientes.find(c => String(c.id) === String(idCliente));

    cliente.gastos.push({
        produto: produto.nome,
        quantidade: quantidade,
        valor: valorTotal,
        data: formatarDataParaExibicao(dataHora)
    });

    await salvarCliente(cliente);
    exibirClientes();

    // Fecha a seleção de produto.
    document.getElementById(`selecao-produto-${idCliente}`).style.display = 'none';
}

function exibirClientes(clientesParaExibir = clientes) {
    let clientesTableBody = document.getElementById("clientesTableBody");

    clientesTableBody.innerHTML = "";

    const clientesOrdenados = ordenarClientes(clientesParaExibir);

    clientesParaExibir.forEach((cliente) => {
        let totalGasto = calcularTotal(cliente.gastos);
        let totalPago = calcularTotal(cliente.pagamentos);
        let valorPendente = totalGasto - totalPago;

        let clienteRow = `
            <tr class="cliente" data-id="${cliente.id}" onclick="toggleDetalhes('${cliente.id}')">
                <td>${cliente.nome}</td>
                <td>R$ ${valorPendente.toFixed(2)}</td>
                <td class="actions-cell">
                    <button onclick="event.stopPropagation(); toggleSelecaoProduto('${cliente.id}')">Adicionar Gasto</button>
                    <button onclick="event.stopPropagation(); registrarPagamento('${cliente.id}')">Registrar Pagamento</button>
                    <button onclick="event.stopPropagation(); excluirCliente('${cliente.id}')">Excluir Cliente</button>
                </td>
            </tr>
            <tr id="detalhes-${cliente.id}" class="detalhes" style="display: none;">
                <td colspan="3">
                    <table width="100%">
                        <tr>
                            <th>Gastos</th>
                            <th>Pagamentos</th>
                        </tr>
                        <tr>
                            <td>
                                ${cliente.gastos.map((gasto, i) => `
                                    <div class="gasto-container">
                                        ${gasto.produto} -
                                        <div class="gasto-quantidade-container"></div>
                                        x R$ ${(gasto.valor / gasto.quantidade).toFixed(2)} =
                                        R$ ${gasto.valor.toFixed(2)} - <b>${gasto.data}</b>

                                        <button onclick="event.stopPropagation(); editarDataGasto('${cliente.id}', ${i})">Editar Data</button>

                                        <button onclick="event.stopPropagation(); excluirGasto('${cliente.id}', ${i})" class="delete-btn">Excluir</button>
                                    </div>
                                `).join("")}
                            </td>
                            <td>
                                ${cliente.pagamentos.map((pagamento, i) => `
                                    R$ ${pagamento.valor.toFixed(2)} - <b>${pagamento.data}</b>

                                    <button onclick="event.stopPropagation(); editarDataPagamento('${cliente.id}', ${i})">Editar Data</button>

                                    <button onclick="event.stopPropagation(); excluirPagamento('${cliente.id}', ${i})" class="delete-btn">Excluir</button>
                                `).join("<br>")}
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        `;

        clientesTableBody.innerHTML += clienteRow;
    });
}

async function atualizarQuantidadeManual(idCliente, indexGasto, novaQuantidade) {
    let cliente = clientes.find(c => String(c.id) === String(idCliente));

    if (!cliente || !cliente.gastos[indexGasto]) return;

    novaQuantidade = parseInt(novaQuantidade);

    if (isNaN(novaQuantidade)) {
        alert("Quantidade inválida!");
        exibirClientes();
        return;
    }

    if (novaQuantidade < 1) {
        alert("A quantidade não pode ser menor que 1");
        exibirClientes();
        return;
    }

    // Encontra o produto no estoque para obter o preço unitário correto.
    let produto = estoque.find(p => p.nome === cliente.gastos[indexGasto].produto);

    if (!produto) {
        alert("Produto não encontrado no estoque!");
        return;
    }

    cliente.gastos[indexGasto].quantidade = novaQuantidade;
    cliente.gastos[indexGasto].valor = produto.preco * novaQuantidade;

    await salvarCliente(cliente);
    exibirClientes();
}

async function alterarQuantidadeGasto(idCliente, indexGasto, delta) {
    let cliente = clientes.find(c => String(c.id) === String(idCliente));

    if (!cliente || !cliente.gastos[indexGasto]) return;

    let novaQuantidade = cliente.gastos[indexGasto].quantidade + delta;

    if (novaQuantidade < 1) {
        alert("A quantidade não pode ser menor que 1");
        return;
    }

    let produto = estoque.find(p => p.nome === cliente.gastos[indexGasto].produto);

    if (!produto) {
        alert("Produto não encontrado no estoque!");
        return;
    }

    cliente.gastos[indexGasto].quantidade = novaQuantidade;
    cliente.gastos[indexGasto].valor = produto.preco * novaQuantidade;

    await salvarCliente(cliente);
    exibirClientes();
}

async function editarDataPagamento(idCliente, indexPagamento) {
    let cliente = clientes.find(c => String(c.id) === String(idCliente));

    if (!cliente) return;

    let novaData = prompt(
        "Digite a nova data (DD/MM/YYYY):",
        cliente.pagamentos[indexPagamento].data
    );

    if (!novaData || !/^\d{2}\/\d{2}\/\d{4}$/.test(novaData)) {
        alert("Formato de data inválido!");
        return;
    }

    cliente.pagamentos[indexPagamento].data = novaData;

    await salvarCliente(cliente);
    exibirClientes();
}

// Exclui o cliente diretamente no Supabase.
async function excluirCliente(idCliente) {
    const cliente = clientes.find(c => String(c.id) === String(idCliente));
    if (!cliente) return;

    if (!confirm("Tem certeza que deseja excluir este cliente?")) return;

    const { error } = await supabaseClient
        .from("clientes")
        .delete()
        .eq("id", cliente.id)
        .eq("user_id", userAtual.id);

    if (error) {
        console.error("Erro ao excluir cliente:", error);
        alert("Não foi possível excluir o cliente: " + error.message);
        return;
    }

    clientes = clientes.filter(c => String(c.id) !== String(idCliente));
    exibirClientes();
    alert("Cliente excluído com sucesso!");
}

async function excluirGasto(idCliente, indexGasto) {
    let cliente = clientes.find(c => String(c.id) === String(idCliente));

    if (!cliente) return;

    if (confirm("Tem certeza que deseja excluir este gasto?")) {
        cliente.gastos.splice(indexGasto, 1);

        await salvarCliente(cliente);
        exibirClientes();
    }
}

async function excluirPagamento(idCliente, indexPagamento) {
    let cliente = clientes.find(c => String(c.id) === String(idCliente));

    if (!cliente) return;

    if (confirm("Tem certeza que deseja excluir este pagamento?")) {
        cliente.pagamentos.splice(indexPagamento, 1);

        await salvarCliente(cliente);
        exibirClientes();
    }
}

function calcularTotal(lista) {
    return lista.reduce((total, item) => total + item.valor, 0);
}

function toggleDetalhes(idCliente) {
    let detalhes = document.getElementById(`detalhes-${idCliente}`);

    detalhes.style.display =
        detalhes.style.display === "none" ? "table-row" : "none";
}

// Registra o pagamento no JSONB do cliente no Supabase.
async function registrarPagamento(idCliente) {
    let cliente = clientes.find(c => String(c.id) === String(idCliente));

    if (!cliente) {
        alert("Cliente não encontrado.");
        return;
    }

    // Calcula o valor pendente do cliente.
    let totalGasto = calcularTotal(cliente.gastos);
    let totalPago = calcularTotal(cliente.pagamentos);
    let valorPendente = totalGasto - totalPago;

    if (valorPendente <= 0) {
        alert("Este cliente não possui valor pendente para pagamento.");
        return;
    }

    let valorPagamento = parseFloat(
        prompt(`Digite o valor do pagamento (Valor pendente: R$ ${valorPendente.toFixed(2)}):`)
    );

    if (isNaN(valorPagamento) || valorPagamento <= 0) {
        alert("Valor inválido. Digite um valor maior que zero.");
        return;
    }

    if (valorPagamento > valorPendente) {
        alert("O valor do pagamento é maior do que o valor pendente.");
        return;
    }

    let dataHora = new Date().toISOString().split('T')[0];

    cliente.pagamentos.push({
        valor: valorPagamento,
        data: formatarDataParaExibicao(dataHora)
    });

    await salvarCliente(cliente);
    exibirClientes();

    alert("Pagamento registrado com sucesso!");
}

async function editarDataGasto(idCliente, indexGasto) {
    let cliente = clientes.find(c => String(c.id) === String(idCliente));

    if (!cliente) {
        alert("Cliente não encontrado.");
        return;
    }

    let gasto = cliente.gastos[indexGasto];

    if (!gasto) {
        alert("Gasto não encontrado.");
        return;
    }

    let novaData = prompt(
        "Digite a nova data (DD/MM/YYYY):",
        gasto.data
    );

    if (!novaData || !/^\d{2}\/\d{2}\/\d{4}$/.test(novaData)) {
        alert("Formato de data inválido! Use o formato DD/MM/YYYY.");
        return;
    }

    gasto.data = novaData;

    await salvarCliente(cliente);
    exibirClientes();

    alert("Data do gasto atualizada com sucesso!");
}

function ordenarClientes(clientes) {
    return clientes.sort((a, b) => {
        const nomeA = a.nome.toUpperCase();
        const nomeB = b.nome.toUpperCase();

        if (nomeA < nomeB) return -1;
        if (nomeA > nomeB) return 1;

        return 0;
    });
}

// Inicializa os dados do Supabase após o script ser carregado.
testarConexao();
