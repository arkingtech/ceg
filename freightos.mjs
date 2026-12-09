/**
 * Vercel Node.js Function (ES module): proxy privado para Freightos.
 * Endpoint público: /api/freightos
 * La clave se guarda únicamente como FREIGHTOS_API_KEY en Vercel.
 */

const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store, max-age=0",
};

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...JSON_HEADERS, ...extraHeaders },
  });
}

export default {
  async fetch(request) {
    if (request.method === "GET") {
      return json({
        ok: true,
        configured: Boolean(process.env.FREIGHTOS_API_KEY),
        provider: "Freightos Rate Estimate API",
      });
    }

    if (request.method !== "POST") {
      return json(
        { error: "Método no permitido." },
        405,
        { Allow: "GET, POST" },
      );
    }

    const apiKey = process.env.FREIGHTOS_API_KEY;
    if (!apiKey) {
      return json(
        { error: "Falta configurar FREIGHTOS_API_KEY en las variables de entorno de Vercel." },
        503,
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "El cuerpo de la solicitud debe ser JSON válido." }, 400);
    }

    if (
      !body ||
      typeof body !== "object" ||
      !body.shipment ||
      !body.shipment.origin ||
      !body.shipment.destination ||
      !body.shipment.load ||
      !Array.isArray(body.shipment.load.packages) ||
      body.shipment.load.packages.length === 0
    ) {
      return json(
        { error: "Solicitud incompleta: revisá origen, destino y tipo de carga." },
        400,
      );
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 55000);

    try {
      const upstream = await fetch(
        "https://ship.freightos.com/api/rate-estimate/v1/search",
        {
          method: "POST",
          headers: {
            apiKey,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(body),
          signal: controller.signal,
        },
      );

      const raw = await upstream.text();
      let data;
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        data = { error: "Freightos devolvió una respuesta que no es JSON." };
      }

      // No se devuelve ni registra la clave privada.
      return json(data, upstream.status);
    } catch (error) {
      const timedOut = error && error.name === "AbortError";
      return json(
        {
          error: timedOut
            ? "La consulta a Freightos superó el tiempo máximo."
            : "No se pudo conectar con Freightos.",
        },
        timedOut ? 504 : 502,
      );
    } finally {
      clearTimeout(timeout);
    }
  },
};
