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
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/logic/hooks/useAuth';
import { Input, Button, Card } from '@/ui/components';
import { Colors, Spacing, Typography } from '@/ui/styles/theme';
import { Feather } from '@expo/vector-icons';

export default function RegisterScreen() {
  const router = useRouter();
  const { register, isLoading, error, clearError } = useAuth();
  
  const [screenName, setScreenName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [validationErrors, setValidationErrors] = useState<{ screenName?: string; email?: string; password?: string }>({});

  const handleRegister = async () => {
    setValidationErrors({});
    clearError();

    let valid = true;
    if (screenName.length < 3) {
      setValidationErrors((prev) => ({ ...prev, screenName: 'El nombre debe tener al menos 3 caracteres' }));
      valid = false;
    }
    if (!email) {
      setValidationErrors((prev) => ({ ...prev, email: 'El correo electrónico es obligatorio' }));
      valid = false;
    }
    if (password.length < 6) {
      setValidationErrors((prev) => ({ ...prev, password: 'La contraseña debe tener al menos 6 caracteres' }));
      valid = false;
    }

    if (!valid) return;

    try {
      await register(email, password, screenName);
      Alert.alert(
        'Registro Exitoso',
        'Tu cuenta ha sido creada. Por favor, verifica tu correo electrónico si es requerido.',
        [
          {
            text: 'OK',
            onPress: () => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace('/(tabs)');
              }
            },
          },
        ]
      );
    } catch (e: any) {
      Alert.alert('Error de Registro', e.message || 'No se pudo crear la cuenta.');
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
          <Text style={styles.logoText}>Crear Cuenta</Text>
          <Text style={styles.subtitleText}>Únete a la red colaborativa de seguridad</Text>
        </View>

        <Card style={styles.formCard}>
          <Input
            label="Nombre de pantalla"
            placeholder="Cómo te verán otros usuarios"
            value={screenName}
            onChangeText={setScreenName}
            error={validationErrors.screenName}
          />

          <Input
            label="Correo electrónico"
            placeholder="ejemplo@correo.com"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            error={validationErrors.email}
          />

          <Input
            label="Contraseña"
            placeholder="Mínimo 6 caracteres"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            error={validationErrors.password}
          />

          <Button
            title="Registrarse"
            onPress={handleRegister}
            isLoading={isLoading}
            style={styles.submitButton}
          />
        </Card>

        <View style={styles.footer}>
          <Text style={styles.footerText}>¿Ya tienes una cuenta? </Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
            <Text style={styles.footerLink}>Inicia Sesión</Text>
          </TouchableOpacity>
        </View>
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
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: Spacing.md,
    marginBottom: Spacing.xl,
  },
  footerText: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.secondary,
  },
  footerLink: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.primary,
    fontWeight: Typography.weights.bold,
  },
});
