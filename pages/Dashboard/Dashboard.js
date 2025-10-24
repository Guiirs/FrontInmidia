// pages/Dashboard/Dashboard.js
import { fetchDashboardSummary, fetchPlacasPorRegiaoReport } from '../../services/api.js';
import { showToast } from '../../utils/ui.js';
import Spinner from '../../components/Spinner/Spinner.js';
// <<< NOVO: Importa o gestor de listeners (embora não seja usado diretamente aqui, é boa prática incluir)
import { createListenerManager } from '../../utils/events.js';

// Função que retorna o HTML estático da página.
export default function DashboardPage() {
    return `
        <div class="dashboard-page">
            <div class="dashboard-page__summary" id="dashboard-summary">
                <div class="summary-card">${Spinner('')}</div>
                <div class="summary-card">${Spinner('')}</div>
                <div class="summary-card">${Spinner('')}</div>
            </div>

            <div class="dashboard-page__charts-grid">
                <div class="dashboard-page__chart-container">
                    <h3 class="dashboard-page__chart-title">Placas por Região</h3>
                    
                    <div id="chart-bar-placeholder">${Spinner('A carregar gráfico...')}</div>
                    <canvas id="dashboard-chart-bar" class="dashboard-page__chart-canvas" style="display: none;"></canvas>
                </div>
                <div class="dashboard-page__chart-container">
                    <h3 class="dashboard-page__chart-title">Distribuição</h3>
                     
                    <div id="chart-pie-placeholder">${Spinner('A carregar gráfico...')}</div>
                    <canvas id="dashboard-chart-pie" class="dashboard-page__chart-canvas" style="display: none;"></canvas>
                </div>
            </div>
        </div>
    `;
}


/**
 * Configura a lógica da página Dashboard, incluindo resumo e gráficos.
 * @returns {() => void} - A função de cleanup.
 */
export async function setupDashboardPage() {
    // <<< NOVO: Cria uma instância do gestor (embora não adicione listeners específicos da página)
    const listenerManager = createListenerManager();
    const summaryContainer = document.getElementById('dashboard-summary');
    // Objeto para guardar as instâncias dos gráficos Chart.js
    let chartInstances = {};

    /**
     * Destrói uma instância de gráfico Chart.js existente pelo ID do canvas.
     * @param {string} canvasId - O ID do elemento canvas.
     */
    function destroyExistingChart(canvasId) {
        // Tenta buscar pelo ID no nosso objeto de instâncias
        if (chartInstances[canvasId]) {
             console.log(`[Dashboard] Destroying chart instance for ${canvasId}`);
             chartInstances[canvasId].destroy();
             delete chartInstances[canvasId]; // Remove a referência
        } else {
             // Fallback: Tenta buscar diretamente pelo Chart.js (pode já ter sido destruído)
             const chart = Chart.getChart(canvasId);
             if (chart) {
                 console.log(`[Dashboard] Destroying chart instance (found via Chart.js) for ${canvasId}`);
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
            // Gera cores RGB com valores entre 100 e 255 para melhor visibilidade
            const r = Math.floor(Math.random() * 155) + 100;
            const g = Math.floor(Math.random() * 155) + 100;
            const b = Math.floor(Math.random() * 155) + 100;
            colors.push(`rgba(${r}, ${g}, ${b}, 0.7)`); // Usa transparência
        }
        return colors;
    }

    /**
     * Carrega os dados e renderiza os gráficos de barras e pizza.
     */
    async function loadCharts() {
        // Verifica se Chart.js está carregado
        if (typeof Chart === 'undefined') {
            console.error("[Dashboard] Chart.js is not loaded.");
            // Mostra erro nos placeholders
            document.getElementById('chart-bar-placeholder').innerHTML = '<p class="error-message">Erro ao carregar biblioteca de gráficos.</p>';
            document.getElementById('chart-pie-placeholder').innerHTML = '<p class="error-message">Erro ao carregar biblioteca de gráficos.</p>';
            return;
        }

        // Seleciona os elementos canvas e placeholders
        const barCanvas = document.getElementById('dashboard-chart-bar');
        const pieCanvas = document.getElementById('dashboard-chart-pie');
        const barPlaceholder = document.getElementById('chart-bar-placeholder');
        const piePlaceholder = document.getElementById('chart-pie-placeholder');

        // Garante que elementos existem
        if (!barCanvas || !pieCanvas || !barPlaceholder || !piePlaceholder) {
            console.error("[Dashboard] Elementos canvas ou placeholders não encontrados.");
            return;
        }

        // Destrói gráficos existentes ANTES de tentar criar novos
        destroyExistingChart('dashboard-chart-bar');
        destroyExistingChart('dashboard-chart-pie');

        // Mostra placeholders e esconde canvas
        barPlaceholder.style.display = 'flex'; // Usar flex para centralizar spinner
        piePlaceholder.style.display = 'flex';
        barCanvas.style.display = 'none';
        pieCanvas.style.display = 'none';


        try {
            // Busca os dados do relatório
            const reportData = await fetchPlacasPorRegiaoReport();

            // Verifica se há dados
            if (!reportData || reportData.length === 0) {
                showToast('Nenhum dado encontrado para gerar gráficos.', 'info');
                barPlaceholder.innerHTML = '<p>Sem dados para exibir.</p>';
                piePlaceholder.innerHTML = '<p>Sem dados para exibir.</p>';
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


            // Renderiza Gráfico de Barras
            const barCtx = barCanvas.getContext('2d');
            chartInstances['dashboard-chart-bar'] = new Chart(barCtx, {
                type: 'bar',
                data: {
                    labels: labels,
                    datasets: [{
                        label: 'Total de Placas',
                        data: data,
                        backgroundColor: backgroundColors,
                        borderColor: backgroundColors.map(color => color.replace('0.7', '1')), // Cor sólida para borda
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false, // Permite controlar altura via CSS/container
                    scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }, // Eixo Y começa em 0, ticks inteiros
                    plugins: { legend: { display: false } } // Esconde legenda (opcional)
                }
            });

            // Renderiza Gráfico de Pizza
            const pieCtx = pieCanvas.getContext('2d');
            chartInstances['dashboard-chart-pie'] = new Chart(pieCtx, {
                type: 'pie',
                data: {
                    labels: labels,
                    datasets: [{
                        label: 'Distribuição',
                        data: data,
                        backgroundColor: backgroundColors,
                        hoverOffset: 4 // Efeito ao passar o mouse
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false, // Permite controlar altura
                    plugins: {
                         legend: { position: 'top' }, // Posição da legenda
                         tooltip: { // Tooltip para pizza
                             callbacks: {
                                 label: function(context) {
                                     let label = context.label || '';
                                     if (label) label += ': ';
                                     if (context.parsed !== null) label += context.parsed;
                                     return label;
                                 }
                             }
                         }
                     }
                }
            });

        } catch (error) {
            showToast('Erro ao carregar dados dos gráficos.', 'error');
            console.error("[Dashboard] Erro em loadCharts:", error);
            // Mostra erro nos placeholders
            barPlaceholder.innerHTML = `<p class="error-message">Erro ao carregar gráfico.<br><small>${error.message}</small></p>`;
            piePlaceholder.innerHTML = `<p class="error-message">Erro ao carregar gráfico.<br><small>${error.message}</small></p>`;
            // Garante que placeholders fiquem visíveis no erro
            barPlaceholder.style.display = 'flex';
            piePlaceholder.style.display = 'flex';
            barCanvas.style.display = 'none';
            pieCanvas.style.display = 'none';
        }
    }

    /**
     * Carrega os dados de resumo e atualiza os cards.
     */
    async function loadSummary() {
        if (!summaryContainer) return;
        // Mostra spinners enquanto carrega (HTML já está no default)
        try {
            const summaryData = await fetchDashboardSummary();
            // Atualiza o HTML com os dados recebidos
            summaryContainer.innerHTML = `
                <div class="summary-card">
                    <div class="summary-card__icon summary-card__icon--total"><i class="fas fa-th-large"></i></div>
                    <div class="summary-card__info">
                        <p class="summary-card__value">${summaryData.totalPlacas ?? '0'}</p>
                        <span class="summary-card__label">Total de Placas</span>
                    </div>
                </div>
                <div class="summary-card">
                    <div class="summary-card__icon summary-card__icon--disponivel"><i class="fas fa-check-circle"></i></div>
                    <div class="summary-card__info">
                        <p class="summary-card__value">${summaryData.placasDisponiveis ?? '0'}</p>
                        <span class="summary-card__label">Placas Disponíveis</span>
                    </div>
                </div>
                <div class="summary-card">
                    <div class="summary-card__icon summary-card__icon--regiao"><i class="fas fa-map-pin"></i></div>
                    <div class="summary-card__info">
                        <p class="summary-card__value">${summaryData.regiaoPrincipal || 'N/A'}</p>
                        <span class="summary-card__label">Região Principal</span>
                    </div>
                </div>
            `;
        } catch (error) {
            // Mostra erro no container de resumo
            summaryContainer.innerHTML = `<div class="dashboard-page__error" style="grid-column: 1 / -1;">Erro ao carregar resumo.<br><small>${error.message}</small></div>`;
            showToast('Erro ao carregar as estatísticas do dashboard.', 'error');
        }
    }

    // --- Inicialização da Página ---
    // Carrega o resumo E os gráficos em paralelo
    Promise.all([
        loadSummary(),
        loadCharts()
    ]);

    // O listener de 'search' do Header não é relevante aqui

    // <<< NOVO: Retorna a função de limpeza
    return () => {
        console.log("[DashboardPage] Cleaning up charts and listeners...");
        // Destrói as instâncias dos gráficos que foram criadas
        destroyExistingChart('dashboard-chart-bar');
        destroyExistingChart('dashboard-chart-pie');
        // Remove quaisquer listeners que poderiam ter sido adicionados (embora não haja nenhum neste caso)
        listenerManager.removeAll();
    };
}