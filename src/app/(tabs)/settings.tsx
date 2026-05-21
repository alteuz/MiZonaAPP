import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  Image,
  TouchableOpacity,
  Alert,
  ScrollView,
  SafeAreaView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/logic/stores/useAuthStore';
import { useAlertStore } from '@/logic/stores/useAlertStore';
import { Card, Button } from '@/ui/components';
import { Colors, Spacing, Typography, BorderRadius } from '@/ui/styles/theme';
import { Feather } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { LOCATION_TRACKING_TASK } from '@/services/location/backgroundTask';

export default function SettingsScreen() {
  const router = useRouter();
  const { user, isAuthenticated, signOut } = useAuthStore();
  const { settings, setSettings } = useAlertStore();

  const [proximityLoading, setProximityLoading] = useState(false);

  const handleLogout = () => {
    Alert.alert('Cerrar Sesión', '¿Estás seguro de que deseas salir de tu cuenta?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Cerrar Sesión',
        style: 'destructive',
        onPress: async () => {
          try {
            await signOut();
            Alert.alert('Sesión Cerrada', 'Has cerrado sesión con éxito.');
          } catch (e: any) {
            Alert.alert('Error', e.message || 'No se pudo cerrar la sesión.');
          }
        },
      },
    ]);
  };

  const handleProximityToggle = async (value: boolean) => {
    setProximityLoading(true);
    try {
      if (value) {
        // Turning ON: request permissions and start updates if possible
        const { status } = await Location.requestBackgroundPermissionsAsync();
        if (status === 'granted') {
          await Location.startLocationUpdatesAsync(LOCATION_TRACKING_TASK, {
            accuracy: Location.Accuracy.Balanced,
            timeInterval: 15000,
            distanceInterval: 30,
            foregroundService: {
              notificationTitle: 'Monitoreo de seguridad activo',
              notificationBody: 'MiZona App vigila tu seguridad en segundo plano.',
              notificationColor: '#000000',
            },
          });
          setSettings({ enableProximityAlerts: true });
        } else {
          Alert.alert(
            'Permisos Necesarios',
            'Para habilitar alertas en segundo plano, debes permitir el acceso a la ubicación "Todo el tiempo" en los ajustes del sistema.'
          );
        }
      } else {
        // Turning OFF: stop background location updates to preserve battery
        const isStarted = await Location.hasStartedLocationUpdatesAsync(LOCATION_TRACKING_TASK);
        if (isStarted) {
          await Location.stopLocationUpdatesAsync(LOCATION_TRACKING_TASK);
        }
        setSettings({ enableProximityAlerts: false });
      }
    } catch (e) {
      console.error('Error toggling background location:', e);
      Alert.alert('Error', 'No se pudo ajustar el servicio de geolocalización de fondo.');
    } finally {
      setProximityLoading(false);
    }
  };

  const handleReportsToggle = (value: boolean) => {
    setSettings({ enableReportAlerts: value });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <Text style={styles.title}>Ajustes</Text>
          <Text style={styles.subtitle}>Perfil y preferencias de seguridad</Text>
        </View>

        {/* Profile Card */}
        {isAuthenticated && user ? (
          <Card style={styles.profileCard}>
            <View style={styles.profileHeader}>
              {user.avatarUrl ? (
                <Image source={{ uri: user.avatarUrl }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.avatarFallbackText}>
                    {user.screenName ? user.screenName.charAt(0).toUpperCase() : 'U'}
                  </Text>
                </View>
              )}
              <View style={styles.profileInfo}>
                <Text style={styles.profileName}>{user.screenName}</Text>
                <Text style={styles.profileEmail}>{user.email}</Text>
              </View>
            </View>

            <Button
              title="Cerrar Sesión"
              variant="secondary"
              onPress={handleLogout}
              style={styles.logoutButton}
            />
          </Card>
        ) : (
          <Card style={styles.authPromptCard}>
            <Feather name="user-x" size={40} color={Colors.text.muted} />
            <Text style={styles.authPromptTitle}>Sin sesión activa</Text>
            <Text style={styles.authPromptText}>
              Inicia sesión para reportar incidentes, verificar información y guardar tus preferencias.
            </Text>
            <Button
              title="Iniciar Sesión"
              onPress={() => router.push('/(auth)/login')}
              style={styles.authPromptButton}
            />
          </Card>
        )}

        {/* Alerts / Notifications Settings Section */}
        <Text style={styles.sectionTitle}>Preferencias de Alertas</Text>
        <Card style={styles.settingsCard}>
          {/* Proximity Alerts Toggle */}
          <View style={styles.settingItem}>
            <View style={styles.settingMeta}>
              <Text style={styles.settingLabel}>Zonas Peligrosas Cercanas</Text>
              <Text style={styles.settingDesc}>
                Notificarme si entro o me acerco a una zona clasificada como insegura en segundo plano.
              </Text>
            </View>
            {proximityLoading ? (
              <View style={styles.switchPlaceholder} />
            ) : (
              <Switch
                value={settings.enableProximityAlerts}
                onValueChange={handleProximityToggle}
                trackColor={{ false: Colors.border.light, true: '#000000' }}
                thumbColor={Platform.OS === 'ios' ? undefined : '#FFFFFF'}
              />
            )}
          </View>

          <View style={styles.divider} />

          {/* New Reports Alerts Toggle */}
          <View style={styles.settingItem}>
            <View style={styles.settingMeta}>
              <Text style={styles.settingLabel}>Nuevos Incidentes en mi Ciudad</Text>
              <Text style={styles.settingDesc}>
                Recibir alertas cuando un vecino publique un nuevo incidente en mi área.
              </Text>
            </View>
            <Switch
              value={settings.enableReportAlerts}
              onValueChange={handleReportsToggle}
              trackColor={{ false: Colors.border.light, true: '#000000' }}
              thumbColor={Platform.OS === 'ios' ? undefined : '#FFFFFF'}
            />
          </View>
        </Card>

        {/* About App Info */}
        <View style={styles.aboutContainer}>
          <Text style={styles.aboutText}>MiZona App MVP • v1.0.0</Text>
          <Text style={styles.aboutSubtext}>Red de Seguridad Ciudadana Colaborativa</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background.main,
  },
  scrollContainer: {
    paddingBottom: 120, // space to avoid overlapping custom tab bar
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.black,
    color: Colors.text.primary,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  profileCard: {
    marginHorizontal: Spacing.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    marginRight: Spacing.md,
  },
  avatarFallback: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  avatarFallbackText: {
    color: '#FFFFFF',
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
  },
  profileEmail: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  logoutButton: {
    height: 48,
    borderColor: Colors.zones.danger,
  },
  authPromptCard: {
    marginHorizontal: Spacing.lg,
    padding: Spacing.lg,
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  authPromptTitle: {
    fontSize: Typography.sizes.md + 2,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
    marginTop: Spacing.sm,
    marginBottom: 4,
  },
  authPromptText: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.secondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: Spacing.lg,
    paddingHorizontal: Spacing.sm,
  },
  authPromptButton: {
    width: '100%',
    height: 48,
  },
  sectionTitle: {
    fontSize: Typography.sizes.sm + 1,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
    marginTop: Spacing.md,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  settingsCard: {
    marginHorizontal: Spacing.lg,
    padding: Spacing.md,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    gap: Spacing.md,
  },
  settingMeta: {
    flex: 1,
  },
  settingLabel: {
    fontSize: Typography.sizes.md - 1,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
  },
  settingDesc: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.secondary,
    lineHeight: 16,
    marginTop: 2,
  },
  switchPlaceholder: {
    width: 51,
    height: 31,
    justifyContent: 'center',
    alignItems: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border.light,
    marginVertical: Spacing.sm,
  },
  aboutContainer: {
    alignItems: 'center',
    marginTop: Spacing.xxl,
    marginBottom: Spacing.lg,
  },
  aboutText: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.muted,
    fontWeight: Typography.weights.bold,
  },
  aboutSubtext: {
    fontSize: 9,
    color: Colors.text.muted,
    marginTop: 2,
  },
});
