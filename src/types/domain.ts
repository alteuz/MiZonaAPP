export type RiskLevel = 'safe' | 'caution' | 'danger' | 'tourist';

export type IncidentType =
  | 'Robo/Hurto'
  | 'Vandalismo'
  | 'Iluminación deficiente'
  | 'Presencia sospechosa'
  | 'Accidente'
  | 'Otro';

export type ReportStatus = 'pending' | 'approved' | 'rejected';

export type PlaceCategory =
  | 'Restaurante'
  | 'Hotel'
  | 'Museo'
  | 'Parque'
  | 'Entretenimiento'
  | 'Transporte'
  | 'Comercio'
  | 'Otro';

export type PlaceType = 'tourist' | 'sponsored';

export type VoteType = 'safe' | 'unsafe';

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface GeoPolygon {
  // An array of linear rings, where the first ring is the exterior ring
  // Each point in Mapbox/GeoJSON is [longitude, latitude]
  coordinates: [number, number][][];
}

export interface User {
  id: string;
  screenName: string;
  email?: string;
  avatarUrl: string | null;
  reportsCount: number;
  isAdmin: boolean;
  createdAt: string;
}

export interface Zone {
  id: string;
  name: string;
  description: string | null;
  riskLevel: RiskLevel | null;
  geometry: GeoPolygon;
  votesCountSafe: number;
  votesCountUnsafe: number;
  reportsCount: number;
  city: string;
  status: 'pending' | 'active' | 'rejected';
  createdBy?: string | null;
  activationThreshold?: number;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface Report {
  id: string;
  userId: string | null;
  zoneId: string | null;
  title: string;
  incidentType: IncidentType;
  description: string | null;
  photoUrl: string | null;
  location: GeoPoint | null;
  status: ReportStatus;
  upvotes: number;
  downvotes: number;
  userScreenName?: string;
  createdAt: string;
}

export interface Vote {
  id: string;
  userId: string;
  zoneId: string;
  voteType: VoteType;
  createdAt: string;
}

export interface PlaceReview {
  id: string;
  authorName: string;
  rating: number;
  text: string;
  timeRelative: string;
  avatarUrl?: string;
}

export interface Place {
  id: string;
  name: string;
  description: string | null;
  category: PlaceCategory;
  location: GeoPoint;
  photos: string[];
  schedule: string | null;
  placeType: PlaceType;
  isActive: boolean;
  zoneId: string | null;
  city: string;
  googlePlaceId?: string | null;
  rating?: number | null;
  totalRatings?: number | null;
  reviews?: PlaceReview[];
  createdAt: string;
}
