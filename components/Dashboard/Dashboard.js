// frontend/js/ui.js
import { createPlacaCard } from '../components/PlacaCard/PlacaCard.js';
import { getState } from './state.js';
import { ITEMS_PER_PAGE } from './config.js';


export function renderPlacas(placasToRender) {
    const container = document.getElementById('placas-container');
    if (!container) return;
    container.innerHTML = '';

    const state = getState();

    if (placasToRender && placasToRender.length > 0) {
        placasToRender.forEach((placa, index) => {
            const itemNumber = (state.currentPage - 1) * ITEMS_PER_PAGE + index + 1;
            const cardElement = createPlacaCard(placa, itemNumber);
            container.appendChild(cardElement);
        });
    } else {
        container.innerHTML = '<p style="text-align:center;">Nenhuma placa encontrada.</p>';
    }
}