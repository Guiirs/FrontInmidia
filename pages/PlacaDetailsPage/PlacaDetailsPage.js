// pages/PlacaDetailsPage/PlacaDetailsPage.js
import { fetchPlacaById, fetchClientes, createAluguel, fetchAlugueisByPlaca, deleteAluguel } from '../../services/api.js';
import { showToast, showConfirmationModal } from '../../utils/ui.js';
// Importa getImageUrl
import { getImageUrl } from '../../utils/helpers.js';
import { navigate } from '../../router.js';
import Spinner from '../../components/Spinner/Spinner.js';
import { showModal, hideModal } from '../../components/Modal/Modal.js';
import { validateForm } from '../../utils/validator.js';
// Importa o gestor de listeners
import { createListenerManager } from '../../utils/events.js';

// Função que retorna o HTML inicial com placeholders
export default function PlacaDetailsPage() {
    return `
        <div id="placa-details-content">
             ${Spinner('A carregar detalhes da placa...')}
        </div>

        <div class="placa-details-page__alugueis-container">
            <h3>Histórico de Alugueis</h3>
            <div id="alugueis-list">
                ${Spinner('A carregar histórico...')}
            </div>
        </div>
    `;
}

/**
 * Configura a lógica da página de Detalhes da Placa.
 * @param {object} params - Parâmetros da rota (ex: { id: '...' }).
 * @returns {() => void} - A função de cleanup.
 */
export async function setupPlacaDetailsPage(params) {
    // Cria gestor de listeners para esta página
    const listenerManager = createListenerManager();
    const content = document.getElementById('placa-details-content');
    const alugueisListEl = document.getElementById('alugueis-list');
    let clientesDisponiveis = []; // Guarda a lista de clientes para o modal
    let placaAtual = null; // Guarda os dados da placa atual
    let mapInstance = null; // Guarda a instância do mapa Leaflet

    const placaId = params?.id;
    // Verificação robusta no início
    if (!placaId || String(placaId).trim() === '' || String(placaId) === 'undefined') {
        console.error("[PlacaDetailsPage] Falha: ID da placa é inválido ou ausente nos parâmetros.", params);
        showToast('ID da placa não fornecido para visualização.', 'error');

        if (content) { // Renderiza erro imediato
            content.innerHTML = '<div class="dashboard-page__error">ID da placa ausente ou inválido. Não é possível carregar os detalhes.</div>';
        }

        // Navega para /placas após um breve delay
        setTimeout(() => { navigate('/placas'); }, 1000);

        return () => listenerManager.removeAll(); // Aborta e retorna cleanup
    }


    // --- Carrega clientes (para o modal) ---
    async function loadClientes() {
        try {
            clientesDisponiveis = await fetchClientes();
        } catch (error) {
            console.error("Erro ao buscar clientes para o modal", error);
            // showToast('Erro ao buscar lista de clientes.', 'error'); // Opcional
        }
    }

    // --- Carrega e Mostra Alugueis ---
    async function loadAlugueis() {
        if (!alugueisListEl) return;
        alugueisListEl.innerHTML = Spinner('A carregar histórico...');
        try {
            const alugueis = await fetchAlugueisByPlaca(placaId);
            if (!alugueis || alugueis.length === 0) {
                alugueisListEl.innerHTML = '<p>Nenhum aluguel encontrado para esta placa.</p>';
                return;
            }

            alugueisListEl.innerHTML = `
                <table class="regioes-page__table">
                    <thead>
                        <tr>
                            <th>Cliente</th>
                            <th>Início</th>
                            <th>Fim</th>
                            <th>Ação</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${alugueis.map(a => `
                            <tr data-aluguel-id="${a.id}">
                                <td>${a.cliente_nome || 'N/A'}</td>
                                <td>${new Date(a.data_inicio).toLocaleDateString('pt-BR', {timeZone: 'UTC'})}</td>
                                <td>${new Date(a.data_fim).toLocaleDateString('pt-BR', {timeZone: 'UTC'})}</td>
                                <td class="regioes-page__actions">
                                    <button class="regioes-page__action-button regioes-page__action-button--delete delete-aluguel-btn" title="Cancelar Aluguel">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
        } catch (error) {
            console.error("Erro ao carregar alugueis:", error);
            alugueisListEl.innerHTML = `<p class="error-message">Erro ao carregar histórico de alugueis: ${error.message}</p>`; // Mostra erro da API
        }
    }

    // --- Lógica do Modal de Aluguel ---
    function getAluguelFormHTML() {
        const hoje = new Date().toISOString().split('T')[0];

        return `
            <form id="aluguel-form" class="modal-form" novalidate>
                <div class="modal-form__grid">
                    <div class="modal-form__input-group modal-form__input-group--full">
                        <label for="cliente_id">Cliente</label>
                        <select id="cliente_id" name="cliente_id" class="modal-form__input" required>
                            <option value="">Selecione um cliente...</option>
                            ${clientesDisponiveis.map(c => `<option value="${c.id}">${c.nome}</option>`).join('')}
                        </select>
                        <div class="modal-form__error-message" data-for="cliente_id"></div>
                    </div>
                    <div class="modal-form__input-group">
                        <label for="data_inicio">Data de Início</label>
                        <input type="date" id="data_inicio" name="data_inicio" class="modal-form__input" value="${hoje}" required>
                        <div class="modal-form__error-message" data-for="data_inicio"></div>
                    </div>
                    <div class="modal-form__input-group">
                        <label for="data_fim">Data Final</label>
                        <input type="date" id="data_fim" name="data_fim" class="modal-form__input" required>
                        <div class="modal-form__error-message" data-for="data_fim"></div>
                    </div>
                </div>
                <div class="modal-form__actions">
                    <button type="button" class="modal-form__button modal-form__button--cancel">Cancelar</button>
                    <button type="submit" class="modal-form__button modal-form__button--confirm">Reservar Placa</button>
                </div>
            </form>
        `;
    }

    function handleAlugarPlaca() {
        if (!placaAtual || !placaAtual.disponivel) {
            showToast('Esta placa não está disponível para aluguer.', 'warning');
            return;
        }
        if (clientesDisponiveis.length === 0) {
            showToast('Nenhum cliente disponível para selecionar. Crie um cliente primeiro.', 'warning');
            return;
        }

        showModal('Alugar Placa', getAluguelFormHTML(), null, hideModal);

        // --- Gestão de Listeners Específica do Modal ---
        const modalListenerManager = createListenerManager();
        const form = document.getElementById('aluguel-form');
        const cancelButton = form?.querySelector('.modal-form__button--cancel');
        const submitButton = form?.querySelector('.modal-form__button--confirm');
        const modalElement = document.getElementById('app-modal');
        const closeButtonX = modalElement?.querySelector('.modal__close-btn');

        if (!form || !cancelButton || !submitButton || !modalElement || !closeButtonX) {
             console.error("[PlacaDetailsPage] Erro: Elementos do modal de aluguel não encontrados.");
             hideModal(); // Fecha modal se algo falhou
             return;
        }

        const validationRules = {
             cliente_id: [{ type: 'required', message: 'Cliente é obrigatório.' }],
             data_inicio: [{ type: 'required', message: 'Data de início é obrigatória.' }],
             data_fim: [{ type: 'required', message: 'Data final é obrigatória.' }],
        };

        const handleModalSubmit = async (e) => {
            e.preventDefault();
            const validation = validateForm(form, validationRules);
            const data_inicio = form.querySelector('#data_inicio').value;
            const data_fim = form.querySelector('#data_fim').value;
            // <<< OBTÉM O VALOR SELECIONADO >>>
            const cliente_id = form.querySelector('#cliente_id').value;

            let datasValidas = true;
            const errorElementDataFim = form.querySelector('[data-for="data_fim"]');
            if (data_fim <= data_inicio) {
                if(errorElementDataFim) errorElementDataFim.textContent = 'A data final deve ser posterior à inicial.';
                datasValidas = false;
            } else if (errorElementDataFim) {
                 errorElementDataFim.textContent = ''; // Limpa erro se datas forem válidas
            }

            // <<< CORREÇÃO PRINCIPAL: VERIFICA SE CLIENTE FOI SELECIONADO E É VÁLIDO >>>
            let clienteValido = true;
            const errorElementCliente = form.querySelector('[data-for="cliente_id"]');
            const clienteSelectElement = form.querySelector('#cliente_id');
            // Verifica se o valor não é vazio (já coberto pelo 'required' em validationRules)
            // E verifica explicitamente se não é a string vazia do "Selecione..."
            if (!cliente_id || cliente_id.trim() === '') {
                 clienteValido = false;
                 if (errorElementCliente) errorElementCliente.textContent = 'Por favor, selecione um cliente.';
                 clienteSelectElement?.classList.add('input-error');
            } else if (errorElementCliente) {
                 errorElementCliente.textContent = ''; // Limpa erro se válido
                 clienteSelectElement?.classList.remove('input-error');
            }
            // <<< FIM DA CORREÇÃO >>>

            // Combina todas as validações
            if (!validation.isValid || !datasValidas || !clienteValido) {
                showToast('Corrija os erros no formulário.', 'error');
                const firstErrorInput = form.querySelector('.input-error');
                if (firstErrorInput) firstErrorInput.focus();
                return; // Impede o envio se houver erro
            }

            // Se tudo válido, prossegue para enviar para API
            submitButton.disabled = true; submitButton.textContent = 'A reservar...';
            const aluguelData = {
                placa_id: placaId,
                // <<< USA O VALOR JÁ OBTIDO E VALIDADO >>>
                cliente_id: cliente_id,
                data_inicio,
                data_fim
            };

            try {
                // Chama a API para criar o aluguel
                await createAluguel(aluguelData);
                showToast('Placa alugada com sucesso!', 'success');
                hideModal();
                modalListenerManager.removeAll(); // Limpa listeners do modal
                // Recarrega placa e alugueis
                await Promise.all([loadPlacaDetalhes(), loadAlugueis()]);
            } catch (error) {
                showToast(error.message, 'error');
                submitButton.disabled = false; submitButton.textContent = 'Reservar Placa';
            }
        };
        modalListenerManager.add(form, 'submit', handleModalSubmit);

        const handleModalClose = () => { hideModal(); modalListenerManager.removeAll(); };
        modalListenerManager.add(cancelButton, 'click', handleModalClose);
        modalListenerManager.add(modalElement, 'click', (e) => { if (e.target === modalElement) handleModalClose(); });
        modalListenerManager.add(closeButtonX, 'click', handleModalClose);
    }

    // --- Lógica Principal (Detalhes da Placa) ---
    async function loadPlacaDetalhes() {
        if (!content) return;
        content.innerHTML = Spinner('A carregar detalhes da placa...');
        try {
            placaAtual = await fetchPlacaById(placaId); // Armazena os dados da placa
            const placa = placaAtual;

            const statusText = placa.disponivel ? 'Disponível' : 'Indisponível';
            const statusClass = placa.disponivel ? 'placa-details-page__status--disponivel' : 'placa-details-page__status--indisponivel';
            const placeholderUrl = '/assets/img/placeholder.png';
            // Usa getImageUrl
            const imageUrl = getImageUrl(placa.imagem, placeholderUrl);

            content.innerHTML = `
                <div class="placa-details-page">
                    <div class="placa-details-page__image-container">
                        <img src="${imageUrl}" alt="Imagem da Placa ${placa.numero_placa}" class="placa-details-page__image" onerror="this.onerror=null;this.src='${placeholderUrl}';">
                    </div>
                    <div class="placa-details-page__info-container">
                        <div class="placa-details-page__header">
                            <h2 class="placa-details-page__numero">${placa.numero_placa}</h2>
                            <span class="placa-details-page__status ${statusClass}">${statusText}</span>
                        </div>
                        <div class="placa-details-page__info-grid">
                            <div class="placa-details-page__info-item">
                                <span class="placa-details-page__info-label">Localização</span>
                                <p class="placa-details-page__info-value">${placa.nomeDaRua || 'N/A'}</p>
                            </div>
                            <div class="placa-details-page__info-item">
                                <span class="placa-details-page__info-label">Região</span>
                                {/* API getById retorna 'regiao' como nome */}
                                <p class="placa-details-page__info-value">${placa.regiao || 'N/A'}</p>
                            </div>
                            <div class="placa-details-page__info-item">
                                <span class="placa-details-page__info-label">Tamanho</span>
                                <p class="placa-details-page__info-value">${placa.tamanho || 'N/A'}</p>
                            </div>
                            <div class="placa-details-page__info-item">
                                <span class="placa-details-page__info-label">Coordenadas</span>
                                <p class="placa-details-page__info-value">${placa.coordenadas || 'N/A'}</p>
                            </div>
                        </div>
                        <div class="placa-details-page__actions">
                            <button id="alugar-placa-btn" class="placa-details-page__alugar-button" ${!placa.disponivel ? 'disabled' : ''}>
                                <i class="fas fa-calendar-plus"></i> ${placa.disponivel ? 'Alugar esta Placa' : 'Placa Indisponível'}
                            </button>
                        </div>
                    </div>
                    <div id="details-map" class="placa-details-page__map-container">
                         ${Spinner('A carregar mapa...')}
                    </div>
                </div>
            `;

            // Adiciona listener ao botão Alugar usando o manager da PÁGINA
            const alugarBtn = document.getElementById('alugar-placa-btn');
            listenerManager.add(alugarBtn, 'click', handleAlugarPlaca);

            // Carrega o mapa (após renderizar o HTML)
            initializeMap(placa.coordenadas, placa.numero_placa);

        } catch (error) {
            console.error("Erro ao carregar detalhes da placa:", error);
            showToast('Erro ao carregar detalhes da placa.', 'error');
            content.innerHTML = `<div class="dashboard-page__error">Não foi possível carregar os detalhes da placa.<br><small>${error.message}</small></div>`;
            placaAtual = null; // Reseta placaAtual em caso de erro
        }
    }

    // --- Inicializa Mapa Leaflet ---
    function initializeMap(coordenadas, numero_placa) {
        const mapElement = document.getElementById('details-map');
        if (!mapElement) return;

        if (coordenadas && typeof L !== 'undefined') {
            const coordsArray = String(coordenadas).split(',').map(Number);
            if (coordsArray.length === 2 && !isNaN(coordsArray[0]) && !isNaN(coordsArray[1])) {
                const [lat, lng] = coordsArray;

                // Atraso para garantir renderização e evitar erro de inicialização dupla
                setTimeout(() => {
                    // Remove instância anterior se existir
                    if (mapInstance) {
                        mapInstance.remove();
                        mapInstance = null;
                    }
                    if (mapElement._leaflet_id) {
                         mapElement._leaflet_id = null;
                         delete mapElement._leaflet_map;
                    }

                    try {
                        mapInstance = L.map(mapElement).setView([lat, lng], 15);
                        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(mapInstance);
                        L.marker([lat, lng]).addTo(mapInstance).bindPopup(numero_placa || 'Localização').openPopup();
                    } catch (mapError) {
                         console.error("Erro ao inicializar mapa Leaflet:", mapError);
                         mapElement.innerHTML = '<p class="error-message" style="padding: 1rem;">Erro ao carregar mapa.</p>';
                    }
                }, 150);
            } else {
                 mapElement.innerHTML = '<p style="text-align: center; padding: 1rem;">Coordenadas inválidas.</p>';
            }
        } else {
            mapElement.innerHTML = '<p style="text-align: center; padding: 1rem;">Mapa não disponível (sem coordenadas ou biblioteca não carregada).</p>';
        }
    }


    // --- Listeners da Página (Delegação para lista de alugueis) ---
    const handleAluguelListClick = (e) => {
        const deleteButton = e.target.closest('.delete-aluguel-btn');
        if (deleteButton) {
            const row = deleteButton.closest('tr');
            const aluguelId = row?.dataset.aluguelId;
            if (aluguelId) {
                showConfirmationModal('Tem a certeza que deseja cancelar este aluguel?', async () => {
                     deleteButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i>'; // Feedback
                     deleteButton.disabled = true;
                    try {
                        await deleteAluguel(aluguelId);
                        showToast('Aluguel cancelado com sucesso!', 'success');
                        // Recarrega ambos
                        await Promise.all([loadPlacaDetalhes(), loadAlugueis()]);
                    } catch (error) {
                        showToast(error.message, 'error');
                         deleteButton.innerHTML = '<i class="fas fa-trash"></i>'; // Restaura botão
                         deleteButton.disabled = false;
                    }
                });
            }
        }
    };
    // Adiciona listener usando o manager da PÁGINA
    listenerManager.add(alugueisListEl, 'click', handleAluguelListClick);


    // --- Carga Inicial ---
    // Executa em paralelo
    Promise.all([
        loadClientes(), // Carrega clientes para o modal
        loadPlacaDetalhes(), // Carrega detalhes da placa (que inicializa o mapa)
        loadAlugueis() // Carrega histórico de alugueis
    ]);

     // Retorna a função de cleanup da página principal
     return () => {
         console.log("[PlacaDetailsPage] Cleaning up page listeners and map...");
         if (mapInstance) {
             mapInstance.remove(); // Remove mapa Leaflet
             mapInstance = null;
             const mapElement = document.getElementById('details-map');
             if (mapElement) {
                  mapElement.innerHTML = ''; // Limpa container do mapa
                  mapElement._leaflet_id = null;
                  delete mapElement._leaflet_map;
             }
         }
         listenerManager.removeAll(); // Remove listeners da página
         // Listeners de modais são limpos quando fecham
     };
}