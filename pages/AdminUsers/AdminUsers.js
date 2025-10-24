// pages/AdminUsers/AdminUsers.js
import { fetchAllUsers, updateUserRole, deleteUser, createUser } from '../../services/api.js';
import { showToast, showConfirmationModal } from '../../utils/ui.js';
import { getUser } from '../../state/state.js';
import { showModal, hideModal } from '../../components/Modal/Modal.js';
import Spinner from '../../components/Spinner/Spinner.js';
// Importa a função de validação
import { validateForm } from '../../utils/validator.js';
// Importa o gestor de listeners
import { createListenerManager } from '../../utils/events.js';

// A função que retorna o HTML estático da página (sem comentários internos)
export default function AdminUsersPage() {
    return `
        <div class="admin-users-page">
            <div class="admin-users-page__controls">
                <button id="add-user-button" class="admin-users-page__add-button">
                    <i class="fas fa-plus"></i> Adicionar Utilizador
                </button>
            </div>
            <div class="admin-users-page__table-wrapper">
                <table class="admin-users-page__table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Nome de Utilizador</th>
                            <th>E-mail</th>
                            <th>Função</th>
                            <th>Ações</th>
                        </tr>
                    </thead>
                    <tbody id="users-table-body">
                        {/* Conteúdo preenchido via JS */}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

/**
 * Configura a lógica da página de gestão de utilizadores Admin.
 * @returns {() => void} - A função de cleanup.
 */
export async function setupAdminUsersPage() {
    // Cria uma instância do gestor para a página
    const listenerManager = createListenerManager();
    const tableBody = document.getElementById('users-table-body');
    const addUserButton = document.getElementById('add-user-button');
    const loggedInUser = getUser(); // Obtém dados do user logado

    // Verifica elementos essenciais
    if (!tableBody || !addUserButton) {
        console.error("[AdminUsersPage] Elementos essenciais (tableBody ou addUserButton) não encontrados.");
        return () => { console.log("[AdminUsersPage] Cleanup skipped (elements not found)."); }; // Cleanup vazio
    }

    /**
     * Gera o HTML para o formulário do modal (Adicionar Utilizador).
     * @returns {string} - O HTML do formulário.
     */
    function getUserFormHTML() {
        // Retorna o HTML do formulário como definido anteriormente
        return `
            <form id="user-form" class="modal-form" novalidate>
                <div class="modal-form__grid">
                    <div class="modal-form__input-group">
                        <label for="nome">Nome</label>
                        <input type="text" id="nome" name="nome" class="modal-form__input" required>
                        <div class="modal-form__error-message" data-for="nome"></div>
                    </div>
                    <div class="modal-form__input-group">
                        <label for="sobrenome">Sobrenome</label>
                        <input type="text" id="sobrenome" name="sobrenome" class="modal-form__input" required>
                        <div class="modal-form__error-message" data-for="sobrenome"></div>
                    </div>
                    <div class="modal-form__input-group modal-form__input-group--full">
                        <label for="username">Nome de Utilizador</label>
                        <input type="text" id="username" name="username" class="modal-form__input" required>
                        <div class="modal-form__error-message" data-for="username"></div>
                    </div>
                    <div class="modal-form__input-group modal-form__input-group--full">
                        <label for="email">E-mail</label>
                        <input type="email" id="email" name="email" class="modal-form__input" required>
                        <div class="modal-form__error-message" data-for="email"></div>
                    </div>
                    <div class="modal-form__input-group">
                        <label for="password">Senha</label>
                        <input type="password" id="password" name="password" class="modal-form__input" required>
                        <div class="modal-form__error-message" data-for="password"></div>
                    </div>
                    <div class="modal-form__input-group">
                        <label for="role">Função</label>
                        <select id="role" name="role" class="modal-form__input">
                            <option value="user">Utilizador</option>
                            <option value="admin">Admin</option>
                        </select>
                         <div class="modal-form__error-message" data-for="role"></div>
                    </div>
                </div>
                <div class="modal-form__actions">
                    <button type="button" class="modal-form__button modal-form__button--cancel">Cancelar</button>
                    <button type="submit" class="modal-form__button modal-form__button--confirm">Criar Utilizador</button>
                </div>
            </form>
        `;
    }

    /**
     * Abre e configura o modal para adicionar um novo utilizador.
     */
    function handleAddUser() {
        // Mostra o modal. hideModal é o callback padrão para fechar/cancelar.
        showModal('Adicionar Novo Utilizador', getUserFormHTML(), null, hideModal);

        // --- Gestão de Listeners Específica do Modal ---
        const modalListenerManager = createListenerManager();
        const userForm = document.getElementById('user-form');
        const cancelButton = userForm?.querySelector('.modal-form__button--cancel');
        const submitButton = userForm?.querySelector('.modal-form__button--confirm');
        const modalElement = document.getElementById('app-modal'); // ID definido em Modal.js
        const closeButtonX = modalElement?.querySelector('.modal__close-btn'); // Definido em Modal.js

        // Verifica se os elementos do modal foram encontrados
        if (!userForm || !cancelButton || !submitButton || !modalElement || !closeButtonX) {
            console.error("[AdminUsersPage] Elementos do modal 'Add User' não encontrados após showModal.");
            hideModal(); // Tenta fechar
            return;
        }

        // Define as regras de validação para o formulário
        const validationRules = {
            nome: [{ type: 'required' }],
            sobrenome: [{ type: 'required' }],
            username: [{ type: 'required' }, { type: 'minLength', param: 3 }],
            email: [{ type: 'required' }, { type: 'email' }],
            password: [{ type: 'required' }, { type: 'minLength', param: 6 }]
            // role não precisa de validação aqui, pois é um select com valores definidos
        };

        // Handler para o submit do formulário do modal
        const handleAddUserSubmit = async (e) => {
             e.preventDefault();

            // Valida o formulário
            const validationResult = validateForm(userForm, validationRules);

            if (!validationResult.isValid) {
                // A função validateForm já exibe os erros
                showToast('Por favor, corrija os erros no formulário.', 'error');
                // Encontra o primeiro input com erro e foca nele
                 const firstErrorInput = userForm.querySelector('.input-error');
                 if (firstErrorInput) {
                     firstErrorInput.focus();
                 }
                return;
            }

            // Coleta dados se a validação passou
            const userData = {
                nome: userForm.querySelector('#nome').value,
                sobrenome: userForm.querySelector('#sobrenome').value,
                username: userForm.querySelector('#username').value,
                email: userForm.querySelector('#email').value,
                password: userForm.querySelector('#password').value,
                role: userForm.querySelector('#role').value,
            };

            // Desabilita botão e mostra feedback
            submitButton.disabled = true;
            submitButton.textContent = 'A criar...';

            try {
                // Chama a API para criar o utilizador
                await createUser(userData);
                showToast('Utilizador criado com sucesso!', 'success');
                hideModal(); // Fecha o modal
                modalListenerManager.removeAll(); // Limpa listeners do modal
                loadUsers(); // Recarrega a lista da página principal
            } catch (error) {
                showToast(error.message || 'Erro ao criar utilizador.', 'error');
                // Reabilita o botão apenas no erro
                submitButton.disabled = false;
                submitButton.textContent = 'Criar Utilizador';
            }
        };
        // Adiciona listener de submit ao formulário do modal
        modalListenerManager.add(userForm, 'submit', handleAddUserSubmit);

        // Handler unificado para fechar/cancelar o modal e limpar listeners
        const handleModalClose = () => {
             console.log("[AdminUsersPage] Add User modal closed/cancelled.");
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

    // --- Funções da Página Principal (render, load, update, delete) ---

    /** Renderiza as linhas da tabela de utilizadores */
    function renderTable(users) {
        if (!users || users.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding: 2rem;">Nenhum utilizador encontrado.</td></tr>`;
            return;
        }
        tableBody.innerHTML = users.map(user => {
             // <<< CORREÇÃO: Comparar user._id com loggedInUser.id (que vem do token/state) >>>
            const isCurrentUser = loggedInUser && String(user._id) === String(loggedInUser.id); // Converter para string para comparação segura
            const disableActions = isCurrentUser ? 'disabled title="Não pode alterar a sua própria conta aqui"' : '';
            return `
                {/* <<< CORREÇÃO: Usar _id >>> */}
                <tr data-user-id="${user._id}" data-user-username="${user.username}">
                    <td>${user._id}</td> {/* <<< CORREÇÃO: Usar _id >>> */}
                    <td>${user.username}</td>
                    <td>${user.email}</td>
                    <td>
                        {/* <<< CORREÇÃO: Usar _id >>> */}
                        <select class="admin-users-page__role-select" data-user-id="${user._id}" ${disableActions}>
                            <option value="user" ${user.role === 'user' ? 'selected' : ''}>Utilizador</option>
                            <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Admin</option>
                        </select>
                    </td>
                    <td class="admin-users-page__actions">
                        <button class="admin-users-page__action-button admin-users-page__action-button--delete" title="Apagar" ${disableActions}>
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    /** Carrega os utilizadores da API e renderiza a tabela */
    async function loadUsers() {
        tableBody.innerHTML = `<tr><td colspan="5">${Spinner('A carregar utilizadores...')}</td></tr>`;
        try {
            const users = await fetchAllUsers();
            renderTable(users);
        } catch (error) {
            tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding: 2rem; color: var(--accent-red);">Erro ao carregar utilizadores.</td></tr>`;
            showToast(error.message || 'Erro ao carregar utilizadores.', 'error');
        }
    }

    /** Atualiza a função (role) de um utilizador via API */
    async function handleUpdateRole(userId, newRole) {
        // Encontra o select específico para reverter em caso de erro
        const selectElement = tableBody.querySelector(`select[data-user-id="${userId}"]`);
        const originalRole = selectElement ? (newRole === 'admin' ? 'user' : 'admin') : null; // Assume o oposto como original

        try {
            await updateUserRole(userId, newRole);
            showToast('Função do utilizador atualizada com sucesso!', 'success');
            // Não precisa recarregar a lista inteira, a UI já foi atualizada pelo select
        } catch (error) {
            showToast(error.message || 'Erro ao atualizar função.', 'error');
            // Reverte a seleção no select em caso de erro
            if (selectElement && originalRole) {
                 selectElement.value = originalRole;
            }
            // Opcional: Recarregar a lista inteira para garantir consistência
            // loadUsers();
        }
    }

    /** Abre confirmação e apaga o utilizador se confirmado */
    async function handleDeleteUser(userId, username) {
        showConfirmationModal(`Tem a certeza de que deseja apagar o utilizador "${username}"? Esta ação é irreversível.`, async () => {
            try {
                await deleteUser(userId);
                showToast('Utilizador apagado com sucesso!', 'success');
                loadUsers(); // Recarrega a lista
            } catch (error) {
                showToast(error.message || 'Erro ao apagar utilizador.', 'error');
            }
        });
    }

    // --- Configuração dos Eventos da Página Principal ---

    // Handler para clique no botão "Adicionar Utilizador"
    listenerManager.add(addUserButton, 'click', handleAddUser);

    // Handler para mudanças na tabela (delegação para selects de Role)
    const handleTableChange = (e) => {
        // Verifica se o alvo é um select de role e não está desabilitado
        if (e.target.matches('.admin-users-page__role-select') && !e.target.disabled) {
            handleUpdateRole(e.target.dataset.userId, e.target.value);
        }
    };
    listenerManager.add(tableBody, 'change', handleTableChange);

    // Handler para cliques na tabela (delegação para botões de Apagar)
    const handleTableClick = (e) => {
        const deleteButton = e.target.closest('.admin-users-page__action-button--delete');
        // Verifica se é o botão de apagar e se não está desabilitado
        if (deleteButton && !deleteButton.disabled) {
            const row = deleteButton.closest('tr');
            if (row && row.dataset.userId && row.dataset.userUsername) {
                handleDeleteUser(row.dataset.userId, row.dataset.userUsername);
            } else {
                 console.warn("[AdminUsersPage] Não foi possível encontrar dados do utilizador na linha clicada para exclusão.");
            }
        }
    };
    listenerManager.add(tableBody, 'click', handleTableClick);


    // --- Inicialização da Página ---
    loadUsers(); // Carrega os dados iniciais

    // Retorna a função de limpeza do gestor principal da página
    return () => {
        console.log("[AdminUsersPage] Cleaning up page listeners...");
        listenerManager.removeAll();
        // Os listeners dos modais são limpos quando eles fecham
    };
}