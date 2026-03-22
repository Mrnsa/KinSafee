import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Circle } from 'react-leaflet';
import L from 'leaflet';
import { KINSHASA_CENTER, SAFE_ZONES } from '../types';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet marker icon issue
const icon = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png';
const iconShadow = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

interface MapProps {
  userLocation: [number, number] | null;
  isEmergency: boolean;
}

function RecenterMap({ location }: { location: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(location, 15);
  }, [location, map]);
  return null;
}

export const MapView: React.FC<MapProps> = ({ userLocation, isEmergency }) => {
  return (
    <div className="w-full h-full rounded-2xl overflow-hidden border border-white/10 shadow-2xl relative">
      <MapContainer
        center={[KINSHASA_CENTER.lat, KINSHASA_CENTER.lng]}
        zoom={13}
        scrollWheelZoom={true}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {userLocation && (
          <>
            <Marker position={userLocation}>
              <Popup>Votre position actuelle</Popup>
            </Marker>
            <Circle 
              center={userLocation} 
              radius={isEmergency ? 500 : 100} 
              pathOptions={{ 
                color: isEmergency ? 'red' : 'blue',
                fillColor: isEmergency ? 'red' : 'blue',
                fillOpacity: 0.2
              }} 
            />
            <RecenterMap location={userLocation} />
          </>
        )}

        {SAFE_ZONES.map((zone) => (
          <Marker 
            key={zone.id} 
            position={[zone.lat, zone.lng]}
            icon={L.divIcon({
              className: 'custom-div-icon',
              html: `<div style="background-color: ${zone.type === 'safe' ? '#22c55e' : zone.type === 'police' ? '#3b82f6' : '#ef4444'}; width: 12px; height: 12px; border-radius: 50%; border: 2px solid white;"></div>`,
              iconSize: [12, 12],
              iconAnchor: [6, 6]
            })}
          >
            <Popup>
              <div className="text-black">
                <h3 className="font-bold">{zone.name}</h3>
                <p className="text-sm">{zone.type === 'safe' ? 'Zone de sécurité' : zone.type === 'police' ? 'Poste de Police' : 'Urgence Médicale'}</p>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {isEmergency && (
        <div className="absolute inset-0 pointer-events-none border-4 border-red-600 animate-pulse z-[1000]"></div>
      )}
    </div>
  );
};
