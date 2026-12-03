export const albumTree = [
  {
    id: "family",
    name: "Familie",
    children: [
      { id: "family-2026", name: "Familienzeit", children: [] },
      { id: "children", name: "Kinder", children: [] },
    ],
  },
  {
    id: "travel",
    name: "Reisen",
    children: [
      {
        id: "tyrol",
        name: "Sommer in Tirol",
        children: [{ id: "mountain-lake", name: "Am See", children: [] }],
      },
      { id: "weekend", name: "Wochenendtrips", children: [] },
    ],
  },
  { id: "everyday", name: "Alltag", children: [] },
];

export const initialPhotos = [
  {
    id: 1,
    title: "Morgen am See",
    albumIds: ["mountain-lake"],
    date: "Heute",
    image:
      "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1000&q=85",
    favorite: true,
  },
  {
    id: 2,
    title: "Ein ruhiger Weg",
    albumIds: ["everyday"],
    date: "Gestern",
    image:
      "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1000&q=85",
    favorite: false,
  },
  {
    id: 3,
    title: "Bergluft",
    albumIds: ["tyrol"],
    date: "12. Oktober",
    image:
      "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1000&q=85",
    favorite: true,
  },
  {
    id: 4,
    title: "Goldene Stunde",
    albumIds: ["weekend"],
    date: "10. Oktober",
    image:
      "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1000&q=85",
    favorite: false,
    shared: true,
    sharedAlbumId: "weekend",
    sharedBy: "Lukas",
  },
  {
    id: 5,
    title: "Ein Nachmittag zusammen",
    albumIds: ["family-2026"],
    date: "8. Oktober",
    image:
      "https://images.unsplash.com/photo-1511895426328-dc8714191300?auto=format&fit=crop&w=1000&q=85",
    favorite: true,
  },
  {
    id: 6,
    title: "Am Waldrand",
    albumIds: ["tyrol"],
    date: "7. Oktober",
    image:
      "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=1000&q=85",
    favorite: false,
    shared: true,
    sharedAlbumId: "tyrol",
    sharedBy: "Mia",
  },
  {
    id: 7,
    title: "Kleine Entdecker",
    albumIds: ["children"],
    date: "5. Oktober",
    image:
      "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=1000&q=85",
    favorite: false,
  },
  {
    id: 8,
    title: "Bergpfad",
    albumIds: ["weekend"],
    date: "3. Oktober",
    image:
      "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1000&q=85",
    favorite: false,
  },
  {
    id: 9,
    title: "Abendlicht",
    albumIds: ["everyday"],
    date: "1. Oktober",
    image:
      "https://images.unsplash.com/photo-1473116763249-2faaef81ccda?auto=format&fit=crop&w=1000&q=85",
    favorite: true,
  },
  {
    id: 10,
    title: "Unser Lieblingsplatz",
    albumIds: ["family-2026"],
    date: "28. September",
    image:
      "https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?auto=format&fit=crop&w=1000&q=85",
    favorite: false,
    shared: true,
    sharedAlbumId: "family-2026",
    sharedBy: "Anna",
  },
  {
    id: 11,
    title: "Nebel im Tal",
    albumIds: ["tyrol"],
    date: "24. September",
    image:
      "https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=1000&q=85",
    favorite: false,
  },
  {
    id: 12,
    title: "Unterwegs",
    albumIds: ["weekend"],
    date: "20. September",
    image:
      "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1000&q=85",
    favorite: true,
  },
].map((photo, index) => {
  const sizes = [
    4_812_900, 2_104_700, 6_240_100, 3_825_400, 5_106_200, 2_980_000,
    3_414_800, 7_221_600, 4_090_300, 6_832_500, 3_704_200, 5_531_100,
  ];
  const tags = [
    ["See", "Morgenlicht", "Tirol"],
    ["Wald", "Natur", "Spaziergang"],
    ["Berge", "Reise", "Tirol"],
    ["Sonnenuntergang", "Reise"],
    ["Familie", "Ausflug"],
    ["Wald", "Tirol", "Natur"],
    ["Familie", "Kinder"],
    ["Berge", "Wanderung"],
    ["Abendlicht", "Natur"],
    ["Familie", "Camping"],
    ["Nebel", "Tirol"],
    ["Reise", "Landschaft"],
  ];
  const hashPrefix = (index + 1).toString(16).padStart(2, "0");

  return {
    ...photo,
    filename: `${photo.title}.jpg`,
    capturedAt: `2026-10-${String(20 - index).padStart(2, "0")}T09:30:00Z`,
    sizeBytes: sizes[index],
    mimeType: "image/jpeg",
    sha256: hashPrefix.repeat(32),
    tags: tags[index],
  };
});

export const recentlySharedAlbums = [
  {
    id: "family-2026",
    name: "Familienzeit",
    sharedBy: "Anna",
    activity: "vor 2 Std. geteilt",
    image:
      "https://images.unsplash.com/photo-1511895426328-dc8714191300?auto=format&fit=crop&w=700&q=80",
  },
  {
    id: "weekend",
    name: "Wochenendtrips",
    sharedBy: "Lukas",
    activity: "gestern geteilt",
    image:
      "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=700&q=80",
  },
  {
    id: "tyrol",
    name: "Sommer in Tirol",
    sharedBy: "Mia",
    activity: "vor 3 Tagen geteilt",
    image:
      "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=700&q=80",
  },
];

export const utilityActions = [
  { label: "Fotos hinzufügen", icon: "upload", upload: true },
  { label: "Speicher & Abo", icon: "storage" },
  { label: "Geräte & Sync", icon: "devices" },
  { label: "Einstellungen", icon: "settings" },
  { label: "Hilfe & Support", icon: "help" },
];

export const latestNotification = {
  title: "Anna hat neue Fotos geteilt",
  detail: "Familienzeit · vor 2 Std.",
};

export const adminMetrics = [
  { label: "Aktive Jobs", value: "2", change: "1 Upload · 1 Sync", icon: "upload" },
  { label: "Nutzer", value: "8", change: "6 aktiv · 2 offline", icon: "shared" },
  { label: "Aktive Share-Links", value: "3", change: "Alle erreichbar", icon: "albums" },
  { label: "Systemstatus", value: "Online", change: "Seit 14 Tagen aktiv", icon: "devices" },
];

export const adminUsers = [
  { id: 1, initials: "AK", name: "Anna Keller", email: "anna.keller@example.at", joined: "10. Okt. 2026", lastSeen: "Jetzt", lastSeenRank: 0, status: "Online", color: "coral", storage: 18.4, photos: 1240, albums: 12, role: "Nutzer" },
  { id: 2, initials: "LM", name: "Lukas Mayer", email: "lukas.mayer@example.at", joined: "2. Okt. 2026", lastSeen: "vor 4 Min.", lastSeenRank: 4, status: "Synchronisiert", color: "amber", storage: 9.8, photos: 682, albums: 8, role: "Nutzer" },
  { id: 3, initials: "MS", name: "Mia Schneider", email: "mia.schneider@example.at", joined: "21. Sep. 2026", lastSeen: "vor 26 Min.", lastSeenRank: 26, status: "Online", color: "sage", storage: 24.1, photos: 2186, albums: 17, role: "Nutzer" },
  { id: 4, initials: "TB", name: "Tom Berger", email: "tom.berger@example.at", joined: "15. Aug. 2026", lastSeen: "gestern", lastSeenRank: 1440, status: "Offline", color: "plum", storage: 3.2, photos: 204, albums: 4, role: "Nutzer" },
  { id: 5, initials: "JW", name: "Julia Weber", email: "julia.weber@example.at", joined: "8. Aug. 2026", lastSeen: "vor 2 Std.", lastSeenRank: 120, status: "Synchronisiert", color: "coral", storage: 12.6, photos: 932, albums: 10, role: "Nutzer" },
  { id: 6, initials: "FB", name: "Felix Bauer", email: "felix.bauer@example.at", joined: "12. Jul. 2026", lastSeen: "vor 3 Tagen", lastSeenRank: 4320, status: "Offline", color: "amber", storage: 1.7, photos: 118, albums: 2, role: "Nutzer" },
  { id: 7, initials: "NB", name: "Nora Brandt", email: "nora.brandt@example.at", joined: "5. Jul. 2026", lastSeen: "Jetzt", lastSeenRank: 0, status: "Online", color: "sage", storage: 16.3, photos: 1458, albums: 14, role: "Nutzer" },
  { id: 8, initials: "PS", name: "Paul Steiner", email: "paul.steiner@example.at", joined: "18. Jun. 2026", lastSeen: "vor 8 Min.", lastSeenRank: 8, status: "Online", color: "plum", storage: 7.5, photos: 510, albums: 6, role: "Admin" },
];

export const adminJobs = [
  { id: "upload-anna", user: "Anna Keller", detail: "Lädt 186 Bilder hoch · Familienurlaub", amount: "1,2 GB", progress: 68, icon: "upload", color: "coral" },
  { id: "sync-lukas", user: "Lukas Mayer", detail: "Synchronisiert 248 Fotos", amount: "324 MB", progress: 42, icon: "devices", color: "amber" },
];

export const adminShareLinks = [
  { album: "Familienurlaub", owner: "Anna Keller", access: "Link · Passwort", views: "12 Aufrufe", status: "Aktiv" },
  { album: "Sommer in Tirol", owner: "Mia Schneider", access: "Freunde", views: "8 Aufrufe", status: "Aktiv" },
  { album: "Wochenendtrip", owner: "Lukas Mayer", access: "Link", views: "3 Aufrufe", status: "Aktiv" },
];

export const adminResources = [
  { label: "Prozessor", detail: "4 Kerne", value: "34 %", percent: 34, color: "cpu" },
  { label: "Arbeitsspeicher", detail: "10,9 von 16 GB", value: "68 %", percent: 68, color: "memory" },
  { label: "Speicherplatz", detail: "2,4 von 4 TB", value: "60 %", percent: 60, color: "disk" },
  { label: "Netzwerk", detail: "Upload / Download", value: "42 / 128 Mb/s", percent: 47, color: "network" },
];
