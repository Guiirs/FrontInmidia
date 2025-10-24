// pages/ForgotPassword/ForgotPassword.js
import { navigate } from '../../router.js';
import { requestPasswordReset } from '../../services/api.js';
import { showToast } from '../../utils/ui.js';
// <<< NOVO: Importa o gestor de listeners
import { createListenerManager } from '../../utils/events.js';

// Função que retorna o HTML da página (inalterada)
export default function ForgotPasswordPage() {
    return `
        <div class="forgot-password-page">
            <div class="forgot-password-page__container">
                <i class="fas fa-key forgot-password-page__icon"></i>
                <h2 class="forgot-password-page__title">Esqueceu a sua senha?</h2>
                <p class="forgot-password-page__subtitle">Sem problemas. Insira o seu e-mail e enviaremos as instruções para a redefinir.</p>
                <form id="forgot-password-form" class="forgot-password-page__form" novalidate>
                    <input type="email" id="email" name="email" class="forgot-password-page__input" placeholder="Digite o seu e-mail" required>
                    <div class="modal-form__error-message" data-for="email"></div>
                    <button type="submit" class="forgot-password-page__button">Enviar Instruções</button>
                </form>
                <a href="/login" class="forgot-password-page__back-link" data-link>Voltar para o Login</a>
            </div>
        </div>
    `;
}


/**
 * Configura a lógica da página de recuperação de senha.
 * @returns {() => void} - A função de cleanup.
 */
export function setupForgotPasswordPage() {
    // <<< NOVO: Cria uma instância do gestor
    const listenerManager = createListenerManager();
    const form = document.getElementById('forgot-password-form');
    const emailInput = document.getElementById('email'); // Referência ao input
    const errorElement = form?.querySelector('[data-for="email"]'); // Referência ao erro

    // Verifica se o formulário existe
    if (!form || !emailInput) {
         console.error("[ForgotPasswordPage] Formulário ou input de email não encontrado.");
         // Retorna cleanup vazio se elementos essenciais faltarem
         return () => {};
    }

    // Handler para o submit do formulário
    const handleForgotSubmit = async (e) => {
        e.preventDefault(); // Impede submissão padrão
        const email = emailInput.value;
        const button = form.querySelector('button[type="submit"]');

        // Limpa erro anterior
        if (errorElement) errorElement.textContent = '';
        emailInput.classList.remove('input-error');


        // Validação simples de email (pode usar validator.js se preferir)
        if (!email || !/\S+@\S+\.\S+/.test(email)) {
            if (errorElement) errorElement.textContent = 'Por favor, insira um email válido.';
            emailInput.classList.add('input-error');
            emailInput.focus();
            return;
        }

        // Desabilita botão e mostra feedback
        if (button) {
            button.disabled = true;
            button.textContent = 'A enviar...';
        }

        try {
            // Chama a API
            const response = await requestPasswordReset(email);
            showToast(response.message || 'Instruções enviadas com sucesso!', 'success');
            navigate('/login'); // Navega para o login após sucesso
        } catch (error) {
            // Mostra erro da API (ou genérico) no toast
            showToast(error.message || 'Erro ao enviar o pedido.', 'error');
            // Reabilita o botão no erro
            if (button) {
                 button.disabled = false;
                 button.textContent = 'Enviar Instruções';
            }
        }
        // Não precisa de 'finally' aqui, botão é reabilitado no erro ou a navegação ocorre no sucesso
    };

    // <<< NOVO: Adiciona o listener usando o gestor
    listenerManager.add(form, 'submit', handleForgotSubmit);

    // Links de navegação [data-link] são tratados globalmente em router.js

    // <<< NOVO: Retorna a função de limpeza do gestor
    return () => {
        console.log(`[ForgotPasswordPage] Cleaning up listeners...`);
        listenerManager.removeAll();
    };
}