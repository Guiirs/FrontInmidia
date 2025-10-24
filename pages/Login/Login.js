// pages/Login/Login.js
import { navigate } from '../../router.js';
import { loginUser } from '../../services/api.js';
import { showToast } from '../../utils/ui.js';
import { setUser } from '../../state/state.js';
import { validateForm } from '../../utils/validator.js';
// <<< NOVO: Importa o gestor de listeners
import { createListenerManager } from '../../utils/events.js';

// Função HTML (inalterada)
export default function LoginPage() {
    // ... (HTML como antes) ...
     return `
        <div class="login-page">
            <div class="login-page__container">
                <div class="login-page__showcase">
                    <img src="/assets/img/logo 244.png" alt="InMidia Logo" class="login-page__logo-img">
                    <h1 class="login-page__showcase-title">Gestão Inteligente de Mídia Exterior</h1>
                    <p class="login-page__showcase-text">Controle, analise e otimize suas campanhas de publicidade em outdoors de forma centralizada.</p>
                </div>
                <div class="login-page__form-wrapper">
                    <form id="login-form" class="login-page__form" novalidate>
                        <div class="login-page__form-header">
                            <h2 class="login-page__form-title">Bem-vindo de volta!</h2>
                            <span class="login-page__form-subtitle">Faça login para aceder ao seu painel.</span>
                        </div>
                        <div class="login-page__input-group">
                            <input type="email" id="email" name="email" class="login-page__input" placeholder="Seu e-mail" required>
                            <div class="modal-form__error-message" data-for="email"></div>
                        </div>
                        <div class="login-page__input-group">
                            <input type="password" id="password" name="password" class="login-page__input" placeholder="Sua senha" required>
                            <div class="modal-form__error-message" data-for="password"></div>
                        </div>
                        <div class="login-page__form-options">
                            <div></div> 
                            <a href="/forgot-password" class="login-page__form-link" data-link>Esqueceu a senha?</a>
                        </div>
                        <button type="submit" class="login-page__button">Entrar</button>
                        <div class="login-page__register-link">
                            Não tem uma conta? <a href="/empresa-register" class="login-page__form-link" data-link>Registe-se aqui</a>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    `;
}

// Função de setup (MODIFICADA)
export function setupLoginPage() {
    // <<< NOVO: Cria uma instância do gestor
    const listenerManager = createListenerManager();
    const form = document.getElementById('login-form');

    // Regras de validação (inalteradas)
    const validationRules = {
        email: [{ type: 'required' }, { type: 'email' }],
        password: [{ type: 'required' }]
    };

    // Handler para o submit (colocado numa função nomeada para clareza)
    const handleLoginSubmit = async (e) => {
        e.preventDefault();

        const validationResult = validateForm(form, validationRules);
        if (!validationResult.isValid) {
             const firstErrorInput = form.querySelector('.input-error');
             if (firstErrorInput) firstErrorInput.focus();
            return;
        }

        const emailInput = document.getElementById('email');
        const passwordInput = document.getElementById('password');
        const email = emailInput.value;
        const password = passwordInput.value;
        const button = form.querySelector('button[type="submit"]');

        if (button) {
            button.disabled = true;
            button.textContent = 'A entrar...';
        }

        try {
            const data = await loginUser(email, password); // Usa a função da API

            if (data && data.user && data.token) {
                setUser(data.user, data.token); // Atualiza o estado global
                showToast('Login bem-sucedido!', 'success');
                navigate('/dashboard'); // Navega para o dashboard
            } else {
                 // Trata caso a API não retorne o esperado (pouco provável com o tratamento em api.js)
                 showToast(data?.message || 'Resposta inesperada do servidor.', 'error');
                 if (button) { // Reabilita o botão neste caso
                     button.disabled = false;
                     button.textContent = 'Entrar';
                 }
            }
        } catch (error) {
             // Erros lançados pela função 'request' em api.js serão apanhados aqui
            showToast(error.message || 'Falha no login.', 'error');
            if (button) { // Reabilita o botão no erro
                button.disabled = false;
                button.textContent = 'Entrar';
            }
        }
        // Não precisa de finally aqui, o botão é reabilitado no erro ou a navegação ocorre no sucesso
    };

    // <<< NOVO: Adiciona o listener usando o gestor
    listenerManager.add(form, 'submit', handleLoginSubmit);

    // Links de navegação (Forgot Password, Register) são agora tratados pelo listener global
    // em router.js (via data-link), pelo que não precisamos adicionar listeners aqui.

    // <<< NOVO: Retorna a função de limpeza do gestor
    return () => {
        console.log(`[LoginPage] Cleaning up listeners...`);
        listenerManager.removeAll();
    };
}