import { useMemo, useState } from "react";
import { Image, Linking, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { MAP_CREDIT, MAP_CREDIT_URL, MAX_ZOOM, MIN_ZOOM, mapOffset, mapTiles, zoomToFit, type MapPoint } from "@vitalsgo/api-client";
import { colors } from "@/theme/colors";

const HEIGHT = 300;
// OpenStreetMap asks each app to say which app it is. Browsers do this themselves.
const headers = Platform.OS === "web" ? undefined : { "User-Agent": "VitalsGo/0.3 (com.vitalsgo.app)" };

export function HospitalMap({ center, places, selectedId, onSelect }: {
  center: MapPoint; places: { id: string; name: string; location: MapPoint }[]; selectedId: string | null; onSelect: (id: string) => void;
}) {
  const [width, setWidth] = useState(0);
  const [chosenZoom, setChosenZoom] = useState<number | null>(null);
  const fitted = useMemo(() => zoomToFit(center, places.map((place) => place.location), width || 340, HEIGHT), [center, places, width]);
  const zoom = chosenZoom ?? fitted;
  const at = ({ x, y }: { x: number; y: number }, half = 0) => ({ position: "absolute" as const, left: width / 2 + x - half, top: HEIGHT / 2 + y - half });
  return <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={styles.map}>
    {width > 0 ? <>
      {mapTiles(center, zoom, width, HEIGHT).map((tile) => <Image key={tile.url} accessible={false} source={{ uri: tile.url, headers }} style={[styles.tile, at(tile)]} />)}
      <View accessible accessibilityLabel="Your location" style={[styles.me, at({ x: 0, y: 0 }, 9)]} />
      {places.map((place, index) => <Pressable key={place.id} accessibilityRole="button" accessibilityState={{ selected: selectedId === place.id }} accessibilityLabel={`${index + 1}. ${place.name}`} hitSlop={8} onPress={() => onSelect(place.id)} style={[styles.pin, at(mapOffset(place.location, center, zoom), 14), selectedId === place.id && styles.pinSelected]}>
        <Text style={[styles.pinText, selectedId === place.id && { color: colors.text }]}>{index + 1}</Text>
      </Pressable>)}
      <View style={styles.zoom}>
        <Pressable accessibilityRole="button" accessibilityLabel="Zoom in" disabled={zoom >= MAX_ZOOM} onPress={() => setChosenZoom(zoom + 1)} style={styles.zoomButton}><Text style={styles.zoomText}>+</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Zoom out" disabled={zoom <= MIN_ZOOM} onPress={() => setChosenZoom(zoom - 1)} style={styles.zoomButton}><Text style={styles.zoomText}>−</Text></Pressable>
      </View>
      <Text accessibilityRole="link" onPress={() => void Linking.openURL(MAP_CREDIT_URL).catch(() => undefined)} style={styles.credit}>{MAP_CREDIT}</Text>
    </> : null}
  </View>;
}

const styles = StyleSheet.create({
  map: { height: HEIGHT, marginTop: 14, overflow: "hidden", borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.tint },
  tile: { width: 256, height: 256 },
  me: { width: 18, height: 18, borderWidth: 3, borderColor: "#FFFFFF", borderRadius: 9, backgroundColor: "#2563EB" },
  pin: { width: 28, height: 28, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#FFFFFF", borderRadius: 14, backgroundColor: colors.secondaryText },
  pinSelected: { zIndex: 2, backgroundColor: colors.accent },
  pinText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  zoom: { position: "absolute", zIndex: 3, top: 10, right: 10, gap: 6 },
  zoomButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: "#FFFFFF" },
  zoomText: { color: colors.text, fontSize: 22, fontWeight: "600" },
  credit: { position: "absolute", zIndex: 3, right: 0, bottom: 0, paddingHorizontal: 7, paddingVertical: 3, color: colors.text, fontSize: 11, backgroundColor: "#FFFFFFD9" },
});
