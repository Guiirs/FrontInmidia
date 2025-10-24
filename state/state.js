// InMidia/frontend/state/state.js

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
        // token = null; // Não precisa reatribuir o parâmetro token
    }

    // Dispara o evento apenas se o estado realmente mudou (user pode ter mudado mesmo que token não)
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
    // Se o estado local for nulo, tenta carregar do storage novamente (útil em alguns casos de refresh)
    // Evita loop infinito se JSON.parse falhar repetidamente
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
 * @param {function} callback - Função a ser chamada quando o estado do utilizador muda. Recebe o novo objeto 'user' como argumento.
 * @returns {function} - Uma função para cancelar a subscrição (remover o listener).
 */
export function subscribeToUserState(callback) {
    const handler = (event) => {
        // Verifica se event.detail existe antes de acessar event.detail.user
        // Passa null se event.detail for null ou undefined (caso de logout)
        callback(event.detail ? event.detail.user : null);
    };
    document.addEventListener(USER_STATE_CHANGED_EVENT, handler);

    // Retorna uma função para cancelar a subscrição
    return () => {
        document.removeEventListener(USER_STATE_CHANGED_EVENT, handler);
    };
}

// Opcional: Recarregar do storage se ele mudar em outra aba
/*
window.addEventListener('storage', (event) => {
    if (event.key === 'user' || event.key === 'token') {
        const oldUser = user;
        // Chamar setUser aqui pode criar loop, melhor chamar loadUserFromStorage diretamente
        loadUserFromStorage();
        if (JSON.stringify(oldUser) !== JSON.stringify(user)) {
             document.dispatchEvent(new CustomEvent(USER_STATE_CHANGED_EVENT, { detail: { user } }));
             console.log('User state reloaded from storage event.');
        }
    }
});
*/