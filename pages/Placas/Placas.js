// pages/Placas/Placas.js
import { fetchPlacas, fetchRegioes, deletePlaca, togglePlacaDisponibilidade } from '../../services/api.js';
import { showToast, showConfirmationModal } from '../../utils/ui.js';
import PlacaCard from '../../components/PlacaCard/PlacaCard.js';
import { navigate } from '../../router.js';
import Spinner from '../../components/Spinner/Spinner.js';
// Importa o gestor de listeners
import { createListenerManager } from '../../utils/events.js';

// Função que retorna o HTML da página (com filtros e botão Adicionar)
export default function PlacasPage() {
    return `
        <div class="placas-page">
            <div class="placas-page__controls">
                <div class="placas-page__filters">
                    <select id="regiao-filter" class="placas-page__filter-select">
                        <option value="todas">Todas as Regiões</option>
                        {/* Opções de região serão carregadas aqui */}
                    </select>
                    <select id="disponibilidade-filter" class="placas-page__filter-select">
                        <option value="todos">Todos Status</option>
                        <option value="true">Disponível</option>
                        {/* Opção 'Indisponível' agora representa Alugada */}
                        <option value="false">Indisponível (Alugada)</option>
                        {/* Opção 'Manutenção' filtra por disponivel=false */}
                        <option value="manutencao">Em Manutenção</option>
                    </select>
                </div>
                <button id="add-placa-button" class="placas-page__add-button">
                    <i class="fas fa-plus"></i> Adicionar Placa
                </button>
            </div>
            {/* Grelha onde os cards das placas serão inseridos */}
            <div id="placas-grid" class="placas-page__placas-grid">
                ${Spinner('A carregar placas...')} {/* Mostra spinner inicial */}
            </div>
            {/* Container para os botões de paginação */}
            <div id="pagination-container" class="placas-page__pagination"></div>
        </div>
    `;
}

/**
 * Configura a lógica da página de Placas.
 * @returns {() => void} - A função de cleanup.
 */
export async function setupPlacasPage() {
    // Cria gestor de listeners para esta página
    const listenerManager = createListenerManager();
    // Referências aos elementos do DOM
    const placasGrid = document.getElementById('placas-grid');
    const paginationContainer = document.getElementById('pagination-container');
    const regiaoFilter = document.getElementById('regiao-filter');
    const disponibilidadeFilter = document.getElementById('disponibilidade-filter');
    const addPlacaButton = document.getElementById('add-placa-button');

    // Verifica se elementos essenciais existem
    if (!placasGrid || !paginationContainer || !regiaoFilter || !disponibilidadeFilter || !addPlacaButton) {
        console.error("[PlacasPage] Elementos essenciais da página não encontrados.");
        return () => {}; // Retorna cleanup vazio
    }

    // Estado da página
    let currentPage = 1;
    let regioesList = []; // Guarda as regiões carregadas
    let currentFilters = {
        regiao_id: 'todas',
        disponivel: 'todos', // Corresponde aos values do select
        search: '', // Termo de busca vindo do Header
    };

    /** Carrega as placas da API com base nos filtros e página atuais */
    async function loadPlacas(page = 1) {
        if (!placasGrid) return;
        placasGrid.innerHTML = Spinner('A carregar placas...'); // Mostra spinner
        try {
            // Monta os parâmetros da query para a API
            const params = new URLSearchParams({
                page,
                limit: 10, // Define limite de itens por página
                sortBy: 'createdAt', // Ordena por data de criação (ou outro campo Mongoose)
                order: 'desc'
            });

            // Adiciona filtros aos parâmetros, se selecionados
            if (currentFilters.regiao_id !== 'todas') {
                params.append('regiao_id', currentFilters.regiao_id);
            }
            if (currentFilters.search) {
                params.append('search', currentFilters.search);
            }

            // --- LÓGICA DE FILTRO DE DISPONIBILIDADE ATUALIZADA ---
            // Mapeia as opções do select para o parâmetro 'disponivel' esperado pelo backend Mongoose
            if (currentFilters.disponivel === 'true') {
                params.append('disponivel', 'true');
            } else if (currentFilters.disponivel === 'false' || currentFilters.disponivel === 'manutencao') {
                // Tanto "Indisponível (Alugada)" quanto "Em Manutenção" filtram por disponivel=false
                // A distinção visual será feita no PlacaCard com base nos dados completos da placa
                params.append('disponivel', 'false');
            }
            // Se currentFilters.disponivel === 'todos', não adiciona o parâmetro 'disponivel'

            // Chama a API com os parâmetros
            const result = await fetchPlacas(params);

            // Renderiza os cards ou mensagem de "nenhuma placa"
            placasGrid.innerHTML = result.data?.length > 0
                ? result.data.map(placa => PlacaCard(placa)).join('') // Usa PlacaCard para renderizar cada item
                : `<div class="placas-page__no-results">Nenhuma placa encontrada com os filtros atuais.</div>`;

            // Renderiza a paginação
            renderPagination(result.pagination);
            // Atualiza a página atual no estado local
            currentPage = result.pagination.currentPage;

        } catch (error) {
            // Mostra erro na grelha e no toast
            console.error("Erro ao carregar placas:", error);
            placasGrid.innerHTML = `<div class="placas-page__error">Erro ao carregar placas. Tente novamente mais tarde.<br><small>${error.message}</small></div>`;
            showToast(error.message || 'Erro ao carregar placas.', 'error');
        }
    }

    /** Renderiza os botões de paginação */
    function renderPagination({ totalPages, currentPage }) {
        if (!paginationContainer || totalPages <= 1) {
            if (paginationContainer) paginationContainer.innerHTML = ''; // Limpa se < 2 páginas
            return;
        }
        // Gera HTML para cada botão de página
        let buttonsHTML = Array.from({ length: totalPages }, (_, i) => i + 1)
            .map(i => `
                <button
                    class="placas-page__pagination-button ${i === currentPage ? 'placas-page__pagination-button--active' : ''}"
                    data-page="${i}"
                    ${i === currentPage ? 'disabled' : ''}>
                    ${i}
                </button>
            `)
            .join('');

        // Adiciona botões Prev/Next (opcional)
        const prevDisabled = currentPage === 1 ? 'disabled' : '';
        const nextDisabled = currentPage === totalPages ? 'disabled' : '';
        buttonsHTML = `
            <button class="placas-page__pagination-button" data-page="${currentPage - 1}" ${prevDisabled}>&laquo; Ant</button>
            ${buttonsHTML}
            <button class="placas-page__pagination-button" data-page="${currentPage + 1}" ${nextDisabled}>Próx &raquo;</button>
        `;

        paginationContainer.innerHTML = buttonsHTML;
    }

    /** Carrega as regiões e preenche o select de filtro */
    async function loadRegioesFilter() {
        if (!regiaoFilter) return;
        try {
            regioesList = await fetchRegioes(); // Busca da API
            // Limpa opções antigas (exceto a primeira) e adiciona as novas
            regiaoFilter.innerHTML = '<option value="todas">Todas as Regiões</option>';
            regioesList.forEach(regiao => {
                const option = document.createElement('option');
                option.value = regiao.id; // Usa o ID (_id mapeado para id)
                option.textContent = regiao.nome;
                regiaoFilter.appendChild(option);
            });
            // Restaura o valor selecionado se possível (útil se recarregar)
            regiaoFilter.value = currentFilters.regiao_id || 'todas';
        } catch (error) {
            console.error("Erro ao carregar regiões para filtro:", error);
            showToast('Erro ao carregar as regiões para o filtro.', 'error');
            // Mantém a opção padrão em caso de erro
            regiaoFilter.innerHTML = '<option value="todas">Erro ao carregar</option>';
        }
    }

    // --- Funções Handler para Ações ---

    /** Navega para a página de adicionar placa */
    function handleAddPlaca() { navigate('/placas/novo'); }

    /** Navega para a página de edição de placa */
    function handleEditPlaca(placaId) { navigate(`/placas/editar/${placaId}`); }

    /** Alterna o status de disponibilidade (manutenção) via API */
    async function handleToggleDisponibilidade(placaId, buttonElement) {
        if (!buttonElement || buttonElement.disabled) return;
        buttonElement.disabled = true; // Desabilita botão
        const originalIconHTML = buttonElement.innerHTML; // Guarda ícone original
        buttonElement.innerHTML = '<i class="fas fa-spinner fa-spin"></i>'; // Mostra spinner

        try {
            // Chama a API para alternar
            await togglePlacaDisponibilidade(placaId);
            showToast('Status da placa atualizado com sucesso!', 'success');
            await loadPlacas(currentPage); // Recarrega a página atual para refletir a mudança
        } catch (error) {
            // Mostra erro (API pode retornar 409 se placa estiver alugada)
            showToast(error.message || 'Erro ao atualizar status da placa.', 'error');
            // Restaura o botão em caso de erro
             buttonElement.innerHTML = originalIconHTML;
             buttonElement.disabled = false;
        }
        // O botão será re-renderizado pelo loadPlacas no sucesso, não precisa reabilitar aqui
    }

    /** Mostra confirmação e apaga a placa se confirmado */
    function handleDeletePlaca(placaId, buttonElement) {
         if (!buttonElement || buttonElement.disabled) return;
         // Tenta pegar o número da placa do card para a mensagem
         const card = buttonElement.closest('.placa-card');
         const numeroPlaca = card?.querySelector('.placa-card__numero')?.textContent || `ID ${placaId}`;

        showConfirmationModal(`Tem a certeza de que deseja apagar a placa "${numeroPlaca}"?`, async () => {
             // Mostra feedback no botão
             buttonElement.disabled = true;
             buttonElement.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
            try {
                await deletePlaca(placaId); // Chama API para apagar
                showToast('Placa apagada com sucesso!', 'success');
                // Recarrega a página atual para remover o card
                // Se for a última placa da página, pode ser necessário ajustar para ir para a página anterior
                await loadPlacas(currentPage);
            } catch (error) {
                showToast(error.message || 'Erro ao apagar placa.', 'error');
                 // Restaura botão no erro
                 buttonElement.innerHTML = '<i class="fas fa-trash"></i>';
                 buttonElement.disabled = false;
            }
        });
    }

    /** Configura os event listeners da página */
    function setupEventListeners() {
        // Botão Adicionar Placa
        listenerManager.add(addPlacaButton, 'click', handleAddPlaca);

        // Delegação de eventos na grelha de placas
        listenerManager.add(placasGrid, 'click', (e) => {
            const placaCard = e.target.closest('.placa-card');
            if (!placaCard) return; // Sai se não clicou dentro de um card

            const placaId = placaCard.dataset.placaId;
            
            // <<< CORREÇÃO DE ROBUSTEZ: Verifica nulo, vazio e a string 'undefined' >>>
            if (!placaId || String(placaId) === 'undefined' || String(placaId).trim() === '') {
                 console.warn("Navegação cancelada: O ID da placa no card DOM é inválido ou indefinido.", placaId);
                 showToast('Não foi possível carregar detalhes. ID da placa ausente.', 'error');
                 return; // ABORTA O HANDLER SE O ID FOR INVÁLIDO/AUSENTE
            }
            // <<< FIM DA CORREÇÃO DE ROBUSTEZ >>>
            

            const editButton = e.target.closest('.placa-card__action-button--edit');
            const deleteButton = e.target.closest('.placa-card__action-button--delete');
            const toggleButton = e.target.closest('.placa-card__action-button--toggle');
            // Verifica se o clique foi num link data-link (tratado pelo router global)
            const isDataLink = e.target.closest('[data-link]');

            if (toggleButton) {
                // Previne navegação se clicou no botão toggle
                e.stopPropagation(); e.preventDefault();
                handleToggleDisponibilidade(placaId, toggleButton);
            } else if (editButton) {
                 // Previne navegação se clicou no botão editar
                e.stopPropagation(); e.preventDefault();
                handleEditPlaca(placaId);
            } else if (deleteButton) {
                 // Previne navegação se clicou no botão apagar
                e.stopPropagation(); e.preventDefault();
                handleDeletePlaca(placaId, deleteButton);
            } else if (isDataLink) {
                 // Deixa o router global tratar links com data-link (navegação para detalhes)
                 // Não precisa fazer nada aqui, o router.js cuida disso
            } else {
                 // Se clicou no card mas não num botão específico ou link data-link, navega para detalhes
                 navigate(`/placas/${placaId}`);
            }
        });

        // Filtro de Região
        listenerManager.add(regiaoFilter, 'change', () => {
            currentFilters.regiao_id = regiaoFilter.value;
            loadPlacas(1); // Volta para a primeira página ao mudar filtro
        });

        // Filtro de Disponibilidade
        listenerManager.add(disponibilidadeFilter, 'change', () => {
            currentFilters.disponivel = disponibilidadeFilter.value;
            loadPlacas(1); // Volta para a primeira página ao mudar filtro
        });

        // Paginação (delegação de evento)
        listenerManager.add(paginationContainer, 'click', (e) => {
            const button = e.target.closest('.placas-page__pagination-button');
            if (button && !button.disabled) { // Verifica se é botão e não está desabilitado
                const page = parseInt(button.dataset.page, 10);
                if (!isNaN(page)) {
                    loadPlacas(page);
                }
            }
        });

        // Listener para o evento de busca global (disparado pelo Header)
        document.addEventListener('search', handleSearchEvent);
        // Adiciona função para remover este listener específico no cleanup
        listenerManager.add(document, 'search', handleSearchEvent);
    }

    /** Handler para o evento de busca vindo do Header */
    function handleSearchEvent(e) {
        // Verifica se estamos na página de placas antes de aplicar o filtro
        if (window.location.pathname === '/placas') {
            const searchTerm = e.detail.query || '';
            // Recarrega apenas se o termo de busca mudou
            if (currentFilters.search !== searchTerm) {
                currentFilters.search = searchTerm;
                loadPlacas(1); // Volta para a primeira página
            }
        }
    }

    /** Função de inicialização da página */
    async function initialize() {
        // Carrega filtros e depois as placas
        await loadRegioesFilter();
        await loadPlacas(1); // Carrega a primeira página inicialmente
        // Configura os listeners após o carregamento inicial
        setupEventListeners();
    }

    // --- Executa a Inicialização ---
    initialize();

    // Retorna a função de cleanup
    return () => {
        console.log("[PlacasPage] Cleaning up page listeners...");
        listenerManager.removeAll(); // Remove todos os listeners adicionados nesta página
        // A remoção do listener 'search' do document também é feita aqui
    };
}