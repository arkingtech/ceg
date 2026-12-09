# Comercio Regional — corrección de endpoint Freightos para Vercel

Esta versión conserva la interfaz sin Nomenclator y corrige el endpoint de Freightos para el runtime actual de Vercel.

## Estructura requerida en la raíz del repositorio

```text
index.html
.env.example
README.md
ARCHIVOS_Y_CLAVES.txt
api/
  freightos.mjs
```

**Importante:** el archivo `api/freightos.mjs` debe estar dentro de `api/` en la raíz del repositorio. No debe quedar dentro de otra carpeta anidada.

## Actualización en GitHub

1. En la raíz del repositorio, conservá `index.html` y los demás archivos actuales.
2. Entrá en `api/`.
3. Subí `freightos.mjs`.
4. Eliminá `freightos.js` para no mantener dos funciones con la misma ruta.
5. Confirmá con `Commit changes`.
6. Verificá que quede únicamente `api/freightos.mjs` dentro de `api/`.

El nombre de la ruta web sigue siendo `/api/freightos`; Vercel no incluye la extensión `.mjs` en la URL.

## Vercel

- Framework Preset: Other.
- Root Directory: `./` (raíz del repositorio).
- La carpeta `api/` debe estar directamente dentro de ese directorio raíz.
- Conservá la variable privada `FREIGHTOS_API_KEY` en Production (y Preview/Development si se usan esos entornos).
- No agregues `NOMENCLATOR_API_KEY`.
- Esperá el nuevo despliegue automático después del commit.

Si el despliegue no detecta la función, revisá Settings → Build and Deployment: que Root Directory sea la raíz del repositorio y que no se haya configurado una salida/build personalizada que excluya `api/`. Para este proyecto sin framework, Vercel puede servir los archivos estáticos desde la raíz y compilar las funciones de `api/`.

## Prueba

Abrí `https://TU-DOMINIO.vercel.app/api/freightos`.

Respuesta esperada cuando la variable está configurada:

```json
{
  "ok": true,
  "configured": true,
  "provider": "Freightos Rate Estimate API"
}
```

Si responde `configured: false`, la función ya está publicada, pero falta agregar la variable en el entorno del despliegue. Si devuelve 404, la función no fue incorporada a ese despliegue o el proyecto está apuntando a otra carpeta/commit.

## Seguridad

Nunca subas la clave real a GitHub ni la escribas en `index.html`. La función lee `FREIGHTOS_API_KEY` desde las variables privadas de Vercel y nunca la devuelve al navegador.
