// pages/Relatorios/Relatorios.js
import { fetchPlacasPorRegiaoReport } from '../../services/api.js';
import { showToast } from '../../utils/ui.js';
// <<< NOVO: Importa o gestor de listeners
import { createListenerManager } from '../../utils/events.js';
// Importa Spinner para usar no placeholder
import Spinner from '../../components/Spinner/Spinner.js';

// A função que retorna o HTML estático da página, com placeholders.
export default function RelatoriosPage() {
    return `
        <div class="relatorios-page">
            <div class="relatorios-page__chart-container">
                <h3 class="relatorios-page__chart-title">Placas por Região (Barras)</h3>
                <div id="chart-bar-relatorios-placeholder" style="display: flex; justify-content: center; align-items: center; min-height: 350px;">
                    ${Spinner('A carregar gráfico...')}
                </div>
                <canvas id="placas-por-regiao-chart-bar" class="relatorios-page__chart-canvas" style="display: none; height: 350px;"></canvas>
            </div>

            <div class="relatorios-page__chart-container">
                <h3 class="relatorios-page__chart-title">Distribuição de Placas (Pizza)</h3>
                <div id="chart-pie-relatorios-placeholder" style="display: flex; justify-content: center; align-items: center; min-height: 350px;">
                    ${Spinner('A carregar gráfico...')}
                </div>
                <canvas id="placas-por-regiao-chart-pie" class="relatorios-page__chart-canvas" style="display: none; height: 350px;"></canvas>
            </div>
        </div>
    `;
}

/**
 * Configura a lógica da página de Relatórios.
 * @returns {() => void} - A função de cleanup.
 */
export async function setupRelatoriosPage() {
    // <<< NOVO: Cria uma instância do gestor (embora não adicione listeners específicos da página)
    const listenerManager = createListenerManager();
    // Objeto para guardar as instâncias dos gráficos Chart.js
    let chartInstances = {};

    // Verifica se a biblioteca Chart.js está carregada
    if (typeof Chart === 'undefined') {
        const pageContainer = document.querySelector('.relatorios-page');
         if (pageContainer) {
            // Mostra erro nos placeholders se existirem
            const barPlaceholder = document.getElementById('chart-bar-relatorios-placeholder');
            const piePlaceholder = document.getElementById('chart-pie-relatorios-placeholder');
            const errorMsg = '<div class="dashboard-page__error">Erro ao carregar a biblioteca de gráficos.</div>';
            if (barPlaceholder) barPlaceholder.innerHTML = errorMsg;
            if (piePlaceholder) piePlaceholder.innerHTML = errorMsg;
         }
        console.error("[RelatoriosPage] Chart.js is not loaded.");
        // Retorna cleanup vazio se Chart.js não carregou
        return () => { console.log("[RelatoriosPage] Cleanup skipped (Chart.js not loaded)."); };
    }

    /**
     * Destrói uma instância de gráfico Chart.js existente pelo ID do canvas.
     * @param {string} canvasId - O ID do elemento canvas.
     */
    function destroyExistingChart(canvasId) {
        // Tenta buscar pelo ID no nosso objeto de instâncias
        if (chartInstances[canvasId]) {
            console.log(`[RelatoriosPage] Destroying chart instance for ${canvasId}`);
            chartInstances[canvasId].destroy();
            delete chartInstances[canvasId]; // Remove a referência
        } else {
            // Fallback: Tenta buscar diretamente pelo Chart.js
            const chart = Chart.getChart(canvasId);
            if (chart) {
                console.log(`[RelatoriosPage] Destroying chart instance (found via Chart.js) for ${canvasId}`);
                chart.destroy();
            }
        }
    }

    /**
     * Gera cores aleatórias para os gráficos.
     * @param {number} numColors - Quantidade de cores a gerar.
     * @returns {string[]} - Array de cores RGBA.
     */
    function generateColors(numColors) {
        const colors = [];
        for (let i = 0; i < numColors; i++) {
            const r = Math.floor(Math.random() * 155) + 100; // 100-255
            const g = Math.floor(Math.random() * 155) + 100; // 100-255
            const b = Math.floor(Math.random() * 155) + 100; // 100-255
            colors.push(`rgba(${r}, ${g}, ${b}, 0.7)`); // Mantém alguma transparência
        }
        return colors;
    }

    /**
     * Carrega os dados do relatório e renderiza os gráficos.
     */
    async function loadRelatorios() {
        // Seleciona os elementos canvas e placeholders
        const barCanvas = document.getElementById('placas-por-regiao-chart-bar');
        const pieCanvas = document.getElementById('placas-por-regiao-chart-pie');
        const barPlaceholder = document.getElementById('chart-bar-relatorios-placeholder');
        const piePlaceholder = document.getElementById('chart-pie-relatorios-placeholder');

        // Garante que elementos existem
        if (!barCanvas || !pieCanvas || !barPlaceholder || !piePlaceholder) {
            console.error("[RelatoriosPage] Elementos canvas ou placeholders não encontrados.");
            return;
        }

        // Destrói gráficos existentes ANTES de tentar criar novos
        destroyExistingChart('placas-por-regiao-chart-bar');
        destroyExistingChart('placas-por-regiao-chart-pie');

        // Mostra placeholders e esconde canvas
        barPlaceholder.style.display = 'flex';
        piePlaceholder.style.display = 'flex';
        barCanvas.style.display = 'none';
        pieCanvas.style.display = 'none';
        // Atualiza conteúdo do placeholder para spinner (caso tenha mostrado erro antes)
        barPlaceholder.innerHTML = Spinner('A carregar gráfico...');
        piePlaceholder.innerHTML = Spinner('A carregar gráfico...');


        try {
            // Busca os dados do relatório
            const reportData = await fetchPlacasPorRegiaoReport();

            // Verifica se há dados
            if (!reportData || reportData.length === 0) {
                showToast('Nenhum dado encontrado para gerar relatórios.', 'info');
                barPlaceholder.innerHTML = '<p>Sem dados para exibir.</p>';
                piePlaceholder.innerHTML = '<p>Sem dados para exibir.</p>';
                // Mantém placeholders visíveis e canvas escondidos
                return;
            }

            // Prepara dados para os gráficos
            const labels = reportData.map(item => item.regiao);
            const data = reportData.map(item => item.total_placas);
            const backgroundColors = generateColors(data.length);

            // Esconde placeholders e mostra canvas ANTES de criar os gráficos
            barPlaceholder.style.display = 'none';
            piePlaceholder.style.display = 'none';
            barCanvas.style.display = 'block';
            pieCanvas.style.display = 'block';

            // --- Renderiza Gráfico de Barras ---
            const barCtx = barCanvas.getContext('2d');
            chartInstances['placas-por-regiao-chart-bar'] = new Chart(barCtx, { // <<< Guarda instância
                type: 'bar',
                data: {
                    labels: labels,
                    datasets: [{
                        label: 'Total de Placas',
                        data: data,
                        backgroundColor: backgroundColors,
                        borderColor: backgroundColors.map(color => color.replace('0.7', '1')),
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false, // Permite controlar altura via CSS/container
                    scales: {
                        y: { beginAtZero: true, ticks: { precision: 0 } } // Eixo Y
                    },
                     plugins: { // Adiciona tooltip customizado se necessário
                         legend: { display: false }, // Esconde legenda no gráfico de barras
                         tooltip: { /* ... callbacks ... */ }
                     }
                }
            });

            // --- Renderiza Gráfico de Pizza ---
            const pieCtx = pieCanvas.getContext('2d');
            chartInstances['placas-por-regiao-chart-pie'] = new Chart(pieCtx, { // <<< Guarda instância
                type: 'pie',
                data: {
                    labels: labels,
                    datasets: [{
                        label: 'Distribuição de Placas',
                        data: data,
                        backgroundColor: backgroundColors,
                        hoverOffset: 4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false, // Permite controlar altura
                     plugins: {
                         legend: { position: 'top' }, // Posição da legenda
                         tooltip: { /* ... callbacks ... */ }
                     }
                }
            });

        } catch (error) {
            showToast('Erro ao carregar dados dos relatórios.', 'error');
            console.error("[RelatoriosPage] Erro em loadRelatorios:", error);
             // Mostra erro nos placeholders
             const errorHtml = `<p class="error-message">Erro ao carregar gráfico.<br><small>${error.message}</small></p>`;
             barPlaceholder.innerHTML = errorHtml;
             piePlaceholder.innerHTML = errorHtml;
             // Garante que placeholders fiquem visíveis no erro
             barPlaceholder.style.display = 'flex';
             piePlaceholder.style.display = 'flex';
             barCanvas.style.display = 'none';
             pieCanvas.style.display = 'none';
        }
    }

    // --- Inicialização da Página ---
    loadRelatorios(); // Carrega os gráficos

    // <<< NOVO: Retorna a função de limpeza
    return () => {
        console.log("[RelatoriosPage] Cleaning up charts and listeners...");
        // Destrói as instâncias dos gráficos que foram criadas
        destroyExistingChart('placas-por-regiao-chart-bar');
        destroyExistingChart('placas-por-regiao-chart-pie');
        // Remove quaisquer listeners que poderiam ter sido adicionados
        listenerManager.removeAll();
    };
}