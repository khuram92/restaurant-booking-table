import { GeoJSONSource, Layer } from "@maplibre/maplibre-react-native";
import type { Route } from "../api/directionsApi";

const ROUNDED = { "line-cap": "round", "line-join": "round" } as const;

/** The blue route line. Use it inside a Map. */
export default function RouteLine({ line }: { line: Route["line"] }) {
  return (
    <GeoJSONSource
      id="route"
      data={{
        type: "Feature",
        properties: {},
        geometry: { type: "LineString", coordinates: line },
      }}>
      <Layer
        id="route-border"
        type="line"
        layout={ROUNDED}
        paint={{ "line-color": "#ffffff", "line-width": 9 }}
      />
      <Layer
        id="route-line"
        type="line"
        layout={ROUNDED}
        paint={{ "line-color": "#2563eb", "line-width": 5 }}
      />
    </GeoJSONSource>
  );
}
