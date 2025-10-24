// components/Sidebar/Sidebar.js
import { navigate } from '../../router.js';
import { isAdmin, subscribeToUserState, getUser, setUser } from '../../state/state.js';
import { showConfirmationModal } from '../../utils/ui.js';
import { createListenerManager } from '../../utils/events.js'; // Importa

/**
 * Função interna que gera o HTML da Sidebar.
 * É chamada tanto na exportação padrão quanto na atualização de estado.
 */
function renderSidebarContent() {
    const user = getUser();
    const userIsAdmin = user && user.role === 'admin';
    const currentPath = window.location.pathname;

    // Adiciona a classe --active ao link correto com base no currentPath
    const isActive = (path, exact = false) => {
        if (exact) {
            return currentPath === path;
        }
        // Para /placas, verifica se começa com /placas (cobre /placas, /placas/novo, /placas/editar/:id, /placas/:id)
        if (path === '/placas') {
             return currentPath.startsWith('/placas');
        }
        return currentPath === path;
    };


    const sidebarHTML = `
        <aside class="sidebar">
            <div class="sidebar__header">
                <a href="/dashboard" class="sidebar__logo-container" data-link>
                    <img src="assets/img/logo 244.png" alt="Logo InMidia" class="sidebar__logo-img">
                    <span class="sidebar__logo-text">InMidia</span>
                </a>
            </div>


            <nav class="sidebar__nav-container">
                <ul class="sidebar__nav">
                    <li><a href="/dashboard" class="sidebar__nav-link ${isActive('/dashboard', true) ? 'sidebar__nav-link--active' : ''}" data-link><i class="fas fa-home"></i> <span>Dashboard</span></a></li>
                    <li><a href="/placas" class="sidebar__nav-link ${isActive('/placas') ? 'sidebar__nav-link--active' : ''}" data-link><i class="fas fa-th-large"></i> <span>Placas</span></a></li>

                    <li><a href="/clientes" class="sidebar__nav-link ${isActive('/clientes', true) ? 'sidebar__nav-link--active' : ''}" data-link><i class="fas fa-users"></i> <span>Clientes</span></a></li>
                    <li><a href="/regioes" class="sidebar__nav-link ${isActive('/regioes', true) ? 'sidebar__nav-link--active' : ''}" data-link><i class="fas fa-map-marked-alt"></i> <span>Regiões</span></a></li>
                    <li><a href="/map" class="sidebar__nav-link ${isActive('/map', true) ? 'sidebar__nav-link--active' : ''}" data-link><i class="fas fa-map"></i> <span>Mapa</span></a></li>
                    <li><a href="/relatorios" class="sidebar__nav-link ${isActive('/relatorios', true) ? 'sidebar__nav-link--active' : ''}" data-link><i class="fas fa-chart-pie"></i> <span>Relatórios</span></a></li>
                    ${userIsAdmin ? `<li><a href="/admin-users" class="sidebar__nav-link ${isActive('/admin-users', true) ? 'sidebar__nav-link--active' : ''}" data-link><i class="fas fa-shield-alt"></i> <span>Admin</span></a></li>` : ''}
                </ul>
            </nav>

            <div class="sidebar__footer">
                <a href="/user" class="sidebar__nav-link ${isActive('/user', true) ? 'sidebar__nav-link--active' : ''}" data-link><i class="fas fa-user"></i> <span>Meu Perfil</span></a>
                <a href="/empresa-settings" class="sidebar__nav-link ${isActive('/empresa-settings', true) ? 'sidebar__nav-link--active' : ''}" data-link><i class="fas fa-cog"></i> <span>Empresa</span></a>
                <div class="sidebar__theme-switcher">
                    <i class="fas fa-sun"></i>
                    <span>Modo Claro</span>
                    <label class="switch">
                        <input type="checkbox" id="theme-toggle">
                        <span class="slider"></span>
                    </label>
                </div>
                <a href="#" class="sidebar__nav-link" id="logout-button"><i class="fas fa-sign-out-alt"></i> <span>Sair</span></a>
            </div>
        </aside>
    `;
    return sidebarHTML;
}

/**
 * Exportação padrão que apenas retorna o HTML inicial.
 */
export default function Sidebar() {
    return renderSidebarContent();
}

// Variável para guardar unsubscribe do state (mantida globalmente no módulo)
let globalUnsubscribeFn = null;

/**
 * Função interna para aplicar todos os event listeners a um elemento sidebar.
 * @param {HTMLElement} sidebarElement - O elemento <aside class="sidebar">
 * @param {ReturnType<typeof createListenerManager>} listenerManager - O gestor de listeners para esta instância.
 */
function setupSidebarEventListeners(sidebarElement, listenerManager) {
    if (!sidebarElement) return;

    // Lógica para o botão de logout
    const logoutButton = sidebarElement.querySelector('#logout-button');
    const handleLogoutClick = (e) => {
        e.preventDefault();
        showConfirmationModal('Tem a certeza de que deseja sair?', () => {
            setUser(null, null); // Limpa o estado (utilizador e token)
            navigate('/login'); // Navega para a página de login
        });
    };
    listenerManager.add(logoutButton, 'click', handleLogoutClick);


    // Lógica do interruptor de tema
    const themeToggle = sidebarElement.querySelector('#theme-toggle');
    const themeIcon = sidebarElement.querySelector('.sidebar__theme-switcher i');
    const currentTheme = localStorage.getItem('theme') || 'dark'; // Padrão escuro

    const applyTheme = (theme) => {
        if (theme === 'light') {
            document.body.classList.add('light-theme');
            if(themeIcon) themeIcon.className = 'fas fa-moon'; // Ícone Lua
            if(themeToggle) themeToggle.checked = true;
        } else {
            document.body.classList.remove('light-theme');
            if(themeIcon) themeIcon.className = 'fas fa-sun'; // Ícone Sol
            if(themeToggle) themeToggle.checked = false;
        }
    };

    applyTheme(currentTheme); // Aplica o tema na inicialização

    const handleThemeChange = () => {
        // Verifica null antes de acessar .checked
        const newTheme = themeToggle?.checked ? 'light' : 'dark';
        applyTheme(newTheme);
        localStorage.setItem('theme', newTheme);
    };
    listenerManager.add(themeToggle, 'change', handleThemeChange);

    // Links de navegação [data-link] são tratados globalmente em router.js
    // Não precisamos adicionar listeners para eles aqui.
}


/**
 * Função principal de setup, chamada pelo AppLayout.
 * Configura os listeners iniciais e a reatividade.
 * @returns {() => void} - A função de cleanup para os listeners desta instância.
 */
export function setupSidebar() {
     // Cria listenerManager específico para ESTA execução do setup
     const listenerManager = createListenerManager();
     const sidebarElement = document.querySelector('.sidebar');

     if (!sidebarElement) {
          console.warn("Sidebar element not found during setup. (Normal on login page)");
          // Retorna uma função de limpeza vazia se não há sidebar
          return () => {
               console.log("[Sidebar] Cleanup skipped (element not found).");
          };
     }

     // Configura os listeners para os elementos atuais usando o manager
     setupSidebarEventListeners(sidebarElement, listenerManager);

     // --- Lógica de Reatividade ---

     // Cancela a subscrição ANTERIOR ao estado, se existir (evita listeners duplicados de estado)
     if (globalUnsubscribeFn) {
         console.log("[Sidebar] Cancelling previous state subscription.");
         globalUnsubscribeFn();
         globalUnsubscribeFn = null;
     }

     // Subscreve a mudanças no estado do utilizador (esta subscrição persiste até a próxima chamada a setupSidebar)
    globalUnsubscribeFn = subscribeToUserState((newUser) => {
        console.log('[Sidebar] Received user state change:', newUser);

        const currentSidebar = document.querySelector('.sidebar');

        // Verifica se a sidebar ainda existe no DOM
        if (!currentSidebar) {
            console.warn('[Sidebar] Element not found during state update. Cancelling state subscription.');
            if (globalUnsubscribeFn) {
                globalUnsubscribeFn(); // Cancela a subscrição se o elemento sumiu
                globalUnsubscribeFn = null;
            }
            return;
        }

        // Guarda o estado de colapso (se existir essa funcionalidade)
        // const isCurrentlyCollapsed = document.body.classList.contains('sidebar-collapsed');

        // Re-renderiza o HTML da sidebar
        currentSidebar.outerHTML = renderSidebarContent();

        // Restaura o estado de colapso (se existir)
        // if (isCurrentlyCollapsed) document.body.classList.add('sidebar-collapsed');
        // else document.body.classList.remove('sidebar-collapsed');

        // IMPORTANTE: Re-associa os event listeners ao novo HTML.
        // Precisamos encontrar o *novo* elemento sidebar que acabou de ser renderizado.
        const newSidebarElement = document.querySelector('.sidebar');
        if (newSidebarElement) {
             // Cria um NOVO listenerManager para o novo HTML
             const newListenerManager = createListenerManager();
             setupSidebarEventListeners(newSidebarElement, newListenerManager);
             // ATENÇÃO: A função de limpeza retornada por ESTA chamada a setupSidebar
             // (a que está a executar agora) NÃO limpará os listeners criados AQUI DENTRO.
             // Os listeners criados aqui só serão limpos na PRÓXIMA vez que o estado mudar
             // ou quando o router chamar a limpeza retornada por ESTA execução.
             // Para simplificar, não tentaremos guardar/limpar o 'newListenerManager' aqui.
             console.log("[Sidebar] Re-attached listeners after state update.");
        } else {
             console.error("[Sidebar] New sidebar element not found after re-render during state update.");
        }
    });

    // Retorna a função de limpeza PARA ESTA INSTÂNCIA de setup
    // Esta função será chamada pelo router ANTES da próxima navegação.
    return () => {
        console.log("[Sidebar] Cleaning up listeners for current instance...");
        listenerManager.removeAll();
        // NÃO cancela a subscrição do ESTADO aqui. Ela é cancelada no início da PRÓXIMA chamada a setupSidebar.
    };
}