// router.js
import AppLayout from './components/AppLayout/AppLayout.js';
// ... importar outras páginas e setups ...
import LoginPage, { setupLoginPage } from './pages/Login/Login.js';
import RegisterPage, { setupRegisterPage } from './pages/Register/Register.js';
import ForgotPasswordPage, { setupForgotPasswordPage } from './pages/ForgotPassword/ForgotPassword.js';
import DashboardPage, { setupDashboardPage } from './pages/Dashboard/Dashboard.js';
import RegioesPage, { setupRegioesPage } from './pages/Regioes/Regioes.js';
import MapPage, { setupMapPage } from './pages/Map/Map.js';
import RelatoriosPage, { setupRelatoriosPage } from './pages/Relatorios/Relatorios.js';
import UserPage, { setupUserPage } from './pages/User/User.js';
import EmpresaSettingsPage, { setupEmpresaSettingsPage } from './pages/EmpresaSettings/EmpresaSettings.js';
import AdminUsersPage, { setupAdminUsersPage } from './pages/AdminUsers/AdminUsers.js';
import PlacaFormPage, { setupPlacaFormPage } from './pages/PlacaFormPage/PlacaFormPage.js';
import PlacaDetailsPage, { setupPlacaDetailsPage } from './pages/PlacaDetailsPage/PlacaDetailsPage.js';
import ClientesPage, { setupClientesPage } from './pages/Clientes/Clientes.js';
import PlacasPage, { setupPlacasPage } from './pages/Placas/Placas.js';


// Guarda a função de cleanup da página/layout atual
let currentCleanupFunction = null;

const routes = {
    '/': '/dashboard', // Redireciona a raiz para o novo dashboard

    // Rotas de Autenticação (sem layout)
    '/login': { page: LoginPage, setup: setupLoginPage, title: 'Login' },
    '/empresa-register': { page: RegisterPage, setup: setupRegisterPage, title: 'Registo de Empresa' },
    '/forgot-password': { page: ForgotPasswordPage, setup: setupForgotPasswordPage, title: 'Recuperar Senha' },

    // Rotas da Aplicação (com layout)
    '/dashboard': { page: DashboardPage, setup: setupDashboardPage, layout: AppLayout, title: 'Dashboard' },
    '/placas': { page: PlacasPage, setup: setupPlacasPage, layout: AppLayout, title: 'Gestão de Placas' },
    '/clientes': { page: ClientesPage, setup: setupClientesPage, layout: AppLayout, title: 'Gestão de Clientes' },
    '/regioes': { page: RegioesPage, setup: setupRegioesPage, layout: AppLayout, title: 'Gestão de Regiões' },
    '/map': { page: MapPage, setup: setupMapPage, layout: AppLayout, title: 'Mapa de Placas' },
    '/relatorios': { page: RelatoriosPage, setup: setupRelatoriosPage, layout: AppLayout, title: 'Relatórios' },
    '/user': { page: UserPage, setup: setupUserPage, layout: AppLayout, title: 'Meu Perfil' },
    '/empresa-settings': { page: EmpresaSettingsPage, setup: setupEmpresaSettingsPage, layout: AppLayout, title: 'Configurações da Empresa' },
    '/admin-users': { page: AdminUsersPage, setup: setupAdminUsersPage, layout: AppLayout, title: 'Gestão de Utilizadores' },

    // Rotas de Placas (Criar, Editar, Detalhes - com layout)
    '/placas/novo': { page: PlacaFormPage, setup: setupPlacaFormPage, layout: AppLayout, title: 'Adicionar Nova Placa' },
    '/placas/editar/:id': { page: PlacaFormPage, setup: setupPlacaFormPage, layout: AppLayout, title: 'Editar Placa' },
    '/placas/:id': { page: PlacaDetailsPage, setup: setupPlacaDetailsPage, layout: AppLayout, title: 'Detalhes da Placa' },
};

// Função para encontrar a rota (inalterada)
function findRoute(path) {
    // Procura por uma correspondência exata primeiro (rotas estáticas)
    if (routes[path]) {
        // Trata o redirecionamento da raiz
        if (typeof routes[path] === 'string') {
            return { route: { redirect: routes[path] }, params: {} };
        }
        return { route: routes[path], params: {} };
    }

    // Se não encontrar, procura por rotas dinâmicas (com :parametros)
    for (const routePath in routes) {
        if (routePath.includes(':')) {
            const regex = new RegExp(`^${routePath.replace(/:[^\s/]+/g, '([\\w-]+)')}$`);
            const match = path.match(regex);

            if (match) {
                const params = {};
                const paramNames = (routePath.match(/:[^\s/]+/g) || []).map(name => name.substring(1));
                paramNames.forEach((name, index) => {
                    params[name] = match[index + 1];
                });
                // Garante que a rota encontrada tem as propriedades page/setup/layout
                const foundRoute = routes[routePath];
                if (foundRoute && foundRoute.page) {
                     return { route: foundRoute, params };
                }
            }
        }
    }
    return { route: null, params: {} }; // Rota não encontrada
}


// Função que gere a classe do body (inalterada)
function updateLayout(path) {
    const authPages = ['/login', '/empresa-register', '/forgot-password'];
    document.body.classList.toggle('auth-page-active', authPages.includes(path));
}

// Função principal de navegação (MODIFICADA para cleanup)
function handleNavigation() {
    // Chama a função de limpeza da página anterior ANTES de fazer qualquer outra coisa
    if (typeof currentCleanupFunction === 'function') {
        try {
            console.log(`[Router] Cleaning up previous route...`);
            currentCleanupFunction();
        } catch (error) {
            console.error('[Router] Error during cleanup:', error);
        }
    }
    currentCleanupFunction = null; // Reseta a variável

    const path = window.location.pathname;
    updateLayout(path); // Atualiza classe do body

    const { route, params } = findRoute(path);

    // Tratamento de Redirecionamento
    if (route && route.redirect) {
        console.log(`[Router] Redirecting from ${path} to ${route.redirect}`);
        window.history.replaceState({}, '', route.redirect);
        handleNavigation(); // Chama novamente para a rota de destino
        return;
    }

    // Lógica de Autenticação/Redirecionamento
    const token = localStorage.getItem('token');
    const isAuthPage = ['/login', '/empresa-register', '/forgot-password'].includes(path);

    if (!token && !isAuthPage && route) {
        console.log(`[Router] No token, redirecting to /login`);
        navigate('/login');
        return;
    }
    if (token && isAuthPage) {
        console.log(`[Router] Token found on auth page, redirecting to /dashboard`);
        navigate('/dashboard');
        return;
    }

    // Tratamento de Rota Não Encontrada (404)
    if (!route) {
        console.warn(`[Router] Route not found for path: ${path}`);
        document.getElementById('app').innerHTML = '<h1>404 - Página Não Encontrada</h1>';
        return;
    }

    // --- Renderização e Armazenamento da Nova Função de Limpeza ---
    const appElement = document.getElementById('app');
    if (!appElement) {
        console.error("[Router] Critical error: #app element not found!");
        return;
    }

    let setupResult = null;
    try {
        if (route.layout) {
            // Layout renderiza HTML e chama setup da página, retornando o cleanup da página
            setupResult = route.layout({
                pageContentHTML: route.page(params),
                pageSetupFunction: route.setup,
                params: params,
                title: route.title
            });
        } else {
            // Páginas sem layout
            appElement.innerHTML = route.page(params);
            if (route.setup && typeof route.setup === 'function') {
                setupResult = route.setup(params);
            }
        }
    } catch (renderError) {
        console.error(`[Router] Error rendering or setting up route ${path}:`, renderError);
        appElement.innerHTML = `<h1>Erro ao carregar a página</h1><p>${renderError.message}</p>`;
        currentCleanupFunction = null;
        return;
    }


    // Guarda a nova função de cleanup, SE ela for uma função
    if (typeof setupResult === 'function') {
        currentCleanupFunction = setupResult;
        console.log(`[Router] Stored cleanup function for ${path}`);
    } else {
        console.log(`[Router] No cleanup function returned for ${path}`);
    }
    // --- Fim da Renderização ---
}


// Função navigate (inalterada)
export function navigate(path) {
    if (window.location.pathname !== path) {
        window.history.pushState({}, path, window.location.origin + path);
        handleNavigation();
    }
}


// Event listener para popstate (navegação pelo histórico do browser)
window.onpopstate = handleNavigation;


// Event listener para cliques em links (delegação no body) - Executado UMA VEZ
document.addEventListener('DOMContentLoaded', () => {
    document.body.addEventListener('click', (event) => {
        // <<< ALTERAÇÃO AQUI: Procura por QUALQUER elemento com data-link >>>
        const linkElement = event.target.closest('[data-link]'); // Remove a restrição 'a'

        // Verifica se encontrou um elemento com data-link
        if (linkElement) {
             // Tenta obter o caminho do href (se for 'a') ou diretamente do data-link
             const path = linkElement.getAttribute('href') || linkElement.dataset.link; // Usa data-link como fallback

             // Verifica se o path é válido e interno
             if (path && path.startsWith('/')) {
                event.preventDefault(); // Impede a navegação padrão
                navigate(path); // Usa a nossa função navigate
             }
        }
    });

    // Carga inicial da aplicação
    handleNavigation();
});

// Remove o export default handleNavigation se o DOMContentLoaded o chama