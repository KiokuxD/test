import road from '../data/journey-road-20261129.json?v=20261130-direct-coastal-arrival' with { type: 'json' };

/** Keep the cached road separate from the coastal scene; no drivable connector or visitor gate is implied. */
export const JOURNEY_FIXTURE = {
  id: road.id,
  revision: road.revision,
  metadata: road.metadata,
  destination: {
    label: 'Bạc Liêu Wind Farm · Coastal viewpoint',
    lngLat: [105.822657, 9.244067],
    coordinateRole: 'photo-camera-location',
    source: 'https://commons.wikimedia.org/wiki/File:B%E1%BA%A1c_Li%C3%AAu_windpower_farm.jpg',
    photographedAt: '2015-12-25',
    entranceVerified: false
  },
  edges: [{ id: 'osm-approach-road', coordinates: road.geometry.coordinates }]
};
