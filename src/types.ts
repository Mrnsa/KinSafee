export interface Contact {
  id: string;
  name: string;
  phone: string;
  isSecurity?: boolean;
}

export interface EmergencyAlert {
  id: string;
  timestamp: number;
  location: {
    lat: number;
    lng: number;
  };
  status: 'active' | 'resolved';
}

export const KINSHASA_CENTER = { lat: -4.325, lng: 15.3222 };

export const SAFE_ZONES = [
  { id: '1', name: 'Gombe - Zone Sécurisée', lat: -4.305, lng: 15.305, type: 'safe' },
  { id: '2', name: 'Commissariat Central', lat: -4.320, lng: 15.315, type: 'police' },
  { id: '3', name: 'Hôpital de Kinshasa', lat: -4.335, lng: 15.330, type: 'medical' },
];
