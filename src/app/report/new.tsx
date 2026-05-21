import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  SafeAreaView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMapStore } from '@/logic/stores/useMapStore';
import { databaseService } from '@/services';
import { Input, Button, Card } from '@/ui/components';
import { Colors, Spacing, Typography, BorderRadius } from '@/ui/styles/theme';
import { Feather } from '@expo/vector-icons';
import { IncidentType, reportSchema } from '@/types';

const INCIDENT_TYPES: IncidentType[] = [
  'Robo/Hurto',
  'Vandalismo',
  'Iluminación deficiente',
  'Presencia sospechosa',
  'Accidente',
  'Otro',
];

export default function NewReportScreen() {
  const router = useRouter();
  const { zoneId: paramZoneId } = useLocalSearchParams<{ zoneId?: string }>();
  const { zones } = useMapStore();

  const [title, setTitle] = useState('');
  const [incidentType, setIncidentType] = useState<IncidentType>('Robo/Hurto');
  const [description, setDescription] = useState('');
  const [selectedZoneId, setSelectedZoneId] = useState(paramZoneId || (zones[0]?.id || ''));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showTypePicker, setShowTypePicker] = useState(false);
  const [showZonePicker, setShowZonePicker] = useState(false);

  const handleSubmit = async () => {
    setErrors({});
    
    // Validate with Zod
    const validation = reportSchema.safeParse({
      title,
      incidentType,
      description,
      zoneId: selectedZoneId,
    });

    if (!validation.success) {
      const fieldErrors: Record<string, string> = {};
      validation.error.issues.forEach((err: any) => {
        if (err.path[0]) {
          fieldErrors[err.path[0].toString()] = err.message;
        }
      });
      setErrors(fieldErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      await databaseService.createReport({
        title,
        incidentType,
        description,
        zoneId: selectedZoneId,
      });

      // Refresh map reports / stats if needed (automatically handled by Supabase Realtime listeners)
      Alert.alert(
        'Reporte Creado',
        'Tu reporte ha sido enviado y está en proceso de verificación por la comunidad.',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch (e: any) {
      console.error('Error submitting report:', e);
      
      // Friendly message for database spam trigger
      if (e.message && e.message.includes('anti-spam')) {
        Alert.alert(
          'Límite de Reportes',
          'Has alcanzado el límite máximo de 10 reportes en un periodo de 24 horas. Por favor, intenta de nuevo más tarde para evitar spam.'
        );
      } else {
        Alert.alert(
          'Error',
          e.message || 'Ocurrió un error al enviar el reporte. Por favor, intenta de nuevo.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedZone = zones.find((z) => z.id === selectedZoneId);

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
          <Text style={styles.headerTitle}>Nuevo Reporte</Text>
          <View style={{ width: 44 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          keyboardShouldPersistTaps="handled"
        >
          <Card style={styles.formCard}>
            {/* Incident Title */}
            <Input
              label="Título del incidente"
              placeholder="Ej. Alumbrado apagado en calle principal"
              value={title}
              onChangeText={setTitle}
              error={errors.title}
            />

            {/* Incident Type Select Dropdown */}
            <View style={styles.pickerContainer}>
              <Text style={styles.label}>Tipo de Incidente</Text>
              <TouchableOpacity
                style={styles.pickerSelector}
                onPress={() => {
                  setShowTypePicker(!showTypePicker);
                  setShowZonePicker(false);
                }}
              >
                <Text style={styles.pickerText}>{incidentType}</Text>
                <Feather name={showTypePicker ? 'chevron-up' : 'chevron-down'} size={20} color={Colors.text.primary} />
              </TouchableOpacity>
              
              {showTypePicker && (
                <View style={styles.dropdownOptions}>
                  {INCIDENT_TYPES.map((type) => (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.dropdownItem,
                        incidentType === type && styles.dropdownItemActive,
                      ]}
                      onPress={() => {
                        setIncidentType(type);
                        setShowTypePicker(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.dropdownItemText,
                          incidentType === type && styles.dropdownItemTextActive,
                        ]}
                      >
                        {type}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
              {errors.incidentType && <Text style={styles.errorText}>{errors.incidentType}</Text>}
            </View>

            {/* Zone Selector */}
            <View style={styles.pickerContainer}>
              <Text style={styles.label}>Zona Afectada</Text>
              {paramZoneId ? (
                // Locked zone box if pre-selected
                <View style={styles.lockedZoneBox}>
                  <Feather name="map-pin" size={16} color={Colors.text.secondary} />
                  <Text style={styles.lockedZoneText}>{selectedZone?.name || 'Zona seleccionada'}</Text>
                </View>
              ) : (
                <>
                  <TouchableOpacity
                    style={styles.pickerSelector}
                    onPress={() => {
                      setShowZonePicker(!showZonePicker);
                      setShowTypePicker(false);
                    }}
                  >
                    <Text style={styles.pickerText}>
                      {selectedZone ? selectedZone.name : 'Selecciona una zona'}
                    </Text>
                    <Feather name={showZonePicker ? 'chevron-up' : 'chevron-down'} size={20} color={Colors.text.primary} />
                  </TouchableOpacity>

                  {showZonePicker && (
                    <View style={styles.dropdownOptions}>
                      {zones.map((z) => (
                        <TouchableOpacity
                          key={z.id}
                          style={[
                            styles.dropdownItem,
                            selectedZoneId === z.id && styles.dropdownItemActive,
                          ]}
                          onPress={() => {
                            setSelectedZoneId(z.id);
                            setShowZonePicker(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.dropdownItemText,
                              selectedZoneId === z.id && styles.dropdownItemTextActive,
                            ]}
                          >
                            {z.name} ({z.city})
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </>
              )}
              {errors.zoneId && <Text style={styles.errorText}>{errors.zoneId}</Text>}
            </View>

            {/* Description */}
            <Input
              label="Detalles adicionales"
              placeholder="Describe lo sucedido para ayudar a tus vecinos a tomar precauciones"
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              style={styles.textArea}
              error={errors.description}
            />

            <Button
              title="Publicar Reporte"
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
  pickerContainer: {
    marginBottom: Spacing.md,
    width: '100%',
  },
  label: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.medium,
    color: Colors.text.primary,
    marginBottom: Spacing.xs,
  },
  pickerSelector: {
    height: 56,
    borderWidth: 1.5,
    borderColor: Colors.border.light,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  pickerText: {
    fontSize: Typography.sizes.md,
    color: Colors.text.primary,
  },
  lockedZoneBox: {
    height: 56,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background.main,
    gap: Spacing.sm,
    borderWidth: 1.5,
    borderColor: Colors.border.light,
  },
  lockedZoneText: {
    fontSize: Typography.sizes.md,
    color: Colors.text.secondary,
    fontWeight: Typography.weights.medium,
  },
  dropdownOptions: {
    borderWidth: 1.5,
    borderColor: Colors.accent.solid,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.xs,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  dropdownItem: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border.light,
  },
  dropdownItemActive: {
    backgroundColor: Colors.background.main,
  },
  dropdownItemText: {
    fontSize: Typography.sizes.md,
    color: Colors.text.primary,
  },
  dropdownItemTextActive: {
    fontWeight: Typography.weights.bold,
  },
  textArea: {
    height: 120,
    textAlignVertical: 'top',
    paddingVertical: Spacing.sm,
  },
  submitButton: {
    marginTop: Spacing.md,
  },
  errorText: {
    fontSize: Typography.sizes.xs,
    color: Colors.zones.danger,
    marginTop: Spacing.xs,
    fontWeight: Typography.weights.medium,
  },
});
