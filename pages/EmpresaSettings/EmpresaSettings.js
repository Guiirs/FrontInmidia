// pages/EmpresaSettings/EmpresaSettings.js
import { fetchEmpresaData, regenerateApiKey } from '../../services/api.js';
import { showToast, showApiKeyModal } from '../../utils/ui.js';
import { showModal, hideModal } from '../../components/Modal/Modal.js';
// <<< NOVO: Importa o gestor de listeners
import { createListenerManager } from '../../utils/events.js';

// A função que retorna o HTML (com o novo botão)
export default function EmpresaSettingsPage() {
    return `
        <div class="empresa-settings-page">
            <div class="empresa-settings-page__card">
                <div class="empresa-settings-page__card-header">
                    <i class="fas fa-building empresa-settings-page__card-icon"></i>
                    <h3 class="empresa-settings-page__card-title">Detalhes da Empresa</h3>
                </div>
                <div class="empresa-settings-page__info-group">
                    <span class="empresa-settings-page__info-label">Nome da Empresa</span>
                    <p id="empresa-nome" class="empresa-settings-page__info-value">A carregar...</p>
                </div>
            </div>

            <div class="empresa-settings-page__card">
                <div class="empresa-settings-page__card-header">
                    <i class="fas fa-key empresa-settings-page__card-icon"></i>
                    <h3 class="empresa-settings-page__card-title">Chave de API</h3>
                </div>
                <div class="empresa-settings-page__info-group">
                    <span class="empresa-settings-page__info-label">Prefixo da Chave de API (Segredo oculto)</span>
                    <p id="empresa-api-key" class="empresa-settings-page__info-value">A carregar...</p>
                </div>
                <div class="empresa-settings-page__actions">
                    <button id="regenerate-api-key-button" class="empresa-settings-page__button--regenerate">
                        <i class="fas fa-sync-alt"></i> Regenerar Chave de API
                    </button>
                </div>
            </div>

            <div class="empresa-settings-page__card">
                <div class="empresa-settings-page__card-header">
                    <i class="fas fa-credit-card empresa-settings-page__card-icon"></i>
                    <h3 class="empresa-settings-page__card-title">Assinatura</h3>
                </div>
                <div class="empresa-settings-page__info-group">
                    <span class="empresa-settings-page__info-label">Status da sua assinatura</span>
                    <div id="empresa-status-wrapper">
                        <span class="empresa-settings-page__status">A carregar...</span>
                    </div>
                </div>
            </div>
        </div>
    `;
}

/**
 * Configura a lógica da página de Configurações da Empresa.
 * @returns {() => void} - A função de cleanup.
 */
export async function setupEmpresaSettingsPage() {
    // <<< NOVO: Cria uma instância do gestor para a página
    const listenerManager = createListenerManager();
    // Referências aos elementos da página
    const nomeEmpresaEl = document.getElementById('empresa-nome');
    const apiKeyEl = document.getElementById('empresa-api-key');
    const statusWrapperEl = document.getElementById('empresa-status-wrapper');
    const regenerateButton = document.getElementById('regenerate-api-key-button');

    // Verifica se os elementos principais existem
    if (!nomeEmpresaEl || !apiKeyEl || !statusWrapperEl || !regenerateButton) {
        console.error("[EmpresaSettingsPage] Elementos essenciais da página não encontrados.");
        return () => { console.log("[EmpresaSettingsPage] Cleanup skipped (elements not found)."); }; // Cleanup vazio
    }

    /**
     * Carrega os dados da empresa da API e atualiza a interface.
     */
    async function loadEmpresaData() {
        // Mostra feedback de carregamento (opcional, pode usar spinners se preferir)
        nomeEmpresaEl.textContent = 'A carregar...';
        apiKeyEl.textContent = 'A carregar...';
        statusWrapperEl.innerHTML = `<span class="empresa-settings-page__status">A carregar...</span>`;
        try {
            const empresaData = await fetchEmpresaData();

            nomeEmpresaEl.textContent = empresaData.nome || 'N/A';
            // Mostra o prefixo da chave
            apiKeyEl.textContent = empresaData.api_key_prefix
                ? `${empresaData.api_key_prefix}_******************`
                : 'N/A (Chave não gerada)';
             apiKeyEl.title = "A chave secreta completa só é exibida no momento do registo ou regeneração.";

            // Atualiza o status da assinatura com classe CSS apropriada
            const status = empresaData.status_assinatura;
            const statusText = status === 'active' ? 'Ativa' : 'Inativa';
            const statusClass = status === 'active'
                ? 'empresa-settings-page__status--active'
                : 'empresa-settings-page__status--inactive';
            statusWrapperEl.innerHTML = `<span class="empresa-settings-page__status ${statusClass}">${statusText}</span>`;

        } catch (error) {
            showToast(error.message || 'Erro ao carregar os dados da empresa.', 'error');
            nomeEmpresaEl.textContent = 'Erro ao carregar';
            apiKeyEl.textContent = 'Erro ao carregar';
            statusWrapperEl.innerHTML = `<span class="empresa-settings-page__status empresa-settings-page__status--inactive">Erro</span>`;
        }
    }

    /**
     * Mostra o modal para confirmação de senha antes de regenerar a API Key.
     */
    function showPasswordConfirmationModal() {
        const modalContentHTML = `
            <form id="password-confirm-form" class="modal-form" novalidate>
                <p>Por segurança, por favor, insira a sua senha atual para confirmar a regeneração da API Key. A chave antiga deixará de funcionar imediatamente.</p>
                <div class="modal-form__input-group modal-form__input-group--full">
                    <label for="password_confirm">Sua Senha Atual</label>
                    <input type="password" id="password_confirm" name="password_confirm" class="modal-form__input" required autocomplete="current-password">
                    <div class="modal-form__error-message" data-for="password_confirm"></div>
                </div>
                <div class="modal-form__actions">
                    <button type="button" class="modal-form__button modal-form__button--cancel">Cancelar</button>
                    <button type="submit" class="modal-form__button modal-form__button--confirm">Confirmar e Regenerar</button>
                </div>
            </form>
        `;

        showModal('Confirmar Regeneração de API Key', modalContentHTML, null, hideModal);

        // --- Gestão de Listeners Específica do Modal ---
        const modalListenerManager = createListenerManager();
        const passwordForm = document.getElementById('password-confirm-form');
        const cancelButton = passwordForm?.querySelector('.modal-form__button--cancel');
        const submitButton = passwordForm?.querySelector('.modal-form__button--confirm');
        const modalElement = document.getElementById('app-modal');
        const closeButtonX = modalElement?.querySelector('.modal__close-btn');

        if (!passwordForm || !cancelButton || !submitButton || !modalElement || !closeButtonX) {
             console.error("[EmpresaSettingsPage] Elementos do modal de confirmação de senha não encontrados.");
             hideModal(); // Tenta fechar
             return;
        }

        // Handler para o submit do formulário de senha
        const handlePasswordConfirmSubmit = async (e) => {
            e.preventDefault();
            const passwordInput = passwordForm.querySelector('#password_confirm');
            const password = passwordInput.value;
            const errorEl = passwordForm.querySelector('[data-for="password_confirm"]');

            // Limpa erro e valida
            if (errorEl) errorEl.textContent = '';
            passwordInput.classList.remove('input-error');
            if (!password) {
                if (errorEl) errorEl.textContent = 'A senha é obrigatória.';
                passwordInput.classList.add('input-error');
                passwordInput.focus();
                return;
            }

            // Desabilita botão
            submitButton.disabled = true;
            submitButton.textContent = 'A regenerar...';

            try {
                // Chama a API para regenerar a chave, passando a senha
                const response = await regenerateApiKey(password);

                // Fecha o modal de senha e limpa seus listeners
                hideModal();
                modalListenerManager.removeAll();

                // Mostra a *nova* chave no modal customizado (showApiKeyModal)
                // Assumindo que a API retorna { fullApiKey, newApiKeyPrefix }
                if (response && response.fullApiKey && response.newApiKeyPrefix) {
                    showApiKeyModal(response.fullApiKey); // Este modal não precisa de cleanup aqui

                    // Atualiza o prefixo exibido na página
                    apiKeyEl.textContent = `${response.newApiKeyPrefix}_******************`;
                    showToast('API Key regenerada com sucesso! Guarde-a bem.', 'success');
                } else {
                     throw new Error("Resposta inesperada ao regenerar a chave.");
                }

            } catch (error) {
                // Exibe erro (ex: senha incorreta vinda da API) no modal
                if (errorEl) errorEl.textContent = error.message || 'Erro ao regenerar a chave.';
                passwordInput.classList.add('input-error');
                // Reabilita o botão no erro
                submitButton.disabled = false;
                submitButton.textContent = 'Confirmar e Regenerar';
            }
        };
        // Adiciona listener de submit ao formulário do modal
        modalListenerManager.add(passwordForm, 'submit', handlePasswordConfirmSubmit);

        // Handler unificado para fechar/cancelar o modal e limpar listeners
        const handleModalClose = () => {
            console.log("[EmpresaSettingsPage] Password modal closed/cancelled.");
            hideModal();
            modalListenerManager.removeAll();
        };
        // Adiciona listeners para Cancelar, clique fora e botão X
        modalListenerManager.add(cancelButton, 'click', handleModalClose);
        modalListenerManager.add(modalElement, 'click', (e) => { if (e.target === modalElement) handleModalClose(); });
        modalListenerManager.add(closeButtonX, 'click', handleModalClose);
    }


    // --- Configuração dos Eventos da Página Principal ---

    // Handler para clique no botão "Regenerar Chave de API"
    const handleRegenerateClick = () => {
        showPasswordConfirmationModal(); // Abre o modal (que gere seus próprios listeners)
    };
    // <<< NOVO: Adiciona listener usando o gestor principal da página
    listenerManager.add(regenerateButton, 'click', handleRegenerateClick);


    // --- Inicialização da Página ---
    loadEmpresaData(); // Carrega os dados iniciais


    // <<< NOVO: Retorna a função de limpeza do gestor principal da página
    return () => {
        console.log("[EmpresaSettingsPage] Cleaning up page listeners...");
        listenerManager.removeAll();
        // Os listeners dos modais são limpos quando eles fecham
    };
}