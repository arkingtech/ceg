/**
 * /api/freightos  (GET) — proxy privado a Freightos con caché de CDN.
 *   /api/freightos                                  -> estado (configured true/false)
 *   /api/freightos?origin=CNSHA&dest=ARBUE&type=container40
 * Solo acepta códigos de la lista blanca: evita abusos y limita las combinaciones cacheables.
 * La respuesta válida se cachea 24 h en el CDN de Vercel: una misma ruta = 1 consulta/día.
 */
const ORIGINS = new Set(["CNSHA","CNSZX","CNNGB","CNQDG","KRPUS","JPYOK","NLRTM","DEHAM","ESVLC","USHOU","USMIA"]);
const DESTS = new Set(["UYMVD","UYNVP","PYASU","PYVLL","BRSSZ","BRPNG","CLVAP","CLSAI","BOQJR","BOPSZ","ARBUE","ARROS","ARBHI","ARZAE","ARLPG","ARQQN","ARMDQ","ARSAE","ARPMY","ARUSH"]);
const TYPES = new Set(["container20", "container40"]);
const NO_STORE = { "Cache-Control": "no-store" };
const CACHE_OK = { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" };

const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...extra },
  });

export default {
  async fetch(request) {
    if (request.method !== "GET") return json({ error: "Método no permitido." }, 405, { ...NO_STORE, Allow: "GET" });

    const apiKey = process.env.FREIGHTOS_API_KEY;
    const q = new URL(request.url).searchParams;
    const origin = q.get("origin"), dest = q.get("dest"), type = q.get("type");

    if (!origin && !dest && !type) return json({ ok: true, configured: Boolean(apiKey) }, 200, NO_STORE);
    if (!apiKey) return json({ error: "Falta configurar FREIGHTOS_API_KEY en Vercel." }, 503, NO_STORE);
    if (!ORIGINS.has(origin) || !DESTS.has(dest) || !TYPES.has(type)) return json({ error: "Parámetros inválidos." }, 400, NO_STORE);

    const body = {
      shipment: {
        origin: { type: "seaport", code: origin },
        destination: { type: "seaport", code: dest },
        direction: "Import",
        pickupDate: new Date().toISOString().slice(0, 10),
        load: { packages: [{ packagingType: type, quantity: 1 }] },
      },
      pricePreference: { currency: "USD", includeOriginPortCharges: true, includeDestinationPortCharges: true },
    };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 55000);
    try {
      const upstream = await fetch("https://ship.freightos.com/api/rate-estimate/v1/search", {
        method: "POST",
        headers: { apiKey, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      const raw = await upstream.text();
      let data;
      try { data = raw ? JSON.parse(raw) : {}; } catch { data = { error: "Freightos devolvió una respuesta que no es JSON." }; }
      const ok = upstream.ok && Array.isArray(data.modes) && data.modes.length > 0;
      return json(data, upstream.status, ok ? CACHE_OK : NO_STORE); // errores y respuestas vacías nunca se cachean
    } catch (e) {
      const timedOut = e && e.name === "AbortError";
      return json({ error: timedOut ? "Freightos superó el tiempo máximo." : "No se pudo conectar con Freightos." }, timedOut ? 504 : 502, NO_STORE);
    } finally {
      clearTimeout(timer);
    }
  },
};
