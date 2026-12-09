# Rediseño de páginas internas (etapa 2) — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Todo el sitio pasa al estilo papel de la portada (fase A) y las cuatro páginas que más venden se reordenan como la portada, con caso real y credencial (fase B).

**Architecture:** Los estilos viejos de todas las páginas usan las mismas variables (`--paper-0/1/2`, `--text-1/2/3`, `--accent`, `--ff-display`, `--ff-body`). Una hoja nueva, `pp-editorial.css`, trae las piezas de la portada como clases `.pp-*` y una capa de remapeo en `.pp-paper-page` (clase del `<body>` de cada página interna) que reasigna esas variables a papel, tinta y lima. Lo que el remapeo no alcanza (colores escritos a mano) se corrige por hoja. La portada no se toca.

**Tech Stack:** HTML estático, CSS sin preprocesador, JS sin framework, Vercel. Pruebas `node --test tests/` (CommonJS, `node:test`). Capturas y barridos con Playwright desde `C:\Users\jonat\Desktop\Claude Code\playwright-pruebas\` (fuera del repo).

**Spec:** `docs/superpowers/specs/2026-12-09-rediseno-paginas-internas-design.md`

## Global Constraints

- «No publiques en producción sin mi OK.» Nada se mezcla a `main` sin «Sí, publicá» de Jonathan; la fase A puede publicarse sola.
- «No inventes cifras, testimonios, precios, urgencia ni resultados. No copies textos de competidores.»
- Texto nuevo o reordenado: precedido por `<!-- TEXTO A APROBAR -->` hasta su OK.
- Fase A: no cambian textos, `h1`, `<title>`, `meta description`, canónica, JSON-LD ni URLs. Sí pueden cambiar: `<link>`/`<style>`, la clase del `<body>`, la lista de `data-fuentes` y el marcado de navegación y pie.
- Tokens de marca (no inventar otros): papel `#F0EEE8` (`--pp-paper`), papel alt `#E5E2D9` (`--pp-paper-alt`), tinta `#11110F` (`--pp-ink`), lima `#D7FF3F` (`--pp-lime`), hover lima `#B9DC35`. Tipografías: Bricolage Grotesque (títulos), Manrope (texto), Georgia itálica solo para la palabra de acento del h2.
- Estética: papel con cuadrícula fina; h2 Bricolage de ancho normal en minúscula de oración con una palabra en `<em>` Georgia; cajas borde 1px tinta + sombra dura `6px 6px 0` tinta; chips con borde; botón lima con sombra dura; bloque tinta con eyebrow lima. Fuente de verdad visual: la portada publicada (`index.html` + `home-sections.css`).
- Hover solo dentro de `@media (hover:hover)`; `prefers-reduced-motion` anula transiciones y animaciones nuevas.
- Archivos CRLF, UTF-8 sin BOM. Editar con scripts de node (`fs` con `'utf8'`); nunca con `Get-Content`/`Set-Content` de PowerShell (ya causó mojibake). Bash no funciona en esta máquina: usar PowerShell o node.
- Commits con `git -c user.name="Potenciar Pymes" -c user.email="potenciarpymes.ar@gmail.com" commit`, cerrando con la línea `Co-Authored-By` que indique la sesión.
- Lighthouse solo en la vista previa de Vercel (enlace con `get_access_to_vercel_url`), nunca en servidor local (sin compresión da números falsos). Meta: celular rendimiento ≥ 95, accesibilidad 100, CLS < 0,1.
- Formulario del diagnóstico: no cambia su comportamiento; si se toca su HTML, se mantienen validación en servidor, largos y rate limit (`tests/limites-formularios.test.cjs`).
- Datos de Hardtech en Mercado Libre: solo como dato público del perfil con fecha de consulta (9/12/2026), nunca como resultado de Potenciar Pymes.

## Review Focus

1. **Islas oscuras:** un color escrito a mano (`#11110f`, `oklch(4% …)`, `rgba(0,0,0,…)`) que el remapeo no alcanza deja una caja tinta con texto tinta. Lo pesca el barrido de contraste de la tarea 8.
2. **Recursos pensados para fondo oscuro:** logos o SVG blancos que desaparecen sobre papel. El barrido de la tarea 8 lista imágenes con `filter`/`invert` o nombres `*-blanco*`/`*-white*`, y se revisan en las capturas.
3. **`--accent` usado como color de texto:** en las hojas viejas el acento es verde claro sobre negro; sobre papel no se lee. Se remapea a tinta y los rellenos lima se declaran aparte (tarea 3); la tarea 8 mide el contraste.
4. **Menú en celular de cada página:** abrir, cerrar con Escape y navegar con teclado después del cambio de marcado (tarea 7 la prueba en todas las páginas, no solo en la portada).
5. **Enlaces a anclas de la portada desde otras páginas:** `#contacto` o `#casos` copiados del menú de la portada deben ser `/#contacto` fuera de ella (tarea 7).

---

## Fase A — una sola piel

### Task 1: Red de seguridad de SEO

**Files:**
- Create: `tests/fixtures/seo-snapshot-2026-12-09.json`
- Create: `scripts/seo-snapshot.cjs`
- Create: `tests/seo-sin-cambios.test.cjs`

**Interfaces:**
- Produces: `extractSeo(html: string) -> { title, description, canonical, robots, jsonld: string[], h1: string }` exportada por `scripts/seo-snapshot.cjs`; el JSON es `{ "<ruta relativa>": extractSeo(...) }` para todas las páginas públicas.

Páginas públicas = todo `*.html` de la raíz más `blog/*.html` y `recursos/*.html`, excepto `design-system.html` (página de referencia interna). Constante `PUBLIC_PAGES` exportada por el mismo script.

- [ ] **Step 1:** Escribir `tests/seo-sin-cambios.test.cjs`: para cada página de `PUBLIC_PAGES`, `assert.deepEqual(extractSeo(actual), snapshot[page])`; y `assert.deepEqual(Object.keys(snapshot).sort(), PUBLIC_PAGES.slice().sort())`. `jsonld` compara el JSON parseado y re-serializado (ignora espacios); `h1` compara texto sin etiquetas y con espacios colapsados.
- [ ] **Step 2:** Correr `node --test tests/seo-sin-cambios.test.cjs` → FALLA (no existe la foto).
- [ ] **Step 3:** Implementar `scripts/seo-snapshot.cjs` (con `--write` genera el JSON) y generar la foto desde el estado de `main` (2f7e22a, igual a la rama al empezar).
- [ ] **Step 4:** Correr la prueba → PASA. Correr `node --test tests/` → todo verde.
- [ ] **Step 5:** Commit «Red de seguridad: foto de SEO de todas las páginas públicas».

La foto no se regenera en ninguna tarea de la fase A. En la fase B se regenera solo la entrada de la página tocada y solo si Jonathan aprueba un cambio de `h1`/descripción.

### Task 2: El bloque de estilos repetido pasa a un archivo

16 páginas llevan el mismo `<style>` de 29.630 caracteres (SHA-1 empieza `53 11 67`): analisis-mensual, automatizaciones, contenido-ia, eliminacion-de-datos, ga4, google-business, google-shopping, identidad-visual, inpi, mercado-libre, meta-ads, privacidad, seo-geo, terminos, tiendanube, whatsapp-business.

**Files:**
- Create: `service-base.css` (contenido idéntico al bloque, byte a byte salvo fin de línea CRLF)
- Modify: las 16 páginas (el `<style>` se reemplaza por `<link rel="stylesheet" href="/service-base.css">` en la misma posición)
- Test: `tests/estilos-compartidos.test.cjs`

**Interfaces:** Produces: `service-base.css`, que las tareas 4 y 6 sobreescriben solo desde hojas posteriores, nunca editándolo salvo para borrar reglas muertas.

- [ ] **Step 1:** Prueba `las 16 páginas cargan /service-base.css en lugar del bloque repetido`: cada página tiene exactamente un `<link ... href="/service-base.css">`, ninguna página pública contiene un `<style>` de más de 20.000 caracteres, y el link aparece antes de `/service-premium.css` cuando ambos están.
- [ ] **Step 2:** Correr → FALLA.
- [ ] **Step 3:** Script node que extrae el bloque, lo escribe en `service-base.css` y reemplaza en las 16 páginas. Verificar con hash que las 16 copias eran idénticas antes de reemplazar (si alguna difiere, abortar).
- [ ] **Step 4:** `node --test tests/` → verde (incluida la tarea 1). Captura Playwright de `/tiendanube` y `/privacidad` antes y después: idénticas.
- [ ] **Step 5:** Commit «Estilos: el bloque repetido de 16 páginas pasa a service-base.css (sin cambio visual)».

### Task 3: `pp-editorial.css` — piezas y remapeo a papel

**Files:**
- Create: `pp-editorial.css`
- Test: `tests/pp-editorial.test.cjs`

**Interfaces:**
- Produces (clases que usan las tareas 4–12):
  - `.pp-paper-page` (en `<body>`): reasigna `--paper-0: var(--pp-paper)`, `--paper-1: #FFFFFF`, `--paper-2: var(--pp-paper-alt)`, `--text-1: var(--pp-ink)`, `--text-2: rgba(17,17,15,.72)`, `--text-3: rgba(17,17,15,.58)`, `--accent: var(--pp-ink)`, `--accent-dim: var(--pp-ink)`, `--accent-glow: transparent`, `--ff-display: var(--pp-font-display)`, `--ff-body: var(--pp-font-body)`, `--radius: 0`; fondo papel con la misma cuadrícula fina que la portada; `color: var(--pp-ink)`; `body.pp-paper-page::before` sin animación ni brillo.
  - `--pp-fill-accent: var(--pp-lime)` para rellenos (botones, marcas) que antes usaban `--accent` como fondo.
  - `.pp-box` (borde 1px tinta, sombra `6px 6px 0` tinta, fondo `#FFFFFF`), `.pp-chip`, `.pp-btn-lime` (fondo lima, texto tinta, borde 1px tinta, sombra dura; se hunde al `:active`), `.pp-ink-block` (fondo tinta, texto `--pp-on-ink`) con `.pp-ink-block .pp-eyebrow` en lima.
  - Para la fase B: `.pp-case` (tarjeta de caso: visual 16/10 reservado, rubro, canales, resultado) y `.pp-credential` (logo + texto), con los mismos valores que `#main>section.proof .proof-visual` y `.ecommerce-partner` de `home-sections.css`.
- Consumes: tokens de `design-tokens.css`; `.pp-section-title`, `.pp-eyebrow`, `.pp-numgrid`, `.pp-stance` ya existen en `design-system.css` y no se duplican.

- [ ] **Step 1:** Pruebas: (a) todo selector de `pp-editorial.css` (fuera de `@media`/`@font-face`/`@keyframes`) empieza por `.pp-` o por `body.pp-paper-page`; (b) la regla `.pp-paper-page` declara las 12 variables con los valores de arriba; (c) `.pp-box` contiene `box-shadow:6px 6px 0` y `border:1px solid`; (d) hay un bloque `prefers-reduced-motion` que anula `transition` y `animation` de `.pp-btn-lime`; (e) los `:hover` están dentro de `@media (hover:hover)`; (f) ningún color fuera de los tokens (regex de hex: solo `#F0EEE8`, `#E5E2D9`, `#11110F`, `#D7FF3F`, `#B9DC35`, `#FFFFFF`, sin distinguir mayúsculas).
- [ ] **Step 2:** Correr → FALLA.
- [ ] **Step 3:** Escribir `pp-editorial.css` copiando los valores de la portada (cuadrícula de `index.html`/`home-sections.css`, sombras y chips de `home-sections.css`).
- [ ] **Step 4:** Sumar `<link rel="stylesheet" href="/pp-editorial.css">` a `index.html` como última hoja (el spec pide que todas las páginas la carguen); el `<body>` de la portada **no** lleva `pp-paper-page`. Capturas de la portada en 1440 y 390 antes y después: idénticas. `node --test tests/` → verde.
- [ ] **Step 5:** Commit «pp-editorial.css: piezas de la portada y remapeo a papel».

### Task 4: Servicios y legales a papel (16 páginas de la tarea 2)

**Files:**
- Modify: las 16 páginas (clase `pp-paper-page` en `<body>`; `<link rel="stylesheet" href="/pp-editorial.css">` como **última** hoja del `<head>`, después de cualquier `<style>`; quitar Barlow de `data-fuentes`)
- Modify: `service-premium.css` (deja el `:root` oscuro; `svc-hero`, `svc-section`, `svc-related`, navegación fija y atmósfera pasan a papel con `.pp-box`/`.pp-ink-block` donde la portada usa caja o bloque tinta)
- Modify: `service-base.css` solo para borrar reglas que quedan muertas
- Test: `tests/paginas-en-papel.test.cjs`

**Interfaces:**
- Consumes: `.pp-paper-page`, `--pp-fill-accent`, `.pp-box`, `.pp-ink-block`, `.pp-btn-lime` (tarea 3).
- Produces: helper `pagesInPaper()` en el test, que las tareas 5 y 6 extienden con sus listas.

- [ ] **Step 1:** Pruebas sobre una lista `PAPER_PAGES` (empieza con estas 16): `<body>` tiene la clase `pp-paper-page`; `/pp-editorial.css` es el último `<link rel="stylesheet">` y aparece después de todo `<style>` del `<head>`; `data-fuentes` no menciona `Barlow`; `service-premium.css` no declara `--paper-0:#11110f` ni `background:#11110f` / `background:var(--paper-0)` con `--paper-0` oscuro en `:root`; ningún `.html` público pide `Barlow` (este último se cierra en la tarea 6; marcarlo `todo` hasta entonces).
- [ ] **Step 2:** Correr → FALLA.
- [ ] **Step 3:** Script node para las 16 páginas (clase, link, fuentes) + edición a mano de `service-premium.css`. Los usos de `--accent` como **fondo** en `service-base.css`/`service-premium.css` pasan a `--pp-fill-accent` desde `service-premium.css` (sobreescritura), no se toca el texto.
- [ ] **Step 4:** `node --test tests/` → verde (la foto de SEO intacta). Capturas Playwright de `/tiendanube`, `/meta-ads`, `/privacidad` en 1440 y 390 px; comparar con la portada a ojo y dejar las capturas en `playwright-pruebas/salidas/`.
- [ ] **Step 5:** Commit «Servicios y legales en papel».

### Task 5: Guías, blog y recursos a papel

Páginas (cada una con su `<style>` propio de 3–6 KB, mismas variables viejas): automatizaciones-sin-codigo, blog, como-usar-claude-en-tu-pyme, conectar-tus-canales, diagnostico-10-puntos, diagnostico-digital, metricas-que-importan, seo-local-pymes, whatsapp-business-setup, soluciones, recursos, `blog/*.html` (6) y `recursos/*.html` (3).

**Files:**
- Modify: esas 22 páginas. Las de `blog/` no cargan hoy `design-tokens.css` ni `design-system.css`: se suman en el mismo orden que el resto del sitio (`design-tokens.css`, `design-system.css`, luego `pp-editorial.css` al final).
- Modify: `resources-library.css` si tiene colores escritos a mano.
- Test: extender `PAPER_PAGES` en `tests/paginas-en-papel.test.cjs`.

- [ ] **Step 1:** Sumar las 22 a `PAPER_PAGES` → FALLA.
- [ ] **Step 2:** Script node: clase en `<body>`, links, quitar Barlow. Colores escritos a mano dentro de cada `<style>` propio: se reemplazan por la variable equivalente (cambio de estilo, no de texto).
- [ ] **Step 3:** `node --test tests/` → verde. Capturas de `/blog`, `/blog/tiendanube-guia-completa`, `/recursos/guia-catalogo-mercado-libre`, `/soluciones` en 1440 y 390.
- [ ] **Step 4:** Commit «Guías, blog y recursos en papel».

### Task 6: Páginas con estructura propia a papel

Páginas: `diagnostico.html` (+ `diagnostico-premium.css`), `web-profesional.html` (dos `<style>` de 16 y 9 KB), `auditoria-web.html` (`<style>` de 44 KB).

**Files:**
- Modify: las 3 páginas y `diagnostico-premium.css`.
- Test: sumar las 3 a `PAPER_PAGES`; activar el `todo` de Barlow de la tarea 4.

- [ ] **Step 1:** Sumar a `PAPER_PAGES` y quitar el `todo` → FALLA.
- [ ] **Step 2:** Clase, link y fuentes como en la tarea 4. `diagnostico-premium.css` deja el `body{background:#11110f}`; las pantallas del test y el resultado usan `.pp-box`; el formulario no cambia de comportamiento. En `web-profesional` y `auditoria-web` las secciones que la portada pintaría en tinta usan `.pp-ink-block`; el resto, papel.
- [ ] **Step 3:** `node --test tests/` → verde, incluidas `limites-formularios`, `diagnostic-quiz` y `web-checks`. Recorrer el test de 4 preguntas completo con Playwright en celular y computadora (sin enviar el formulario) y capturar cada paso.
- [ ] **Step 4:** Commit «Diagnóstico, web profesional y auditoría en papel».

### Task 7: Menú y pie iguales a la portada

Hoy hay cuatro menús distintos (`nav`, `discovery-links`, `nav-links`, `nav-menu`) y dos pies (`footer`, `legal-footer`, más páginas sin pie).

**Files:**
- Modify: todas las `PAPER_PAGES`; `service-premium.js` solo si su manejo del pie choca con el marcado nuevo.
- Test: `tests/menu-y-pie.test.cjs`; revisar `service-footer.test.cjs` y `home-mobile-nav.test.cjs`.

**Interfaces:** Consumes: el `<header>`/`<nav>` y el `<footer>` de `index.html` como molde, y el JS del menú celular que ya carga la portada.

- [ ] **Step 1:** Pruebas: para cada página de `PAPER_PAGES`, el marcado del menú y del pie, normalizado (espacios colapsados, sin `aria-current`, anclas `href="#x"` de la portada leídas como `href="/#x"`), es igual al de `index.html` normalizado; ninguna página fuera de la portada tiene `href="#…"` en menú o pie que apunte a un id que no existe en esa página; cada página carga el mismo script de menú celular que la portada. Extender `home-mobile-nav.test.cjs` para que corra sobre 3 páginas internas además de la portada (abrir, Escape, foco).
- [ ] **Step 2:** Correr → FALLA.
- [ ] **Step 3:** Script node que reemplaza menú y pie de cada página por el molde (con anclas reescritas a `/#…`), conservando los enlaces legales que exige `service-footer.test.cjs`.
- [ ] **Step 4:** `node --test tests/` → verde. Playwright: en `/tiendanube`, `/blog` y `/diagnostico`, abrir el menú celular, cerrar con Escape, recorrer con Tab.
- [ ] **Step 5:** Commit «Menú y pie de la portada en todas las páginas».

### Task 8: Barrido visual y corte de la fase A

**Files:**
- Create (fuera del repo): `C:\Users\jonat\Desktop\Claude Code\playwright-pruebas\pp-barrido-papel.spec.js`

- [ ] **Step 1:** Barrido Playwright sobre todas las `PUBLIC_PAGES` en 1440 y 390 px, sirviendo la rama en local y ruteando `https://potenciarpymes.ar/` al servidor local para las fuentes: (a) color de fondo calculado del `<body>` = `rgb(240, 238, 232)`; (b) para cada elemento con texto visible, contraste entre su color y el fondo efectivo (primer ancestro con fondo opaco) ≥ 4,5 (≥ 3 si el texto es ≥ 24 px o ≥ 18,66 px negrita), listando los que fallen; (c) imágenes con `filter: invert`, o con nombre que contenga `blanco`/`white`, listadas para mirarlas; (d) sin scroll horizontal en 390 px; (e) captura de página completa.
- [ ] **Step 2:** Corregir lo que el barrido marque (en las hojas, no en los textos) hasta que (a), (b) y (d) den cero fallas. Lo de (c) que no se resuelva con `.pp-ink-block` se anota para pedir el recurso a Jonathan.
- [ ] **Step 3:** `node --test tests/` → verde. Push; Lighthouse en la vista previa de Vercel de la portada, `/tiendanube`, `/diagnostico`, `/blog/tiendanube-guia-completa` en celular: rendimiento ≥ 95, accesibilidad 100, CLS < 0,1. La portada debe dar lo mismo que en producción.
- [ ] **Step 4:** Commit de las correcciones. Anotar en el ledger los números.
- [ ] **Step 5 (corte):** Mostrar a Jonathan capturas de 4–5 páginas y preguntar si publica la fase A sola. Sin «Sí, publicá» no se mezcla a `main`. La fase B sigue en la misma rama de todos modos.

## Fase B — las cuatro que más venden

Patrón común (tareas 9–12): hero de servicio en papel (h1 sin cambios; subtítulo y botón lima de contacto existentes) → problemas que resuelve (texto existente) → qué incluye como `.pp-numgrid` → prueba real (`.pp-case` + `.pp-credential`) → proceso → preguntas frecuentes existentes → contacto. Reusar textos existentes; cada bloque nuevo o movido lleva `<!-- TEXTO A APROBAR -->`. La foto de SEO de la tarea 1 debe seguir pasando (h1, título y descripción iguales). Cada tarea: prueba de estructura (orden de secciones por clase, presencia del caso y de la credencial, cantidad de `TEXTO A APROBAR` > 0, sin cifras nuevas: los números en el texto visible son los mismos que en `main` salvo los del perfil de Hardtech en la tarea 11), capturas en 1440 y 390, `node --test tests/` verde, commit.

### Task 9: Tiendanube

- Caso: el de la portada que sea un trabajo en Tiendanube (revisar el texto de cada caso en `index.html`; si hay más de uno, Hardtech Store y Nutrepharma). Credencial: Tiendanube Partners, `assets/tiendanube/tiendanube-partners-horizontal.png` (231×132).
- [ ] Prueba de estructura → FALLA → reordenar `tiendanube.html` → verde → capturas → commit «Tiendanube con el patrón de la portada».

### Task 10: Diagnóstico

- No hay caso de cliente: la «prueba» es el proceso (qué mira el diagnóstico, qué entrega) en `.pp-numgrid`, más las credenciales de la portada. El test de 4 preguntas y el formulario no cambian de lógica ni de nombres de campos.
- [ ] Prueba de estructura + `limites-formularios` y `diagnostic-quiz` verdes → reordenar `diagnostico.html` → recorrido Playwright completo del test sin enviar → commit «Diagnóstico con el patrón de la portada».

### Task 11: Mercado Libre

- Caso: Hardtech Store. Datos del perfil público, tal cual y con fecha: «Tienda oficial de Mercado Libre · MercadoLíder Platinum · +10 mil ventas · +9.600 seguidores · +100 productos (perfil público, consultado el 9/12/2026)». Ningún texto los presenta como resultado de Potenciar Pymes. Qué hizo Potenciar Pymes en esa cuenta: dejar un lugar marcado `<!-- TEXTO A APROBAR -->` con un texto neutro tomado de lo que ya dice el caso de Hardtech en la portada, y pedir a Jonathan que lo confirme. Credencial: la de Mercado Libre que ya usa la portada. Referencia: `docs/superpowers/specs/recursos-2026-12-09/hardtech-mercadolibre-perfil.png`.
- [ ] Prueba de estructura (incluye que la fecha de consulta aparece junto a los números y que no hay verbos de logro como «logramos», «conseguimos», «llevamos» cerca de ellos) → FALLA → reordenar `mercado-libre.html` → verde → capturas → commit «Mercado Libre con el patrón de la portada y el caso Hardtech».

### Task 12: Web profesional

- Casos: Nutrepharma Bolivia (web de captación con formulario, diseño, SEO, GEO, desarrollo y hosting; no es e-commerce) y Marcas Muro (`assets/casos/marcasmuro.jpg`). Conservar el portfolio existente si ya muestra trabajos reales.
- [ ] Prueba de estructura → FALLA → reordenar `web-profesional.html` → verde → capturas → commit «Web profesional con el patrón de la portada».

### Task 13: Revisión final y entrega

- [ ] Repetir el barrido de la tarea 8 sobre todo el sitio.
- [ ] Push y Lighthouse en la vista previa de Vercel de las 4 páginas de la fase B y la portada (mismas metas).
- [ ] Revisión de toda la rama por un revisor en el modelo más capaz, con este plan y el spec.
- [ ] Mostrar a Jonathan las capturas y la lista de textos `TEXTO A APROBAR`. Con su OK, sacar las marcas y ajustar las pruebas. Publicar solo con «Sí, publicá».
