const key = "ads.traffic.v1";
export function enabled() {
  try {
    return localStorage.getItem(key + ".on") === "yes";
  } catch {
    return false;
  }
}
export function events() {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return Array.isArray(data)
      ? data.filter(
          (r) =>
            r && typeof r.at === "number" && r.at > Date.now() - 90 * 86400000,
        )
      : [];
  } catch {
    return [];
  }
}
export function consent(on) {
  if (on) localStorage.setItem(key + ".on", "yes");
  else {
    localStorage.removeItem(key + ".on");
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  }
}
export function track(action = "View") {
  if (!enabled()) return;
  try {
    const path = location.pathname.split("/")[1];
    const page = [
      "academy",
      "services",
      "pricing",
      "project-estimator",
      "portfolio",
      "demos",
    ].includes(path)
      ? path
      : path
        ? "Other"
        : "Home";
    const session = (sessionStorage[key] ||= crypto.randomUUID());
    const ref = document.referrer ? new URL(document.referrer).origin : "";
    const source = location.search.includes("utm_source=")
      ? "Campaign"
      : !ref
        ? "Direct"
        : ref === location.origin
          ? "Internal"
          : "Referral";
    const device =
      innerWidth < 650 ? "Mobile" : innerWidth < 1050 ? "Tablet" : "Desktop";
    const rows = events(),
      last = rows.at(-1);
    if (
      action === "View" &&
      last?.action === action &&
      last.session === session &&
      last.page === page &&
      Date.now() - last.at < 500
    )
      return;
    rows.push({ at: Date.now(), page, device, source, action, session });
    localStorage.setItem(key, JSON.stringify(rows.slice(-2000)));
  } catch {
    /* Telemetry must never disrupt the site. */
  }
}
export function trafficSample() {
  return Array.from({ length: 118 }, (_, i) => ({
    at: Date.now() - i * 15300000,
    page: ["Home", "services", "portfolio", "pricing", "academy"][i % 5],
    device: ["Desktop", "Mobile", "Tablet"][i % 3],
    source: ["Direct", "Campaign", "Referral", "Direct"][i % 4],
    action: i % 17 === 1 ? "Enquiry" : i % 7 === 2 ? "Contact click" : "View",
    session: String(Math.floor(i / 3)),
  })).reverse();
}
