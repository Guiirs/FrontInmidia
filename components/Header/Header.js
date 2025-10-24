// components/Header/Header.js
import { getUser, subscribeToUserState } from '../../state/state.js';
import { navigate } from '../../router.js';
import { createListenerManager } from '../../utils/events.js'; // Importa

// Função que gera o HTML do Header (pode ser chamada para re-renderizar)
function renderHeaderContent(title = 'Dashboard') {
    const user = getUser(); // Obtém o utilizador atual
    const userName = user ? user.username : 'Utilizador';
    // Garante um valor padrão 'user' se role for null/undefined ou vazio
    const userRole = user ? (user.role || 'user') : 'Guest';
    const avatarUrl = user?.avatar_url || 'assets/img/avatar.png'; // Usa avatar do user ou default

    // Garante que o título seja uma string válida
    const displayTitle = typeof title === 'string' ? title : 'Dashboard';

    return `
        <header class="header">
          
            <h1 class="header__title">${displayTitle}</h1>

            <div class="header__actions">
                <div class="header__search-wrapper">
                    <i class="fas fa-search header__search-icon"></i>
                    <input type="text" id="header-search-input" class="header__search-input" placeholder="Pesquisar por nº ou rua...">
                </div>

                <div class="header__user-profile" id="header-user-profile" style="cursor: pointer;">
                    <div class="header__user-info">
                        <span class="header__user-name">${userName}</span>
                        <span class="header__user-role">${userRole}</span>
                    </div>
                   
                    <img src="${avatarUrl}" alt="Avatar do Utilizador" class="header__user-avatar" onerror="this.onerror=null; this.src='assets/img/avatar.png';">
                </div>
            </div>
        </header>
    `;
}

// Exporta a função que renderiza inicialmente
export default function Header(title = 'Dashboard') {
    return renderHeaderContent(title);
}


// Variável de escopo do módulo para guardar a função de cancelar a subscrição do estado
let headerUnsubscribeFn = null;

/**
 * Função que adiciona a lógica e os eventos ao Header.
 * @param {string} title - O título atual da página para re-renderizar corretamente.
 * @returns {() => void} - A função de cleanup para os listeners desta instância.
 */
export function setupHeader(title = 'Dashboard') {
    // Cria listenerManager específico para ESTA execução do setup
    const listenerManager = createListenerManager();
    const headerContainer = document.querySelector('.main-content header.header'); // Tenta encontrar o header existente

    // Função interna para (re)adicionar listeners usando o manager
    // Esta função será chamada na inicialização e após re-renderização pelo estado
    const setupEventListeners = () => {
        // Re-seleciona o container do header atualizado no DOM
        const currentHeader = document.querySelector('.main-content header.header');
        if (!currentHeader) {
            console.warn("[Header] setupEventListeners: Header container not found.");
            return; // Sai se o header não estiver presente
        }

        const searchInput = currentHeader.querySelector('#header-search-input');
        let debounceTimer;

        const handleSearchInput = (e) => {
            // Verifica se e.target existe antes de acessar value
            const searchTerm = e?.target?.value?.trim() ?? '';
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                const searchEvent = new CustomEvent('search', { detail: { query: searchTerm } });
                document.dispatchEvent(searchEvent); // Dispara evento global
                console.log("[Header] Dispatched search event:", searchTerm); // Debug
            }, 300); // 300ms debounce
        };
        // Adiciona listener de input ao campo de busca
        listenerManager.add(searchInput, 'input', handleSearchInput);

        const userProfile = currentHeader.querySelector('#header-user-profile');
        const handleProfileClick = () => {
            // Navega para a página de perfil do utilizador ao clicar
            navigate('/user');
        };
        // Adiciona listener de clique ao perfil do utilizador
        listenerManager.add(userProfile, 'click', handleProfileClick);
        console.log("[Header] Event listeners attached."); // Debug
    };

    // Configura os listeners iniciais SE o header foi encontrado
    if (headerContainer) {
        setupEventListeners();
    } else {
        console.warn("[Header] Header element not found during initial setup.");
        // Retorna cleanup vazio se não houver header (ex: página de login)
        return () => {
            console.log("[Header] Cleanup skipped (element not found).");
        };
    }

    // --- REATIVIDADE ---
    // Cancela a subscrição ANTERIOR ao estado do utilizador, se existir
    if (headerUnsubscribeFn) {
        console.log("[Header] Cancelling previous state subscription.");
        headerUnsubscribeFn();
        headerUnsubscribeFn = null;
    }

    // Subscreve a mudanças no estado do utilizador (persiste até a próxima chamada a setupHeader)
    headerUnsubscribeFn = subscribeToUserState((newUser) => {
        console.log('[Header] Received user state change:', newUser);
        const currentHeaderContainer = document.querySelector('.main-content header.header'); // Re-seleciona
        if (currentHeaderContainer) {
            // Guarda o título atual (pode ter mudado desde o setup inicial)
            // Acessa o H1 dentro do header atual para pegar o título correto
            const currentTitleElement = currentHeaderContainer.querySelector('.header__title');
            const currentTitle = currentTitleElement ? currentTitleElement.textContent : title;

            // Re-renderiza o conteúdo do header com o título correto
            currentHeaderContainer.outerHTML = renderHeaderContent(currentTitle);

            // Re-encontra o novo elemento header no DOM
            const newHeaderContainer = document.querySelector('.main-content header.header');
            if (newHeaderContainer) {
                 // Cria um NOVO listenerManager para o novo HTML
                 const newListenerManager = createListenerManager();
                 // Re-associa os event listeners ao novo HTML usando o NOVO manager
                 setupEventListenersInternal(newHeaderContainer, newListenerManager);
                 console.log("[Header] Re-attached listeners after state update.");
                 // NOTA: A limpeza deste 'newListenerManager' ocorrerá na próxima navegação ou
                 // na próxima atualização de estado que chame setupHeader novamente.
            } else {
                 console.error("[Header] New header element not found after re-render during state update.");
            }

        } else {
            console.warn("[Header] Header element not found during state update. Cancelling state subscription.");
            if (headerUnsubscribeFn) { // Cancela subscrição se elemento sumiu
                headerUnsubscribeFn();
                headerUnsubscribeFn = null;
            }
        }
    });

    // Função interna auxiliar para re-anexar listeners (igual a setupEventListeners mas não exportada)
    const setupEventListenersInternal = (container, manager) => {
         const searchInput = container.querySelector('#header-search-input');
         let debounceTimer;
         const handleSearchInput = (e) => {
             const searchTerm = e?.target?.value?.trim() ?? '';
             clearTimeout(debounceTimer);
             debounceTimer = setTimeout(() => {
                 const searchEvent = new CustomEvent('search', { detail: { query: searchTerm } });
                 document.dispatchEvent(searchEvent);
             }, 300);
         };
         manager.add(searchInput, 'input', handleSearchInput);

         const userProfile = container.querySelector('#header-user-profile');
         const handleProfileClick = () => navigate('/user');
         manager.add(userProfile, 'click', handleProfileClick);
     };


    // Retorna a função de limpeza PARA ESTA INSTÂNCIA de setup
    // Esta será chamada pelo AppLayout/Router antes da próxima navegação.
    return () => {
        console.log("[Header] Cleaning up listeners for current instance...");
        listenerManager.removeAll();
        // NÃO cancela a subscrição do ESTADO aqui. Ela é cancelada no início da PRÓXIMA chamada a setupHeader.
    };
}