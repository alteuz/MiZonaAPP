import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  SafeAreaView,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useMapStore } from '@/logic/stores/useMapStore';
import { Mapbox } from '@/services/map/mapboxAdapter';
import { Input, Button, Card } from '@/ui/components';
import { Colors, Spacing, Typography, BorderRadius } from '@/ui/styles/theme';
import { Feather } from '@expo/vector-icons';
import { zoneProposalSchema, GeoPolygon } from '@/types';

// Geodesic circle generator for GeoJSON polygon coordinates
function generateCircularPolygon(centerLng: number, centerLat: number, radiusInMeters: number): GeoPolygon {
  const points = 64; // Higher resolution for smoother circles on map
  const coordinates: [number, number][] = [];
  const earthRadius = 6371000; // in meters
  const latRad = (centerLat * Math.PI) / 180;
  const lngRad = (centerLng * Math.PI) / 180;
  const dDivR = radiusInMeters / earthRadius;

  for (let i = 0; i <= points; i++) {
    const angle = (i * 2 * Math.PI) / points;
    const pointLatRad = Math.asin(
      Math.sin(latRad) * Math.cos(dDivR) +
      Math.cos(latRad) * Math.sin(dDivR) * Math.cos(angle)
    );
    const pointLngRad = lngRad + Math.atan2(
      Math.sin(angle) * Math.sin(dDivR) * Math.cos(latRad),
      Math.cos(dDivR) - Math.sin(latRad) * Math.sin(pointLatRad)
    );

    const pointLat = (pointLatRad * 180) / Math.PI;
    const pointLng = (pointLngRad * 180) / Math.PI;
    coordinates.push([pointLng, pointLat]);
  }

  return {
    coordinates: [coordinates]
  };
}

export default function NewZoneScreen() {
  const router = useRouter();
  const { userLocation, createZone } = useMapStore();

  const [name, setName] = useState('');
  const [center, setCenter] = useState<[number, number]>([-74.08175, 4.60971]); // Bogotá default
  const [radius, setRadius] = useState<number>(300);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Initialize center with user's current location if available
  useEffect(() => {
    if (userLocation) {
      setCenter([userLocation.longitude, userLocation.latitude]);
    }
  }, [userLocation]);

  const handlePresetSelect = (preset: number) => {
    setRadius(preset);
  };

  const handleAdjustRadius = (amount: number) => {
    setRadius((prev) => {
      const next = prev + amount;
      if (next < 50) return 50;
      if (next > 2000) return 2000;
      return next;
    });
  };

  const handleSubmit = async () => {
    setErrors({});
    
    // Validate schema
    const validation = zoneProposalSchema.safeParse({ name, radius });
    if (!validation.success) {
      const fieldErrors: Record<string, string> = {};
      validation.error.issues.forEach((err) => {
        if (err.path[0]) {
          fieldErrors[err.path[0].toString()] = err.message;
        }
      });
      setErrors(fieldErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const polygon = generateCircularPolygon(center[0], center[1], radius);
      await createZone({
        name,
        geometry: polygon,
        city: 'Bogotá',
      });

      Alert.alert(
        'Propuesta Creada',
        'Tu zona ha sido propuesta correctamente. Una vez reciba los votos suficientes de los vecinos se activará en el mapa.',
        [{ text: 'Entendido', onPress: () => router.back() }]
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Ocurrió un error al registrar la propuesta.';
      Alert.alert('Error', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const circlePolygon = generateCircularPolygon(center[0], center[1], radius);
  const circleGeoJSON = {
    type: 'Feature' as const,
    geometry: {
      type: 'Polygon' as const,
      coordinates: circlePolygon.coordinates,
    },
    properties: {},
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardContainer}
      >
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeButton} onPress={() => router.back()}>
            <Feather name="x" size={24} color={Colors.text.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Proponer Zona</Text>
          <View style={{ width: 44 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          keyboardShouldPersistTaps="handled"
        >
          <Card style={styles.formCard}>
            {/* Zone Name Input */}
            <Input
              label="Nombre de la zona"
              placeholder="Ej. Sector Rosales, Parque El Virrey"
              value={name}
              onChangeText={setName}
              error={errors.name}
            />

            {/* Map Center Pinner */}
            <View style={styles.mapLabelContainer}>
              <Text style={styles.label}>Ubicación del centro de la zona</Text>
              <Text style={styles.sublabel}>Arrastra el mapa para alinear el centro</Text>
            </View>

            <View style={styles.mapContainer}>
              <Mapbox.MapView
                style={styles.map}
                styleURL={Mapbox.StyleURL.Light}
                logoEnabled={false}
                attributionEnabled={false}
                onRegionDidChange={(feature) => {
                  if (feature?.geometry?.coordinates) {
                    const [lng, lat] = feature.geometry.coordinates;
                    if (typeof lng === 'number' && typeof lat === 'number') {
                      setCenter([lng, lat]);
                    }
                  }
                }}
              >
                <Mapbox.Camera
                  zoomLevel={14}
                  centerCoordinate={center}
                />
                
                {/* Proposed Zone Shape preview in real-time */}
                <Mapbox.ShapeSource id="proposedCircleSource" shape={circleGeoJSON}>
                  <Mapbox.FillLayer
                    id="proposedCircleFill"
                    style={{
                      fillColor: '#999999',
                      fillOpacity: 0.15,
                    }}
                  />
                  <Mapbox.LineLayer
                    id="proposedCircleOutline"
                    style={{
                      lineColor: '#555555',
                      lineWidth: 2,
                      lineDasharray: [2, 2],
                      lineOpacity: 0.8,
                    }}
                  />
                </Mapbox.ShapeSource>
              </Mapbox.MapView>

              {/* Absolute Centered Pin crosshair overlay */}
              <View style={styles.pinContainer} pointerEvents="none">
                <Feather name="map-pin" size={32} color="#000000" />
                <View style={styles.pinDot} />
              </View>
            </View>

            {/* Zone Radius Selector */}
            <View style={styles.radiusControlContainer}>
              <View style={styles.radiusHeader}>
                <Text style={styles.label}>Radio de cobertura</Text>
                <Text style={styles.radiusValue}>{radius} metros</Text>
              </View>

              {/* Fine adjustment buttons */}
              <View style={styles.adjustmentRow}>
                <TouchableOpacity
                  style={styles.adjustButton}
                  onPress={() => handleAdjustRadius(-50)}
                  activeOpacity={0.7}
                >
                  <Feather name="minus" size={20} color="#000000" />
                </TouchableOpacity>

                <View style={styles.radiusDisplayBar}>
                  <View
                    style={[
                      styles.radiusFillBar,
                      { width: `${((radius - 50) / 1950) * 100}%` },
                    ]}
                  />
                </View>

                <TouchableOpacity
                  style={styles.adjustButton}
                  onPress={() => handleAdjustRadius(50)}
                  activeOpacity={0.7}
                >
                  <Feather name="plus" size={20} color="#000000" />
                </TouchableOpacity>
              </View>

              {/* Preset chips */}
              <View style={styles.presetsRow}>
                {[100, 300, 500, 1000].map((preset) => (
                  <TouchableOpacity
                    key={preset}
                    style={[
                      styles.presetChip,
                      radius === preset && styles.presetChipActive,
                    ]}
                    onPress={() => handlePresetSelect(preset)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.presetChipText,
                        radius === preset && styles.presetChipTextActive,
                      ]}
                    >
                      {preset}m
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              {errors.radius && <Text style={styles.errorText}>{errors.radius}</Text>}
            </View>

            {/* Safety Information Note */}
            <View style={styles.infoNoteBox}>
              <Feather name="info" size={16} color={Colors.text.secondary} />
              <Text style={styles.infoNoteText}>
                Las zonas propuestas se publican como "Pendientes". Los vecinos votarán si la consideran segura o insegura. Al alcanzar 10 votos, la zona se activará públicamente en el mapa.
              </Text>
            </View>

            <Button
              title="Proponer Zona"
              onPress={handleSubmit}
              isLoading={isSubmitting}
              style={styles.submitButton}
            />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background.main,
  },
  keyboardContainer: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border.light,
    backgroundColor: '#FFFFFF',
    marginTop: Platform.OS === 'android' ? 30 : 0,
  },
  closeButton: {
    padding: 8,
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
  },
  scrollContainer: {
    padding: Spacing.lg,
  },
  formCard: {
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  mapLabelContainer: {
    marginBottom: Spacing.xs,
    marginTop: Spacing.xs,
  },
  label: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
  },
  sublabel: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.secondary,
    marginTop: 2,
    marginBottom: Spacing.xs,
  },
  mapContainer: {
    height: 250,
    borderRadius: BorderRadius.md,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: Colors.border.light,
    position: 'relative',
    marginBottom: Spacing.md,
  },
  map: {
    flex: 1,
  },
  pinContainer: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -16, // Half of 32
    marginTop: -30,  // Offsets tip to be exactly in center
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  pinDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#000000',
    marginTop: 2,
  },
  radiusControlContainer: {
    marginBottom: Spacing.md,
  },
  radiusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  radiusValue: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
  },
  adjustmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  adjustButton: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.sm,
    borderWidth: 1.5,
    borderColor: Colors.border.light,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  radiusDisplayBar: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.border.light,
    overflow: 'hidden',
  },
  radiusFillBar: {
    height: '100%',
    backgroundColor: '#000000',
  },
  presetsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.xs,
  },
  presetChip: {
    flex: 1,
    height: 38,
    borderRadius: BorderRadius.sm,
    borderWidth: 1.5,
    borderColor: Colors.border.light,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  presetChipActive: {
    backgroundColor: '#000000',
    borderColor: '#000000',
  },
  presetChipText: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.primary,
    fontWeight: Typography.weights.medium,
  },
  presetChipTextActive: {
    color: '#FFFFFF',
    fontWeight: Typography.weights.bold,
  },
  infoNoteBox: {
    flexDirection: 'row',
    backgroundColor: '#F9F9F9',
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    marginBottom: Spacing.md,
    alignItems: 'flex-start',
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border.light,
  },
  infoNoteText: {
    flex: 1,
    fontSize: 11,
    color: Colors.text.secondary,
    lineHeight: 15,
  },
  submitButton: {
    marginTop: Spacing.xs,
  },
  errorText: {
    fontSize: Typography.sizes.xs,
    color: Colors.zones.danger,
    marginTop: Spacing.xs,
    fontWeight: Typography.weights.medium,
  },
});
