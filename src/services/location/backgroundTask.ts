import * as TaskManager from 'expo-task-manager';
import { useMapStore } from '@/logic/stores/useMapStore';
import { useAlertStore } from '@/logic/stores/useAlertStore';

export const LOCATION_TRACKING_TASK = 'background-location-tracking';

// Define the background task at the file level
if (TaskManager.isTaskDefined(LOCATION_TRACKING_TASK) === false) {
  TaskManager.defineTask(LOCATION_TRACKING_TASK, async ({ data, error }: any) => {
    if (error) {
      console.error('Error in background location tracking task:', error);
      return;
    }
    
    if (data) {
      const { locations } = data;
      if (locations && locations.length > 0) {
        const location = locations[0];
        const point = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        };

        // Get current zones from store
        const { zones } = useMapStore.getState();
        
        // Update user location in store
        useMapStore.getState().setUserLocation(point);
        
        // Check proximity and trigger alerts if needed
        useAlertStore.getState().checkProximity(point, zones);
      }
    }
  });
}
