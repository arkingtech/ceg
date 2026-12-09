
export default {
  fetch() {
    return new Response(
      JSON.stringify({
        ok: true,
        mensaje: "Las funciones API de Vercel funcionan correctamente."
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json"
        }
      }
    );
  }
};
