// Google / Apple tugmalari uchun brauzer tomoni yordamchisi. Server tokenni o'zi qayta tekshiradi.
function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement("script");
    s.src = src; s.async = true; s.onload = resolve;
    s.onerror = () => reject(new Error("Provayder skriptini yuklab bo'lmadi. Internetni tekshiring."));
    document.head.appendChild(s);
  });
}
export const preloadProvider = (provider) =>
  loadScript(provider === "google" ? "https://accounts.google.com/gsi/client" : "https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js").catch(() => {});

export async function googleCredential(clientId) {
  if (!window.google?.accounts?.oauth2) await loadScript("https://accounts.google.com/gsi/client");
  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: "openid email profile",
      callback: (r) => (r.access_token ? resolve(r.access_token) : reject(new Error("Google orqali kirish bekor qilindi"))),
      error_callback: (e) => reject(new Error(e?.type === "popup_closed" ? "Google oynasi yopildi" : "Google orqali kirib bo'lmadi"))
    });
    client.requestAccessToken();
  });
}

export async function appleCredential(clientId) {
  if (!window.AppleID) await loadScript("https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js");
  window.AppleID.auth.init({ clientId, scope: "name email", redirectURI: window.location.origin, usePopup: true });
  try { return (await window.AppleID.auth.signIn()).authorization.id_token; }
  catch { throw new Error("Apple orqali kirish bekor qilindi"); }
}
