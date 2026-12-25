import { supabase } from "./supabase";
const api = import.meta.env.VITE_API_URL || "http://localhost:5000";
export const demoBase = "/api/role-demo";
export async function request(path, body, accessToken) {
  const live = !!accessToken;
  const response = await fetch((live ? api + "/api/access" : demoBase) + path, {
    method: body ? "POST" : "GET",
    headers: live
      ? { Authorization: "Bearer " + accessToken }
      : {
          "X-AD-Portal": "1",
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
    body: body && JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result)
    throw Object.assign(
      Error(result?.message || "This service is unavailable."),
      { status: response.status },
    );
  return result;
}
export async function signIn(email, password, remember) {
  if (!supabase)
    throw Error(
      "Supabase Auth is unavailable. Use the local sample on the development server.",
    );
  sessionStorage.setItem("ads.remember", remember ? "remember" : "tab");
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error || !data?.session)
    throw Error(
      "Sign-in failed. Check your email and password or contact your administrator.",
    );
  return data.session;
}
export async function recover(email) {
  if (!supabase)
    throw Error("Account recovery is unavailable on this installation.");
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: location.origin + "/reset-password",
  });
  if (error) throw Error("Unable to request recovery. Please retry later.");
}
export async function passwordChange(password) {
  if (!supabase) throw Error("Auth is unavailable.");
  const { error } = await supabase.auth.updateUser({ password });
  if (error)
    throw Error(
      "Unable to change password. Check the policy or request a new link.",
    );
}
export function portalFetch(url, options = {}) {
  const path = url.slice(url.indexOf("/api/") + 5);
  if (
    !/^(health|enquiries|projects|team)([/?]|$)/.test(path) ||
    path.includes("..")
  )
    throw Error("Unknown module.");
  return fetch(demoBase + "/modules/" + path, {
    ...options,
    headers: { "Content-Type": "application/json", "X-AD-Portal": "1" },
    cache: "no-store",
  }).then((response) => {
    if (response.status === 401) window.dispatchEvent(new Event("ad-expired"));
    return response;
  });
}
// Future invitation provider. Never send directory input to public sign-up.
export function manageUser(payload, demo) {
  if (!demo)
    throw Error("Account provisioning is on hold. No invitation was sent.");
  return request("/users", payload);
}
