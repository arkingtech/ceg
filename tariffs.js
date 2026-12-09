/** Serverless proxy for Nomenclator tariff reference API. */
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Método no permitido." });
  }
  const apiKey = process.env.NOMENCLATOR_API_KEY;
  if (!apiKey) return res.status(503).json({ error: "Falta configurar NOMENCLATOR_API_KEY en Vercel." });
  const ncm = String(req.query?.ncm || "").replace(/\D/g, "");
  if (!/^\d{8}$/.test(ncm)) return res.status(400).json({ error: "El NCM debe tener 8 dígitos." });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const upstream = await fetch(`https://api.nomenclator.com.ar/v1/tariffs?ncm=${encodeURIComponent(ncm)}&operation=import`, {
      headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
      signal: controller.signal
    });
    const raw = await upstream.text();
    let data; try { data = raw ? JSON.parse(raw) : {}; } catch { data = { error: "Respuesta arancelaria no válida." }; }
    return res.status(upstream.status).json(data);
  } catch (error) {
    return res.status(error?.name === "AbortError" ? 504 : 502).json({ error: "No se pudo consultar Nomenclator." });
  } finally { clearTimeout(timeout); }
};
