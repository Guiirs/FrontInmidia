// pages/Map/Map.js
import { fetchPlacaLocations } from '../../services/api.js';
import { showToast } from '../../utils/ui.js';
// Importa o gestor de listeners
import { createListenerManager } from '../../utils/events.js';
// Importa Spinner para usar no placeholder
import Spinner from '../../components/Spinner/Spinner.js';

// A função que retorna o HTML estático, incluindo um placeholder
export default function MapPage() {
    return `
        <div class="map-page">
            <div id="map-container" class="map-page__container">
                <div id="map-placeholder" style="display: flex; justify-content: center; align-items: center; height: 100%;">
                    ${Spinner('A carregar mapa...')}
                </div>
            </div>
        </div>
    `;
}

/**
 * Configura a lógica da página do Mapa.
 * @returns {() => void} - A função de cleanup.
 */
export async function setupMapPage() {
    // Cria uma instância do gestor
    const listenerManager = createListenerManager();
    const mapContainer = document.getElementById('map-container');
    const mapPlaceholder = document.getElementById('map-placeholder');
    let map = null; // Variável para guardar a instância do mapa Leaflet
    let markerGroup = null; // Variável para guardar o grupo de marcadores
    let resizeObserver = null; // Para observar mudanças no tamanho do container

    // Verifica se Leaflet (L) está carregado
    if (typeof L === 'undefined') {
        if (mapPlaceholder) {
             mapPlaceholder.innerHTML = `<div class="dashboard-page__error">Erro ao carregar a biblioteca do mapa.</div>`;
        }
        console.error("[MapPage] Leaflet (L) is not loaded.");
        return () => { console.log("[MapPage] Cleanup skipped (Leaflet not loaded)."); }; // Retorna cleanup vazio
    }

    /**
     * Inicializa a instância do mapa Leaflet.
     */
    function initializeMap() {
        if (!mapContainer) {
            console.error("[MapPage] Map container element not found.");
            return false; // Falha na inicialização
        }
        try {
            // Remove instância anterior se existir (segurança extra)
            if (map) {
                map.remove();
                map = null;
            }
             // Limpa o ID interno do Leaflet se existir
             if (mapContainer._leaflet_id) {
                 mapContainer._leaflet_id = null;
                 delete mapContainer._leaflet_map; // Remove referência interna
             }

            // Cria o mapa
            map = L.map(mapContainer).setView([-14.235, -51.925], 4); // Centro Brasil, zoom inicial
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            }).addTo(map);

            console.log("[MapPage] Leaflet map initialized.");
            return true; // Sucesso

        } catch (mapError) {
            console.error("[MapPage] Erro ao inicializar o mapa Leaflet:", mapError);
            if (mapPlaceholder) {
                mapPlaceholder.innerHTML = `<div class="dashboard-page__error">Erro ao inicializar o mapa.<br><small>${mapError.message}</small></div>`;
            }
            return false; // Falha
        }
    }

    /**
     * Carrega as localizações das placas da API e adiciona marcadores ao mapa.
     */
    async function loadPlacaMarkers() {
        if (!map) {
            console.warn("[MapPage] Tentativa de carregar marcadores sem mapa inicializado.");
            return; // Não faz nada se o mapa não inicializou
        }

        // Limpa marcadores anteriores (se existirem)
        if (markerGroup) {
            markerGroup.clearLayers();
        } else {
            markerGroup = L.featureGroup().addTo(map); // Cria e adiciona ao mapa na primeira vez
        }

        try {
            const locations = await fetchPlacaLocations();

            if (!locations || locations.length === 0) {
                showToast('Nenhuma localização de placa encontrada para exibir no mapa.', 'info');
                if (mapPlaceholder) mapPlaceholder.style.display = 'none'; // Esconde spinner mesmo sem marcadores
                return;
            }

            let validMarkersCount = 0;
            locations.forEach(placa => {
                // Verifica coordenadas
                if (placa.coordenadas && placa.coordenadas.includes(',')) {
                    const coords = placa.coordenadas.split(',').map(coord => parseFloat(coord.trim()));
                    const [lat, lng] = coords;

                    if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
                        const marker = L.marker([lat, lng]);
                        // <<< ALTERAÇÃO AQUI: Usa placa._id para o link >>>
                        marker.bindPopup(`
                            <h4>Placa: ${placa.numero_placa || 'N/A'}</h4>
                            <p>${placa.nomeDaRua || 'Endereço não informado'}</p>
                            {/* Usa _id que vem do backend Mongoose */}
                            <a href="/placas/${placa._id}" data-link style="font-weight: 500;">Ver Detalhes</a>
                        `);
                        markerGroup.addLayer(marker);
                        validMarkersCount++;
                    } else {
                         console.warn(`[MapPage] Coordenadas inválidas para placa _id ${placa._id}: ${placa.coordenadas}`); // Log usa _id
                    }
                } else {
                     console.warn(`[MapPage] Coordenadas ausentes/mal formatadas para placa _id ${placa._id}`); // Log usa _id
                }
            });

            console.log(`[MapPage] Added ${validMarkersCount} valid markers.`);

            // Ajusta o zoom do mapa se houver marcadores válidos
            if (validMarkersCount > 0) {
                map.fitBounds(markerGroup.getBounds().pad(0.1)); // Ajusta com padding
            } else {
                 // Se não houver marcadores, mantém a visão inicial (Brasil)
                 map.setView([-14.235, -51.925], 4);
                 showToast('Nenhuma placa com coordenadas válidas encontrada.', 'info');
            }

            // Esconde o placeholder após carregar
            if (mapPlaceholder) mapPlaceholder.style.display = 'none';

        } catch (error) {
            showToast('Erro ao carregar as localizações das placas.', 'error');
            console.error("[MapPage] Erro em loadPlacaMarkers:", error);
            if (mapPlaceholder) {
                mapPlaceholder.innerHTML = `<div class="dashboard-page__error">Erro ao carregar dados do mapa.<br><small>${error.message}</small></div>`;
                mapPlaceholder.style.display = 'flex'; // Garante que erro seja visível
            }
        }
    }

    // --- Inicialização e Gestão de Tamanho ---

    // Tenta inicializar o mapa
    const mapInitialized = initializeMap();

    if (mapInitialized && map) {
        // Usa ResizeObserver para invalidar o tamanho do mapa se o container mudar
        if (typeof ResizeObserver !== 'undefined') {
            resizeObserver = new ResizeObserver(() => {
                // Adiciona um pequeno delay para garantir que o layout estabilizou
                setTimeout(() => {
                     if (map) {
                         map.invalidateSize();
                         console.log("[MapPage] Map size invalidated (ResizeObserver).");
                     }
                }, 100);
            });
            if (mapContainer) resizeObserver.observe(mapContainer);
        } else {
            // Fallback para resize da janela (menos ideal)
            const handleWindowResize = () => {
                if (map) map.invalidateSize();
            };
            listenerManager.add(window, 'resize', handleWindowResize);
            console.log("[MapPage] Using window resize listener as fallback for invalidateSize.");
        }

        // Carrega os marcadores após um pequeno delay para garantir renderização inicial
        const loadMarkersTimeout = setTimeout(() => {
             // Invalida o tamanho uma vez antes de carregar marcadores, garantindo dimensões corretas
             if(map) map.invalidateSize();
             loadPlacaMarkers();
        }, 150); // Aumentado ligeiramente o delay

        // Retorna a função de limpeza
        return () => {
            console.log("[MapPage] Cleaning up map instance, observer, and listeners...");
            clearTimeout(loadMarkersTimeout); // Cancela carregamento de marcadores se ainda não ocorreu

            // Desconecta o ResizeObserver
            if (resizeObserver) {
                resizeObserver.disconnect();
                resizeObserver = null;
            }
            // Remove listeners adicionados pelo manager (ex: fallback de resize)
            listenerManager.removeAll();

            // Remove a instância do mapa Leaflet
            if (map) {
                map.remove();
                map = null;
            }
            // Limpa o conteúdo do container e ID interno do Leaflet
            if (mapContainer) {
                mapContainer.innerHTML = ''; // Limpa o container
                mapContainer._leaflet_id = null;
                delete mapContainer._leaflet_map;
            }
            markerGroup = null; // Limpa referência ao grupo
        };

    } else {
        // Se o mapa não inicializou, retorna cleanup vazio
        return () => { console.log("[MapPage] Cleanup skipped (map initialization failed)."); };
    }
}