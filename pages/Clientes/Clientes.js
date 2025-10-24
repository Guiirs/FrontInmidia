// pages/Clientes/Clientes.js
import { fetchClientes, createCliente, updateCliente, deleteCliente } from '../../services/api.js';
import { showToast, showConfirmationModal } from '../../utils/ui.js';
import { showModal, hideModal } from '../../components/Modal/Modal.js';
import { validateForm, validateCNPJ } from '../../utils/validator.js';
// <<< ALTERADO: Removida a importação de API_BASE_URL >>>
// import { API_BASE_URL } from '../../utils/config.js';
// <<< NOVO: Importa getImageUrl >>>
import { getImageUrl } from '../../utils/helpers.js';
import Spinner from '../../components/Spinner/Spinner.js';
// Importa o gestor de listeners (já estava presente)
import { createListenerManager } from '../../utils/events.js';

// HTML da Página (inalterado)
export default function ClientesPage() {
    return `
        <div class="clientes-page">
            <div class="clientes-page__controls">
                <button id="add-cliente-button" class="clientes-page__add-button">
                    <i class="fas fa-plus"></i> Adicionar Cliente
                </button>
            </div>
            <div class="clientes-page__table-wrapper">
                <table class="clientes-page__table">
                    <thead>
                        <tr>
                            <th>Logo</th>
                            <th>Nome do Cliente</th>
                            <th>CNPJ</th>
                            <th>Telefone</th>
                            <th>Ações</th>
                        </tr>
                    </thead>
                    <tbody id="clientes-table-body">
                        {/* Conteúdo será preenchido via JS */}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

// Lógica da Página (Refatorada)
export async function setupClientesPage() {
    // <<< NOVO: Cria gestor de listeners >>>
    const listenerManager = createListenerManager();
    const tableBody = document.getElementById('clientes-table-body');
    const addButton = document.getElementById('add-cliente-button');

    // Verifica elementos
    if (!tableBody || !addButton) {
        console.error("[ClientesPage] Elementos essenciais (tableBody ou addButton) não encontrados.");
        return () => {}; // Cleanup vazio
    }

    // Carregar e renderizar clientes
    async function loadClientes() {
        if (!tableBody) return;
        tableBody.innerHTML = `<tr><td colspan="5">${Spinner('A carregar clientes...')}</td></tr>`;
        try {
            const clientes = await fetchClientes();
            renderTable(clientes);
        } catch (error) {
            tableBody.innerHTML = `<tr><td colspan="5" class="text-center error-message">Erro ao carregar clientes.</td></tr>`;
            showToast(error.message, 'error');
        }
    }

    function renderTable(clientes) {
        if (!clientes || clientes.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="5" class="text-center">Nenhum cliente encontrado.</td></tr>`;
            return;
        }
        tableBody.innerHTML = clientes.map(cliente => {
            // <<< ALTERADO: Usa getImageUrl >>>
            const logoUrl = getImageUrl(cliente.logo_url, 'assets/img/placeholder_company.png'); // Usa helper
            return `
                <tr data-cliente-id="${cliente.id}">
                    <td class="clientes-page__logo-cell">
                        <img src="${logoUrl}" alt="Logo ${cliente.nome}" class="clientes-page__logo-img" onerror="this.onerror=null;this.src='assets/img/placeholder_company.png';">
                    </td>
                    <td>${cliente.nome}</td>
                    <td>${cliente.cnpj || 'N/A'}</td>
                    <td>${cliente.telefone || 'N/A'}</td>
                    <td class="clientes-page__actions">
                        <button class="clientes-page__action-button clientes-page__action-button--edit" title="Editar"><i class="fas fa-pencil-alt"></i></button>
                        <button class="clientes-page__action-button clientes-page__action-button--delete" title="Apagar"><i class="fas fa-trash"></i></button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    // Formulário (Adicionar/Editar)
    function getClienteFormHTML(cliente = null) {
        const clienteValido = cliente || {};
        // <<< ALTERADO: Usa getImageUrl >>>
        const logoUrl = getImageUrl(clienteValido.logo_url, null); // Usa helper com null como placeholder

        return `
            <form id="cliente-form" class="modal-form" novalidate>
                <div class="modal-form__grid">
                    <div class="modal-form__input-group modal-form__input-group--full">
                        <label for="nome">Nome da Empresa</label>
                        <input type="text" id="nome" name="nome" class="modal-form__input" value="${clienteValido.nome || ''}" required>
                        <div class="modal-form__error-message" data-for="nome"></div>
                    </div>
                    <div class="modal-form__input-group">
                        <label for="cnpj">CNPJ</label>
                        <input type="text" id="cnpj" name="cnpj" class="modal-form__input" value="${clienteValido.cnpj || ''}">
                        <div class="modal-form__error-message" data-for="cnpj"></div>
                    </div>
                    <div class="modal-form__input-group">
                        <label for="telefone">Telefone</label>
                        <input type="tel" id="telefone" name="telefone" class="modal-form__input" value="${clienteValido.telefone || ''}">
                        <div class="modal-form__error-message" data-for="telefone"></div>
                    </div>
                    <div class="modal-form__input-group modal-form__input-group--full">
                        <label for="logo">Logo do Cliente (Opcional)</label>
                        <input type="file" id="logo" name="logo" class="modal-form__input" accept="image/*">
                        <div class="placa-form-page__image-preview-container" style="height: 100px; margin-top: 10px;">
                            {/* Ajuste no src para lidar com null */}
                            <img id="logo-preview" class="placa-form-page__image-preview ${!logoUrl ? 'placa-form-page__image-preview--hidden' : ''}" src="${logoUrl || '#'}" alt="Pré-visualização">
                            <span id="logo-preview-text" style="${logoUrl ? 'display: none;' : ''}">Pré-visualização</span>
                        </div>
                    </div>
                </div>
                <div class="modal-form__actions">
                    <button type="button" class="modal-form__button modal-form__button--cancel">Cancelar</button>
                    <button type="submit" class="modal-form__button modal-form__button--confirm">Guardar</button>
                </div>
            </form>
        `;
    }

    // Regras de validação (inalteradas)
    const validationRules = {
        nome: [{ type: 'required' }],
        cnpj: [{ type: 'optional' }, { type: 'custom', validate: validateCNPJ, message: 'CNPJ inválido.' }],
        telefone: [{ type: 'optional' }]
    };

    // Lógica para abrir o modal (Adicionar ou Editar)
    function handleOpenModal(cliente = null) {
        const isEdit = cliente !== null;
        const title = isEdit ? 'Editar Cliente' : 'Adicionar Cliente';
        showModal(title, getClienteFormHTML(cliente), null, hideModal);

        // --- Gestão de Listeners Específica do Modal ---
        const modalListenerManager = createListenerManager();
        const form = document.getElementById('cliente-form');
        const logoInput = document.getElementById('logo');
        const logoPreview = document.getElementById('logo-preview');
        const logoPreviewText = document.getElementById('logo-preview-text');
        const cancelButton = form?.querySelector('.modal-form__button--cancel');
        const submitButton = form?.querySelector('.modal-form__button--confirm');
        const modalElement = document.getElementById('app-modal');
        const closeButtonX = modalElement?.querySelector('.modal__close-btn');

        if (!form || !cancelButton || !submitButton || !modalElement || !closeButtonX || !logoInput || !logoPreview || !logoPreviewText) {
            console.error("[ClientesPage] Elementos do modal não encontrados após showModal.");
            hideModal();
            return;
        }

        // Preview da imagem (Handler interno)
        const handleLogoPreview = () => {
            const file = logoInput.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    logoPreview.src = e.target.result;
                    logoPreview.classList.remove('placa-form-page__image-preview--hidden');
                    if(logoPreviewText) logoPreviewText.style.display = 'none';
                };
                reader.readAsDataURL(file);
            }
        };
        modalListenerManager.add(logoInput, 'change', handleLogoPreview);


        // Submit do formulário (Handler interno)
        const handleModalSubmit = async (e) => {
            e.preventDefault();
            const validation = validateForm(form, validationRules);
            if (!validation.isValid) {
                showToast('Formulário inválido.', 'error');
                 const firstError = form.querySelector('.input-error');
                 if (firstError) firstError.focus();
                return;
            }

            const formData = new FormData(form);

            submitButton.disabled = true;
            submitButton.textContent = 'A guardar...';

            try {
                if (isEdit) {
                    await updateCliente(cliente.id, formData);
                    showToast('Cliente atualizado com sucesso!', 'success');
                } else {
                    await createCliente(formData);
                    showToast('Cliente criado com sucesso!', 'success');
                }
                hideModal();
                modalListenerManager.removeAll(); // Limpa listeners do modal ANTES de recarregar
                loadClientes();
            } catch (error) {
                showToast(error.message, 'error');
                 // Reabilita botão apenas no erro
                 submitButton.disabled = false;
                 submitButton.textContent = 'Guardar';
            }
            // Não precisa finally aqui
        };
        modalListenerManager.add(form, 'submit', handleModalSubmit);

         // Handler unificado para fechar/cancelar o modal e limpar listeners
         const handleModalClose = () => {
             hideModal();
             modalListenerManager.removeAll();
         };
         modalListenerManager.add(cancelButton, 'click', handleModalClose);
         modalListenerManager.add(modalElement, 'click', (e) => { if (e.target === modalElement) handleModalClose(); });
         modalListenerManager.add(closeButtonX, 'click', handleModalClose);
    }

    // Listeners da página principal

    // Botão Adicionar
    const handleAddClick = () => handleOpenModal(null);
    listenerManager.add(addButton, 'click', handleAddClick);

    // Delegação de eventos na tabela
    const handleTableClick = async (e) => {
        const editButton = e.target.closest('.clientes-page__action-button--edit');
        const deleteButton = e.target.closest('.clientes-page__action-button--delete');
        const row = e.target.closest('tr'); // Encontra a linha clicada

        if (!row) return; // Sai se não clicou numa linha
        const id = row.dataset.clienteId;
        if (!id) return; // Sai se a linha não tiver ID

        if (editButton) {
            // Mostra spinner temporário enquanto busca dados para edição
            editButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
            editButton.disabled = true;
            try {
                // Busca os dados *mais recentes* do cliente antes de abrir o modal
                const clientes = await fetchClientes(); // Pode otimizar buscando só 1
                const cliente = clientes.find(c => String(c.id) === String(id)); // Compara como string por segurança
                if (cliente) {
                    handleOpenModal(cliente);
                } else {
                     showToast('Cliente não encontrado para edição.', 'error');
                }
            } catch (error) {
                showToast('Erro ao buscar dados do cliente para edição.', 'error');
            } finally {
                 // Restaura o botão mesmo se falhar
                 editButton.innerHTML = '<i class="fas fa-pencil-alt"></i>';
                 editButton.disabled = false;
            }
        }

        if (deleteButton) {
             // Tenta obter o nome do cliente da linha para a mensagem de confirmação
             const nomeCliente = row.cells[1]?.textContent || `ID ${id}`;
             showConfirmationModal(`Tem a certeza que deseja apagar o cliente "${nomeCliente}"?`, async () => {
                // Mostra spinner no botão enquanto apaga
                deleteButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
                deleteButton.disabled = true;
                try {
                    await deleteCliente(id);
                    showToast('Cliente apagado com sucesso!', 'success');
                    loadClientes(); // Recarrega a lista
                } catch (error) {
                    showToast(error.message, 'error');
                    // Restaura o botão se falhar
                    deleteButton.innerHTML = '<i class="fas fa-trash"></i>';
                    deleteButton.disabled = false;
                }
                 // Não precisa de finally aqui, pois a linha será removida no loadClientes
            });
        }
    };
    listenerManager.add(tableBody, 'click', handleTableClick);

    // Carga inicial
    loadClientes();

    // Retorna a função de limpeza da página principal
    return () => {
        console.log("[ClientesPage] Cleaning up page listeners...");
        listenerManager.removeAll();
         // Os listeners dos modais são limpos quando eles fecham
    };
}