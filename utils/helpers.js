// utils/helpers.js
// Removida a importação de API_BASE_URL daqui, pois não é mais usada diretamente pela função.
// import { API_BASE_URL } from './config.js';

// <<< NOVO: Defina a URL pública do seu bucket R2 aqui >>>
// Obtida do seu ficheiro .env do backend
const R2_PUBLIC_URL = 'https://pub-a7928cc212cd43008627cd87e0ecdf91.r2.dev';

/**
 * Gera a URL correta para uma imagem, considerando URLs absolutas (http/https)
 * e nomes/caminhos relativos que serão prefixados com a R2_PUBLIC_URL.
 *
 * @param {string | null | undefined} imagePathOrUrl - O nome/caminho relativo (ex: 'nome.jpg', 'pasta/nome.jpg') ou URL absoluta da imagem vinda da API.
 * @param {string} placeholderUrl - A URL para uma imagem placeholder caso a original não exista ou falhe.
 * @returns {string} - A URL final da imagem a ser usada no src.
 */
export function getImageUrl(imagePathOrUrl, placeholderUrl) {
    if (!imagePathOrUrl) {
        return placeholderUrl; // Retorna placeholder se não houver imagem
    }

    const path = String(imagePathOrUrl); // Garante que é string

    // Verifica se já é uma URL absoluta
    if (path.startsWith('http://') || path.startsWith('https://')) {
        // Se já for absoluta (talvez de outra fonte), usa-a diretamente
        return path;
    }

    // <<< ALTERADO: Usa R2_PUBLIC_URL em vez de API_BASE_URL >>>
    // Se não for absoluta, assume que é um nome/caminho relativo no bucket R2.
    // Garante que não haja barras duplicadas ao juntar.
    const cleanBase = R2_PUBLIC_URL.endsWith('/') ? R2_PUBLIC_URL.slice(0, -1) : R2_PUBLIC_URL;
    const cleanPath = path.startsWith('/') ? path.slice(1) : path; // Remove barra inicial do path, se houver

    // Retorna a URL pública completa do R2
    return `${cleanBase}/${cleanPath}`;
}

// Poderia adicionar outras funções auxiliares aqui no futuro (ex: formatar datas, etc.)