import { API_BASE_URL } from '../utils/config.js';

/**
 * Função utilitária central para todas as chamadas à API.
 * @param {string} endpoint - O caminho da rota (ex: '/auth/login').
 * @param {object} options - Opções do fetch (method, body, headers).
 * @param {boolean} isPublic - Indica se a rota não requer token de autenticação.
 * @returns {Promise<any>} - Dados da resposta (geralmente JSON).
 * @throws {Error} - Lança um erro com status e mensagem em caso de falha.
 */
async function request(endpoint, options = {}, isPublic = false) {
    console.log(`[API] Iniciando pedido para: ${endpoint}`);
    
    const token = localStorage.getItem('token');
    const isFormData = options.body instanceof FormData;

    const config = {
        ...options,
        headers: {
            // Não define Content-Type se for FormData
            ...(!isFormData && { 'Content-Type': 'application/json' }),
            // Adiciona Authorization se não for pública e houver token
            ...(!isPublic && token && { 'Authorization': `Bearer ${token}` }),
            // Permite headers customizados
            ...options.headers,
        },
    };

    try {
        // A API_BASE_URL deve terminar em /api
        const response = await fetch(`${API_BASE_URL}${endpoint}`, config);

        // Tratamento específico para 401 (Não Autorizado / Sessão Expirada)
        if (response.status === 401 && !isPublic) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
             // Redireciona para o login apenas se não estiver já lá
             if (window.location.pathname !== '/login') {
                window.location.href = '/login'; // Usar window.location para forçar reload e limpar estado
             }
            // Lança um erro específico para interromper a execução e notificar
            throw new Error('Sessão expirada. Por favor, faça login novamente.');
        }

        // Tratamento para 204 No Content (ex: DELETE bem-sucedido)
        if (response.status === 204) {
            return; // Retorna undefined, indicando sucesso sem conteúdo
        }

        // Tenta obter os dados da resposta
        let data;
        const contentType = response.headers.get("content-type");
        const isJson = contentType && contentType.includes("application/json");
        
        if (isJson) { 
            try {
                data = await response.json();
            } catch (jsonError) {
                // Se a resposta deveria ser JSON mas não é válida
                console.error(`API Error on ${endpoint}: Resposta JSON inválida. Status: ${response.status}`, jsonError);
                throw new Error('Ocorreu um erro de comunicação com o servidor (resposta JSON inválida).');
            }
        } else {
             // Se não for JSON, tenta ler como texto
             const textResponse = await response.text();
             
             // <<< TRATAMENTO CRÍTICO PARA ERRO DE ROTEAMENTO (HTML) >>>
             // Se o status é de sucesso (2xx) mas a resposta começa com HTML, rejeita estritamente.
             if (response.ok && textResponse.trim().startsWith('<!DOCTYPE html>')) {
                 console.error(`API ERRO DE ROTEAMENTO (200 OK, mas HTML recebido). URL base: ${API_BASE_URL}`);
                 // Lança um erro forçado para ir para o catch
                 throw new Error('Erro de Roteamento: O servidor devolveu uma página HTML inesperada. Verifique API_BASE_URL.');
             }
             
             // Se a resposta NÃO for OK (status >= 400), usa o texto de erro
             if (!response.ok) {
                 data = textResponse; // Será usado na lógica de !response.ok abaixo
             } else {
                  // Se for OK e não HTML, apenas armazena o texto (pode ser útil)
                  console.warn(`API Warning on ${endpoint}: Resposta não é JSON. Status: ${response.status}. Body: ${textResponse.substring(0, 100)}...`);
                  data = textResponse;
             }
        }


        // Se a resposta não for OK (status >= 400) - Lógica de tratamento de erro do backend
        if (!response.ok) {
            
            // Tenta usar a mensagem do backend (se for JSON), senão uma mensagem genérica
            let errorMessage = data?.message // Se data for um objeto com message
                               || (typeof data === 'string' ? data : null) // Se data for a string de erro
                               || `Erro ${response.status}: ${response.statusText}`; // Fallback

            // Mensagens mais amigáveis para erros comuns
            if (response.status === 404) {
                errorMessage = data?.message || 'Recurso não encontrado.';
            } else if (response.status === 400) {
                if (data?.errors && Array.isArray(data.errors)) {
                    // Tenta extrair a mensagem de erro do array de erros do express-validator
                    errorMessage = data.errors.map(err => err.message || Object.values(err)[0]).join(' ');
                } else {
                     errorMessage = data?.message || 'Pedido inválido. Verifique os dados enviados.';
                }
            } else if (response.status === 403) {
                 errorMessage = data?.message || 'Acesso negado.';
            } else if (response.status >= 500) {
                 errorMessage = data?.message || 'Erro interno no servidor. Tente novamente mais tarde.';
            }

            const error = new Error(errorMessage);
            error.status = response.status; // Adiciona o status ao erro
            error.data = data; // Adiciona os dados completos da resposta de erro (se houver)
            throw error; // Lança o erro para ser capturado pelo chamador
        }

        // Se tudo correu bem, retorna os dados (JSON ou texto)
        return data;

    } catch (error) {
        // Trata erros de rede (fetch falhou completamente)
        if (error instanceof TypeError) { 
             console.error(`API Network Error on ${endpoint}:`, error);
             throw new Error('Não foi possível conectar ao servidor. Verifique a sua conexão.');
        }

        // Outros erros inesperados durante o fetch ou processamento
        console.error(`API Error on ${endpoint}:`, error);
        throw error;
    }
}

// --- ROTAS PÚBLICAS ---
export const registerEmpresa = (empresaData) => request('/empresas/register', { method: 'POST', body: JSON.stringify(empresaData) }, true);
export const loginUser = (email, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }, true);
export const requestPasswordReset = (email) => request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }, true);

// --- ROTAS PROTEGIDAS ---
export const fetchRegioes = () => request('/regioes');
export const fetchPlacas = (params) => request(`/placas?${params.toString()}`);
export const fetchPlacaById = (id) => request(`/placas/${id}`);
export const addPlaca = (formData) => request('/placas', { method: 'POST', body: formData });
export const updatePlaca = (id, formData) => request(`/placas/${id}`, { method: 'PUT', body: formData });
export const deletePlaca = (id) => request(`/placas/${id}`, { method: 'DELETE' });
export const togglePlacaDisponibilidade = (id) => request(`/placas/${id}/disponibilidade`, { method: 'PATCH' });
export const fetchPlacaLocations = () => request('/placas/locations');
export const createRegiao = (data) => request('/regioes', { method: 'POST', body: JSON.stringify(data) });
// CORRIGIDO: Uso de template literal (backticks)
export const updateRegiao = (id, data) => request(`/regioes/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteRegiao = (id) => request(`/regioes/${id}`, { method: 'DELETE' });

// --- Rotas de Utilizador ---
export const fetchUserData = () => request('/user/me');
export const updateUserData = (data) => request('/user/me', { method: 'PUT', body: JSON.stringify(data) });
export const fetchEmpresaData = () => request('/user/me/empresa');
export const regenerateApiKey = (password) => request('/user/me/empresa/regenerate-api-key', {
    method: 'POST',
    body: JSON.stringify({ password })
});

// --- Rotas de Clientes ---
export const fetchClientes = () => request('/clientes');
export const createCliente = (formData) => request('/clientes', { method: 'POST', body: formData });
// CORRIGIDO: Uso de template literal (backticks)
export const updateCliente = (id, formData) => request(`/clientes/${id}`, { method: 'PUT', body: formData });
export const deleteCliente = (id) => request(`/clientes/${id}`, { method: 'DELETE' });

// --- NOVAS ROTAS DE ALUGUEIS ---
export const createAluguel = (aluguelData) => request('/alugueis', {
    method: 'POST',
    body: JSON.stringify(aluguelData)
});
// CORRIGIDO: Uso de template literal (backticks)
export const deleteAluguel = (aluguelId) => request(`/alugueis/${aluguelId}`, {
    method: 'DELETE'
});
export const fetchAlugueisByPlaca = (placaId) => request(`/alugueis/placa/${placaId}`);

// --- Rotas de Admin ---
export const fetchAllUsers = () => request('/admin/users');
// CORRIGIDO: Uso de template literal (backticks)
export const updateUserRole = (id, role) => request(`/admin/users/${id}/role`, { method: 'PUT', body: JSON.stringify({ role }) });
export const deleteUser = (id) => request(`/admin/users/${id}`, { method: 'DELETE' });
export const createUser = (userData) => request('/admin/users', { method: 'POST', body: JSON.stringify(userData) });

// --- Rotas de Relatórios ---
export const fetchPlacasPorRegiaoReport = () => request('/relatorios/placas-por-regiao');
export const fetchDashboardSummary = () => request('/relatorios/dashboard-summary');