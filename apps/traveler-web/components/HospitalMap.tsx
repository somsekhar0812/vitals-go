import { useMemo, useState } from "react";
import { MAP_CREDIT, MAP_CREDIT_URL, MAX_ZOOM, MIN_ZOOM, mapOffset, mapTiles, zoomToFit, type MapPoint } from "@vitalsgo/api-client";

const HEIGHT = 300;
/** Wide enough for a desktop page; the edges are cut off on a phone. */
const WIDTH = 1100;

export function HospitalMap({ center, places, selectedId, onSelect }: {
  center: MapPoint; places: { id: string; name: string; location: MapPoint }[]; selectedId: string | null; onSelect: (id: string) => void;
}) {
  const fitted = useMemo(() => zoomToFit(center, places.map(place => place.location), 340, HEIGHT), [center, places]);
  const [chosenZoom, setChosenZoom] = useState<number | null>(null);
  const zoom = chosenZoom ?? fitted;
  const at = ({ x, y }: { x: number; y: number }) => ({ left: `calc(50% + ${x}px)`, top: HEIGHT / 2 + y });
  return <div className="hospital-map" style={{ height: HEIGHT }}>
    {mapTiles(center, zoom, WIDTH, HEIGHT).map(tile => <img key={tile.url} src={tile.url} alt="" width={256} height={256} referrerPolicy="strict-origin-when-cross-origin" draggable={false} style={at(tile)} />)}
    <span className="map-me" style={at({ x: 0, y: 0 })} title="Your location" />
    {places.map((place, index) => <button key={place.id} type="button" className={`map-pin ${selectedId === place.id ? "selected" : ""}`} style={at(mapOffset(place.location, center, zoom))} aria-label={`${index + 1}. ${place.name}`} aria-pressed={selectedId === place.id} title={place.name} onClick={() => onSelect(place.id)}>{index + 1}</button>)}
    <div className="map-zoom"><button type="button" aria-label="Zoom in" disabled={zoom >= MAX_ZOOM} onClick={() => setChosenZoom(zoom + 1)}>+</button><button type="button" aria-label="Zoom out" disabled={zoom <= MIN_ZOOM} onClick={() => setChosenZoom(zoom - 1)}>−</button></div>
    <a className="map-credit" href={MAP_CREDIT_URL} target="_blank" rel="noreferrer">{MAP_CREDIT}</a>
  </div>;
}
