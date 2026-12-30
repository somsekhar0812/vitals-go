/**
 * Refreshes our own copy of India's hospitals from OpenStreetMap: pnpm hospitals:update
 *
 * Run it every few months, not often: it is one large request to a free public
 * service. The data is © OpenStreetMap contributors, under the Open Database Licence.
 */
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const FILE = "apps/api/data/hospitals-openstreetmap.json.gz";
const query = `[out:json][timeout:170];area["ISO3166-1"="IN"]["admin_level"="2"]->.india;nwr["amenity"="hospital"]["name"](area.india);out center tags;`;
const response = await fetch("https://overpass-api.de/api/interpreter", {
  method: "POST",
  headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "hospital-list-refresh/1.0" },
  body: new URLSearchParams({ data: query }),
  signal: AbortSignal.timeout(180_000),
});
if (!response.ok) throw new Error(`OpenStreetMap answered ${response.status}. Try again later.`);
const { elements, remark } = await response.json();
if (remark) throw new Error(`OpenStreetMap stopped early: ${remark}`);

const clean = (value, max) => value?.replace(/\s+/g, " ").trim().slice(0, max) || null;
const rows = elements.flatMap(({ type, id, lat, lon, center, tags = {} }) => {
  const [y, x] = [lat ?? center?.lat, lon ?? center?.lon];
  const name = clean(tags["name:en"] ?? tags.name, 160);
  if (!name || typeof y !== "number" || typeof x !== "number") return [];
  const street = [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" ");
  const address = clean(tags["addr:full"] ?? [street, tags["addr:suburb"], tags["addr:city"]].filter(Boolean).join(", "), 250);
  return [[`${type}/${id}`, name, Number(y.toFixed(5)), Number(x.toFixed(5)), address, clean(tags.phone ?? tags["contact:phone"], 40)]];
}).sort((a, b) => (a[0] < b[0] ? -1 : 1));
// A sudden drop means a broken answer, not thousands of closed hospitals.
if (rows.length < 10_000) throw new Error(`Only ${rows.length} hospitals came back, so the old list was kept.`);
writeFileSync(FILE, gzipSync(JSON.stringify({ madeAt: new Date().toISOString().slice(0, 10), rows }), { level: 9 }));
console.log(`Saved ${rows.length} hospitals.`);
