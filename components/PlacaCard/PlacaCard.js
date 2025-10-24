// components/PlacaCard/PlacaCard.js

// <<< NOVO: Importa a função getImageUrl >>>
import { getImageUrl } from '../../utils/helpers.js';

/**
 * Calcula informações de status e botões com base nos dados da placa.
 * @param {object} placa - O objeto placa vindo da API.
 * @returns {object} - Objeto com { statusText, statusClass, clienteInfoHTML, toggleButtonIcon, toggleButtonTitle, toggleButtonDisabled, toggleButtonDisabledTitle }
 */
function getStatusInfo(placa) {
    // Desestrutura os campos relevantes da placa
    const { disponivel, cliente_nome, aluguel_data_fim } = placa;
    let statusText = '';
    let statusClass = '';
    let clienteInfoHTML = '';
    let toggleButtonDisabled = false; // Botão de toggle (manutenção) desabilitado?

    // 1. Verifica se está alugada (tem cliente e data fim)
    if (cliente_nome && aluguel_data_fim) {
        statusText = 'Alugada';
        statusClass = 'placa-card__status--alugada';
        toggleButtonDisabled = true; // Desabilita botão de manutenção se estiver alugada

        // Tenta formatar a data de fim do aluguel
        try {
             // Assume formato 'YYYY-MM-DDTHH:mm:ss.sssZ' ou 'YYYY-MM-DD HH:mm:ss'
             const dataFimObj = new Date(aluguel_data_fim);
             // Formata para DD/MM/YYYY (ajusta para UTC para evitar problemas de fuso horário na formatação)
             const dia = String(dataFimObj.getUTCDate()).padStart(2, '0');
             const mes = String(dataFimObj.getUTCMonth() + 1).padStart(2, '0'); // Mês é 0-indexado
             const ano = dataFimObj.getUTCFullYear();
             const dataFimFormatada = `${dia}/${mes}/${ano}`;

             clienteInfoHTML = `
                <p class="placa-card__cliente-info">
                    <i class="fas fa-user-tie"></i>
                    <span>${cliente_nome} (Até ${dataFimFormatada})</span>
                </p>
             `;
        } catch (e) {
             console.error("Erro ao formatar data do aluguel:", aluguel_data_fim, e);
             // Fallback se a data for inválida
             clienteInfoHTML = `
                <p class="placa-card__cliente-info">
                    <i class="fas fa-user-tie"></i>
                    <span>${cliente_nome}</span>
                </p>
             `;
        }

    }
    // 2. Se não está alugada, verifica se está marcada como indisponível (manutenção)
    else if (!disponivel) {
        statusText = 'Em Manutenção';
        statusClass = 'placa-card__status--manutencao';
        // toggleButtonDisabled permanece false (pode tirar de manutenção)
    }
    // 3. Caso contrário, está disponível
    else {
        statusText = 'Disponível';
        statusClass = 'placa-card__status--disponivel';
        // toggleButtonDisabled permanece false (pode colocar em manutenção)
    }

    // Lógica do ícone e título do botão de toggle (manutenção)
    const toggleButtonIcon = disponivel ? 'fa-eye-slash' : 'fa-eye'; // Ícone muda se está disponível ou não
    const toggleButtonTitle = disponivel ? 'Colocar em Manutenção' : 'Tirar de Manutenção';
    // Adiciona informação extra ao título se o botão estiver desabilitado (por estar alugada)
    const toggleButtonDisabledTitle = toggleButtonDisabled ? "Não é possível alterar (placa alugada)" : toggleButtonTitle;

    // Retorna todas as informações calculadas
    return { statusText, statusClass, clienteInfoHTML, toggleButtonIcon, toggleButtonTitle, toggleButtonDisabled, toggleButtonDisabledTitle };
}


/**
 * Gera o HTML para um card de placa.
 * @param {object} placa - O objeto placa vindo da API.
 * @returns {string} - O HTML do card.
 */
export default function PlacaCard(placa) {
    // Desestrutura campos básicos da placa
    const { id, numero_placa, nomeDaRua, imagem, regiao, disponivel } = placa;

    // Define a URL do placeholder
    const placeholderUrl = '/assets/img/placeholder.png';

    // <<< ALTERADO: Usa a função getImageUrl importada >>>
    // Passa o campo 'imagem' da placa e a URL do placeholder
    const imageUrl = getImageUrl(imagem, placeholderUrl);

    // Obtém as informações de status e botões calculadas
    const {
        statusText,
        statusClass,
        clienteInfoHTML,
        toggleButtonIcon,
        toggleButtonTitle,
        toggleButtonDisabled,
        toggleButtonDisabledTitle
    } = getStatusInfo(placa);

    // Obtém o nome da região (pode vir como string ou dentro de um objeto)
    const nomeRegiao = (typeof regiao === 'object' && regiao?.nome) ? regiao.nome : (regiao || 'Sem região');

    // Retorna o HTML final do card
    return `
        <div class="placa-card" data-placa-id="${id}" data-link="/placas/${id}" style="cursor: pointer;">
            <div class="placa-card__image-wrapper">
                <img src="${imageUrl}" alt="Imagem da Placa ${numero_placa || 'N/A'}" class="placa-card__image" onerror="this.onerror=null;this.src='${placeholderUrl}';">
            </div>
            <div class="placa-card__content">
                <div class="placa-card__header">
                    <h3 class="placa-card__numero">${numero_placa || 'N/A'}</h3>
                    <span class="placa-card__status ${statusClass}">${statusText}</span>
                </div>

                ${clienteInfoHTML}

                <p class="placa-card__location ${clienteInfoHTML ? 'placa-card__location--with-client' : ''}">
                    <i class="fas fa-map-marker-alt"></i>
                    <span>${nomeDaRua || 'Endereço não informado'}</span>
                </p>

                <div class="placa-card__footer">
                    <span class="placa-card__regiao">${nomeRegiao}</span>
                    <div class="placa-card__actions">
                        <button
                            class="placa-card__action-button placa-card__action-button--toggle placa-card__action-button--${disponivel ? 'disponivel' : 'indisponivel'}"
                            title="${toggleButtonDisabledTitle}"
                            data-placa-id="${id}"
                            aria-label="${toggleButtonDisabledTitle}"
                            ${toggleButtonDisabled ? 'disabled' : ''}
                        >
                            <i class="fas ${toggleButtonIcon}"></i>
                        </button>
                        <button class="placa-card__action-button placa-card__action-button--edit" title="Editar" aria-label="Editar Placa"><i class="fas fa-pencil-alt"></i></button>
                        <button class="placa-card__action-button placa-card__action-button--delete" title="Apagar" aria-label="Apagar Placa"><i class="fas fa-trash"></i></button>
                    </div>
                </div>
            </div>
        </div>
    `;
}