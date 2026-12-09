# Comercio Regional — comparador de puertos para importar a Argentina

## Qué compara

El usuario ingresa el puerto internacional de embarque, el país de origen de fabricación, la mercadería (NCM/HS), valor, peso, volumen y destino argentino. La aplicación compara **20 alternativas**:

- **10 puertos regionales extranjeros**: Montevideo, Nueva Palmira, Asunción, Villeta, Santos, Paranaguá, Valparaíso, San Antonio, Puerto Quijarro y Puerto Suárez.
- **10 puertos argentinos de ingreso directo**: Buenos Aires, Rosario, Bahía Blanca, Zárate, La Plata, Quequén, Mar del Plata, San Antonio Este, Puerto Madryn y Ushuaia.

Las opciones argentinas no incluyen reexportación ni cruce de frontera terrestre: se calcula el flete marítimo hasta el puerto argentino y el camión desde ese puerto al destino final. Las alternativas extranjeras calculan puerto regional → frontera argentina → destino final, además de los costos de tránsito/reexportación.

## Datos que se completan automáticamente

1. **Flete marítimo y cargos portuarios solicitados**: Freightos Rate Estimate API. La petición solicita cargos portuarios de origen/destino. La API devuelve promedios de mercado y no desglosa cargos; no es reserva ni tarifa contractual. El seguro no se considera incluido: requiere prima cotizada por aseguradora.
2. **Distancias de carretera**: OSRM/OpenStreetMap. En puertos argentinos calcula puerto → destino; en puertos regionales calcula puerto → frontera y frontera → destino argentino. Es ruteo de conducción general, no ruta certificada para camiones.
3. **Tipo de cambio**: DolarApi, según la cotización seleccionada.
4. **Derecho de importación argentino**: Nomenclator API por NCM de 8 dígitos. Se elige extrazona por defecto; la intrazona solo se selecciona cuando el usuario marca expresamente que tiene certificado y cumple los requisitos. La API puede no devolver el dato cuando hace falta una apertura SIM.

La API de Nomenclator **no devuelve tasa de estadística ni IVA**: devuelve los derechos intrazona y extrazona, la tasa de estadística como `null` y el AEC como `null` en el esquema documentado. Los campos de IVA, percepciones, IIBB y honorarios de despachante deben validarse según NCM, régimen, situación fiscal y jurisdicción.

## Datos que no existe una fuente pública universal para autocompletar

- **Transporte por camión**: la distancia sí se consulta automáticamente, pero la tarifa depende de equipo, carga, seguro, peajes, retorno, disponibilidad, permisos y cotización del transportista. Se admite una tarifa USD/km o cotización total por puerto.
- **Tránsito internacional, garantías y reexportación**: son cargos específicos de la operación, aduana, agente y régimen; deben venir de presupuesto del operador o despachante.
- **IVA, estadística, percepciones, IIBB, despachante y gastos de despacho argentino**: no todos se obtienen del endpoint arancelario; deben confirmarse con NCM/SIM, origen, preferencias, condición tributaria y normativa vigente.
- **Terminal y puerto**: Freightos solicita cargos portuarios y puede incluirlos en los promedios disponibles, pero no expone desglose por terminal. Si no hay oferta con esos cargos, la ruta queda pendiente de cotización. El seguro de carga siempre se carga como prima cotizada por aseguradora.

La aplicación **no reemplaza los datos desconocidos por cero** ni declara ganador regional definitivo mientras falten datos obligatorios en alguna alternativa. Si todas las rutas comparables están completas, ordena por costo económico por unidad en el destino argentino.

## Advertencia sobre la cuota de Freightos

La documentación de Freightos informa que su uso gratuito se limita a 10 solicitudes por día. Este comparador consulta hasta 20 puertos por actualización, por lo que se necesita un límite superior/plan aprobado para consultar las 20 rutas en un ciclo. El botón reporta rutas no devueltas; no inventa tarifas para completar el ranking.

## Instalación en Vercel

1. Subí la carpeta completa a GitHub conservando `index.html`, `api/freightos.js`, `api/tariffs.js` y `.env.example`.
2. Importá el repositorio en Vercel y desplegá.
3. En Vercel → Project → Settings → Environment Variables, agregá:
   - `FREIGHTOS_API_KEY`: clave privada de Freightos.
   - `NOMENCLATOR_API_KEY`: clave Nomenclator con scope `read`.
4. Hacé Redeploy para que las variables estén disponibles en las funciones servidor.
5. Abrí la aplicación. Al cargar intenta actualizar tipo de cambio, distancias, arancel (si hay NCM válido) y fletes/cargos portuarios (si Freightos está configurado).
6. Ingresá tarifa/cotización de camión, costos de tránsito/reexportación cuando el puerto sea extranjero, tasa de estadística, IVA, percepciones y gastos de despacho que las fuentes no devuelvan.

Nunca pongas las claves API en `index.html` ni en el navegador. Los endpoints `api/freightos.js` y `api/tariffs.js` protegen las claves en el servidor.

## Limitaciones del cálculo

- Freightos proporciona medias de mercado, no cotizaciones firmes ni cobertura de seguro confirmada.
- OSRM no considera restricciones de camiones, pasos fronterizos, colas aduaneras, peajes exactos ni permisos.
- El cálculo de base imponible aduanera es una estimación comparativa y no una liquidación oficial. Un despachante debe validar valoración, componentes de base imponible, acuerdos de origen y tributos.
- Los costos y funciones de los puertos se deben verificar con autoridades portuarias, terminales y agentes de carga. La lista de candidatos identifica nodos portuarios; no implica que todos acepten todos los tipos de buque o contenedor.

## Archivos

- `index.html`: UI, consultas y motor comparador.
- `api/freightos.js`: proxy privado Freightos.
- `api/tariffs.js`: proxy privado Nomenclator.
- `.env.example`: variables de servidor requeridas.

## Fuentes técnicas

- Freightos API: https://ship.freightos.com/api/shippingCalculator
- Nomenclator API: https://docs.nomenclator.com.ar/api-reference/consultar-aranceles
- DolarApi: https://dolarapi.com/docs/
- OSRM: https://project-osrm.org/docs/v5.24.0/api/
- Autoridad portuaria argentina — tarifas: https://www.argentina.gob.ar/economia/agencia-nacional-de-puertos-y-navegacion/puertos/tarifas-de-puertos
- UN/LOCODE Argentina: https://service.unece.org/trade/locode/ar.htm
