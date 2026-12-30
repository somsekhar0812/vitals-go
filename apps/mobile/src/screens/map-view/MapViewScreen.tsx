import { useState } from "react";
import { Linking } from "react-native";
import * as Location from "expo-location";
import { router } from "expo-router";
import { createApiClient, type MapPoint } from "@vitalsgo/api-client";
import { HospitalMap } from "@/components/HospitalMap";
import { Action, Body, Card, Message, Note, Page, Section } from "@/components/Page";
import { apiBaseUrl } from "@/utils/api-base-url";
import { useAction } from "@/utils/use-request";
import { distanceText, onMap, type NearbyHospital } from "./map-view-state";

type Found = { items: NearbyHospital[]; configured: boolean; failedSources?: string[] };

async function findNearby(): Promise<{ center: MapPoint; items: NearbyHospital[] }> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) throw new Error("VitalsGo needs your location to find hospitals near you. You can allow it in your phone’s settings.");
  const position = await Location.getLastKnownPositionAsync({ maxAge: 300_000 }) ?? await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  const center = { lat: position.coords.latitude, lng: position.coords.longitude };
  const baseUrl = apiBaseUrl();
  if (!baseUrl) throw new Error("VitalsGo is not connected to its server.");
  const found = await createApiClient({ baseUrl }).nearby.facilities<Found>({ ...center, radiusMeters: 7500 });
  if (!found.configured || (found.items.length === 0 && found.failedSources?.length)) throw new Error("Nearby hospitals could not be loaded right now. Please try again later.");
  return { center, items: found.items };
}

export function MapViewScreen() {
  const [result, setResult] = useState<{ center: MapPoint; items: NearbyHospital[] } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { busy, error, setError, run } = useAction();
  const search = () => run(async () => { setSelectedId(null); setResult(await findNearby()); });
  const open = (url: string) => void Linking.openURL(url).catch(() => setError("That could not be opened on this phone."));
  const places = result ? onMap(result.items) : [];
  // The chosen hospital comes first, so it is seen without scrolling.
  const list = result ? [...result.items].sort((a, b) => Number(b.id === selectedId) - Number(a.id === selectedId)) : [];

  return <Page title="Hospitals near you" intro="Real hospitals from public map listings within 7.5 km.">
    <Note>Your location is used only when you tap the button. The map pictures come from OpenStreetMap, which can see the area shown. These listings are not checked by VitalsGo and cannot be booked here.</Note>
    <Action label={busy ? "Finding hospitals…" : result ? "Search again" : "Use my location"} disabled={busy} onPress={() => void search()} />
    <Message error={error} />
    {result && places.length > 0 ? <HospitalMap center={result.center} places={places} selectedId={selectedId} onSelect={setSelectedId} /> : null}
    {result ? <Section>{result.items.length === 0 ? "No hospitals found within 7.5 km" : `${result.items.length} hospitals`}</Section> : null}
    {list.map((item) => {
      const number = places.findIndex((place) => place.id === item.id) + 1;
      return <Card key={item.id} tone={item.id === selectedId ? "teal" : "plain"}>
        <Body strong>{`${number ? `${number}. ` : ""}${item.name}`}</Body>
        <Body>{[distanceText(item.distanceMeters), item.address].filter(Boolean).join(" · ")}</Body>
        <Note>{`From ${item.sourceLabel}. Not checked by VitalsGo.`}</Note>
        {item.location ? <Action label="Get directions" kind="secondary" onPress={() => open(`https://www.google.com/maps/search/?api=1&query=${item.location!.lat},${item.location!.lng}`)} /> : null}
        {item.phone ? <Action label={`Call ${item.phone}`} kind="secondary" onPress={() => open(`tel:${item.phone!.replace(/[^+\d]/g, "")}`)} /> : null}
      </Card>;
    })}
    <Section>Want to book?</Section>
    <Action label="Hospitals you can book" kind="secondary" onPress={() => router.push("/(tabs)/find-care")} />
  </Page>;
}
