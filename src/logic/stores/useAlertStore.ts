import { create } from 'zustand';
import { Zone, GeoPoint } from '@/types';
import { notificationService } from '@/services';
import { isPointNearPolygon } from '@/utils/geo';

export interface AlertSettings {
  enableProximityAlerts: boolean;
  enableReportAlerts: boolean;
}

interface AlertState {
  alertRadius: number; // in meters
  lastAlertedZones: Record<string, number>; // zoneId -> timestamp (ms)
  nearDangerZones: Zone[];
  isInsideDangerZone: boolean;
  settings: AlertSettings;

  setAlertRadius: (radius: number) => void;
  checkProximity: (userLocation: GeoPoint, zones: Zone[]) => void;
  clearAlertState: () => void;
  setSettings: (settings: Partial<AlertSettings>) => void;
}

const ALERT_COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes in milliseconds

export const useAlertStore = create<AlertState>((set, get) => {
  return {
    alertRadius: 150, // default 150 meters
    lastAlertedZones: {},
    nearDangerZones: [],
    isInsideDangerZone: false,
    settings: {
      enableProximityAlerts: true,
      enableReportAlerts: true,
    },

    setAlertRadius: (radius) => set({ alertRadius: radius }),

    checkProximity: (userLocation, zones) => {
      const { alertRadius, lastAlertedZones, settings } = get();
      if (!settings.enableProximityAlerts) return; // skip checking if disabled
      
      // Filter out only danger zones
      const dangerZones = zones.filter((z) => z.riskLevel === 'danger');
      
      const currentNearDangerZones: Zone[] = [];
      const now = Date.now();
      
      for (const zone of dangerZones) {
        const isNear = isPointNearPolygon(userLocation, zone.geometry, alertRadius);
        if (isNear) {
          currentNearDangerZones.push(zone);
          
          // Check if we should trigger an alert for this zone (cooldown verification)
          const lastAlertTime = lastAlertedZones[zone.id] || 0;
          if (now - lastAlertTime > ALERT_COOLDOWN_MS) {
            // Trigger haptic feedback and local push notification
            notificationService.vibrate(800);
            notificationService.sendLocalNotification(
              '⚠️ Zona de Riesgo Detectada',
              `Has ingresado o te encuentras a menos de ${alertRadius} metros de la zona peligrosa: "${zone.name}". Procede con precaución.`
            );
            
            // Record alert time
            set((state) => ({
              lastAlertedZones: {
                ...state.lastAlertedZones,
                [zone.id]: now,
              },
            }));
          }
        }
      }

      set({
        nearDangerZones: currentNearDangerZones,
        isInsideDangerZone: currentNearDangerZones.length > 0,
      });
    },

    clearAlertState: () =>
      set({
        nearDangerZones: [],
        isInsideDangerZone: false,
        lastAlertedZones: {},
      }),

    setSettings: (newSettings) =>
      set((state) => ({
        settings: { ...state.settings, ...newSettings },
      })),
  };
});
export default useAlertStore;

