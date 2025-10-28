// InMidia/frontend/state/state.js
import { fetchRegioes as apiFetchRegioes } from '../services/api.js'; // Renomeia para evitar conflito

// Evento personalizado para notificar mudanças no estado do utilizador
const USER_STATE_CHANGED_EVENT = 'userStateChanged';

let user = null;

// Função para carregar o utilizador do localStorage
function loadUserFromStorage() {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
        try {
            user = JSON.parse(storedUser);
        } catch (e) {
            console.error("Falha ao analisar os dados do utilizador a partir do localStorage. A limpar dados corrompidos.", e);
            localStorage.removeItem('user');
            localStorage.removeItem('token'); // Também remove o token se os dados do user estiverem corrompidos
            user = null;
        }
    }
}

// Carrega o utilizador inicial ao carregar o módulo
loadUserFromStorage();

/**
 * Define os dados do utilizador atual e o token, atualiza o localStorage e dispara um evento.
 * @param {object | null} userData - Os dados do utilizador ou null para logout.
 * @param {string | null} token - O token JWT ou null para logout.
 */
export function setUser(userData, token) { // Adicionado parâmetro token
    const previousUser = user;
    user = userData;

    if (user && token) { // Verifica ambos
        localStorage.setItem('user', JSON.stringify(user));
        localStorage.setItem('token', token); // Guarda o token AQUI
    } else {
        localStorage.removeItem('user');
        localStorage.removeItem('token'); // Remove ambos no logout
        user = null; // Garante que user é null no logout
    }

    // Dispara o evento apenas se o estado realmente mudou
    if (JSON.stringify(previousUser) !== JSON.stringify(user)) {
        document.dispatchEvent(new CustomEvent(USER_STATE_CHANGED_EVENT, { detail: { user } }));
        console.log('User state changed event dispatched:', user); // Log para depuração
    }
}

/**
 * Retorna os dados do utilizador atual.
 * @returns {object | null}
 */
export function getUser() {
    // Se o estado local for nulo, tenta carregar do storage novamente
    if (user === null && localStorage.getItem('user')) {
        const storedUser = localStorage.getItem('user');
        try {
            user = JSON.parse(storedUser);
        } catch(e) {
             console.error("Erro ao tentar recarregar user do localStorage em getUser:", e);
             localStorage.removeItem('user');
             localStorage.removeItem('token');
             user = null;
        }
    }
    return user;
}

/**
 * Verifica se o utilizador atual é administrador.
 * @returns {boolean}
 */
export function isAdmin() {
    const currentUser = getUser(); // Garante que tenta carregar do storage se necessário
    return currentUser && currentUser.role === 'admin';
}

/**
 * Permite que outras partes da aplicação reajam a mudanças no estado do utilizador.
 * @param {function} callback - Função a ser chamada quando o estado do utilizador muda.
 * @returns {function} - Uma função para cancelar a subscrição (remover o listener).
 */
export function subscribeToUserState(callback) {
    const handler = (event) => {
        callback(event.detail ? event.detail.user : null);
    };
    document.addEventListener(USER_STATE_CHANGED_EVENT, handler);

    // Retorna uma função para cancelar a subscrição
    return () => {
        document.removeEventListener(USER_STATE_CHANGED_EVENT, handler);
    };
}


// --- INÍCIO: Cache de Dados Comuns ---

let regioesCache = null;
// (Pode adicionar caches para clientes, etc., aqui)

/**
 * Busca regiões, usando cache se disponível.
 * @param {boolean} forceRefresh - Se true, ignora o cache e busca da API.
 * @returns {Promise<Array>} - A lista de regiões.
 */
export async function getRegioes(forceRefresh = false) {
    if (!regioesCache || forceRefresh) {
        console.log('[State] Fetching regioes from API...');
        try {
            regioesCache = await apiFetchRegioes();
        } catch (error) {
            console.error("[State] Erro ao buscar regiões para o cache:", error);
            throw error; // Relança o erro para a página que chamou
        }
    }
    // Retorna uma cópia para evitar mutações acidentais do cache
    return [...regioesCache];
}

/**
 * Limpa o cache de regiões. Deve ser chamado após criar/editar/apagar uma região.
 */
export function clearRegioesCache() {
    console.log('[State] Clearing regioes cache.');
    regioesCache = null;
}

// --- FIM: Cache de Dados Comuns ---