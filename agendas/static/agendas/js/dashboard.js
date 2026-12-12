// Gráficos do dashboard executivo de repasse (Chart.js).
(function () {
    const elDados = document.getElementById("dados-dashboard");
    if (!elDados || typeof Chart === "undefined") return;
    const dados = JSON.parse(elDados.textContent);

    // Cores por status, validadas (CVD/contraste) e iguais às dos swatches do CSS.
    const STATUS = [
        { chave: "aberto", rotulo: "Em aberto", cor: "#eda100" },
        { chave: "fechado", rotulo: "Fechado", cor: "#7033ff" },
        { chave: "pago", rotulo: "Pago", cor: "#1baf7a" },
    ];
    const SUPERFICIE = "#ffffff";
    const TINTA = "#3f3f46";
    const TINTA_SUAVE = "#71717a";
    const GRADE = "#ececef";

    const moeda = (v) => "R$ " + v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const moedaCurta = (v) => {
        if (Math.abs(v) >= 1000000) return "R$ " + (v / 1000000).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " mi";
        if (Math.abs(v) >= 1000) return "R$ " + (v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 0 }) + " mil";
        return "R$ " + v.toLocaleString("pt-BR", { maximumFractionDigits: 0 });
    };

    Chart.defaults.font.family = "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif";
    Chart.defaults.font.size = 12;
    Chart.defaults.color = TINTA_SUAVE;

    const tooltip = {
        mode: "index",
        intersect: false,
        backgroundColor: "#18181b",
        padding: 10,
        boxPadding: 4,
        callbacks: {
            label: (ctx) => ` ${ctx.dataset.label}: ${moeda(ctx.parsed[ctx.chart.options.indexAxis === "y" ? "x" : "y"] || 0)}`,
            footer: (itens) => {
                const total = itens
                    .filter((i) => i.dataset.stack === "status")
                    .reduce((soma, i) => soma + (i.parsed[i.chart.options.indexAxis === "y" ? "x" : "y"] || 0), 0);
                return "Total: " + moeda(total);
            },
        },
    };

    // Segmentos empilhados finos, com 2px da cor da superfície separando-os.
    function datasetsStatus(linhas, destacar) {
        return STATUS.map((s) => ({
            type: "bar",
            label: s.rotulo,
            stack: "status",
            data: linhas.map((l) => l[s.chave]),
            backgroundColor: destacar ? linhas.map((l) => (l.selecionado ? s.cor : s.cor + "8C")) : s.cor,
            borderColor: SUPERFICIE,
            borderWidth: 1,
            borderRadius: 3,
            borderSkipped: false,
            maxBarThickness: 36,
        }));
    }

    const eixoValor = {
        beginAtZero: true,
        grid: { color: GRADE },
        border: { display: false },
        ticks: { callback: (v) => moedaCurta(v), maxTicksLimit: 6 },
    };
    const eixoCategoria = { stacked: true, grid: { display: false }, border: { color: "#d4d4d8" } };

    // 1. Evolução mês a mês + linha do previsto (mesma unidade, mesmo eixo).
    const elEvolucao = document.getElementById("grafico-evolucao");
    if (elEvolucao) {
        const serie = dados.serie;
        new Chart(elEvolucao, {
            data: {
                labels: serie.map((p) => p.rotulo),
                datasets: [
                    ...datasetsStatus(serie, true),
                    {
                        type: "line",
                        label: "Previsto",
                        stack: "previsto",
                        data: serie.map((p) => p.previsto),
                        borderColor: TINTA,
                        borderWidth: 2,
                        borderDash: [5, 4],
                        pointRadius: 4,
                        pointHoverRadius: 6,
                        pointBackgroundColor: SUPERFICIE,
                        pointBorderColor: TINTA,
                        pointBorderWidth: 2,
                        tension: 0,
                    },
                ],
            },
            options: {
                maintainAspectRatio: false,
                interaction: { mode: "index", intersect: false },
                plugins: { legend: { display: false }, tooltip },
                scales: {
                    x: {
                        ...eixoCategoria,
                        ticks: {
                            color: (ctx) => (serie[ctx.index] && serie[ctx.index].selecionado ? "#18181b" : TINTA_SUAVE),
                            font: (ctx) => ({ weight: serie[ctx.index] && serie[ctx.index].selecionado ? "700" : "400" }),
                        },
                    },
                    y: { ...eixoValor, stacked: true },
                },
                onClick: (evt, elementos, chart) => {
                    const pontos = chart.getElementsAtEventForMode(evt, "index", { intersect: false }, false);
                    if (pontos.length) window.location.search = "?mes=" + serie[pontos[0].index].mes;
                },
                onHover: (evt, elementos) => {
                    evt.native.target.style.cursor = elementos.length ? "pointer" : "default";
                },
            },
        });
    }

    // 2 e 3. Barras horizontais empilhadas por status (unidades e prazos).
    function barrasHorizontais(id, linhas) {
        const el = document.getElementById(id);
        if (!el || !linhas.length) return;
        new Chart(el, {
            type: "bar",
            data: { labels: linhas.map((l) => l.rotulo), datasets: datasetsStatus(linhas, false) },
            options: {
                indexAxis: "y",
                maintainAspectRatio: false,
                interaction: { mode: "index", intersect: false, axis: "y" },
                plugins: { legend: { display: false }, tooltip },
                scales: {
                    x: { ...eixoValor, stacked: true },
                    y: { ...eixoCategoria, ticks: { color: TINTA } },
                },
            },
        });
    }
    barrasHorizontais("grafico-unidades", dados.unidades);
    barrasHorizontais("grafico-prazos", dados.prazos);
})();
