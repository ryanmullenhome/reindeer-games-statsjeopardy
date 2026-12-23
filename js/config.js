/**
 * Reindeer Games: Christmas Geometry Jeopardy — Configuration
 *
 * 1) MULTIPLAYER SYNC (for GitHub Pages hosting):
 *    - Zero-Config Online Mode: Leave `firebaseConfig.databaseURL` empty ("") to use
 *      PeerJS WebRTC + Local BroadcastChannel automatically.
 *    - Firebase Realtime Database (Recommended for strict school Wi-Fi / 25+ Chromebooks):
 *      Paste your free Firebase databaseURL below (or in the Teacher Sync Settings modal).
 *
 * 2) GOOGLE SHEETS PERFORMANCE LOGGING (optional):
 *    - Paste your Google Apps Script Web App URL below (or in the Teacher Google Sheets modal)
 *      to automatically record every student's answers and accuracy to your Google Sheet!
 *    - See `google-apps-script.gs` and `README.md` for the 2-minute setup.
 */
window.REINDEER_CONFIG = {
  // Optional Firebase Realtime Database URL
  firebaseConfig: {
    apiKey: "",
    authDomain: "",
    databaseURL: "",
    projectId: ""
  },

  // Optional Google Apps Script Web App URL (e.g., "https://script.google.com/macros/s/.../exec")
  googleSheetsWebhookUrl: "",

  // Default festive room code pool (4 characters)
  festiveCodes: [
    "SNOW", "XMAS", "STAR", "BELL", "GIFT", "TREE", "SLED", "NOEL",
    "YULE", "GOLD", "PINE", "GLOW", "ELF1", "HOHO", "MINT", "COZY",
    "WRAP", "JOY5", "WISH", "COLD", "RUDY", "DASH", "PRNC", "VIXN"
  ],

  // Default teams (2 to 6 teams supported)
  defaultTeams: [
    { id: "team-1", name: "Team Dasher", color: "#DC2626", emoji: "🦌", score: 0 },
    { id: "team-2", name: "Team Blitzen", color: "#16A34A", emoji: "🎄", score: 0 },
    { id: "team-3", name: "Team Comet", color: "#D97706", emoji: "⭐", score: 0 },
    { id: "team-4", name: "Team Rudolph", color: "#2563EB", emoji: "❄️", score: 0 }
  ],

  // Preset color palette for adding new teams
  teamPalette: [
    { color: "#DC2626", emoji: "🦌" },
    { color: "#16A34A", emoji: "🎄" },
    { color: "#D97706", emoji: "⭐" },
    { color: "#2563EB", emoji: "❄️" },
    { color: "#9333EA", emoji: "🎁" },
    { color: "#0D9488", emoji: "⛄" }
  ]
};
