// pages/PlacaFormPage/PlacaFormPage.js
import { navigate } from '../../router.js';
import { fetchRegioes, fetchPlacaById, addPlaca, updatePlaca } from '../../services/api.js';
import { showToast } from '../../utils/ui.js';
// Importa getImageUrl
import { getImageUrl } from '../../utils/helpers.js';
import Spinner from '../../components/Spinner/Spinner.js';
// Importa a função de validação
import { validateForm } from '../../utils/validator.js';
// Importa o gestor de listeners
import { createListenerManager } from '../../utils/events.js';

// Função que retorna o HTML (com name="numero_placa" adicionado)
export default function PlacaFormPage() {
    return `
        <div class="placa-form-page">
            <form id="placa-form" novalidate>
                <div class="placa-form-page__grid">
                    <div class="placa-form-page__input-group placa-form-page__input-group--full">
                        <label for="numero_placa" class="placa-form-page__label">Número da Placa</label>
                        {/* Adicionado 'name' que faltava */}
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
                         {/* Mantido name="regiao_id", ajustaremos no FormData */}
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

    // Referências aos elementos
    const cancelButton = document.getElementById('cancel-button');
    const regiaoSelect = document.getElementById('regiao_id');
    const imageInput = document.getElementById('imagem');
    const imagePreview = document.getElementById('image-preview');
    const imagePreviewText = document.getElementById('image-preview-text');
    const removeImageButton = document.getElementById('remove-image-button');

    // Verifica elementos essenciais
    if (!form || !cancelButton || !regiaoSelect || !imageInput || !imagePreview || !imagePreviewText || !removeImageButton) {
        console.error("[PlacaFormPage] Elementos essenciais do formulário não encontrados.");
        return () => { console.log("[PlacaFormPage] Cleanup skipped (elements not found)."); };
    }

    let imageRemoved = false;

    // Regras de validação
    const validationRules = {
        numero_placa: [{ type: 'required' }, { type: 'maxLength', param: 50 }],
        regiao_id: [{ type: 'required', message: 'Por favor, selecione uma região.' }], // Valida o select original
        nomeDaRua: [{ type: 'optional' }, { type: 'maxLength', param: 255 }],
        coordenadas: [{ type: 'optional' }, { type: 'coords', message: 'Formato inválido (ex: -3.12, -38.45)' }],
        tamanho: [{ type: 'optional' }, { type: 'maxLength', param: 50 }],
    };

    /** Atualiza a pré-visualização da imagem */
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
            const regioes = await fetchRegioes();
            const currentValue = regiaoSelect.value;
            regiaoSelect.innerHTML = '<option value="">Selecione uma região...</option>'; // Limpa e adiciona padrão
            regioes.forEach(regiao => {
                // <<< CORREÇÃO AQUI: Usar _id para o valor da opção >>>
                regiaoSelect.innerHTML += `<option value="${regiao._id}">${regiao.nome}</option>`;
            });
            // Restaura valor selecionado anteriormente, se ainda existir na lista
             if (currentValue && regioes.some(r => String(r._id) === currentValue)) {
                 regiaoSelect.value = currentValue;
             } else {
                  regiaoSelect.value = ""; // Garante que "Selecione..." fique visível
             }
        } catch (error) {
            showToast('Erro ao carregar regiões.', 'error');
            regiaoSelect.innerHTML = '<option value="">Erro ao carregar</option>';
        }
    }

    /** Preenche o formulário com dados da placa (modo edição) */
    async function populateForm() {
        if (!isEditMode) return;
        const pageContainer = document.querySelector('.placa-form-page');
        if (pageContainer) pageContainer.style.opacity = '0.7';

        try {
            const placa = await fetchPlacaById(params.id); // API retorna dados com _id e regiao_id
            form.querySelector('#numero_placa').value = placa.numero_placa || '';
            form.querySelector('#nomeDaRua').value = placa.nomeDaRua || '';
            form.querySelector('#coordenadas').value = placa.coordenadas || '';
            form.querySelector('#tamanho').value = placa.tamanho || '';
            regiaoSelect.value = placa.regiao_id || ''; // Preenche select com o ID (_id)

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

    // --- Handlers de Eventos ---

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
                 populateForm(); // Repopula para restaurar
             } else {
                 updateImagePreview(null); // Limpa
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

        // Reforça validação da região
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

        // Lógica para remoção da imagem
        const currentImageFile = formData.get('imagem');
        if (isEditMode && imageRemoved && (!currentImageFile || !currentImageFile.name)) {
            formData.delete('imagem');
            formData.append('imagem', '');
        } else if (!currentImageFile || !currentImageFile.name) {
            formData.delete('imagem');
        }

        // --- Ajuste para MongoDB ---
        const regiaoIdValue = formData.get('regiao_id');
        if (regiaoIdValue) {
            formData.set('regiao', regiaoIdValue); // Adiciona/sobrescreve com a chave 'regiao'
        }
        formData.delete('regiao_id'); // Remove a chave original
        // -------------------------

        try {
            if (isEditMode) {
                await updatePlaca(params.id, formData); // Passa ID (_id) e FormData
                showToast('Placa atualizada com sucesso!', 'success');
            } else {
                await addPlaca(formData); // Passa FormData
                showToast('Placa adicionada com sucesso!', 'success');
            }
            navigate('/placas'); // Navega de volta para a lista

        } catch (error) {
            showToast(error.message || 'Erro ao guardar a placa.', 'error');
            if (submitButton) { // Reabilita o botão no erro
                 submitButton.disabled = false;
                 submitButton.textContent = 'Guardar';
            }
        }
    };
    listenerManager.add(form, 'submit', handleFormSubmit);

    // --- Inicialização da Página ---
    const pageContainer = document.querySelector('.placa-form-page');
    if (pageContainer) pageContainer.style.opacity = '0.5';

    await loadRegioes(); // Espera regiões primeiro
    if (isEditMode) {
        await populateForm(); // Espera dados da placa depois
    }

    if (pageContainer) pageContainer.style.opacity = '1';


    // Retorna a função de limpeza
    return () => {
        console.log(`[PlacaFormPage] Cleaning up listeners...`);
        listenerManager.removeAll();
    };
}