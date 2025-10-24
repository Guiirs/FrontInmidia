// InMidia/frontend/components/AppLayout/AppLayout.js

import Sidebar, { setupSidebar } from '../Sidebar/Sidebar.js';
import Header, { setupHeader } from '../Header/Header.js';

// Guarda as funções de cleanup do layout (Sidebar e Header)
let sidebarCleanup = null;
let headerCleanup = null;

export default function AppLayout({ pageContentHTML, pageSetupFunction, params, title }) {
    const app = document.getElementById('app');

    // <<< NOVO: Limpa listeners antigos da Sidebar e Header ANTES de re-renderizar
    if (typeof sidebarCleanup === 'function') {
        sidebarCleanup();
        sidebarCleanup = null;
    }
    if (typeof headerCleanup === 'function') {
        headerCleanup();
        headerCleanup = null;
    }
    // --- Fim Limpeza Layout ---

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
    //    (ASSUMINDO que setupSidebar/setupHeader serão modificadas para retornar cleanup)
    try {
        sidebarCleanup = setupSidebar(); // Guarda a função de limpeza retornada
    } catch (e) {
        console.error("Error setting up Sidebar:", e);
    }
    try {
        headerCleanup = setupHeader(title); // Passa o título e guarda a limpeza
    } catch (e) {
        console.error("Error setting up Header:", e);
    }


    // 3. Executa a lógica da página específica
    let pageCleanupFunction = null;
    const pageContentElement = document.getElementById('page-content'); // Garante que o elemento existe

    if (pageSetupFunction && typeof pageSetupFunction === 'function' && pageContentElement) {
        try {
            // Passa os parâmetros para a função de setup da página
            pageCleanupFunction = pageSetupFunction(params);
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

    // Retorna a função de limpeza DA PÁGINA para o router gerenciar
    return pageCleanupFunction;
}