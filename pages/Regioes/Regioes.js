// pages/Regioes/Regioes.js
import { createRegiao, updateRegiao, deleteRegiao } from '../../services/api.js'; // fetchRegioes removido
import { showToast, showConfirmationModal } from '../../utils/ui.js';
import Spinner from '../../components/Spinner/Spinner.js';
import { showModal, hideModal } from '../../components/Modal/Modal.js';
import { validateForm } from '../../utils/validator.js';
import { createListenerManager } from '../../utils/events.js';
// <<< NOVO: Importa do state.js >>>
import { getRegioes, clearRegioesCache } from '../../state/state.js';

// A função que retorna o HTML estático (inalterada)
export default function RegioesPage() {
    return `
        <div class="regioes-page">
            <div class="regioes-page__controls">
                <button id="add-regiao-button" class="regioes-page__add-button">
                    <i class="fas fa-plus"></i> Adicionar Região
                </button>
            </div>
            <div class="regioes-page__table-wrapper">
                <table class="regioes-page__table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Nome da Região</th>
                            <th>Ações</th>
                        </tr>
                    </thead>
                    <tbody id="regioes-table-body">
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

/**
 * Configura a lógica da página de gestão de Regiões.
 * @returns {() => void} - A função de cleanup.
 */
export async function setupRegioesPage() {
    // Cria uma instância do gestor para a página
    const listenerManager = createListenerManager();
    const tableBody = document.getElementById('regioes-table-body');
    const addRegiaoButton = document.getElementById('add-regiao-button');

    // Verifica elementos essenciais da página
    if (!tableBody || !addRegiaoButton) {
        console.error("[RegioesPage] Elementos essenciais da página (tableBody ou addRegiaoButton) não encontrados.");
        return () => {}; // Retorna cleanup vazio
    }

    /**
     * Renderiza as linhas da tabela de regiões.
     * @param {Array<object>} regioes - Array de objetos de região.
     */
    function renderTable(regioes) {
        if (!regioes || regioes.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="3" style="text-align:center; padding: 2rem;">Nenhuma região encontrada.</td></tr>`;
            return;
        }
        tableBody.innerHTML = regioes.map(regiao => `
            <tr data-regiao-id="${regiao._id}" data-regiao-nome="${regiao.nome}">
                <td>${regiao._id}</td>
                <td>${regiao.nome}</td>
                <td class="regioes-page__actions">
                    <button class="regioes-page__action-button regioes-page__action-button--edit" title="Editar">
                        <i class="fas fa-pencil-alt"></i>
                    </button>
                    <button class="regioes-page__action-button regioes-page__action-button--delete" title="Apagar">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }

    /**
     * Carrega as regiões da API e renderiza a tabela.
     */
    async function loadRegioes() {
        tableBody.innerHTML = `<tr><td colspan="3">${Spinner('A carregar regiões...')}</td></tr>`;
        try {
            // <<< ALTERADO: Usa getRegioes() do state >>>
            const regioes = await getRegioes();
            renderTable(regioes);
        } catch (error) {
            tableBody.innerHTML = `<tr><td colspan="3" style="text-align:center; padding: 2rem; color: var(--accent-red);">Erro ao carregar regiões.</td></tr>`;
            showToast(error.message || 'Erro ao buscar regiões.', 'error');
        }
    }

    /**
     * Gera o HTML para o formulário do modal (Adicionar/Editar Região).
     * @param {string} [nome=''] - O nome atual da região (para edição).
     * @returns {string} - O HTML do formulário.
     */
    function getRegiaoFormHTML(nome = '') {
        // Escapa o valor do nome para evitar problemas com aspas no atributo value
        const escapedNome = nome.replace(/"/g, '&quot;');
        return `
            <form id="regiao-form" class="modal-form" novalidate>
                <div class="modal-form__grid">
                    <div class="modal-form__input-group modal-form__input-group--full">
                        <label for="nome">Nome da Região</label>
                        <input type="text" id="nome" name="nome" class="modal-form__input" value="${escapedNome}" required>
                        <div class="modal-form__error-message" data-for="nome"></div>
                    </div>
                </div>
                <div class="modal-form__actions">
                    <button type="button" class="modal-form__button modal-form__button--cancel">Cancelar</button>
                    <button type="submit" class="modal-form__button modal-form__button--confirm">Guardar</button>
                </div>
            </form>
        `;
    }

    // Regras de validação para o formulário do modal
    const validationRules = {
        nome: [{ type: 'required', message: 'O nome da região é obrigatório.' }, { type: 'maxLength', param: 100, message: 'Máximo de 100 caracteres.' }]
    };

    /**
     * Abre e configura o modal para adicionar ou editar uma região.
     * @param {object | null} regiao - O objeto da região para editar ({_id, nome}), ou null para adicionar.
     */
    function handleOpenModal(regiao = null) {
        const isEdit = regiao !== null;
        const title = isEdit ? 'Editar Região' : 'Adicionar Região';
        const nomeAtual = isEdit ? regiao.nome : '';

        // Mostra o modal. hideModal é o callback padrão para fechar/cancelar.
        showModal(title, getRegiaoFormHTML(nomeAtual), null, hideModal);

        // --- Gestão de Listeners Específica do Modal ---
        const modalListenerManager = createListenerManager();
        const form = document.getElementById('regiao-form');
        const cancelButton = form?.querySelector('.modal-form__button--cancel');
        const submitButton = form?.querySelector('.modal-form__button--confirm');
        const modalElement = document.getElementById('app-modal'); // ID definido em Modal.js
        const closeButtonX = modalElement?.querySelector('.modal__close-btn'); // Definido em Modal.js

        // Verifica se os elementos do modal foram encontrados
        if (!form || !cancelButton || !submitButton || !modalElement || !closeButtonX) {
            console.error("[RegioesPage] Elementos do modal não encontrados após showModal.");
            hideModal(); // Tenta fechar o modal
            return;
        }

        // Handler para o submit do formulário do modal
        const handleModalSubmit = async (e) => {
             e.preventDefault();
             const validation = validateForm(form, validationRules);

             if (!validation.isValid) {
                 showToast('Formulário inválido. Verifique o nome.', 'error');
                 const firstError = form.querySelector('.input-error');
                 if (firstError) firstError.focus();
                 return;
             }

             const nomeInput = form.querySelector('#nome');
             const nome = nomeInput.value;

             // Se for edição e o nome não mudou, apenas fecha o modal
             if (isEdit && nome === nomeAtual) {
                 hideModal();
                 modalListenerManager.removeAll(); // Limpa listeners do modal
                 return;
             }

             // Desabilita botão e mostra feedback
             submitButton.disabled = true;
             submitButton.textContent = 'A guardar...';

             try {
                 if (isEdit) {
                     // Passa o _id da região para a função de update
                     await updateRegiao(regiao._id, { nome });
                     showToast('Região atualizada com sucesso!', 'success');
                 } else {
                     await createRegiao({ nome });
                     showToast('Região criada com sucesso!', 'success');
                 }
                 
                 // <<< ALTERADO: Limpa o cache antes de recarregar >>>
                 clearRegioesCache();
                 
                 hideModal();
                 modalListenerManager.removeAll(); // Limpa listeners do modal
                 loadRegioes(); // Recarrega a lista da página principal (agora vai buscar à API)
             } catch (error) {
                 showToast(error.message || 'Erro ao guardar região.', 'error');
                 // Reabilita botão apenas no erro
                 submitButton.disabled = false;
                 submitButton.textContent = 'Guardar';
             }
        };
        // Adiciona listener de submit ao formulário do modal
        modalListenerManager.add(form, 'submit', handleModalSubmit);

        // Handler unificado para fechar/cancelar o modal e limpar listeners
        const handleModalClose = () => {
             console.log("[RegioesPage] Modal closed/cancelled. Cleaning up modal listeners.");
             hideModal(); // Garante que o modal seja fechado
             modalListenerManager.removeAll(); // Limpa todos os listeners deste modal
        };
        // Adiciona listeners para Cancelar, clique fora e botão X
        modalListenerManager.add(cancelButton, 'click', handleModalClose);
        modalListenerManager.add(modalElement, 'click', (e) => {
             // Fecha só se clicar DIRETAMENTE no fundo (modalElement)
             if (e.target === modalElement) handleModalClose();
        });
        modalListenerManager.add(closeButtonX, 'click', handleModalClose);
    }

    /**
     * Abre confirmação e apaga a região se confirmado.
     * @param {string} id - _id da região a apagar.
     * @param {string} nome - Nome da região (para confirmação).
     */
    async function handleDeleteRegiao(id, nome) {
        showConfirmationModal(`Tem a certeza de que deseja apagar a região "${nome}"?`, async () => {
            try {
                await deleteRegiao(id);
                
                // <<< ALTERADO: Limpa o cache antes de recarregar >>>
                clearRegioesCache();
                
                showToast('Região apagada com sucesso!', 'success');
                loadRegioes(); // Recarrega a lista (agora vai buscar à API)
            } catch (error) {
                showToast(error.message || 'Erro ao apagar região.', 'error');
            }
        });
    }


    // --- Configuração dos Eventos da Página Principal ---

    // Handler para clique no botão "Adicionar Região"
    const handleAddClick = () => handleOpenModal(null);
    listenerManager.add(addRegiaoButton, 'click', handleAddClick);

    // Handler para cliques na tabela (delegação de eventos)
    const handleTableClick = (e) => {
        const editButton = e.target.closest('.regioes-page__action-button--edit');
        const deleteButton = e.target.closest('.regioes-page__action-button--delete');
        const row = e.target.closest('tr'); // Encontra a linha clicada

        if (!row) return; // Sai se não clicou numa linha
        // <<< CORREÇÃO: Lê o _id do dataset >>>
        const regiaoId = row.dataset.regiaoId; // Este agora contém o _id
        const regiaoNome = row.dataset.regiaoNome;
        if (!regiaoId) return; // Sai se a linha não tiver ID

        if (editButton) {
            // Verifica se encontrou a linha e os dados antes de prosseguir
            if (regiaoNome !== undefined) { // Verifica se nome existe (pode ser string vazia)
                const regiao = {
                    _id: regiaoId, // Passa _id para o modal
                    nome: regiaoNome
                };
                handleOpenModal(regiao); // Abre modal (que gere os seus próprios listeners)
            } else {
                 console.warn("[RegioesPage] Não foi possível encontrar dados da região na linha clicada para edição.");
            }
        }

        if (deleteButton) {
            // Verifica se encontrou a linha e os dados antes de prosseguir
            if (regiaoNome !== undefined) {
                handleDeleteRegiao(regiaoId, regiaoNome); // Passa _id para a função delete
            } else {
                 console.warn("[RegioesPage] Não foi possível encontrar dados da região na linha clicada para exclusão.");
            }
        }
    };
    // Adiciona listener de delegação usando o gestor principal da página
    listenerManager.add(tableBody, 'click', handleTableClick);

    // --- Inicialização da Página ---
    loadRegioes(); // Carrega os dados iniciais

    // Retorna a função de limpeza do gestor principal da página
    return () => {
        console.log("[RegioesPage] Cleaning up page listeners...");
        listenerManager.removeAll();
        // Os listeners dos modais são limpos quando eles fecham
    };
}