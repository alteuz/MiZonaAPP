import Mapbox from '@rnmapbox/maps';

const mapboxToken = process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN;

if (mapboxToken) {
  Mapbox.setAccessToken(mapboxToken);
} else {
  console.warn(
    'Mapbox access token is missing. Map rendering may fail. Configure EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN in your .env.local.'
  );
}

export { Mapbox };
export default Mapbox;
