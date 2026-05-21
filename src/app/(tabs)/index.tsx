import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { useRouter, Href } from 'expo-router';
import { useMapStore } from '@/logic/stores/useMapStore';
import { useAuthStore } from '@/logic/stores/useAuthStore';
import { Mapbox } from '@/services/map/mapboxAdapter';
import { Card, Button } from '@/ui/components';
import { Colors, Spacing, Typography, BorderRadius } from '@/ui/styles/theme';
import { Feather } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { isDemoMode } from '@/services';


const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function MapScreen() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const {
    zones,
    places,
    selectedZone,
    selectedPlace,
    userLocation,
    isLoading,
    setSelectedZone,
    setSelectedPlace,
    setUserLocation,
    castVote,
  } = useMapStore();

  const [mapReady, setMapReady] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState<string>('undetermined');
  const [votingLoading, setVotingLoading] = useState(false);

  // Request location permissions specifically for center mapping on mount
  useEffect(() => {
    (async () => {
      const { status } = await Location.getForegroundPermissionsAsync();
      setPermissionStatus(status);
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        setUserLocation({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        });
      }
    })();
  }, []);

  // Safety timeout to dismiss loading overlay if Mapbox style fails to load
  useEffect(() => {
    const timer = setTimeout(() => {
      setMapReady(true);
    }, 3000);
    return () => clearTimeout(timer);
  }, []);


  const requestLocationPermission = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    setPermissionStatus(status);
    if (status === 'granted') {
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setUserLocation({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });
    }
  };

  const [showProposals, setShowProposals] = useState(false);

  // Build GeoJSON FeatureCollection for zones polygons
  const zonesGeoJSON = {
    type: 'FeatureCollection' as const,
    features: zones
      .filter((zone) => showProposals ? (zone.status === 'active' || zone.status === 'pending') : zone.status === 'active')
      .map((zone) => ({
        type: 'Feature' as const,
        id: zone.id,
        properties: {
          id: zone.id,
          name: zone.name,
          riskLevel: zone.riskLevel,
          isPending: zone.status === 'pending',
          // Map risk to color hex
          color: zone.status === 'pending' ? '#8E8E93' : (Colors.zones[zone.riskLevel || 'caution'] || '#999999'),
        },
        geometry: {
          type: 'Polygon' as const,
          coordinates: zone.geometry.coordinates,
        },
      })),
  };

  const handleZonePress = (event: any) => {
    const feature = event.features[0];
    if (feature) {
      const zoneId = feature.properties.id;
      const zone = zones.find((z) => z.id === zoneId);
      if (zone) {
        setSelectedZone(zone);
        setSelectedPlace(null); // Clear place selection
      }
    }
  };

  const handleVote = async (type: 'safe' | 'unsafe') => {
    if (!selectedZone) return;
    setVotingLoading(true);
    try {
      await castVote(selectedZone.id, type);
      Alert.alert('Éxito', 'Tu voto ha sido registrado.');
    } catch (e: any) {
      Alert.alert('Error', e.message || 'No se pudo registrar el voto.');
    } finally {
      setVotingLoading(false);
    }
  };

  // Find if selected place is in a danger zone
  const getPlaceRiskInfo = (place: typeof selectedPlace) => {
    if (!place || !place.zoneId) return null;
    const zone = zones.find((z) => z.id === place.zoneId);
    return zone ? { riskLevel: zone.riskLevel, name: zone.name } : null;
  };

  const placeRisk = getPlaceRiskInfo(selectedPlace);

  return (
    <View style={styles.container}>
      {/* Mapbox View */}
      <Mapbox.MapView
        style={styles.map}
        styleURL={Mapbox.StyleURL.Light}
        onDidFinishLoadingMap={() => setMapReady(true)}
        logoEnabled={false}
        attributionEnabled={false}
      >
        <Mapbox.Camera
          zoomLevel={13}
          centerCoordinate={
            userLocation
              ? [userLocation.longitude, userLocation.latitude]
              : [-74.08175, 4.60971]
              // Bogotá center fallback
          }
          animationDuration={1500}
        />

        {/* User Location */}
        {permissionStatus === 'granted' && (
          <Mapbox.UserLocation
            androidRenderMode="gps"
            visible={true}
            showsUserHeadingIndicator={true}
          />
        )}

        {/* Zones Polygons Source & Layers */}
        {zones.length > 0 && (
          <Mapbox.ShapeSource
            id="zonesSource"
            shape={zonesGeoJSON}
            onPress={handleZonePress}
          >
            <Mapbox.FillLayer
              id="zonesFill"
              style={{
                fillColor: ['get', 'color'],
                fillOpacity: 0.3,
              }}
            />
            <Mapbox.LineLayer
              id="zonesOutline"
              style={{
                lineColor: ['get', 'color'],
                lineWidth: 2,
                lineOpacity: 0.8,
              }}
            />
          </Mapbox.ShapeSource>
        )}

        {/* Places Markers */}
        {places.map((place) => {
          const isSponsored = place.placeType === 'sponsored';
          const markerColor = isSponsored ? Colors.zones.sponsored : Colors.zones.tourist;
          
          return (
            <Mapbox.PointAnnotation
              key={place.id}
              id={place.id}
              coordinate={[place.location.longitude, place.location.latitude]}
              onSelected={() => {
                setSelectedPlace(place);
                setSelectedZone(null); // Clear zone selection
              }}
            >
              <View style={[styles.markerContainer, { borderColor: markerColor }]}>
                <View style={[styles.markerDot, { backgroundColor: markerColor }]} />
              </View>
            </Mapbox.PointAnnotation>
          );
        })}
      </Mapbox.MapView>

      {/* Floating Header */}
      <View style={styles.floatingHeader}>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.appTitle}>MiZona</Text>
          {isDemoMode && (
            <View style={styles.demoBadge}>
              <Text style={styles.demoBadgeText}>DEMO</Text>
            </View>
          )}
        </View>
        {permissionStatus !== 'granted' && (
          <TouchableOpacity
            style={styles.permissionBadge}
            onPress={requestLocationPermission}
          >
            <Feather name="navigation" size={12} color="#FFFFFF" />
            <Text style={styles.permissionBadgeText}>Activar GPS</Text>
          </TouchableOpacity>
        )}
      </View>


      {/* Proposals Toggle Button */}
      <TouchableOpacity
        style={[
          styles.floatingToggleProposals,
          showProposals && styles.floatingToggleProposalsActive
        ]}
        onPress={() => setShowProposals(!showProposals)}
        activeOpacity={0.8}
      >
        <Feather
          name="eye"
          size={16}
          color={showProposals ? '#FFFFFF' : '#000000'}
        />
        <Text
          style={[
            styles.toggleProposalsText,
            showProposals && styles.toggleProposalsTextActive
          ]}
        >
          {showProposals ? 'Ocultar Propuestas' : 'Ver Propuestas'}
        </Text>
      </TouchableOpacity>

      {/* Action Button */}
      {isAuthenticated && (
        <TouchableOpacity
          style={styles.floatingReportButton}
          onPress={() => {
            Alert.alert(
              'Contribuir a la comunidad',
              'Selecciona una acción para continuar:',
              [
                {
                  text: 'Reportar Incidente',
                  onPress: () => router.push('/report/new'),
                },
                {
                  text: 'Proponer Nueva Zona',
                  onPress: () => router.push('/zone/new' as unknown as Parameters<typeof router.push>[0]),
                },
                {
                  text: 'Cancelar',
                  style: 'cancel',
                },
              ]
            );
          }}
          activeOpacity={0.8}
        >
          <Feather name="plus" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      )}

      {/* Loading Overlay */}
      {(isLoading || !mapReady) && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#000000" />
        </View>
      )}

      {/* Selected Zone Bottom Panel */}
      {selectedZone && (
        <Card style={styles.bottomPanel}>
          <View style={styles.panelHeader}>
            <TouchableOpacity
              style={styles.titleContainer}
              onPress={() => {
                router.push({
                  pathname: '/detail/zone',
                  params: { id: selectedZone.id }
                });
              }}
            >
              <View style={styles.titleWithChevron}>
                <Text style={styles.panelTitle} numberOfLines={1}>{selectedZone.name}</Text>
                <Feather name="chevron-right" size={16} color={Colors.text.secondary} style={styles.chevronIcon} />
              </View>
              <Text style={styles.panelSubtitle}>
                {selectedZone.city} • {selectedZone.status === 'pending' ? 'PROPUESTA PENDIENTE' : `Riesgo: ${(selectedZone.riskLevel || 'caution').toUpperCase()}`}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setSelectedZone(null)}
            >
              <Feather name="x" size={20} color={Colors.text.secondary} />
            </TouchableOpacity>
          </View>

          {selectedZone.description && (
            <Text style={styles.panelDescription}>{selectedZone.description}</Text>
          )}

          {selectedZone.status === 'pending' && (
            <View style={styles.thresholdContainer}>
              <View style={styles.thresholdTextRow}>
                <Text style={styles.thresholdLabel}>Votos de la comunidad</Text>
                <Text style={styles.thresholdValue}>
                  {selectedZone.votesCountSafe + selectedZone.votesCountUnsafe} / {selectedZone.activationThreshold || 3}
                </Text>
              </View>
              <View style={styles.thresholdBarContainer}>
                <View
                  style={[
                    styles.thresholdBarFill,
                    {
                      width: `${Math.min(
                        100,
                        (((selectedZone.votesCountSafe + selectedZone.votesCountUnsafe) /
                          (selectedZone.activationThreshold || 3)) *
                          100)
                      )}%`,
                    },
                  ]}
                />
              </View>
              <Text style={styles.thresholdHelpText}>
                Esta zona requiere {selectedZone.activationThreshold || 3} votos de los vecinos para ser activada y coloreada en el mapa.
              </Text>
            </View>
          )}

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Feather name="thumbs-up" size={16} color={Colors.zones.safe} />
              <Text style={styles.statValue}>{selectedZone.votesCountSafe}</Text>
              <Text style={styles.statLabel}>Votos Seguro</Text>
            </View>
            <View style={styles.statBox}>
              <Feather name="thumbs-down" size={16} color={Colors.zones.danger} />
              <Text style={styles.statValue}>{selectedZone.votesCountUnsafe}</Text>
              <Text style={styles.statLabel}>Votos Inseguro</Text>
            </View>
            <View style={styles.statBox}>
              <Feather name="alert-triangle" size={16} color={Colors.text.secondary} />
              <Text style={styles.statValue}>{selectedZone.reportsCount}</Text>
              <Text style={styles.statLabel}>Reportes</Text>
            </View>
          </View>

          {isAuthenticated ? (
            <View style={styles.actionsRow}>
              <Button
                title="Votar Seguro"
                variant="primary"
                isLoading={votingLoading}
                style={[styles.actionButton, { backgroundColor: '#000000' }]}
                onPress={() => handleVote('safe')}
              />
              <Button
                title="Votar Inseguro"
                variant="secondary"
                isLoading={votingLoading}
                style={styles.actionButton}
                onPress={() => handleVote('unsafe')}
              />
            </View>
          ) : (
            <View style={styles.authPromptContainer}>
              <Text style={styles.authPromptText}>
                Inicia sesión para votar sobre la seguridad de esta zona.
              </Text>
              <Button
                title="Iniciar Sesión"
                style={styles.authPromptButton}
                onPress={() => router.push('/(auth)/login')}
              />
            </View>
          )}
        </Card>
      )}

      {/* Selected Place Bottom Panel */}
      {selectedPlace && (
        <Card style={styles.bottomPanel}>
          <View style={styles.panelHeader}>
            <View style={styles.titleContainer}>
              <Text style={styles.panelTitle} numberOfLines={1}>{selectedPlace.name}</Text>
              <Text style={styles.panelSubtitle}>
                {selectedPlace.category} • {selectedPlace.placeType === 'sponsored' ? 'Patrocinado ⭐' : 'Turístico'}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setSelectedPlace(null)}
            >
              <Feather name="x" size={20} color={Colors.text.secondary} />
            </TouchableOpacity>
          </View>

          {selectedPlace.description && (
            <Text style={styles.panelDescription}>{selectedPlace.description}</Text>
          )}

          {/* Mandatory Safety Warning if placed in a caution or danger zone */}
          {placeRisk && (placeRisk.riskLevel === 'caution' || placeRisk.riskLevel === 'danger') && (
            <View style={[styles.warningBox, placeRisk.riskLevel === 'danger' && styles.dangerWarningBox]}>
              <Feather
                name="alert-octagon"
                size={18}
                color={placeRisk.riskLevel === 'danger' ? Colors.zones.danger : Colors.zones.caution}
              />
              <Text style={[styles.warningText, placeRisk.riskLevel === 'danger' && styles.dangerWarningText]}>
                Advertencia: Este lugar se encuentra en una zona clasificada como de{' '}
                <Text style={styles.boldText}>{placeRisk.riskLevel.toUpperCase()}</Text>. Camina con precaución.
              </Text>
            </View>
          )}

          <Button
            title="Ver más detalles"
            variant="primary"
            style={styles.detailsButton}
            onPress={() => router.push({
              pathname: '/detail/place',
              params: { id: selectedPlace.id }
            })}
          />
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background.main,
  },
  map: {
    flex: 1,
  },
  markerContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  markerDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  floatingHeader: {
    position: 'absolute',
    top: Spacing.xl + (Platform.OS === 'ios' ? 20 : 0),
    left: Spacing.md,
    right: Spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  demoBadge: {
    backgroundColor: '#000000',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs - 2,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: '#333333',
  },
  demoBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: Typography.weights.bold,
    letterSpacing: 1,
  },
  appTitle: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.black,
    color: Colors.text.primary,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.border.light,
  },

  permissionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#000000',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    gap: Spacing.xs,
  },
  permissionBadgeText: {
    color: '#FFFFFF',
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
  },
  floatingReportButton: {
    position: 'absolute',
    bottom: 150,
    right: Spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(244, 244, 244, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomPanel: {
    position: 'absolute',
    bottom: 100, // sits just above the custom tab bar
    left: Spacing.md,
    right: Spacing.md,
    padding: Spacing.md,
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.lg,
    maxHeight: 320,
  },
  panelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },
  titleContainer: {
    flex: 1,
    marginRight: Spacing.md,
  },
  titleWithChevron: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  chevronIcon: {
    marginTop: 2,
  },
  panelTitle: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
  },
  panelSubtitle: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.secondary,
    marginTop: 2,
    fontWeight: Typography.weights.medium,
  },
  closeButton: {
    padding: 4,
  },
  panelDescription: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.secondary,
    marginBottom: Spacing.md,
    lineHeight: 18,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F9F9F9',
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.md,
  },
  statBox: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
    marginVertical: 2,
  },
  statLabel: {
    fontSize: 10,
    color: Colors.text.secondary,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  actionButton: {
    flex: 1,
    height: 48,
  },
  warningBox: {
    flexDirection: 'row',
    backgroundColor: '#FFFDF0',
    borderColor: '#F1C40F',
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    marginBottom: Spacing.md,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  dangerWarningBox: {
    backgroundColor: '#FFECEB',
    borderColor: '#E74C3C',
  },
  warningText: {
    flex: 1,
    fontSize: 11,
    color: '#8A6D00',
    lineHeight: 14,
  },
  dangerWarningText: {
    color: '#9C2518',
  },
  boldText: {
    fontWeight: '700',
  },
  detailsButton: {
    height: 48,
  },
  authPromptContainer: {
    alignItems: 'center',
  },
  authPromptText: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.secondary,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  authPromptButton: {
    width: '100%',
    height: 44,
  },
  floatingToggleProposals: {
    position: 'absolute',
    top: Spacing.xl + (Platform.OS === 'ios' ? 20 : 0) + 50,
    right: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: Spacing.sm - 2,
    borderRadius: BorderRadius.full,
    gap: Spacing.xs,
    borderWidth: 1.5,
    borderColor: Colors.border.light,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  floatingToggleProposalsActive: {
    backgroundColor: '#000000',
    borderColor: '#000000',
  },
  toggleProposalsText: {
    fontSize: Typography.sizes.xs - 1,
    fontWeight: Typography.weights.bold,
    color: '#000000',
  },
  toggleProposalsTextActive: {
    color: '#FFFFFF',
  },
  thresholdContainer: {
    marginBottom: Spacing.md,
  },
  thresholdTextRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  thresholdLabel: {
    fontSize: Typography.sizes.xs - 1,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
  },
  thresholdValue: {
    fontSize: Typography.sizes.xs - 1,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
  },
  thresholdBarContainer: {
    height: 6,
    backgroundColor: Colors.border.light,
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
    marginBottom: Spacing.xs,
  },
  thresholdBarFill: {
    height: '100%',
    backgroundColor: '#000000',
    borderRadius: BorderRadius.full,
  },
  thresholdHelpText: {
    fontSize: 10,
    color: Colors.text.secondary,
    lineHeight: 14,
  },
});
