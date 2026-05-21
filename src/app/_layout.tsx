import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { useAuthStore } from '@/logic/stores/useAuthStore';
import { useMapStore } from '@/logic/stores/useMapStore';
import { useAlertWatcher } from '@/logic/hooks/useAlertWatcher';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';

// Register background task tracking (defined in services)
import '@/services/location/backgroundTask';

export default function RootLayout() {
  const { initialize, isLoading } = useAuthStore();
  const { fetchZones, fetchPlaces, setupRealtimeSubscriptions } = useMapStore();

  // 1. Initialize user session from storage
  useEffect(() => {
    initialize();
  }, []);

  // 2. Fetch initial DB map data and start realtime PostgreSQL subscriptions
  useEffect(() => {
    fetchZones();
    fetchPlaces();

    const cleanupRealtime = setupRealtimeSubscriptions();
    return () => {
      cleanupRealtime();
    };
  }, []);

  // 3. Start watching location for safety alerts (runs continuously in background/foreground)
  useAlertWatcher();

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#000000" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(auth)" options={{ presentation: 'modal' }} />
        <Stack.Screen name="report/new" options={{ presentation: 'card' }} />
        <Stack.Screen name="zone/new" options={{ presentation: 'card' }} />
        <Stack.Screen name="detail/place" options={{ presentation: 'card' }} />
        <Stack.Screen name="detail/zone" options={{ presentation: 'card' }} />
      </Stack>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F4F4',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F4F4F4',
  },
});
