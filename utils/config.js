const environments = {
    // Endereço da API quando o front-end está em desenvolvimento
    development: 'http://localhost:3000',
    
    // Endereço da sua API quando estiver online (ex: 'https://minha-api.onrender.com')
    production: 'https://inmidia.squareweb.app' 
};

// Verifica se o hostname é localhost, 127.0.0.1 ou se a porta é a do Live Server
const isDevelopment = window.location.hostname === 'localhost' || 
                      window.location.hostname === '127.0.0.1';

//export const API_BASE_URL = isDevelopment ? environments.development : environments.production;
export const API_BASE_URL = 'https://inmidia.squareweb.app';

export const ITEMS_PER_PAGE = 10;

