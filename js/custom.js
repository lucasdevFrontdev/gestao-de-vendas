(function () {
    "use strict";

    const questions = [
        { field: "data", label: "Qual foi a data da venda?", type: "date", required: true },
        { field: "modelo", label: "Qual é o modelo do aparelho?", type: "text", placeholder: "Ex.: iPhone 13", required: true },
        { field: "gb", label: "Qual é a capacidade de armazenamento?", type: "select", options: ["32 GB", "64 GB", "128 GB", "256 GB", "512 GB", "1 TB", "Outro"], required: true },
        { field: "tipo", label: "O aparelho é lacrado ou seminovo?", type: "select", options: ["Lacrado", "Seminovo"], required: true },
        { field: "marca", label: "Qual é a marca?", type: "select", options: ["Apple", "Xiaomi", "Realme", "Samsung", "Motorola", "Outra"], required: true },
        { field: "imei1", label: "Informe o IMEI 1 (15 números).", type: "text", placeholder: "Digite os 15 números", required: true, numeric: true },
        { field: "imei2", label: "Informe o IMEI 2 (se houver).", type: "text", placeholder: "Opcional", required: false, numeric: true },
        { field: "sdBateria", label: "Qual é a saúde da bateria?", type: "text", placeholder: "Ex.: 92% ou Não se aplica", required: true },
        { field: "fornecedor", label: "Quanto foi pago ao fornecedor?", type: "text", placeholder: "Ex.: 2.350,00", required: true, money: true },
        { field: "cliente", label: "Por quanto o aparelho foi vendido?", type: "text", placeholder: "Ex.: 2.890,00", required: true, money: true }
    ];

    const records = [];
    let currentIndex = 0;
    let formData = {};

    const $ = (selector) => document.querySelector(selector);
    const money = (value) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
    const today = () => {
        const now = new Date();
        const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
        return local.toISOString().slice(0, 10);
    };

    function parseMoney(value) {
        const cleaned = String(value).trim().replace(/R\$\s?/gi, "").replace(/\s/g, "");
        if (!cleaned) return NaN;
        let normalized = cleaned;
        if (cleaned.includes(",")) {
            normalized = cleaned.replace(/\./g, "").replace(",", ".");
        } else if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
            normalized = cleaned.replace(/\./g, "");
        }
        const result = Number(normalized);
        return Number.isFinite(result) && result >= 0 ? result : NaN;
    }

    function openModal() {
        currentIndex = 0;
        formData = { data: today() };
        renderQuestion();
        $("#questionModal").modal("show");
    }

    function renderQuestion() {
        const question = questions[currentIndex];
        const input = $("#answerInput");
        const select = $("#answerSelect");
        const savedValue = formData[question.field] || "";

        $("#questionText").textContent = question.label;
        $(".modal-title").textContent = "Nova venda · " + (currentIndex + 1) + " de " + questions.length;

        if (question.type === "select") {
            input.hidden = true;
            select.hidden = false;
            select.innerHTML = "";
            select.add(new Option("Selecione uma opção", ""));
            question.options.forEach((option) => select.add(new Option(option, option)));
            select.value = savedValue;
        } else {
            select.hidden = true;
            input.hidden = false;
            input.type = question.type === "date" ? "date" : "text";
            input.inputMode = question.numeric ? "numeric" : question.money ? "decimal" : "text";
            input.maxLength = question.numeric ? 15 : 100;
            input.placeholder = question.placeholder || "";
            input.value = savedValue || (question.field === "data" ? today() : "");
        }

        $("#backButton").hidden = currentIndex === 0;
        $("#continueButton").textContent = currentIndex === questions.length - 1 ? "Registrar venda" : "Continuar";
        const progress = Math.round(((currentIndex + 1) / questions.length) * 100);
        $("#questionProgress").style.width = progress + "%";
        $("#questionProgress").setAttribute("aria-valuenow", String(progress));
        window.setTimeout(() => (question.type === "select" ? select : input).focus(), 120);
    }

    function readAnswer() {
        const question = questions[currentIndex];
        const value = (question.type === "select" ? $("#answerSelect").value : $("#answerInput").value).trim();

        if (question.required && !value) return { error: "Preencha este campo para continuar." };
        if (!value) return { value: "" };

        if (question.numeric && !/^\d{15}$/.test(value) && question.field === "imei1") {
            return { error: "O IMEI 1 precisa ter exatamente 15 números." };
        }
        if (question.numeric && question.field === "imei2" && !/^\d{15}$/.test(value)) {
            return { error: "Se informar o IMEI 2, digite os 15 números." };
        }
        if (question.money && !Number.isFinite(parseMoney(value))) {
            return { error: "Informe um valor válido. Exemplo: 1.250,00." };
        }
        return { value };
    }

    function continueForm() {
        const answer = readAnswer();
        if (answer.error) {
            showFeedback(answer.error);
            return;
        }

        formData[questions[currentIndex].field] = answer.value;
        if (currentIndex < questions.length - 1) {
            currentIndex += 1;
            renderQuestion();
            return;
        }

        const cost = parseMoney(formData.fornecedor);
        const sale = parseMoney(formData.cliente);
        if (!Number.isFinite(cost) || !Number.isFinite(sale)) {
            showFeedback("Confira os valores informados antes de registrar.");
            return;
        }

        records.push({
            ...formData,
            fornecedorValor: cost,
            clienteValor: sale,
            lucro: sale - cost,
            id: records.length + 1
        });

        $("#questionModal").modal("hide");
        renderRecords();
        $("#startButton").focus();
    }

    function showFeedback(message) {
        let feedback = $("#formFeedback");
        feedback.textContent = message;
        feedback.hidden = false;
        window.clearTimeout(showFeedback.timer);
        showFeedback.timer = window.setTimeout(() => { feedback.hidden = true; }, 4200);
    }

    function addCell(row, value, className) {
        const cell = document.createElement("td");
        cell.textContent = value || "—";
        if (className) cell.className = className;
        row.appendChild(cell);
    }

    function renderRecords() {
        const body = $("#dataBody");
        body.replaceChildren();

        records.forEach((record) => {
            const row = document.createElement("tr");
            addCell(row, new Date(record.data + "T12:00:00").toLocaleDateString("pt-BR"));
            addCell(row, record.modelo);
            addCell(row, record.gb);
            addCell(row, record.tipo);
            addCell(row, record.marca);
            addCell(row, record.imei1);
            addCell(row, record.imei2);
            addCell(row, record.sdBateria);
            addCell(row, money(record.fornecedorValor));
            addCell(row, money(record.clienteValor));
            addCell(row, money(record.lucro), record.lucro >= 0 ? "profit-value" : "loss-value");
            body.appendChild(row);
        });

        const hasRecords = records.length > 0;
        $("#emptyState").hidden = hasRecords;
        $("#tableWrap").hidden = !hasRecords;
        $("#tableFootnote").hidden = !hasRecords;
        $("#saveButton").hidden = !hasRecords;
        $("#clearButton").hidden = !hasRecords;
        $("#recordsCount").textContent = records.length + (records.length === 1 ? " REGISTRO" : " REGISTROS");

        const totalRevenue = records.reduce((sum, item) => sum + item.clienteValor, 0);
        const totalProfit = records.reduce((sum, item) => sum + item.lucro, 0);
        $("#totalSales").textContent = String(records.length);
        $("#totalRevenue").textContent = money(totalRevenue);
        $("#totalProfit").textContent = money(totalProfit);
    }

    function exportPdf() {
        if (!records.length || !window.pdfMake) {
            showFeedback("Não há vendas para exportar ou o gerador de PDF não foi carregado.");
            return;
        }

        const body = [[
            { text: "DATA", style: "tableHead" }, { text: "APARELHO", style: "tableHead" },
            { text: "CAPACIDADE", style: "tableHead" }, { text: "TIPO", style: "tableHead" },
            { text: "MARCA", style: "tableHead" }, { text: "IMEI 1", style: "tableHead" },
            { text: "IMEI 2", style: "tableHead" }, { text: "BATERIA", style: "tableHead" },
            { text: "CUSTO", style: "tableHead" }, { text: "VENDA", style: "tableHead" },
            { text: "LUCRO", style: "tableHead" }
        ]];

        records.forEach((item) => body.push([
            new Date(item.data + "T12:00:00").toLocaleDateString("pt-BR"),
            item.modelo, item.gb, item.tipo, item.marca, item.imei1,
            item.imei2 || "—", item.sdBateria, money(item.fornecedorValor),
            money(item.clienteValor), money(item.lucro)
        ]));

        const revenue = records.reduce((sum, item) => sum + item.clienteValor, 0);
        const profit = records.reduce((sum, item) => sum + item.lucro, 0);
        const definition = {
            pageSize: "A4",
            pageOrientation: "landscape",
            pageMargins: [28, 38, 28, 42],
            info: { title: "Relatório de vendas — Central do Importados", subject: "Controle interno de vendas" },
            content: [
                { text: "CENTRAL DO IMPORTADOS", style: "brand" },
                { text: "Relatório de vendas", style: "title" },
                { text: "Gerado em " + new Date().toLocaleString("pt-BR"), style: "subtitle" },
                {
                    columns: [
                        { width: "*", stack: [{ text: "VENDAS REGISTRADAS", style: "metricLabel" }, { text: String(records.length), style: "metricValue" }] },
                        { width: "*", stack: [{ text: "TOTAL EM VENDAS", style: "metricLabel" }, { text: money(revenue), style: "metricValue" }] },
                        { width: "*", stack: [{ text: "LUCRO ACUMULADO", style: "metricLabel" }, { text: money(profit), style: "metricValue" }] }
                    ],
                    margin: [0, 14, 0, 18],
                    columnGap: 12
                },
                {
                    table: { headerRows: 1, widths: [43, "*", 47, 45, 48, 75, 75, 48, 63, 63, 63], body },
                    layout: {
                        fillColor: (rowIndex) => rowIndex === 0 ? "#1b5d48" : rowIndex % 2 === 0 ? "#f2f6f3" : null,
                        hLineColor: () => "#dfe8e2",
                        vLineColor: () => "#e7eee9",
                        hLineWidth: () => 0.55,
                        vLineWidth: () => 0.35,
                        paddingLeft: () => 5,
                        paddingRight: () => 5,
                        paddingTop: () => 7,
                        paddingBottom: () => 7
                    }
                },
                { text: "Documento de controle interno. Confira os dados antes de utilizar este relatório.", style: "footnote", margin: [0, 12, 0, 0] }
            ],
            styles: {
                brand: { fontSize: 9, bold: true, color: "#287456", characterSpacing: 1.4 },
                title: { fontSize: 22, bold: true, color: "#1b2c25", margin: [0, 7, 0, 3] },
                subtitle: { fontSize: 9, color: "#718078" },
                metricLabel: { fontSize: 7, bold: true, color: "#728078", characterSpacing: .6 },
                metricValue: { fontSize: 14, bold: true, color: "#1b5d48", margin: [0, 4, 0, 0] },
                tableHead: { fontSize: 6.5, bold: true, color: "#ffffff" },
                footnote: { fontSize: 8, color: "#78847e", italics: true }
            },
            defaultStyle: { font: "Roboto", fontSize: 7, color: "#26352e" },
            footer: (currentPage, pageCount) => ({
                columns: [
                    { text: "CENTRAL DO IMPORTADOS  ·  CONTROLE DE VENDAS", alignment: "left" },
                    { text: currentPage + " / " + pageCount, alignment: "right" }
                ],
                margin: [28, 12, 28, 0],
                fontSize: 7,
                color: "#849087"
            })
        };

        const button = $("#saveButton");
        button.disabled = true;
        button.textContent = "Preparando PDF...";
        try {
            pdfMake.createPdf(definition).download("relatorio-vendas-central-do-importados.pdf", () => {
                button.disabled = false;
                button.textContent = "↓ Baixar relatório em PDF";
            });
        } catch (error) {
            button.disabled = false;
            button.textContent = "↓ Baixar relatório em PDF";
            showFeedback("Não foi possível gerar o PDF. Tente novamente.");
        }
    }

    function clearRecords() {
        if (!records.length || !window.confirm("Deseja realmente apagar os registros desta sessão?")) return;
        records.splice(0, records.length);
        renderRecords();
    }

    document.addEventListener("DOMContentLoaded", () => {
        $("#startButton").addEventListener("click", openModal);
        $("#continueButton").addEventListener("click", continueForm);
        $("#backButton").addEventListener("click", () => {
            if (currentIndex > 0) {
                const question = questions[currentIndex];
                const input = question.type === "select" ? $("#answerSelect") : $("#answerInput");
                formData[question.field] = input.value.trim();
                currentIndex -= 1;
                renderQuestion();
            }
        });
        $("#answerInput").addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                continueForm();
            }
        });
        $("#saveButton").addEventListener("click", exportPdf);
        $("#clearButton").addEventListener("click", clearRecords);
        $("#questionModal").addEventListener("hidden.bs.modal", () => {
            $("#formFeedback").hidden = true;
        });
        renderRecords();
    });
})();
