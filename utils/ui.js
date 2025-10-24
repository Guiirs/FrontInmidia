// InMidia/frontend/utils/ui.js

/**
 * Mostra uma notificação toast no canto do ecrã.
 * @param {string} message - A mensagem a ser exibida.
 * @param {string} type - O tipo de toast ('success', 'error', 'info').
 */
export function showToast(message, type = 'info') {
    // Remove qualquer toast existente para evitar sobreposição
    const existingToast = document.querySelector('.toast-notification');
    if (existingToast) {
        existingToast.remove();
    }

    const toast = document.createElement('div');
    toast.className = `toast-notification toast--${type}`;
    
    let iconClass = 'fas fa-info-circle';
    if (type === 'success') iconClass = 'fas fa-check-circle';
    if (type === 'error') iconClass = 'fas fa-exclamation-circle';

    toast.innerHTML = `
        <i class="${iconClass}"></i>
        <span>${message}</span>
    `;

    document.body.appendChild(toast);

    // Faz o toast aparecer
    setTimeout(() => {
        toast.classList.add('toast--visible');
    }, 10); // Pequeno atraso para a transição CSS funcionar

    // Faz o toast desaparecer após 5 segundos
    setTimeout(() => {
        toast.classList.remove('toast--visible');
        // Remove o elemento do DOM após a transição
        setTimeout(() => {
            // Verifica se o toast ainda existe antes de remover (segurança)
            if (toast.parentElement) {
                 toast.remove();
            }
        }, 500); // Tempo da transição de fade-out
    }, 5000);
}

/**
 * Mostra um modal de confirmação.
 * @param {string} message - A pergunta de confirmação.
 * @param {function} onConfirm - A função a ser executada se o utilizador confirmar.
 */
export function showConfirmationModal(message, onConfirm) {
    // Remove qualquer modal de confirmação existente
    const existingModal = document.querySelector('.confirmation-modal');
    if (existingModal) {
        existingModal.remove();
    }

    const modalHTML = `
        <div class="confirmation-modal">
            <div class="confirmation-modal__content">
                <p class="confirmation-modal__message">${message}</p>
                <div class="confirmation-modal__actions">
                    <button class="confirmation-modal__button confirmation-modal__button--cancel">Cancelar</button>
                    <button class="confirmation-modal__button confirmation-modal__button--confirm">Confirmar</button>
                </div>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHTML);

    const modal = document.querySelector('.confirmation-modal');
    const confirmButton = modal.querySelector('.confirmation-modal__button--confirm');
    const cancelButton = modal.querySelector('.confirmation-modal__button--cancel');
    const closeModal = () => modal.remove();

    confirmButton.addEventListener('click', () => {
        onConfirm();
        closeModal();
    });

    cancelButton.addEventListener('click', closeModal);
}

/**
 * Mostra um modal para exibir a API Key gerada.
 * @param {string} apiKey - A chave de API a ser exibida.
 * @param {function} [onClose] - (Opcional) Função a ser chamada quando o modal for fechado.
 */
export function showApiKeyModal(apiKey, onClose) {
    // Remove qualquer modal de API Key existente
    const existingModal = document.querySelector('.apikey-modal');
    if (existingModal) {
        existingModal.remove();
    }

    const modalHTML = `
        <div class="apikey-modal">
            <div class="apikey-modal__content">
                <i class="fas fa-key apikey-modal__icon"></i>
                <h3 class="apikey-modal__title">API Key Gerada com Sucesso!</h3>
                <p class="apikey-modal__message">
                    Guarde esta chave num local seguro. 
                    <strong>Esta é a única vez que ela será exibida.</strong>
                </p>
                <div class="apikey-modal__key-wrapper">
                    <input type="text" id="api-key-display" class="apikey-modal__key-input" value="${apiKey}" readonly>
                    <button id="copy-api-key-btn" class="apikey-modal__copy-btn" title="Copiar">
                        <i class="fas fa-copy"></i>
                    </button>
                </div>
                <button id="close-api-key-btn" class="apikey-modal__close-btn">Percebi, fechar</button>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHTML);

    const modal = document.querySelector('.apikey-modal');
    const copyButton = document.getElementById('copy-api-key-btn');
    const closeButton = document.getElementById('close-api-key-btn');
    const keyInput = document.getElementById('api-key-display');

    const closeModal = () => {
        modal.remove();
        if (onClose) {
            onClose(); // Executa o callback (ex: navegar para o login)
        }
    };

    copyButton.addEventListener('click', () => {
        keyInput.select(); // Seleciona o texto no input
        try {
            // Tenta usar a API de Clipboard moderna
            navigator.clipboard.writeText(apiKey).then(() => {
                 showToast('API Key copiada para a área de transferência!', 'success');
            }, () => {
                 // Fallback para 'execCommand' (obsoleto, mas seguro)
                 document.execCommand('copy');
                 showToast('API Key copiada!', 'success');
            });
        } catch (err) {
            showToast('Falha ao copiar a chave.', 'error');
            console.error('Falha ao copiar API Key: ', err);
        }
    });

    closeButton.addEventListener('click', closeModal);
}