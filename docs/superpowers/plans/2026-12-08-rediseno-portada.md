# Rediseño de la portada, etapa 1 — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Llevar toda la portada de potenciarpymes.ar (debajo del hero) al lenguaje papel/tinta/lima del hero, con frentes numerados, casos en lista, retrato, franja «Lo que no hago» y acciones claras, sin perder SEO, medición ni velocidad.

**Architecture:** Se conservan las secciones, ids, clases y textos actuales de `index.html` (las pruebas los fijan). La piel nueva vive en un archivo `home-sections.css` cargado después de los estilos actuales. Las piezas reutilizables (título de sección con acento, grilla numerada y franja de postura) van a `design-system.css` con prefijo `pp-` para que la etapa 2 las use en las páginas internas. Solo se agregan dos secciones nuevas en HTML (los 5 frentes y «Lo que no hago») y se mueve una (marcas).

**Tech Stack:** HTML, CSS y JS sin framework; GSAP 3.13.0 (no se suma movimiento nuevo con GSAP); pruebas `node --test tests/`; Playwright en `C:\Users\jonat\Desktop\Claude Code\playwright-pruebas`; Vercel.

**Spec:** `docs/superpowers/specs/2026-12-08-rediseno-portada-design.md`

## Global Constraints

- Colores: Paper `#F0EEE8`, Ink `#11110F`, Lime `#D7FF3F`, papel oscuro `#E5E2D9`. Tipografías: Bricolage Grotesque (títulos, `font-variation-settings:'wdth' 82`), Manrope (texto) y Georgia itálica como único acento serif.
- Lima solo para marcar (acción principal, resaltado y estado activo), nunca como texto sobre papel.
- Sombra dura `4px 4px 0 var(--ink)`. Nada de sombras difusas ni brillos.
- No inventar cifras, testimonios, logos ni resultados. Los textos de los casos no cambian.
- Los textos nuevos llevan `<!-- TEXTO A APROBAR -->` justo antes.
- Mismos `<title>`, metas y JSON-LD. Un solo `h1`. Los `h2` en orden.
- Se conservan las clases `track-*`, los ids y `name` del formulario, el honeypot y `submitContact(...)`.
- CLS < 0,1 en 1440, 1280, 1024, 768 y 390; sin desborde horizontal; contraste AA; respeta `prefers-reduced-motion`.
- Archivos en CRLF. Commits con `git -c user.name="Potenciar Pymes" -c user.email="potenciarpymes.ar@gmail.com" commit -F <archivo>`, terminados en `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- No publicar en producción: solo push de `feat/rediseno-portada` y versión de prueba de Vercel.

## Review Focus

- **Fuente de respaldo al cargar:** los títulos grandes nuevos no pueden cambiar de líneas cuando llega Bricolage. Usar `'Bricolage Grotesque','Hero Display Fallback',Arial,sans-serif` en `.pp-section-title`. Lo prueba la Tarea 8 (CLS por ancho).
- **Reglas `!important` viejas del `<style>` inline:** el bloque móvil de `index.html` usa `#main>…!important`. Las reglas nuevas tienen que ganar a 390 px. Lo prueba la Tarea 8 (capturas y contraste a 390).
- **Texto largo en celular:** «Por dónde empezar», casos y frentes a 375 px sin cortar palabras ni desbordar. Lo prueba la Tarea 8 (overflow 0 a 390).
- **Sin JavaScript:** las secciones con `.reveal` quedan visibles si el script no corre. Lo prueba la Tarea 8 (prueba sin JS: todos los `h2` visibles).
- **Foco con teclado** sobre papel: los enlaces de frentes y casos muestran un foco visible. Lo prueba la Tarea 8 (recorrido con Tab y captura del foco).

---

### Task 1: Piezas compartidas del sistema

**Files:**
- Modify: `design-tokens.css`, `design-tokens.json` (tokens de papel y tinta)
- Modify: `design-system.css` (piezas `pp-`)
- Modify: `DESIGN.md` (sección «Componentes compartidos de la etapa 1»)
- Test: `tests/sistema-editorial.test.cjs` (nuevo)

**Interfaces:**
- Produces: tokens `--pp-paper:#F0EEE8`, `--pp-paper-alt:#E5E2D9`, `--pp-ink:#11110F` y `--pp-lime:#D7FF3F` en `:root` de `design-tokens.css`, con las mismas claves en `design-tokens.json`. Clases `.pp-eyebrow`, `.pp-section-title` (con `em` en Georgia itálica y `mark` con resaltado lima), `.pp-numgrid` + `.pp-numgrid-item` + `.pp-numgrid-num`, y `.pp-stance` + `.pp-stance-list`.

- [ ] **Step 1: Write the failing test** `tests/sistema-editorial.test.cjs`:
  - `design-tokens.css` define los 4 tokens con esos valores exactos, y `design-tokens.json` los mismos 4 valores.
  - `design-system.css` contiene los selectores `.pp-section-title`, `.pp-section-title em`, `.pp-section-title mark`, `.pp-numgrid`, `.pp-numgrid-item`, `.pp-stance` y `.pp-eyebrow`.
  - `.pp-section-title` usa `'Hero Display Fallback'` en su `font-family`.
  - Hay un `@media(prefers-reduced-motion:reduce)` que anula transiciones de `.pp-numgrid-item`.
- [ ] **Step 2:** `node --test tests/sistema-editorial.test.cjs` → FAIL.
- [ ] **Step 3: Implement.** Mover el `@font-face` «Hero Display Fallback» de `home-hero.css` a `design-system.css`, para que lo compartan los dos. Definir las piezas según el spec: grilla con bordes de 1px en tinta al 16 % y número en Bricolage; franja en INK con texto lima en Bricolage, en mayúsculas y separada por «✦». Agregar una sección breve en `DESIGN.md`.
- [ ] **Step 4:** `node --test tests/` → todo PASS (1020 + nuevas). Si alguna prueba compara los tokens de forma rígida, ajustar sin aflojar su intención.
- [ ] **Step 5: Commit** «Sistema: tokens de papel y tinta y piezas editoriales compartidas».

### Task 2: Piel de la portada, credenciales y «¿Te pasa algo de esto?»

**Files:**
- Create: `home-sections.css`
- Modify: `index.html` (un `<link rel="stylesheet" href="/home-sections.css">` después de `/home-hero.css`; clases `pp-section-title` y `pp-eyebrow` en los `h2` y antetítulos de las secciones)
- Test: `tests/portada-secciones.test.cjs` (nuevo)

**Interfaces:**
- Consumes: Tarea 1.
- Produces: `home-sections.css` con todas las reglas bajo `#main>` y el patrón de sección `#main>section:not(.hero)` en papel. Las tareas 3 a 7 agregan sus bloques a este archivo.

- [ ] **Step 1: Write the failing test** `tests/portada-secciones.test.cjs`:
  - `index.html` enlaza `/home-sections.css` después de `/home-hero.css`.
  - Cada `h2` de `#problemas`, `#casos`, `#quien`, `#diagnostico`, `#contacto` y de la sección de FAQ tiene la clase `pp-section-title`.
  - Los `h2` aparecen en el orden del DOM, y hay un solo `<h1`.
- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3: Implement.**
  - Credenciales: franja fina en papel, logos en tinta y sin título grande (el `h2` queda visualmente oculto, sin `display:none`).
  - `#problemas`: los 3 problemas como bloques numerados grandes y los 5 pasos como línea de tiempo (horizontal desde 961px, vertical debajo).
  - Títulos: una palabra con `<em>` o `<mark>` en cada `h2`, solo envolviendo palabras que ya existen. No se cambia el texto.
- [ ] **Step 4:** `node --test tests/` → PASS.
- [ ] **Step 5: Commit** «Portada: piel editorial, credenciales y problemas».

### Task 3: Los 5 frentes

**Files:**
- Modify: `index.html` (sección nueva `<section class="fronts" id="frentes" aria-labelledby="fronts-title">` entre `#problemas` y `#casos`)
- Modify: `home-sections.css`
- Test: `tests/portada-secciones.test.cjs`

**Interfaces:**
- Consumes: `.pp-numgrid` (Tarea 1).

- [ ] **Step 1: Write the failing test**: `#frentes` existe entre `id="problemas"` y `id="casos"` y tiene exactamente 5 `a.pp-numgrid-item`. Sus `href`, en orden, son `/tiendanube`, `/mercado-libre`, `/contenido-ia`, `/seo-geo` y `/automatizaciones`. Cada uno lleva `01`…`05` y su nombre (Tiendanube, Mercado Libre, Redes, SEO y GEO, Procesos). La sección no tiene `<img`.
- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3: Implement.** La línea de cada celda es la `<meta name="description">` de su página, recortada a una frase y con `<!-- TEXTO A APROBAR -->`. El título es `<!-- TEXTO A APROBAR -->` «Cinco frentes, *un* sistema.». Grilla de 5 columnas desde 961px, 2 en tablet y 1 en celular. Al pasar el mouse o con foco, la celda se pone lima.
- [ ] **Step 4:** `node --test tests/` → PASS.
- [ ] **Step 5: Commit** «Portada: grilla de los 5 frentes».

### Task 4: Casos en lista y marcas

**Files:**
- Modify: `index.html` (dentro de cada `article.proof-case`, un `<div class="proof-visual" aria-hidden="true">` con el número, el rubro y los canales que ya figuran en ese caso; mover `section.client-signatures` justo después de `#casos`)
- Modify: `home-sections.css`
- Test: `tests/portada-secciones.test.cjs`

- [ ] **Step 1: Write the failing test**: hay 4 `.proof-visual` con `aria-hidden="true"` y ninguno contiene `<img` ni cifras (`/\d{2,}|\$/`). `class="client-signatures"` aparece después de `id="casos"` y antes de `id="quien"`. `home-sections.css` fija `aspect-ratio:16/10` en `.proof-visual`, para que una imagen futura ocupe el mismo lugar.
- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3: Implement.** Cada caso es una fila de 3 columnas desde 961px (número y rubro | qué se trabajó y resultado | visual). Con mouse o foco, la fila se marca con un borde lima a la izquierda. En celular es una tarjeta. El mosaico va en INK con texto lima en Bricolage. Las marcas, en escala de grises sobre papel.
- [ ] **Step 4:** `node --test tests/` → PASS. `confianza.test.cjs` debe seguir pasando sin cambios en esta tarea.
- [ ] **Step 5: Commit** «Portada: casos en lista numerada y marcas».

### Task 5: «Cómo trabajo conmigo» con retrato

**Files:**
- Modify: `index.html` (`<img src="/assets/sobre-mi/jonathan-retrato.webp" alt="Jonathan Frenquel, fundador de Potenciar Pymes" width height loading="lazy" decoding="async">` en `#quien`, con el ancho y alto reales del archivo)
- Modify: `home-sections.css`
- Modify: `tests/confianza.test.cjs` (líneas 38 y 53)

- [ ] **Step 1: Update tests deliberately**: en la línea 38, `#quien` tiene exactamente 1 `<img` con `src` de `jonathan-retrato.webp` y `loading="lazy"`. En la línea 53, la portada tiene exactamente 1 foto de Jonathan. Actualizar el comentario de la línea 52 con la decisión del 2026-12-08.
- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3: Implement.** Dos columnas desde 961px (retrato con borde de tinta y sombra dura | texto). Una columna en celular, con el retrato arriba y de ancho completo. El `width`/`height` del `img` evita el salto.
- [ ] **Step 4:** `node --test tests/` → PASS.
- [ ] **Step 5: Commit** «Portada: retrato en Cómo trabajo conmigo».

### Task 6: «Lo que no hago», por dónde empezar, profesionales, FAQ, contacto y pie

**Files:**
- Modify: `index.html` (sección nueva `<section class="pp-stance" aria-label="Lo que no hago">` entre `#quien` y `#diagnostico`)
- Modify: `home-sections.css`
- Test: `tests/portada-secciones.test.cjs`

- [ ] **Step 1: Write the failing test**:
  - La franja existe entre `id="quien"` y `id="diagnostico"`, va precedida de `TEXTO A APROBAR` y lista las 4 frases del spec.
  - El formulario de `#contacto` conserva sus `name`, el honeypot y `submitContact(data).then(function(receipt){if(window.ppPixel)window.ppPixel('contacto_portada');`.
  - Los enlaces de WhatsApp conservan `track-whatsapp`.
- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3: Implement.**
  - Franja: lista `.pp-stance-list` estática, sin animación.
  - `#diagnostico`: 3 tarjetas en papel con sombra dura, y el test gratis como la principal, en lima.
  - `.statement`: se integra visualmente debajo de la tarjeta paga, sin cambiar el orden del DOM.
  - `.professional-launch`: sigue lima, con la tipografía nueva.
  - FAQ: estilo editorial, con los mismos `div.ia-faq-item>h3+p`.
  - `#contacto` y pie: fondo INK, WhatsApp como botón principal y campos con borde claro y foco lima.
- [ ] **Step 4:** `node --test tests/` → PASS.
- [ ] **Step 5: Commit** «Portada: postura, acciones, FAQ y contacto en el estilo nuevo».

### Task 7: Pendiente del hero — reducir movimiento

**Files:**
- Modify: `home-hero.js` (línea 42: separar las letras solo si `pointerMedia.matches && !media.matches`)
- Test: `tests/home-hero.test.cjs`

- [ ] **Step 1: Write the failing test**: con `prefers-reduced-motion: reduce` y puntero fino en el fixture, el título no tiene `.hero-glyph`.
- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3: Implement** la condición.
- [ ] **Step 4:** `node --test tests/` → PASS.
- [ ] **Step 5: Commit** «Hero: no separa letras con reducir movimiento».

### Task 8: Verificación en navegador y versión de prueba

**Files:**
- Create: `C:\Users\jonat\Desktop\Claude Code\playwright-pruebas\tests\pp-portada.spec.js`, sobre la base de `pp-hero17.spec.js`: misma ruta local a `https://potenciarpymes.ar/` y bloqueo de medición.

- [ ] **Step 1: Escribir la spec.** Recorre 5 anchos y una captura de página completa por ancho, y comprueba:
  - CLS < 0,1;
  - `scrollWidth - innerWidth === 0`;
  - contraste AA en `#main *`, con la función de la spec del hero;
  - sin errores de consola;
  - un solo `h1`, `h2` visibles, y el botón principal del hero visible sin bajar.
  - Más tres pruebas aparte: «reducir movimiento» (nada con transición y `.reveal` visibles), sin JS (todos los `h2` visibles) y teclado (Tab hasta la primera celda de `#frentes`, con captura del foco).
- [ ] **Step 2:** levantar el servidor local (`scratchpad\servidor.cjs <repo> 5187`) y correr `npx playwright test tests/pp-portada.spec.js` → todo PASS. Revisar las capturas de 1440 y 390 a ojo. Corregir y repetir.
- [ ] **Step 3:** Lighthouse en celular (`npx lighthouse <url-preview> --preset=perf --form-factor=mobile`): rendimiento y accesibilidad iguales o mejores que en producción. Anotar los dos números.
- [ ] **Step 4:** `node --test tests/` → PASS. Push de `feat/rediseno-portada`. Esperar el deploy de Vercel en estado READY y pasarle a Jonathan la URL de prueba, con la lista de los textos a aprobar.
