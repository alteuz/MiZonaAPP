import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { authService } from '@/services';
import { Input, Button, Card } from '@/ui/components';
import { Colors, Spacing, Typography } from '@/ui/styles/theme';
import { Feather } from '@expo/vector-icons';

export default function RecoverScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [validationError, setValidationError] = useState('');

  const handleResetPassword = async () => {
    setValidationError('');
    if (!email) {
      setValidationError('El correo electrónico es obligatorio');
      return;
    }

    setIsLoading(true);
    try {
      await authService.resetPassword(email);
      setIsLoading(false);
      Alert.alert(
        'Enlace Enviado',
        'Se ha enviado un correo electrónico con instrucciones para restablecer tu contraseña.',
        [{ text: 'OK', onPress: () => router.push('/(auth)/login') }]
      );
    } catch (e: any) {
      setIsLoading(false);
      Alert.alert('Error', e.message || 'No se pudo enviar el correo de recuperación.');
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color={Colors.text.primary} />
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={styles.logoText}>Recuperar Contraseña</Text>
          <Text style={styles.subtitleText}>Ingresa tu correo para recibir un enlace de recuperación</Text>
        </View>

        <Card style={styles.formCard}>
          <Input
            label="Correo electrónico"
            placeholder="ejemplo@correo.com"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            error={validationError}
          />

          <Button
            title="Enviar enlace"
            onPress={handleResetPassword}
            isLoading={isLoading}
            style={styles.submitButton}
          />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background.main,
  },
  scrollContainer: {
    flexGrow: 1,
    padding: Spacing.lg,
    justifyContent: 'center',
  },
  backButton: {
    position: 'absolute',
    top: Spacing.xl + (Platform.OS === 'ios' ? 20 : 0),
    left: Spacing.lg,
    zIndex: 10,
    width: 44,
    height: 44,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
    marginTop: Spacing.xxl,
  },
  logoText: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  subtitleText: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.secondary,
    textAlign: 'center',
    marginTop: Spacing.xs,
    paddingHorizontal: Spacing.md,
  },
  formCard: {
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  submitButton: {
    marginTop: Spacing.md,
  },
});
