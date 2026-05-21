import { useEffect, useState } from 'react';
import * as Location from 'expo-location';
import { useMapStore } from '../stores/useMapStore';
import { useAlertStore } from '../stores/useAlertStore';
import { notificationService } from '@/services';
import { LOCATION_TRACKING_TASK } from '@/services/location/backgroundTask';

export function useAlertWatcher() {
  const { zones, setUserLocation } = useMapStore();
  const { checkProximity } = useAlertStore();
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);

  const requestPermissions = async (): Promise<boolean> => {
    try {
      // 1. Request notification permissions
      const notifGranted = await notificationService.requestPermissions();
      if (!notifGranted) {
        console.warn('Permisos de notificación denegados.');
      }

      // 2. Request foreground location permissions
      const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
      if (foregroundStatus !== 'granted') {
        setHasPermission(false);
        return false;
      }

      setHasPermission(true);
      return true;
    } catch (error) {
      console.error('Error al solicitar permisos:', error);
      setHasPermission(false);
      return false;
    }
  };

  useEffect(() => {
    let foregroundSubscription: Location.LocationSubscription | null = null;

    const startLocationServices = async () => {
      const allowed = await requestPermissions();
      if (!allowed) return;

      try {
        // Start foreground location watcher
        foregroundSubscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 5000,    // check location every 5 seconds
            distanceInterval: 10,  // check location every 10 meters
          },
          (location) => {
            const coords = {
              latitude: location.coords.latitude,
              longitude: location.coords.longitude,
            };
            setUserLocation(coords);
            checkProximity(coords, zones);
          }
        );

        // Try requesting and registering background location tracking in an isolated try-catch
        try {
          const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();
          if (backgroundStatus === 'granted') {
            const isTaskRegistered = await Location.hasStartedLocationUpdatesAsync(LOCATION_TRACKING_TASK);
            if (!isTaskRegistered) {
              await Location.startLocationUpdatesAsync(LOCATION_TRACKING_TASK, {
                accuracy: Location.Accuracy.Balanced,
                timeInterval: 15000,
                distanceInterval: 30,
                deferredUpdatesInterval: 0,
                // Android notifications for foreground service
                foregroundService: {
                  notificationTitle: 'Monitoreo de seguridad activo',
                  notificationBody: 'MiZona App vigila tu seguridad en segundo plano.',
                  notificationColor: '#000000',
                },
              });
            }
          }
        } catch (bgError) {
          console.warn('Servicio de geolocalización en segundo plano no disponible:', bgError);
        }
      } catch (error) {
        console.warn('Error al iniciar los servicios de geolocalización en primer plano:', error);
      }
    };

    if (zones.length > 0) {
      startLocationServices();
    }

    return () => {
      if (foregroundSubscription) {
        foregroundSubscription.remove();
      }
    };
  }, [zones]); // Re-run if zones change, to ensure proximity checks run on latest zones

  return {
    hasPermission,
    requestPermissions,
  };
}
export default useAlertWatcher;
