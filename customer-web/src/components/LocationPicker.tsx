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
  label?: string;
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

const RECENT_KEY = "df_recent_locations";

function loadRecent(): SelectedLocation[] {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(raw) ? raw.slice(0, 6) : [];
  } catch {
    return [];
  }
}

function writeRecent(list: SelectedLocation[]) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 6)));
  } catch {
    // Ignore storage errors
  }
}

function saveRecent(loc: SelectedLocation): SelectedLocation[] {
  const prev = loadRecent().filter(
    (r) => r.title.toLowerCase() !== loc.title.toLowerCase() || r.subtitle !== loc.subtitle,
  );
  const next = [loc, ...prev].slice(0, 6);
  writeRecent(next);
  return next;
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
  user,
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
  user?: { name?: string; phone?: string } | null;
  initialLat?: number;
  initialLng?: number;
  onSelect: (loc: SelectedLocation) => void;
  onAddressSaved: (addrId?: string) => void;
  onNotify: (msg: string) => void;
}) {
  const [step, setStep] = useState<"LIST" | "MAP" | "FORM">("LIST");
  const [autoGpsOnMap, setAutoGpsOnMap] = useState(false);

  const [pinLat, setPinLat] = useState<number>(initialLat || 22.7196);
  const [pinLng, setPinLng] = useState<number>(initialLng || 75.8577);
  const [dragging, setDragging] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [locating, setLocating] = useState(false);

  const [pinTitle, setPinTitle] = useState("Move map to adjust pin");
  const [pinSubtitle, setPinSubtitle] = useState("Drag map or tap Current Location");
  const [pinCity, setPinCity] = useState("Indore");
  const [pinPincode, setPinPincode] = useState("");
  const [errMsg, setErrMsg] = useState("");

  // Search box (LIST & MAP)
  const [search, setSearch] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<NominatimItem[]>([]);
  const [recent, setRecent] = useState<SelectedLocation[]>(() => loadRecent());

  // 3-dot menus (for both saved addresses & recent searches)
  const [openMenuKey, setOpenMenuKey] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Step 3: Swiggy-style Complete Address Form
  const [houseNo, setHouseNo] = useState("");
  const [floor, setFloor] = useState("");
  const [buildingStreet, setBuildingStreet] = useState("");
  const [receiverName, setReceiverName] = useState("");
  const [receiverPhone, setReceiverPhone] = useState("");
  const [label, setLabel] = useState<"Home" | "Work" | "Other">("Home");

  // Photos & Instructions
  const [showPhotoMenu, setShowPhotoMenu] = useState(false);
  const [doorPhoto, setDoorPhoto] = useState<string>("");
  const [showInstructionsBox, setShowInstructionsBox] = useState(false);
  const [reachInstructions, setReachInstructions] = useState("");
  const [saving, setSaving] = useState(false);

  const mapDivRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const revTimerRef = useRef<number | null>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const addRecentAndSelect = (loc: SelectedLocation) => {
    setRecent(saveRecent(loc));
    onSelect(loc);
    onNotify(`Delivering to ${loc.title}`);
    onClose();
  };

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
      // Honest GPS fallback
    }
    setPinTitle("Pinned Location");
    setPinSubtitle(`GPS: ${lat.toFixed(5)}, ${lng.toFixed(5)}`);
    setResolving(false);
  };

  const flyToLocation = (lat: number, lng: number) => {
    setPinLat(lat);
    setPinLng(lng);
    if (mapRef.current) mapRef.current.setView([lat, lng], 16, { animate: true });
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

  useEffect(() => {
    if (!open || step !== "MAP") return;
    setErrMsg("");
    const L = (window as any).L;
    if (!L || !mapDivRef.current) {
      setErrMsg("Map is loading — please wait a second or search above.");
      return;
    }
    const map = L.map(mapDivRef.current, {
      center: [pinLat, pinLng],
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
      revTimerRef.current = window.setTimeout(() => reverseGeocode(c.lat, c.lng), 350);
    });

    window.setTimeout(() => map.invalidateSize(), 120);
    if (autoGpsOnMap) {
      detectCurrentGps(false);
      setAutoGpsOnMap(false);
    } else {
      reverseGeocode(pinLat, pinLng);
    }

    return () => {
      if (revTimerRef.current) window.clearTimeout(revTimerRef.current);
      map.remove();
      mapRef.current = null;
    };
  }, [open, step]);

  useEffect(() => {
    if (open) {
      setRecent(loadRecent());
      setStep("LIST");
      setOpenMenuKey(null);
      setEditingId(null);
      setSearch("");
      setResults([]);
      setHouseNo("");
      setFloor("");
      setBuildingStreet("");
      setReceiverName("");
      setReceiverPhone("");
      setDoorPhoto("");
      setShowPhotoMenu(false);
      setShowInstructionsBox(false);
      setReachInstructions("");
      setErrMsg("");
    }
  }, [open]);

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
        // Ignore transient search errors
      } finally {
        setSearching(false);
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [search, open]);

  const handleUseAccountDetails = () => {
    if (!user?.name && !user?.phone) {
      onNotify("Please sign in first to auto-fill account details.");
      return;
    }
    if (user?.name) setReceiverName(user.name);
    if (user?.phone) setReceiverPhone(user.phone);
    onNotify("Account details filled!");
  };

  const handlePickContact = async () => {
    const contactsApi = (navigator as any).contacts;
    if (!contactsApi || typeof contactsApi.select !== "function") {
      onNotify("Contact picker is supported on Android Chrome — please type the number.");
      return;
    }
    try {
      const selected = await contactsApi.select(["name", "tel"], { multiple: false });
      const first = selected?.[0];
      if (first?.name?.[0]) setReceiverName(String(first.name[0]));
      if (first?.tel?.[0]) setReceiverPhone(String(first.tel[0]));
    } catch {
      // User cancelled or permission denied
    }
  };

  const handlePhotoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setShowPhotoMenu(false);
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrMsg("Please select a valid image file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setDoorPhoto(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleEditSaved = (a: any) => {
    setOpenMenuKey(null);
    setEditingId(a.id);
    setLabel(a.label === "Work" || a.label === "Other" ? a.label : "Home");
    setHouseNo(a.addressLine || "");
    setFloor("");
    setBuildingStreet(a.landmark || "");
    setPinTitle(a.area || a.label || "Saved Address");
    setPinSubtitle(`${a.area || ""}${a.city ? `, ${a.city}` : ""}`);
    setPinCity(a.city || "Indore");
    setPinPincode(a.pincode || "");
    setPinLat(Number(a.lat || 22.7196));
    setPinLng(Number(a.lng || 75.8577));
    if (a.instructions) {
      setReachInstructions(a.instructions);
      setShowInstructionsBox(true);
    }
    setStep("FORM");
  };

  const handleEditRecent = (r: SelectedLocation) => {
    setOpenMenuKey(null);
    setEditingId(null);
    setLabel(r.label === "Work" || r.label === "Other" ? r.label : "Home");
    setHouseNo("");
    setFloor("");
    setBuildingStreet(r.subtitle || "");
    setPinTitle(r.title);
    setPinSubtitle(r.subtitle);
    setPinCity(r.city || "Indore");
    setPinPincode(r.pincode || "");
    setPinLat(Number(r.lat || 22.7196));
    setPinLng(Number(r.lng || 75.8577));
    setStep("FORM");
  };

  const handleShare = async (title: string, text: string, lat?: number, lng?: number) => {
    setOpenMenuKey(null);
    const mapUrl =
      lat && lng && Number.isFinite(lat) && Number.isFinite(lng)
        ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(text)}`;
    const fullText = `${title}\n${text}\n${mapUrl}`;
    try {
      if (navigator.share) {
        await navigator.share({ title, text: fullText, url: mapUrl });
        return;
      }
    } catch {
      // Cancelled or unavailable — copy fallback
    }
    try {
      await navigator.clipboard.writeText(fullText);
      onNotify("Address & map link copied!");
    } catch {
      onNotify("Could not copy address link.");
    }
  };

  const handleDeleteSaved = async (id: string) => {
    setOpenMenuKey(null);
    if (!token) return;
    try {
      await apiRequest(`/addresses/${id}`, { method: "DELETE" });
      onNotify("Address deleted");
      onAddressSaved();
    } catch (err: any) {
      setErrMsg(err?.message || "Could not delete address.");
    }
  };

  const handleDeleteRecent = (index: number) => {
    setOpenMenuKey(null);
    const next = recent.filter((_, i) => i !== index);
    writeRecent(next);
    setRecent(next);
    onNotify("Removed from recent searches");
  };

  const handleSaveAndProceed = async (e: React.FormEvent) => {
    e.preventDefault();
    const parts = [
      houseNo.trim(),
      floor.trim() ? `Floor ${floor.trim()}` : "",
      buildingStreet.trim(),
      editingId ? "" : pinSubtitle,
    ].filter(Boolean);
    const line = parts.join(", ").slice(0, 195);
    if (line.length < 5) {
      setErrMsg("Please enter house / flat / building details.");
      return;
    }

    const receiverMeta = [
      receiverName.trim() ? `Receiver: ${receiverName.trim()}` : "",
      receiverPhone.trim() ? `(${receiverPhone.trim()})` : "",
    ]
      .filter(Boolean)
      .join(" ");
    const combinedInstructions = [receiverMeta, reachInstructions.trim()]
      .filter(Boolean)
      .join(" | ")
      .slice(0, 195);

    const matchedArea = matchZoneArea(`${pinTitle} ${pinSubtitle} ${buildingStreet}`, cities);
    const areaName = matchedArea !== "ALL" ? matchedArea : pinTitle.slice(0, 75) || "City Area";

    setSaving(true);
    setErrMsg("");
    let savedId: string | undefined = editingId || undefined;
    try {
      if (token) {
        const payload = {
          label,
          addressLine: line,
          landmark: buildingStreet.trim().slice(0, 95) || undefined,
          area: areaName,
          city: pinCity || "Indore",
          pincode: pinPincode || undefined,
          lat: pinLat,
          lng: pinLng,
          instructions: combinedInstructions || undefined,
          isDefault: true,
        };
        if (editingId) {
          await apiRequest(`/addresses/${editingId}`, { method: "PUT", body: JSON.stringify(payload) });
        } else {
          const saved = await apiRequest("/addresses", { method: "POST", body: JSON.stringify(payload) });
          savedId = saved?.id;
        }
        onAddressSaved(savedId);
      }
      if (doorPhoto && savedId) {
        try {
          localStorage.setItem(`df_addr_photo_${savedId}`, doorPhoto);
        } catch {
          // Ignore quota errors on large images
        }
      }
      const selected: SelectedLocation = {
        title: `${label} • ${pinTitle}`,
        subtitle: line,
        area: matchedArea,
        city: pinCity,
        pincode: pinPincode,
        lat: pinLat,
        lng: pinLng,
        addressId: savedId,
        label,
      };
      setRecent(saveRecent(selected));
      onSelect(selected);
      onNotify(editingId ? "Address updated!" : token ? `Saved ${label} address!` : `Location set to ${pinTitle}`);
      onClose();
    } catch (err: any) {
      setErrMsg(err?.message || "Could not save address.");
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[90] bg-zinc-100 flex flex-col" onClick={() => setOpenMenuKey(null)}>
      {step === "LIST" && (
        <>
          <div className="bg-[#18181B] text-white px-4 py-3.5 flex items-center gap-3 sticky top-0 z-10" style={{ paddingTop: "max(0.85rem, env(safe-area-inset-top))" }}>
            <button onClick={onClose} className="h-9 w-9 rounded-xl bg-zinc-800 font-black text-base">←</button>
            <h2 className="text-base font-black">Enter your area or apartment name</h2>
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="max-w-lg mx-auto p-4 space-y-4">
              {/* Search Bar */}
              <div className="bg-white rounded-2xl border border-zinc-300 px-3.5 h-12 flex items-center gap-2 shadow-sm">
                <span className="text-zinc-500">🔍</span>
                <input
                  autoFocus
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Try Vijay Nagar, Palasia, Indiranagar..."
                  className="w-full min-w-0 bg-transparent text-sm font-semibold text-[#18181B] focus:outline-none placeholder:text-zinc-500"
                />
                {search && (
                  <button onClick={() => { setSearch(""); setResults([]); }} className="text-xs font-bold text-zinc-500">✕</button>
                )}
              </div>

              {errMsg && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-bold text-rose-700">{errMsg}</div>
              )}

              {/* Live Search Results */}
              {(searching || results.length > 0) && (
                <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-sm">
                  {searching && <div className="px-4 py-3 text-xs text-zinc-500 font-semibold">Searching areas in India...</div>}
                  {results.map((r, i) => {
                    const parsed = parseAddress(r.address, r.display_name);
                    return (
                      <button
                        key={`${r.lat}-${r.lon}-${i}`}
                        onClick={() => {
                          setPinLat(Number(r.lat));
                          setPinLng(Number(r.lon));
                          setPinTitle(parsed.title);
                          setPinSubtitle(parsed.subtitle);
                          setPinCity(parsed.city);
                          setPinPincode(parsed.pincode);
                          setAutoGpsOnMap(false);
                          setSearch("");
                          setResults([]);
                          setEditingId(null);
                          setStep("MAP");
                        }}
                        className="w-full text-left px-4 py-3 border-b last:border-b-0 border-zinc-100 hover:bg-yellow-50 flex items-start gap-3"
                      >
                        <span className="text-base mt-0.5 shrink-0">📍</span>
                        <div className="min-w-0">
                          <div className="text-sm font-black text-[#18181B] truncate">{parsed.title}</div>
                          <div className="text-[11px] text-zinc-500 line-clamp-2">{r.display_name}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Use current location + Add new address */}
              <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-sm divide-y divide-zinc-100">
                <button
                  onClick={() => {
                    setEditingId(null);
                    setAutoGpsOnMap(true);
                    setStep("MAP");
                  }}
                  className="w-full px-4 py-3.5 flex items-center gap-3 hover:bg-yellow-50 text-left transition"
                >
                  <span className="h-9 w-9 rounded-xl bg-[#FACC15] text-[#18181B] flex items-center justify-center text-lg shrink-0">🎯</span>
                  <div className="min-w-0">
                    <div className="text-sm font-black text-[#18181B]">Use my current location</div>
                    <div className="text-[11px] text-zinc-500">Opens map &amp; detects your live GPS pin</div>
                  </div>
                </button>
                <button
                  onClick={() => {
                    setEditingId(null);
                    setAutoGpsOnMap(false);
                    setStep("MAP");
                  }}
                  className="w-full px-4 py-3.5 flex items-center gap-3 hover:bg-yellow-50 text-left transition"
                >
                  <span className="h-9 w-9 rounded-xl bg-[#18181B] text-[#FACC15] flex items-center justify-center text-lg font-black shrink-0">+</span>
                  <div className="min-w-0">
                    <div className="text-sm font-black text-[#18181B]">Add new address</div>
                    <div className="text-[11px] text-zinc-500">Adjust pin on map &amp; save complete details</div>
                  </div>
                </button>
              </div>

              {/* SAVED ADDRESSES with 3-Dot Menu */}
              <div className="space-y-2">
                <div className="text-[11px] font-black text-zinc-500 uppercase tracking-wider px-1">Saved Addresses</div>
                {addresses.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-zinc-300 p-4 text-xs text-zinc-500 text-center">
                    {token ? "No saved addresses yet — tap + Add new address above." : "Sign in to view and save your delivery addresses."}
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border border-zinc-200 divide-y divide-zinc-100 shadow-sm">
                    {addresses.map((a) => {
                      const menuKey = `saved-${a.id}`;
                      return (
                        <div key={a.id} className="relative px-4 py-3.5 flex items-start justify-between gap-2">
                          <button
                            onClick={() =>
                              addRecentAndSelect({
                                title: a.label || a.area,
                                subtitle: `${a.addressLine}${a.landmark ? `, ${a.landmark}` : ""}`,
                                area: matchZoneArea(a.area || "", cities),
                                city: a.city,
                                pincode: a.pincode,
                                lat: Number(a.lat),
                                lng: Number(a.lng),
                                addressId: a.id,
                                label: a.label,
                              })
                            }
                            className="flex items-start gap-3 min-w-0 flex-1 text-left"
                          >
                            <span className="h-9 w-9 rounded-xl bg-zinc-100 flex items-center justify-center text-base shrink-0">
                              {a.label === "Work" ? "💼" : a.label === "Home" ? "🏠" : "📍"}
                            </span>
                            <div className="min-w-0">
                              <div className="text-sm font-black text-[#18181B] flex items-center gap-1.5">
                                <span>{a.label}</span>
                                <span className="text-[10px] font-bold text-zinc-400">• {a.area}</span>
                              </div>
                              <div className="text-[11px] text-zinc-500 line-clamp-2">{a.addressLine}</div>
                            </div>
                          </button>

                          <div className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => setOpenMenuKey((cur) => (cur === menuKey ? null : menuKey))}
                              className="h-8 w-8 rounded-lg hover:bg-zinc-100 flex items-center justify-center text-lg font-black text-zinc-600"
                              aria-label="Saved address options"
                            >
                              ⋮
                            </button>
                            {openMenuKey === menuKey && (
                              <div className="absolute right-0 top-9 z-40 w-36 bg-white rounded-xl shadow-2xl border border-zinc-200 py-1 text-xs font-bold overflow-hidden">
                                <button onClick={() => handleEditSaved(a)} className="w-full text-left px-3.5 py-2.5 hover:bg-yellow-50 flex items-center gap-2">
                                  <span>✏️</span> Edit
                                </button>
                                <button onClick={() => handleShare(`${a.label} — ${a.area}`, a.addressLine, Number(a.lat), Number(a.lng))} className="w-full text-left px-3.5 py-2.5 hover:bg-yellow-50 flex items-center gap-2">
                                  <span>📤</span> Share
                                </button>
                                <button onClick={() => handleDeleteSaved(a.id)} className="w-full text-left px-3.5 py-2.5 hover:bg-rose-50 text-rose-600 flex items-center gap-2">
                                  <span>🗑️</span> Delete
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* RECENTLY SEARCHED with 3-Dot Menu (Edit / Share / Delete) */}
              {recent.length > 0 && (
                <div className="space-y-2 pb-6">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[11px] font-black text-zinc-500 uppercase tracking-wider">Recent Searches</span>
                    <button
                      onClick={() => {
                        localStorage.removeItem(RECENT_KEY);
                        setRecent([]);
                      }}
                      className="text-[10px] font-bold text-zinc-500 underline"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="bg-white rounded-2xl border border-zinc-200 divide-y divide-zinc-100 shadow-sm">
                    {recent.map((r, i) => {
                      const menuKey = `recent-${i}`;
                      return (
                        <div key={`${r.title}-${i}`} className="relative px-4 py-3 flex items-start justify-between gap-2">
                          <button
                            onClick={() => addRecentAndSelect(r)}
                            className="flex items-start gap-3 min-w-0 flex-1 text-left"
                          >
                            <span className="text-base mt-0.5 text-zinc-500 shrink-0">🕘</span>
                            <div className="min-w-0">
                              <div className="text-xs font-black text-[#18181B] truncate">{r.title}</div>
                              <div className="text-[11px] text-zinc-500 line-clamp-1">{r.subtitle}</div>
                            </div>
                          </button>

                          <div className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => setOpenMenuKey((cur) => (cur === menuKey ? null : menuKey))}
                              className="h-8 w-8 rounded-lg hover:bg-zinc-100 flex items-center justify-center text-lg font-black text-zinc-600"
                              aria-label="Recent address options"
                            >
                              ⋮
                            </button>
                            {openMenuKey === menuKey && (
                              <div className="absolute right-0 top-9 z-40 w-36 bg-white rounded-xl shadow-2xl border border-zinc-200 py-1 text-xs font-bold overflow-hidden">
                                <button onClick={() => handleEditRecent(r)} className="w-full text-left px-3.5 py-2.5 hover:bg-yellow-50 flex items-center gap-2">
                                  <span>✏️</span> Edit
                                </button>
                                <button onClick={() => handleShare(r.title, r.subtitle, r.lat, r.lng)} className="w-full text-left px-3.5 py-2.5 hover:bg-yellow-50 flex items-center gap-2">
                                  <span>📤</span> Share
                                </button>
                                <button onClick={() => handleDeleteRecent(i)} className="w-full text-left px-3.5 py-2.5 hover:bg-rose-50 text-rose-600 flex items-center gap-2">
                                  <span>🗑️</span> Delete
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {step === "MAP" && (
        <>
          <div className="relative flex-1 w-full bg-zinc-200 overflow-hidden">
            <div ref={mapDivRef} className="absolute inset-0 w-full h-full z-0" />

            <div className="absolute top-0 inset-x-0 z-[400] p-3 sm:p-4 space-y-2" style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}>
              <div className="max-w-lg mx-auto flex items-center gap-2">
                <button
                  onClick={() => setStep("LIST")}
                  className="h-11 w-11 rounded-2xl bg-white shadow-lg border border-zinc-200 font-black text-base flex items-center justify-center shrink-0"
                  aria-label="Back to address list"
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

            <button
              onClick={() => detectCurrentGps(false)}
              disabled={locating}
              className="absolute bottom-6 right-4 z-[400] px-4 py-2.5 rounded-full bg-white text-[#18181B] border-2 border-[#18181B] shadow-xl text-xs font-black flex items-center gap-1.5"
            >
              <span>{locating ? "⏳" : "🎯"}</span>
              <span>{locating ? "Locating..." : "Current Location"}</span>
            </button>
          </div>

          <div className="bg-white border-t border-zinc-200 rounded-t-3xl -mt-4 relative z-[410] shadow-[0_-10px_30px_rgba(0,0,0,0.12)] px-4 sm:px-6 pt-4 pb-5 space-y-3" style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}>
            <div className="max-w-lg mx-auto space-y-3">
              {errMsg && <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-[11px] font-bold text-rose-700">{errMsg}</div>}
              <div className="flex items-start gap-2.5">
                <span className="h-9 w-9 rounded-xl bg-[#FACC15] flex items-center justify-center text-lg shrink-0">📍</span>
                <div className="min-w-0 flex-1">
                  <div className="font-black text-base text-[#18181B] truncate">
                    {resolving ? "Fetching exact address..." : pinTitle}
                  </div>
                  <div className="text-xs text-zinc-500 line-clamp-2">{pinSubtitle}</div>
                </div>
              </div>
              <button
                onClick={() => setStep("FORM")}
                className="w-full py-3.5 rounded-2xl bg-[#FACC15] hover:bg-[#EAB308] text-[#18181B] font-black text-sm shadow-md"
              >
                Confirm Location &amp; Add Address →
              </button>
            </div>
          </div>
        </>
      )}

      {step === "FORM" && (
        /* STEP 3: EXACT COMPLETE ADDRESS FORM */
        <div className="flex-1 flex flex-col bg-zinc-100 overflow-y-auto">
          <div className="bg-[#18181B] text-white px-4 py-4 flex items-center gap-3 sticky top-0 z-10" style={{ paddingTop: "max(1rem, env(safe-area-inset-top))" }}>
            <button onClick={() => setStep(editingId ? "LIST" : "MAP")} className="h-9 w-9 rounded-xl bg-zinc-800 font-black">←</button>
            <div>
              <div className="text-[10px] font-bold text-[#FACC15] uppercase">{editingId ? "Edit Address" : "Add Address Details"}</div>
              <h2 className="text-base font-black">{editingId ? "Update Address" : "Complete Address"}</h2>
            </div>
          </div>

          <form onSubmit={handleSaveAndProceed} className="max-w-lg w-full mx-auto p-4 sm:p-6 space-y-4 pb-10">
            {/* Pinned Map Summary */}
            <div className="bg-white rounded-2xl border border-zinc-200 p-3.5 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[10px] font-black text-emerald-700 uppercase">Pinned on Map</div>
                <div className="font-black text-sm text-[#18181B]">{pinTitle}</div>
                <div className="text-[11px] text-zinc-500 mt-0.5 line-clamp-2">{pinSubtitle}</div>
              </div>
              <button type="button" onClick={() => setStep("MAP")} className="px-3 py-1.5 rounded-xl bg-zinc-100 border border-zinc-300 text-[11px] font-black shrink-0">
                Adjust
              </button>
            </div>

            {/* 1. House / Flat No., Floor, Building / Street */}
            <div className="bg-white rounded-2xl border border-zinc-200 p-4 space-y-3">
              <label className="block text-xs font-extrabold text-[#18181B]">
                House / Flat No. *
                <input
                  required
                  value={houseNo}
                  onChange={(e) => setHouseNo(e.target.value)}
                  placeholder="e.g. Flat 302 / House 14"
                  className="mt-1 w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-[#18181B]"
                />
              </label>

              <label className="block text-xs font-extrabold text-[#18181B]">
                Floor
                <input
                  value={floor}
                  onChange={(e) => setFloor(e.target.value)}
                  placeholder="e.g. 3rd Floor / Ground Floor"
                  className="mt-1 w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-[#18181B]"
                />
              </label>

              <label className="block text-xs font-extrabold text-[#18181B]">
                Building / Street / Apartment
                <input
                  value={buildingStreet}
                  onChange={(e) => setBuildingStreet(e.target.value)}
                  placeholder="e.g. Royal Residency, AB Road"
                  className="mt-1 w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-[#18181B]"
                />
              </label>
            </div>

            {/* 2. Receiver Details */}
            <div className="bg-white rounded-2xl border border-zinc-200 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-[#18181B]">Receiver Details</span>
                <button
                  type="button"
                  onClick={handleUseAccountDetails}
                  className="px-2.5 py-1 rounded-lg bg-yellow-100 border border-[#FACC15] text-[#18181B] text-[10px] font-black"
                >
                  Use my account details
                </button>
              </div>

              <label className="block text-xs font-extrabold text-[#18181B]">
                Receiver Name
                <input
                  value={receiverName}
                  onChange={(e) => setReceiverName(e.target.value)}
                  placeholder="Full name"
                  className="mt-1 w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-[#18181B]"
                />
              </label>

              <label className="block text-xs font-extrabold text-[#18181B]">
                Receiver Number
                <div className="mt-1 flex items-center gap-2">
                  <input
                    value={receiverPhone}
                    onChange={(e) => setReceiverPhone(e.target.value)}
                    inputMode="tel"
                    placeholder="+91 98XXXXXXXX"
                    className="flex-1 min-w-0 border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-[#18181B]"
                  />
                  <button
                    type="button"
                    onClick={handlePickContact}
                    title="Select from phone contacts"
                    className="h-11 w-11 rounded-xl bg-[#18181B] text-[#FACC15] flex items-center justify-center text-lg shrink-0"
                    aria-label="Pick contact number"
                  >
                    📇
                  </button>
                </div>
              </label>
            </div>

            {/* 3. Save Address As */}
            <div className="bg-white rounded-2xl border border-zinc-200 p-4 space-y-2">
              <div className="text-xs font-black text-[#18181B]">Save Address As</div>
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

            {/* 4. Photos & Instructions (with yellow RECOMMENDED badge) */}
            <div className="bg-white rounded-2xl border border-zinc-200 p-4 space-y-3.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-[#18181B]">Photos &amp; Instructions</span>
                <span className="px-2 py-0.5 rounded-full bg-[#FACC15] text-[#18181B] text-[9px] font-black tracking-wide">
                  RECOMMENDED
                </span>
              </div>

              {/* Door / Building Photo Upload */}
              <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[#18181B]">Upload door / building photo</div>
                  <div className="text-[10px] text-zinc-500">Helps us deliver faster and reduce extra calls</div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPhotoMenu((v) => !v)}
                  className="h-11 w-11 rounded-xl bg-[#FACC15] border border-[#18181B] text-[#18181B] flex items-center justify-center text-lg shrink-0 shadow-sm"
                  aria-label="Add door or building photo"
                >
                  📷
                </button>
              </div>

              {/* Hidden native camera & gallery file pickers */}
              <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" onChange={handlePhotoFile} className="hidden" />
              <input ref={galleryInputRef} type="file" accept="image/*" onChange={handlePhotoFile} className="hidden" />

              {showPhotoMenu && (
                <div className="grid grid-cols-2 gap-2 text-xs font-black">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="py-2.5 rounded-xl bg-[#18181B] text-[#FACC15] flex items-center justify-center gap-1.5"
                  >
                    📷 Take Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="py-2.5 rounded-xl bg-zinc-100 border border-zinc-300 text-[#18181B] flex items-center justify-center gap-1.5"
                  >
                    🖼️ Choose from Gallery
                  </button>
                </div>
              )}

              {doorPhoto && (
                <div className="relative rounded-xl overflow-hidden border border-zinc-200">
                  <img src={doorPhoto} alt="Door or building preview" className="w-full h-36 object-cover" />
                  <button
                    type="button"
                    onClick={() => setDoorPhoto("")}
                    className="absolute top-2 right-2 h-7 w-7 rounded-full bg-black/75 text-white text-xs font-bold"
                  >
                    ✕
                  </button>
                  <div className="px-3 py-1.5 bg-zinc-50 text-[10px] text-zinc-500 font-semibold">
                    Photo preview saved locally on this device (cloud upload activates with Cloudinary keys).
                  </div>
                </div>
              )}

              {/* Instructions to reach location */}
              <div className="border-t border-zinc-100 pt-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-[#18181B]">Instructions to reach location</div>
                  <button
                    type="button"
                    onClick={() => setShowInstructionsBox((v) => !v)}
                    className="px-3 py-1 rounded-lg bg-[#18181B] text-[#FACC15] text-[10px] font-black shrink-0"
                  >
                    {showInstructionsBox ? "Hide" : "+ Add"}
                  </button>
                </div>
                {showInstructionsBox && (
                  <textarea
                    rows={2}
                    value={reachInstructions}
                    onChange={(e) => setReachInstructions(e.target.value)}
                    placeholder="e.g. Take left from park gate, ring bell twice, leave with guard..."
                    className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-[#18181B]"
                  />
                )}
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
              {saving ? "Saving..." : editingId ? "Update Address →" : token ? "Save Address & Proceed →" : "Set Location & Proceed →"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
