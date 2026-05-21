import { create } from 'zustand';
import { Zone, Place, VoteType, GeoPoint, GeoPolygon } from '@/types';
import { databaseService } from '@/services';

interface MapState {
  zones: Zone[];
  places: Place[];
  selectedZone: Zone | null;
  selectedPlace: Place | null;
  userLocation: GeoPoint | null;
  isLoading: boolean;
  error: string | null;

  fetchZones: (city?: string) => Promise<void>;
  fetchPlaces: (city?: string) => Promise<void>;
  setSelectedZone: (zone: Zone | null) => void;
  setSelectedPlace: (place: Place | null) => void;
  setUserLocation: (location: GeoPoint | null) => void;
  castVote: (zoneId: string, voteType: VoteType) => Promise<void>;
  createZone: (zone: { name: string; geometry: GeoPolygon; city?: string }) => Promise<Zone>;
  setupRealtimeSubscriptions: () => () => void;
  clearError: () => void;
}

export const useMapStore = create<MapState>((set, get) => {
  return {
    zones: [],
    places: [],
    selectedZone: null,
    selectedPlace: null,
    userLocation: null,
    isLoading: false,
    error: null,

    fetchZones: async (city) => {
      set({ isLoading: true, error: null });
      try {
        const zones = await databaseService.fetchZones(city);
        set({ zones, isLoading: false });
        
        // If the currently selected zone is updated, refresh it in state
        const currentSelected = get().selectedZone;
        if (currentSelected) {
          const updatedSelected = zones.find((z) => z.id === currentSelected.id);
          if (updatedSelected) {
            set({ selectedZone: updatedSelected });
          }
        }
      } catch (error: any) {
        set({ error: error.message || 'Error al cargar zonas.', isLoading: false });
      }
    },

    fetchPlaces: async (city) => {
      set({ isLoading: true, error: null });
      try {
        const places = await databaseService.fetchPlaces(city);
        set({ places, isLoading: false });
      } catch (error: any) {
        set({ error: error.message || 'Error al cargar lugares de interés.', isLoading: false });
      }
    },

    setSelectedZone: (zone) => set({ selectedZone: zone }),
    setSelectedPlace: (place) => set({ selectedPlace: place }),
    setUserLocation: (location) => set({ userLocation: location }),

    castVote: async (zoneId, voteType) => {
      set({ error: null });
      try {
        await databaseService.castVote(zoneId, voteType);
        // Optimistic update of local votes if needed, or rely on realtime trigger
        // However, standard users don't see their own vote instantly without querying,
        // let's fetch user vote to verify or let the realtime database subscription trigger update.
      } catch (error: any) {
        set({ error: error.message || 'Error al registrar voto.' });
        throw error;
      }
    },

    createZone: async (zone) => {
      set({ isLoading: true, error: null });
      try {
        const newZone = await databaseService.createZone(zone);
        set({ isLoading: false });
        return newZone;
      } catch (error: unknown) {
        const errMsg = error instanceof Error ? error.message : 'Error al proponer la zona.';
        set({ error: errMsg, isLoading: false });
        throw error;
      }
    },

    setupRealtimeSubscriptions: () => {
      const unsubscribeZones = databaseService.subscribeToZones((payload) => {
        const currentZones = get().zones;
        let updatedZones = [...currentZones];

        if (payload.eventType === 'INSERT') {
          updatedZones.push(payload.new);
        } else if (payload.eventType === 'UPDATE') {
          updatedZones = currentZones.map((zone) =>
            zone.id === payload.new.id ? payload.new : zone
          );
          
          // Sync selected zone if it changed
          const currentSelected = get().selectedZone;
          if (currentSelected && currentSelected.id === payload.new.id) {
            set({ selectedZone: payload.new });
          }
        } else if (payload.eventType === 'DELETE') {
          updatedZones = currentZones.filter((zone) => zone.id !== payload.old.id);
          
          // Clear selection if deleted
          const currentSelected = get().selectedZone;
          if (currentSelected && currentSelected.id === payload.old.id) {
            set({ selectedZone: null });
          }
        }

        set({ zones: updatedZones });
      });

      return () => {
        unsubscribeZones();
      };
    },

    clearError: () => set({ error: null }),
  };
});
export default useMapStore;
