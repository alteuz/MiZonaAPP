import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useMapStore } from '@/logic/stores/useMapStore';
import { Card } from '@/ui/components';
import { Colors, Spacing, Typography, BorderRadius } from '@/ui/styles/theme';
import { Feather } from '@expo/vector-icons';
import { PlaceCategory } from '@/types';

const CATEGORIES: (PlaceCategory | 'Todos')[] = [
  'Todos',
  'Restaurante',
  'Hotel',
  'Museo',
  'Parque',
  'Entretenimiento',
  'Transporte',
  'Comercio',
  'Otro',
];

export default function ExploreScreen() {
  const router = useRouter();
  const { places, zones } = useMapStore();
  const [selectedCategory, setSelectedCategory] = useState<PlaceCategory | 'Todos'>('Todos');

  const filteredPlaces = places.filter((place) => {
    if (selectedCategory === 'Todos') return true;
    return place.category === selectedCategory;
  });

  const getZoneRisk = (zoneId: string | null) => {
    if (!zoneId) return null;
    return zones.find((z) => z.id === zoneId);
  };

  const renderPlaceItem = ({ item }: { item: typeof places[0] }) => {
    const zone = getZoneRisk(item.zoneId);
    const riskLevel = zone?.riskLevel;
    const isHighRisk = riskLevel === 'caution' || riskLevel === 'danger';
    const isSponsored = item.placeType === 'sponsored';

    return (
      <TouchableOpacity
        onPress={() =>
          router.push({
            pathname: '/detail/place',
            params: { id: item.id },
          })
        }
        activeOpacity={0.8}
        style={styles.cardWrapper}
      >
        <Card style={styles.placeCard}>
          <View style={styles.cardHeader}>
            <View style={styles.titleArea}>
              <View style={styles.tagRow}>
                <Text style={styles.categoryTag}>{item.category.toUpperCase()}</Text>
                {isSponsored && (
                  <Text style={[styles.typeTag, styles.sponsoredTag]}>PATROCINADO ⭐</Text>
                )}
              </View>
              <Text style={styles.placeName}>{item.name}</Text>
            </View>
            <Feather name="chevron-right" size={20} color={Colors.text.muted} />
          </View>

          {item.description && (
            <Text style={styles.description} numberOfLines={2}>
              {item.description}
            </Text>
          )}

          <View style={styles.footerRow}>
            {item.schedule && (
              <View style={styles.infoIndicator}>
                <Feather name="clock" size={12} color={Colors.text.secondary} />
                <Text style={styles.infoIndicatorText}>{item.schedule}</Text>
              </View>
            )}

            {zone && (
              <View style={styles.riskBadge}>
                <View
                  style={[
                    styles.riskDot,
                    { backgroundColor: Colors.zones[riskLevel || 'safe'] },
                  ]}
                />
                <Text style={styles.riskBadgeText}>
                  Zona: {zone.name} ({riskLevel?.toUpperCase()})
                </Text>
              </View>
            )}
          </View>

          {/* Warning banner inside the card if located in caution/danger zones */}
          {isHighRisk && (
            <View
              style={[
                styles.warningBanner,
                riskLevel === 'danger' ? styles.dangerBanner : styles.cautionBanner,
              ]}
            >
              <Feather
                name="alert-triangle"
                size={14}
                color={riskLevel === 'danger' ? Colors.zones.danger : Colors.zones.caution}
              />
              <Text
                style={[
                  styles.warningBannerText,
                  riskLevel === 'danger' ? styles.dangerBannerText : styles.cautionBannerText,
                ]}
              >
                Advertencia de seguridad activa en esta zona.
              </Text>
            </View>
          )}
        </Card>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Explorar</Text>
        <Text style={styles.subtitle}>Puntos de interés y lugares turísticos</Text>
      </View>

      {/* Categories Filter Badges */}
      <View style={styles.categoriesContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesScroll}
        >
          {CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => setSelectedCategory(cat)}
                style={[styles.categoryBadge, isActive ? styles.badgeActive : styles.badgeInactive]}
                activeOpacity={0.8}
              >
                <Text style={[styles.badgeText, isActive ? styles.textActive : styles.textInactive]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Places List */}
      <FlatList
        data={filteredPlaces}
        keyExtractor={(item) => item.id}
        renderItem={renderPlaceItem}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Feather name="compass" size={48} color={Colors.text.muted} />
            <Text style={styles.emptyText}>No se encontraron lugares en esta categoría.</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background.main,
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
  categoriesContainer: {
    marginBottom: Spacing.md,
  },
  categoriesScroll: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  categoryBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm - 2,
    borderRadius: BorderRadius.full,
    borderWidth: 1.5,
  },
  badgeActive: {
    backgroundColor: Colors.accent.solid,
    borderColor: Colors.accent.solid,
  },
  badgeInactive: {
    backgroundColor: Colors.background.card,
    borderColor: Colors.border.light,
  },
  badgeText: {
    fontSize: Typography.sizes.xs + 1,
    fontWeight: Typography.weights.bold,
  },
  textActive: {
    color: Colors.text.inverse,
  },
  textInactive: {
    color: Colors.text.primary,
  },
  listContainer: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: 120, // space to avoid overlapping the floating tabs
  },
  cardWrapper: {
    marginBottom: Spacing.md,
  },
  placeCard: {
    padding: Spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  titleArea: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  tagRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
    marginBottom: 4,
    alignItems: 'center',
  },
  categoryTag: {
    fontSize: 9,
    fontWeight: Typography.weights.bold,
    color: Colors.text.secondary,
    letterSpacing: 0.5,
  },
  typeTag: {
    fontSize: 9,
    fontWeight: Typography.weights.bold,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
  },
  sponsoredTag: {
    backgroundColor: '#FFF9E5',
    color: Colors.zones.sponsored,
  },
  placeName: {
    fontSize: Typography.sizes.md + 2,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
    letterSpacing: -0.2,
  },
  description: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.secondary,
    lineHeight: 18,
    marginBottom: Spacing.md,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  infoIndicatorText: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.secondary,
  },
  riskBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  riskDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  riskBadgeText: {
    fontSize: Typography.sizes.xs - 1,
    color: Colors.text.secondary,
    fontWeight: Typography.weights.medium,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.md,
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  cautionBanner: {
    backgroundColor: '#FFFDF0',
    borderColor: Colors.zones.caution,
  },
  dangerBanner: {
    backgroundColor: '#FFECEB',
    borderColor: Colors.zones.danger,
  },
  warningBannerText: {
    fontSize: 10,
    fontWeight: Typography.weights.bold,
  },
  cautionBannerText: {
    color: '#8A6D00',
  },
  dangerBannerText: {
    color: '#9C2518',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxl * 2,
  },
  emptyText: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.secondary,
    textAlign: 'center',
    marginTop: Spacing.md,
  },
});
