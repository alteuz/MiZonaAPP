import {
  IAuthService,
  IDatabaseService,
  UserSession,
  User,
  Zone,
  Report,
  Place,
  VoteType,
  GeoPoint,
  GeoPolygon,
} from '@/types';

// In-memory data store for the mock session
let currentUser: User | null = null;
const authCallbacks: Set<(session: UserSession | null) => void> = new Set();

const mockUser: User = {
  id: 'mock-user-uuid-12345',
  screenName: 'Vecino de Bogotá 🇨🇴',
  email: 'vecino@mizona.co',
  avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&h=100&q=80',
  reportsCount: 3,
  isAdmin: false,
  createdAt: new Date().toISOString(),
};

// Seed mock zones around Bogotá center [-74.08175, 4.60971]
let mockZones: Zone[] = [
  {
    id: 'zone-1-candelaria',
    name: 'La Candelaria — Centro Histórico',
    description: 'Barrio histórico con museos y plazas. Alto flujo turístico durante el día. Se recomienda precaución con pertenencias personales en zonas concurridas y evitar calles solitarias de noche.',
    riskLevel: 'caution',
    geometry: {
      coordinates: [[
        [-74.078, 4.592],
        [-74.068, 4.592],
        [-74.068, 4.602],
        [-74.078, 4.602],
        [-74.078, 4.592]
      ]]
    },
    votesCountSafe: 45,
    votesCountUnsafe: 23,
    reportsCount: 4,
    city: 'Bogotá',
    status: 'active',
    metadata: {},
    createdAt: new Date(Date.now() - 86400000 * 10).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'zone-2-zona-t',
    name: 'Zona T / El Retiro',
    description: 'Zona rosa comercial y gastronómica. Alta presencia de seguridad privada y policía. Excelente iluminación y ambiente peatonal seguro.',
    riskLevel: 'safe',
    geometry: {
      coordinates: [[
        [-74.060, 4.662],
        [-74.048, 4.662],
        [-74.048, 4.672],
        [-74.060, 4.672],
        [-74.060, 4.662]
      ]]
    },
    votesCountSafe: 128,
    votesCountUnsafe: 5,
    reportsCount: 0,
    city: 'Bogotá',
    status: 'active',
    metadata: {},
    createdAt: new Date(Date.now() - 86400000 * 10).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'zone-3-santa-fe',
    name: 'Santa Fe / Los Mártires',
    description: 'Sector céntrico con alta incidencia de reportes por hurto y situaciones de orden público. Se recomienda transitar con máxima precaución y preferiblemente en vehículos de transporte de confianza.',
    riskLevel: 'danger',
    geometry: {
      coordinates: [[
        [-74.092, 4.600],
        [-74.078, 4.600],
        [-74.078, 4.612],
        [-74.092, 4.612],
        [-74.092, 4.600]
      ]]
    },
    votesCountSafe: 12,
    votesCountUnsafe: 94,
    reportsCount: 15,
    city: 'Bogotá',
    status: 'active',
    metadata: {},
    createdAt: new Date(Date.now() - 86400000 * 10).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'zone-4-usaquen',
    name: 'Usaquén Gastronómico',
    description: 'Zona de interés cultural, arquitectura colonial y gran oferta culinaria. Actividad artesanal y turística muy activa los fines de semana.',
    riskLevel: 'tourist',
    geometry: {
      coordinates: [[
        [-74.038, 4.694],
        [-74.025, 4.694],
        [-74.025, 4.706],
        [-74.038, 4.706],
        [-74.038, 4.694]
      ]]
    },
    votesCountSafe: 76,
    votesCountUnsafe: 15,
    reportsCount: 2,
    city: 'Bogotá',
    status: 'active',
    metadata: {},
    createdAt: new Date(Date.now() - 86400000 * 10).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'zone-5-teusaquillo',
    name: 'Teusaquillo / Parque Simón Bolívar',
    description: 'Extensa área verde y cultural en el centro geográfico de la ciudad. Cuenta con ciclovías, lagos, senderos deportivos y amplia seguridad diurna. Excelente para actividades al aire libre.',
    riskLevel: 'safe',
    geometry: {
      coordinates: [[
        [-74.102, 4.650],
        [-74.082, 4.650],
        [-74.082, 4.668],
        [-74.102, 4.668],
        [-74.102, 4.650]
      ]]
    },
    votesCountSafe: 195,
    votesCountUnsafe: 8,
    reportsCount: 0,
    city: 'Bogotá',
    status: 'active',
    metadata: {},
    createdAt: new Date(Date.now() - 86400000 * 10).toISOString(),
    updatedAt: new Date().toISOString(),
  }
];

let mockPlaces: Place[] = [
  {
    id: 'place-1-museo-del-oro',
    name: 'Museo del Oro',
    description: 'Alberga la colección de orfebrería prehispánica más grande del mundo. Un imperdible en el centro de Bogotá.',
    category: 'Museo',
    location: {
      longitude: -74.0723,
      latitude: 4.6015,
    },
    photos: [
      'https://images.unsplash.com/photo-1580537659496-0a51ae9904d9?auto=format&fit=crop&w=600&q=80',
    ],
    schedule: 'Martes a Sábado: 09:00 - 19:00, Domingo: 10:00 - 17:00',
    placeType: 'tourist',
    isActive: true,
    zoneId: 'zone-1-candelaria',
    city: 'Bogotá',
    googlePlaceId: 'chIJD3QG6eubP44RkC_X8t4gXfE',
    rating: 4.8,
    totalRatings: 4820,
    reviews: [
      {
        id: 'rev-gold-1',
        authorName: 'Camila Ospina',
        rating: 5,
        text: 'La colección de oro prehispánico es impresionante. Todo está muy bien organizado y las explicaciones son excelentes. Visita obligada en Bogotá.',
        timeRelative: 'Hace 2 semanas',
      },
      {
        id: 'rev-gold-2',
        authorName: 'Juan Carlos Gómez',
        rating: 4,
        text: 'Muy bonito y educativo. Los domingos la entrada es gratuita pero se llena bastante. Recomiendo ir entre semana si es posible.',
        timeRelative: 'Hace un mes',
      }
    ],
    createdAt: new Date().toISOString(),
  },
  {
    id: 'place-2-andres-t',
    name: 'Andrés Carne de Res (Zona T)',
    description: 'Restaurante y bar icónico conocido por su atmósfera vibrante, decoración surrealista y excelentes carnes.',
    category: 'Restaurante',
    location: {
      longitude: -74.0545,
      latitude: 4.6658,
    },
    photos: [
      'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80',
    ],
    schedule: 'Lunes a Domingo: 12:00 - 02:00',
    placeType: 'sponsored',
    isActive: true,
    zoneId: 'zone-2-zona-t',
    city: 'Bogotá',
    googlePlaceId: 'chIJX5N45SqaP44Rcr5VvN1qU78',
    rating: 4.6,
    totalRatings: 15300,
    reviews: [
      {
        id: 'rev-andres-1',
        authorName: 'Mateo Restrepo',
        rating: 5,
        text: 'Una experiencia única en la vida. La comida es excelente (el lomo al trapo espectacular) y la rumba/ambiente no tiene comparación.',
        timeRelative: 'Hace 3 días',
      },
      {
        id: 'rev-andres-2',
        authorName: 'Sofia Velez',
        rating: 4,
        text: 'Excelente comida y ambiente muy alegre. Los precios son algo elevados pero vale la pena por toda la experiencia y el servicio.',
        timeRelative: 'Hace 1 semana',
      }
    ],
    createdAt: new Date().toISOString(),
  },
  {
    id: 'place-3-monserrate',
    name: 'Cerro de Monserrate',
    description: 'El cerro tutelar más famoso de la ciudad. Accesible por teleférico, funicular o sendero peatonal.',
    category: 'Parque',
    location: {
      longitude: -74.0555,
      latitude: 4.6052,
    },
    photos: [
      'https://images.unsplash.com/photo-1596436889106-be35e843f974?auto=format&fit=crop&w=600&q=80',
    ],
    schedule: 'Lunes a Sábado: 06:30 - 23:30, Domingo: 05:30 - 18:30',
    placeType: 'tourist',
    isActive: true,
    zoneId: 'zone-1-candelaria',
    city: 'Bogotá',
    googlePlaceId: 'chIJAQAAAGubP44Ry-9Fp4gXfD0',
    rating: 4.7,
    totalRatings: 25400,
    reviews: [
      {
        id: 'rev-monserrate-1',
        authorName: 'Alejandro Patiño',
        rating: 5,
        text: 'La vista de toda Bogotá desde arriba es increíble. Subí en teleférico y bajé en funicular. Muy organizado y seguro arriba.',
        timeRelative: 'Hace 5 días',
      },
      {
        id: 'rev-monserrate-2',
        authorName: 'Diana Turbay',
        rating: 5,
        text: 'Lugar mágico. El santuario es hermoso y hay varios restaurantes y locales de comida típica colombiana. Recomendado ir al atardecer.',
        timeRelative: 'Hace 2 semanas',
      }
    ],
    createdAt: new Date().toISOString(),
  },
  {
    id: 'place-4-plaza-de-bolivar',
    name: 'Plaza de Bolívar',
    description: 'La plaza principal de Bogotá, rodeada por el Capitolio Nacional, el Palacio de Justicia, la Catedral Primada y el Palacio Liévano.',
    category: 'Otro',
    location: {
      longitude: -74.0760,
      latitude: 4.5981,
    },
    photos: [
      'https://images.unsplash.com/photo-1590001155093-a3c66ab0c3ff?auto=format&fit=crop&w=600&q=80',
    ],
    schedule: 'Abierto 24 horas',
    placeType: 'tourist',
    isActive: true,
    zoneId: 'zone-1-candelaria',
    city: 'Bogotá',
    googlePlaceId: 'ChIJd2mR5eubP44R-mQxGqI_350',
    rating: 4.6,
    totalRatings: 32400,
    reviews: [
      {
        id: 'rev-bolivar-1',
        authorName: 'Carlos Mario Ruiz',
        rating: 5,
        text: 'Un lugar histórico imperdible con hermosas palomas y gran arquitectura colonial y republicana.',
        timeRelative: 'Hace 1 día',
      },
      {
        id: 'rev-bolivar-2',
        authorName: 'Patricia Restrepo',
        rating: 4,
        text: 'Muy imponente. Hay mucha gente vendiendo maíz y tomando fotos. Cuidado con los carteristas en las horas pico.',
        timeRelative: 'Hace 3 días',
      }
    ],
    createdAt: new Date().toISOString(),
  },
  {
    id: 'place-5-simon-bolivar',
    name: 'Parque Metropolitano Simón Bolívar',
    description: 'El parque urbano más grande e importante de la ciudad, con un inmenso lago central, ciclovías, zonas de picnic y escenarios para conciertos.',
    category: 'Parque',
    location: {
      longitude: -74.0931,
      latitude: 4.6581,
    },
    photos: [
      'https://images.unsplash.com/photo-1568992687947-868a62a9f521?auto=format&fit=crop&w=600&q=80',
    ],
    schedule: 'Lunes a Domingo: 06:00 - 18:00',
    placeType: 'tourist',
    isActive: true,
    zoneId: 'zone-5-teusaquillo',
    city: 'Bogotá',
    googlePlaceId: 'ChIJi7s35SuaP44RcT5VvN1qU80',
    rating: 4.7,
    totalRatings: 42100,
    reviews: [
      {
        id: 'rev-simon-1',
        authorName: 'Felipe Santos',
        rating: 5,
        text: 'El mejor parque para trotar o ir a caminar los fines de semana. Las zonas verdes están muy cuidadas.',
        timeRelative: 'Hace 2 días',
      },
      {
        id: 'rev-simon-2',
        authorName: 'Liliana Rojas',
        rating: 5,
        text: 'Hermoso lago, se pueden alquilar botes. Súper seguro y familiar.',
        timeRelative: 'Hace 5 días',
      }
    ],
    createdAt: new Date().toISOString(),
  },
  {
    id: 'place-6-jardin-botanico',
    name: 'Jardín Botánico José Celestino Mutis',
    description: 'El jardín botánico más grande de Colombia. Alberga invernaderos temáticos, incluyendo el Tropicario, que recrea diversos ecosistemas del país.',
    category: 'Parque',
    location: {
      longitude: -74.0991,
      latitude: 4.6685,
    },
    photos: [
      'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=600&q=80',
    ],
    schedule: 'Martes a Viernes: 08:00 - 17:00, Sábado y Domingo: 09:00 - 17:00',
    placeType: 'tourist',
    isActive: true,
    zoneId: 'zone-5-teusaquillo',
    city: 'Bogotá',
    googlePlaceId: 'ChIJj7s35SuaP44RcT5VvN1qU81',
    rating: 4.8,
    totalRatings: 18900,
    reviews: [
      {
        id: 'rev-botanico-1',
        authorName: 'Mónica Giraldo',
        rating: 5,
        text: 'El Tropicario es espectacular, vale totalmente la entrada adicional. Un lugar súper tranquilo para desconectarse de la ciudad.',
        timeRelative: 'Hace 1 semana',
      },
      {
        id: 'rev-botanico-2',
        authorName: 'Andrés Felipe',
        rating: 5,
        text: 'Excelente lugar para ir en pareja o familia. Todo muy limpio y el personal es muy educado.',
        timeRelative: 'Hace 2 semanas',
      }
    ],
    createdAt: new Date().toISOString(),
  },
  {
    id: 'place-7-pulgas-usaquen',
    name: 'Mercado de las Pulgas de Usaquén',
    description: 'Mercado artesanal al aire libre muy popular que se realiza todos los domingos y festivos en el casco histórico de Usaquén.',
    category: 'Comercio',
    location: {
      longitude: -74.0298,
      latitude: 4.6974,
    },
    photos: [
      'https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?auto=format&fit=crop&w=600&q=80',
    ],
    schedule: 'Domingos y Festivos: 09:00 - 18:00',
    placeType: 'tourist',
    isActive: true,
    zoneId: 'zone-4-usaquen',
    city: 'Bogotá',
    googlePlaceId: 'ChIJZ5N45SqaP44Rcr5VvN1qU82',
    rating: 4.6,
    totalRatings: 12500,
    reviews: [
      {
        id: 'rev-pulgas-1',
        authorName: 'Gustavo Petro',
        rating: 5,
        text: 'Excelente variedad de artesanías colombianas, dulces típicos y música en vivo. Muy buen plan de domingo.',
        timeRelative: 'Hace 3 días',
      },
      {
        id: 'rev-pulgas-2',
        authorName: 'Verónica Alcocer',
        rating: 4,
        text: 'Muy concurrido, pero con muy buen ambiente. Hay restaurantes espectaculares en los alrededores.',
        timeRelative: 'Hace 1 semana',
      }
    ],
    createdAt: new Date().toISOString(),
  }
];

let mockReports: Report[] = [
  {
    id: 'report-1',
    userId: 'some-other-user',
    zoneId: 'zone-1-candelaria',
    title: 'Carterazo cerca de Plaza de Bolívar',
    incidentType: 'Robo/Hurto',
    description: 'Robo por sorpresa por dos hombres en motocicleta cerca del Palacio de Justicia. Estar muy atentos al teléfono móvil.',
    photoUrl: null,
    location: {
      longitude: -74.075,
      latitude: 4.598
    },
    status: 'approved',
    upvotes: 8,
    downvotes: 1,
    userScreenName: 'Maria_Sanhueza',
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
  {
    id: 'report-2',
    userId: 'some-other-user-2',
    zoneId: 'zone-3-santa-fe',
    title: 'Presencia sospechosa en callejón',
    incidentType: 'Presencia sospechosa',
    description: 'Varios individuos merodeando los carros estacionados. Se reporta venta de estupefacientes en la esquina.',
    photoUrl: null,
    location: {
      longitude: -74.085,
      latitude: 4.605
    },
    status: 'approved',
    upvotes: 14,
    downvotes: 0,
    userScreenName: 'VecinoAlertaCentro',
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
  }
];

const mockUserVotes: Record<string, VoteType> = {};
const mockReportVerdicts: Record<string, 'up' | 'down'> = {};

export class MockAuthService implements IAuthService {
  async signUp(email: string, password: string, screenName: string): Promise<UserSession> {
    currentUser = {
      id: 'mock-user-' + Math.random().toString(36).substring(2, 9),
      screenName: screenName || 'Vecino Nuevo',
      email,
      avatarUrl: null,
      reportsCount: 0,
      isAdmin: false,
      createdAt: new Date().toISOString(),
    };
    const session = {
      user: currentUser,
      accessToken: 'mock-jwt-token-xyz',
    };
    this.notifyCallbacks(session);
    return session;
  }

  async signIn(email: string, _password: string): Promise<UserSession> {
    currentUser = {
      ...mockUser,
      email,
    };
    const session = {
      user: currentUser,
      accessToken: 'mock-jwt-token-xyz',
    };
    this.notifyCallbacks(session);
    return session;
  }

  async signInWithGoogle(): Promise<UserSession> {
    currentUser = {
      ...mockUser,
    };
    const session = {
      user: currentUser,
      accessToken: 'mock-jwt-token-google',
    };
    this.notifyCallbacks(session);
    return session;
  }

  async signOut(): Promise<void> {
    currentUser = null;
    this.notifyCallbacks(null);
  }

  async resetPassword(_email: string): Promise<void> {
    // Mock successful reset trigger
  }

  async getCurrentSession(): Promise<UserSession | null> {
    if (!currentUser) return null;
    return {
      user: currentUser,
      accessToken: 'mock-jwt-token-xyz',
    };
  }

  onAuthStateChange(callback: (session: UserSession | null) => void): () => void {
    authCallbacks.add(callback);
    // Trigger initially
    if (currentUser) {
      callback({
        user: currentUser,
        accessToken: 'mock-jwt-token-xyz',
      });
    } else {
      callback(null);
    }

    return () => {
      authCallbacks.delete(callback);
    };
  }

  private notifyCallbacks(session: UserSession | null) {
    authCallbacks.forEach((cb) => cb(session));
  }
}

export class MockDatabaseService implements IDatabaseService {
  private zoneCallbacks: Set<(payload: any) => void> = new Set();
  private reportCallbacks: Set<(payload: any) => void> = new Set();

  async fetchZones(_city?: string): Promise<Zone[]> {
    return mockZones;
  }

  async fetchPlaces(_city?: string): Promise<Place[]> {
    return mockPlaces;
  }

  async fetchReports(zoneId?: string): Promise<Report[]> {
    if (zoneId) {
      return mockReports.filter((r) => r.zoneId === zoneId);
    }
    return mockReports;
  }

  async createReport(report: {
    title: string;
    incidentType: any;
    description?: string;
    photoUrl?: string;
    zoneId: string;
  }): Promise<Report> {
    // Find zone to calculate mockup location coordinates near centroid
    const zone = mockZones.find((z) => z.id === report.zoneId);
    let location: GeoPoint = { latitude: -33.45694, longitude: -70.64827 };
    if (zone && zone.geometry.coordinates[0]?.[0]) {
      const p = zone.geometry.coordinates[0][0];
      location = { longitude: p[0], latitude: p[1] };
    }

    const newReport: Report = {
      id: 'report-' + Math.random().toString(36).substring(2, 9),
      userId: currentUser?.id || 'mock-user-uuid-12345',
      zoneId: report.zoneId,
      title: report.title,
      incidentType: report.incidentType,
      description: report.description || null,
      photoUrl: report.photoUrl || null,
      location,
      status: 'approved',
      upvotes: 0,
      downvotes: 0,
      userScreenName: currentUser?.screenName || 'Vecino Anónimo',
      createdAt: new Date().toISOString(),
    };

    mockReports.push(newReport);

    // Update zone report count locally
    mockZones = mockZones.map((z) => {
      if (z.id === report.zoneId) {
        return { ...z, reportsCount: z.reportsCount + 1 };
      }
      return z;
    });

    // Notify subscriptions
    const updatedZone = mockZones.find((z) => z.id === report.zoneId);
    if (updatedZone) {
      this.zoneCallbacks.forEach((cb) =>
        cb({ eventType: 'UPDATE', new: updatedZone, old: { id: report.zoneId } })
      );
    }

    this.reportCallbacks.forEach((cb) =>
      cb({ eventType: 'INSERT', new: newReport, old: {} })
    );

    return newReport;
  }

  async createZone(zone: {
    name: string;
    geometry: GeoPolygon;
    city?: string;
  }): Promise<Zone> {
    const newZone: Zone = {
      id: 'zone-' + Math.random().toString(36).substring(2, 9),
      name: zone.name,
      description: 'Zona propuesta por el vecino. Pendiente de validación comunitaria.',
      riskLevel: null,
      geometry: zone.geometry,
      votesCountSafe: 0,
      votesCountUnsafe: 0,
      reportsCount: 0,
      city: zone.city || 'Bogotá',
      status: 'pending',
      createdBy: currentUser?.id || 'mock-user-uuid-12345',
      activationThreshold: 3, // Lower threshold for mock/demo testing
      metadata: {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    mockZones.push(newZone);

    // Notify subscriptions
    this.zoneCallbacks.forEach((cb) =>
      cb({ eventType: 'INSERT', new: newZone, old: {} })
    );

    return newZone;
  }

  async castVote(zoneId: string, voteType: VoteType): Promise<void> {
    const previousVote = mockUserVotes[zoneId];
    if (previousVote === voteType) return; // No change

    mockUserVotes[zoneId] = voteType;

    mockZones = mockZones.map((z) => {
      if (z.id === zoneId) {
        let safeOffset = voteType === 'safe' ? 1 : 0;
        let unsafeOffset = voteType === 'unsafe' ? 1 : 0;
        if (previousVote === 'safe') safeOffset -= 1;
        if (previousVote === 'unsafe') unsafeOffset -= 1;

        const safeCount = Math.max(0, z.votesCountSafe + safeOffset);
        const unsafeCount = Math.max(0, z.votesCountUnsafe + unsafeOffset);
        const totalVotes = safeCount + unsafeCount;
        const threshold = z.activationThreshold || 3;

        let status = z.status;
        if (status === 'pending' && totalVotes >= threshold) {
          status = 'active';
        }

        let riskLevel = z.riskLevel;
        if (status === 'active') {
          if (totalVotes === 0) {
            riskLevel = 'caution';
          } else {
            const safeRatio = safeCount / totalVotes;
            const unsafeRatio = unsafeCount / totalVotes;
            if (safeRatio >= 0.70) {
              riskLevel = 'safe';
            } else if (unsafeRatio >= 0.70) {
              riskLevel = 'danger';
            } else {
              riskLevel = 'caution';
            }
          }
        }

        return {
          ...z,
          votesCountSafe: safeCount,
          votesCountUnsafe: unsafeCount,
          status,
          riskLevel,
          updatedAt: new Date().toISOString(),
        };
      }
      return z;
    });

    // Notify subscriptions
    const updatedZone = mockZones.find((z) => z.id === zoneId);
    if (updatedZone) {
      this.zoneCallbacks.forEach((cb) =>
        cb({ eventType: 'UPDATE', new: updatedZone, old: { id: zoneId } })
      );
    }
  }

  async getUserVote(zoneId: string): Promise<VoteType | null> {
    return mockUserVotes[zoneId] || null;
  }

  async castReportVote(reportId: string, verdict: 'up' | 'down'): Promise<void> {
    const prevVerdict = mockReportVerdicts[reportId];
    if (prevVerdict === verdict) return;

    mockReportVerdicts[reportId] = verdict;

    mockReports = mockReports.map((r) => {
      if (r.id === reportId) {
        let upOffset = verdict === 'up' ? 1 : 0;
        let downOffset = verdict === 'down' ? 1 : 0;
        if (prevVerdict === 'up') upOffset -= 1;
        if (prevVerdict === 'down') downOffset -= 1;

        return {
          ...r,
          upvotes: Math.max(0, r.upvotes + upOffset),
          downvotes: Math.max(0, r.downvotes + downOffset),
        };
      }
      return r;
    });

    const updatedReport = mockReports.find((r) => r.id === reportId);
    if (updatedReport) {
      this.reportCallbacks.forEach((cb) =>
        cb({ eventType: 'UPDATE', new: updatedReport, old: { id: reportId } })
      );
    }
  }

  subscribeToZones(callback: (payload: any) => void): () => void {
    this.zoneCallbacks.add(callback);
    return () => {
      this.zoneCallbacks.delete(callback);
    };
  }

  subscribeToReports(callback: (payload: any) => void): () => void {
    this.reportCallbacks.add(callback);
    return () => {
      this.reportCallbacks.delete(callback);
    };
  }
}
