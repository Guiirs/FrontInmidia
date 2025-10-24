// frontend/js/main.js (VERSÃO CORRIGIDA)

import handleNavigation from './router.js';

// Este evento espera que o HTML (a <div id="app">) esteja pronto no navegador.
document.addEventListener('DOMContentLoaded', () => {
  // Só depois de o HTML estar pronto é que iniciamos o router.
  handleNavigation();
});

// Adiciona um ouvinte para cliques em links para evitar o recarregamento da página.
document.addEventListener('click', (event) => {
    const target = event.target.closest('a'); // Apanha o link, mesmo que se clique num ícone dentro dele

    // Verifica se é um link interno (começa com '/') e não um link externo
    if (target && target.getAttribute('href').startsWith('/')) {
        event.preventDefault(); // Impede o navegador de recarregar a página
        history.pushState(null, '', target.href); // Atualiza o URL na barra de endereço
        handleNavigation(); // Chama o nosso router para carregar o novo conteúdo
    }
});