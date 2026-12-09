/**
 * Vercel Serverless Function: proxy seguro para Freightos Rate Estimate API.
 * La clave queda en FREIGHTOS_API_KEY (variable privada del servidor).
 */
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");

  if (req.method === "GET") {
    return res.status(200).json({
      ok: true,
      configured: Boolean(process.env.FREIGHTOS_API_KEY),
      provider: "Freightos Rate Estimate API"
    });
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Método no permitido." });
  }

  const apiKey = process.env.FREIGHTOS_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: "Falta configurar FREIGHTOS_API_KEY en las variables de entorno del servidor."
    });
  }

  const body = req.body;
  if (!body || typeof body !== "object" || !body.shipment ||
      !body.shipment.origin || !body.shipment.destination ||
      !body.shipment.load || !Array.isArray(body.shipment.load.packages) ||
      body.shipment.load.packages.length === 0) {
    return res.status(400).json({ error: "Solicitud incompleta: revisá origen, destino y tipo de carga." });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 55000);

  try {
    const upstream = await fetch(
      "https://ship.freightos.com/api/rate-estimate/v1/search",
      {
        method: "POST",
        headers: {
          "apiKey": apiKey,
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify(body),
        signal: controller.signal
      }
    );

    const raw = await upstream.text();
    let data;
    try {
      data = raw ? JSON.parse(raw) : {};
    } catch {
      data = { error: "Freightos devolvió una respuesta que no es JSON." };
    }

    // Devuelve el contenido de Freightos sin revelar la clave privada.
    return res.status(upstream.status).json(data);
  } catch (error) {
    const timedOut = error && error.name === "AbortError";
    return res.status(timedOut ? 504 : 502).json({
      error: timedOut
        ? "La consulta a Freightos superó el tiempo máximo."
        : "No se pudo conectar con Freightos."
    });
  } finally {
    clearTimeout(timeout);
  }
};
