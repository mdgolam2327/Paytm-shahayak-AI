import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
const url = import.meta.env.VITE_SUPABASE_URL?.trim() || "";
const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || "";
export const demo = !url && !key;
export const local =
  typeof location === "undefined" ||
  ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
export const configError = demo
  ? !local
    ? "Hosted sign-in requires Supabase configuration."
    : ""
  : !/^https:\/\/[a-z0-9.-]+$/i.test(url) ||
      !key ||
      key.startsWith("sb_secret_")
    ? "Check the public Supabase URL and anonymous key."
    : "";
const client =
  !demo && !configError
    ? createClient(url, key, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
      })
    : null;
export const phoneSchema = z.string().regex(/^[6-9]\d{9}$/);
export const maskPhone = (phone: string) => "+91 •••••• " + phone.slice(-4);
export const purpose = z.enum([
  "voice_assistant",
  "doc_scan",
  "fraud_shield",
  "weekly_check",
]);
export const consentSchema = z.object({ purpose, is_granted: z.boolean() });
export type Purpose = z.infer<typeof purpose>;
export type Profile = { masked: string };
let challenge: { phone: string; expires: number; attempts: number } | undefined;
export const sandboxCode = "246810";
export async function sendCode(number: string, register: boolean) {
  if (configError) throw Error(configError);
  const phone = "+91" + phoneSchema.parse(number);
  if (client) {
    const { error } = await client.auth.signInWithOtp({
      phone,
      options: { shouldCreateUser: register },
    });
    if (error)
      throw Error(
        "SMS unavailable. Check the number, account and SMS settings. For local testing, clear both Supabase settings in each app and restart.",
      );
  } else challenge = { phone, expires: Date.now() + 120000, attempts: 0 };
}
export function clearChallenge() {
  challenge = undefined;
}
export async function verifyCode(
  number: string,
  code: string,
): Promise<Profile> {
  if (configError) throw Error(configError);
  const phone = "+91" + phoneSchema.parse(number);
  const invalid = () =>
    Error("Incorrect or expired code. Check the digits or request a new code.");
  if (!/^\d{6}$/.test(code)) throw invalid();
  if (client) {
    const { data, error } = await client.auth.verifyOtp({
      phone,
      token: code,
      type: "sms",
    });
    if (error || !data.user?.phone || !data.session) throw invalid();
    return { masked: maskPhone(data.user.phone) };
  }
  if (
    !challenge ||
    challenge.phone !== phone ||
    challenge.expires <= Date.now() ||
    ++challenge.attempts > 5 ||
    code !== sandboxCode
  )
    throw invalid();
  clearChallenge();
  const profile={masked:maskPhone(phone)};
  if(local && demo && typeof window!=="undefined"){
    try{localStorage.setItem(demoKey,phone.slice(-4))}catch{}
  }
  return profile;
}
const demoKey="rakshak.local-demo.v1";
export async function restoreProfile():Promise<Profile|null>{
 if(configError)return null;
 if(client){
  const {data,error}=await client.auth.getSession();
  if(error)throw error;
  if(!data.session)return null;
  const check=await client.auth.getUser();
  if(check.error){
    if(check.error.status===401||check.error.status===403)return null;
    throw check.error
  }
  return check.data.user?.phone?{masked:maskPhone(check.data.user.phone)}:null
 }
 if(local&&demo&&typeof window!=="undefined"){
  try{const last=localStorage.getItem(demoKey);if(last&&/^[0-9]{4}$/.test(last))return {masked:maskPhone(last)}}catch{}
 }
 return null
}
export function watchLogout(onEnd: () => void) {
  const sub = client?.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT") onEnd();
  });
  const sync=(e:StorageEvent)=>{if((e.key===demoKey||e.key===null)&&!e.newValue)onEnd()};
  if(local&&demo)window.addEventListener("storage",sync);
  return ()=>{sub?.data.subscription.unsubscribe();window.removeEventListener("storage",sync)};
}
export async function logout() {
  clearChallenge();
  if(client){
    const {error}=await client.auth.signOut({scope:"local"});
    if(error)throw error
  }else if(local&&demo&&typeof window!=="undefined") localStorage.removeItem(demoKey);
}
export async function authorizedFetch(url: string, init: RequestInit) {
  if (configError) throw Error(configError);
  const headers = new Headers(init.headers);
  if (client) {
    const { data } = await client.auth.getSession();
    if (!data.session) throw Error("Please sign in again.");
    headers.set("Authorization", "Bearer " + data.session.access_token);
  }
  return fetch(url, {
    ...init,
    headers,
    redirect: "error",
    cache: "no-store",
    credentials: "omit",
  });
}
export async function readOwnConsents() {
  if (!client) return null;
  const { data, error } = await client
    .from("consent_ledger")
    .select("purpose,is_granted");
  if (error)
    throw Error(
      "Could not load your consent settings. Check the database setup.",
    );
  return z.array(consentSchema).parse(data);
}
