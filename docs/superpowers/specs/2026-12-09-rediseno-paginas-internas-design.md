# Rediseño de páginas internas (etapa 2) — diseño

Fecha: 2026-12-09 · Rama sugerida: `feat/rediseno-internas` desde `main` (2f7e22a, portada nueva ya publicada).

## Para qué

Jonathan quiere que potenciarpymes.ar se vea como una web de agencia «de u$s20.000» para captar más consultas y proyectar una consultora seria. La portada nueva ya cumple eso. El resto del sitio todavía usa el estilo viejo: las páginas de servicio son oscuras (fondo tinta `#11110F`) y la portada es papel claro (`#F0EEE8`). Al pasar de una a otra el sitio se ve «a medio hacer», que es la primera hipótesis de por qué se va la gente.

Prioridad que fijó Jonathan: después de la portada van las páginas que venden servicios o productos y el diagnóstico; el resto (legales, blog, recursos) después.

## Metas, no-metas y anti-metas

**Metas**
1. Ninguna página pública queda con el estilo oscuro viejo: todo el sitio se lee como una sola marca, la de la portada.
2. Las cuatro páginas que más venden (Tiendanube, Mercado Libre, Web profesional, Diagnóstico) quedan al nivel de la portada, con prueba real (casos y credenciales).
3. Las piezas visuales de la portada se reusan desde una hoja compartida, sin duplicar reglas.

**No-metas**
- Reescribir los textos de todas las páginas. En la fase A no se cambian textos.
- Cambiar el hero de la portada ni la portada en general (salvo mover sus reglas a la hoja compartida sin cambio visual).
- Medición, formularios, backend o Tag Manager.

**Anti-metas (sería un fracaso aunque «funcione»)**
- Perder posiciones o metadatos de SEO/GEO: títulos, `meta description`, `h1`, datos estructurados y URLs no cambian salvo pedido explícito.
- Empeorar la velocidad o la accesibilidad: Lighthouse en celular ≥ 95 en rendimiento y 100 en accesibilidad en las páginas tocadas, CLS < 0,1.
- Que la portada cambie de aspecto al extraer sus piezas.
- Inventar cifras, testimonios, precios, urgencia o resultados.

## Restricciones (vienen de Jonathan, textuales o casi)

- «No publiques en producción sin mi OK.»
- «No inventes cifras, testimonios, precios, urgencia ni resultados. No copies textos de competidores.»
- Los textos nuevos o reordenados se marcan `<!-- TEXTO A APROBAR -->` hasta su OK.
- Si se toca un formulario: validación en el servidor, límites de largo y rate limits (el diagnóstico tiene formulario).
- No mandar datos personales en eventos de medición.
- La estética base es la maqueta de Gemini aprobada (https://share.gemini.google/vnmU5UvVBPuv): papel con cuadrícula fina, h2 Bricolage de ancho normal en minúscula de oración con una palabra en itálica Georgia, cajas con borde 1px y sombra dura de tinta (6px 6px 0), chips con borde, botones lima con sombra dura, bloques tinta con eyebrow lima.
- Archivos CRLF y UTF-8 sin BOM; las pruebas `node --test tests/` deben quedar en verde.
- Las URLs `sameAs` y los datos de la empresa solo salen de Jonathan; la dirección fiscal nunca es pública.

## Estado actual (relevado el 9/12)

- 32 páginas `.html` en la raíz, 6 notas en `blog/`, 3 en `recursos/`.
- Todas cargan `design-tokens.css` (tokens `--pp-brand-*`, tipografías, escala) y `design-system.css` (base).
- 13 páginas de servicio cargan además `service-premium.css`, que redefine `:root` en oscuro (`--paper-0:#11110f`, texto claro) y usa la estructura `svc-hero / svc-section / svc-related`: analisis-mensual, automatizaciones, contenido-ia, ga4, google-business, google-shopping, identidad-visual, inpi, mercado-libre, meta-ads, seo-geo, tiendanube, whatsapp-business.
- `diagnostico.html` carga `diagnostico-premium.css` (también fondo tinta) con estructura propia (`diag-intro`, `result-contact`, `ia-faq`).
- `web-profesional.html` tiene estructura propia (`hero, proof, layers, audience, portfolio, scope, partner, process, apply, ia-faq`) sin hoja premium.
- `recursos.html` carga `resources-library.css`.
- Los estilos de la portada viven en `home-sections.css` (~56 KB), todos con selector `#main>section.X` (hay una prueba que lo exige), así que hoy no se pueden reusar en otras páginas.
- Search Console (90 días): 12 clics en total, 6 a la portada. No sirve para ordenar prioridades; Google Analytics no está conectado a las herramientas. La prioridad la da Jonathan (arriba).

## Enfoques considerados

- **A. Solo estilos.** Extraer las piezas de la portada a una hoja compartida y pasar las hojas premium a papel; las páginas cambian sin tocar HTML ni textos. Rápido y de bajo riesgo, pero cada página conserva su estructura.
- **B. Plantilla nueva de servicio.** Molde fijo (problema, qué hago, caso real, proceso, preguntas, contacto) y migrar cada página. Máximo parecido a la portada, mucho trabajo y textos a aprobar página por página.
- **C. A en todo el sitio y después B en las cuatro que más venden.** **Elegido por Jonathan.** Saca rápido la sensación de sitio a medio hacer y concentra el esfuerzo grande donde se juegan las consultas.

## Diseño

### Fase A — una sola piel para todo el sitio

1. **Hoja compartida de componentes** (`pp-editorial.css`, cargada por todas las páginas después de `design-system.css`): papel con cuadrícula fina, título de sección (h2 con acento itálico), caja con borde y sombra dura, chip con borde, botón lima con sombra dura, bloque tinta con eyebrow lima, lista numerada con líneas finas. Clases propias con prefijo `pp-` (no `#main>section`). La portada pasa a usar estas clases o sigue con las suyas, lo que dé cero cambio visual; se verifica con capturas antes/después.
2. **Hojas premium a papel**: `service-premium.css` y `diagnostico-premium.css` dejan el fondo tinta. Su `:root` oscuro se reemplaza por los tokens de marca en claro; `svc-hero`, `svc-section`, `svc-related` y las clases del diagnóstico se re-estilan con las piezas compartidas. Los bloques que sí deben ser tinta (como en la portada) usan el bloque tinta compartido.
3. **Páginas sin hoja premium** (web-profesional, legales, blog, recursos, soluciones, SEO local, WhatsApp, etc.): heredan papel y tipografías desde la base; si alguna tiene estilos en línea oscuros, se neutralizan.
4. Navegación y pie iguales a los de la portada en todas las páginas. *(Decisión de Claude)* Se permite tocar el HTML de cada página para sumar el `<link>` a la hoja compartida y para igualar el marcado de navegación y pie; nada más del HTML cambia en esta fase.
5. Sin cambios de texto, `h1`, metadatos, datos estructurados ni URLs. Una prueba compara contra `main` el `<head>` (título, descripción, canónica, JSON-LD), el `h1` y las URLs.
6. *(Decisión de Claude)* Imágenes, logos o capturas pensados para fondo oscuro (por ejemplo, logos blancos) se ponen dentro del bloque tinta compartido; si alguno no se ve bien ni así, se anota y se pide el recurso a Jonathan, sin inventar uno.

Se puede publicar la fase A sola (con OK) antes de la B.

**Ajuste del enunciado general:** «sin tocar HTML» en el enfoque A se entiende como «sin tocar textos ni contenido»; el `<link>` y el marcado de navegación y pie sí cambian (punto 4).

### Fase B — las cuatro que más venden

Orden: Tiendanube, Diagnóstico, Mercado Libre, Web profesional (las dos primeras tienen más impresiones y son la puerta de entrada de consultas; propuesta, Jonathan puede reordenar).

Cada una se reordena al patrón de la portada con las piezas compartidas:
- hero de servicio en papel con el h2/h1 editorial y botón lima de contacto;
- problemas que resuelve (texto existente de la página);
- qué incluye, como lista numerada;
- **prueba real**: el caso de la portada que corresponda (Tiendanube → Hardtech/Nutrepharma según el trabajo real; Mercado Libre → Hardtech Store, que Jonathan confirmó el 9/12 con una captura de su perfil público (Tienda oficial de Mercado Libre, MercadoLíder Platinum, +10 mil ventas, +9.600 seguidores, +100 productos). Esas cifras se muestran solo como dato público del perfil, con la fecha de consulta, y **no se presentan como resultado del trabajo de Potenciar Pymes**. Lo que hizo Potenciar Pymes en esa cuenta lo escribe o confirma Jonathan (texto marcado `TEXTO A APROBAR`); Web profesional → Nutrepharma Bolivia y Marcas Muro; Diagnóstico → el proceso) y la credencial que aplique (Tiendanube Partners, Mercado Libre). Solo casos y logos que ya están en la portada o que Jonathan aporte;
- proceso, preguntas frecuentes (las que ya existen) y contacto.

Textos: se reusa lo que ya está. Lo nuevo o reordenado va marcado `TEXTO A APROBAR`. El formulario del diagnóstico no cambia de comportamiento; si se toca su HTML, se re-prueban validación en el servidor, largos y rate limit.

## Lo que queda a criterio de quien construya

- Nombres exactos de clases y cómo partir la hoja compartida.
- Si la portada migra a las clases compartidas o conserva las suyas (siempre con cero cambio visual).
- Cómo neutralizar estilos en línea oscuros página por página.
- Qué caso real va en cada página de la fase B, dentro de los casos reales existentes, mostrando la elección a Jonathan.

## Cómo se comprueba

- `node --test tests/` en verde, con pruebas nuevas que fijen: ninguna página pública con fondo tinta de página completa; todas cargan la hoja compartida; metadatos/`h1`/URLs sin cambios respecto de `main`.
- Capturas Playwright (computadora y celular) de la portada antes/después (idénticas) y de cada página tocada.
- Lighthouse en la vista previa real de Vercel (no en servidor local), entrando con el enlace de acceso compartible porque las vistas previas están protegidas: portada y las cuatro de la fase B.
- La fuente de verdad visual es la portada publicada más la descripción de la maqueta en este documento (el enlace de Gemini puede no abrirse desde herramientas).
- Nada a producción sin «Sí, publicá».
