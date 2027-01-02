import React, { useEffect, useMemo, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import { API_URL, apiRequest, clearTokens, getAccessToken, setTokens, SOCKET_URL } from "./lib/api";
import { SplashScreen } from "./components/SplashScreen";
import { DineFastLogo } from "./components/DineFastLogo";
import { LiveOrderTracker } from "./components/LiveOrderTracker";
import { LocationPicker, SelectedLocation } from "./components/LocationPicker";
import { ProfileDrawer } from "./components/ProfileDrawer";

function venueVisual(venueType?: string, cuisines: string[] = []): { emoji: string; bg: string; label: string } {
  if (venueType === "CAFE") return { emoji: "☕", bg: "from-zinc-200 via-yellow-100 to-amber-100", label: "Cafe" };
  if (venueType === "HOTEL") return { emoji: "🏨", bg: "from-zinc-300 via-zinc-100 to-yellow-100", label: "Hotel" };
  if (venueType === "TIFFIN") return { emoji: "🍱", bg: "from-yellow-200 via-zinc-100 to-amber-50", label: "Tiffin Service" };
  if (venueType === "MESS") return { emoji: "🥘", bg: "from-zinc-200 via-amber-100 to-yellow-50", label: "Mess" };
  if (venueType === "CLOUD_KITCHEN") return { emoji: "🥡", bg: "from-zinc-200 via-zinc-100 to-yellow-100", label: "Cloud Kitchen" };
  const s = cuisines.join(" ").toLowerCase();
  if (s.includes("pizza")) return { emoji: "🍕", bg: "from-yellow-200 via-zinc-100 to-amber-100", label: "Restaurant" };
  if (s.includes("biryani")) return { emoji: "🍚", bg: "from-amber-200 via-yellow-100 to-zinc-100", label: "Restaurant" };
  return { emoji: "🍛", bg: "from-yellow-200 via-amber-100 to-zinc-200", label: "Restaurant" };
}

export default function App() {
  const [token, setToken] = useState<string | null>(getAccessToken());
  const [user, setUser] = useState<any>(null);
  const [healthState, setHealthState] = useState<"CHECKING" | "OK" | "DB_OFF" | "API_OFF">("CHECKING");
  const [homeError, setHomeError] = useState("");
  const diningRef = useRef<HTMLElement>(null);
  const tiffinRef = useRef<HTMLElement>(null);
  const dineoutRef = useRef<HTMLElement>(null);
  const reorderRef = useRef<HTMLElement>(null);
  const socketRef = useRef<Socket | null>(null);

  // Catalog & Filters
  const [locationInput, setLocationInput] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("df_customer_location") || "null");
      return saved?.title || "";
    } catch {
      return "";
    }
  });
  const [locationSubtitle, setLocationSubtitle] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("df_customer_location") || "null");
      return saved?.subtitle || "";
    } catch {
      return "";
    }
  });
  const [area, setArea] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("df_customer_location") || "null");
      return saved?.area || "ALL";
    } catch {
      return "ALL";
    }
  });
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedCuisine, setSelectedCuisine] = useState("");
  const [failedCravingImgs, setFailedCravingImgs] = useState<Record<string, boolean>>({});
  const [diningSubFilter, setDiningSubFilter] = useState<"ALL" | "RESTAURANT" | "CAFE" | "HOTEL">("ALL");
  const [subsSubFilter, setSubsSubFilter] = useState<"ALL" | "TIFFIN" | "MESS" | "CLOUD_KITCHEN">("ALL");
  const [subsViewMode, setSubsViewMode] = useState<"BOTH" | "DAILY" | "PLANS">("BOTH");
  const [planDurationFilter, setPlanDurationFilter] = useState<"ALL" | "MONTHLY" | "YEARLY">("ALL");
  const [dietFilter, setDietFilter] = useState<"ALL" | "VEG" | "NON_VEG">("ALL");
  const [categories, setCategories] = useState<any[]>([]);
  const [cities, setCities] = useState<any[]>([]);
  const [coupons, setCoupons] = useState<any[]>([]);
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [favIds, setFavIds] = useState<string[]>([]);
  const [mySubs, setMySubs] = useState<any[]>([]);
  const [loadingHome, setLoadingHome] = useState(true);
  const [pendingCoupon, setPendingCoupon] = useState("");

  // AI Food Assistant + Voice (ONLY accessible from floating bottom-right button)
  const [showAI, setShowAI] = useState(false);
  const [aiBudget, setAiBudget] = useState("200");
  const [aiDiet, setAiDiet] = useState<"ANY" | "VEG" | "NON_VEG">("ANY");
  const [aiGroup, setAiGroup] = useState<"ALL" | "DINING" | "TIFFIN_MESS_CLOUD">("ALL");
  const [aiMood, setAiMood] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [aiVoiceReply, setAiVoiceReply] = useState(true);
  const [aiGreeting, setAiGreeting] = useState("");
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [aiResult, setAiResult] = useState<{ summary: string; suggestions: any[] } | null>(null);

  // Dineout table booking modal
  const [dineoutVenue, setDineoutVenue] = useState<any>(null);
  const [bookGuests, setBookGuests] = useState("2");
  const [bookTime, setBookTime] = useState("20:00");
  const [bookName, setBookName] = useState("");

  // Modals & Drawers
  const [toast, setToast] = useState("");
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState<"OTP" | "PASSWORD">("OTP");
  const [phone, setPhone] = useState("+919999000004");
  const [authName, setAuthName] = useState("");
  const [otp, setOtp] = useState("");
  const [dpUrl, setDpUrl] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sandboxOtp, setSandboxOtp] = useState("");
  const [email, setEmail] = useState("customer@dinefast.in");
  const [password, setPassword] = useState("Customer@123");
  const [authErr, setAuthErr] = useState("");

  const [selectedRest, setSelectedRest] = useState<any>(null);
  const [menuDietFilter, setMenuDietFilter] = useState<"ALL" | "VEG" | "NON_VEG">("ALL");
  const [customItem, setCustomItem] = useState<any>(null);
  const [selVariant, setSelVariant] = useState("");
  const [selAddons, setSelAddons] = useState<string[]>([]);
  const [itemNote, setItemNote] = useState("");

  const [showCart, setShowCart] = useState(false);
  const [cart, setCart] = useState<any>(null);
  const [pricing, setPricing] = useState<any>(null);
  const [couponInput, setCouponInput] = useState("");
  const [addresses, setAddresses] = useState<any[]>([]);
  const [addrId, setAddrId] = useState("");
  const [showNewAddr, setShowNewAddr] = useState(false);
  const [newAddrLine, setNewAddrLine] = useState("");
  const [newAddrArea, setNewAddrArea] = useState("Vijay Nagar");
  const [cookNote, setCookNote] = useState("");
  const [payMethod, setPayMethod] = useState<"COD" | "RAZORPAY">("COD");
  const [checkoutErr, setCheckoutErr] = useState("");

  const [showOrders, setShowOrders] = useState(false);
  const [showReorder, setShowReorder] = useState(false);
  const [bottomTab, setBottomTab] = useState<"HOME" | "DINEOUT" | "MESS" | "ORDERS" | "REORDER">("HOME");
  const [showProfile, setShowProfile] = useState(false);
  const [trackingOrderId, setTrackingOrderId] = useState<string | null>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [showMySubs, setShowMySubs] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 3200);
  };

  const loadHome = async () => {
    setLoadingHome(true);
    setHomeError("");
    try {
      const h = await fetch(`${API_URL}/health`);
      if (!h.ok) {
        const body = await h.json().catch(() => ({}));
        setHealthState("DB_OFF");
        setHomeError(body?.error || "");
        setLoadingHome(false);
        return;
      }
      setHealthState("OK");
    } catch {
      setHealthState("API_OFF");
      setLoadingHome(false);
      return;
    }

    try {
      const data = await apiRequest(`/catalog/home?area=${encodeURIComponent(area)}`);
      setCategories(data.categories || []);
      setCities(data.cities || []);
      setCoupons(data.coupons || []);
      setRestaurants(data.restaurants || []);
    } catch (err: any) {
      setHomeError(err?.message || "Failed to load catalog from backend.");
    } finally {
      setLoadingHome(false);
    }
  };

  const loadCustomerState = async () => {
    if (!getAccessToken()) return;
    try {
      const [me, cartData, addrList, ordList, favList, subList] = await Promise.all([
        apiRequest("/auth/me"),
        apiRequest("/cart"),
        apiRequest("/addresses"),
        apiRequest("/orders"),
        apiRequest("/catalog/favourites"),
        apiRequest("/subscriptions/mine"),
      ]);
      setUser(me);
      if (me?.id) {
        try {
          setDpUrl(localStorage.getItem(`df_user_dp_${me.id}`) || "");
        } catch {
          setDpUrl("");
        }
      }
      setCart(cartData.cart);
      setPricing(cartData.pricing);
      setAddresses(addrList || []);
      if (addrList?.length && !addrId) setAddrId(addrList[0].id);
      setOrders(ordList || []);
      setFavIds((favList || []).map((f: any) => f.restaurantId));
      setMySubs(subList || []);
    } catch {
      // Token may need refresh
    }
  };

  useEffect(() => {
    loadHome();
  }, [area]);

  useEffect(() => {
    if (healthState !== "API_OFF" && healthState !== "DB_OFF") return;
    const t = window.setInterval(() => {
      loadHome();
    }, 5000);
    return () => window.clearInterval(t);
  }, [healthState, area]);

  useEffect(() => {
    if (!token) {
      setUser(null);
      setCart(null);
      setPricing(null);
      setMySubs([]);
      return;
    }
    loadCustomerState();
    const socket = io(SOCKET_URL, { auth: { token } });
    socketRef.current = socket;
    socket.on("order:status", () => {
      showToast("Order status updated live!");
      loadCustomerState();
    });
    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token]);

  const fallbackCities = [
    "Indore", "Mumbai", "Delhi", "Bengaluru", "Hyderabad", "Pune",
    "Jaipur", "Ahmedabad", "Bhopal", "Kolkata", "Chennai", "Lucknow",
    "Chandigarh", "Surat", "Ujjain",
  ];

  const handleSelectLocation = (loc: SelectedLocation) => {
    setLocationInput(loc.title);
    setLocationSubtitle(loc.subtitle);
    setArea(loc.area || "ALL");
    try {
      localStorage.setItem("df_customer_location", JSON.stringify(loc));
    } catch {
      // Ignore storage quota errors
    }
  };

  const CRAVING_CATEGORIES = useMemo(
    () => [
      { id: "pizza", name: "Pizza", emoji: "🍕", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d4/Margherita_Originale.JPG/330px-Margherita_Originale.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail" },
      { id: "burger", name: "Burger", emoji: "🍔", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/92/09_Burger_King_cheeseburger_bite_in_Sweden_-_fast_food_cheeseburger_in_McDonald%27s_restaurant.jpg/330px-09_Burger_King_cheeseburger_bite_in_Sweden_-_fast_food_cheeseburger_in_McDonald%27s_restaurant.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail" },
      { id: "pasta", name: "Pasta", emoji: "🍝", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2a/Uncoocked_pasta_in_white_dish.jpg/330px-Uncoocked_pasta_in_white_dish.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail" },
      { id: "noodles", name: "Noodles", emoji: "🍜", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a0/Tasty_hakka_noodles_image.jpg/330px-Tasty_hakka_noodles_image.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail" },
      { id: "sandwich", name: "Sandwich", emoji: "🥪", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8c/Grilled_club_sandwiches_served_with_fries_on_paper_liner.jpg/330px-Grilled_club_sandwiches_served_with_fries_on_paper_liner.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail" },
      { id: "momos", name: "Momos", emoji: "🥟", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9a/Steamed_Momos_-_KOLKATA.jpg/330px-Steamed_Momos_-_KOLKATA.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail" },
      { id: "khichdi", name: "Khichdi", emoji: "🍲", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/10/Masala_Khichadi.jpg/330px-Masala_Khichadi.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail" },
      { id: "roll", name: "Roll", emoji: "🌯", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a8/Chicken-kathi-roll-recipe.jpg/330px-Chicken-kathi-roll-recipe.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail" },
      { id: "samosa", name: "Samosa", emoji: "🔺", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ec/Samosa_AMU%27s_canteen.jpg/330px-Samosa_AMU%27s_canteen.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail" },
      { id: "kachori", name: "Kachori", emoji: "🥮", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/76/Kachori_MA23.jpg/330px-Kachori_MA23.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail" },
      { id: "poha", name: "Poha", emoji: "🥣", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/85/Poha_in_the_Morning_-_Indori_Food.jpg/330px-Poha_in_the_Morning_-_Indori_Food.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail" },
      { id: "biryani", name: "Biryani", emoji: "🍚", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c0/Chicken_Hyderabadi_Biryani.JPG/330px-Chicken_Hyderabadi_Biryani.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail" },
      { id: "vada-pav", name: "Vada Pav", emoji: "🥙", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5f/Aran_Vada_Pav_Mumbai.jpg/330px-Aran_Vada_Pav_Mumbai.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail" },
      { id: "dosa", name: "Dosa", emoji: "🥞", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/43/Masala_dosa_01.jpg/330px-Masala_dosa_01.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail" },
      { id: "paratha", name: "Paratha", emoji: "🫓", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fc/Aloo_Paratha_North_Indian.jpg/330px-Aloo_Paratha_North_Indian.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail" },
      { id: "manchurian", name: "Manchurian", emoji: "🥘", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9f/Hakka_Noodles%2C_Veg_Manchurian_PK009.jpg/330px-Hakka_Noodles%2C_Veg_Manchurian_PK009.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail" },
      { id: "garlic-bread", name: "Garlic Bread", emoji: "🥖", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c1/Garlic_bread_baguettes_2.jpg/330px-Garlic_bread_baguettes_2.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail" },
      { id: "cake", name: "Cake", emoji: "🍰", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0e/Piece_of_tiramisu_cake_on_a_white_plate_decorated_with_chocolate_sauce.jpg/330px-Piece_of_tiramisu_cake_on_a_white_plate_decorated_with_chocolate_sauce.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail" },
      { id: "sweets", name: "Sweets", emoji: "🍬", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8f/Sweets_Mithai_in_Shops_for_Diwali_and_other_Festivals_of_India.jpg/330px-Sweets_Mithai_in_Shops_for_Diwali_and_other_Festivals_of_India.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail" },
      { id: "rasgulla", name: "Rasgulla", emoji: "⚪", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/87/RasGulla_Jaggery.jpg/330px-RasGulla_Jaggery.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail" },
      { id: "jain-foods", name: "Jain Foods", emoji: "🌿", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8b/North_Indian_Vegetarian_Thali-MB51.jpg/330px-North_Indian_Vegetarian_Thali-MB51.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail" },
    ],
    [],
  );

  const matchesSearch = (r: any) => {
    if (dietFilter === "VEG" && !r.isPureVeg) return false;
    if (dietFilter === "NON_VEG" && r.isPureVeg) return false;
    if (selectedCuisine) {
      const selLow = selectedCuisine.toLowerCase();
      const needle = selLow.includes("jain") ? "jain" : selLow;
      const hitCuisine = (r.cuisines || []).some((c: string) => c.toLowerCase().includes(needle));
      const hitName = String(r.name || "").toLowerCase().includes(needle);
      const hitDesc = String(r.description || "").toLowerCase().includes(needle);
      const hitItem = (r.menuItems || []).some((i: any) => String(i.name || "").toLowerCase().includes(needle));
      if (!hitCuisine && !hitName && !hitDesc && !hitItem) return false;
    }
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      r.name.toLowerCase().includes(q) ||
      (r.cuisines || []).some((c: string) => c.toLowerCase().includes(q)) ||
      (r.venueType || "").toLowerCase().includes(q) ||
      (r.area || "").toLowerCase().includes(q)
    );
  };

  const displayCategories = CRAVING_CATEGORIES;

  const sortByRatingDesc = (a: any, b: any) =>
    Number(b.avgRating || 0) - Number(a.avgRating || 0) ||
    Number(a.prepTimeMins || 99) - Number(b.prepTimeMins || 99);

  const diningVenues = useMemo(
    () =>
      restaurants
        .filter(
          (r) =>
            ["RESTAURANT", "CAFE", "HOTEL"].includes(r.venueType || "RESTAURANT") &&
            (diningSubFilter === "ALL" || (r.venueType || "RESTAURANT") === diningSubFilter) &&
            matchesSearch(r),
        )
        .sort(sortByRatingDesc),
    [restaurants, diningSubFilter, dietFilter, selectedCuisine, query],
  );

  const subVenues = useMemo(
    () =>
      restaurants
        .filter(
          (r) =>
            ["TIFFIN", "MESS", "CLOUD_KITCHEN"].includes(r.venueType) &&
            (subsSubFilter === "ALL" || r.venueType === subsSubFilter) &&
            matchesSearch(r),
        )
        .sort(sortByRatingDesc),
    [restaurants, subsSubFilter, dietFilter, selectedCuisine, query],
  );

  const highlightPool = useMemo(() => restaurants.filter(matchesSearch), [restaurants, dietFilter, selectedCuisine, query]);
  const strictFast15 = useMemo(
    () => highlightPool.filter((r) => Number(r.prepTimeMins || 99) <= 15).sort((a, b) => Number(a.prepTimeMins) - Number(b.prepTimeMins)),
    [highlightPool],
  );
  const fast15Venues = useMemo(() => {
    if (strictFast15.length > 0) return strictFast15.slice(0, 10);
    return [...highlightPool].sort((a, b) => Number(a.prepTimeMins || 99) - Number(b.prepTimeMins || 99)).slice(0, 10);
  }, [highlightPool, strictFast15]);

  const stopAiVoice = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setAiSpeaking(false);
  };

  const speakText = (text: string, onDone?: () => void) => {
    setAiGreeting(text);
    if (!aiVoiceReply || typeof window === "undefined" || !("speechSynthesis" in window)) {
      if (onDone) onDone();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => v.lang === "en-IN") ||
        voices.find((v) => v.lang.startsWith("en-")) ||
        voices[0];
      if (preferred) utter.voice = preferred;
      utter.lang = preferred?.lang || "en-IN";
      utter.rate = 1.0;
      utter.pitch = 1.04;

      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        setAiSpeaking(false);
        if (onDone) onDone();
      };
      // Safety fallback in case a mobile browser skips onend
      const fallbackTimer = window.setTimeout(done, Math.min(9000, Math.max(2800, text.length * 75)));
      utter.onstart = () => setAiSpeaking(true);
      utter.onend = () => {
        window.clearTimeout(fallbackTimer);
        done();
      };
      utter.onerror = () => {
        window.clearTimeout(fallbackTimer);
        done();
      };
      setAiSpeaking(true);
      window.speechSynthesis.speak(utter);
    } catch {
      setAiSpeaking(false);
      if (onDone) onDone();
    }
  };

  const runAiAssistant = async (override?: { budget?: string; diet?: string; mood?: string; speakResult?: boolean }) => {
    setAiLoading(true);
    try {
      const b = override?.budget ?? aiBudget;
      const d = override?.diet ?? aiDiet;
      const m = override?.mood ?? aiMood;
      const qs = new URLSearchParams({
        budget: b,
        diet: d,
        group: aiGroup,
        ...(m.trim() ? { mood: m.trim() } : {}),
      });
      const data = await apiRequest(`/catalog/ai-suggest?${qs.toString()}`);
      setAiResult(data);
      if (override?.speakResult) {
        const list = data?.suggestions || [];
        if (list.length > 0) {
          const top = list[0];
          speakText(
            `Awesome choice! I found ${list.length} tasty ${list.length === 1 ? "option" : "options"} under ${b} rupees. Top pick is ${top.name} from ${top.restaurant?.name || "DINE FAST"} at just ${top.price} rupees!`,
          );
        } else {
          speakText(`I couldn't find an exact dish under ${b} rupees right now. Try increasing your budget slightly!`);
        }
      }
    } catch (err: any) {
      showToast(err.message);
    } finally {
      setAiLoading(false);
    }
  };

  const beginRecognition = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast("Voice input is best on Chrome/Edge/Safari. Please type your craving.");
      return;
    }
    const rec = new SpeechRec();
    rec.lang = "en-IN";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    setListening(true);
    setVoiceTranscript("");
    rec.onresult = (event: any) => {
      const text = String(event.results?.[0]?.[0]?.transcript || "").trim();
      setVoiceTranscript(text);
      const low = text.toLowerCase();
      let nextBudget = aiBudget;
      const numMatch = low.match(/\b(\d{2,4})\b/);
      if (numMatch) {
        nextBudget = numMatch[1];
        setAiBudget(nextBudget);
      }
      let nextDiet = aiDiet;
      if (low.includes("non veg") || low.includes("non-veg") || low.includes("chicken")) {
        nextDiet = "NON_VEG";
        setAiDiet("NON_VEG");
      } else if (low.includes("veg")) {
        nextDiet = "VEG";
        setAiDiet("VEG");
      }
      const moodKeywords = ["biryani", "pizza", "coffee", "thali", "mess", "tiffin", "noodles", "cake", "burger", "bowl"];
      const matchedMood = moodKeywords.find((k) => low.includes(k)) || "";
      if (matchedMood) setAiMood(matchedMood);
      setListening(false);
      runAiAssistant({ budget: nextBudget, diet: nextDiet, mood: matchedMood, speakResult: true });
    };
    rec.onerror = () => {
      setListening(false);
      showToast("Mic access denied or couldn't hear clearly. Try again!");
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  const startVoiceAssistant = () => {
    if (aiSpeaking || listening) {
      stopAiVoice();
      setListening(false);
      return;
    }
    const greetings = [
      "Hey there! Welcome to DINE FAST. What are you craving today? Just tell me your dish and budget!",
      "Hi foodie! I am your DINE FAST assistant. Tell me what you feel like eating and your budget!",
      "Hello! Hungry right now? Tell me veg or non-veg, your craving, and your budget — I will pick the best dish!",
    ];
    const line = greetings[Math.floor(Math.random() * greetings.length)];
    // Speak first directly inside click gesture (required for iPhone Safari audio unlock), then listen
    speakText(line, () => beginRecognition());
  };

  const openRestaurant = async (id: string) => {
    try {
      const data = await apiRequest(`/catalog/restaurants/${id}`);
      setSelectedRest(data);
    } catch (e: any) {
      showToast(e.message);
    }
  };

  const subscribePlan = async (plan: any) => {
    if (!token) {
      setShowAuth(true);
      return;
    }
    try {
      await apiRequest("/subscriptions/subscribe", { method: "POST", body: JSON.stringify({ mealPlanId: plan.id }) });
      showToast(`Subscribed to ${plan.name} (${plan.duration})!`);
      await loadCustomerState();
      setSelectedRest(null);
      setShowMySubs(true);
    } catch (err: any) {
      showToast(err.message);
    }
  };

  const toggleSubPause = async (id: string) => {
    await apiRequest(`/subscriptions/${id}/toggle-pause`, { method: "PATCH" });
    await loadCustomerState();
    showToast("Subscription updated");
  };

  const addToCart = async (
    menuItemId: string,
    opts?: { variantId?: string; addonIds?: string[]; notes?: string; replaceExisting?: boolean },
  ) => {
    if (!token) {
      setShowAuth(true);
      return;
    }
    try {
      const data = await apiRequest("/cart/items", {
        method: "POST",
        body: JSON.stringify({
          menuItemId,
          quantity: 1,
          variantId: opts?.variantId || undefined,
          addonIds: opts?.addonIds?.length ? opts.addonIds : undefined,
          notes: opts?.notes || undefined,
          replaceExisting: Boolean(opts?.replaceExisting),
        }),
      });
      setCart(data.cart);
      setPricing(data.pricing);
      setCustomItem(null);
      if (pendingCoupon) {
        try {
          const applied = await apiRequest("/cart/coupon", { method: "POST", body: JSON.stringify({ code: pendingCoupon }) });
          setCart(applied.cart);
          setPricing(applied.pricing);
          setCouponInput(pendingCoupon);
          setPendingCoupon("");
          showToast(`Added + coupon ${pendingCoupon} applied!`);
          return;
        } catch {
          setPendingCoupon("");
        }
      }
      showToast("Added to cart");
    } catch (err: any) {
      if (err.code === "DIFFERENT_RESTAURANT") {
        if (window.confirm("Cart has items from another kitchen. Replace cart?")) {
          addToCart(menuItemId, { ...opts, replaceExisting: true });
        }
        return;
      }
      showToast(err.message);
    }
  };

  const updateCartQty = async (cartItemId: string, quantity: number) => {
    const data = await apiRequest(`/cart/items/${cartItemId}`, { method: "PATCH", body: JSON.stringify({ quantity }) });
    setCart(data.cart);
    setPricing(data.pricing);
  };

  const applyCoupon = async (codeOverride?: string) => {
    const code = (codeOverride ?? couponInput).trim().toUpperCase();
    if (!code) return;
    if (!token || !cart || (cart.items || []).length === 0) {
      setPendingCoupon(code);
      setCouponInput(code);
      showToast(`Code ${code} saved for checkout!`);
      return;
    }
    try {
      const data = await apiRequest("/cart/coupon", { method: "POST", body: JSON.stringify({ code }) });
      setCart(data.cart);
      setPricing(data.pricing);
      showToast(`Coupon ${code} applied!`);
    } catch (err: any) {
      showToast(err.message);
    }
  };

  const saveNewAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await apiRequest("/addresses", {
      method: "POST",
      body: JSON.stringify({ label: "Home", addressLine: newAddrLine, area: newAddrArea, city: "Indore", lat: 22.7533, lng: 75.8937, isDefault: true }),
    });
    setAddresses((prev) => [created, ...prev]);
    setAddrId(created.id);
    setNewAddrLine("");
    setShowNewAddr(false);
    showToast("Address saved");
  };

  const placeOrder = async () => {
    setCheckoutErr("");
    if (!addrId) return setCheckoutErr("Please select or add a delivery address.");
    try {
      const order = await apiRequest("/orders", {
        method: "POST",
        headers: { "Idempotency-Key": `web-${Date.now()}` },
        body: JSON.stringify({ addressId: addrId, paymentMethod: payMethod, cookingInstructions: cookNote || undefined }),
      });
      socketRef.current?.emit("order:join", order.id);
      if (payMethod === "RAZORPAY") {
        await apiRequest("/payments/razorpay/create-order", { method: "POST", body: JSON.stringify({ orderId: order.id }) });
      }
      setCookNote("");
      setShowCart(false);
      setShowOrders(true);
      showToast(`Order #${order.orderNumber} placed!`);
      await loadCustomerState();
    } catch (err: any) {
      setCheckoutErr(err.message);
    }
  };

  const handleSendOtp = async () => {
    setAuthErr("");
    const res = await fetch(`${API_URL}/auth/otp/send`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone }) });
    const j = await res.json();
    if (!res.ok) return setAuthErr(j.message || "OTP failed");
    setOtpSent(true);
    if (j.sandboxOtp) {
      setSandboxOtp(j.sandboxOtp);
      setOtp(j.sandboxOtp);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = await apiRequest("/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({
          phone,
          code: otp,
          ...(authName.trim().length >= 2 ? { name: authName.trim() } : {}),
        }),
      });
      setTokens(data.accessToken, data.refreshToken);
      setToken(data.accessToken);
      setShowAuth(false);
    } catch (err: any) {
      setAuthErr(err.message);
    }
  };

  const handleReorder = async (orderId: string) => {
    try {
      await apiRequest(`/orders/${orderId}/reorder`, { method: "POST" });
      await loadCustomerState();
      setShowOrders(false);
      setShowCart(true);
      showToast("Items restored to cart!");
    } catch (err: any) {
      showToast(err?.message || "Could not reorder items.");
    }
  };

  const handleDpChange = (nextUrl: string) => {
    setDpUrl(nextUrl);
    if (!user?.id) return;
    try {
      if (nextUrl) localStorage.setItem(`df_user_dp_${user.id}`, nextUrl);
      else localStorage.removeItem(`df_user_dp_${user.id}`);
    } catch {
      // Ignore storage quota errors
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = await apiRequest("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
      setTokens(data.accessToken, data.refreshToken);
      setToken(data.accessToken);
      setShowAuth(false);
    } catch (err: any) {
      setAuthErr(err.message);
    }
  };

  const toggleFav = async (restId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!token) return setShowAuth(true);
    const res = await apiRequest(`/catalog/favourites/${restId}/toggle`, { method: "POST" });
    setFavIds((prev) => (res.favourite ? [...prev, restId] : prev.filter((id) => id !== restId)));
  };

  const renderCard = (r: any) => {
    const vis = venueVisual(r.venueType, r.cuisines);
    const isFav = favIds.includes(r.id);
    const plans = (r.mealPlans || []) as any[];
    const monthly = plans.find((p) => p.duration === "MONTHLY");
    const yearly = plans.find((p) => p.duration === "YEARLY");
    return (
      <div key={r.id} onClick={() => openRestaurant(r.id)} className="cursor-pointer group space-y-1.5 bg-white w-[124px] shrink-0 sm:w-auto sm:shrink min-w-0">
        <div className={`h-[112px] sm:h-44 rounded-2xl sm:rounded-3xl bg-gradient-to-br ${vis.bg} relative overflow-hidden flex items-center justify-center shadow-sm border border-zinc-200 group-hover:border-[#FACC15] transition`}>
          <span className="text-4xl sm:text-6xl group-hover:scale-110 transition duration-300">{vis.emoji}</span>
          <span className="hidden sm:flex absolute top-3 left-3 flex-wrap items-center gap-1 max-w-[74%]">
            <span className="px-2.5 py-1 rounded-full bg-[#18181B] text-[#FACC15] text-[10px] font-extrabold shadow-sm leading-tight">
              {vis.label}
            </span>
            <span className={`px-2 py-1 rounded-full text-[9px] font-black shadow-sm leading-tight ${r.isPureVeg ? "bg-emerald-600 text-white" : "bg-rose-600 text-white"}`}>
              {r.isPureVeg ? "● VEG" : "VEG & NON-VEG"}
            </span>
          </span>
          <span className={`sm:hidden absolute top-1.5 left-1.5 h-3 w-3 rounded-sm border bg-white flex items-center justify-center text-[7px] font-black ${r.isPureVeg ? "border-emerald-600 text-emerald-600" : "border-rose-600 text-rose-600"}`}>
            {r.isPureVeg ? "●" : "▲"}
          </span>
          <button onClick={(e) => toggleFav(r.id, e)} className="absolute top-1.5 right-1.5 sm:top-3 sm:right-3 h-6 w-6 sm:h-8 sm:w-8 rounded-full bg-white/95 flex items-center justify-center shadow text-[11px] sm:text-sm">
            {isFav ? "❤️" : "🤍"}
          </button>
          <div className="absolute inset-x-0 bottom-0 h-11 sm:h-14 bg-gradient-to-t from-zinc-900/90 to-transparent px-2 sm:px-3.5 pb-1.5 sm:pb-2.5 flex items-end justify-between gap-1 text-white">
            <span className="font-black text-[9px] sm:text-xs uppercase tracking-tight truncate leading-tight">
              {monthly ? `₹${monthly.price}/MO` : coupons[0] ? coupons[0].title : `₹${r.costForTwo} FOR 2`}
            </span>
            <span className="hidden sm:inline px-2 py-0.5 rounded-md bg-[#FACC15] text-[#18181B] text-[10px] font-black shrink-0">{r.prepTimeMins} min</span>
          </div>
        </div>
        <div className="space-y-0.5 px-0.5 sm:px-1">
          <div className="flex items-center justify-between gap-1">
            <h3 className="font-extrabold text-[11px] sm:text-base truncate text-[#18181B]">{r.name}</h3>
            <span className="hidden sm:inline px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold shrink-0">
              ★ {Number(r.avgRating || 0) > 0 ? Number(r.avgRating).toFixed(1) : "New"}
            </span>
          </div>
          <p className="sm:hidden text-[9px] font-bold text-zinc-700 truncate">
            <span className="text-emerald-700">★ {Number(r.avgRating || 0) > 0 ? Number(r.avgRating).toFixed(1) : "New"}</span> • {r.prepTimeMins}m
          </p>
          <p className="hidden sm:block text-xs text-zinc-500 truncate">{(r.cuisines || []).join(", ")} • {r.area}</p>
          {(monthly || yearly) && (
            <div className="hidden sm:flex flex-wrap gap-1 pt-0.5">
              {monthly && <span className="px-1.5 py-0.5 rounded-md bg-zinc-100 border border-zinc-200 text-[#18181B] text-[10px] font-bold">Monthly ₹{monthly.price}</span>}
              {yearly && <span className="px-1.5 py-0.5 rounded-md bg-[#18181B] text-[#FACC15] text-[10px] font-bold">Yearly ₹{yearly.price}</span>}
            </div>
          )}
        </div>
      </div>
    );
  };

  const cartCount = (cart?.items || []).reduce((s: number, ci: any) => s + ci.quantity, 0);

  return (
    <div className="min-h-[100dvh] bg-zinc-200/75 text-[#18181B] flex flex-col pb-24 md:pb-0">
      <SplashScreen />
      {toast && (
        <div className="fixed bottom-32 md:bottom-24 left-1/2 -translate-x-1/2 z-[95] bg-[#18181B] text-[#FACC15] px-5 py-3 rounded-2xl text-xs font-extrabold shadow-2xl border border-[#FACC15]/40 max-w-[90vw] text-center">
          {toast}
        </div>
      )}

      {/* YELLOW + CHARCOAL GREY HERO & HEADER */}
      <div className="relative bg-gradient-to-br from-[#FACC15] via-[#FDE047] to-[#EAB308] border-b border-zinc-200 overflow-hidden">
        {/* Decorative Side Food Photos (Desktop/Tablet) */}
        <img
          src="/hero-left.jpg"
          alt="Fresh Indian food"
          onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
          className="hidden xl:block pointer-events-none select-none absolute left-0 bottom-0 h-[310px] w-auto object-contain opacity-95 drop-shadow-2xl rounded-tr-[3.5rem]"
        />
        <img
          src="/hero-right.jpg"
          alt="Pizza burger and cold coffee"
          onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
          className="hidden xl:block pointer-events-none select-none absolute right-0 bottom-0 h-[310px] w-auto object-contain opacity-95 drop-shadow-2xl rounded-tl-[3.5rem]"
        />

        <header className="relative z-10 max-w-7xl mx-auto px-3 sm:px-6 safe-pt min-h-[58px] sm:min-h-[80px] flex items-center justify-between gap-2">
          {/* Desktop: DINE FAST Logo */}
          <div className="hidden sm:block cursor-pointer" onClick={() => { setSelectedCuisine(""); setQuery(""); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
            <DineFastLogo size={36} subtitle="Food at Your Doorstep" />
          </div>

          {/* Mobile: Very-Top Swiggy-Style Clickable Location Header */}
          <button
            onClick={() => setShowLocationPicker(true)}
            className="sm:hidden flex items-center gap-2 min-w-0 flex-1 py-1 text-left"
          >
            <span className="h-8 w-8 rounded-full bg-[#18181B] text-[#FACC15] flex items-center justify-center text-sm shrink-0 shadow-sm">
              📍
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="flex items-center gap-1 min-w-0">
                <span className="text-sm font-black text-[#18181B] truncate">
                  {locationInput || "Enter your location"}
                </span>
                <span className="text-[#18181B] text-base font-black shrink-0">›</span>
              </div>
              <div className="text-[10px] font-bold text-zinc-800/85 truncate">
                {locationSubtitle || "Tap to use GPS or choose area"}
              </div>
            </div>
          </button>

          <nav className="flex items-center gap-1.5 sm:gap-3 text-[11px] sm:text-xs font-extrabold shrink-0">
            <button onClick={() => setShowReorder(true)} className="hidden sm:inline px-3 py-2 rounded-xl bg-white/80 hover:bg-white shadow-sm">
              🔁 Reorder
            </button>
            <button onClick={() => (token ? setShowOrders(true) : setShowAuth(true))} className="hidden sm:inline px-3 py-2 rounded-xl bg-white/80 hover:bg-white shadow-sm">
              Orders ({orders.length})
            </button>
            <button onClick={() => (token ? setShowCart(true) : setShowAuth(true))} className="px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-white hover:bg-zinc-100 shadow-sm min-h-[34px] sm:min-h-[40px]">
              🛒 {cartCount}
            </button>
            {user ? (
              <button
                onClick={() => setShowProfile(true)}
                title={user.name || "My Account"}
                aria-label="Open profile menu"
                className="h-9 w-9 sm:h-10 sm:w-10 rounded-full bg-[#18181B] text-[#FACC15] border-2 border-white shadow-md flex items-center justify-center font-black text-xs sm:text-sm hover:scale-105 transition overflow-hidden"
              >
                {dpUrl ? (
                  <img src={dpUrl} alt={user.name || "Profile"} className="h-full w-full object-cover" />
                ) : (
                  String(user.name || "U")
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((p: string) => p[0]?.toUpperCase() || "")
                    .join("") || "U"
                )}
              </button>
            ) : (
              <button onClick={() => setShowAuth(true)} className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-[#18181B] text-[#FACC15] min-h-[34px] sm:min-h-[40px]">
                Sign in
              </button>
            )}
          </nav>
        </header>

        <div className="relative z-10 max-w-5xl mx-auto px-3 sm:px-6 pt-1.5 pb-4 sm:pt-5 sm:pb-12 text-center space-y-2.5 sm:space-y-5">
          <h1 className="hidden sm:block text-5xl font-black leading-tight tracking-tight text-[#18181B]">
            Hot Food. Great Tables. Daily Meals. <br /> All in One Place.
          </h1>

          {/* 4 Compact Icon-Tabs ABOVE Location & Search (ONE row on phones, Full Cards on desktop) */}
          <div className="grid grid-cols-4 gap-1.5 sm:gap-3.5 pt-0.5 sm:pt-1 text-center sm:text-left">
            <button onClick={() => diningRef.current?.scrollIntoView({ behavior: "smooth" })} className="bg-white rounded-2xl sm:rounded-3xl p-2 sm:p-5 shadow-md sm:shadow-xl border border-zinc-200 hover:-translate-y-0.5 transition flex flex-col items-center sm:items-stretch justify-center sm:justify-between min-h-[68px] sm:min-h-[152px]">
              <span className="sm:hidden text-2xl leading-none">🍛</span>
              <span className="sm:hidden text-[10px] font-black text-[#18181B] mt-1 leading-tight">Food</span>
              <div className="hidden sm:block">
                <div className="text-sm font-black text-[#18181B] leading-snug">RESTAURANTS, CAFES &amp; HOTELS</div>
                <div className="text-[11px] text-zinc-500 font-semibold mt-1">Fresh food delivery nearby</div>
              </div>
              <div className="hidden sm:flex justify-between items-center pt-2">
                <span className="px-2.5 py-1 rounded-full bg-zinc-100 text-[#18181B] text-[10px] font-extrabold">{diningVenues.length} Live</span>
                <span className="text-2xl">🏨</span>
              </div>
            </button>

            <button onClick={() => tiffinRef.current?.scrollIntoView({ behavior: "smooth" })} className="bg-[#18181B] text-white rounded-2xl sm:rounded-3xl p-2 sm:p-5 shadow-md sm:shadow-xl hover:-translate-y-0.5 transition flex flex-col items-center sm:items-stretch justify-center sm:justify-between min-h-[68px] sm:min-h-[152px]">
              <span className="sm:hidden text-2xl leading-none">🍱</span>
              <span className="sm:hidden text-[10px] font-black text-[#FACC15] mt-1 leading-tight">Mess</span>
              <div className="hidden sm:block">
                <div className="text-sm font-black text-[#FACC15] leading-snug">TIFFIN, MESS &amp; CLOUD KITCHEN</div>
                <div className="text-[11px] text-zinc-300 font-semibold mt-1">Daily meals &amp; plans</div>
              </div>
              <div className="hidden sm:flex justify-between items-center pt-2">
                <span className="px-2.5 py-1 rounded-full bg-[#FACC15] text-[#18181B] text-[10px] font-extrabold">Monthly &amp; Yearly</span>
                <span className="text-2xl">🍱</span>
              </div>
            </button>

            <button onClick={() => dineoutRef.current?.scrollIntoView({ behavior: "smooth" })} className="bg-gradient-to-br from-[#27272A] to-[#3F3F46] text-white rounded-2xl sm:rounded-3xl p-2 sm:p-5 shadow-md sm:shadow-xl hover:-translate-y-0.5 transition flex flex-col items-center sm:items-stretch justify-center sm:justify-between min-h-[68px] sm:min-h-[152px]">
              <span className="sm:hidden text-2xl leading-none">🍽️</span>
              <span className="sm:hidden text-[10px] font-black text-white mt-1 leading-tight">Dineout</span>
              <div className="hidden sm:block">
                <div className="text-sm font-black text-white leading-snug">DINEOUT</div>
                <div className="text-[11px] text-zinc-300 font-semibold mt-1">Discover best restaurants on Dineout</div>
              </div>
              <div className="hidden sm:flex justify-between items-center pt-2">
                <span className="px-2.5 py-1 rounded-full bg-white/15 text-[#FACC15] text-[10px] font-extrabold border border-white/20">Explore Tables</span>
                <span className="text-2xl">🍽️</span>
              </div>
            </button>

            <button onClick={() => { setShowAI(true); if (!aiResult) runAiAssistant(); }} className="bg-white rounded-2xl sm:rounded-3xl p-2 sm:p-5 shadow-md sm:shadow-xl border border-[#18181B] sm:border-2 hover:-translate-y-0.5 transition flex flex-col items-center sm:items-stretch justify-center sm:justify-between min-h-[68px] sm:min-h-[152px]">
              <span className="sm:hidden text-2xl leading-none">🎤</span>
              <span className="sm:hidden text-[10px] font-black text-[#18181B] mt-1 leading-tight">AI Voice</span>
              <div className="hidden sm:block">
                <div className="text-sm font-black text-[#18181B] leading-snug">AI FOOD ASSISTANT</div>
                <div className="text-[11px] text-zinc-600 font-semibold mt-1">Smart picks for your budget &amp; cravings</div>
              </div>
              <div className="hidden sm:flex justify-between items-center pt-2">
                <span className="px-2.5 py-1 rounded-full bg-[#FACC15] text-[#18181B] text-[10px] font-extrabold">Voice Enabled</span>
                <span className="text-2xl">🎤</span>
              </div>
            </button>
          </div>

          {/* Desktop: Location + Search side-by-side | Mobile: Full-width Search below tabs (Location is on TOP) */}
          <div className="max-w-3xl mx-auto space-y-1.5 sm:space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-[310px_1fr] gap-1.5 sm:gap-3">
              <button
                onClick={() => setShowLocationPicker(true)}
                className="hidden sm:flex bg-white rounded-2xl px-4 h-14 items-center justify-between gap-2.5 shadow-lg border-2 border-zinc-900/10 hover:border-[#18181B] min-w-0 text-left transition"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-lg shrink-0">📍</span>
                  <div className="min-w-0 leading-tight">
                    <div className="text-sm font-extrabold text-[#18181B] truncate">
                      {locationInput || "Enter your location"}
                    </div>
                    <div className="text-[10px] text-zinc-500 font-semibold truncate">
                      {locationSubtitle || "Use GPS or search area"}
                    </div>
                  </div>
                </div>
                <span className="text-zinc-500 text-sm shrink-0">▾</span>
              </button>
              <div className="bg-white rounded-xl sm:rounded-2xl px-2 sm:px-4 h-10 sm:h-14 flex items-center gap-1 sm:gap-2 shadow-md sm:shadow-lg border border-zinc-900/10 sm:border-2 min-w-0">
                <span className="text-zinc-600 text-xs sm:text-base shrink-0">🔍</span>
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search restaurants, food..."
                  aria-label="Search for restaurant, mess, item or more"
                  className="w-full min-w-0 bg-transparent text-xs sm:text-sm font-semibold text-[#18181B] focus:outline-none placeholder:text-zinc-500 truncate"
                />
                <button
                  onClick={() => { setShowAI(true); if (!aiResult) runAiAssistant(); }}
                  className="sm:hidden text-sm shrink-0 px-1"
                  title="Voice AI Assistant"
                >
                  🎤
                </button>
                <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => setDietFilter((v) => (v === "VEG" ? "ALL" : "VEG"))}
                    className={`px-2.5 py-1.5 rounded-xl text-[10px] font-black border whitespace-nowrap ${dietFilter === "VEG" ? "bg-emerald-600 text-white border-emerald-600" : "bg-zinc-100 border-zinc-300 text-emerald-700"}`}
                  >
                    ● VEG
                  </button>
                  <button
                    onClick={() => setDietFilter((v) => (v === "NON_VEG" ? "ALL" : "NON_VEG"))}
                    className={`px-2.5 py-1.5 rounded-xl text-[10px] font-black border whitespace-nowrap ${dietFilter === "NON_VEG" ? "bg-rose-600 text-white border-rose-600" : "bg-zinc-100 border-zinc-300 text-rose-700"}`}
                  >
                    ▲ NON-VEG
                  </button>
                </div>
              </div>
            </div>
            {/* Compact Veg / Non-Veg pills on mobile only */}
            <div className="flex sm:hidden items-center justify-center gap-1.5">
              <button
                onClick={() => setDietFilter((v) => (v === "VEG" ? "ALL" : "VEG"))}
                className={`px-2.5 py-0.5 rounded-full text-[9px] font-black border whitespace-nowrap ${dietFilter === "VEG" ? "bg-emerald-600 text-white border-emerald-600" : "bg-white border-zinc-300 text-emerald-700 shadow-sm"}`}
              >
                ● VEG
              </button>
              <button
                onClick={() => setDietFilter((v) => (v === "NON_VEG" ? "ALL" : "NON_VEG"))}
                className={`px-2.5 py-0.5 rounded-full text-[9px] font-black border whitespace-nowrap ${dietFilter === "NON_VEG" ? "bg-rose-600 text-white border-rose-600" : "bg-white border-zinc-300 text-rose-700 shadow-sm"}`}
              >
                ▲ NON-VEG
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* MAIN CONTENT (Alternating White & Soft Grey Sections) */}
      <main className="max-w-7xl mx-auto w-full px-3 sm:px-6 py-4 sm:py-9 space-y-5 sm:space-y-12 flex-1">
        {(healthState !== "CHECKING" && healthState !== "OK") || homeError ? (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 px-5 py-3 text-xs font-bold text-amber-900 flex flex-wrap items-center justify-between gap-2">
            <span>
              {healthState === "DB_OFF"
                ? typeof window !== "undefined" && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1"
                  ? "Server waking up (free tier takes ~20–40s) — auto-retrying..."
                  : `Database waking up or offline — auto-retrying...${homeError ? ` (${homeError})` : ""}`
                : healthState === "API_OFF"
                  ? "Backend API (port 5000) is starting or offline — auto-retrying..."
                  : `Backend connected, lekin catalog error aaya: ${homeError}`}
            </span>
            <button onClick={loadHome} className="px-3 py-1.5 rounded-xl bg-[#18181B] text-[#FACC15] text-[11px] font-black">
              Retry Now ↻
            </button>
          </div>
        ) : null}

        {/* FOOD IN 15 MINS Quick Section (Top Rated tab removed — normal list & search sort by rating desc) */}
        {highlightPool.length > 0 && (
          <section className="space-y-2.5 sm:space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FACC15] text-[#18181B] text-[11px] sm:text-xs font-black shadow-sm">
                ⚡ FOOD IN 15 MINS
              </div>
              {strictFast15.length === 0 && (
                <p className="text-[10px] sm:text-xs text-zinc-500 font-semibold">
                  Showing fastest available kitchens nearby right now
                </p>
              )}
            </div>
            <div className="flex overflow-x-auto no-scrollbar gap-2.5 pb-1 sm:grid sm:grid-cols-3 lg:grid-cols-4 sm:gap-5 sm:overflow-visible">
              {fast15Venues.map(renderCard)}
            </div>
          </section>
        )}

        {/* STICKY EXPLORE BY CRAVING (stays pinned on top while scrolling!) */}
        {displayCategories.length > 0 && (
          <section className="sticky top-0 z-20 -mx-3 sm:-mx-6 px-3 sm:px-6 py-2.5 sm:py-3.5 bg-zinc-100/95 backdrop-blur-md border-b border-zinc-200/90 shadow-sm space-y-2 sm:space-y-3 safe-pt">
            <div className="flex justify-between items-center">
              <h2 className="text-xs sm:text-xl font-black text-[#18181B]">Explore by craving</h2>
              {selectedCuisine && <button onClick={() => setSelectedCuisine("")} className="text-[10px] sm:text-xs font-bold underline text-zinc-600">Clear</button>}
            </div>
            <div className="flex gap-2.5 sm:gap-5 overflow-x-auto no-scrollbar pb-0.5">
              {displayCategories.map((c) => {
                const active = selectedCuisine === c.name;
                const showPhoto = Boolean(c.imageUrl && !failedCravingImgs[c.id]);
                return (
                  <button key={c.id} onClick={() => setSelectedCuisine(active ? "" : c.name)} className="flex flex-col items-center gap-1 shrink-0 w-14 sm:w-20 group">
                    <div
                      className={`h-12 w-12 sm:h-16 sm:w-16 rounded-2xl overflow-hidden flex items-center justify-center text-2xl sm:text-4xl border-2 transition shadow-sm ${
                        active
                          ? "bg-[#FACC15] border-[#18181B] shadow-md scale-105 ring-2 ring-[#FACC15]"
                          : "bg-white border-zinc-200 group-hover:bg-yellow-100 group-hover:border-[#FACC15]"
                      }`}
                    >
                      {showPhoto ? (
                        <img
                          src={c.imageUrl}
                          alt={c.name}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={() => setFailedCravingImgs((prev) => ({ ...prev, [c.id]: true }))}
                          className="h-full w-full object-cover group-hover:scale-110 transition duration-300"
                        />
                      ) : (
                        <span>{c.emoji}</span>
                      )}
                    </div>
                    <span className={`text-[9px] sm:text-xs font-extrabold truncate w-full text-center ${active ? "text-[#18181B]" : "text-zinc-700"}`}>
                      {c.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* SECTION A: RESTAURANTS, CAFES & HOTELS */}
        <section ref={diningRef} className="space-y-3 sm:space-y-5 bg-white border border-zinc-200 rounded-2xl sm:rounded-3xl p-3.5 sm:p-7 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
            <div>
              <h2 className="text-sm sm:text-2xl font-black">Restaurants, Cafes &amp; Hotels</h2>
              <p className="text-[10px] sm:text-xs text-zinc-500">Top dining spots delivering straight to your door</p>
            </div>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              {(["ALL", "RESTAURANT", "CAFE", "HOTEL"] as const).map((f) => (
                <button key={f} onClick={() => setDiningSubFilter(f)} className={`px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-full text-[10px] sm:text-xs font-bold border min-h-[28px] sm:min-h-[36px] shrink-0 ${diningSubFilter === f ? "bg-[#18181B] text-[#FACC15] border-[#18181B]" : "bg-zinc-100 border-zinc-300 text-zinc-700"}`}>
                  {f === "ALL" ? "All" : f === "RESTAURANT" ? "Restaurants" : f === "CAFE" ? "Cafes" : "Hotels"}
                </button>
              ))}
            </div>
          </div>
          {loadingHome ? (
            <div className="py-8 text-center text-xs sm:text-sm text-zinc-500">Loading...</div>
          ) : diningVenues.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 p-6 text-center text-xs sm:text-sm text-zinc-500">No venues matched.</div>
          ) : (
            <div className="flex overflow-x-auto no-scrollbar gap-2.5 pb-1 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-6 sm:overflow-visible">{diningVenues.map(renderCard)}</div>
          )}
        </section>

        {/* SECTION B: TIFFIN SERVICE, MESS & CLOUD KITCHEN */}
        <section ref={tiffinRef} className="space-y-3 sm:space-y-5 bg-zinc-100 border border-zinc-200 rounded-2xl sm:rounded-3xl p-3.5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
            <div>
              <h2 className="text-sm sm:text-2xl font-black">Tiffin Service, Mess &amp; Cloud Kitchen</h2>
              <p className="text-[10px] sm:text-xs text-zinc-600">Single meals plus <strong>Monthly &amp; Yearly Subscriptions</strong></p>
            </div>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              {(["ALL", "TIFFIN", "MESS", "CLOUD_KITCHEN"] as const).map((f) => (
                <button key={f} onClick={() => setSubsSubFilter(f)} className={`px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-full text-[10px] sm:text-xs font-bold border min-h-[28px] sm:min-h-[36px] shrink-0 ${subsSubFilter === f ? "bg-[#FACC15] text-[#18181B] border-[#18181B]" : "bg-white border-zinc-300 text-zinc-700"}`}>
                  {f === "ALL" ? "All" : f === "TIFFIN" ? "Tiffin" : f === "MESS" ? "Mess" : "Cloud"}
                </button>
              ))}
            </div>
          </div>

          {subVenues.length > 0 && (
            <div className="flex overflow-x-auto no-scrollbar gap-2.5 pb-1 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-6 sm:overflow-visible">{subVenues.map(renderCard)}</div>
          )}

          {/* Mode Toggle: Daily Thalis & Meals vs Monthly/Yearly Subscriptions */}
          <div className="flex flex-wrap gap-2 pt-1">
            {(
              [
                { key: "BOTH", label: "All (Daily Thalis + Plans)" },
                { key: "DAILY", label: "🍛 Daily Thalis & Meals" },
                { key: "PLANS", label: "📅 Monthly & Yearly Subscriptions" },
              ] as const
            ).map((m) => (
              <button
                key={m.key}
                onClick={() => setSubsViewMode(m.key)}
                className={`px-4 py-2 rounded-full text-xs font-extrabold border transition ${
                  subsViewMode === m.key
                    ? "bg-[#18181B] text-[#FACC15] border-[#18181B]"
                    : "bg-white text-zinc-700 border-zinc-300 hover:border-[#FACC15]"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Daily Thalis & One-Time Meals Grid */}
          {(subsViewMode === "BOTH" || subsViewMode === "DAILY") && (
            <div className="bg-white border border-zinc-200 rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 space-y-3 sm:space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-black text-xs sm:text-base text-[#18181B]">🍛 Today&apos;s Daily Thalis, Tiffins &amp; Bowls</h3>
                  <p className="text-[10px] sm:text-[11px] text-zinc-500">Order a single fresh meal today — no subscription required</p>
                </div>
              </div>
              <div className="flex overflow-x-auto no-scrollbar gap-2.5 pb-1 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-4 sm:overflow-visible">
                {subVenues
                  .flatMap((v) =>
                    (v.menuItems || []).map((item: any) => ({
                      ...item,
                      venueName: v.name,
                      venueArea: v.area,
                      venueId: v.id,
                    })),
                  )
                  .map((item: any) => (
                    <div
                      key={item.id}
                      className="w-[155px] shrink-0 sm:w-auto sm:shrink border border-zinc-200 bg-zinc-50 rounded-2xl p-2.5 sm:p-4 flex flex-col justify-between gap-2 hover:border-[#FACC15] transition min-w-0"
                    >
                      <div className="space-y-0.5 sm:space-y-1">
                        <div className="flex items-center justify-between gap-1 text-[8px] sm:text-[10px] font-black">
                          <span className={item.isVeg ? "text-emerald-700 shrink-0" : "text-rose-700 shrink-0"}>
                            {item.isVeg ? "● VEG" : "▲ NON-VEG"}
                          </span>
                          <span className="text-zinc-500 truncate">{item.venueName}</span>
                        </div>
                        <div className="font-black text-[11px] sm:text-sm text-[#18181B] leading-snug truncate">{item.name}</div>
                        <p className="text-[9px] sm:text-[11px] text-zinc-500 line-clamp-2">{item.description}</p>
                      </div>
                      <div className="flex items-center justify-between gap-1 pt-1.5 border-t border-zinc-200">
                        <span className="text-xs sm:text-base font-black text-[#18181B]">₹{item.discountPrice ?? item.price}</span>
                        <button
                          onClick={() => addToCart(item.id)}
                          className="px-2 sm:px-4 py-1 sm:py-1.5 rounded-lg sm:rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#18181B] text-[9px] sm:text-xs font-black shrink-0"
                        >
                          ADD +
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Monthly & Yearly Plans */}
          {(subsViewMode === "BOTH" || subsViewMode === "PLANS") && (
          <div className="bg-[#18181B] text-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 space-y-3 sm:space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-black text-xs sm:text-base text-[#FACC15]">Monthly &amp; Yearly Meal Plans</h3>
              <div className="flex gap-1 text-[10px] sm:text-xs font-bold">
                {(["ALL", "MONTHLY", "YEARLY"] as const).map((d) => (
                  <button key={d} onClick={() => setPlanDurationFilter(d)} className={`px-2.5 sm:px-3 py-1 rounded-full ${planDurationFilter === d ? "bg-[#FACC15] text-[#18181B]" : "bg-zinc-800 text-zinc-300"}`}>{d}</button>
                ))}
              </div>
            </div>
            <div className="flex overflow-x-auto no-scrollbar gap-2.5 pb-1 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-4 sm:overflow-visible">
              {subVenues
                .flatMap((v) => (v.mealPlans || []).map((p: any) => ({ ...p, venueName: v.name })))
                .filter((p: any) => planDurationFilter === "ALL" || p.duration === planDurationFilter)
                .map((p: any) => (
                  <div key={p.id} className="w-[155px] shrink-0 sm:w-auto sm:shrink bg-zinc-800/90 border border-zinc-700 rounded-2xl p-2.5 sm:p-4 flex flex-col justify-between gap-2 min-w-0">
                    <div>
                      <span className={`px-1.5 sm:px-2 py-0.5 rounded text-[8px] sm:text-[10px] font-black ${p.duration === "YEARLY" ? "bg-[#FACC15] text-[#18181B]" : "bg-zinc-700 text-white"}`}>
                        {p.duration} • {p.mealSlot}
                      </span>
                      <div className="font-black text-[11px] sm:text-sm mt-1.5 leading-snug truncate">{p.name}</div>
                      <div className="text-[9px] sm:text-[11px] text-zinc-400 truncate">{p.venueName} • {p.totalMeals} meals</div>
                      <div className="text-sm sm:text-xl font-black text-[#FACC15] mt-1">₹{p.price}</div>
                    </div>
                    <button onClick={() => subscribePlan(p)} className="w-full py-1.5 sm:py-2.5 rounded-lg sm:rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#18181B] text-[9px] sm:text-xs font-black min-h-[32px] sm:min-h-[42px]">
                      Subscribe →
                    </button>
                  </div>
                ))}
            </div>
          </div>
          )}
        </section>

        {/* SECTION C: DINEOUT (Discover best restaurants on Dineout) */}
        <section ref={dineoutRef} className="space-y-3 sm:space-y-5 bg-white border border-zinc-200 rounded-2xl sm:rounded-3xl p-3.5 sm:p-7 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-2xl font-black">Discover best restaurants on Dineout</h2>
              <p className="text-[10px] sm:text-xs text-zinc-500">Handpicked dining favourites near you</p>
            </div>
          </div>
          <div className="flex overflow-x-auto no-scrollbar gap-2.5 pb-1 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-4 sm:overflow-visible">
            {diningVenues.map((v) => {
              const vis = venueVisual(v.venueType, v.cuisines);
              return (
                <div key={v.id} className="w-[155px] shrink-0 sm:w-auto sm:shrink rounded-2xl border border-zinc-200 bg-zinc-50 p-2.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 min-w-0">
                  <div className="min-w-0">
                    <div className="text-[8px] sm:text-[10px] font-bold text-zinc-500 uppercase truncate">{vis.label} • {v.area}</div>
                    <div className="font-black text-[11px] sm:text-sm truncate">{v.name}</div>
                    <div className="text-[9px] sm:text-[11px] text-zinc-500">₹{v.costForTwo} for two</div>
                  </div>
                  <button
                    onClick={() => { setDineoutVenue(v); setBookName(user?.name || ""); }}
                    className="w-full sm:w-auto px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl bg-[#18181B] text-[#FACC15] text-[9px] sm:text-xs font-black shrink-0 min-h-[30px] sm:min-h-[40px]"
                  >
                    Book Table
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* SECTION D: DEDICATED REORDER PAST MEALS (Bottom Section with Visual Order Cards!) */}
        <section ref={reorderRef} className="space-y-3 sm:space-y-5 bg-white border border-zinc-200 rounded-2xl sm:rounded-3xl p-3.5 sm:p-7 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-2xl font-black text-[#18181B]">🔁 Reorder Past Meals</h2>
              <p className="text-[10px] sm:text-xs text-zinc-500">Quickly re-order your favourite past dishes in 1 tap</p>
            </div>
            {token && orders.length > 0 && (
              <button onClick={() => setShowOrders(true)} className="text-[11px] sm:text-xs font-black underline text-[#18181B]">
                View All ({orders.length})
              </button>
            )}
          </div>

          {!token ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 p-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
              <div>
                <div className="font-black text-sm text-[#18181B]">Sign in to see your past orders</div>
                <div className="text-xs text-zinc-500">Your previously ordered meals will appear right here for 1-tap reorder.</div>
              </div>
              <button onClick={() => setShowAuth(true)} className="px-5 py-2.5 rounded-xl bg-[#18181B] text-[#FACC15] text-xs font-black shrink-0">
                Sign in →
              </button>
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 p-6 text-center text-xs text-zinc-500">
              No past orders yet — place your first order and it will appear right here to reorder anytime!
            </div>
          ) : (
            <div className="flex overflow-x-auto no-scrollbar gap-3 pb-1 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-4 sm:overflow-visible">
              {orders.slice(0, 8).map((o) => {
                const itemsSummary = (o.items || [])
                  .map((it: any) => `${it.quantity}× ${it.nameSnapshot || it.itemName || "Item"}`)
                  .join(", ");
                const firstImg = o.restaurant?.imageUrl || "";
                const lower = `${itemsSummary} ${o.restaurant?.name || ""}`.toLowerCase();
                const dishEmoji = lower.includes("pizza")
                  ? "🍕"
                  : lower.includes("biryani")
                    ? "🍚"
                    : lower.includes("burger")
                      ? "🍔"
                      : lower.includes("coffee")
                        ? "☕"
                        : lower.includes("thali") || lower.includes("tiffin")
                          ? "🍱"
                          : lower.includes("cake")
                            ? "🍰"
                            : "🍛";
                return (
                  <div
                    key={o.id}
                    className="w-[240px] shrink-0 sm:w-auto sm:shrink rounded-2xl border border-zinc-200 bg-zinc-50 overflow-hidden flex flex-col justify-between shadow-sm hover:border-[#FACC15] transition"
                  >
                    <div className="h-28 bg-gradient-to-br from-yellow-100 via-zinc-100 to-amber-100 relative flex items-center justify-center overflow-hidden">
                      {firstImg ? (
                        <img src={firstImg} alt={o.restaurant?.name} className="h-full w-full object-cover" />
                      ) : (
                        <span className="text-5xl">{dishEmoji}</span>
                      )}
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#18181B]/90 text-[#FACC15] text-[9px] font-black">
                        {o.status}
                      </span>
                      <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-white/95 text-[#18181B] text-[10px] font-black shadow">
                        ₹{o.totalAmount}
                      </span>
                    </div>
                    <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                      <div className="space-y-0.5">
                        <div className="font-black text-sm text-[#18181B] truncate">{o.restaurant?.name}</div>
                        <div className="text-[11px] text-zinc-600 line-clamp-2">{itemsSummary || `Order #${o.orderNumber}`}</div>
                        <div className="text-[10px] text-zinc-400 font-semibold">
                          #{o.orderNumber} • {o.createdAt ? new Date(o.createdAt).toLocaleDateString() : ""}
                        </div>
                      </div>
                      <div className="flex gap-2 pt-1">
                        <button
                          onClick={() => handleReorder(o.id)}
                          className="flex-1 py-2 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#18181B] text-xs font-black"
                        >
                          🔁 Reorder
                        </button>
                        <button
                          onClick={() => setTrackingOrderId(o.id)}
                          className="px-3 py-2 rounded-xl bg-[#18181B] text-[#FACC15] text-xs font-black shrink-0"
                          title="Track order live"
                        >
                          📍
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[#18181B] text-zinc-300 mt-10">
        <div className="max-w-7xl mx-auto px-5 py-8 sm:py-10 grid grid-cols-2 sm:grid-cols-3 gap-6 sm:gap-8 text-xs">
          <div className="col-span-2 sm:col-span-1">
            <DineFastLogo dark size={38} subtitle="Food at Your Doorstep" />
            <p className="mt-3 text-zinc-400">Restaurants • Cafes • Hotels • Dineout • Mess • Tiffin • Cloud Kitchens.</p>
          </div>
          <div className="space-y-2">
            <div className="font-bold text-white text-sm mb-2">Cities We Serve</div>
            <div className="flex flex-wrap gap-1.5">
              {(cities.length > 0 ? cities.map((c) => c.name) : fallbackCities).map((cityName: string) => (
                <button
                  key={cityName}
                  onClick={() => {
                    handleSelectLocation({ title: cityName, subtitle: `${cityName}, India`, area: "ALL" });
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-[#FACC15] hover:text-[#18181B] text-zinc-300 text-[11px] font-bold transition"
                >
                  {cityName}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1">
            <div className="font-bold text-white text-sm mb-2">Dashboards</div>
            <div><a href="http://localhost:5173" target="_blank" rel="noreferrer" className="hover:text-[#FACC15]">Restaurant Partner Panel (5173)</a></div>
            <div><a href="http://localhost:5174" target="_blank" rel="noreferrer" className="hover:text-[#FACC15]">Super Admin &amp; Reports (5174)</a></div>
            <div><a href="http://localhost:5000/api-docs" target="_blank" rel="noreferrer" className="hover:text-[#FACC15]">Swagger API Docs (5000)</a></div>
          </div>
        </div>
      </footer>

      {/* Floating Mini Cart Bar above Bottom Nav (mobile, only when items in cart) */}
      {cartCount > 0 && !showCart && !showReorder && !showProfile && !showLocationPicker && (
        <div className="md:hidden fixed bottom-[70px] inset-x-3 z-30">
          <button
            onClick={() => setShowCart(true)}
            className="w-full rounded-2xl bg-[#18181B] text-white px-4 py-2.5 shadow-2xl border border-[#FACC15]/40 flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="h-7 w-7 rounded-xl bg-[#FACC15] text-[#18181B] font-black text-xs flex items-center justify-center shrink-0">
                {cartCount}
              </span>
              <div className="text-left leading-tight min-w-0">
                <div className="text-xs font-black text-[#FACC15] truncate">
                  {cartCount} {cartCount === 1 ? "item" : "items"} • ₹{pricing?.totalAmount ?? 0}
                </div>
                <div className="text-[10px] text-zinc-300 truncate">Tap to view cart &amp; checkout</div>
              </div>
            </div>
            <span className="text-xs font-black text-[#FACC15] shrink-0">View Cart →</span>
          </button>
        </div>
      )}

      {/* iOS / Android Mobile Bottom Navigation (Swiggy-style with dedicated Reorder tab on right) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-zinc-200 px-1 pt-1.5 safe-pb grid grid-cols-5 text-[10px] font-bold text-zinc-500 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
        <button
          onClick={() => {
            setBottomTab("HOME");
            setShowReorder(false);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className={`relative flex flex-col items-center gap-0.5 py-1 transition ${bottomTab === "HOME" && !showReorder ? "text-[#18181B] font-black" : ""}`}
        >
          {bottomTab === "HOME" && !showReorder && <span className="absolute -top-1.5 h-1 w-8 rounded-full bg-[#FACC15]" />}
          <span className="text-lg leading-none">🏠</span>
          <span>Food</span>
        </button>
        <button
          onClick={() => {
            setBottomTab("DINEOUT");
            setShowReorder(false);
            dineoutRef.current?.scrollIntoView({ behavior: "smooth" });
          }}
          className={`relative flex flex-col items-center gap-0.5 py-1 transition ${bottomTab === "DINEOUT" && !showReorder ? "text-[#18181B] font-black" : ""}`}
        >
          {bottomTab === "DINEOUT" && !showReorder && <span className="absolute -top-1.5 h-1 w-8 rounded-full bg-[#FACC15]" />}
          <span className="text-lg leading-none">🍽️</span>
          <span>Dineout</span>
        </button>
        <button
          onClick={() => {
            setBottomTab("MESS");
            setShowReorder(false);
            tiffinRef.current?.scrollIntoView({ behavior: "smooth" });
          }}
          className={`relative flex flex-col items-center gap-0.5 py-1 transition ${bottomTab === "MESS" && !showReorder ? "text-[#18181B] font-black" : ""}`}
        >
          {bottomTab === "MESS" && !showReorder && <span className="absolute -top-1.5 h-1 w-8 rounded-full bg-[#FACC15]" />}
          <span className="text-lg leading-none">🍱</span>
          <span>Mess</span>
        </button>
        <button
          onClick={() => {
            setBottomTab("ORDERS");
            setShowReorder(false);
            if (token) setShowOrders(true);
            else setShowAuth(true);
          }}
          className={`relative flex flex-col items-center gap-0.5 py-1 transition ${bottomTab === "ORDERS" && !showReorder ? "text-[#18181B] font-black" : ""}`}
        >
          {bottomTab === "ORDERS" && !showReorder && <span className="absolute -top-1.5 h-1 w-8 rounded-full bg-[#FACC15]" />}
          <span className="text-lg leading-none">📦</span>
          <span>Orders</span>
        </button>
        <button
          onClick={() => {
            setBottomTab("REORDER");
            setShowReorder(true);
          }}
          className={`relative flex flex-col items-center gap-0.5 py-1 transition ${showReorder || bottomTab === "REORDER" ? "text-[#18181B] font-black" : ""}`}
        >
          {(showReorder || bottomTab === "REORDER") && <span className="absolute -top-1.5 h-1 w-8 rounded-full bg-[#FACC15]" />}
          <span className="text-lg leading-none">🔁</span>
          <span>Reorder</span>
        </button>
      </nav>

      {/* DINEOUT TABLE BOOKING MODAL */}
      {dineoutVenue && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="font-black text-lg">Reserve Table</h2>
              <button onClick={() => setDineoutVenue(null)} className="text-xs font-bold">✕</button>
            </div>
            <div className="bg-zinc-100 rounded-2xl p-3 text-xs">
              <div className="font-black text-sm">{dineoutVenue.name}</div>
              <div className="text-zinc-500">{dineoutVenue.area} • {dineoutVenue.venueType}</div>
            </div>
            <input value={bookName} onChange={(e) => setBookName(e.target.value)} placeholder="Your name" className="w-full border border-zinc-300 rounded-xl px-3 py-2.5 text-sm" />
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="font-bold">Guests
                <select value={bookGuests} onChange={(e) => setBookGuests(e.target.value)} className="mt-1 w-full border rounded-xl px-3 py-2">
                  {[2, 3, 4, 6, 8].map((n) => <option key={n} value={n}>{n} Guests</option>)}
                </select>
              </label>
              <label className="font-bold">Time
                <input type="time" value={bookTime} onChange={(e) => setBookTime(e.target.value)} className="mt-1 w-full border rounded-xl px-3 py-2" />
              </label>
            </div>
            <button
              onClick={() => {
                showToast(`Table request saved (preview) for ${bookGuests} guests at ${dineoutVenue.name}, ${bookTime}!`);
                setDineoutVenue(null);
              }}
              className="w-full py-3 rounded-xl bg-[#FACC15] text-[#18181B] font-black text-sm"
            >
              Confirm Table Request
            </button>
            <p className="text-[10px] text-center text-zinc-400">Preview reservation — restaurant phone confirmation applies before live launch.</p>
          </div>
        </div>
      )}

      {/* AI FOOD ASSISTANT WITH VOICE DRAWER */}
      {showAI && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-lg font-black">AI Food Assistant</h2>
                <p className="text-[11px] text-zinc-500">Speak or choose budget &amp; preferences for real menu picks</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (aiVoiceReply) stopAiVoice();
                    setAiVoiceReply((v) => !v);
                  }}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${aiVoiceReply ? "bg-[#FACC15] border-[#18181B] text-[#18181B]" : "bg-zinc-100 border-zinc-300 text-zinc-500"}`}
                  title={aiVoiceReply ? "Mute AI voice" : "Unmute AI voice"}
                >
                  {aiVoiceReply ? "🔊 Voice On" : "🔇 Muted"}
                </button>
                <button onClick={() => { stopAiVoice(); setListening(false); setShowAI(false); }} className="px-3 py-1 rounded-lg border text-xs font-bold">✕</button>
              </div>
            </div>

            {/* VOICE INPUT BAR */}
            <div className="bg-[#18181B] text-white rounded-2xl p-4 flex items-center justify-between gap-3">
              <div className="text-xs min-w-0 space-y-0.5">
                <div className="font-black text-[#FACC15]">
                  {aiSpeaking ? "🔊 AI Speaking..." : listening ? "🎙️ Listening..." : "Try Voice Assistant"}
                </div>
                <div className="text-zinc-300">
                  {aiSpeaking
                    ? aiGreeting
                    : voiceTranscript
                      ? `You said: "${voiceTranscript}"`
                      : aiGreeting || 'Tap mic — I will greet you & ask what you want to eat!'}
                </div>
              </div>
              <button
                onClick={startVoiceAssistant}
                className={`h-12 w-12 rounded-full flex items-center justify-center text-xl shrink-0 transition ${
                  aiSpeaking
                    ? "bg-emerald-500 animate-pulse text-white"
                    : listening
                      ? "bg-rose-600 animate-pulse text-white"
                      : "bg-[#FACC15] text-[#18181B]"
                }`}
                title="Speak to AI Food Assistant"
              >
                {aiSpeaking ? "🔊" : "🎤"}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <label className="font-bold">Budget (₹)
                <select value={aiBudget} onChange={(e) => setAiBudget(e.target.value)} className="mt-1 w-full border rounded-xl px-2 py-2 bg-zinc-50">
                  <option value="100">Under ₹100</option>
                  <option value="180">Under ₹180</option>
                  <option value="250">Under ₹250</option>
                  <option value="400">Under ₹400</option>
                </select>
              </label>
              <label className="font-bold">Diet
                <select value={aiDiet} onChange={(e) => setAiDiet(e.target.value as any)} className="mt-1 w-full border rounded-xl px-2 py-2 bg-zinc-50">
                  <option value="VEG">Veg Only</option>
                  <option value="NON_VEG">Non-Veg</option>
                  <option value="ANY">Any</option>
                </select>
              </label>
              <label className="font-bold">Category
                <select value={aiGroup} onChange={(e) => setAiGroup(e.target.value as any)} className="mt-1 w-full border rounded-xl px-2 py-2 bg-zinc-50">
                  <option value="ALL">Everything</option>
                  <option value="DINING">Restaurants/Cafes/Hotels</option>
                  <option value="TIFFIN_MESS_CLOUD">Tiffin/Mess/Cloud</option>
                </select>
              </label>
              <label className="font-bold">Craving
                <input value={aiMood} onChange={(e) => setAiMood(e.target.value)} placeholder="coffee, biryani" className="mt-1 w-full border rounded-xl px-2 py-2" />
              </label>
            </div>
            <button onClick={() => runAiAssistant()} disabled={aiLoading} className="w-full py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#18181B] font-black text-xs min-h-[42px]">
              {aiLoading ? "Finding best dishes..." : "Suggest Best Food for Me →"}
            </button>
            {aiResult && (
              <div className="space-y-2.5">
                <div className="bg-yellow-50 border border-yellow-300 rounded-xl px-3.5 py-2 text-xs font-bold">{aiResult.summary}</div>
                {aiResult.suggestions.map((s) => (
                  <div key={s.id} className="border border-zinc-200 rounded-2xl p-3.5 flex justify-between items-center gap-3 text-xs">
                    <div>
                      <div className="font-black text-sm">{s.name} — ₹{s.price}</div>
                      <div className="text-zinc-500">{s.restaurant.name} ({s.restaurant.area}) • {s.reason}</div>
                    </div>
                    <button onClick={() => { addToCart(s.id); setShowAI(false); }} className="px-4 py-2 rounded-xl bg-[#18181B] text-[#FACC15] font-black shrink-0">ADD</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Restaurant / Venue Detail Modal */}
      {selectedRest && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-5">
            <div className="flex justify-between items-start gap-3">
              <div>
                <h2 className="text-2xl font-black">{selectedRest.name}</h2>
                <p className="text-xs text-zinc-500">{selectedRest.venueType} • {selectedRest.area} • {selectedRest.prepTimeMins} min</p>
              </div>
              <button onClick={() => setSelectedRest(null)} className="px-3 py-1.5 rounded-xl border text-xs font-bold">✕</button>
            </div>
            {(selectedRest.mealPlans || []).length > 0 && (
              <div className="grid sm:grid-cols-2 gap-3">
                {selectedRest.mealPlans.map((p: any) => (
                  <div key={p.id} className="bg-zinc-100 border border-zinc-300 rounded-2xl p-4 space-y-2">
                    <div className="text-[10px] font-black">{p.duration} • {p.mealSlot}</div>
                    <div className="font-black text-sm">{p.name}</div>
                    <div className="text-lg font-black">₹{p.price} <span className="text-xs font-medium text-zinc-500">({p.totalMeals} meals)</span></div>
                    <button onClick={() => subscribePlan(p)} className="w-full py-2 rounded-xl bg-[#18181B] text-[#FACC15] text-xs font-black">Subscribe</button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {(["ALL", "VEG", "NON_VEG"] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setMenuDietFilter(d)}
                  className={`px-3 py-1 rounded-full text-xs font-bold border ${
                    menuDietFilter === d
                      ? d === "VEG"
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : d === "NON_VEG"
                          ? "bg-rose-600 text-white border-rose-600"
                          : "bg-[#18181B] text-[#FACC15] border-[#18181B]"
                      : "border-zinc-300 text-zinc-700"
                  }`}
                >
                  {d === "ALL" ? "All (Veg & Non-Veg)" : d === "VEG" ? "● Veg Only" : "▲ Non-Veg Only"}
                </button>
              ))}
            </div>
            {(selectedRest.menuCategories || []).map((cat: any) => (
              <div key={cat.id} className="space-y-2.5">
                <h3 className="font-black text-base border-b pb-1">{cat.name}</h3>
                {(cat.items || [])
                  .filter((i: any) => menuDietFilter === "ALL" || (menuDietFilter === "VEG" ? i.isVeg : !i.isVeg))
                  .map((item: any) => (
                  <div key={item.id} className="flex justify-between items-center gap-3 pb-3 border-b border-zinc-100">
                    <div>
                      <div className="text-[10px] font-black mb-0.5">
                        {item.isVeg ? (
                          <span className="text-emerald-700">● VEG</span>
                        ) : (
                          <span className="text-rose-700">▲ NON-VEG</span>
                        )}
                      </div>
                      <div className="font-extrabold text-sm">{item.name}</div>
                      <div className="font-bold text-sm">₹{item.discountPrice || item.price}</div>
                      <p className="text-xs text-zinc-500">{item.description}</p>
                    </div>
                    <button onClick={() => ((item.variants?.length || item.addons?.length) ? (setCustomItem(item), setSelVariant(item.variants?.[0]?.id || ""), setSelAddons([])) : addToCart(item.id))} className="px-5 py-2 rounded-xl bg-[#FACC15] text-[#18181B] font-black text-xs shrink-0">ADD</button>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Customization Modal */}
      {customItem && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4">
            <div className="flex justify-between"><h3 className="font-black">{customItem.name}</h3><button onClick={() => setCustomItem(null)}>✕</button></div>
            {(customItem.variants || []).map((v: any) => (
              <label key={v.id} className="flex justify-between text-xs border rounded-xl px-3 py-2">
                <span><input type="radio" checked={selVariant === v.id} onChange={() => setSelVariant(v.id)} className="mr-2" />{v.name}</span><span>+₹{v.priceDelta}</span>
              </label>
            ))}
            {(customItem.addons || []).map((a: any) => (
              <label key={a.id} className="flex justify-between text-xs border rounded-xl px-3 py-2">
                <span><input type="checkbox" checked={selAddons.includes(a.id)} onChange={(e) => setSelAddons((p) => (e.target.checked ? [...p, a.id] : p.filter((x) => x !== a.id)))} className="mr-2" />{a.name}</span><span>+₹{a.price}</span>
              </label>
            ))}
            <button onClick={() => addToCart(customItem.id, { variantId: selVariant, addonIds: selAddons, notes: itemNote })} className="w-full py-3 rounded-xl bg-[#FACC15] text-[#18181B] font-black text-sm">Add to Cart</button>
          </div>
        </div>
      )}

      {/* Auth Modal */}
      {showAuth && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4">
            <div className="flex justify-between"><h2 className="font-black text-lg">Sign in — DINE FAST</h2><button onClick={() => setShowAuth(false)}>✕</button></div>
            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              <button onClick={() => setAuthMode("OTP")} className={`py-2 rounded-xl border ${authMode === "OTP" ? "bg-[#FACC15] text-[#18181B]" : ""}`}>Mobile OTP</button>
              <button onClick={() => setAuthMode("PASSWORD")} className={`py-2 rounded-xl border ${authMode === "PASSWORD" ? "bg-[#FACC15] text-[#18181B]" : ""}`}>Email Login</button>
            </div>
            {authErr && <div className="bg-rose-50 text-rose-700 text-xs rounded-xl p-2">{authErr}</div>}
            {authMode === "OTP" ? (
              <form onSubmit={handleVerifyOtp} className="space-y-3">
                <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-sm" />
                {!otpSent ? <button type="button" onClick={handleSendOtp} className="w-full py-2.5 rounded-xl bg-[#FACC15] font-black text-sm">Send OTP</button> : (
                  <>
                    {sandboxOtp && <div className="text-xs font-bold bg-yellow-100 rounded-xl p-2">Dev OTP: {sandboxOtp}</div>}
                    <input
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      placeholder="Your Name (for first-time sign in)"
                      className="w-full border rounded-xl px-3 py-2 text-sm"
                    />
                    <input value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="4-Digit OTP" className="w-full border rounded-xl px-3 py-2 text-sm font-mono tracking-widest" />
                    <button className="w-full py-2.5 rounded-xl bg-[#18181B] text-[#FACC15] font-black text-sm">Verify &amp; Login</button>
                  </>
                )}
              </form>
            ) : (
              <form onSubmit={handlePasswordLogin} className="space-y-3">
                <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" className="w-full border rounded-xl px-3 py-2 text-sm" />
                <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" className="w-full border rounded-xl px-3 py-2 text-sm" />
                <button className="w-full py-2.5 rounded-xl bg-[#18181B] text-[#FACC15] font-black text-sm">Sign In</button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Cart Drawer */}
      {showCart && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex justify-between"><h2 className="text-lg font-black">Cart &amp; Checkout</h2><button onClick={() => setShowCart(false)}>✕</button></div>
            {!cart || (cart.items || []).length === 0 ? <p className="text-sm text-zinc-500 py-8 text-center">Cart is empty.</p> : (
              <>
                {cart.items.map((ci: any) => (
                  <div key={ci.id} className="flex justify-between text-xs border-b pb-2">
                    <span className="font-bold">{ci.menuItem?.name}</span>
                    <div className="flex gap-2 items-center">
                      <button onClick={() => updateCartQty(ci.id, ci.quantity - 1)} className="h-6 w-6 border rounded">-</button>
                      <span>{ci.quantity}</span>
                      <button onClick={() => updateCartQty(ci.id, ci.quantity + 1)} className="h-6 w-6 border rounded">+</button>
                    </div>
                  </div>
                ))}
                <div className="flex gap-2">
                  <input value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())} placeholder="Coupon (DINE50)" className="flex-1 border rounded-xl px-3 py-2 text-xs uppercase font-bold" />
                  <button onClick={() => applyCoupon()} className="px-4 py-2 rounded-xl bg-[#18181B] text-[#FACC15] text-xs font-black">Apply</button>
                </div>
                <div className="flex justify-between text-xs"><span className="font-bold">Address</span><button onClick={() => setShowNewAddr((v) => !v)} className="font-bold underline">+ Add</button></div>
                {showNewAddr ? (
                  <form onSubmit={saveNewAddress} className="space-y-2 bg-zinc-50 p-3 rounded-xl">
                    <input value={newAddrLine} onChange={(e) => setNewAddrLine(e.target.value)} required placeholder="House / Street" className="w-full border rounded-lg px-2 py-1.5 text-xs bg-white" />
                    <select value={newAddrArea} onChange={(e) => setNewAddrArea(e.target.value)} className="w-full border rounded-lg px-2 py-1.5 text-xs bg-white"><option>Vijay Nagar</option><option>Palasia</option><option>Bhawarkua</option></select>
                    <button className="px-3 py-1 rounded bg-[#FACC15] text-xs font-black">Save</button>
                  </form>
                ) : (
                  <select
                    value={addrId}
                    onChange={async (e) => {
                      const nextId = e.target.value;
                      setAddrId(nextId);
                      if (token && nextId) {
                        try {
                          const c = await apiRequest(`/cart?addressId=${encodeURIComponent(nextId)}`);
                          setCart(c.cart);
                          setPricing(c.pricing);
                        } catch {
                          // Ignore transient cart refresh errors
                        }
                      }
                    }}
                    className="w-full border rounded-xl px-3 py-2 text-xs"
                  >
                    <option value="">Select address...</option>
                    {addresses.map((a) => <option key={a.id} value={a.id}>{a.label}: {a.addressLine}</option>)}
                  </select>
                )}
                <input value={cookNote} onChange={(e) => setCookNote(e.target.value)} placeholder="Cooking note" className="w-full border rounded-xl px-3 py-2 text-xs" />
                <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                  <button onClick={() => setPayMethod("COD")} className={`py-2 rounded-xl border ${payMethod === "COD" ? "bg-[#18181B] text-[#FACC15]" : ""}`}>COD</button>
                  <button onClick={() => setPayMethod("RAZORPAY")} className={`py-2 rounded-xl border ${payMethod === "RAZORPAY" ? "bg-[#18181B] text-[#FACC15]" : ""}`}>Razorpay</button>
                </div>
                {pricing && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5 text-xs space-y-1.5">
                    <div className="flex items-center justify-between pb-1.5 border-b border-emerald-200/70">
                      <span className="font-black text-emerald-800 text-[11px]">✓ Zero Hidden Fees • Menu Prices</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-black">NO MARKUP</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Item Total (Menu Price)</span>
                      <span className="font-bold">₹{pricing.itemSubtotal}</span>
                    </div>
                    {Number(pricing.couponDiscount || 0) > 0 && (
                      <div className="flex justify-between text-emerald-700 font-bold">
                        <span>Coupon Discount</span>
                        <span>-₹{pricing.couponDiscount}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Packaging Fee</span>
                      <span className="font-black text-emerald-700">₹0 <span className="text-[10px]">FREE</span></span>
                    </div>
                    <div className="flex justify-between">
                      <span>Platform Fee</span>
                      <span className="font-black text-emerald-700">₹0 <span className="text-[10px]">FREE</span></span>
                    </div>
                    <div className="flex justify-between">
                      <span>
                        Delivery Fee{" "}
                        {pricing.distanceKm !== null && pricing.distanceKm !== undefined
                          ? `(${pricing.distanceKm} km • ${pricing.distanceKm <= 6 ? "under 6 km" : "above 6 km"})`
                          : "(₹15 ≤ 6 km / ₹" + (pricing.normalDeliveryFee ?? 29) + " above)"}
                      </span>
                      {pricing.deliveryFee === 0 ? (
                        <span className="font-black text-emerald-700">FREE</span>
                      ) : (
                        <span className="font-bold">₹{pricing.deliveryFee}</span>
                      )}
                    </div>
                    <div className="flex justify-between text-zinc-600">
                      <span>GST (5%)</span>
                      <span>₹{pricing.taxAmount}</span>
                    </div>
                    <div className="flex justify-between font-black text-sm text-[#18181B] border-t border-zinc-300 pt-2">
                      <span>TO PAY</span>
                      <span>₹{pricing.totalAmount}</span>
                    </div>
                  </div>
                )}
                {checkoutErr && <div className="text-xs text-rose-700 bg-rose-50 rounded-xl p-2">{checkoutErr}</div>}
                <button onClick={placeOrder} className="w-full py-3 rounded-xl bg-[#FACC15] text-[#18181B] font-black text-sm">Place Order • ₹{pricing?.totalAmount ?? 0}</button>
              </>
            )}
          </div>
        </div>
      )}

      {/* My Subscriptions Modal */}
      {showMySubs && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-6 space-y-4">
            <div className="flex justify-between"><h2 className="text-lg font-black">My Meal Subscriptions</h2><button onClick={() => setShowMySubs(false)}>✕</button></div>
            {mySubs.length === 0 ? <p className="text-xs text-zinc-500 text-center py-6">No subscriptions yet.</p> : mySubs.map((s) => (
              <div key={s.id} className="border rounded-2xl p-4 space-y-1.5 text-xs">
                <div className="flex justify-between font-black"><span>{s.mealPlan?.name}</span><span className="px-2 py-0.5 rounded bg-yellow-100">{s.status}</span></div>
                <div>{s.restaurant?.name} • {s.duration} • {s.remainingMeals}/{s.totalMeals} meals left</div>
                <button onClick={() => toggleSubPause(s.id)} className="px-3 py-1 rounded-lg bg-[#18181B] text-[#FACC15] font-bold">{s.status === "ACTIVE" ? "Pause Plan" : "Resume Plan"}</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Dedicated Reorder Past Meals Screen (Opened from Bottom Reorder Tab / Header) */}
      {showReorder && (
        <div className="fixed inset-0 bg-zinc-100 z-[25] flex flex-col">
          <div className="bg-gradient-to-r from-[#FACC15] to-[#EAB308] border-b border-zinc-200 px-4 safe-pt py-3 flex items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                onClick={() => {
                  setShowReorder(false);
                  setBottomTab("HOME");
                }}
                className="h-9 w-9 rounded-full bg-white/95 text-[#18181B] flex items-center justify-center font-black shadow-sm shrink-0"
                aria-label="Back to home"
              >
                ←
              </button>
              <div className="leading-tight min-w-0">
                <h2 className="text-base sm:text-lg font-black text-[#18181B] truncate">🔁 Reorder Past Meals</h2>
                <p className="text-[11px] font-semibold text-zinc-800/80 truncate">Order your favourite meals again in 1 tap</p>
              </div>
            </div>
            {token && orders.length > 0 && (
              <span className="px-2.5 py-1 rounded-full bg-[#18181B] text-[#FACC15] text-[10px] font-black shrink-0">
                {orders.length} Orders
              </span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto px-3 sm:px-6 pt-4 pb-24 max-w-4xl w-full mx-auto space-y-3">
            {!token ? (
              <div className="bg-white rounded-3xl border border-zinc-200 p-8 text-center space-y-3 shadow-sm mt-6">
                <div className="text-5xl">🍽️</div>
                <div className="font-black text-base text-[#18181B]">Sign in to reorder your past meals</div>
                <p className="text-xs text-zinc-500 max-w-xs mx-auto">
                  Your previous orders, photos &amp; favourite restaurants will show up right here for instant 1-tap reorder.
                </p>
                <button
                  onClick={() => {
                    setShowReorder(false);
                    setShowAuth(true);
                  }}
                  className="px-6 py-2.5 rounded-xl bg-[#18181B] text-[#FACC15] text-xs font-black"
                >
                  Sign in →
                </button>
              </div>
            ) : orders.length === 0 ? (
              <div className="bg-white rounded-3xl border border-zinc-200 p-8 text-center space-y-3 shadow-sm mt-6">
                <div className="text-5xl">🥡</div>
                <div className="font-black text-base text-[#18181B]">No past orders yet</div>
                <p className="text-xs text-zinc-500 max-w-xs mx-auto">
                  Place your first meal order and it will automatically appear here for fast 1-tap reordering.
                </p>
                <button
                  onClick={() => {
                    setShowReorder(false);
                    setBottomTab("HOME");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="px-6 py-2.5 rounded-xl bg-[#FACC15] text-[#18181B] text-xs font-black"
                >
                  Explore Food →
                </button>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3.5">
                {orders.map((o) => {
                  const itemsSummary = (o.items || [])
                    .map((it: any) => `${it.quantity}× ${it.nameSnapshot || it.itemName || "Item"}`)
                    .join(", ");
                  const firstImg = o.restaurant?.imageUrl || "";
                  const lower = `${itemsSummary} ${o.restaurant?.name || ""}`.toLowerCase();
                  const dishEmoji = lower.includes("pizza")
                    ? "🍕"
                    : lower.includes("biryani")
                      ? "🍚"
                      : lower.includes("burger")
                        ? "🍔"
                        : lower.includes("coffee")
                          ? "☕"
                          : lower.includes("thali") || lower.includes("tiffin")
                            ? "🍱"
                            : lower.includes("cake")
                              ? "🍰"
                              : lower.includes("dosa")
                                ? "🥞"
                                : lower.includes("noodles")
                                  ? "🍜"
                                  : "🍛";
                  return (
                    <div
                      key={o.id}
                      className="bg-white rounded-3xl border border-zinc-200 overflow-hidden shadow-sm flex flex-col justify-between hover:border-[#FACC15] transition"
                    >
                      <div className="h-32 bg-gradient-to-br from-yellow-100 via-zinc-100 to-amber-100 relative flex items-center justify-center overflow-hidden">
                        {firstImg ? (
                          <img src={firstImg} alt={o.restaurant?.name} className="h-full w-full object-cover" />
                        ) : (
                          <span className="text-5xl">{dishEmoji}</span>
                        )}
                        <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#18181B]/90 text-[#FACC15] text-[10px] font-black">
                          {o.status}
                        </span>
                        <span className="absolute bottom-2.5 right-2.5 px-2.5 py-0.5 rounded-lg bg-white/95 text-[#18181B] text-xs font-black shadow">
                          ₹{o.totalAmount}
                        </span>
                      </div>
                      <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                        <div className="space-y-1">
                          <div className="font-black text-sm text-[#18181B] truncate">{o.restaurant?.name}</div>
                          <div className="text-xs text-zinc-600 line-clamp-2">{itemsSummary || `Order #${o.orderNumber}`}</div>
                          <div className="text-[10px] text-zinc-400 font-semibold">
                            #{o.orderNumber} • {o.createdAt ? new Date(o.createdAt).toLocaleDateString() : ""}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              setShowReorder(false);
                              handleReorder(o.id);
                            }}
                            className="flex-1 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#18181B] text-xs font-black"
                          >
                            🔁 Reorder Meal
                          </button>
                          <button
                            onClick={() => {
                              setShowReorder(false);
                              setTrackingOrderId(o.id);
                            }}
                            className="px-3.5 py-2.5 rounded-xl bg-[#18181B] text-[#FACC15] text-xs font-black shrink-0"
                            title="Track order live"
                          >
                            📍 Track
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Orders Modal */}
      {showOrders && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-6 space-y-4">
            <div className="flex justify-between"><h2 className="text-lg font-black">My Orders</h2><button onClick={() => setShowOrders(false)}>✕</button></div>
            {orders.length === 0 ? <p className="text-xs text-zinc-500 text-center py-6">No orders yet.</p> : orders.map((o) => (
              <div key={o.id} className="border rounded-2xl p-4 text-xs space-y-2">
                <div className="flex justify-between font-black"><span>{o.restaurant?.name} #{o.orderNumber}</span><span className="px-2 py-0.5 rounded bg-yellow-100">{o.status}</span></div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>Total ₹{o.totalAmount} • OTP: <strong className="font-mono">{o.deliveryOtp}</strong></span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleReorder(o.id)}
                      className="px-3 py-1.5 rounded-xl bg-[#FACC15] text-[#18181B] text-[11px] font-black shrink-0"
                    >
                      🔁 Reorder
                    </button>
                    <button
                      onClick={() => setTrackingOrderId(o.id)}
                      className="px-3 py-1.5 rounded-xl bg-[#18181B] text-[#FACC15] text-[11px] font-black shrink-0"
                    >
                      📍 Track Live
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Full-Page Original DINE FAST Profile Screen (Food Delivery, Dining, Reorder, Payments, Edit Profile + DP) */}
      <ProfileDrawer
        open={showProfile}
        onClose={() => setShowProfile(false)}
        user={user}
        dpUrl={dpUrl}
        onDpChange={handleDpChange}
        orders={orders}
        subsCount={mySubs.length}
        addressesCount={addresses.length}
        favCount={favIds.length}
        coupons={coupons}
        payMethod={payMethod}
        onPayMethodChange={setPayMethod}
        onOpenOrders={() => setShowOrders(true)}
        onOpenSubs={() => setShowMySubs(true)}
        onOpenAddresses={() => setShowLocationPicker(true)}
        onReorder={handleReorder}
        onUserUpdated={(u) => setUser(u)}
        onNotify={showToast}
        onLogout={() => {
          clearTokens();
          setToken(null);
          setDpUrl("");
          showToast("Logged out successfully");
        }}
      />

      {/* Swiggy-Style Full-Screen Draggable Map & Address Picker */}
      <LocationPicker
        open={showLocationPicker}
        onClose={() => setShowLocationPicker(false)}
        cities={cities}
        fallbackCities={fallbackCities}
        addresses={addresses}
        token={token}
        user={user}
        onSelect={handleSelectLocation}
        onAddressSaved={async (savedId) => {
          await loadCustomerState();
          if (savedId) setAddrId(savedId);
        }}
        onNotify={showToast}
      />

      {/* Live Order Tracking Map & Timeline Modal */}
      {trackingOrderId && (
        <LiveOrderTracker
          orderId={trackingOrderId}
          socket={socketRef.current}
          onClose={() => setTrackingOrderId(null)}
        />
      )}
    </div>
  );
}
