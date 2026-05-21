import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Email no válido'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
});

export const registerSchema = loginSchema.extend({
  screenName: z
    .string()
    .min(3, 'El nombre debe tener al menos 3 caracteres')
    .max(50, 'El nombre no puede superar los 50 caracteres'),
});

export const reportSchema = z.object({
  title: z
    .string()
    .min(3, 'El título debe tener al menos 3 caracteres')
    .max(100, 'El título no puede superar los 100 caracteres'),
  incidentType: z.enum([
    'Robo/Hurto',
    'Vandalismo',
    'Iluminación deficiente',
    'Presencia sospechosa',
    'Accidente',
    'Otro',
  ]),
  description: z.string().max(500, 'La descripción no puede superar los 500 caracteres').optional(),
  zoneId: z.string().min(1, 'ID de zona inválido'),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ReportInput = z.infer<typeof reportSchema>;

export const zoneProposalSchema = z.object({
  name: z
    .string()
    .min(3, 'El nombre de la zona debe tener al menos 3 caracteres')
    .max(100, 'El nombre de la zona no puede superar los 100 caracteres'),
  radius: z
    .number()
    .min(50, 'El radio mínimo es de 50 metros')
    .max(2000, 'El radio máximo es de 2000 metros'),
});

export type ZoneProposalInput = z.infer<typeof zoneProposalSchema>;
