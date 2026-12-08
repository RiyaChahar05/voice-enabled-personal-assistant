import React, { useEffect, useMemo, useRef, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE || "http://127.0.0.1:8000";

const initialForm = {
  name: "",
  email: "",
  password: "",
  city: "",
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
  language: "en-IN",
};

const initialReminder = { text: "", due_text: "" };
const initialCalendarEvent = { title: "", detail: "", start_at: "", end_at: "", location: "" };
const toLocalDateTimeInput = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const getToken = () => localStorage.getItem("voice_token");
const timezoneName = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
const formatReminderTime = (value, timezone, language) => {
  if (!value) return null;
  const normalizedValue = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
    ? value
    : `${value.replace(" ", "T")}Z`;
  const date = new Date(normalizedValue);
  if (Number.isNaN(date.getTime())) return value;
  try {
    return new Intl.DateTimeFormat(language, {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: timezone || timezoneName(),
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat(language, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);
  }
};
const languageNames = {
  "en-IN": "English (India)",
  "hi-IN": "हिन्दी (भारत)",
  "es-ES": "Español",
  "fr-FR": "Français",
  "de-DE": "Deutsch",
  "it-IT": "Italiano",
  "pt-BR": "Português (Brasil)",
  "ja-JP": "日本語",
  "zh-CN": "简体中文",
};

const timezoneOptions = (() => {
  const zones = typeof Intl.supportedValuesOf === "function"
    ? Intl.supportedValuesOf("timeZone")
    : ["Africa/Cairo", "America/Los_Angeles", "America/New_York", "Asia/Dubai", "Asia/Kolkata", "Asia/Tokyo", "Australia/Sydney", "Europe/London", "Europe/Paris", "UTC"];
  const allZones = [...new Set([timezoneName(), "UTC", ...zones])].sort();
  return allZones.map((zone) => ({
    value: zone,
    label: zone === "UTC" ? "UTC" : `${zone.split("/").pop().replaceAll("_", " ")} (${zone})`,
  }));
})();

const cityOptions = [
  ["Agra", "India"], ["Ahmedabad", "India"], ["Amritsar", "India"], ["Bengaluru", "India"],
  ["Bhopal", "India"], ["Bhubaneswar", "India"], ["Chandigarh", "India"], ["Chennai", "India"],
  ["Coimbatore", "India"], ["Dehradun", "India"], ["Delhi", "India"], ["Faridabad", "India"],
  ["Ghaziabad", "India"], ["Gurugram", "India"], ["Guwahati", "India"], ["Hyderabad", "India"],
  ["Indore", "India"], ["Jaipur", "India"], ["Kanpur", "India"], ["Kochi", "India"],
  ["Kolkata", "India"], ["Lucknow", "India"], ["Ludhiana", "India"], ["Mathura", "India"],
  ["Meerut", "India"], ["Mumbai", "India"], ["Mysuru", "India"], ["Nagpur", "India"],
  ["Nashik", "India"], ["Noida", "India"], ["Patna", "India"], ["Prayagraj", "India"],
  ["Pune", "India"], ["Raipur", "India"], ["Rajkot", "India"], ["Ranchi", "India"],
  ["Surat", "India"], ["Thane", "India"], ["Thiruvananthapuram", "India"], ["Vadodara", "India"],
  ["Varanasi", "India"], ["Visakhapatnam", "India"], ["Amsterdam", "Netherlands"],
  ["Bangkok", "Thailand"], ["Beijing", "China"], ["Berlin", "Germany"], ["Cairo", "Egypt"],
  ["Dubai", "United Arab Emirates"], ["Istanbul", "Türkiye"], ["Jakarta", "Indonesia"],
  ["London", "United Kingdom"], ["Los Angeles", "United States"], ["Madrid", "Spain"],
  ["Mexico City", "Mexico"], ["New York", "United States"], ["Paris", "France"],
  ["Rome", "Italy"], ["São Paulo", "Brazil"], ["Seoul", "South Korea"],
  ["Singapore", "Singapore"], ["Sydney", "Australia"], ["Tokyo", "Japan"],
].map(([city, country]) => ({ value: city, label: `${city}, ${country}` }));

function SearchableDropdown({ label, options, value, onChange, placeholder, allowCustom = false, required = false, className = "" }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const rootRef = useRef(null);
  const selectedLabel = options.find((option) => option.value === value)?.label || value || "";
  const filteredOptions = options
    .filter((option) => option.label.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
    .slice(0, 100);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutsideClick = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [open]);

  return (
    <label className={`searchable-dropdown ${className}`} ref={rootRef}>
      {label}
      <input
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-autocomplete="list"
        autoComplete="off"
        required={required}
        placeholder={placeholder}
        value={open ? search : selectedLabel}
        onFocus={() => { setSearch(""); setOpen(true); }}
        onChange={(event) => {
          setSearch(event.target.value);
          setOpen(true);
          if (allowCustom) onChange(event.target.value);
        }}
        onBlur={() => {
          if (!allowCustom) setSearch("");
          window.setTimeout(() => setOpen(false), 0);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
          if (event.key === "Enter" && open && filteredOptions.length) {
            event.preventDefault();
            onChange(filteredOptions[0].value);
            setSearch("");
            setOpen(false);
          }
        }}
      />
      {open ? (
        <div className="searchable-options" role="listbox" aria-label={`${label} options`}>
          {filteredOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={value === option.value}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                onChange(option.value);
                setSearch("");
                setOpen(false);
              }}
            >
              {option.label}
            </button>
          ))}
          {allowCustom && search.trim() && !options.some((option) => option.value.toLocaleLowerCase() === search.trim().toLocaleLowerCase()) ? (
            <button
              type="button"
              role="option"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                onChange(search.trim());
                setSearch("");
                setOpen(false);
              }}
            >
              Use “{search.trim()}”
            </button>
          ) : null}
          {!filteredOptions.length && !(allowCustom && search.trim()) ? (
            <span className="searchable-empty">No matches found</span>
          ) : null}
        </div>
      ) : null}
    </label>
  );
}

const speechErrorMessage = (code) => ({
  "not-allowed": "Microphone access is blocked. Allow microphone access for VoiceMate in your browser, then try again.",
  "service-not-allowed": "Your browser blocked speech recognition. Allow microphone and speech recognition for this site.",
  "audio-capture": "No microphone was found. Check that your microphone is connected and enabled in Windows.",
  network: "Speech recognition could not connect. Check your internet connection and try again.",
  "language-not-supported": "Speech recognition does not support this language in your browser. Choose another language.",
  "no-speech": "No speech was detected. Check your microphone and try speaking closer to it.",
}[code] || "Voice input failed. Check your browser microphone permissions and microphone, then try again.");

const encodeAudioAsWav = async (blob) => {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  const OfflineContextClass = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!AudioContextClass || !OfflineContextClass) throw new Error("Audio recording is not supported in this browser.");
  const decoder = new AudioContextClass();
  try {
    const sourceBuffer = await decoder.decodeAudioData(await blob.arrayBuffer());
    const frameCount = Math.ceil(sourceBuffer.duration * 16000);
    const offline = new OfflineContextClass(1, frameCount, 16000);
    const source = offline.createBufferSource();
    source.buffer = sourceBuffer;
    source.connect(offline.destination);
    source.start();
    const rendered = await offline.startRendering();
    const samples = rendered.getChannelData(0);
    const wav = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(wav);
    const write = (offset, value) => Array.from(value).forEach((character, index) => view.setUint8(offset + index, character.charCodeAt(0)));
    write(0, "RIFF");
    view.setUint32(4, 36 + samples.length * 2, true);
    write(8, "WAVE");
    write(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, 16000, true);
    view.setUint32(28, 32000, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    write(36, "data");
    view.setUint32(40, samples.length * 2, true);
    samples.forEach((sample, index) => {
      const normalized = Math.max(-1, Math.min(1, sample));
      view.setInt16(44 + index * 2, normalized < 0 ? normalized * 0x8000 : normalized * 0x7fff, true);
    });
    return new Blob([wav], { type: "audio/wav" });
  } finally {
    await decoder.close();
  }
};

const bestSpeechAlternative = (result) => {
  if (!result?.length) return "";
  let best = result[0];
  for (let index = 1; index < result.length; index += 1) {
    const candidate = result[index];
    if ((candidate?.confidence || 0) > (best?.confidence || 0)) best = candidate;
  }
  return best?.transcript?.trim() || "";
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const resampleMonoFloat32 = (input, sourceRate, targetRate = 16000) => {
  if (!input?.length || sourceRate === targetRate) return input;
  const outputLength = Math.max(1, Math.round(input.length * targetRate / sourceRate));
  const output = new Float32Array(outputLength);
  const ratio = sourceRate / targetRate;
  for (let index = 0; index < outputLength; index += 1) {
    const position = index * ratio;
    const left = Math.floor(position);
    const right = Math.min(left + 1, input.length - 1);
    const fraction = position - left;
    output[index] = input[left] * (1 - fraction) + input[right] * fraction;
  }
  return output;
};

const encodeFloat32AsWav = (samples, sampleRate = 16000) => {
  const wav = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(wav);
  const write = (offset, value) => Array.from(value).forEach((character, index) => view.setUint8(offset + index, character.charCodeAt(0)));
  write(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  write(8, "WAVE");
  write(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, "data");
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((sample, index) => {
    const normalized = Math.max(-1, Math.min(1, sample));
    view.setInt16(44 + index * 2, normalized < 0 ? normalized * 0x8000 : normalized * 0x7fff, true);
  });
  return new Blob([wav], { type: "audio/wav" });
};

const normalizeWakeText = (text) => text.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
const findWakeWord = (transcript, phrases) => {
  const normalizedTranscript = normalizeWakeText(transcript);
  const normalizedPhrases = phrases
    .filter((phrase) => phrase?.trim())
    .map(normalizeWakeText)
    .flatMap((phrase) => (
      phrase === "heyvoicy"
        ? [
          phrase,
          "heyvoicey",
          "heyvaise",
          "heyvoise",
          "heyvoicy",
          "heyvoici",
        ]
        : phrase === "heyvoicemate"
          ? [
          phrase,
          "heyvoicemat",
          "heyvoicematt",
          "heyvoicemet",
"heyvoicemade",
          "heyvoicemay",
          "heyvoicemate",
        ]
        : phrase === "heyvoici"
          ? [phrase, "heyvoicy", "heyvoicey"]
        : [phrase]
    ))
    .sort((left, right) => right.length - left.length);
  const match = normalizedPhrases.find((phrase) => normalizedTranscript.includes(phrase));
  if (!match) return null;
  const matchedPhrase = phrases
    .filter((phrase) => phrase?.trim())
    .find((phrase) => {
      const normalized = normalizeWakeText(phrase);
      return normalized === match || (match.startsWith(normalized) && normalized === "heyvoicemate");
    });
  if (match.startsWith("heyvoice") || ["heyvaise", "heyvoise", "heyvoici"].includes(match)) {
    return transcript.match(/hey[\s,.-]*(?:voicy|voicey|vaise|voise|voici|voice(?:mate|mat|matt|met|made|may)?)/i);
  }
  if (!matchedPhrase) return null;
  const phrasePattern = new RegExp(
    matchedPhrase.trim().split(/\s+/).map(escapeRegex).join("[\\s,.-]*"),
    "i",
  );
  return transcript.match(phrasePattern);
};

const isLikelyWebsiteOpenCommand = (text, language) => {
  const openVerbs = {
    "en-IN": ["open", "launch"],
    "hi-IN": ["ओपन", "खोलो", "खोलिए", "खोलें"],
    "es-ES": ["abre", "abrir"],
    "fr-FR": ["ouvre", "ouvrir"],
    "de-DE": ["öffne", "öffnen", "starte"],
    "it-IT": ["apri", "aprire"],
    "pt-BR": ["abra", "abrir"],
    "ja-JP": ["開いて", "開く"],
    "zh-CN": ["打开"],
  };
  const verbs = [...(openVerbs[language] || []), "open", "launch"];
  const escapedVerbs = verbs.map((verb) => escapeRegex(verb)).join("|");
  return new RegExp(`^(?:(?:please|por favor)\\s+)?(?:${escapedVerbs})\\s+.+$`, "i").test(text.trim())
    || (language === "hi-IN" && /.+\s+(?:को\s+)?(?:खोलो|खोलिए|खोलें|ओपन करो)[.!?।]*$/i.test(text.trim()))
    || (language === "ja-JP" && /.+(?:を)?(?:開いて|開く)[。.!！]?$/u.test(text.trim()));
};

const isLikelyMusicPlaybackCommand = (text) => (
  /^(?:(?:hey\s+)?(?:voicy|voicey|voice\s*mate)[,\s]+)?(?:please\s+)?(?:you\s*)?(?:play|listen to|put on)\s+.+(?:\b(?:song|music|track)\b|\bon\s+(?:the\s+)?(?:youtube|you\s+tube|youtube\s+music|spotify))\b/i.test(text.trim())
);

const isWeatherRequest = (text) => (
  /\b(weather|forecast|temperature|temp)\b|मौसम|तापमान|पूर्वानुमान/iu.test(text)
);

const hasExplicitWeatherCity = (text) => (
  /(?:weather|forecast|temperature|temp|मौसम|तापमान|पूर्वानुमान).*?\b(?:in|for)\s+(?!my\b|here\b)[\p{L}][\p{L}\s'-]*[?.!]*$/iu.test(text)
);

const getBrowserCoordinates = () => new Promise((resolve) => {
  if (!navigator.geolocation) {
    resolve(null);
    return;
  }
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }),
    () => resolve(null),
    { enableHighAccuracy: false, maximumAge: 300000, timeout: 8000 },
  );
});

const translations = {
  "en-IN": {
    menu: "MENU",
    signedIn: "Signed in",
    overview: "Overview",
    reminders: "Reminders",
    pendingReminders: "Pending",
    doneReminders: "Done",
    dueTime: "Due",
    createdTime: "Created",
    noPendingReminders: "No pending reminders. Add one above or ask VoiceMate by voice.",
    noDoneReminders: "Completed reminders will appear here.",
    markDone: "Mark done",
    moveToPending: "Move to pending",
    editReminder: "Edit",
    saveChanges: "Save",
    cancel: "Cancel",
    deleteReminder: "Delete",
    deleteHistory: "Delete search",
    overdue: "Overdue",
    noDueTime: "No due time set",
    history: "History",
    profile: "Profile",
    dashboard: "PERSONAL DASHBOARD",
    overviewTitle: "VoiceMate overview",
    pending: "Pending reminders",
    tasks: "Tasks",
    interactions: "Interactions",
    voiceStatus: "Voice status",
    on: "On",
    off: "Off",
    conversation: "CONVERSATION",
    assistant: "Assistant",
    newSession: "New session",
    composerPlaceholder: "Ask VoiceMate anything…",
    send: "Send",
    today: "Today",
    reminder: "Reminder",
    when: "When",
    addReminder: "Add reminder",
    reminderPlaceholder: "Buy groceries",
    whenPlaceholder: "Tomorrow 9am",
    noReminders: "No reminders yet. Use your voice or the form to create one.",
    recentPrompts: "Recent prompts",
    recentEmpty: "Your recent assistant interactions will appear here.",
    preferences: "Preferences",
    language: "Language",
    wakeWord: "Wake word",
    weatherCity: "Weather city",
    theme: "Theme",
    dark: "Dark",
    light: "Light",
    voiceOn: "Voice on",
    voiceOff: "Voice off",
    wakeOn: "Wake word on",
    wakeOff: "Wake word off",
    wakeStart: "Start wake word",
    wakeListening: "Listening for “Hey Voicy”",
    wakeNeedsClick: "Click Start wake word, allow microphone access, then say “Hey Voicy”.",
    browserNotifications: "Enable browser notifications",
    openResults: "Open search results",
    reminderDue: "Reminder",
    speakNow: "Speak now",
    you: "You",
    startListening: "Start voice input",
    stopListening: "Stop voice input",
  },
  "hi-IN": {
    menu: "मेन्यू",
    signedIn: "साइन इन",
    overview: "अवलोकन",
    reminders: "रिमाइंडर",
    pendingReminders: "बाकी",
    doneReminders: "पूरे हुए",
    dueTime: "समय",
    createdTime: "बनाया गया",
    noPendingReminders: "कोई बाकी रिमाइंडर नहीं। ऊपर जोड़ें या VoiceMate से बोलकर कहें।",
    noDoneReminders: "पूरे किए गए रिमाइंडर यहाँ दिखेंगे।",
    markDone: "पूरा करें",
    moveToPending: "बाकी में भेजें",
    editReminder: "बदलें",
    saveChanges: "सेव करें",
    cancel: "रद्द करें",
    deleteReminder: "हटाएँ",
    deleteHistory: "खोज हटाएँ",
    overdue: "समय निकल गया",
    noDueTime: "समय तय नहीं है",
    history: "इतिहास",
    profile: "प्रोफ़ाइल",
    dashboard: "व्यक्तिगत डैशबोर्ड",
    overviewTitle: "VoiceMate अवलोकन",
    pending: "बाकी रिमाइंडर",
    tasks: "कार्य",
    interactions: "बातचीत",
    voiceStatus: "आवाज़ की स्थिति",
    on: "चालू",
    off: "बंद",
    conversation: "बातचीत",
    assistant: "सहायक",
    newSession: "नई बातचीत",
    composerPlaceholder: "VoiceMate से कुछ भी पूछें…",
    send: "भेजें",
    today: "आज",
    reminder: "रिमाइंडर",
    when: "कब",
    addReminder: "रिमाइंडर जोड़ें",
    reminderPlaceholder: "किराने का सामान खरीदें",
    whenPlaceholder: "कल सुबह 9 बजे",
    noReminders: "अभी कोई रिमाइंडर नहीं है। आवाज़ या फ़ॉर्म से जोड़ें।",
    recentPrompts: "हाल के सवाल",
    recentEmpty: "आपकी हाल की बातचीत यहाँ दिखेगी।",
    preferences: "पसंद",
    language: "भाषा",
    wakeWord: "वेक वर्ड",
    weatherCity: "मौसम का शहर",
    theme: "थीम",
    dark: "डार्क",
    light: "लाइट",
    voiceOn: "आवाज़ चालू",
    voiceOff: "आवाज़ बंद",
    wakeOn: "वेक वर्ड चालू",
    wakeOff: "वेक वर्ड बंद",
    wakeStart: "वेक वर्ड शुरू करें",
    wakeListening: "“Hey Voicy” सुन रहा है",
    wakeNeedsClick: "वेक वर्ड शुरू करें पर क्लिक करें, माइक्रोफ़ोन अनुमति दें, फिर “Hey Voicy” बोलें।",
    browserNotifications: "ब्राउज़र नोटिफ़िकेशन चालू करें",
    openResults: "खोज परिणाम खोलें",
    reminderDue: "रिमाइंडर",
    speakNow: "अभी बोलें",
    you: "आप",
    startListening: "आवाज़ इनपुट शुरू करें",
    stopListening: "आवाज़ इनपुट रोकें",
  },
  "es-ES": {
    menu: "MENÚ", signedIn: "Sesión iniciada", overview: "Resumen", reminders: "Recordatorios",
    history: "Historial", profile: "Perfil", dashboard: "PANEL PERSONAL", overviewTitle: "Resumen de VoiceMate",
    pending: "Recordatorios pendientes", tasks: "Tareas", interactions: "Interacciones",
    voiceStatus: "Estado de voz", on: "Activado", off: "Desactivado", conversation: "CONVERSACIÓN",
    assistant: "Asistente", newSession: "Nueva conversación", composerPlaceholder: "Pregúntale lo que quieras a VoiceMate…",
    send: "Enviar", today: "Hoy", reminder: "Recordatorio", when: "Cuándo", addReminder: "Añadir recordatorio",
    reminderPlaceholder: "Comprar comida", whenPlaceholder: "Mañana a las 9", noReminders: "Aún no hay recordatorios.",
    recentPrompts: "Preguntas recientes", recentEmpty: "Tus conversaciones recientes aparecerán aquí.",
    preferences: "Preferencias", language: "Idioma", wakeWord: "Palabra de activación",
    weatherCity: "Ciudad del tiempo", theme: "Tema", dark: "Oscuro", light: "Claro",
    voiceOn: "Voz activada", voiceOff: "Voz desactivada", wakeOn: "Activación habilitada",
    wakeOff: "Activación deshabilitada", browserNotifications: "Activar notificaciones",
    openResults: "Abrir sitio o resultados", reminderDue: "Recordatorio", speakNow: "Habla ahora",
    you: "Tú", startListening: "Iniciar entrada de voz", stopListening: "Detener entrada de voz",
  },
  "fr-FR": {
    menu: "MENU", signedIn: "Connecté", overview: "Aperçu", reminders: "Rappels", history: "Historique",
    profile: "Profil", dashboard: "TABLEAU DE BORD", overviewTitle: "Aperçu VoiceMate",
    pending: "Rappels en attente", tasks: "Tâches", interactions: "Interactions", voiceStatus: "État vocal",
    on: "Activé", off: "Désactivé", conversation: "CONVERSATION", assistant: "Assistant",
    newSession: "Nouvelle conversation", composerPlaceholder: "Demandez ce que vous voulez à VoiceMate…",
    send: "Envoyer", today: "Aujourd’hui", reminder: "Rappel", when: "Quand", addReminder: "Ajouter un rappel",
    reminderPlaceholder: "Acheter des provisions", whenPlaceholder: "Demain à 9 h", noReminders: "Aucun rappel pour le moment.",
    recentPrompts: "Requêtes récentes", recentEmpty: "Vos conversations récentes apparaîtront ici.",
    preferences: "Préférences", language: "Langue", wakeWord: "Mot de réveil", weatherCity: "Ville météo",
    theme: "Thème", dark: "Sombre", light: "Clair", voiceOn: "Voix activée", voiceOff: "Voix désactivée",
    wakeOn: "Mot de réveil activé", wakeOff: "Mot de réveil désactivé",
    browserNotifications: "Activer les notifications", openResults: "Ouvrir le site ou les résultats",
    reminderDue: "Rappel", speakNow: "Parlez maintenant", you: "Vous",
    startListening: "Démarrer la saisie vocale", stopListening: "Arrêter la saisie vocale",
  },
  "de-DE": {
    menu: "MENÜ", signedIn: "Angemeldet", overview: "Übersicht", reminders: "Erinnerungen",
    history: "Verlauf", profile: "Profil", dashboard: "PERSÖNLICHES DASHBOARD", overviewTitle: "VoiceMate-Übersicht",
    pending: "Offene Erinnerungen", tasks: "Aufgaben", interactions: "Interaktionen", voiceStatus: "Sprachstatus",
    on: "Ein", off: "Aus", conversation: "UNTERHALTUNG", assistant: "Assistent",
    newSession: "Neues Gespräch", composerPlaceholder: "Frag VoiceMate etwas…", send: "Senden",
    today: "Heute", reminder: "Erinnerung", when: "Wann", addReminder: "Erinnerung hinzufügen",
    reminderPlaceholder: "Einkaufen", whenPlaceholder: "Morgen um 9 Uhr", noReminders: "Noch keine Erinnerungen.",
    recentPrompts: "Letzte Anfragen", recentEmpty: "Deine letzten Gespräche erscheinen hier.",
    preferences: "Einstellungen", language: "Sprache", wakeWord: "Aktivierungswort",
    weatherCity: "Wetterstadt", theme: "Design", dark: "Dunkel", light: "Hell",
    voiceOn: "Sprache ein", voiceOff: "Sprache aus", wakeOn: "Aktivierungswort ein",
    wakeOff: "Aktivierungswort aus", browserNotifications: "Browserbenachrichtigungen aktivieren",
    openResults: "Website oder Suchergebnisse öffnen", reminderDue: "Erinnerung", speakNow: "Jetzt sprechen",
    you: "Du", startListening: "Spracheingabe starten", stopListening: "Spracheingabe stoppen",
  },
  "it-IT": {
    menu: "MENU", signedIn: "Accesso effettuato", overview: "Panoramica", reminders: "Promemoria",
    history: "Cronologia", profile: "Profilo", dashboard: "DASHBOARD PERSONALE", overviewTitle: "Panoramica VoiceMate",
    pending: "Promemoria in sospeso", tasks: "Attività", interactions: "Interazioni", voiceStatus: "Stato vocale",
    on: "Attivo", off: "Disattivato", conversation: "CONVERSAZIONE", assistant: "Assistente",
    newSession: "Nuova conversazione", composerPlaceholder: "Chiedi qualsiasi cosa a VoiceMate…",
    send: "Invia", today: "Oggi", reminder: "Promemoria", when: "Quando", addReminder: "Aggiungi promemoria",
    reminderPlaceholder: "Fare la spesa", whenPlaceholder: "Domani alle 9", noReminders: "Nessun promemoria.",
    recentPrompts: "Richieste recenti", recentEmpty: "Le conversazioni recenti appariranno qui.",
    preferences: "Preferenze", language: "Lingua", wakeWord: "Parola di attivazione",
    weatherCity: "Città meteo", theme: "Tema", dark: "Scuro", light: "Chiaro",
    voiceOn: "Voce attiva", voiceOff: "Voce disattivata", wakeOn: "Attivazione vocale attiva",
    wakeOff: "Attivazione vocale disattivata", browserNotifications: "Attiva notifiche browser",
    openResults: "Apri sito o risultati", reminderDue: "Promemoria", speakNow: "Parla ora",
    you: "Tu", startListening: "Avvia input vocale", stopListening: "Interrompi input vocale",
  },
  "pt-BR": {
    menu: "MENU", signedIn: "Conectado", overview: "Visão geral", reminders: "Lembretes",
    history: "Histórico", profile: "Perfil", dashboard: "PAINEL PESSOAL", overviewTitle: "Visão geral do VoiceMate",
    pending: "Lembretes pendentes", tasks: "Tarefas", interactions: "Interações", voiceStatus: "Status de voz",
    on: "Ativado", off: "Desativado", conversation: "CONVERSA", assistant: "Assistente",
    newSession: "Nova conversa", composerPlaceholder: "Pergunte qualquer coisa ao VoiceMate…",
    send: "Enviar", today: "Hoje", reminder: "Lembrete", when: "Quando", addReminder: "Adicionar lembrete",
    reminderPlaceholder: "Comprar mantimentos", whenPlaceholder: "Amanhã às 9h", noReminders: "Nenhum lembrete ainda.",
    recentPrompts: "Perguntas recentes", recentEmpty: "Suas conversas recentes aparecerão aqui.",
    preferences: "Preferências", language: "Idioma", wakeWord: "Palavra de ativação",
    weatherCity: "Cidade do clima", theme: "Tema", dark: "Escuro", light: "Claro",
    voiceOn: "Voz ativada", voiceOff: "Voz desativada", wakeOn: "Ativação ligada",
    wakeOff: "Ativação desligada", browserNotifications: "Ativar notificações do navegador",
    openResults: "Abrir site ou resultados", reminderDue: "Lembrete", speakNow: "Fale agora",
    you: "Você", startListening: "Iniciar entrada de voz", stopListening: "Parar entrada de voz",
  },
  "ja-JP": {
    menu: "メニュー", signedIn: "ログイン中", overview: "概要", reminders: "リマインダー",
    history: "履歴", profile: "プロフィール", dashboard: "パーソナルダッシュボード", overviewTitle: "VoiceMateの概要",
    pending: "未完了のリマインダー", tasks: "タスク", interactions: "会話数", voiceStatus: "音声の状態",
    on: "オン", off: "オフ", conversation: "会話", assistant: "アシスタント",
    newSession: "新しい会話", composerPlaceholder: "VoiceMateに何でも聞いてください…",
    send: "送信", today: "今日", reminder: "リマインダー", when: "日時", addReminder: "追加",
    reminderPlaceholder: "買い物", whenPlaceholder: "明日 9時", noReminders: "リマインダーはありません。",
    recentPrompts: "最近の質問", recentEmpty: "最近の会話がここに表示されます。",
    preferences: "設定", language: "言語", wakeWord: "ウェイクワード", weatherCity: "天気の都市",
    theme: "テーマ", dark: "ダーク", light: "ライト", voiceOn: "音声オン", voiceOff: "音声オフ",
    wakeOn: "ウェイクワードオン", wakeOff: "ウェイクワードオフ",
    browserNotifications: "ブラウザー通知を有効にする", openResults: "サイトまたは検索結果を開く",
    reminderDue: "リマインダー", speakNow: "話してください", you: "あなた",
    startListening: "音声入力を開始", stopListening: "音声入力を停止",
  }, "zh-CN": {
    menu: "菜单", signedIn: "已登录", overview: "概览", reminders: "提醒",
    history: "历史记录", profile: "个人资料", dashboard: "个人仪表板", overviewTitle: "VoiceMate 概览",
    pending: "待处理提醒", tasks: "任务", interactions: "互动次数", voiceStatus: "语音状态",
    on: "开启", off: "关闭", conversation: "对话", assistant: "助手",
    newSession: "新对话", composerPlaceholder: "向 VoiceMate 提问…", send: "发送",
    today: "今天", reminder: "提醒事项", when: "时间", addReminder: "添加提醒",
    reminderPlaceholder: "购买杂货", whenPlaceholder: "明天上午 9 点", noReminders: "暂无提醒。",
    recentPrompts: "最近的问题", recentEmpty: "最近的对话会显示在这里。",
    preferences: "偏好设置", language: "语言", wakeWord: "唤醒词", weatherCity: "天气城市",
    theme: "主题", dark: "深色", light: "浅色", voiceOn: "语音已开启", voiceOff: "语音已关闭",
    wakeOn: "唤醒词已开启", wakeOff: "唤醒词已关闭", browserNotifications: "启用浏览器通知",
    openResults: "打开网站或搜索结果", reminderDue: "提醒", speakNow: "请说话",
    you: "你", startListening: "开始语音输入", stopListening: "停止语音输入",
  },
};

const scheduleTranslations = {
  "en-IN": { calendar: "Calendar", schedule: "YOUR SCHEDULE", calendarIntro: "Create and review your upcoming events.", editEvent: "Edit event", addEvent: "Add an event", localTime: "Times are saved using your local time zone", eventTitle: "Event title", location: "Location", starts: "Starts", ends: "Ends", optional: "optional", notes: "Notes", saveChanges: "Save changes", saveEvent: "Save event", cancel: "Cancel", upcoming: "Upcoming events", recent: "Your 20 most recent calendar entries.", noEvents: "No calendar events yet. Add one above to get started.", edit: "Edit", delete: "Delete", plannerLabel: "PLAN YOUR DAY", planner: "Daily plan", plannerIntro: "Get a short checklist tailored to your focus for today.", focusQuestion: "What do you want to focus on?", focusExample: "For example: focused work, health, or a balanced day.", yourFocus: "Your focus", focusPlaceholder: "Describe your priorities for today", createPlan: "Create my plan", yourPlan: "Your plan", planInstructions: "Check off items as you complete them." },
  "hi-IN": { calendar: "कैलेंडर", schedule: "आपका शेड्यूल", calendarIntro: "आने वाले कार्यक्रम जोड़ें और देखें।", editEvent: "कार्यक्रम बदलें", addEvent: "कार्यक्रम जोड़ें", localTime: "समय आपके स्थानीय समय क्षेत्र में सेव होगा", eventTitle: "कार्यक्रम का नाम", location: "स्थान", starts: "शुरू", ends: "समाप्त", optional: "वैकल्पिक", notes: "विवरण", saveChanges: "बदलाव सेव करें", saveEvent: "कार्यक्रम सेव करें", cancel: "रद्द करें", upcoming: "आने वाले कार्यक्रम", recent: "आपके हाल के 20 कैलेंडर कार्यक्रम।", noEvents: "अभी कोई कार्यक्रम नहीं है। शुरू करने के लिए ऊपर जोड़ें।", edit: "बदलें", delete: "हटाएँ", plannerLabel: "अपने दिन की योजना बनाएँ", planner: "दैनिक योजना", plannerIntro: "आज की प्राथमिकताओं के अनुसार छोटी कार्यसूची पाएँ।", focusQuestion: "आप किस पर ध्यान देना चाहते हैं?", focusExample: "उदाहरण: काम, स्वास्थ्य या संतुलित दिन।", yourFocus: "आपकी प्राथमिकता", focusPlaceholder: "आज की प्राथमिकताएँ बताएँ", createPlan: "मेरी योजना बनाएँ", yourPlan: "आपकी योजना", planInstructions: "पूरा होने पर कार्यों पर निशान लगाएँ।" },
  "es-ES": { calendar: "Calendario", schedule: "TU AGENDA", calendarIntro: "Crea y revisa tus próximos eventos.", editEvent: "Editar evento", addEvent: "Añadir evento", localTime: "Las horas se guardan en tu zona horaria local", eventTitle: "Título del evento", location: "Ubicación", starts: "Empieza", ends: "Termina", optional: "opcional", notes: "Notas", saveChanges: "Guardar cambios", saveEvent: "Guardar evento", cancel: "Cancelar", upcoming: "Próximos eventos", recent: "Tus 20 eventos más recientes.", noEvents: "Aún no hay eventos. Añade uno arriba para empezar.", edit: "Editar", delete: "Eliminar", plannerLabel: "PLANIFICA TU DÍA", planner: "Plan diario", plannerIntro: "Crea una breve lista según tus prioridades de hoy.", focusQuestion: "¿En qué quieres centrarte?", focusExample: "Por ejemplo: trabajo, salud o un día equilibrado.", yourFocus: "Tu prioridad", focusPlaceholder: "Describe tus prioridades para hoy", createPlan: "Crear mi plan", yourPlan: "Tu plan", planInstructions: "Marca las tareas al completarlas." },
  "fr-FR": { calendar: "Calendrier", schedule: "VOTRE AGENDA", calendarIntro: "Créez et consultez vos prochains événements.", editEvent: "Modifier l’événement", addEvent: "Ajouter un événement", localTime: "Les horaires utilisent votre fuseau horaire local", eventTitle: "Titre de l’événement", location: "Lieu", starts: "Début", ends: "Fin", optional: "facultatif", notes: "Notes", saveChanges: "Enregistrer les modifications", saveEvent: "Enregistrer l’événement", cancel: "Annuler", upcoming: "Événements à venir", recent: "Vos 20 événements les plus récents.", noEvents: "Aucun événement. Ajoutez-en un ci-dessus pour commencer.", edit: "Modifier", delete: "Supprimer", plannerLabel: "PLANIFIEZ VOTRE JOURNÉE", planner: "Plan quotidien", plannerIntro: "Une courte liste adaptée à vos priorités du jour.", focusQuestion: "Sur quoi voulez-vous vous concentrer ?", focusExample: "Par exemple : travail, santé ou journée équilibrée.", yourFocus: "Votre priorité", focusPlaceholder: "Décrivez vos priorités du jour", createPlan: "Créer mon plan", yourPlan: "Votre plan", planInstructions: "Cochez les tâches terminées." },
  "de-DE": { calendar: "Kalender", schedule: "DEIN KALENDER", calendarIntro: "Erstelle und prüfe deine nächsten Termine.", editEvent: "Termin bearbeiten", addEvent: "Termin hinzufügen", localTime: "Zeiten werden in deiner lokalen Zeitzone gespeichert", eventTitle: "Termintitel", location: "Ort", starts: "Beginn", ends: "Ende", optional: "optional", notes: "Notizen", saveChanges: "Änderungen speichern", saveEvent: "Termin speichern", cancel: "Abbrechen", upcoming: "Kommende Termine", recent: "Deine 20 neuesten Kalendereinträge.", noEvents: "Noch keine Termine. Füge oben einen hinzu.", edit: "Bearbeiten", delete: "Löschen", plannerLabel: "PLANE DEINEN TAG", planner: "Tagesplan", plannerIntro: "Eine kurze Checkliste für deine heutigen Prioritäten.", focusQuestion: "Worauf möchtest du dich konzentrieren?", focusExample: "Zum Beispiel: Arbeit, Gesundheit oder ein ausgewogener Tag.", yourFocus: "Dein Schwerpunkt", focusPlaceholder: "Beschreibe deine Prioritäten für heute", createPlan: "Plan erstellen", yourPlan: "Dein Plan", planInstructions: "Markiere erledigte Aufgaben." },
  "it-IT": { calendar: "Calendario", schedule: "IL TUO CALENDARIO", calendarIntro: "Crea e rivedi i prossimi eventi.", editEvent: "Modifica evento", addEvent: "Aggiungi evento", localTime: "Gli orari usano il tuo fuso orario locale", eventTitle: "Titolo evento", location: "Luogo", starts: "Inizio", ends: "Fine", optional: "facoltativo", notes: "Note", saveChanges: "Salva modifiche", saveEvent: "Salva evento", cancel: "Annulla", upcoming: "Prossimi eventi", recent: "I tuoi 20 eventi più recenti.", noEvents: "Nessun evento. Aggiungine uno qui sopra.", edit: "Modifica", delete: "Elimina", plannerLabel: "PIANIFICA LA GIORNATA", planner: "Piano giornaliero", plannerIntro: "Una breve lista basata sulle priorità di oggi.", focusQuestion: "Su cosa vuoi concentrarti?", focusExample: "Ad esempio: lavoro, salute o una giornata equilibrata.", yourFocus: "La tua priorità", focusPlaceholder: "Descrivi le priorità di oggi", createPlan: "Crea il mio piano", yourPlan: "Il tuo piano", planInstructions: "Seleziona le attività completate." },
  "pt-BR": { calendar: "Calendário", schedule: "SUA AGENDA", calendarIntro: "Crie e revise seus próximos eventos.", editEvent: "Editar evento", addEvent: "Adicionar evento", localTime: "Os horários usam seu fuso horário local", eventTitle: "Título do evento", location: "Local", starts: "Início", ends: "Fim", optional: "opcional", notes: "Observações", saveChanges: "Salvar alterações", saveEvent: "Salvar evento", cancel: "Cancelar", upcoming: "Próximos eventos", recent: "Seus 20 eventos mais recentes.", noEvents: "Ainda não há eventos. Adicione um acima para começar.", edit: "Editar", delete: "Excluir", plannerLabel: "PLANEJE SEU DIA", planner: "Plano diário", plannerIntro: "Uma lista curta baseada nas suas prioridades de hoje.", focusQuestion: "No que você quer se concentrar?", focusExample: "Por exemplo: trabalho, saúde ou um dia equilibrado.", yourFocus: "Sua prioridade", focusPlaceholder: "Descreva suas prioridades para hoje", createPlan: "Criar meu plano", yourPlan: "Seu plano", planInstructions: "Marque as tarefas concluídas." },
  "ja-JP": { calendar: "カレンダー", schedule: "予定", calendarIntro: "今後の予定を作成・確認できます。", editEvent: "予定を編集", addEvent: "予定を追加", localTime: "時刻はお使いのタイムゾーンで保存されます", eventTitle: "予定名", location: "場所", starts: "開始", ends: "終了", optional: "任意", notes: "メモ", saveChanges: "変更を保存", saveEvent: "予定を保存", cancel: "キャンセル", upcoming: "今後の予定", recent: "最近の予定20件。", noEvents: "予定はありません。上から追加してください。", edit: "編集", delete: "削除", plannerLabel: "今日の計画", planner: "毎日の計画", plannerIntro: "今日の優先事項に合わせた短いチェックリストを作成します。", focusQuestion: "何に集中しますか？", focusExample: "例：仕事、健康、またはバランスの取れた一日。", yourFocus: "優先事項", focusPlaceholder: "今日の優先事項を入力", createPlan: "計画を作成", yourPlan: "計画", planInstructions: "完了した項目にチェックを付けてください。" },
  "zh-CN": { calendar: "日历", schedule: "日程安排", calendarIntro: "创建并查看即将开始的活动。", editEvent: "编辑活动", addEvent: "添加活动", localTime: "时间将按你的本地时区保存", eventTitle: "活动标题", location: "地点", starts: "开始时间", ends: "结束时间", optional: "可选", notes: "备注", saveChanges: "保存更改", saveEvent: "保存活动", cancel: "取消", upcoming: "即将开始的活动", recent: "最近的20条日历记录。", noEvents: "暂无日历活动，请在上方添加。", edit: "编辑", delete: "删除", plannerLabel: "规划今天", planner: "每日计划", plannerIntro: "根据你今天的重点生成简短清单。", focusQuestion: "你想专注于什么？", focusExample: "例如：工作、健康或平衡的一天。", yourFocus: "今日重点", focusPlaceholder: "描述你今天的优先事项", createPlan: "创建计划", yourPlan: "你的计划", planInstructions: "完成后勾选任务。" },
};

const welcomeMessages = {
  "en-IN": "VoiceMate is ready. Turn on Wake word and say “Hey Voicy”, or click the microphone to dictate a command.",
  "hi-IN": "VoiceMate तैयार है। वेक वर्ड चालू करें और \"Hey Voicy\" बोलें, या माइक्रोफ़ोन से सीधे आदेश दें।",
  "es-ES": "VoiceMate está listo. Activa la palabra de activación y di «Hey Voicy», o pulsa el micrófono para dictar.",
  "fr-FR": "VoiceMate est prêt. Activez le mot de réveil et dites « Hey Voicy », ou utilisez le micro pour dicter.",
  "de-DE": "VoiceMate ist bereit. Aktiviere das Aktivierungswort und sage „Hey Voicy“ oder tippe auf das Mikrofon.",
  "it-IT": "VoiceMate è pronto. Attiva la parola di attivazione e dì «Hey Voicy», oppure tocca il microfono.",
  "pt-BR": "O VoiceMate está pronto. Ative a palavra de ativação e diga “Hey Voicy” ou toque no microfone.",
  "ja-JP": "VoiceMateの準備ができました。ウェイクワードを有効にして「Hey Voicy」と言うか、マイクを押してください。",
  "zh-CN": "VoiceMate 已准备就绪。开启唤醒词并说“Hey Voicy”，或点击麦克风开始语音输入。",
};

const getWelcomeMessage = (language) => welcomeMessages[language] || welcomeMessages["en-IN"];
const wakeAcknowledgements = {
  "en-IN": "Yes, I’m listening.",
  "hi-IN": "जी, बताइए।",
  "es-ES": "Sí, te escucho.",
  "fr-FR": "Oui, je vous écoute.",
  "de-DE": "Ja, ich höre zu.",
  "it-IT": "Sì, ti ascolto.",
  "pt-BR": "Sim, estou ouvindo.",
  "ja-JP": "はい、聞いています。",
  "zh-CN": "好的，我在听。",
};

function App() {
  const [mode, setMode] = useState(() => new URLSearchParams(window.location.search).has("reset_token") ? "reset" : "login");
  const [authNotice, setAuthNotice] = useState("");
  const [activePage, setActivePage] = useState(
    () => (["#profile", "#reminders", "#calendar", "#planner"].includes(window.location.hash) ? window.location.hash.slice(1) : "overview"),
  );
  const [authForm, setAuthForm] = useState(initialForm);
  const [profile, setProfile] = useState(null);
  const [profileDraft, setProfileDraft] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [contactDraft, setContactDraft] = useState({ name: "", phone: "" });
  const [profileStatus, setProfileStatus] = useState("");
  const [availableVoices, setAvailableVoices] = useState([]);
  const [history, setHistory] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [calendarEvents, setCalendarEvents] = useState([]);
  const [calendarDraft, setCalendarDraft] = useState(initialCalendarEvent);
  const [editingCalendarEventId, setEditingCalendarEventId] = useState(null);
  const [plannerPrompt, setPlannerPrompt] = useState("");
  const [dailyPlan, setDailyPlan] = useState(null);
  const [completedPlanTasks, setCompletedPlanTasks] = useState([]);
  const [editingReminderId, setEditingReminderId] = useState(null);
  const [reminderEditDraft, setReminderEditDraft] = useState({ text: "", due_text: "" });
  const [query, setQuery] = useState("");
  const [reminderDraft, setReminderDraft] = useState(initialReminder);
  const [messages, setMessages] = useState([{ role: "assistant", text: getWelcomeMessage("en-IN") }]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [speechProvider, setSpeechProvider] = useState("browser");
  const [voiceLanguage, setVoiceLanguage] = useState("en-IN");
  const [wakeWordStarting, setWakeWordStarting] = useState(false);
  const [wakeWordEnabled, setWakeWordEnabled] = useState(false);
  const [wakeWordListening, setWakeWordListening] = useState(false);
  const [wakeTranscript, setWakeTranscript] = useState("");
  const [reminderNotices, setReminderNotices] = useState([]);
  const [reminderToast, setReminderToast] = useState(null);
  const [notificationPermission, setNotificationPermission] = useState(
    () => ("Notification" in window ? Notification.permission : "unsupported"),
  );
  const recognitionRef = useRef(null);
  const wakeWordRecognitionRef = useRef(null);
  const wakeWordStartedRef = useRef(false);
  const startManualRecognitionRef = useRef(null);
  const wakeWordEnabledRef = useRef(false);
  const wakeCommandPendingRef = useRef(false);
  const wakePhraseHeardRef = useRef(false);
  const manualRecognitionRequestedRef = useRef(false);
  const wakeRecognitionFailedRef = useRef(false);
  const pauseWakeRestartRef = useRef(false);
  const wakeRestartTimerRef = useRef(null);
  const wakeRestartAttemptsRef = useRef(0);
  const porcupineRef = useRef(null);
  const porcupineProcessorRef = useRef(null);
  const porcupineUsingRef = useRef(false);
  const porcupinePreferredRef = useRef(false);
  const sherpaSocketRef = useRef(null);
  const ttsAudioRef = useRef(null);
  const ttsAudioUrlRef = useRef(null);
  const speechGenerationRef = useRef(0);
  const sherpaStreamRef = useRef(null);
  const sherpaAudioContextRef = useRef(null);
  const sherpaProcessorRef = useRef(null);
  const sherpaSourceRef = useRef(null);
  const sherpaRecentAudioRef = useRef([]);
  const sherpaRecentSampleCountRef = useRef(0);
  const sherpaCommandCaptureRef = useRef(null);
  const sherpaCommandCaptureTimerRef = useRef(null);
  const sherpaPreferredRef = useRef(import.meta.env.VITE_WAKEWORD_ENGINE !== "browser");
  const sherpaUsingRef = useRef(false);
  const sherpaReconnectAttemptsRef = useRef(0);
  const sherpaStartingRef = useRef(false);
  const sherpaStartCancelledRef = useRef(false);

  const mediaRecorderRef = useRef(null);
  const recordingChunksRef = useRef([]);
  const recordingStopTimerRef = useRef(null);
  const wakeTranscriptBufferRef = useRef("");
  const lastWakeCommandRef = useRef({ text: "", at: 0 });
  const submitQueryRef = useRef(null);
  const playbackTabRef = useRef(null);
  const reminderAudioContextRef = useRef(null);
  const [token, setToken] = useState(getToken());
  const copy = { ...translations["en-IN"], ...(translations[voiceLanguage] || {}) };
  const scheduleCopy = scheduleTranslations[voiceLanguage] || scheduleTranslations["en-IN"];
  const activeTimezone = profile?.timezone && profile.timezone !== "UTC" ? profile.timezone : timezoneName();
  wakeWordEnabledRef.current = wakeWordEnabled;
  const configuredWakeWordRef = useRef("");
  configuredWakeWordRef.current = profile?.wake_word || "";
  const preferredVoiceRef = useRef("");
  preferredVoiceRef.current = profile?.preferred_voice || "";
  const pendingReminders = reminders
    .filter((reminder) => !reminder.completed)
    .sort((left, right) => {
      if (!left.due_at) return right.due_at ? 1 : right.id - left.id;
      if (!right.due_at) return -1;
      return new Date(left.due_at) - new Date(right.due_at);
    });
  const completedReminders = reminders
    .filter((reminder) => Boolean(reminder.completed))
    .sort((left, right) => right.id - left.id);
  const sarvamVoiceOptions = profileDraft?.language === "hi-IN"
    ? [
      { value: "ritu_hi_customer", label: "Female — Ritu (Hindi)" },
      { value: "shubh_hi_customer", label: "Male — Shubh (Hindi)" },
    ]
    : [
      { value: "simran_en_customer", label: "Female — Simran (English)" },
      { value: "shubh_en_recovery", label: "Male — Shubh (English)" },
    ];
  const sarvamLanguageSupported = ["hi-IN", "en-IN"].includes(profileDraft?.language);

  useEffect(() => {
    if (activePage === "profile" && profile && !profileDraft) {
      setProfileDraft({ ...profile });
    }
  }, [activePage, profile, profileDraft]);

  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return undefined;
    const updateVoices = () => setAvailableVoices(synth.getVoices());
    updateVoices();
    synth.addEventListener?.("voiceschanged", updateVoices);
    return () => synth.removeEventListener?.("voiceschanged", updateVoices);
  }, []);

  useEffect(() => () => {
    speechGenerationRef.current += 1;
    window.speechSynthesis?.cancel();
    ttsAudioRef.current?.pause();
    if (ttsAudioUrlRef.current) URL.revokeObjectURL(ttsAudioUrlRef.current);
  }, []);

  const stopWakeWordListener = () => {
    try {
      wakeWordRecognitionRef.current?.stop();
    } catch (error) {
      if (error.name !== "InvalidStateError") {
        console.error("Wake-word listener stop failed:", error);
      }
    }
  };

  const stopSherpaWakeListener = async () => {
    const socket = sherpaSocketRef.current;
    sherpaSocketRef.current = null;
    sherpaUsingRef.current = false;
    sherpaStartCancelledRef.current = true;
    window.clearTimeout(sherpaCommandCaptureTimerRef.current);
    if (socket && socket.readyState < WebSocket.CLOSING) {
      try { socket.close(1000, "VoiceMate paused"); } catch (error) { console.warn("Wake socket close failed:", error); }
    }
    if (sherpaProcessorRef.current) {
      sherpaProcessorRef.current.onaudioprocess = null;
      if (sherpaProcessorRef.current.port) {
        sherpaProcessorRef.current.port.onmessage = null;
        try { sherpaProcessorRef.current.port.close(); } catch { /* already closed */ }
      }
      try { sherpaProcessorRef.current.disconnect(); } catch { /* already disconnected */ }
      sherpaProcessorRef.current = null;
    }
    if (sherpaSourceRef.current) {
      try { sherpaSourceRef.current.disconnect(); } catch { /* already disconnected */ }
      sherpaSourceRef.current = null;
    }
    if (sherpaStreamRef.current) {
      sherpaStreamRef.current.getTracks().forEach((track) => track.stop());
      sherpaStreamRef.current = null;
    }
    if (sherpaAudioContextRef.current) {
      const context = sherpaAudioContextRef.current;
      sherpaAudioContextRef.current = null;
      try { await context.close(); } catch { /* context already closed */ }
    }
  };

  const startSherpaWakeListener = async () => {
    if (!token || !navigator.mediaDevices?.getUserMedia || !window.isSecureContext) return false;
    if (sherpaUsingRef.current || sherpaStartingRef.current) return true;
    sherpaStartingRef.current = true;
    sherpaStartCancelledRef.current = false;
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: { ideal: 1 },
          sampleRate: { ideal: 16000 },
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: true,
        },
      });
      if (!wakeWordEnabledRef.current || sherpaStartCancelledRef.current) {
        mediaStream.getTracks().forEach((track) => track.stop());
        return false;
      }
      sherpaStreamRef.current = mediaStream;
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) throw new Error("Web Audio is not supported by this browser.");
      const audioContext = new AudioContextClass();
      sherpaAudioContextRef.current = audioContext;
      if (audioContext.state === "suspended") await audioContext.resume();
      if (!wakeWordEnabledRef.current || sherpaStartCancelledRef.current) {
        await stopSherpaWakeListener();
        return false;
      }

      const apiUrl = new URL(API_BASE, window.location.href);
      apiUrl.protocol = apiUrl.protocol === "https:" ? "wss:" : "ws:";
      apiUrl.pathname = `${apiUrl.pathname.replace(/\/$/, "")}/api/voice/wake`;
      apiUrl.search = "";
      const socket = new WebSocket(apiUrl.toString());
      sherpaSocketRef.current = socket;
      socket.binaryType = "arraybuffer";

      const source = audioContext.createMediaStreamSource(mediaStream);
      const silentGain = audioContext.createGain();
      silentGain.gain.value = 0;
      sherpaSourceRef.current = source;
      silentGain.connect(audioContext.destination);
      const finishWakeCommandCapture = async () => {
        const capture = sherpaCommandCaptureRef.current;
        if (!capture || capture.processing) return;
        capture.processing = true;
        sherpaCommandCaptureRef.current = null;
        window.clearTimeout(sherpaCommandCaptureTimerRef.current);
        try {
          const sampleCount = capture.chunks.reduce((total, chunk) => total + chunk.length, 0);
          const samples = new Float32Array(sampleCount);
          let offset = 0;
          capture.chunks.forEach((chunk) => { samples.set(chunk, offset); offset += chunk.length; });
          sherpaRecentAudioRef.current = [];
          sherpaRecentSampleCountRef.current = 0;
          if (samples.length < 16000 / 2) throw new Error("No command audio was captured after the wake word. Please try again.");
          await stopSherpaWakeListener();
          const form = new FormData();
          form.append("audio", encodeFloat32AsWav(samples), "wake-command.wav");
          const result = await request(
            `/api/voice/transcribe?language=${encodeURIComponent(capture.language)}`,
            { method: "POST", body: form },
            true,
          );
          const transcript = (result.transcript || "").trim();
          if (!transcript) throw new Error("I heard the wake word but could not understand the command. Please say it again.");
          setQuery(transcript);
          await submitQueryRef.current?.(transcript);
} catch (error) {
          setError(error.message || "Could not understand the voice command after the wake word.");
        } finally {
          setIsListening(false);
          pauseWakeRestartRef.current = false;
          if (wakeWordEnabledRef.current) scheduleWakeWordRestart(350);
        }
      };
      const sendWakeAudio = (mono) => {
        const resampled = resampleMonoFloat32(mono, audioContext.sampleRate, 16000);
        if (!resampled?.length) return;

        const recentAudio = sherpaRecentAudioRef.current;
        recentAudio.push(resampled);
        sherpaRecentSampleCountRef.current += resampled.length;
        while (sherpaRecentSampleCountRef.current > 16000 * 8 && recentAudio.length > 1) {
          sherpaRecentSampleCountRef.current -= recentAudio.shift().length;
        }

        const capture = sherpaCommandCaptureRef.current;
        if (capture) {
          capture.chunks.push(resampled);
          let energy = 0;
          for (let index = 0; index < resampled.length; index += 1) energy += resampled[index] * resampled[index];
          const rms = Math.sqrt(energy / resampled.length);
          const now = Date.now();
          if (rms > 0.012) capture.lastVoiceAt = now;
          if (now - capture.startedAt >= 1800 && now - capture.lastVoiceAt >= 900) {
            void finishWakeCommandCapture();
          }
        }

        if (socket.readyState === WebSocket.OPEN && socket.bufferedAmount <= 128 * 1024) {
          socket.send(resampled.slice().buffer);
        }
      };
      let processor;
      if (audioContext.audioWorklet && typeof AudioWorkletNode !== "undefined") {
        // AudioWorklet captures off the UI thread. It batches short blocks so
        // the main thread only receives ~40 ms audio packets, not every 128-frame quantum.
        const workletSource = `
          class VoiceMateWakeCapture extends AudioWorkletProcessor {
            constructor() { super(); this.parts = []; this.length = 0; }
            process(inputs) {
              const channel = inputs[0] && inputs[0][0];
              if (channel && channel.length) {
                const copy = channel.slice();
                this.parts.push(copy);
                this.length += copy.length;
                if (this.length >= 2048) {
                  const merged = new Float32Array(this.length);
                  let offset = 0;
                  for (const part of this.parts) { merged.set(part, offset); offset += part.length; }
                  this.port.postMessage(merged, [merged.buffer]);
                  this.parts = []; this.length = 0;
                }
              }
              return true;
            }
          }
          registerProcessor("voicemate-wake-capture", VoiceMateWakeCapture);
        `;
        const workletUrl = URL.createObjectURL(new Blob([workletSource], { type: "application/javascript" }));
        try {
          await audioContext.audioWorklet.addModule(workletUrl);
          processor = new AudioWorkletNode(audioContext, "voicemate-wake-capture", {
            numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1],
          });
          processor.port.onmessage = (event) => sendWakeAudio(event.data);
        } catch (workletError) {
          console.warn("AudioWorklet unavailable; using compatibility audio capture:", workletError);
          processor = audioContext.createScriptProcessor(4096, 1, 1);
          processor.onaudioprocess = (event) => sendWakeAudio(event.inputBuffer.getChannelData(0));
        } finally {
          URL.revokeObjectURL(workletUrl);
        }
      } else {
        processor = audioContext.createScriptProcessor(4096, 1, 1);
        processor.onaudioprocess = (event) => sendWakeAudio(event.inputBuffer.getChannelData(0));
      }
      sherpaProcessorRef.current = processor;
      source.connect(processor);
      processor.connect(silentGain);

      const connected = await new Promise((resolve) => {
        let settled = false;
        const finish = (value) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timeout);
          resolve(value);
        };
        const timeout = window.setTimeout(() => finish(false), 9000);
        socket.onopen = () => socket.send(JSON.stringify({ token }));
        socket.onmessage = (event) => {
          let message;
          try { message = JSON.parse(event.data); } catch { return; }
          if (message.type === "ready") {
            sherpaReconnectAttemptsRef.current = 0;
            sherpaUsingRef.current = true;
            setWakeWordStarting(false);
            setWakeWordListening(true);
            setWakeTranscript("Listening for “Hey Voicy”");
            finish(true);
          } else if (message.type === "wake") {
            finish(true);
            if (!wakeWordEnabledRef.current || pauseWakeRestartRef.current) return;
            pauseWakeRestartRef.current = true;
            setWakeWordListening(false);
            setWakeTranscript("Hey Voicy detected — listening for your command");
            setIsListening(true);
            const now = Date.now();
            sherpaCommandCaptureRef.current = {
              chunks: [...sherpaRecentAudioRef.current],
              startedAt: now,
              lastVoiceAt: now,
              language: voiceLanguage,
            };
            sherpaRecentAudioRef.current = [];
            sherpaRecentSampleCountRef.current = 0;
            window.clearTimeout(sherpaCommandCaptureTimerRef.current);
            sherpaCommandCaptureTimerRef.current = window.setTimeout(() => {
              void finishWakeCommandCapture();
            }, 10000);
          } else if (message.type === "error") {
            setError(`${message.message} Using browser fallback if available.`);
            finish(false);
          }
        };
        socket.onerror = () => finish(false);
        socket.onclose = (event) => {
          if (sherpaSocketRef.current !== socket) return;
          sherpaSocketRef.current = null;
          sherpaUsingRef.current = false;
          if (!settled) finish(false);
          if (wakeWordEnabledRef.current && !pauseWakeRestartRef.current) {
            const maxReconnectAttempts = 3;
            if (sherpaPreferredRef.current && sherpaReconnectAttemptsRef.current < maxReconnectAttempts) {
              sherpaReconnectAttemptsRef.current += 1;
              const delay = 500 * (2 ** (sherpaReconnectAttemptsRef.current - 1));
              setWakeWordListening(false);
              setWakeWordStarting(true);
              setError("");
              void stopSherpaWakeListener().finally(() => {
                window.clearTimeout(wakeRestartTimerRef.current);
                wakeRestartTimerRef.current = window.setTimeout(() => {
                  if (wakeWordEnabledRef.current && !pauseWakeRestartRef.current) {
                    void startSherpaWakeListener();
                  }
                }, delay);
              });
              return;
            }
            sherpaPreferredRef.current = false;
            void stopSherpaWakeListener();
            if (window.SpeechRecognition || window.webkitSpeechRecognition) {
              setError(event?.reason
                ? `Wake-word service unavailable (${event.reason}). Using browser speech recognition.`
                : "Wake-word service unavailable after reconnect attempts. Using browser speech recognition.");
              startWakeWordListener();
            } else {
              setWakeWordListening(false);
              setError(event?.reason
                ? `Wake-word service unavailable (${event.reason}); browser speech recognition is unavailable.`
                : "Wake-word service disconnected and browser speech recognition is unavailable.");
            }
          }
        };
      });
      if (!connected) {
        await stopSherpaWakeListener();
        return false;
      }
      return true;
    } catch (error) {
      console.warn("sherpa-onnx wake-word engine unavailable:", error);
      await stopSherpaWakeListener();
      return false;
    } finally {
      sherpaStartingRef.current = false;
    }
  };

  const stopPorcupineWakeListener = async () => {
    const engine = porcupineRef.current;
    const processor = porcupineProcessorRef.current;
    porcupineRef.current = null;
    porcupineProcessorRef.current = null;
    porcupineUsingRef.current = false;
    if (engine && processor) {
      try { await processor.unsubscribe(engine); } catch (error) { console.warn("Porcupine unsubscribe failed:", error); }
      try { engine.release?.(); } catch (error) { console.warn("Porcupine release failed:", error); }
      try { engine.terminate?.(); } catch (error) { console.warn("Porcupine terminate failed:", error); }
    }
  };

  const startPorcupineWakeListener = async () => {
    const accessKey = import.meta.env.VITE_PICOVOICE_ACCESS_KEY;
    const keywordPath = import.meta.env.VITE_PICOVOICE_KEYWORD_PATH;
    const modelPath = import.meta.env.VITE_PICOVOICE_MODEL_PATH;
    if (!accessKey || !keywordPath || !modelPath) return false;
    try {
      const [{ PorcupineWorker }, { WebVoiceProcessor }] = await Promise.all([
        import("@picovoice/porcupine-web"),
        import("@picovoice/web-voice-processor"),
      ]);
      const keyword = { publicPath: keywordPath, label: configuredWakeWordRef.current || "VoiceMate" };
      const engine = await PorcupineWorker.create(
        accessKey,
        keyword,
        async () => {
          if (!wakeWordEnabledRef.current || pauseWakeRestartRef.current) return;
          pauseWakeRestartRef.current = true;
          setWakeTranscript(configuredWakeWordRef.current || "Wake word detected");
          const acknowledgement = wakeAcknowledgements[voiceLanguage] || wakeAcknowledgements["en-IN"];
          setMessages((current) => [...current, { role: "assistant", text: acknowledgement }]);
          await stopPorcupineWakeListener();
          pauseWakeRestartRef.current = false;
          startManualRecognitionRef.current?.();
        },
        { publicPath: modelPath },
      );
      await WebVoiceProcessor.subscribe(engine);
      porcupineRef.current = engine;
      porcupineProcessorRef.current = WebVoiceProcessor;
      porcupineUsingRef.current = true;
      setWakeWordStarting(false);
      setWakeWordListening(true);
      return true;
    } catch (error) {
      console.warn("Porcupine could not start; using browser wake-word fallback:", error);
      await stopPorcupineWakeListener();
      porcupinePreferredRef.current = false;
      return false;
    }
  };

  const startWakeWordListener = () => {
    if (
      !wakeWordEnabledRef.current
      || wakeRecognitionFailedRef.current
      || !wakeWordRecognitionRef.current
      || wakeWordStartedRef.current
    ) return;
    if (porcupineUsingRef.current) return;
    window.clearTimeout(wakeRestartTimerRef.current);
    try {
      wakeWordStartedRef.current = true;
      wakeWordRecognitionRef.current?.start();
    } catch (error) {
      wakeWordStartedRef.current = error.name === "InvalidStateError";
      if (error.name !== "InvalidStateError") {
        wakeWordEnabledRef.current = false;
        setWakeWordEnabled(false);
        setWakeWordStarting(false);
        setWakeWordListening(false);
        setError("Could not start wake-word listening. Check browser microphone permissions and try again.");
      }
    }
  };

  const restartWakeWordListener = () => {
    if (!wakeWordEnabledRef.current || pauseWakeRestartRef.current) return;
    if (sherpaPreferredRef.current || sherpaUsingRef.current) {
      void startSherpaWakeListener().then((started) => {
        if (!started && wakeWordEnabledRef.current) {
          sherpaPreferredRef.current = false;
          if (window.SpeechRecognition || window.webkitSpeechRecognition) startWakeWordListener();
          else setError("Install the sherpa-onnx model on the backend or use Chrome/Edge speech recognition.");
        }
      });
    } else if (porcupinePreferredRef.current || porcupineUsingRef.current) {
      void startPorcupineWakeListener();
    } else {
      startWakeWordListener();
    }
  };

  // Browser speech services can end sessions without warning. Use a small
  // exponential backoff instead of hammering start() every 300 ms; this avoids
  // InvalidStateError loops and gives transient network/service failures time
  // to recover. The user can still stop listening immediately.
  const scheduleWakeWordRestart = (minimumDelay = 450) => {
    if (!wakeWordEnabledRef.current || pauseWakeRestartRef.current || wakeRecognitionFailedRef.current) return;
    window.clearTimeout(wakeRestartTimerRef.current);
    const delay = Math.max(minimumDelay, Math.min(450 * (2 ** wakeRestartAttemptsRef.current), 5000));
    wakeRestartAttemptsRef.current = Math.min(wakeRestartAttemptsRef.current + 1, 4);
    wakeRestartTimerRef.current = window.setTimeout(() => {
      if (wakeWordEnabledRef.current && !pauseWakeRestartRef.current) restartWakeWordListener();
    }, delay);
  };

  const authHeaders = useMemo(
    () => ({
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    }),
    [token]
  );
