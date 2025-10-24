// pages/Register/Register.js
import { navigate } from '../../router.js';
import { registerEmpresa } from '../../services/api.js';
// Importa os utilitários de UI, incluindo o novo modal
import { showToast, showApiKeyModal } from '../../utils/ui.js';
// Importa a função de validação e regras específicas
import { validateForm, validateCNPJ } from '../../utils/validator.js';
// <<< NOVO: Importa o gestor de listeners
import { createListenerManager } from '../../utils/events.js';

// Função que retorna o HTML (com elementos de erro e 'name' nos inputs)
export default function RegisterPage() {
    // Retorna o HTML como definido anteriormente, garantindo que os inputs
    // têm 'name' e há divs com 'data-for' para mensagens de erro.
    return `
        <div class="register-page">
            <div class="register-page__container">
                <div class="register-page__form-wrapper">
                    <form id="register-form" class="register-page__form" novalidate>
                        <div class="register-page__form-header">
                            <h2 class="register-page__form-title">Crie a sua Conta</h2>
                        </div>

                        <div class="register-page__form-grid">
                            <div class="register-page__input-group register-page__input-group--full-width">
                                <input type="text" id="empresa-nome" name="nome_empresa" class="register-page__input" placeholder=" " required>
                                <label for="empresa-nome" class="register-page__label">Nome da Empresa</label>
                                <div class="modal-form__error-message" data-for="nome_empresa"></div>
                            </div>
                            <div class="register-page__input-group register-page__input-group--full-width">
                                <input type="text" id="empresa-cnpj" name="cnpj" class="register-page__input" placeholder=" " required>
                                <label for="empresa-cnpj" class="register-page__label">CNPJ da Empresa</label>
                                <div class="modal-form__error-message" data-for="cnpj"></div>
                            </div>

                            <div class="register-page__input-group">
                                <input type="text" id="admin-nome" name="nome" class="register-page__input" placeholder=" " required>
                                <label for="admin-nome" class="register-page__label">Nome do Admin</label>
                                <div class="modal-form__error-message" data-for="nome"></div>
                            </div>
                            <div class="register-page__input-group">
                                <input type="text" id="admin-sobrenome" name="sobrenome" class="register-page__input" placeholder=" " required>
                                <label for="admin-sobrenome" class="register-page__label">Sobrenome do Admin</label>
                                <div class="modal-form__error-message" data-for="sobrenome"></div>
                            </div>
                            <div class="register-page__input-group register-page__input-group--full-width">
                                <input type="text" id="admin-username" name="username" class="register-page__input" placeholder=" " required>
                                <label for="admin-username" class="register-page__label">Nome de Utilizador</label>
                                <div class="modal-form__error-message" data-for="username"></div>
                            </div>
                            <div class="register-page__input-group register-page__input-group--full-width">
                                <input type="email" id="admin-email" name="email" class="register-page__input" placeholder=" " required>
                                <label for="admin-email" class="register-page__label">E-mail do Admin</label>
                                <div class="modal-form__error-message" data-for="email"></div>
                            </div>
                            <div class="register-page__input-group">
                                <input type="password" id="admin-password" name="password" class="register-page__input" placeholder=" " required>
                                <label for="admin-password" class="register-page__label">Senha</label>
                                <div class="register-page__password-strength">
                                    <div id="password-strength-bar" class="register-page__password-strength-bar"></div>
                                </div>
                                <div id="password-strength-text" class="register-page__password-strength-text"></div>
                                <div class="modal-form__error-message" data-for="password"></div>
                            </div>
                            <div class="register-page__input-group">
                                <input type="password" id="admin-confirm-password" name="confirmPassword" class="register-page__input" placeholder=" " required>
                                <label for="admin-confirm-password" class="register-page__label">Confirmar Senha</label>
                                <div class="modal-form__error-message" data-for="confirmPassword"></div>
                            </div>
                        </div>

                        <button type="submit" class="register-page__button">Registar</button>

                        <div class="register-page__login-link">
                            Já tem uma conta? <a href="/login" class="register-page__form-link" data-link>Faça login</a>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    `;
}

// Função de setup refatorada com createListenerManager e showApiKeyModal
export function setupRegisterPage() {
    // <<< NOVO: Cria uma instância do gestor
    const listenerManager = createListenerManager();
    const form = document.getElementById('register-form');
    const adminPasswordInput = document.getElementById('admin-password');
    const strengthBar = document.getElementById('password-strength-bar');
    const strengthText = document.getElementById('password-strength-text');
    const confirmPasswordInput = document.getElementById('admin-confirm-password');

    // Verifica se os elementos essenciais existem
    if (!form || !adminPasswordInput || !confirmPasswordInput) {
        console.error("[RegisterPage] Elementos essenciais do formulário não encontrados.");
        return () => {}; // Retorna cleanup vazio
    }

    // Função para avaliar a força da senha
    const checkPasswordStrength = (password) => {
         let score = 0;
        if (!password) password = ''; // Garante que password é string
        if (password.length >= 8) score++;
        if (/[A-Z]/.test(password)) score++;
        if (/[0-9]/.test(password)) score++;
        if (/[^A-Za-z0-9]/.test(password)) score++;

        // Garante que strengthBar existe antes de modificar
        if (strengthBar) strengthBar.className = 'register-page__password-strength-bar';
        // Garante que strengthText existe antes de modificar
        if (!strengthText) return; // Sai se o elemento de texto não existir

        if (password.length === 0) {
            strengthText.textContent = '';
            return;
        }

        switch (score) {
            case 1:
                strengthBar?.classList.add('register-page__password-strength-bar--weak');
                strengthText.textContent = 'Fraca';
                break;
            case 2:
                strengthBar?.classList.add('register-page__password-strength-bar--medium');
                strengthText.textContent = 'Média';
                break;
            case 3:
                strengthBar?.classList.add('register-page__password-strength-bar--strong');
                strengthText.textContent = 'Forte';
                break;
            case 4:
                strengthBar?.classList.add('register-page__password-strength-bar--very-strong');
                strengthText.textContent = 'Muito Forte';
                break;
            default: // score 0
                strengthBar?.classList.add('register-page__password-strength-bar--weak');
                strengthText.textContent = 'Muito Fraca';
        }
    };

    // Handler para input de senha
    const handlePasswordInput = () => {
        checkPasswordStrength(adminPasswordInput.value);
    };
    // <<< NOVO: Usa o gestor para adicionar listener
    listenerManager.add(adminPasswordInput, 'input', handlePasswordInput);

    // Handler para blur da confirmação de senha
    const handleConfirmPasswordBlur = () => {
         const password = adminPasswordInput.value;
         const confirmPassword = confirmPasswordInput.value;
         const errorElement = form.querySelector('[data-for="confirmPassword"]');
         if (errorElement && password && confirmPassword && password !== confirmPassword) {
             errorElement.textContent = 'As senhas não coincidem.';
             confirmPasswordInput.classList.add('input-error');
         } else if (errorElement) {
             errorElement.textContent = '';
             confirmPasswordInput.classList.remove('input-error');
         }
     };
    // <<< NOVO: Usa o gestor para adicionar listener
    listenerManager.add(confirmPasswordInput, 'blur', handleConfirmPasswordBlur);


    // Define as regras de validação
    const validationRules = {
        nome_empresa: [{ type: 'required' }],
        cnpj: [
            { type: 'required' },
             // Adiciona validação customizada apenas se a função existir
             ...(typeof validateCNPJ === 'function' ? [{ type: 'custom', validate: validateCNPJ, message: 'CNPJ inválido.' }] : [])
        ],
        nome: [{ type: 'required' }],
        sobrenome: [{ type: 'required' }],
        username: [{ type: 'required' }, { type: 'minLength', param: 3 }],
        email: [{ type: 'required' }, { type: 'email' }],
        password: [{ type: 'required' }, { type: 'minLength', param: 6 }],
        confirmPassword: [
            { type: 'required' },
            { type: 'equalTo', param: 'password', message: 'As senhas não coincidem.' }
        ]
    };

    // Handler para submit do formulário
    const handleRegisterSubmit = async (e) => {
        e.preventDefault();

        // Usa a função validateForm importada
        const validationResult = validateForm(form, validationRules);

        // Dupla verificação de senha (necessária por causa do equalTo)
        const password = form.querySelector('#admin-password')?.value ?? '';
        const confirmPassword = form.querySelector('#admin-confirm-password')?.value ?? '';
        let passwordsMatch = (password === confirmPassword);

        // Se equalTo já falhou na validação, passwordsMatch será false implicitamente
        // Mas podemos forçar a mensagem de erro aqui também se validationResult for inválido
        // OU se a validação passou mas por alguma razão as senhas não batem (menos provável)
        if (!passwordsMatch || (validationResult.errors && validationResult.errors.confirmPassword)) {
            passwordsMatch = false; // Garante que está falso
            const errorElement = form.querySelector('[data-for="confirmPassword"]');
            const confirmInput = form.querySelector('#admin-confirm-password');
            if (errorElement && !errorElement.textContent) errorElement.textContent = 'As senhas não coincidem.'; // Só adiciona se não houver já erro
            if (confirmInput) confirmInput.classList.add('input-error');
        }

        if (!validationResult.isValid || !passwordsMatch) {
            showToast('Por favor, corrija os erros no formulário.', 'error');
            const firstErrorInput = form.querySelector('.input-error');
            if (firstErrorInput) firstErrorInput.focus();
            return;
        }

        // Coleta os dados do formulário (assume que elementos existem após validação)
        const dataToSend = {
            nome_empresa: form.querySelector('#empresa-nome').value,
            cnpj: form.querySelector('#empresa-cnpj').value,
            nome: form.querySelector('#admin-nome').value,
            sobrenome: form.querySelector('#admin-sobrenome').value,
            username: form.querySelector('#admin-username').value,
            email: form.querySelector('#admin-email').value,
            password: password, // Usa a variável já obtida
        };

        const button = form.querySelector('button[type="submit"]');
        if (button) {
            button.disabled = true;
            button.textContent = 'A registar...';
        }

        try {
            // A API agora retorna { message, ..., fullApiKey }
            const response = await registerEmpresa(dataToSend);

            // Mostra o modal com a API Key e navega no fecho
            if (response && response.fullApiKey) {
                showApiKeyModal(response.fullApiKey, () => {
                    navigate('/login');
                });
            } else {
                // Fallback caso a API não retorne a chave (pouco provável)
                showToast('Empresa registada! Faça login para continuar.', 'success');
                navigate('/login');
            }

        } catch (error) {
            showToast(error.message || 'Erro ao registar a empresa.', 'error');
            // Reabilita o botão apenas se falhar
            if (button) {
                 button.disabled = false;
                 button.textContent = 'Registar';
            }
        }
        // Remove o 'finally' para que o botão só seja reabilitado no 'catch'
    };
    // <<< NOVO: Usa o gestor para adicionar listener
    listenerManager.add(form, 'submit', handleRegisterSubmit);

    // Links de navegação [data-link] são tratados globalmente em router.js

    // <<< NOVO: Retorna a função de limpeza do gestor
    return () => {
        console.log(`[RegisterPage] Cleaning up listeners...`);
        listenerManager.removeAll();
    };
}