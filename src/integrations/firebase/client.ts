import { initializeApp, getApps, type FirebaseOptions } from "firebase/app";
import { connectAuthEmulator, getAuth, GoogleAuthProvider } from "firebase/auth";

const env = import.meta.env;
const firebaseConfig: FirebaseOptions = {};
const fields = {
  apiKey: "VITE_FIREBASE_API_KEY",
  authDomain: "VITE_FIREBASE_AUTH_DOMAIN",
  projectId: "VITE_FIREBASE_PROJECT_ID",
  storageBucket: "VITE_FIREBASE_STORAGE_BUCKET",
  messagingSenderId: "VITE_FIREBASE_MESSAGING_SENDER_ID",
  appId: "VITE_FIREBASE_APP_ID",
  measurementId: "VITE_FIREBASE_MEASUREMENT_ID",
} as const;

for (const key of Object.keys(fields) as Array<keyof typeof fields>) {
  const value = env[fields[key]];
  if (typeof value === "string" && value) firebaseConfig[key] = value;
}

const app = firebaseConfig.apiKey ? (getApps()[0] ?? initializeApp(firebaseConfig)) : null;

export const firebaseAuth = app ? getAuth(app) : null;
function makeParticipantAuth() {
  if (env['VITE_YDS_REHEARSAL'] !== "true" || typeof window === "undefined") return firebaseAuth;
  const name = "mp-rehearsal";
  const participantApp = getApps().find(item => item.name === name) ?? initializeApp({
    projectId:"demo-yds-rehearsal", apiKey:"demo-rehearsal-key", appId:"demo-yds-participants"
  },name);
  const auth = getAuth(participantApp);
  if (!auth.emulatorConfig) connectAuthEmulator(auth, "http://127.0.0.1:9099", {disableWarnings:true});
  return auth;
}
export const participantAuth = makeParticipantAuth();
export const googleProvider = new GoogleAuthProvider();

if (app && typeof window !== "undefined") {
  void import("firebase/analytics")
    .then(({ getAnalytics }) => getAnalytics(app))
    .catch(() => undefined);
}
