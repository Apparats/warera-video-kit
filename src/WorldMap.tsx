import { geoCentroid, geoGraticule10, geoNaturalEarth1, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import world from "world-atlas/countries-110m.json";
import { C, W } from "./theme";

type Countries = GeoJSON.FeatureCollection<GeoJSON.Geometry, { name: string }>;

export const countries = feature(
  world as never,
  (world as never as { objects: { countries: never } }).objects.countries,
) as unknown as Countries;

export const MAP_HEIGHT = 1300;

// Framings: [lon, lat] corners that must fit inside the canvas.
export const BOX_WORLD: [number, number][] = [
  [-95, -56],
  [50, -36],
  [40, 62],
  [-95, 30],
];
export const BOX_AFRICA: [number, number][] = [
  [-19, -36],
  [52, -36],
  [52, 37],
  [-19, 37],
];

export const BOX_SA: [number, number][] = [
  [-82, -56],
  [-34, -56],
  [-34, 13],
  [-82, 13],
];

// center = longitude placed in the middle (for maps crossing the Pacific)
export const makeProjection = (box: [number, number][], h = MAP_HEIGHT, center = 0) =>
  geoNaturalEarth1().rotate([-center, 0]).fitExtent(
    [
      [30, 30],
      [W - 30, h - 30],
    ],
    { type: "MultiPoint", coordinates: box },
  );

const centroids = new Map(countries.features.map((f) => [f.properties.name, geoCentroid(f)]));

// Africa by country centroid (leaves the Middle East out).
export const isAfrica = (name: string) => {
  const c = centroids.get(name);
  if (!c) return false;
  const [lon, lat] = c;
  return lon > -20 && lon < 52 && lat > -36 && lat < 37.5 && !(lon > 34 && lat > 13);
};

export const isEurope = (name: string) => {
  const c = centroids.get(name);
  if (!c) return false;
  const [lon, lat] = c;
  return lon > -11 && lon < 40 && lat > 35 && lat < 71;
};

// Example of splitting a region into 3 zones (0 = west, 1 = north-east, 2 = south).
export const africaZone = (name: string) => {
  const [lon, lat] = centroids.get(name)!;
  if (lat <= 4) return 2;
  return lon < 12 ? 0 : 1;
};

export const WorldMap: React.FC<{
  fill?: (name: string) => string | undefined;
  box?: [number, number][];
  h?: number;
  center?: number;
  only?: string[]; // draw only these countries (for overlay layers)
  children?: (project: (p: [number, number]) => [number, number]) => React.ReactNode;
}> = ({ fill, box = BOX_WORLD, h = MAP_HEIGHT, center = 0, only, children }) => {
  const projection = makeProjection(box, h, center);
  const path = geoPath(projection);
  const project = (p: [number, number]) => projection(p) as [number, number];
  return (
    <svg width={W} height={h} viewBox={`0 0 ${W} ${h}`} style={{ overflow: "visible" }}>
      {!only && <path d={path(geoGraticule10()) ?? ""} fill="none" stroke="#ffffff10" strokeWidth={1.5} />}
      {countries.features.filter((f) => !only || only.includes(f.properties.name)).map((f, i) => (
        <path key={i} d={path(f) ?? ""} fill={fill?.(f.properties.name) ?? C.land} stroke={C.bg} strokeWidth={1.2} />
      ))}
      {children?.(project)}
    </svg>
  );
};
