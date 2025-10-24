// utils/events.js

/**
 * Cria um gestor para adicionar e remover event listeners facilmente.
 * @returns {{ add: (element: EventTarget | null, type: string, handler: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) => void, removeAll: () => void }}
 */
export function createListenerManager() {
    /** @type {{element: EventTarget, type: string, handler: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions}[]} */
    const listeners = [];

    /**
     * Adiciona um event listener e guarda a referência para remoção posterior.
     * @param {EventTarget | null} element - O elemento ao qual adicionar o listener.
     * @param {string} type - O tipo de evento (ex: 'click').
     * @param {EventListenerOrEventListenerObject} handler - A função handler.
     * @param {boolean | AddEventListenerOptions} [options] - Opções do listener.
     */
    function add(element, type, handler, options = false) {
        if (!element) {
             console.warn(`[ListenerManager] Tentativa de adicionar listener a elemento nulo para o evento "${type}".`);
             return;
        }
        try {
            element.addEventListener(type, handler, options);
            listeners.push({ element, type, handler, options });
            // console.log(`[ListenerManager] Listener added: ${type} on`, element); // Debug
        } catch (error) {
             console.error(`[ListenerManager] Erro ao adicionar listener "${type}":`, error, "on element:", element);
        }
    }

    /**
     * Remove todos os listeners adicionados através deste gestor.
     */
    function removeAll() {
        // console.log(`[ListenerManager] Removing ${listeners.length} listeners...`); // Debug
        listeners.forEach(({ element, type, handler, options }) => {
            try {
                // Verifica se o elemento ainda existe antes de remover (mais seguro)
                if (element && typeof element.removeEventListener === 'function') {
                    element.removeEventListener(type, handler, options);
                     // console.log(`[ListenerManager] Listener removed: ${type} on`, element); // Debug
                }
            } catch (error) {
                 console.error(`[ListenerManager] Erro ao remover listener "${type}":`, error, "on element:", element);
            }
        });
        listeners.length = 0; // Limpa o array
    }

    return { add, removeAll };
}