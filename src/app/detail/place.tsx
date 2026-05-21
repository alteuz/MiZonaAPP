import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  SafeAreaView,
  Platform,
  Dimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMapStore } from '@/logic/stores/useMapStore';
import { Card, Button } from '@/ui/components';
import { Colors, Spacing, Typography, BorderRadius } from '@/ui/styles/theme';
import { Feather } from '@expo/vector-icons';

export default function PlaceDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { places, zones } = useMapStore();

  const place = places.find((p) => p.id === id);

  if (!place) {
    return (
      <SafeAreaView style={styles.errorContainer}>
        <Feather name="alert-triangle" size={48} color={Colors.text.muted} />
        <Text style={styles.errorText}>Lugar no encontrado.</Text>
        <Button title="Volver" style={styles.backButtonError} onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  const zone = zones.find((z) => z.id === place.zoneId);
  const riskLevel = zone?.riskLevel;
  const isHighRisk = riskLevel === 'caution' || riskLevel === 'danger';
  const isSponsored = place.placeType === 'sponsored';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color={Colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Detalle del Lugar</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Photo Gallery Scroll */}
        {place.photos && place.photos.length > 0 ? (
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            style={styles.photoContainer}
          >
            {place.photos.map((photo, index) => (
              <Image
                key={index}
                source={{ uri: photo }}
                style={styles.placeImage}
                resizeMode="cover"
              />
            ))}
          </ScrollView>
        ) : (
          <View style={[styles.photoContainer, styles.photoPlaceholder]}>
            <Feather name="image" size={48} color={Colors.text.muted} />
            <Text style={styles.placeholderText}>Sin fotos disponibles</Text>
          </View>
        )}

        <View style={styles.body}>
          <View style={styles.tagRow}>
            <Text style={styles.categoryTag}>{place.category.toUpperCase()}</Text>
            {isSponsored && (
              <Text style={[styles.typeTag, styles.sponsoredTag]}>PATROCINADO ⭐</Text>
            )}
            {!isSponsored && (
              <Text style={[styles.typeTag, styles.touristTag]}>TURÍSTICO</Text>
            )}
          </View>

          <Text style={styles.placeName}>{place.name}</Text>
          
          {place.rating && (
            <View style={styles.ratingRow}>
              <Text style={styles.ratingText}>{place.rating.toFixed(1)}</Text>
              <View style={styles.starsContainer}>
                {Array.from({ length: 5 }).map((_, i) => {
                  const ratingVal = place.rating || 0;
                  const isFull = i + 1 <= Math.floor(ratingVal);
                  return (
                    <Feather
                      key={i}
                      name="star"
                      size={14}
                      color="#D4AF37"
                      style={isFull ? { backgroundColor: 'transparent' } : undefined}
                    />
                  );
                })}
              </View>
              <Text style={styles.totalRatingsText}>({place.totalRatings} opiniones en Google)</Text>
            </View>
          )}

          <Text style={styles.cityText}>{place.city}</Text>

          {/* Warning banner inside the card if located in caution/danger zones */}
          {isHighRisk && (
            <View
              style={[
                styles.warningBox,
                riskLevel === 'danger' ? styles.dangerWarningBox : styles.cautionWarningBox,
              ]}
            >
              <Feather
                name="alert-octagon"
                size={20}
                color={riskLevel === 'danger' ? Colors.zones.danger : Colors.zones.caution}
              />
              <Text
                style={[
                  styles.warningText,
                  riskLevel === 'danger' ? styles.dangerWarningText : styles.cautionWarningText,
                ]}
              >
                <Text style={styles.boldText}>Advertencia de Seguridad: </Text>
                {`Este lugar se encuentra dentro de una zona clasificada como de riesgo ${riskLevel?.toUpperCase()} (${zone?.name}). Transita con precaución y evita horarios solitarios.`}
              </Text>
            </View>
          )}

          {place.description && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Descripción</Text>
              <Text style={styles.descriptionText}>{place.description}</Text>
            </View>
          )}

          {place.schedule && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Horario</Text>
              <View style={styles.scheduleRow}>
                <Feather name="clock" size={16} color={Colors.text.secondary} style={{ marginRight: Spacing.sm }} />
                <Text style={styles.scheduleText}>{place.schedule}</Text>
              </View>
            </View>
          )}

          {place.reviews && place.reviews.length > 0 && (
            <View style={styles.reviewsSection}>
              <Text style={styles.sectionTitle}>Reseñas destacadas de Google</Text>
              {place.reviews.map((rev) => (
                <View key={rev.id} style={styles.reviewCard}>
                  <View style={styles.reviewHeader}>
                    <View style={styles.avatarPlaceholder}>
                      <Feather name="user" size={14} color={Colors.text.secondary} />
                    </View>
                    <View style={styles.reviewAuthorInfo}>
                      <Text style={styles.reviewAuthor}>{rev.authorName}</Text>
                      <View style={styles.reviewMetaRow}>
                        <View style={styles.starsContainer}>
                          {Array.from({ length: 5 }).map((_, idx) => (
                            <Feather
                              key={idx}
                              name="star"
                              size={10}
                              color={idx < rev.rating ? "#D4AF37" : Colors.text.muted}
                            />
                          ))}
                        </View>
                        <Text style={styles.reviewTime}>{rev.timeRelative}</Text>
                      </View>
                    </View>
                  </View>
                  <Text style={styles.reviewText}>{rev.text}</Text>
                </View>
              ))}
            </View>
          )}

          {zone && (
            <Card style={styles.zoneCard}>
              <Text style={styles.zoneCardTitle}>Información de la Zona</Text>
              <Text style={styles.zoneCardName}>{zone.name}</Text>
              <View style={styles.zoneIndicatorRow}>
                <View
                  style={[
                    styles.riskIndicatorDot,
                    { backgroundColor: Colors.zones[riskLevel || 'safe'] },
                  ]}
                />
                <Text style={styles.zoneRiskText}>
                  {`Nivel de riesgo: ${riskLevel?.toUpperCase()}`}
                </Text>
              </View>
              {zone.description && (
                <Text style={styles.zoneCardDescription}>{zone.description}</Text>
              )}
              <View style={{ flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.sm }}>
                <Button
                  title="Ver en mapa"
                  variant="secondary"
                  style={[styles.zoneMapButton, { flex: 1 }]}
                  onPress={() => {
                    useMapStore.getState().setSelectedZone(zone);
                    router.push('/(tabs)');
                  }}
                />
                <Button
                  title="Ver reportes"
                  variant="primary"
                  style={[styles.zoneMapButton, { flex: 1, backgroundColor: '#000000' }]}
                  onPress={() => {
                    router.push({
                      pathname: '/detail/zone',
                      params: { id: zone.id },
                    });
                  }}
                />
              </View>
            </Card>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background.card,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background.main,
    padding: Spacing.lg,
  },
  errorText: {
    fontSize: Typography.sizes.md,
    color: Colors.text.secondary,
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  backButtonError: {
    width: '100%',
    maxWidth: 200,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border.light,
    marginTop: Platform.OS === 'android' ? 30 : 0,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
  },
  scrollContainer: {
    flexGrow: 1,
    paddingBottom: Spacing.xxl,
  },
  photoContainer: {
    width: '100%',
    height: 250,
  },
  placeImage: {
    width: Dimensions.get('window').width,
    height: 250,
  },
  photoPlaceholder: {
    backgroundColor: Colors.background.main,
    justifyContent: 'center',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border.light,
  },
  placeholderText: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.muted,
    marginTop: Spacing.sm,
  },
  body: {
    padding: Spacing.lg,
  },
  tagRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
    alignItems: 'center',
  },
  categoryTag: {
    fontSize: 10,
    fontWeight: Typography.weights.black,
    color: Colors.text.secondary,
    letterSpacing: 0.5,
  },
  typeTag: {
    fontSize: 9,
    fontWeight: Typography.weights.bold,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  sponsoredTag: {
    backgroundColor: '#FFF9E5',
    color: Colors.zones.sponsored,
  },
  touristTag: {
    backgroundColor: '#EBF5FB',
    color: Colors.zones.tourist,
  },
  placeName: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.black,
    color: Colors.text.primary,
    letterSpacing: -0.5,
    lineHeight: 34,
  },
  cityText: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.secondary,
    marginBottom: Spacing.lg,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  ratingText: {
    fontSize: Typography.sizes.sm + 1,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
  },
  starsContainer: {
    flexDirection: 'row',
    gap: 2,
    alignItems: 'center',
  },
  totalRatingsText: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.secondary,
    marginLeft: Spacing.xs,
  },
  reviewsSection: {
    marginBottom: Spacing.lg,
  },
  reviewCard: {
    padding: Spacing.md,
    backgroundColor: '#FBFBFB',
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border.light,
    marginBottom: Spacing.sm,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  avatarPlaceholder: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.border.light,
    justifyContent: 'center',
    alignItems: 'center',
  },
  reviewAuthorInfo: {
    flex: 1,
  },
  reviewAuthor: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
  },
  reviewMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: 2,
  },
  reviewTime: {
    fontSize: 10,
    color: Colors.text.secondary,
  },
  reviewText: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.secondary,
    lineHeight: 18,
  },
  warningBox: {
    flexDirection: 'row',
    borderWidth: 1.5,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  cautionWarningBox: {
    backgroundColor: '#FFFDF0',
    borderColor: Colors.zones.caution,
  },
  dangerWarningBox: {
    backgroundColor: '#FFECEB',
    borderColor: Colors.zones.danger,
  },
  warningText: {
    flex: 1,
    fontSize: Typography.sizes.sm - 2,
    lineHeight: 18,
  },
  cautionWarningText: {
    color: '#8A6D00',
  },
  dangerWarningText: {
    color: '#9C2518',
  },
  boldText: {
    fontWeight: '700',
  },
  section: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
    marginBottom: Spacing.sm,
  },
  descriptionText: {
    fontSize: Typography.sizes.md - 1,
    color: Colors.text.secondary,
    lineHeight: 22,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scheduleText: {
    fontSize: Typography.sizes.md - 1,
    color: Colors.text.secondary,
  },
  zoneCard: {
    marginTop: Spacing.md,
    padding: Spacing.lg,
  },
  zoneCardTitle: {
    fontSize: 10,
    fontWeight: Typography.weights.bold,
    color: Colors.text.secondary,
    letterSpacing: 0.5,
    marginBottom: Spacing.xs,
  },
  zoneCardName: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
    marginBottom: Spacing.xs,
  },
  zoneIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  riskIndicatorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  zoneRiskText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
  },
  zoneCardDescription: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.secondary,
    lineHeight: 18,
    marginBottom: Spacing.md,
  },
  zoneMapButton: {
    height: 44,
  },
});
