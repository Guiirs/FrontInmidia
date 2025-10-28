// frontinmidia/utils/config.js

const environments = {
    // Endereço da API quando o front-end está em desenvolvimento local
    // Assumimos que o seu backend local corre na porta 3000 com o prefixo /api
    development: 'http://localhost:4000', 
    
    // Endereço da sua API quando estiver online
    // Mantenha a URL da Square Cloud, mas GARANTA o prefixo /api
    production: 'https://inmidia.squareweb.app' 
};

// Verifica se o hostname é localhost, 127.0.0.1 ou se a porta é a do Live Server
const isDevelopment = window.location.hostname === 'localhost' || 
                      window.location.hostname === '127.0.0.1';

// <<< CORREÇÃO PRINCIPAL: Usa a lógica de ambiente para definir a URL >>>
export const API_BASE_URL ="https://inmidia.squareweb.app/api"

export const ITEMS_PER_PAGE = 10;