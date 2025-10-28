// pages/PlacaFormPage/PlacaFormPage.js
import { navigate } from '../../router.js';
// <<< ALTERADO: fetchRegioes removido >>>
import { fetchPlacaById, addPlaca, updatePlaca } from '../../services/api.js';
import { showToast } from '../../utils/ui.js';
import { getImageUrl } from '../../utils/helpers.js';
import Spinner from '../../components/Spinner/Spinner.js';
import { validateForm } from '../../utils/validator.js';
import { createListenerManager } from '../../utils/events.js';
// <<< NOVO: Importa do state.js >>>
import { getRegioes } from '../../state/state.js';

// Função que retorna o HTML (inalterada)
export default function PlacaFormPage() {
    return `
        <div class="placa-form-page">
            <form id="placa-form" novalidate>
                <div class="placa-form-page__grid">
                    <div class="placa-form-page__input-group placa-form-page__input-group--full">
                        <label for="numero_placa" class="placa-form-page__label">Número da Placa</label>
                        <input type="text" id="numero_placa" name="numero_placa" class="placa-form-page__input" required>
                        <div class="modal-form__error-message" data-for="numero_placa"></div>
                    </div>
                    <div class="placa-form-page__input-group">
                        <label for="nomeDaRua" class="placa-form-page__label">Nome da Rua</label>
                        <input type="text" id="nomeDaRua" name="nomeDaRua" class="placa-form-page__input">
                         <div class="modal-form__error-message" data-for="nomeDaRua"></div>
                    </div>
                    <div class="placa-form-page__input-group">
                        <label for="coordenadas" class="placa-form-page__label">Coordenadas (lat,lng)</label>
                        <input type="text" id="coordenadas" name="coordenadas" class="placa-form-page__input" placeholder="-3.123, -38.456">
                         <div class="modal-form__error-message" data-for="coordenadas"></div>
                    </div>
                    <div class="placa-form-page__input-group">
                        <label for="tamanho" class="placa-form-page__label">Tamanho (ex: 9x3)</label>
                        <input type="text" id="tamanho" name="tamanho" class="placa-form-page__input">
                         <div class="modal-form__error-message" data-for="tamanho"></div>
                    </div>
                    <div class="placa-form-page__input-group">
                        <label for="regiao_id" class="placa-form-page__label">Região</label>
                        <select id="regiao_id" name="regiao_id" class="placa-form-page__select" required>
                            <option value="">A carregar regiões...</option>
                        </select>
                         <div class="modal-form__error-message" data-for="regiao_id"></div>
                    </div>
                    <div class="placa-form-page__input-group placa-form-page__input-group--full">
                        <label for="imagem" class="placa-form-page__label">Imagem da Placa (Opcional)</label>
                        <input type="file" id="imagem" name="imagem" class="placa-form-page__input" accept="image/*">
                        <div class="placa-form-page__image-preview-container">
                            <img id="image-preview" class="placa-form-page__image-preview placa-form-page__image-preview--hidden" alt="Pré-visualização da imagem">
                            <span id="image-preview-text">Nenhuma imagem selecionada</span>
                            <button type="button" id="remove-image-button" class="placa-form-page__remove-image-button placa-form-page__remove-image-button--hidden">
                                <i class="fas fa-trash"></i> Remover Imagem
                            </button>
                        </div>
                         <div class="modal-form__error-message" data-for="imagem"></div>
                    </div>
                </div>
                <div class="placa-form-page__actions">
                    <button type="button" id="cancel-button" class="placa-form-page__button placa-form-page__button--cancel">Cancelar</button>
                    <button type="submit" class="placa-form-page__button placa-form-page__button--confirm">Guardar</button>
                </div>
            </form>
        </div>
    `;
}

/**
 * Configura a lógica da página de formulário de Placa (Adicionar/Editar).
 * @param {object} params - Parâmetros da rota (ex: { id: '...' } para edição).
 * @returns {() => void} - A função de cleanup.
 */
export async function setupPlacaFormPage(params) {
    const listenerManager = createListenerManager();
    const isEditMode = params && params.id;
    const form = document.getElementById('placa-form');

    // ... (referências de elementos inalteradas) ...
    const cancelButton = document.getElementById('cancel-button');
    const regiaoSelect = document.getElementById('regiao_id');
    const imageInput = document.getElementById('imagem');
    const imagePreview = document.getElementById('image-preview');
    const imagePreviewText = document.getElementById('image-preview-text');
    const removeImageButton = document.getElementById('remove-image-button');

    if (!form || !cancelButton || !regiaoSelect || !imageInput || !imagePreview || !imagePreviewText || !removeImageButton) {
        console.error("[PlacaFormPage] Elementos essenciais do formulário não encontrados.");
        return () => { console.log("[PlacaFormPage] Cleanup skipped (elements not found)."); };
    }

    let imageRemoved = false;

    // Regras de validação (inalteradas)
    const validationRules = {
        numero_placa: [{ type: 'required' }, { type: 'maxLength', param: 50 }],
        regiao_id: [{ type: 'required', message: 'Por favor, selecione uma região.' }],
        nomeDaRua: [{ type: 'optional' }, { type: 'maxLength', param: 255 }],
        coordenadas: [{ type: 'optional' }, { type: 'coords', message: 'Formato inválido (ex: -3.12, -38.45)' }],
        tamanho: [{ type: 'optional' }, { type: 'maxLength', param: 50 }],
    };

    /** Atualiza a pré-visualização da imagem (função inalterada) */
    function updateImagePreview(src) {
        if (src && src !== '#') {
            imagePreview.src = src;
            imagePreview.classList.remove('placa-form-page__image-preview--hidden');
            imagePreviewText.style.display = 'none';
            removeImageButton.classList.remove('placa-form-page__remove-image-button--hidden');
        } else {
            imagePreview.src = '#';
            imagePreview.classList.add('placa-form-page__image-preview--hidden');
            imagePreviewText.style.display = 'block';
            removeImageButton.classList.add('placa-form-page__remove-image-button--hidden');
        }
    }

    /** Carrega as regiões da API e preenche o select */
    async function loadRegioes() {
         try {
            // <<< ALTERADO: Usa getRegioes() do state >>>
            const regioes = await getRegioes();
            const currentValue = regiaoSelect.value;
            regiaoSelect.innerHTML = '<option value="">Selecione uma região...</option>';
            regioes.forEach(regiao => {
                // <<< CORREÇÃO MANTIDA: Usar _id >>>
                regiaoSelect.innerHTML += `<option value="${regiao._id}">${regiao.nome}</option>`;
            });
             if (currentValue && regioes.some(r => String(r._id) === currentValue)) {
                 regiaoSelect.value = currentValue;
             } else {
                  regiaoSelect.value = "";
             }
        } catch (error) {
            showToast('Erro ao carregar regiões.', 'error');
            regiaoSelect.innerHTML = '<option value="">Erro ao carregar</option>';
        }
    }

    /** Preenche o formulário com dados da placa (modo edição) (função inalterada) */
    async function populateForm() {
        if (!isEditMode) return;
        const pageContainer = document.querySelector('.placa-form-page');
        if (pageContainer) pageContainer.style.opacity = '0.7';

        try {
            const placa = await fetchPlacaById(params.id);
            form.querySelector('#numero_placa').value = placa.numero_placa || '';
            form.querySelector('#nomeDaRua').value = placa.nomeDaRua || '';
            form.querySelector('#coordenadas').value = placa.coordenadas || '';
            form.querySelector('#tamanho').value = placa.tamanho || '';
            regiaoSelect.value = placa.regiao_id || '';

            const placeholderUrl = '/assets/img/placeholder.png';
            const imageUrl = getImageUrl(placa.imagem, '#');
            updateImagePreview(imageUrl);
            imageRemoved = false;

        } catch (error) {
            showToast(error.message || 'Erro ao carregar dados da placa.', 'error');
            navigate('/placas');
        } finally {
             if (pageContainer) pageContainer.style.opacity = '1';
        }
    }

    // --- Handlers de Eventos (funções inalteradas) ---

    const handleCancelClick = () => navigate('/placas');
    listenerManager.add(cancelButton, 'click', handleCancelClick);

    const handleImageInputChange = () => {
        const file = imageInput.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => updateImagePreview(e.target.result);
            reader.readAsDataURL(file);
             imageRemoved = false;
        } else {
             if (isEditMode) {
                 populateForm();
             } else {
                 updateImagePreview(null);
             }
             imageRemoved = false;
        }
    };
    listenerManager.add(imageInput, 'change', handleImageInputChange);

    const handleRemoveImageClick = () => {
        imageRemoved = true;
        updateImagePreview(null);
        imageInput.value = null;
        showToast('Imagem marcada para remoção. Guarde para confirmar.', 'info');
    };
    listenerManager.add(removeImageButton, 'click', handleRemoveImageClick);

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        const validationResult = validateForm(form, validationRules);

        // Validação da região (inalterada)
        const selectedRegiaoId = regiaoSelect.value;
        if (!selectedRegiaoId) {
            if (!validationResult.errors.regiao_id) {
                 const errorElement = form.querySelector('[data-for="regiao_id"]');
                 if (errorElement) errorElement.textContent = 'Por favor, selecione uma região.';
                 regiaoSelect.classList.add('input-error');
                 validationResult.isValid = false;
                 validationResult.errors.regiao_id = 'Por favor, selecione uma região.';
            }
        } else {
             const errorElement = form.querySelector('[data-for="regiao_id"]');
             if (errorElement) errorElement.textContent = '';
             regiaoSelect.classList.remove('input-error');
        }


        if (!validationResult.isValid) {
            showToast('Por favor, corrija os erros no formulário.', 'error');
            const firstErrorInput = form.querySelector('.input-error');
            if (firstErrorInput) firstErrorInput.focus();
            return;
        }

        const formData = new FormData(form);
        const submitButton = form.querySelector('.placa-form-page__button--confirm');
        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = 'A guardar...';
        }

        // Lógica de remoção de imagem (inalterada)
        const currentImageFile = formData.get('imagem');
        if (isEditMode && imageRemoved && (!currentImageFile || !currentImageFile.name)) {
            formData.delete('imagem');
            formData.append('imagem', '');
        } else if (!currentImageFile || !currentImageFile.name) {
            formData.delete('imagem');
        }

        // Ajuste para MongoDB (inalterado)
        const regiaoIdValue = formData.get('regiao_id');
        if (regiaoIdValue) {
            formData.set('regiao', regiaoIdValue);
        }
        formData.delete('regiao_id');

        try {
            if (isEditMode) {
                await updatePlaca(params.id, formData);
                showToast('Placa atualizada com sucesso!', 'success');
            } else {
                await addPlaca(formData);
                showToast('Placa adicionada com sucesso!', 'success');
            }
            // <<< NOTA: Não limpamos o cache de regiões aqui, pois esta página não altera regiões >>>
            navigate('/placas');

        } catch (error) {
            showToast(error.message || 'Erro ao guardar a placa.', 'error');
            if (submitButton) {
                 submitButton.disabled = false;
                 submitButton.textContent = 'Guardar';
            }
        }
    };
    listenerManager.add(form, 'submit', handleFormSubmit);

    // --- Inicialização da Página (inalterada) ---
    const pageContainer = document.querySelector('.placa-form-page');
    if (pageContainer) pageContainer.style.opacity = '0.5';

    await loadRegioes(); // Espera regiões primeiro (agora do cache)
    if (isEditMode) {
        await populateForm(); // Espera dados da placa depois
    }

    if (pageContainer) pageContainer.style.opacity = '1';


    // Retorna a função de limpeza (inalterada)
    return () => {
        console.log(`[PlacaFormPage] Cleaning up listeners...`);
        listenerManager.removeAll();
    };
}