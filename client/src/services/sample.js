// Never forward live Authorization headers or fall back to the live API.
export function sampleFetch(view) {
  return (url, options = {}) => {
    const path = url.slice(url.indexOf("/api/") + 5);
    if (
      !/^(health|enquiries|projects|team|reset)([/?]|$)/.test(path) ||
      path.includes("..")
    )
      throw Error("Unknown sample path");
    const id = (sessionStorage.adSample ||= crypto.randomUUID());
    return fetch("/api/sandbox/" + path, {
      method: options.method,
      body: options.body,
      signal: options.signal || AbortSignal.timeout(15000),
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        "X-AD-Demo": id,
        "X-AD-View": view,
      },
    });
  };
}
export async function sample(view, path, body) {
  const response = await (typeof view==="function"?view:sampleFetch(view))("/api/" + path, {
    method: body ? "POST" : path === "reset" ? "DELETE" : "GET",
    body: JSON.stringify(body),
  });
  if (!response.headers.get("content-type")?.includes("application/json"))
    throw Error(
      "Open this sample in the local ADSolutions dev or preview server.",
    );
  const data = await response.json();
  if (!response.ok) throw Error(data.message || "Sample unavailable");
  return data;
}
export function downloadText(name, body, type = "text/plain") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([body], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
