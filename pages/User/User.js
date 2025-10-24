// pages/User/User.js
import { fetchUserData, updateUserData } from '../../services/api.js';
import { setUser, getUser } from '../../state/state.js'; // getUser não é usado diretamente aqui, mas pode ser útil
import { showToast } from '../../utils/ui.js';
import { validateForm } from '../../utils/validator.js';
// <<< NOVO: Importa o gestor de listeners
import { createListenerManager } from '../../utils/events.js';

// Função que retorna o HTML (com label flutuante e data-for para erros)
export default function UserPage() {
    return `
        <div class="user-page">
            <form id="user-profile-form" class="user-page__form" novalidate>
                <div class="user-page__form-grid">
                    <div class="user-page__input-group">
                        <input type="text" id="nome" name="nome" class="user-page__input" placeholder=" ">
                        <label for="nome" class="user-page__label">Nome</label>
                        <div class="modal-form__error-message" data-for="nome"></div>
                    </div>

                    <div class="user-page__input-group">
                        <input type="text" id="sobrenome" name="sobrenome" class="user-page__input" placeholder=" ">
                        <label for="sobrenome" class="user-page__label">Sobrenome</label>
                        <div class="modal-form__error-message" data-for="sobrenome"></div>
                    </div>

                    <div class="user-page__input-group user-page__input-group--full-width">
                        <input type="text" id="username" name="username" class="user-page__input" placeholder=" " required>
                        <label for="username" class="user-page__label">Nome de Utilizador</label>
                        <div class="modal-form__error-message" data-for="username"></div>
                    </div>

                    <div class="user-page__input-group user-page__input-group--full-width">
                        <input type="email" id="email" name="email" class="user-page__input" placeholder=" " required>
                        <label for="email" class="user-page__label">E-mail</label>
                         <div class="modal-form__error-message" data-for="email"></div>
                    </div>

                    <div class="user-page__input-group user-page__input-group--full-width">
                        <input type="password" id="password" name="password" class="user-page__input" placeholder=" ">
                        <label for="password" class="user-page__label">Nova Senha (deixe em branco para não alterar)</label>
                         <div class="modal-form__error-message" data-for="password"></div>
                    </div>

                    <div class="user-page__actions">
                        <button type="submit" class="user-page__save-button">Guardar Alterações</button>
                    </div>
                </div>
            </form>
        </div>
    `;
}

/**
 * Configura a lógica da página de perfil do utilizador.
 * @returns {() => void} - A função de cleanup.
 */
export async function setupUserPage() {
    // <<< NOVO: Cria uma instância do gestor
    const listenerManager = createListenerManager();
    const form = document.getElementById('user-profile-form');
    // Referências aos inputs e botão
    const nomeInput = document.getElementById('nome');
    const sobrenomeInput = document.getElementById('sobrenome');
    const usernameInput = document.getElementById('username');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const saveButton = form?.querySelector('.user-page__save-button');

    // Verifica elementos essenciais
    if (!form || !nomeInput || !sobrenomeInput || !usernameInput || !emailInput || !passwordInput || !saveButton) {
        console.error("[UserPage] Elementos essenciais do formulário não encontrados.");
        return () => { console.log("[UserPage] Cleanup skipped (elements not found)."); }; // Retorna cleanup vazio
    }

    // Define as regras de validação para o formulário de perfil
    const validationRules = {
        nome: [{ type: 'optional' }, { type: 'maxLength', param: 100 }], // Exemplo maxLength
        sobrenome: [{ type: 'optional' }, { type: 'maxLength', param: 100 }],
        username: [{ type: 'required' }, { type: 'minLength', param: 3 }, { type: 'maxLength', param: 50 }],
        email: [{ type: 'required' }, { type: 'email' }, { type: 'maxLength', param: 100 }],
        password: [
            { type: 'optional' }, // Senha é opcional
            { type: 'minLength', param: 6, message: 'A nova senha deve ter no mínimo 6 caracteres.' }
        ],
    };


    /**
     * Carrega os dados do utilizador da API e preenche o formulário.
     */
    async function loadUserData() {
        saveButton.disabled = true; // Desabilita enquanto carrega
        try {
            const userData = await fetchUserData();
            nomeInput.value = userData.nome || '';
            sobrenomeInput.value = userData.sobrenome || '';
            usernameInput.value = userData.username || '';
            emailInput.value = userData.email || '';
            // Não preenchemos a senha

             // Força a label a flutuar se houver valor inicial
             form.querySelectorAll('.user-page__input').forEach(input => {
                 const label = input.nextElementSibling; // Assume que a label é o próximo irmão
                 // Adiciona a classe 'label-floated' se o input tiver valor e a label existir
                 if (input.value && label && label.classList.contains('user-page__label')) {
                     label.classList.add('label-floated');
                 } else if (label && label.classList.contains('user-page__label')) {
                     // Garante que a classe é removida se o campo for limpo (embora não deva acontecer no load)
                     label.classList.remove('label-floated');
                 }
             });
        } catch (error) {
            showToast(error.message || 'Erro ao carregar os dados do utilizador.', 'error');
            // Poderia desabilitar o form ou mostrar mensagem no próprio form em caso de erro grave
        } finally {
             saveButton.disabled = false; // Reabilita após carregar ou falhar
        }
    }

    /**
     * Handler para o evento de submit do formulário.
     * @param {Event} e - O evento de submit.
     */
    const handleProfileSubmit = async (e) => {
        e.preventDefault(); // Impede submissão padrão

        // Valida o formulário usando a função importada
        const validationResult = validateForm(form, validationRules);

        // Se a validação falhar, mostra toast e foca no primeiro erro
        if (!validationResult.isValid) {
            showToast('Por favor, corrija os erros no formulário.', 'error');
             const firstErrorInput = form.querySelector('.input-error'); // Classe adicionada por validateForm
             if (firstErrorInput) firstErrorInput.focus();
            return; // Impede a submissão
        }

        // Desabilita botão e mostra feedback
        saveButton.disabled = true;
        saveButton.textContent = 'A guardar...';

        // Monta o objeto de dados para enviar à API
        const dataToUpdate = {
            nome: nomeInput.value,
            sobrenome: sobrenomeInput.value,
            username: usernameInput.value,
            email: emailInput.value,
            // avatar_url: avatarUrlInput.value // Adicionar se tiver o campo avatar
        };

        // Só adiciona a senha ao objeto se ela foi preenchida
        if (passwordInput.value) {
            dataToUpdate.password = passwordInput.value;
        }

        try {
            // Chama a API para atualizar os dados
            const response = await updateUserData(dataToUpdate);
            // Atualiza o estado global com os dados do utilizador retornados pela API
            setUser(response.user); // Dispara eventos para Header/Sidebar
            showToast('Perfil atualizado com sucesso!', 'success');
            // Limpa o campo de senha após salvar com sucesso
            passwordInput.value = '';
            // Remove a classe 'label-floated' da label da senha se existir
            const passwordLabel = passwordInput.nextElementSibling;
            if (passwordLabel && passwordLabel.classList.contains('user-page__label')) {
                 passwordLabel.classList.remove('label-floated');
            }
            // Opcional: Recarregar dados caso a API modifique algo (ex: username sanitizado)
            // await loadUserData();

        } catch (error) {
            // Mostra erro da API (ou genérico) no toast
            showToast(error.message || 'Erro ao atualizar o perfil.', 'error');
        } finally {
            // Reabilita o botão e restaura o texto
            saveButton.disabled = false;
            saveButton.textContent = 'Guardar Alterações';
        }
    };

    // <<< NOVO: Adiciona o listener de submit usando o gestor
    listenerManager.add(form, 'submit', handleProfileSubmit);

    // --- Carga Inicial ---
    loadUserData(); // Carrega os dados do utilizador ao iniciar a página

    // <<< NOVO: Retorna a função de limpeza do gestor
    return () => {
        console.log(`[UserPage] Cleaning up listeners...`);
        listenerManager.removeAll();
    };
}