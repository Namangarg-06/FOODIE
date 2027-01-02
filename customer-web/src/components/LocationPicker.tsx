import React, { useEffect, useRef, useState } from "react";
import { apiRequest } from "../lib/api";

export interface SelectedLocation {
  title: string;
  subtitle: string;
  area: string;
  city?: string;
  pincode?: string;
  lat?: number;
  lng?: number;
  addressId?: string;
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
      if (low.includes(String(z.name).toLowerCase())) return z.name;
    }
  }
  return "ALL";
}

function parseAddress(addr: NominatimItem["address"], fallback: string) {
  const title =
    addr?.suburb ||
    addr?.neighbourhood ||
    addr?.city_district ||
    addr?.road ||
    addr?.city ||
    addr?.town ||
    addr?.village ||
    fallback.split(",")[0]?.trim() ||
    "Pinned Location";
  const city = addr?.city || addr?.town || addr?.village || "Indore";
  const pincode = addr?.postcode || "";
  const parts = [addr?.road, addr?.suburb || addr?.neighbourhood, city, addr?.state, pincode].filter(Boolean);
  const subtitle = Array.from(new Set(parts)).join(", ") || fallback;
  return { title, subtitle, city, pincode };
}

export function LocationPicker({
  open,
  onClose,
  cities,
  addresses,
  token,
  initialLat,
  initialLng,
  onSelect,
  onAddressSaved,
  onNotify,
}: {
  open: boolean;
  onClose: () => void;
  cities: any[];
  fallbackCities: string[];
  addresses: any[];
  token: string | null;
  initialLat?: number;
  initialLng?: number;
  onSelect: (loc: SelectedLocation) => void;
  onAddressSaved: (addrId?: string) => void;
  onNotify: (msg: string) => void;
}) {
  const [step, setStep] = useState<"MAP" | "FORM">("MAP");
  const [pinLat, setPinLat] = useState<number>(initialLat || 22.7196);
  const [pinLng, setPinLng] = useState<number>(initialLng || 75.8577);
  const [dragging, setDragging] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [locating, setLocating] = useState(false);

  const [pinTitle, setPinTitle] = useState("Move map to adjust pin");
  const [pinSubtitle, setPinSubtitle] = useState("Drag map or tap Use Current Location");
  const [pinCity, setPinCity] = useState("Indore");
  const [pinPincode, setPinPincode] = useState("");
  const [errMsg, setErrMsg] = useState("");

  // Search box over the map
  const [search, setSearch] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<NominatimItem[]>([]);

  // Step 2: Swiggy-style address form
  const [flatNo, setFlatNo] = useState("");
  const [landmark, setLandmark] = useState("");
  const [label, setLabel] = useState<"Home" | "Work" | "Other">("Home");
  const [saving, setSaving] = useState(false);

  const mapDivRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const revTimerRef = useRef<number | null>(null);

  const reverseGeocode = async (lat: number, lng: number) => {
    setResolving(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&lat=${lat}&lon=${lng}`,
        { headers: { Accept: "application/json" } },
      );
      if (res.ok) {
        const data = (await res.json()) as NominatimItem;
        const parsed = parseAddress(data.address, data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`);
        setPinTitle(parsed.title);
        setPinSubtitle(parsed.subtitle);
        setPinCity(parsed.city);
        setPinPincode(parsed.pincode);
        setResolving(false);
        return;
      }
    } catch {
      // Honest GPS fallback below
    }
    setPinTitle("Pinned Location");
    setPinSubtitle(`GPS: ${lat.toFixed(5)}, ${lng.toFixed(5)}`);
    setResolving(false);
  };

  const flyToLocation = (lat: number, lng: number) => {
    setPinLat(lat);
    setPinLng(lng);
    if (mapRef.current) {
      mapRef.current.setView([lat, lng], 16, { animate: true });
    }
    reverseGeocode(lat, lng);
  };

  const detectCurrentGps = (silentIfDenied = false) => {
    if (!navigator.geolocation) {
      if (!silentIfDenied) setErrMsg("GPS is not supported on this browser.");
      return;
    }
    setLocating(true);
    setErrMsg("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        flyToLocation(pos.coords.latitude, pos.coords.longitude);
      },
      (err) => {
        setLocating(false);
        if (!silentIfDenied) {
          setErrMsg(
            err.code === 1
              ? "Location permission denied. Allow GPS in settings or drag the map manually."
              : "Could not detect GPS. Drag the map pin to your exact location.",
          );
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 20000 },
    );
  };

  // Mount & manage interactive Leaflet map (loaded from unpkg CDN in index.html)
  useEffect(() => {
    if (!open || step !== "MAP") return;
    setErrMsg("");
    const L = (window as any).L;
    if (!L || !mapDivRef.current) {
      setErrMsg("Map library is loading — please reopen in 1 second or search above.");
      return;
    }

    const startLat = initialLat || pinLat;
    const startLng = initialLng || pinLng;
    const map = L.map(mapDivRef.current, {
      center: [startLat, startLng],
      zoom: 16,
      zoomControl: false,
      attributionControl: false,
    });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19 }).addTo(map);
    mapRef.current = map;

    map.on("movestart", () => setDragging(true));
    map.on("moveend", () => {
      setDragging(false);
      const c = map.getCenter();
      setPinLat(c.lat);
      setPinLng(c.lng);
      if (revTimerRef.current) window.clearTimeout(revTimerRef.current);
      revTimerRef.current = window.setTimeout(() => {
        reverseGeocode(c.lat, c.lng);
      }, 350);
    });

    // Fix map sizing after modal animation
    window.setTimeout(() => map.invalidateSize(), 120);

    // First time opening without a pinned address: auto-attempt GPS smoothly
    if (!initialLat && !initialLng) {
      detectCurrentGps(true);
    } else {
      reverseGeocode(startLat, startLng);
    }

    return () => {
      if (revTimerRef.current) window.clearTimeout(revTimerRef.current);
      map.remove();
      mapRef.current = null;
    };
  }, [open, step]);

  // Reset step on close
  useEffect(() => {
    if (!open) {
      setStep("MAP");
      setSearch("");
      setResults([]);
      setFlatNo("");
      setLandmark("");
      setErrMsg("");
    }
  }, [open]);

  // Debounced India search via Nominatim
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
          `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&countrycodes=in&limit=5&q=${encodeURIComponent(q)}`,
          { headers: { Accept: "application/json" } },
        );
        if (res.ok) {
          const data = (await res.json()) as NominatimItem[];
          setResults(Array.isArray(data) ? data : []);
        }
      } catch {
        // Ignore transient search failures
      } finally {
        setSearching(false);
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [search, open]);

  const handleSaveAndProceed = async (e: React.FormEvent) => {
    e.preventDefault();
    const line = [flatNo.trim(), pinSubtitle].filter(Boolean).join(", ").slice(0, 195);
    if (line.length < 5) {
      setErrMsg("Please enter house / flat / floor details.");
      return;
    }
    const matchedArea = matchZoneArea(`${pinTitle} ${pinSubtitle}`, cities);
    const areaName = matchedArea !== "ALL" ? matchedArea : pinTitle.slice(0, 75) || "City Area";

    setSaving(true);
    setErrMsg("");
    let savedId: string | undefined;
    try {
      if (token) {
        const saved = await apiRequest("/addresses", {
          method: "POST",
          body: JSON.stringify({
            label,
            addressLine: line,
            landmark: landmark.trim() || undefined,
            area: areaName,
            city: pinCity || "Indore",
            pincode: pinPincode || undefined,
            lat: pinLat,
            lng: pinLng,
            isDefault: true,
          }),
        });
        savedId = saved?.id;
        onAddressSaved(savedId);
      }
      onSelect({
        title: flatNo.trim() ? `${label} • ${pinTitle}` : pinTitle,
        subtitle: line,
        area: matchedArea,
        city: pinCity,
        pincode: pinPincode,
        lat: pinLat,
        lng: pinLng,
        addressId: savedId,
      });
      onNotify(token ? `Saved ${label} address!` : `Location set to ${pinTitle}`);
      onClose();
    } catch (err: any) {
      setErrMsg(err?.message || "Could not save address. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[90] bg-white flex flex-col">
      {step === "MAP" ? (
        <>
          {/* FULL-SCREEN INTERACTIVE DRAGGABLE MAP */}
          <div className="relative flex-1 w-full bg-zinc-200 overflow-hidden">
            <div ref={mapDivRef} className="absolute inset-0 w-full h-full z-0" />

            {/* Top Floating Search Bar (Swiggy-style) */}
            <div className="absolute top-0 inset-x-0 z-[400] p-3 sm:p-4 space-y-2" style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}>
              <div className="max-w-lg mx-auto flex items-center gap-2">
                <button
                  onClick={onClose}
                  className="h-11 w-11 rounded-2xl bg-white shadow-lg border border-zinc-200 font-black text-base flex items-center justify-center shrink-0"
                  aria-label="Close map"
                >
                  ←
                </button>
                <div className="flex-1 min-w-0 bg-white rounded-2xl shadow-lg border border-zinc-200 px-3.5 h-11 flex items-center gap-2">
                  <span className="text-zinc-500 text-sm shrink-0">🔍</span>
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search area, street name, city..."
                    className="w-full min-w-0 bg-transparent text-xs sm:text-sm font-semibold text-[#18181B] focus:outline-none placeholder:text-zinc-500"
                  />
                  {search && (
                    <button onClick={() => { setSearch(""); setResults([]); }} className="text-xs font-bold text-zinc-500">✕</button>
                  )}
                </div>
              </div>

              {/* Search Dropdown */}
              {(searching || results.length > 0) && (
                <div className="max-w-lg mx-auto bg-white rounded-2xl shadow-2xl border border-zinc-200 overflow-hidden max-h-60 overflow-y-auto">
                  {searching && <div className="px-4 py-3 text-xs text-zinc-500 font-semibold">Searching...</div>}
                  {results.map((r, idx) => {
                    const parsed = parseAddress(r.address, r.display_name);
                    return (
                      <button
                        key={`${r.lat}-${r.lon}-${idx}`}
                        onClick={() => {
                          setSearch("");
                          setResults([]);
                          flyToLocation(Number(r.lat), Number(r.lon));
                        }}
                        className="w-full text-left px-4 py-2.5 border-b border-zinc-100 hover:bg-yellow-50 flex items-start gap-2.5"
                      >
                        <span className="text-sm mt-0.5">📍</span>
                        <div className="min-w-0">
                          <div className="text-xs font-black text-[#18181B] truncate">{parsed.title}</div>
                          <div className="text-[10px] text-zinc-500 line-clamp-1">{r.display_name}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* FIXED CENTER SWIGGY-STYLE PIN */}
            <div className="pointer-events-none absolute inset-0 z-[350] flex items-center justify-center">
              <div className="flex flex-col items-center -translate-y-7">
                <div className="bg-[#18181B] text-[#FACC15] px-2.5 py-1 rounded-full text-[10px] font-black shadow-lg mb-1.5 whitespace-nowrap">
                  {dragging ? "Release to place pin" : "Your order will be delivered here"}
                </div>
                <div className={`transition-transform duration-150 ${dragging ? "-translate-y-3 scale-110" : "translate-y-0"}`}>
                  <div className="h-10 w-10 rounded-full bg-[#18181B] border-4 border-[#FACC15] shadow-2xl flex items-center justify-center text-base">
                    📍
                  </div>
                  <div className="w-0 h-0 mx-auto border-l-[6px] border-r-[6px] border-t-[9px] border-l-transparent border-r-transparent border-t-[#18181B]" />
                </div>
                <div className={`h-2 w-4 rounded-full bg-black/35 blur-[1px] transition-transform ${dragging ? "scale-75 opacity-40" : "scale-100 opacity-80"}`} />
              </div>
            </div>

            {/* Floating GPS Current Location Button */}
            <button
              onClick={() => detectCurrentGps(false)}
              disabled={locating}
              className="absolute bottom-4 right-4 z-[400] px-4 py-2.5 rounded-full bg-white text-[#18181B] border-2 border-[#18181B] shadow-xl text-xs font-black flex items-center gap-1.5"
            >
              <span>{locating ? "⏳" : "🎯"}</span>
              <span>{locating ? "Locating..." : "Current Location"}</span>
            </button>
          </div>

          {/* BOTTOM ADDRESS CARD (Adjust map -> Confirm -> Enter flat/street!) */}
          <div className="bg-white border-t border-zinc-200 rounded-t-3xl -mt-4 relative z-[410] shadow-[0_-10px_30px_rgba(0,0,0,0.12)] px-4 sm:px-6 pt-4 pb-5 space-y-3" style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}>
            <div className="max-w-lg mx-auto space-y-3">
              {errMsg && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-[11px] font-bold text-rose-700">
                  {errMsg}
                </div>
              )}

              <div className="flex items-start gap-2.5">
                <span className="h-9 w-9 rounded-xl bg-[#FACC15] flex items-center justify-center text-lg shrink-0">📍</span>
                <div className="min-w-0 flex-1">
                  <div className="font-black text-base text-[#18181B] truncate">
                    {resolving ? "Fetching exact address..." : pinTitle}
                  </div>
                  <div className="text-xs text-zinc-500 line-clamp-2">{pinSubtitle}</div>
                </div>
              </div>

              {addresses.length > 0 && (
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
                  {addresses.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => {
                        onSelect({
                          title: a.area || a.label,
                          subtitle: `${a.addressLine}, ${a.area}`,
                          area: matchZoneArea(a.area || "", cities),
                          city: a.city,
                          lat: Number(a.lat),
                          lng: Number(a.lng),
                          addressId: a.id,
                        });
                        onNotify(`Delivering to ${a.label}`);
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded-full bg-zinc-100 border border-zinc-300 text-[10px] font-black text-[#18181B] whitespace-nowrap shrink-0"
                    >
                      🏠 {a.label} ({a.area})
                    </button>
                  ))}
                </div>
              )}

              <button
                onClick={() => setStep("FORM")}
                className="w-full py-3.5 rounded-2xl bg-[#FACC15] hover:bg-[#EAB308] text-[#18181B] font-black text-sm shadow-md"
              >
                Confirm Location &amp; Add Address →
              </button>
            </div>
          </div>
        </>
      ) : (
        /* STEP 2: ENTER COMPLETE ADDRESS DETAILS (Swiggy-style!) */
        <div className="flex-1 flex flex-col bg-zinc-100 overflow-y-auto">
          <div className="bg-[#18181B] text-white px-4 py-4 flex items-center gap-3 sticky top-0 z-10" style={{ paddingTop: "max(1rem, env(safe-area-inset-top))" }}>
            <button onClick={() => setStep("MAP")} className="h-9 w-9 rounded-xl bg-zinc-800 font-black">←</button>
            <div>
              <div className="text-[10px] font-bold text-[#FACC15] uppercase">Step 2 of 2</div>
              <h2 className="text-base font-black">Enter Complete Address</h2>
            </div>
          </div>

          <form onSubmit={handleSaveAndProceed} className="max-w-lg w-full mx-auto p-4 sm:p-6 space-y-4">
            <div className="bg-white rounded-2xl border border-zinc-200 p-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[10px] font-black text-emerald-700 uppercase">Pinned on Map</div>
                <div className="font-black text-sm text-[#18181B]">{pinTitle}</div>
                <div className="text-xs text-zinc-500 mt-0.5">{pinSubtitle}</div>
              </div>
              <button type="button" onClick={() => setStep("MAP")} className="px-3 py-1.5 rounded-xl bg-zinc-100 border border-zinc-300 text-[11px] font-black shrink-0">
                Change
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-zinc-200 p-4 space-y-3">
              <label className="block text-xs font-extrabold text-[#18181B]">
                House / Flat / Floor No. *
                <input
                  required
                  value={flatNo}
                  onChange={(e) => setFlatNo(e.target.value)}
                  placeholder="e.g. Flat 302, 3rd Floor, Royal Residency"
                  className="mt-1.5 w-full border border-zinc-300 rounded-xl px-3.5 py-3 text-sm font-semibold focus:outline-none focus:border-[#18181B]"
                />
              </label>

              <label className="block text-xs font-extrabold text-[#18181B]">
                Apartment / Road / Landmark (Optional)
                <input
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="e.g. Near Meghdoot Garden"
                  className="mt-1.5 w-full border border-zinc-300 rounded-xl px-3.5 py-3 text-sm font-semibold focus:outline-none focus:border-[#18181B]"
                />
              </label>

              <div className="space-y-1.5 pt-1">
                <div className="text-xs font-extrabold text-[#18181B]">Save As</div>
                <div className="grid grid-cols-3 gap-2">
                  {(["Home", "Work", "Other"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setLabel(t)}
                      className={`py-2.5 rounded-xl text-xs font-black border-2 transition ${
                        label === t
                          ? "bg-[#18181B] text-[#FACC15] border-[#18181B]"
                          : "bg-zinc-50 text-zinc-700 border-zinc-200"
                      }`}
                    >
                      {t === "Home" ? "🏠 Home" : t === "Work" ? "💼 Work" : "📍 Other"}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {errMsg && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-bold text-rose-700">
                {errMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3.5 rounded-2xl bg-[#FACC15] hover:bg-[#EAB308] text-[#18181B] font-black text-sm shadow-lg"
            >
              {saving ? "Saving Address..." : token ? "Save Address & Proceed →" : "Set Location & Proceed →"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
