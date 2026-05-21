import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  FlatList,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMapStore } from '@/logic/stores/useMapStore';
import { useAuthStore } from '@/logic/stores/useAuthStore';
import { databaseService } from '@/services';
import { Card, Button } from '@/ui/components';
import { Colors, Spacing, Typography, BorderRadius } from '@/ui/styles/theme';
import { Feather } from '@expo/vector-icons';
import { Report } from '@/types';

export default function ZoneDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isAuthenticated } = useAuthStore();
  const { zones, castVote } = useMapStore();

  const zone = zones.find((z) => z.id === id);

  const [reports, setReports] = useState<Report[]>([]);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [votingLoading, setVotingLoading] = useState(false);
  const [reportVotingMap, setReportVotingMap] = useState<Record<string, boolean>>({});

  const loadReports = async () => {
    if (!id) return;
    setReportsLoading(true);
    try {
      const data = await databaseService.fetchReports(id);
      setReports(data);
    } catch (error) {
      console.error('Error al cargar reportes:', error);
    } finally {
      setReportsLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [id]);

  if (!zone) {
    return (
      <SafeAreaView style={styles.errorContainer}>
        <Feather name="alert-triangle" size={48} color={Colors.text.muted} />
        <Text style={styles.errorText}>Zona no encontrada.</Text>
        <Button title="Volver" style={styles.backButtonError} onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  const handleZoneVote = async (type: 'safe' | 'unsafe') => {
    setVotingLoading(true);
    try {
      await castVote(zone.id, type);
      Alert.alert('Éxito', 'Tu voto ha sido registrado.');
    } catch (e: any) {
      Alert.alert('Error', e.message || 'No se pudo registrar tu voto.');
    } finally {
      setVotingLoading(false);
    }
  };

  const handleReportVote = async (reportId: string, type: 'up' | 'down') => {
    if (!isAuthenticated) {
      Alert.alert('Iniciar Sesión', 'Debes iniciar sesión para verificar reportes.', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Iniciar Sesión', onPress: () => router.push('/(auth)/login') },
      ]);
      return;
    }

    setReportVotingMap((prev) => ({ ...prev, [reportId]: true }));
    try {
      await databaseService.castReportVote(reportId, type);
      // Refresh reports after voting
      const updated = await databaseService.fetchReports(zone.id);
      setReports(updated);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'No se pudo procesar tu verificación.');
    } finally {
      setReportVotingMap((prev) => ({ ...prev, [reportId]: false }));
    }
  };

  const renderReportItem = ({ item }: { item: Report }) => {
    const isVoting = !!reportVotingMap[item.id];
    const formattedDate = new Date(item.createdAt).toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

    return (
      <Card style={styles.reportCard}>
        <View style={styles.reportHeader}>
          <View style={styles.reportInfo}>
            <Text style={styles.reportCategory}>{item.incidentType.toUpperCase()}</Text>
            <Text style={styles.reportTitle}>{item.title}</Text>
            <Text style={styles.reportMeta}>
              Reportado por {item.userScreenName || 'Usuario'} • {formattedDate}
            </Text>
          </View>
        </View>

        {item.description && (
          <Text style={styles.reportDesc}>{item.description}</Text>
        )}

        <View style={styles.reportFooter}>
          <Text style={styles.verifyText}>¿Es verídico este reporte?</Text>
          <View style={styles.verifyActions}>
            <TouchableOpacity
              style={styles.verifyButton}
              onPress={() => handleReportVote(item.id, 'up')}
              disabled={isVoting}
            >
              <Feather name="check" size={16} color={Colors.zones.safe} />
              <Text style={[styles.verifyCount, { color: Colors.zones.safe }]}>
                {item.upvotes}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.verifyButton}
              onPress={() => handleReportVote(item.id, 'down')}
              disabled={isVoting}
            >
              <Feather name="x" size={16} color={Colors.zones.danger} />
              <Text style={[styles.verifyCount, { color: Colors.zones.danger }]}>
                {item.downvotes}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Card>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color={Colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{zone.name}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Risk Header Panel */}
        <View
          style={[
            styles.riskHeader,
            { borderLeftColor: zone.status === 'pending' ? '#8E8E93' : (Colors.zones[zone.riskLevel || 'caution'] || '#999999') }
          ]}
        >
          <Text style={styles.riskLabel}>
            {zone.status === 'pending' ? 'Estado' : 'Nivel de Riesgo'}
          </Text>
          <Text
            style={[
              styles.riskValue,
              { color: zone.status === 'pending' ? '#8E8E93' : (Colors.zones[zone.riskLevel || 'caution'] || '#999999') }
            ]}
          >
            {zone.status === 'pending' ? 'PENDIENTE DE APROBACIÓN' : (zone.riskLevel || 'caution').toUpperCase()}
          </Text>
          <Text style={styles.zoneDesc}>{zone.description || 'Sin descripción detallada.'}</Text>
        </View>

        {/* Global Zone Votes Stats */}
        <Card style={styles.statsCard}>
          <Text style={styles.sectionTitle}>Percepción de Seguridad</Text>
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{zone.votesCountSafe}</Text>
              <Text style={styles.statLabel}>Seguro</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{zone.votesCountUnsafe}</Text>
              <Text style={styles.statLabel}>Inseguro</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{zone.reportsCount}</Text>
              <Text style={styles.statLabel}>Incidentes</Text>
            </View>
          </View>

          {isAuthenticated ? (
            <View style={styles.voteActions}>
              <Button
                title="Votar Seguro"
                isLoading={votingLoading}
                style={[styles.voteButton, { backgroundColor: '#000000' }]}
                onPress={() => handleZoneVote('safe')}
              />
              <Button
                title="Votar Inseguro"
                variant="secondary"
                isLoading={votingLoading}
                style={styles.voteButton}
                onPress={() => handleZoneVote('unsafe')}
              />
            </View>
          ) : (
            <Text style={styles.authNotice}>
              Inicia sesión para votar sobre la seguridad de esta zona.
            </Text>
          )}
        </Card>

        {/* Reports Header */}
        <View style={styles.reportsHeaderRow}>
          <Text style={styles.sectionTitle}>Reportes Recientes</Text>
          {isAuthenticated && (
            <TouchableOpacity
              style={styles.newReportButton}
              onPress={() => router.push({
                pathname: '/report/new',
                params: { zoneId: zone.id }
              })}
            >
              <Feather name="plus" size={14} color="#000000" />
              <Text style={styles.newReportText}>Reportar</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Reports List */}
        {reportsLoading ? (
          <ActivityIndicator size="small" color="#000000" style={{ marginVertical: Spacing.xl }} />
        ) : reports.length === 0 ? (
          <View style={styles.emptyReports}>
            <Feather name="shield" size={40} color={Colors.text.muted} />
            <Text style={styles.emptyReportsText}>No hay incidentes reportados en esta zona.</Text>
          </View>
        ) : (
          <FlatList
            data={reports}
            keyExtractor={(item) => item.id}
            renderItem={renderReportItem}
            scrollEnabled={false} // since it is inside a ScrollView
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background.main,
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
    backgroundColor: '#FFFFFF',
    marginTop: Platform.OS === 'android' ? 30 : 0,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
    flex: 1,
    textAlign: 'center',
  },
  scrollContainer: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  riskHeader: {
    backgroundColor: '#FFFFFF',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderLeftWidth: 6,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border.light,
  },
  riskLabel: {
    fontSize: 10,
    fontWeight: Typography.weights.bold,
    color: Colors.text.secondary,
    textTransform: 'uppercase',
  },
  riskValue: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.black,
    marginVertical: 2,
  },
  zoneDesc: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.secondary,
    marginTop: Spacing.sm,
    lineHeight: 18,
  },
  statsCard: {
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
    marginBottom: Spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F9F9F9',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
  },
  statBox: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.black,
    color: Colors.text.primary,
  },
  statLabel: {
    fontSize: 10,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  voteActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  voteButton: {
    flex: 1,
    height: 44,
  },
  authNotice: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.secondary,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  reportsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  newReportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: '#000000',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    gap: 4,
  },
  newReportText: {
    fontSize: 11,
    fontWeight: Typography.weights.bold,
    color: '#000000',
  },
  reportCard: {
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  reportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  reportInfo: {
    flex: 1,
  },
  reportCategory: {
    fontSize: 8,
    fontWeight: Typography.weights.bold,
    color: Colors.text.secondary,
    letterSpacing: 0.5,
  },
  reportTitle: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
  },
  reportMeta: {
    fontSize: 10,
    color: Colors.text.muted,
    marginTop: 2,
  },
  reportDesc: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.secondary,
    marginVertical: Spacing.sm,
    lineHeight: 18,
  },
  reportFooter: {
    borderTopWidth: 1,
    borderTopColor: Colors.border.light,
    paddingTop: Spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  verifyText: {
    fontSize: Typography.sizes.xs - 1,
    color: Colors.text.secondary,
  },
  verifyActions: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  verifyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 4,
  },
  verifyCount: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
  },
  emptyReports: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xl,
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border.light,
  },
  emptyReportsText: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.secondary,
    marginTop: Spacing.sm,
  },
});
