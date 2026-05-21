import { User, Zone, Report, Place, VoteType, GeoPoint, GeoPolygon } from './domain';

export interface UserSession {
  user: User;
  accessToken: string;
}

export interface IAuthService {
  signUp(email: string, password: string, screenName: string): Promise<UserSession>;
  signIn(email: string, password: string): Promise<UserSession>;
  signInWithGoogle(): Promise<UserSession>;
  signOut(): Promise<void>;
  resetPassword(email: string): Promise<void>;
  getCurrentSession(): Promise<UserSession | null>;
  onAuthStateChange(callback: (session: UserSession | null) => void): () => void;
}

export interface IDatabaseService {
  fetchZones(city?: string): Promise<Zone[]>;
  fetchPlaces(city?: string): Promise<Place[]>;
  fetchReports(zoneId?: string): Promise<Report[]>;
  createReport(report: {
    title: string;
    incidentType: string;
    description?: string;
    photoUrl?: string;
    zoneId: string;
  }): Promise<Report>;
  createZone(zone: {
    name: string;
    geometry: GeoPolygon;
    city?: string;
  }): Promise<Zone>;
  castVote(zoneId: string, voteType: VoteType): Promise<void>;
  getUserVote(zoneId: string): Promise<VoteType | null>;
  castReportVote(reportId: string, verdict: 'up' | 'down'): Promise<void>;
  
  // Realtime subscriptions
  subscribeToZones(callback: (payload: { eventType: 'INSERT' | 'UPDATE' | 'DELETE'; new: Zone; old: Partial<Zone> }) => void): () => void;
  subscribeToReports(callback: (payload: { eventType: 'INSERT' | 'UPDATE' | 'DELETE'; new: Report; old: Partial<Report> }) => void): () => void;
}

export interface INotificationService {
  requestPermissions(): Promise<boolean>;
  sendLocalNotification(title: string, body: string): Promise<void>;
  vibrate(durationMs?: number): void;
}
