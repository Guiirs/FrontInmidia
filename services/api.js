import { API_BASE_URL } from '../utils/config.js';

async function request(endpoint, options = {}, isPublic = false) {
    const token = localStorage.getItem('token');
    const isFormData = options.body instanceof FormData;

    const config = {
        ...options,
        headers: {
            // Não define Content-Type se for FormData, o browser faz isso
            ...(!isFormData && { 'Content-Type': 'application/json' }),
            // Adiciona Authorization se não for pública e houver token
            ...(!isPublic && token && { 'Authorization': `Bearer ${token}` }),
            // Permite headers customizados
            ...options.headers,
        },
    };

    try {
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

        // Tenta obter os dados da resposta (geralmente JSON)
        let data;
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
            try {
                data = await response.json();
            } catch (jsonError) {
                // Se a resposta deveria ser JSON mas não é válida
                console.error(`API Error on ${endpoint}: Resposta JSON inválida. Status: ${response.status}`, jsonError);
                throw new Error('Ocorreu um erro de comunicação com o servidor (resposta inválida).');
            }
        } else {
             // Se não for JSON, tenta ler como texto (útil para debug ou erros de servidor inesperados)
             const textResponse = await response.text();
             console.warn(`API Warning on ${endpoint}: Resposta não é JSON. Status: ${response.status}. Body: ${textResponse.substring(0, 100)}...`);
             // Se a resposta não foi OK, lança erro com o texto, senão retorna o texto (ou null)
             if (!response.ok) {
                 throw new Error(textResponse || `Erro ${response.status}: ${response.statusText}`);
             }
             data = textResponse; // Ou pode decidir retornar null/undefined se só espera JSON
        }


        // Se a resposta não for OK (status >= 400)
        if (!response.ok) {
            // Tenta usar a mensagem do backend (se for JSON), senão uma mensagem genérica
            let errorMessage = data?.message // Se data for um objeto com message
                               || (typeof data === 'string' ? data : null) // Se data for a string de erro
                               || `Erro ${response.status}: ${response.statusText}`; // Fallback

            // Mensagens mais amigáveis para erros comuns
            if (response.status === 404) {
                errorMessage = data?.message || 'Recurso não encontrado.';
            } else if (response.status === 400) {
                // Tenta extrair erros de validação do backend (se vierem como array 'errors')
                if (data?.errors && Array.isArray(data.errors)) {
                    errorMessage = data.errors.map(err => Object.values(err)[0]).join(' ');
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
        // Se já for um erro lançado por nós (com mensagem específica), relança-o
        if (error instanceof Error && (error.message.includes('Sessão expirada') || error.message.includes('comunicação com o servidor'))) {
            console.error(`API Request Failed (${endpoint}):`, error.message);
            throw error;
        }
        // Trata erros de rede (fetch falhou completamente)
        if (error instanceof TypeError) { // TypeError geralmente indica falha de rede
             console.error(`API Network Error on ${endpoint}:`, error);
             throw new Error('Não foi possível conectar ao servidor. Verifique a sua conexão.');
        }

        // Outros erros inesperados durante o fetch ou processamento (incluindo erros lançados por !response.ok)
        console.error(`API Error on ${endpoint}:`, error);
        // Relança o erro (que já deve ser uma instância de Error com uma mensagem útil)
        throw error;
    }
}

// --- ROTAS PÚBLICAS ---
export const registerEmpresa = (empresaData) => request('/empresas/register', { method: 'POST', body: JSON.stringify(empresaData) }, true);
export const loginUser = (email, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }, true);
export const requestPasswordReset = (email) => request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }, true);

// --- ROTAS PROTEGIDAS ---
// (As definições das rotas permanecem as mesmas)
export const fetchRegioes = () => request('/regioes');
export const fetchPlacas = (params) => request(`/placas?${params.toString()}`);
export const fetchPlacaById = (id) => request(`/placas/${id}`);
export const addPlaca = (formData) => request('/placas', { method: 'POST', body: formData });
export const updatePlaca = (id, formData) => request(`/placas/${id}`, { method: 'PUT', body: formData });
export const deletePlaca = (id) => request(`/placas/${id}`, { method: 'DELETE' });
export const togglePlacaDisponibilidade = (id) => request(`/placas/${id}/disponibilidade`, { method: 'PATCH' });
export const fetchPlacaLocations = () => request('/placas/locations');
export const createRegiao = (data) => request('/regioes', { method: 'POST', body: JSON.stringify(data) });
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
export const updateCliente = (id, formData) => request(`/clientes/${id}`, { method: 'PUT', body: formData });
export const deleteCliente = (id) => request(`/clientes/${id}`, { method: 'DELETE' });

// --- NOVAS ROTAS DE ALUGUEIS ---
export const createAluguel = (aluguelData) => request('/alugueis', {
    method: 'POST',
    body: JSON.stringify(aluguelData)
});
export const deleteAluguel = (aluguelId) => request(`/alugueis/${aluguelId}`, {
    method: 'DELETE'
});
export const fetchAlugueisByPlaca = (placaId) => request(`/alugueis/placa/${placaId}`);

// --- Rotas de Admin ---
export const fetchAllUsers = () => request('/admin/users');
export const updateUserRole = (id, role) => request(`/admin/users/${id}/role`, { method: 'PUT', body: JSON.stringify({ role }) });
export const deleteUser = (id) => request(`/admin/users/${id}`, { method: 'DELETE' });
export const createUser = (userData) => request('/admin/users', { method: 'POST', body: JSON.stringify(userData) });

// --- Rotas de Relatórios ---
export const fetchPlacasPorRegiaoReport = () => request('/relatorios/placas-por-regiao');
export const fetchDashboardSummary = () => request('/relatorios/dashboard-summary');