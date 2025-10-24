// InMidia/frontend/components/Modal/Modal.js

export function showModal(title, contentHTML, onConfirm, onCancel) {
    hideModal();

    const modalHTML = `
        <div class="modal" id="app-modal">
            <div class="modal__content">
                <div class="modal__header">
                    <h3 class="modal__title">${title}</h3>
                    <button class="modal__close-btn">&times;</button>
                </div>
                <div class="modal__body">
                    ${contentHTML}
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHTML);

    setTimeout(() => {
        document.getElementById('app-modal').classList.add('modal--visible');
    }, 10);

    const modal = document.getElementById('app-modal');
    const closeButton = modal.querySelector('.modal__close-btn');
    const confirmButton = modal.querySelector('.modal-form__button--confirm');
    const cancelButton = modal.querySelector('.modal-form__button--cancel');

    const closeModal = () => {
        if (onCancel) onCancel();
        hideModal();
    };

    closeButton.addEventListener('click', closeModal);
    if (cancelButton) cancelButton.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });

    if (confirmButton && onConfirm) {
        confirmButton.addEventListener('click', () => {
            onConfirm();
            // Não fechamos o modal aqui, a função onConfirm é responsável por isso
        });
    }
}

export function hideModal() {
    const modal = document.getElementById('app-modal');
    if (modal) {
        modal.classList.remove('modal--visible');
        setTimeout(() => modal.remove(), 300);
    }
}