// utils/helpers.js

// --- Configurações R2 ---
// Certifique-se de que estas constantes estão definidas e corretas.
const R2_PUBLIC_URL = 'https://pub-a7928cc212cd43008627cd87e0ecdf91.r2.dev';
const R2_BASE_PATH = 'inmidia-uploads-sistema/'; // Garanta a barra no final

// --- Funções Auxiliares ---

/**
 * Valida se as constantes de configuração R2 estão definidas.
 * Lança um erro se alguma estiver em falta.
 */
function validateR2Config() {
    if (typeof R2_PUBLIC_URL !== 'string' || !R2_PUBLIC_URL.trim()) {
        const errorMsg = '[Helpers] Configuração inválida: R2_PUBLIC_URL não está definida ou está vazia.';
        console.error(errorMsg);
        throw new Error(errorMsg); // Interrompe a execução se a configuração base estiver errada
    }
    if (typeof R2_BASE_PATH !== 'string') { // Permite R2_BASE_PATH vazia, mas deve ser string
        console.warn('[Helpers] Configuração: R2_BASE_PATH não é uma string. Assumindo caminho raiz "/".');
        // Não lançamos erro aqui, podemos assumir "" como raiz, mas é bom avisar.
        // Se R2_BASE_PATH for essencial, pode lançar um erro aqui também.
    }
}

/**
 * Junta segmentos de URL/caminho de forma segura, evitando barras duplicadas.
 * @param {...string} segments - Os segmentos a juntar.
 * @returns {string} - O caminho/URL resultante.
 */
function joinUrlSegments(...segments) {
    return segments
        .map((segment, index) => {
            // Garante que é string
            let currentSegment = String(segment || '');
            // Remove barra inicial (exceto no primeiro segmento)
            if (index > 0 && currentSegment.startsWith('/')) {
                currentSegment = currentSegment.slice(1);
            }
            // Remove barra final (exceto no último segmento, a menos que seja só "/")
            if (index < segments.length - 1 && currentSegment.endsWith('/') && currentSegment.length > 1) {
                currentSegment = currentSegment.slice(0, -1);
            }
            // Garante barra final no último segmento se não for vazio
            if (index === segments.length - 1 && !currentSegment.endsWith('/') && currentSegment !== '') {
               // Não adiciona barra no último segmento (nome do ficheiro)
            } else if (index < segments.length - 1 && !currentSegment.endsWith('/') && currentSegment !== '') {
                 currentSegment += '/'; // Adiciona barra entre segmentos
            }

            return currentSegment;
        })
        .join(''); // Junta sem separador extra, pois já adicionámos as barras
}


// --- Função Principal getImageUrl ---

/**
 * Gera a URL correta para uma imagem, considerando URLs absolutas e relativas (R2),
 * com validação e logs adicionais.
 *
 * @param {string | null | undefined} imagePathOrUrl - O nome/caminho relativo (ex: 'nome.jpg') ou URL absoluta.
 * @param {string} placeholderUrl - A URL para uma imagem placeholder.
 * @returns {string} - A URL final da imagem a ser usada no src.
 */
export function getImageUrl(imagePathOrUrl, placeholderUrl) {
    const logPrefix = '[getImageUrl]';
    console.log(`${logPrefix} Input recebido:`, imagePathOrUrl);

    // 0. Valida Placeholder (necessário para fallback)
    if (typeof placeholderUrl !== 'string' || !placeholderUrl.trim()) {
        console.error(`${logPrefix} Erro Crítico: placeholderUrl inválido fornecido.`);
        // Retorna uma string vazia ou um placeholder padrão hardcoded se necessário
        return '/assets/img/placeholder.png'; // Exemplo de fallback interno
    }

    // 1. Valida Input Principal
    if (typeof imagePathOrUrl !== 'string' || !imagePathOrUrl.trim()) {
        console.warn(`${logPrefix} Input inválido (não é string ou está vazio). A usar placeholder.`);
        return placeholderUrl;
    }

    const path = imagePathOrUrl.trim(); // Usa a versão sem espaços extra

    try {
        // 2. Valida Configuração R2 (só precisa ser feito uma vez, mas aqui garante)
        validateR2Config();

        // 3. Verifica se é URL Absoluta
        if (path.startsWith('http://') || path.startsWith('https://')) {
            console.log(`${logPrefix} Input parece ser uma URL absoluta.`);
            // Opcional: Tentar validar a URL
            try {
                new URL(path); // Tenta analisar a URL
                console.log(`${logPrefix} URL absoluta validada: ${path}`);
                return path; // Retorna a URL absoluta diretamente
            } catch (urlError) {
                console.warn(`${logPrefix} URL absoluta fornecida é inválida (${urlError.message}). A usar placeholder.`);
                return placeholderUrl;
            }
        }

        // 4. Constrói URL Relativa (R2)
        console.log(`${logPrefix} Input tratado como caminho relativo R2.`);

        // Garante que R2_BASE_PATH é seguro (caso não seja string na validação)
        const safeBasePath = (typeof R2_BASE_PATH === 'string') ? R2_BASE_PATH : '';

        // Usa a função joinUrlSegments para montar a URL final
        // Passa R2_PUBLIC_URL, o base path seguro, e o nome/caminho da imagem
        const finalUrl = joinUrlSegments(R2_PUBLIC_URL, safeBasePath, path);

        console.log(`${logPrefix} URL R2 gerada: ${finalUrl}`);
        return finalUrl;

    } catch (error) {
        // Captura erros (ex: falha na validação da config R2)
        console.error(`${logPrefix} Erro ao processar a URL da imagem: ${error.message}. A usar placeholder.`);
        return placeholderUrl;
    }
}

// --- Outras Funções Auxiliares ---

/**
 * Formata uma data (ex: vinda da API) para DD/MM/YYYY.
 * Trata casos de datas inválidas ou nulas.
 * @param {string | Date | null | undefined} dateInput - A data a formatar.
 * @param {string} [defaultValue='N/A'] - Valor a retornar se a data for inválida.
 * @returns {string} - A data formatada ou o valor padrão.
 */
export function formatDate(dateInput, defaultValue = 'N/A') {
    if (!dateInput) return defaultValue;

    try {
        // Tenta criar um objeto Date. Adiciona 'Z' se for ISO string sem timezone
        // para interpretar como UTC e evitar problemas de fuso horário local.
        const dateStr = String(dateInput);
        const dateObj = new Date(dateStr.includes('T') && !dateStr.endsWith('Z') ? dateStr + 'Z' : dateStr);

        // Verifica se a data é válida
        if (isNaN(dateObj.getTime())) {
            console.warn(`[formatDate] Data inválida recebida:`, dateInput);
            return defaultValue;
        }

        // Obtém dia, mês e ano em UTC para consistência
        const dia = String(dateObj.getUTCDate()).padStart(2, '0');
        const mes = String(dateObj.getUTCMonth() + 1).padStart(2, '0'); // Mês é 0-indexado
        const ano = dateObj.getUTCFullYear();

        return `${dia}/${mes}/${ano}`;

    } catch (error) {
        console.error(`[formatDate] Erro ao formatar data:`, dateInput, error);
        return defaultValue;
    }
}

// Poderia adicionar mais funções aqui (ex: formatar moeda, etc.)