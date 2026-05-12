const progressBar = document.getElementById("progressBar");
const reveals = document.querySelectorAll(".reveal");
const themeBtn = document.getElementById("themeBtn");
const counters = document.querySelectorAll("[data-count]");
const scoreElement = document.getElementById("score");
const totalQuestionsElement = document.getElementById("totalQuestions");
const quizContainer = document.getElementById("quizContainer");

let score = 0;
let countersStarted = false;
let quantidadePerguntasQuiz = 10;

let products = [
    { id: 1, name: "Calça Jeans", price: 200, stock: 12, icon: "👖" },
    { id: 2, name: "Meia Casual", price: 20, stock: 35, icon: "🧦" },
    { id: 3, name: "Camisa Básica", price: 80, stock: 18, icon: "👕" },
    { id: 4, name: "Tênis Urbano", price: 150, stock: 7, icon: "👟" }
];

let cart = [];
let salesCount = 0;
let revenue = 0;
let itemsSold = 0;
let transactions = [];

function updateScrollEffects() {
    const scrollTop = window.scrollY;
    const docHeight = document.body.scrollHeight - window.innerHeight;
    const progress = (scrollTop / docHeight) * 100;

    progressBar.style.width = progress + "%";

    reveals.forEach((item) => {
        const elementTop = item.getBoundingClientRect().top;

        if (elementTop < window.innerHeight - 100) {
            item.classList.add("active");
        }
    });

    if (!countersStarted && window.scrollY > 300) {
        startCounters();
        countersStarted = true;
    }
}

window.addEventListener("scroll", updateScrollEffects);

window.addEventListener("load", () => {
    updateScrollEffects();
    atualizarCarrinho();
    atualizarDashboard();
    atualizarEstoqueTela();
    novoQuiz();
});

themeBtn.addEventListener("click", () => {
    document.body.classList.toggle("light");

    if (document.body.classList.contains("light")) {
        themeBtn.textContent = "🌙";
    } else {
        themeBtn.textContent = "☀️";
    }
});

function startCounters() {
    counters.forEach((counter) => {
        const target = Number(counter.getAttribute("data-count"));
        let current = 0;
        const increment = Math.ceil(target / 60);

        const interval = setInterval(() => {
            current += increment;

            if (current >= target) {
                current = target;
                clearInterval(interval);
            }

            counter.textContent = current;
        }, 25);
    });
}

/* LOJA */

function adicionarCarrinho(id) {
    const product = products.find((item) => item.id === id);

    if (!product || product.stock <= 0) {
        mostrarComprovanteErro("Produto sem estoque.");
        return;
    }

    const itemCart = cart.find((item) => item.id === id);

    if (itemCart) {
        if (itemCart.quantity >= product.stock) {
            mostrarComprovanteErro("Quantidade maior que o estoque disponível.");
            return;
        }

        itemCart.quantity++;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            icon: product.icon,
            quantity: 1
        });
    }

    atualizarCarrinho();
}

function removerCarrinho(id) {
    const index = cart.findIndex((item) => item.id === id);

    if (index !== -1) {
        cart[index].quantity--;

        if (cart[index].quantity <= 0) {
            cart.splice(index, 1);
        }
    }

    atualizarCarrinho();
}

function limparCarrinho() {
    cart = [];
    atualizarCarrinho();

    document.getElementById("receiptOutput").innerHTML =
        "Carrinho limpo. Aguardando nova transação...";
}

function atualizarCarrinho() {
    const cartItems = document.getElementById("cartItems");
    const cartTotal = document.getElementById("cartTotal");

    if (!cartItems || !cartTotal) return;

    cartItems.innerHTML = "";

    if (cart.length === 0) {
        cartItems.innerHTML = `<p class="empty-cart">Carrinho vazio.</p>`;
        cartTotal.textContent = "R$ 0,00";
        return;
    }

    cart.forEach((item) => {
        const div = document.createElement("div");
        div.classList.add("cart-item");

        div.innerHTML = `
            <div>
                <strong>${item.icon} ${item.name}</strong>
                <p>${item.quantity}x ${formatarMoeda(item.price)}</p>
            </div>
            <button onclick="removerCarrinho(${item.id})">-</button>
        `;

        cartItems.appendChild(div);
    });

    cartTotal.textContent = formatarMoeda(calcularTotal());
}

function calcularTotal() {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0);
}

function finalizarCompra() {
    const receiptOutput = document.getElementById("receiptOutput");
    const paymentValue = Number(document.getElementById("paymentValue").value);
    const total = calcularTotal();

    if (cart.length === 0) {
        mostrarComprovanteErro("Adicione produtos ao carrinho antes de finalizar.");
        return;
    }

    if (paymentValue < total) {
        mostrarComprovanteErro(`
            Pagamento insuficiente.<br>
            Total da compra: ${formatarMoeda(total)}<br>
            Valor recebido: ${formatarMoeda(paymentValue)}
        `);
        return;
    }

    for (let item of cart) {
        const product = products.find((p) => p.id === item.id);

        if (item.quantity > product.stock) {
            mostrarComprovanteErro(`Estoque insuficiente para ${item.name}.`);
            return;
        }
    }

    const stockBefore = products.map((p) => ({
        name: p.name,
        stock: p.stock
    }));

    cart.forEach((item) => {
        const product = products.find((p) => p.id === item.id);
        product.stock -= item.quantity;
    });

    const stockAfter = products.map((p) => ({
        name: p.name,
        stock: p.stock
    }));

    const troco = paymentValue - total;
    const transactionId = Math.floor(Math.random() * 90000) + 10000;
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    const date = new Date().toLocaleString("pt-BR");

    salesCount++;
    revenue += total;
    itemsSold += totalItems;

    const cartDescription = cart.map((item) => {
        return `${item.icon} ${item.name} — ${item.quantity}x ${formatarMoeda(item.price)} = ${formatarMoeda(item.price * item.quantity)}`;
    }).join("<br>");

    const stockBeforeText = stockBefore.map((item) => `${item.name}: ${item.stock}`).join("<br>");
    const stockAfterText = stockAfter.map((item) => `${item.name}: ${item.stock}`).join("<br>");

    receiptOutput.innerHTML = `
        <div class="success-receipt">
            <h2>Loja TechWear — Comprovante SPT</h2>
            <strong>Transação #${transactionId}</strong><br>
            <strong>Data:</strong> ${date}<br><br>

            <strong>Itens vendidos:</strong><br>
            ${cartDescription}<br><br>

            <strong>Total:</strong> ${formatarMoeda(total)}<br>
            <strong>Valor recebido:</strong> ${formatarMoeda(paymentValue)}<br>
            <strong>Troco:</strong> ${formatarMoeda(troco)}<br><br>

            <strong>Estoque antes:</strong><br>
            ${stockBeforeText}<br><br>

            <strong>Estoque depois:</strong><br>
            ${stockAfterText}<br><br>

            ✅ Coleta de dados realizada<br>
            ✅ Entrada registrada no sistema<br>
            ✅ Processamento concluído<br>
            ✅ Banco de dados atualizado<br>
            ✅ Saída gerada em formato de comprovante
        </div>
    `;

    transactions.unshift({
        id: transactionId,
        total: total,
        items: totalItems,
        date: date
    });

    if (transactions.length > 6) {
        transactions.pop();
    }

    cart = [];

    atualizarEstoqueTela();
    atualizarCarrinho();
    atualizarDashboard();
}

function mostrarComprovanteErro(message) {
    const receiptOutput = document.getElementById("receiptOutput");

    receiptOutput.innerHTML = `
        <div class="error-receipt">
            ❌ ${message}
        </div>
    `;
}

function atualizarEstoqueTela() {
    products.forEach((product) => {
        const stockElement = document.getElementById(`stock-${product.id}`);

        if (stockElement) {
            stockElement.textContent = product.stock;
        }
    });
}

function atualizarDashboard() {
    const dashSales = document.getElementById("dashSales");
    const dashRevenue = document.getElementById("dashRevenue");
    const dashItems = document.getElementById("dashItems");
    const dashStock = document.getElementById("dashStock");
    const transactionsList = document.getElementById("transactionsList");
    const stockPanel = document.getElementById("stockPanel");

    if (!dashSales) return;

    const totalStock = products.reduce((sum, product) => sum + product.stock, 0);

    dashSales.textContent = salesCount;
    dashRevenue.textContent = formatarMoeda(revenue);
    dashItems.textContent = itemsSold;
    dashStock.textContent = totalStock;

    transactionsList.innerHTML = "";

    if (transactions.length === 0) {
        transactionsList.innerHTML = `<p class="muted">Nenhuma transação registrada ainda.</p>`;
    } else {
        transactions.forEach((transaction) => {
            const div = document.createElement("div");
            div.classList.add("transaction-item");

            div.innerHTML = `
                <strong>#${transaction.id}</strong><br>
                ${transaction.items} item(ns) — ${formatarMoeda(transaction.total)}<br>
                <small>${transaction.date}</small>
            `;

            transactionsList.appendChild(div);
        });
    }

    stockPanel.innerHTML = "";

    products.forEach((product) => {
        const div = document.createElement("div");
        div.classList.add("stock-item");

        div.innerHTML = `
            <strong>${product.icon} ${product.name}</strong><br>
            Estoque atual: ${product.stock}
        `;

        stockPanel.appendChild(div);
    });
}

function formatarMoeda(value) {
    return value.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

/* QUIZ COM 50 PERGUNTAS */

const bancoPerguntas = [
    {
        pergunta: "O que significa SPT?",
        alternativas: ["Sistema de Planejamento Técnico", "Sistema de Processamento de Transações", "Sistema de Programação Total"],
        correta: 1,
        explicacao: "SPT significa Sistema de Processamento de Transações, usado para registrar operações do dia a dia."
    },
    {
        pergunta: "Em qual nível da organização o SPT atua principalmente?",
        alternativas: ["Operacional", "Estratégico", "Executivo"],
        correta: 0,
        explicacao: "O SPT atua no nível operacional, pois lida com tarefas rotineiras da organização."
    },
    {
        pergunta: "Qual é um exemplo de transação?",
        alternativas: ["Venda de produto", "Reunião de diretoria", "Planejamento de 10 anos"],
        correta: 0,
        explicacao: "Venda de produto é uma transação porque representa uma operação registrada pelo sistema."
    },
    {
        pergunta: "Qual etapa vem após a coleta de dados?",
        alternativas: ["Entrada", "Conclusão", "Arquivamento manual"],
        correta: 0,
        explicacao: "Após coletar os dados, eles são inseridos no sistema, etapa chamada entrada."
    },
    {
        pergunta: "O que o SPT pode gerar como saída?",
        alternativas: ["Comprovantes e relatórios", "Somente opiniões", "Apenas imagens"],
        correta: 0,
        explicacao: "O SPT pode gerar comprovantes, notas fiscais, relatórios e atualizações."
    },
    {
        pergunta: "Qual característica é essencial em um SPT?",
        alternativas: ["Rapidez e precisão", "Lentidão", "Falta de segurança"],
        correta: 0,
        explicacao: "Um SPT precisa ser rápido e preciso porque processa operações importantes."
    },
    {
        pergunta: "PIX é exemplo de qual tipo de processamento?",
        alternativas: ["Online", "Em lote", "Manual"],
        correta: 0,
        explicacao: "PIX é online porque a transação ocorre praticamente em tempo real."
    },
    {
        pergunta: "Folha de pagamento geralmente é exemplo de:",
        alternativas: ["Processamento em lote", "Processamento online", "Processamento visual"],
        correta: 0,
        explicacao: "A folha de pagamento costuma reunir dados e processá-los juntos em determinado período."
    },
    {
        pergunta: "O que acontece na etapa de atualização?",
        alternativas: ["O banco de dados é alterado", "O sistema é desligado", "Os dados são apagados sempre"],
        correta: 0,
        explicacao: "Na atualização, o estoque, caixa ou banco de dados são modificados."
    },
    {
        pergunta: "Um caixa de supermercado usa SPT quando:",
        alternativas: ["Registra uma compra", "Decora a loja", "Define a missão da empresa"],
        correta: 0,
        explicacao: "Ao registrar uma compra, o caixa processa uma transação."
    },
    {
        pergunta: "Qual destes é um dado de entrada?",
        alternativas: ["Código do produto", "Relatório final", "Comprovante impresso"],
        correta: 0,
        explicacao: "O código do produto é um dado inserido para iniciar a transação."
    },
    {
        pergunta: "Qual destes é uma saída do SPT?",
        alternativas: ["Nota fiscal", "Preço antes de digitar", "Produto na prateleira"],
        correta: 0,
        explicacao: "Nota fiscal é uma saída gerada após o processamento."
    },
    {
        pergunta: "O SPT ajuda a empresa principalmente a:",
        alternativas: ["Controlar operações diárias", "Criar propaganda apenas", "Substituir todos os funcionários"],
        correta: 0,
        explicacao: "O SPT organiza e controla atividades operacionais do dia a dia."
    },
    {
        pergunta: "O banco de dados no SPT serve para:",
        alternativas: ["Armazenar registros", "Enfeitar o sistema", "Evitar qualquer consulta"],
        correta: 0,
        explicacao: "O banco de dados guarda informações para controle e consulta futura."
    },
    {
        pergunta: "Compra online é exemplo de:",
        alternativas: ["Processamento online", "Processamento em lote", "Processo sem dados"],
        correta: 0,
        explicacao: "Compra online precisa de resposta imediata, por isso é processamento online."
    },
    {
        pergunta: "O processamento em lote é usado quando:",
        alternativas: ["Não precisa resposta imediata", "Tudo precisa ser instantâneo", "Não existe banco de dados"],
        correta: 0,
        explicacao: "No lote, os dados podem esperar para serem processados juntos."
    },
    {
        pergunta: "O processamento online é usado quando:",
        alternativas: ["A resposta precisa ser imediata", "Os dados nunca são usados", "O sistema não registra nada"],
        correta: 0,
        explicacao: "O online processa a transação no momento em que ela acontece."
    },
    {
        pergunta: "Qual área pode usar SPT?",
        alternativas: ["Banco", "Somente cinema", "Apenas museu sem sistema"],
        correta: 0,
        explicacao: "Bancos usam SPT para saques, depósitos, PIX e pagamentos."
    },
    {
        pergunta: "Em uma loja, ao vender uma calça, o SPT pode:",
        alternativas: ["Atualizar estoque", "Pintar a loja", "Criar uniforme"],
        correta: 0,
        explicacao: "Ao vender, o sistema diminui a quantidade do produto no estoque."
    },
    {
        pergunta: "Qual destas opções representa processamento?",
        alternativas: ["Calcular total da compra", "Olhar a vitrine", "Escolher cor da parede"],
        correta: 0,
        explicacao: "Calcular o total da compra é uma ação de processamento."
    },
    {
        pergunta: "Qual destas opções representa coleta de dados?",
        alternativas: ["Ler código de barras", "Imprimir relatório final", "Fechar a loja"],
        correta: 0,
        explicacao: "Ler código de barras coleta dados do produto."
    },
    {
        pergunta: "Qual destas opções representa atualização?",
        alternativas: ["Diminuir estoque após venda", "Escolher música ambiente", "Trocar lâmpada"],
        correta: 0,
        explicacao: "Diminuir o estoque é atualizar dados após a transação."
    },
    {
        pergunta: "Qual destas opções representa saída?",
        alternativas: ["Comprovante de pagamento", "Produto antes da compra", "Carrinho vazio"],
        correta: 0,
        explicacao: "Comprovante é uma saída gerada pelo sistema."
    },
    {
        pergunta: "O SPT precisa ser confiável porque:",
        alternativas: ["Lida com operações importantes", "É usado só para brincadeira", "Nunca registra dados"],
        correta: 0,
        explicacao: "Erros em transações podem causar prejuízos e problemas de controle."
    },
    {
        pergunta: "O SPT pode ajudar sistemas gerenciais porque:",
        alternativas: ["Fornece dados registrados", "Apaga todas as informações", "Impede relatórios"],
        correta: 0,
        explicacao: "Os dados do SPT podem virar relatórios e informações gerenciais."
    },
    {
        pergunta: "Qual destes é exemplo de SPT em faculdade?",
        alternativas: ["Matrícula de aluno", "Pintura do prédio", "Decoração da sala"],
        correta: 0,
        explicacao: "Matrícula é uma transação acadêmica registrada em sistema."
    },
    {
        pergunta: "Qual destes é exemplo de SPT em banco?",
        alternativas: ["Saque bancário", "Reunião informal", "Cartaz publicitário"],
        correta: 0,
        explicacao: "Saque bancário envolve registro, validação e atualização de saldo."
    },
    {
        pergunta: "O que significa integridade dos dados?",
        alternativas: ["Dados corretos e consistentes", "Dados bagunçados", "Dados duplicados sempre"],
        correta: 0,
        explicacao: "Integridade significa manter os dados corretos, completos e confiáveis."
    },
    {
        pergunta: "O que significa disponibilidade em um SPT?",
        alternativas: ["Sistema estar acessível quando necessário", "Sistema ficar sempre desligado", "Sistema sem usuário"],
        correta: 0,
        explicacao: "Disponibilidade é o sistema funcionar quando a organização precisa."
    },
    {
        pergunta: "O que significa segurança em um SPT?",
        alternativas: ["Proteger dados e operações", "Mostrar tudo para qualquer pessoa", "Apagar senhas"],
        correta: 0,
        explicacao: "Segurança protege informações e evita acessos indevidos."
    },
    {
        pergunta: "O SPT trabalha com dados:",
        alternativas: ["Operacionais", "Apenas filosóficos", "Somente decorativos"],
        correta: 0,
        explicacao: "O SPT trabalha com dados operacionais do dia a dia."
    },
    {
        pergunta: "Um relatório de vendas pode surgir a partir de:",
        alternativas: ["Dados registrados no SPT", "Palpite sem registro", "Sorteio aleatório"],
        correta: 0,
        explicacao: "Relatórios usam os registros das transações armazenadas."
    },
    {
        pergunta: "Qual é o objetivo da validação no SPT?",
        alternativas: ["Verificar se os dados estão corretos", "Deixar o sistema lento", "Impedir qualquer compra"],
        correta: 0,
        explicacao: "Validação evita erros, como valor inválido ou estoque insuficiente."
    },
    {
        pergunta: "O que ocorre se o pagamento for insuficiente?",
        alternativas: ["A transação pode ser recusada", "O sistema ignora", "O estoque aumenta sozinho"],
        correta: 0,
        explicacao: "Se o pagamento não cobre o total, o sistema não deve concluir a venda."
    },
    {
        pergunta: "O que ocorre se o estoque for insuficiente?",
        alternativas: ["A venda deve ser bloqueada", "A venda continua sem produto", "O sistema inventa estoque"],
        correta: 0,
        explicacao: "O SPT deve impedir venda maior que a quantidade disponível."
    },
    {
        pergunta: "Qual destes é um benefício do SPT?",
        alternativas: ["Redução de erros", "Aumento de confusão", "Perda de dados"],
        correta: 0,
        explicacao: "Automatizar transações reduz erros humanos."
    },
    {
        pergunta: "O SPT registra transações para:",
        alternativas: ["Controle e histórico", "Apagar depois sem motivo", "Impedir consulta"],
        correta: 0,
        explicacao: "Registros permitem histórico, auditoria e controle."
    },
    {
        pergunta: "Em uma farmácia, o SPT pode registrar:",
        alternativas: ["Venda de medicamento", "Cor da parede", "Nome da rua apenas"],
        correta: 0,
        explicacao: "Venda de medicamento é uma operação transacional."
    },
    {
        pergunta: "Em uma loja virtual, o SPT participa quando:",
        alternativas: ["Pedido é confirmado", "Usuário só olha a página", "Logo é desenhada"],
        correta: 0,
        explicacao: "Ao confirmar pedido, pagamento e estoque são processados."
    },
    {
        pergunta: "O SPT é base para outros sistemas porque:",
        alternativas: ["Produz dados confiáveis", "Não guarda nada", "Funciona sem transações"],
        correta: 0,
        explicacao: "Sistemas gerenciais dependem de dados confiáveis gerados no operacional."
    },
    {
        pergunta: "Qual destes processos é mais ligado ao SPT?",
        alternativas: ["Registrar pagamento", "Definir visão da empresa", "Escolher slogan"],
        correta: 0,
        explicacao: "Pagamento é uma transação operacional."
    },
    {
        pergunta: "Qual é a ordem mais correta?",
        alternativas: ["Coleta, entrada, processamento, atualização e saída", "Saída, saída, saída", "Conclusão, sorteio, pintura"],
        correta: 0,
        explicacao: "Essa sequência representa o fluxo básico de um SPT."
    },
    {
        pergunta: "Um sistema de caixa precisa consultar estoque para:",
        alternativas: ["Verificar disponibilidade", "Escolher música", "Trocar senha do Wi-Fi"],
        correta: 0,
        explicacao: "A consulta evita vender produto indisponível."
    },
    {
        pergunta: "O SPT pode ser usado em tempo real quando:",
        alternativas: ["A transação precisa ser processada na hora", "O sistema só funciona mensalmente", "Não existe operação"],
        correta: 0,
        explicacao: "Tempo real significa resposta imediata."
    },
    {
        pergunta: "O que é uma transação no contexto de SI?",
        alternativas: ["Evento operacional registrado", "Texto decorativo", "Imagem sem função"],
        correta: 0,
        explicacao: "Transação é um evento que altera ou registra dados no sistema."
    },
    {
        pergunta: "Por que o SPT deve ser preciso?",
        alternativas: ["Porque erros afetam estoque, caixa e registros", "Porque não usa dados", "Porque serve só para aparência"],
        correta: 0,
        explicacao: "Erros no SPT podem causar prejuízo financeiro e dados incorretos."
    },
    {
        pergunta: "Um comprovante é importante porque:",
        alternativas: ["Confirma a transação", "Substitui o produto", "Remove o banco de dados"],
        correta: 0,
        explicacao: "O comprovante mostra que a operação foi realizada."
    },
    {
        pergunta: "O SPT pode melhorar a produtividade porque:",
        alternativas: ["Automatiza tarefas repetitivas", "Faz tudo manualmente", "Impede vendas"],
        correta: 0,
        explicacao: "Automação reduz tempo e esforço nas operações diárias."
    },
    {
        pergunta: "O que acontece quando uma venda é concluída?",
        alternativas: ["Venda é registrada, estoque atualiza e comprovante é gerado", "Nada muda", "O produto duplica"],
        correta: 0,
        explicacao: "Essa é a lógica básica de um SPT em loja."
    },
    {
        pergunta: "Qual frase resume melhor o SPT?",
        alternativas: ["Sistema que registra e processa operações diárias", "Sistema apenas para redes sociais", "Sistema para desenhar logotipos"],
        correta: 0,
        explicacao: "O SPT registra e processa transações operacionais da organização."
    }
];

function novoQuiz() {
    score = 0;
    scoreElement.textContent = score;

    const perguntasSorteadas = [...bancoPerguntas]
        .sort(() => Math.random() - 0.5)
        .slice(0, quantidadePerguntasQuiz);

    totalQuestionsElement.textContent = perguntasSorteadas.length;
    quizContainer.innerHTML = "";

    perguntasSorteadas.forEach((item, index) => {
        const questionDiv = document.createElement("div");
        questionDiv.classList.add("question");

        let alternativasHTML = "";

        item.alternativas.forEach((alternativa, altIndex) => {
            alternativasHTML += `
                <button onclick="responderQuiz(this, ${altIndex === item.correta})">
                    ${alternativa}
                </button>
            `;
        });

        questionDiv.innerHTML = `
            <p>${index + 1}. ${item.pergunta}</p>
            ${alternativasHTML}
            <div class="answer-explanation">
                <strong>Explicação:</strong> ${item.explicacao}
            </div>
        `;

        quizContainer.appendChild(questionDiv);
    });
}

function responderQuiz(botao, correto) {
    const question = botao.parentElement;
    const botoes = question.querySelectorAll("button");
    const explanation = question.querySelector(".answer-explanation");

    if (question.classList.contains("answered")) {
        return;
    }

    question.classList.add("answered");

    botoes.forEach((btn) => {
        btn.disabled = true;
    });

    if (correto) {
        botao.classList.add("correct");
        score++;
        scoreElement.textContent = score;
    } else {
        botao.classList.add("wrong");

        botoes.forEach((btn) => {
            if (btn.getAttribute("onclick").includes("true")) {
                btn.classList.add("correct");
            }
        });
    }

    explanation.classList.add("show");
}