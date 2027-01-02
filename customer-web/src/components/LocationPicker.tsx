import React, { useEffect, useMemo, useState } from "react";

export interface SelectedLocation {
  title: string;
  subtitle: string;
  area: string;
  lat?: number;
  lng?: number;
}

interface NominatimItem {
  display_name: string;
  lat: string;
  lon: string;
  address?: {
    suburb?: string;
    neighbourhood?: string;
    road?: string;
    city_district?: string;
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    postcode?: string;
  };
}

function matchZoneArea(text: string, cities: any[]): string {
  const low = text.toLowerCase();
  for (const c of cities) {
    for (const z of c.zones || []) {
      if (low.includes(String(z.name).toLowerCase())) {
        return z.name;
      }
    }
  }
  return "ALL";
}

function parseAddressTitle(addr: NominatimItem["address"], fallback: string): { title: string; subtitle: string } {
  const title =
    addr?.suburb ||
    addr?.neighbourhood ||
    addr?.city_district ||
    addr?.road ||
    addr?.city ||
    addr?.town ||
    addr?.village ||
    fallback.split(",")[0]?.trim() ||
    "Current Location";
  const parts = [
    addr?.road,
    addr?.suburb || addr?.neighbourhood,
    addr?.city || addr?.town || addr?.village,
    addr?.state,
    addr?.postcode,
  ].filter(Boolean);
  const unique = Array.from(new Set(parts));
  return {
    title,
    subtitle: unique.length > 0 ? unique.join(", ") : fallback,
  };
}

export function LocationPicker({
  open,
  onClose,
  cities,
  fallbackCities,
  addresses,
  onSelect,
  onNotify,
}: {
  open: boolean;
  onClose: () => void;
  cities: any[];
  fallbackCities: string[];
  addresses: any[];
  onSelect: (loc: SelectedLocation) => void;
  onNotify: (msg: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [locating, setLocating] = useState(false);
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<NominatimItem[]>([]);
  const [errMsg, setErrMsg] = useState("");

  useEffect(() => {
    if (!open) {
      setSearch("");
      setResults([]);
      setErrMsg("");
    }
  }, [open]);

  // Debounced live India area search via OpenStreetMap Nominatim (free, zero API key)
  useEffect(() => {
    if (!open) return;
    const q = search.trim();
    if (q.length < 3) {
      setResults([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&countrycodes=in&limit=6&q=${encodeURIComponent(q)}`,
          { headers: { Accept: "application/json" } },
        );
        if (res.ok) {
          const data = (await res.json()) as NominatimItem[];
          setResults(Array.isArray(data) ? data : []);
        }
      } catch {
        // Silently keep local zone suggestions visible if search API is unavailable
      } finally {
        setSearching(false);
      }
    }, 450);
    return () => window.clearTimeout(timer);
  }, [search, open]);

  const localMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list: SelectedLocation[] = [];
    if (cities.length > 0) {
      for (const c of cities) {
        for (const z of c.zones || []) {
          list.push({
            title: z.name,
            subtitle: `${z.name}, ${c.name}, ${c.state}${z.pincode ? ` ${z.pincode}` : ""}`,
            area: z.name,
            lat: Number(z.centerLat),
            lng: Number(z.centerLng),
          });
        }
      }
    } else {
      for (const name of fallbackCities) {
        list.push({ title: name, subtitle: `${name}, India`, area: "ALL" });
      }
    }
    if (!q) return list.slice(0, 12);
    return list.filter(
      (i) => i.title.toLowerCase().includes(q) || i.subtitle.toLowerCase().includes(q),
    );
  }, [cities, fallbackCities, search]);

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setErrMsg("GPS is not supported on this browser.");
      return;
    }
    setLocating(true);
    setErrMsg("");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&lat=${lat}&lon=${lng}`,
            { headers: { Accept: "application/json" } },
          );
          if (res.ok) {
            const data = (await res.json()) as NominatimItem;
            const parsed = parseAddressTitle(data.address, data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`);
            const matchedArea = matchZoneArea(`${parsed.title} ${parsed.subtitle}`, cities);
            onSelect({
              title: parsed.title,
              subtitle: parsed.subtitle,
              area: matchedArea,
              lat,
              lng,
            });
            onNotify(`Location set to ${parsed.title}`);
            onClose();
            return;
          }
        } catch {
          // Honest fallback when reverse-geocoding network fails
        }
        onSelect({
          title: "Current Location",
          subtitle: `GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
          area: "ALL",
          lat,
          lng,
        });
        onNotify("GPS location captured.");
        onClose();
      },
      (err) => {
        setLocating(false);
        setErrMsg(
          err.code === 1
            ? "Location permission denied. Allow GPS in browser settings or search manually below."
            : "Could not detect GPS location. Check phone Location Services and retry.",
        );
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
    );
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/55 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[88dvh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-[#18181B]">Select delivery location</h2>
            <p className="text-[11px] text-zinc-500">Use live GPS or search any area across India</p>
          </div>
          <button onClick={onClose} className="h-8 w-8 rounded-full bg-zinc-100 hover:bg-zinc-200 font-bold text-xs">
            ✕
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
          {/* Search input */}
          <div className="flex items-center gap-2 bg-zinc-100 border border-zinc-300 rounded-2xl px-3.5 h-12">
            <span className="text-zinc-600">🔍</span>
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search for area, street name, city..."
              className="w-full min-w-0 bg-transparent text-sm font-semibold text-[#18181B] focus:outline-none placeholder:text-zinc-500"
            />
            {search && (
              <button onClick={() => setSearch("")} className="text-xs font-bold text-zinc-500">
                ✕
              </button>
            )}
          </div>

          {/* Use current location CTA (Swiggy-style) */}
          <button
            onClick={useCurrentLocation}
            disabled={locating}
            className="w-full rounded-2xl border-2 border-[#18181B] bg-[#FACC15] hover:bg-[#EAB308] px-4 py-3.5 flex items-center gap-3 text-left transition"
          >
            <span className="h-9 w-9 rounded-xl bg-[#18181B] text-[#FACC15] flex items-center justify-center text-lg shrink-0">
              {locating ? "⏳" : "🎯"}
            </span>
            <div className="min-w-0">
              <div className="font-black text-sm text-[#18181B]">
                {locating ? "Detecting your live location..." : "Use current location"}
              </div>
              <div className="text-[11px] font-semibold text-zinc-800">Using GPS • Auto-fills your street &amp; area</div>
            </div>
          </button>

          {errMsg && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-bold text-rose-700">
              {errMsg}
            </div>
          )}

          {/* Live Nominatim search results */}
          {searching && <div className="text-xs text-zinc-500 font-semibold px-1">Searching places in India...</div>}
          {results.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-black text-zinc-500 uppercase tracking-wider px-1">Search Results</div>
              {results.map((r, i) => {
                const parsed = parseAddressTitle(r.address, r.display_name);
                return (
                  <button
                    key={`${r.lat}-${r.lon}-${i}`}
                    onClick={() => {
                      const matchedArea = matchZoneArea(r.display_name, cities);
                      onSelect({
                        title: parsed.title,
                        subtitle: r.display_name,
                        area: matchedArea,
                        lat: Number(r.lat),
                        lng: Number(r.lon),
                      });
                      onNotify(`Location set to ${parsed.title}`);
                      onClose();
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-yellow-50 border border-transparent hover:border-[#FACC15] flex items-start gap-2.5 transition"
                  >
                    <span className="text-base mt-0.5 shrink-0">📍</span>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-[#18181B] truncate">{parsed.title}</div>
                      <div className="text-[11px] text-zinc-500 line-clamp-2">{r.display_name}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Saved Addresses */}
          {addresses.length > 0 && !search.trim() && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-black text-zinc-500 uppercase tracking-wider px-1">Saved Addresses</div>
              {addresses.map((a) => (
                <button
                  key={a.id}
                  onClick={() => {
                    onSelect({
                      title: a.area || a.label,
                      subtitle: `${a.addressLine}, ${a.area}${a.city ? `, ${a.city}` : ""}`,
                      area: matchZoneArea(a.area || "", cities),
                      lat: a.lat ? Number(a.lat) : undefined,
                      lng: a.lng ? Number(a.lng) : undefined,
                    });
                    onNotify(`Delivering to ${a.label}`);
                    onClose();
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl border border-zinc-200 hover:border-[#FACC15] bg-zinc-50 flex items-start gap-2.5"
                >
                  <span className="text-base shrink-0">🏠</span>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-[#18181B]">{a.label} • {a.area}</div>
                    <div className="text-[11px] text-zinc-500 truncate">{a.addressLine}</div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Serviceable Cities / Zones */}
          <div className="space-y-2">
            <div className="text-[10px] font-black text-zinc-500 uppercase tracking-wider px-1">
              {search.trim() ? "Matching DINE FAST Zones" : "Popular Areas & Cities"}
            </div>
            {localMatches.length === 0 ? (
              <div className="text-xs text-zinc-500 px-1">No matching saved zone — try choosing from live search results above.</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {localMatches.map((m) => (
                  <button
                    key={`${m.title}-${m.subtitle}`}
                    onClick={() => {
                      onSelect(m);
                      onNotify(`Location set to ${m.title}`);
                      onClose();
                    }}
                    className="text-left px-3 py-2 rounded-xl border border-zinc-200 hover:bg-yellow-50 hover:border-[#FACC15] flex items-center gap-2 transition"
                  >
                    <span className="text-sm shrink-0">📌</span>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#18181B] truncate">{m.title}</div>
                      <div className="text-[10px] text-zinc-500 truncate">{m.subtitle}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
