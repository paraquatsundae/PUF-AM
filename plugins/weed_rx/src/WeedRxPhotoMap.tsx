import { useEffect } from 'react';
import { MapContainer, useMap } from 'react-leaflet';
import L from '../../../src/lib/leaflet-setup';
import type { OrchardBlock } from '../../../src/lib/mapStoreTypes';
import { OrchardMapBasemapLayers } from '../../../src/components/map/OrchardMapBasemapLayers';
import { asFeature } from '../../../src/lib/paddockExclusions';
import { offsetMetresToLatLon, photoFootprintMetres, photoLeafletBounds } from './weedGround';

export type PlacedPhoto = {
  id: string;
  name: string;
  url: string;
  lat: number;
  lon: number;
  yawDeg: number;
  altitudeM: number | null;
  widthPx: number;
  heightPx: number;
};

function PhotoLayer({
  photo,
  manualWidthM,
  scale,
}: {
  photo: PlacedPhoto;
  manualWidthM: number;
  scale: number;
}) {
  const map = useMap();
  useEffect(() => {
    const { widthM, heightM } = photoFootprintMetres({
      imageWidthPx: photo.widthPx,
      imageHeightPx: photo.heightPx,
      altitudeM: photo.altitudeM,
      manualWidthM,
      scale,
    });
    const img = document.createElement('img');
    img.className = 'leaflet-image-layer';
    img.src = photo.url;
    img.alt = photo.name;
    img.style.position = 'absolute';
    img.style.maxWidth = 'none';
    img.style.maxHeight = 'none';
    img.style.transformOrigin = 'center center';
    img.style.pointerEvents = 'none';
    const pane = map.getPane('overlayPane');
    pane?.appendChild(img);

    const update = () => {
      const center = map.latLngToLayerPoint([photo.lat, photo.lon]);
      const [eastLon, eastLat] = offsetMetresToLatLon(photo.lat, photo.lon, widthM / 2, 0);
      const [northLon, northLat] = offsetMetresToLatLon(photo.lat, photo.lon, 0, heightM / 2);
      const east = map.latLngToLayerPoint([eastLat, eastLon]);
      const north = map.latLngToLayerPoint([northLat, northLon]);
      const halfW = Math.hypot(east.x - center.x, east.y - center.y);
      const halfH = Math.hypot(north.x - center.x, north.y - center.y);
      img.style.width = `${halfW * 2}px`;
      img.style.height = `${halfH * 2}px`;
      const topLeft = L.point(center.x - halfW, center.y - halfH);
      L.DomUtil.setPosition(img, topLeft);
      img.style.transform = `translate3d(${topLeft.x}px, ${topLeft.y}px, 0) rotate(${photo.yawDeg}deg)`;
    };
    update();
    map.on('move zoom viewreset', update);
    return () => {
      map.off('move zoom viewreset', update);
      img.remove();
    };
  }, [map, photo, manualWidthM, scale]);
  return null;
}

function PaddockOutlines({ blocks }: { blocks: OrchardBlock[] }) {
  const map = useMap();
  useEffect(() => {
    const group = L.featureGroup().addTo(map);
    for (const block of blocks) {
      const feature = asFeature(block.geojson);
      if (!feature) continue;
      L.geoJSON(feature, { style: { color: '#2563eb', weight: 2, fillOpacity: 0.05 } }).addTo(group);
    }
    return () => {
      map.removeLayer(group);
    };
  }, [map, blocks]);
  return null;
}

function FramePhotos({
  photos,
  manualWidthM,
  scale,
}: {
  photos: PlacedPhoto[];
  manualWidthM: number;
  scale: number;
}) {
  const map = useMap();
  const photoKey = photos.map((photo) => `${photo.id}:${photo.lat}:${photo.lon}`).join('|');
  useEffect(() => {
    if (photos.length === 0) return;
    const group = L.featureGroup();
    for (const photo of photos) {
      const footprint = photoFootprintMetres({
        imageWidthPx: photo.widthPx,
        imageHeightPx: photo.heightPx,
        altitudeM: photo.altitudeM,
        manualWidthM,
        scale,
      });
      const bounds = photoLeafletBounds({
        lat: photo.lat,
        lon: photo.lon,
        widthM: footprint.widthM,
        heightM: footprint.heightM,
      });
      L.rectangle(bounds).addTo(group);
    }
    map.invalidateSize();
    map.fitBounds(group.getBounds(), { padding: [32, 32], maxZoom: 24, animate: false });
  }, [map, photoKey, photos, manualWidthM, scale]);
  return null;
}

export function WeedRxPhotoMap({
  farmId,
  blocks,
  photos,
  manualWidthM,
  scale,
}: {
  farmId?: string;
  blocks: OrchardBlock[];
  photos: PlacedPhoto[];
  manualWidthM: number;
  scale: number;
}) {
  const center = photos[0] ? ([photos[0].lat, photos[0].lon] as [number, number]) : ([-33.92, 115.07] as [number, number]);
  return (
    <div className="relative h-[min(70vh,760px)] min-h-[420px] w-full rounded-xl overflow-hidden border border-slate-200">
      <MapContainer center={center} zoom={16} maxZoom={24} className="h-full w-full">
        <OrchardMapBasemapLayers
          farmId={farmId || ''}
          mapLayer="satellite"
          basemapPack={null}
          isOnline={typeof navigator === 'undefined' ? true : navigator.onLine}
        />
        <PaddockOutlines blocks={blocks} />
        {photos.map((photo) => (
          <PhotoLayer key={photo.id} photo={photo} manualWidthM={manualWidthM} scale={scale} />
        ))}
        <FramePhotos photos={photos} manualWidthM={manualWidthM} scale={scale} />
      </MapContainer>
    </div>
  );
}
