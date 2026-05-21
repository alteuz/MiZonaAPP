import { supabase } from './supabaseClient';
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
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';

WebBrowser.maybeCompleteAuthSession();

// Helper to map DB types to domain types
const mapDbUser = (dbUser: any): User => ({
  id: dbUser.id,
  screenName: dbUser.screen_name,
  avatarUrl: dbUser.avatar_url,
  reportsCount: dbUser.reports_count || 0,
  isAdmin: dbUser.is_admin || false,
  createdAt: dbUser.created_at,
});

const mapDbZone = (dbZone: any): Zone => ({
  id: dbZone.id,
  name: dbZone.name,
  description: dbZone.description,
  riskLevel: dbZone.risk_level,
  geometry: dbZone.geometry,
  votesCountSafe: dbZone.votes_count_safe || 0,
  votesCountUnsafe: dbZone.votes_count_unsafe || 0,
  reportsCount: dbZone.reports_count || 0,
  city: dbZone.city,
  status: dbZone.status,
  createdBy: dbZone.created_by,
  activationThreshold: dbZone.activation_threshold,
  metadata: dbZone.metadata || {},
  createdAt: dbZone.created_at,
  updatedAt: dbZone.updated_at,
});

const mapDbReport = (dbReport: any): Report => {
  const coords = dbReport.location?.coordinates;
  return {
    id: dbReport.id,
    userId: dbReport.user_id,
    zoneId: dbReport.zone_id,
    title: dbReport.title || 'Reporte de incidente',
    incidentType: dbReport.incident_type,
    description: dbReport.description,
    photoUrl: dbReport.photo_url,
    location: coords ? {
      longitude: coords[0],
      latitude: coords[1],
    } : null,
    status: dbReport.status,
    upvotes: dbReport.upvotes || 0,
    downvotes: dbReport.downvotes || 0,
    userScreenName: dbReport.users?.screen_name || 'Vecino Anónimo',
    createdAt: dbReport.created_at,
  };
};

const mapDbPlace = (dbPlace: any): Place => {
  const coords = dbPlace.location?.coordinates || [0, 0];
  return {
    id: dbPlace.id,
    name: dbPlace.name,
    description: dbPlace.description,
    category: dbPlace.category,
    location: {
      longitude: coords[0],
      latitude: coords[1],
    },
    photos: dbPlace.photos || [],
    schedule: dbPlace.schedule,
    placeType: dbPlace.place_type,
    isActive: dbPlace.is_active,
    zoneId: dbPlace.zone_id,
    city: dbPlace.city,
    createdAt: dbPlace.created_at,
  };
};

export class SupabaseAuthService implements IAuthService {
  async signUp(email: string, password: string, screenName: string): Promise<UserSession> {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          screen_name: screenName,
        },
      },
    });

    if (error) throw new Error(error.message);
    if (!data.session || !data.user) {
      throw new Error('El registro fue exitoso, pero se requiere confirmación por email.');
    }

    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('*')
      .eq('id', data.user.id)
      .single();

    if (profileError) {
      throw new Error(`Error al recuperar el perfil creado: ${profileError.message}`);
    }

    return {
      user: {
        ...mapDbUser(profile),
        email: data.user.email,
      },
      accessToken: data.session.access_token,
    };
  }

  async signIn(email: string, password: string): Promise<UserSession> {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw new Error(error.message);
    if (!data.session || !data.user) {
      throw new Error('No se pudo establecer la sesión.');
    }

    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('*')
      .eq('id', data.user.id)
      .single();

    if (profileError) {
      throw new Error(`Error al recuperar el perfil: ${profileError.message}`);
    }

    return {
      user: {
        ...mapDbUser(profile),
        email: data.user.email,
      },
      accessToken: data.session.access_token,
    };
  }

  async signInWithGoogle(): Promise<UserSession> {
    const redirectUrl = Linking.createURL('/(auth)/login');
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUrl,
        skipBrowserRedirect: true,
      },
    });

    if (error) throw new Error(error.message);
    if (!data?.url) throw new Error('No se pudo generar la URL de autenticación.');

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectUrl);

    if (result.type !== 'success' || !result.url) {
      throw new Error('Autenticación cancelada por el usuario.');
    }

    // Extract access_token and refresh_token from url fragment
    const parsedUrl = Linking.parse(result.url);
    const fragment = parsedUrl.queryParams;
    
    // In some cases expo-linking parses fragment as queryParams
    let accessToken = fragment?.access_token as string | undefined;
    let refreshToken = fragment?.refresh_token as string | undefined;

    if (!accessToken) {
      // Fallback manual parse if parameters are in hash fragment
      const hashIndex = result.url.indexOf('#');
      if (hashIndex !== -1) {
        const hash = result.url.substring(hashIndex + 1);
        const params = new URLSearchParams(hash);
        accessToken = params.get('access_token') || undefined;
        refreshToken = params.get('refresh_token') || undefined;
      }
    }

    if (!accessToken || !refreshToken) {
      throw new Error('No se recibieron los tokens de acceso de la redirección.');
    }

    const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });

    if (sessionError) throw new Error(sessionError.message);
    if (!sessionData.session || !sessionData.user) {
      throw new Error('Error al inicializar sesión con tokens.');
    }

    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('*')
      .eq('id', sessionData.user.id)
      .single();

    if (profileError) {
      throw new Error(`Error al recuperar el perfil: ${profileError.message}`);
    }

    return {
      user: {
        ...mapDbUser(profile),
        email: sessionData.user.email,
      },
      accessToken: sessionData.session.access_token,
    };
  }

  async signOut(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
  }

  async resetPassword(email: string): Promise<void> {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) throw new Error(error.message);
  }

  async getCurrentSession(): Promise<UserSession | null> {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error || !session || !session.user) return null;

    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('*')
      .eq('id', session.user.id)
      .single();

    if (profileError || !profile) return null;

    return {
      user: {
        ...mapDbUser(profile),
        email: session.user.email,
      },
      accessToken: session.access_token,
    };
  }

  onAuthStateChange(callback: (session: UserSession | null) => void): () => void {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        const { data: profile } = await supabase
          .from('users')
          .select('*')
          .eq('id', session.user.id)
          .single();

        if (profile) {
          callback({
            user: {
              ...mapDbUser(profile),
              email: session.user.email,
            },
            accessToken: session.access_token,
          });
          return;
        }
      }
      callback(null);
    });

    return () => {
      subscription.unsubscribe();
    };
  }
}

export class SupabaseDatabaseService implements IDatabaseService {
  async fetchZones(city?: string): Promise<Zone[]> {
    let query = supabase.from('zones').select('*');
    if (city) {
      query = query.eq('city', city);
    }
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data || []).map(mapDbZone);
  }

  async fetchPlaces(city?: string): Promise<Place[]> {
    let query = supabase.from('places').select('*').eq('is_active', true);
    if (city) {
      query = query.eq('city', city);
    }
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data || []).map(mapDbPlace);
  }

  async fetchReports(zoneId?: string): Promise<Report[]> {
    let query = supabase
      .from('reports')
      .select('*, users(screen_name)')
      .eq('status', 'approved'); // Only return approved reports to general users
    
    if (zoneId) {
      query = query.eq('zone_id', zoneId);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data || []).map(mapDbReport);
  }

  async createReport(report: {
    title: string;
    incidentType: string;
    description?: string;
    photoUrl?: string;
    zoneId: string;
  }): Promise<Report> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Usuario no autenticado');

    // Fetch the zone geometry to compute its centroid for the report location
    const { data: zoneData } = await supabase
      .from('zones')
      .select('geometry')
      .eq('id', report.zoneId)
      .single();

    let reportLocation = null;
    if (zoneData?.geometry?.coordinates?.[0]) {
      const coords = zoneData.geometry.coordinates[0];
      let sumLng = 0;
      let sumLat = 0;
      const numPoints = coords.length > 1 ? coords.length - 1 : coords.length;
      for (let i = 0; i < numPoints; i++) {
        sumLng += coords[i][0];
        sumLat += coords[i][1];
      }
      reportLocation = {
        type: 'Point',
        coordinates: [sumLng / numPoints, sumLat / numPoints],
      };
    }

    const dbPayload = {
      user_id: user.id,
      zone_id: report.zoneId,
      title: report.title,
      incident_type: report.incidentType,
      description: report.description,
      photo_url: report.photoUrl,
      location: reportLocation,
      status: 'approved', // Auto-approve for MVP testing
    };

    const { data, error } = await supabase
      .from('reports')
      .insert(dbPayload)
      .select('*, users(screen_name)')
      .single();

    if (error) throw new Error(error.message);
    return mapDbReport(data);
  }

  async createZone(zone: {
    name: string;
    geometry: GeoPolygon;
    city?: string;
  }): Promise<Zone> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Usuario no autenticado');

    const dbPayload = {
      name: zone.name,
      geometry: {
        type: 'Polygon',
        coordinates: zone.geometry.coordinates,
      },
      city: zone.city || 'Bogotá',
      status: 'pending',
      created_by: user.id,
    };

    const { data, error } = await supabase
      .from('zones')
      .insert(dbPayload)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return mapDbZone(data);
  }

  async castVote(zoneId: string, voteType: VoteType): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Usuario no autenticado');

    // Upsert vote
    const { error } = await supabase
      .from('votes')
      .upsert(
        {
          user_id: user.id,
          zone_id: zoneId,
          vote_type: voteType,
        },
        { onConflict: 'user_id,zone_id' }
      );

    if (error) throw new Error(error.message);
  }

  async getUserVote(zoneId: string): Promise<VoteType | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from('votes')
      .select('vote_type')
      .eq('user_id', user.id)
      .eq('zone_id', zoneId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return data ? (data.vote_type as VoteType) : null;
  }

  async castReportVote(reportId: string, verdict: 'up' | 'down'): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Usuario no autenticado');

    const { error } = await supabase
      .from('report_verifications')
      .upsert(
        {
          user_id: user.id,
          report_id: reportId,
          verdict,
        },
        { onConflict: 'user_id,report_id' }
      );

    if (error) throw new Error(error.message);
  }

  subscribeToZones(callback: (payload: { eventType: 'INSERT' | 'UPDATE' | 'DELETE'; new: Zone; old: Partial<Zone> }) => void): () => void {
    const channel = supabase
      .channel('zones_realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'zones' },
        (payload: any) => {
          callback({
            eventType: payload.eventType as 'INSERT' | 'UPDATE' | 'DELETE',
            new: payload.new ? mapDbZone(payload.new) : (null as any),
            old: payload.old ? (payload.old as any) : {},
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }

  subscribeToReports(callback: (payload: { eventType: 'INSERT' | 'UPDATE' | 'DELETE'; new: Report; old: Partial<Report> }) => void): () => void {
    const channel = supabase
      .channel('reports_realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'reports' },
        (payload: any) => {
          callback({
            eventType: payload.eventType as 'INSERT' | 'UPDATE' | 'DELETE',
            new: payload.new ? mapDbReport(payload.new) : (null as any),
            old: payload.old ? (payload.old as any) : {},
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }
}
