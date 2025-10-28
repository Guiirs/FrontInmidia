// InMidia/frontend/components/AppLayout/AppLayout.js

import Sidebar, { setupSidebar } from '../Sidebar/Sidebar.js';
import Header, { setupHeader } from '../Header/Header.js';

// As variáveis de cleanup foram REMOVIDAS daqui (do escopo do módulo)

export default function AppLayout({ pageContentHTML, pageSetupFunction, params, title }) {
    const app = document.getElementById('app');

    // As funções de cleanup agora são locais para esta renderização
    let sidebarCleanup = null;
    let headerCleanup = null;
    let pageCleanupFunction = null;

    // A lógica de limpeza que existia aqui foi REMOVIDA
    // pois ela causava a fuga de memória.

    // 1. Renderiza o HTML
    app.innerHTML = `
        ${Sidebar()}
        <div class="main-content">
            ${Header(title)}
            <main id="page-content">
                ${pageContentHTML || '<p>A carregar conteúdo...</p>'}
            </main>
        </div>
    `;

    // 2. Executa setup da Sidebar e Header e guarda as suas funções de cleanup
    try {
        sidebarCleanup = setupSidebar(); // Guarda na variável local
    } catch (e) {
        console.error("Error setting up Sidebar:", e);
    }
    try {
        headerCleanup = setupHeader(title); // Passa o título e guarda na variável local
    } catch (e) {
        console.error("Error setting up Header:", e);
    }


    // 3. Executa a lógica da página específica
    const pageContentElement = document.getElementById('page-content'); // Garante que o elemento existe

    if (pageSetupFunction && typeof pageSetupFunction === 'function' && pageContentElement) {
        try {
            // Passa os parâmetros para a função de setup da página
            pageCleanupFunction = pageSetupFunction(params); // Guarda na variável local
        } catch (e) {
            console.error(`[AppLayout] Error executing setup for page "${title}":`, e);
            if (pageContentElement) {
                 // Exibe erro dentro do #page-content se o setup falhar
                 pageContentElement.innerHTML = `<div class="dashboard-page__error">Erro ao inicializar a página.<br><small>${e.message}</small></div>`;
            }
        }
    } else if (!pageContentElement) {
         console.error("[AppLayout] Critical error: #page-content element not found after render!");
    }

    // 4. RETORNA UMA FUNÇÃO DE LIMPEZA COMBINADA
    // O router.js irá guardar e chamar esta função na próxima navegação.
    return () => {
        console.log(`[AppLayout] Cleaning up layout (Header, Sidebar) and page (${title})...`);
        
        // Limpa a página
        if (typeof pageCleanupFunction === 'function') {
            try {
                pageCleanupFunction();
            } catch (e) {
                console.error(`[AppLayout] Error during PAGE cleanup (${title}):`, e);
            }
        }
        
        // Limpa o Header
        if (typeof headerCleanup === 'function') {
            try {
                headerCleanup();
            } catch (e) {
                console.error("[AppLayout] Error during HEADER cleanup:", e);
            }
        }
        
        // Limpa a Sidebar
        if (typeof sidebarCleanup === 'function') {
            try {
                sidebarCleanup();
            } catch (e) {
                console.error("[AppLayout] Error during SIDEBAR cleanup:", e);
            }
        }
    };
}