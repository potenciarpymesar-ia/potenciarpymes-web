# Rediseño de la portada «nivel u$s20.000» — etapa 1

Fecha: 2026-12-08 · Estado: borrador para aprobación de Jonathan · Rama: `feat/rediseno-portada`

## Intención

Potenciar Pymes quiere **más consultas**. En una consultora digital, la web es la primera prueba del trabajo: si se ve prolija, el dueño de una pyme piensa «esta gente sabe ordenar lo mío». Hoy la portada tiene dos mitades: el hero nuevo (papel, tinta y lima, publicado en `0588c7f`) y, debajo, el estilo oscuro anterior. Eso transmite «a medio hacer».

Search Console (últimos 3 meses): 11 clics desde Google, 5 a la portada. La gente llega por Instagram, WhatsApp, anuncios o directo, y casi toda entra por la portada. Por eso la etapa 1 es **la portada completa más las páginas donde empieza la consulta**.

## Objetivos

- Toda la portada en un solo lenguaje visual, el del hero: Paper `#F0EEE8`, Ink `#11110F`, Lime `#D7FF3F`, Bricolage Grotesque, Manrope y Georgia itálica como acento.
- Un recorrido corto: problema → frentes → prueba (casos) → quién soy → por dónde empezar → contacto.
- Lucir mucho más la prueba real que ya existe: 4 casos y las credenciales Partner.
- Las piezas nuevas (títulos de sección, grilla numerada, lista de casos, franja, tarjetas de acción) se construyen **en el sistema compartido** (`design-system.css` y tokens) para que la etapa 2 las reutilice en las páginas internas.
- Éxito medible: las consultas (test de 4 preguntas, chequeo web, formulario y WhatsApp) se comparan antes y después con los eventos que ya existen.

## No objetivos (etapa 1)

- Las ~35 páginas internas, el blog y las páginas legales: van en la etapa 2, sobre el sistema que deje esta etapa.
- Cambiar el hero: se conserva tal cual. Solo queda el ajuste pendiente de no separar letras con «reducir movimiento».
- Reescribir textos: se reordenan y se recortan los que ya están; los textos nuevos son pocos y Jonathan los aprueba.

## Anti-objetivos (fracaso aunque «funcione»)

- Inventar cifras, testimonios, logos, resultados o urgencia. Copiar textos o diseños de las referencias.
- Perder SEO o GEO: mismo `<title>`, mismas metas, mismo JSON-LD, títulos en orden y texto importante en HTML real.
- Romper la medición: se mantienen las clases `track-*`, los eventos y medicion.js, sin datos personales en eventos.
- Volver lenta la portada o mover el diseño al cargar: CLS menor a 0,1 en todos los anchos y nada de librerías nuevas pesadas.
- Que la botonera de contacto quede escondida por un efecto.
- Tocar el formulario sin mantener validación en el servidor, límites de largo y rate limit (hoy ya existen; no se cambia su lógica).

## Restricciones

- HTML, CSS y JS sin framework; GSAP 3.13.0 ya incluido; Vercel. Mantener las 1020 pruebas y sumar las nuevas.
- Accesibilidad: contraste AA, teclado, `prefers-reduced-motion` y un solo control de pausa para todo lo que se mueva.
- Nada se publica sin el «Sí, publicá» de Jonathan; se trabaja con versión de prueba en Vercel.

## Enfoques considerados

| Enfoque | A favor | En contra |
|---|---|---|
| A. Sistema primero: cambiar el estilo compartido y que pasen las 40 páginas juntas | Todo parejo rápido | Las páginas clave quedan «correctas», no premium; un cambio enorme de golpe |
| **B. Portada y camino de la consulta primero, construidos sobre el sistema (elegido)** | Lo que más se ve queda premium primero y se mide; nada se tira | Unas semanas con páginas internas en el estilo viejo |
| C. Cada página a medida | Lo más premium | Lento, caro, reglas duplicadas; no se justifica con el tráfico actual |

Jonathan eligió **B** el 2026-12-08.

## Referencias y qué se toma (como idea, sin copiar)

- **Hero propio:** la base de todo. Titular monumental, acento itálico, lima solo para marcar, sombra dura de 4 px estilo impreso.
- **Kravonia:** los casos como lista numerada (01/04) con rubro, qué se trabajó y una imagen grande; una franja de postura («lo que no hago»).
- **Espacio CR:** la grilla numerada con líneas finas, el microtexto editorial y el ritmo amplio.
- **AAEC / CEFSA:** títulos con una palabra destacada (aquí itálica Georgia o resaltado lima). De CEFSA **no** se toman las fotos de stock ni el azul genérico.
- **text-effects (MIT) y Uiverse (MIT):** el resaltado tipo marcador y el botón impreso, ya usados en el hero.

## La portada nueva, de arriba hacia abajo

Las secciones actuales se mapean así (entre paréntesis, el `class` de hoy):

1. **Hero:** sin cambios.
2. **Credenciales** (`ecommerce-trust`): pasa a una franja fina en papel con Tiendanube Partner, Mercado Libre Partner y Envío Nube Partner, más el enlace «Consultar por mi cuenta de Mercado Libre». Sin título grande.
3. **«¿Te pasa algo de esto?»** (`insight-sequence`, primera parte): los 3 problemas (consultas que se pierden, ventas sin explicación, herramientas separadas) como tres bloques numerados grandes en INK sobre papel.
4. **Los 5 frentes:** grilla numerada 01–05 con líneas finas al estilo Espacio CR; cada celda con el nombre, una línea y un enlace a su página (Tiendanube, Mercado Libre, Redes, SEO y GEO, Procesos). No repite el texto de las tarjetas del hero: aquí cada celda lleva a la página de servicio.
5. **Cómo trabajo** (`insight-sequence`, segunda parte): los 5 pasos (Detectar → Mejorar) como línea de tiempo horizontal en escritorio y vertical en celular.
6. **Casos reales** (`proof-cases`): lista numerada 01–04 al estilo Kravonia. Cada fila tiene número, rubro, marca, «qué se trabajó» y «resultado» con los textos actuales, más una imagen grande (ver decisiones abiertas). Al pasar el mouse, la fila se marca con lima; en celular, cada caso es una tarjeta.
7. **Marcas con las que trabajé** (`client-signatures`): se mantiene y pasa al estilo papel, en escala de grises.
8. **Cómo trabajo conmigo** (`founder`): texto actual en dos columnas, con el retrato de Jonathan (`jonathan-retrato.webp`, ya optimizado) y la línea «Sin promesas de ventas…».
9. **Lo que no hago:** franja nueva en INK con texto lima. Contenido propuesto, a aprobar: «No prometo ventas · No invento números · No te ato a contratos largos · No vendo herramientas que no necesitás». Cada frase tiene que ser cierta para Jonathan.
10. **Por dónde empezar** (`diagnostic` + `statement`): tres tarjetas de acción en papel con sombra dura (test gratis, chequeo web y diagnóstico completo pago), con el bloque «Qué recibís» integrado a la tarjeta paga.
11. **Para profesionales** (`professional-launch`): se mantiene como franja lima, ajustada a la nueva tipografía.
12. **Preguntas frecuentes** (`ia-faq`): acordeón accesible con el mismo contenido; el JSON-LD de FAQ no cambia.
13. **Contacto** (`contact`): fondo INK como cierre. WhatsApp como acción principal y el formulario actual sin tocar su lógica.
14. **Pie:** igual en contenido; estilo unificado.

**Títulos de sección:** Bricolage 700 angosta, con una palabra en Georgia itálica o con resaltado lima. Se usa uno solo de los dos por título. Ejemplo: «Problemas distintos. Sistemas con *dirección*».

**Movimiento:** cada sección entra con un fundido corto al aparecer (GSAP, ya presente), sin secuestrar el scroll y respetando «reducir movimiento» y la pausa del hero. Nada de parallax pesado.

## Sistema compartido (lo que hereda la etapa 2)

Se agregan a `design-system.css`, con prefijo `pp-`, las piezas título de sección, grilla numerada, lista de casos, franja de postura, tarjeta de acción y acordeón. También los tokens de papel y tinta que ya usa el hero, que hoy viven solo en `home-hero.css`. `DESIGN.md` se actualiza con cada pieza.

## Decisiones abiertas (de Jonathan)

1. **Imágenes de los casos.** No hay capturas en el proyecto. Opciones: que Jonathan las pase, que yo capture las webs públicas de los clientes con su permiso, o usar mosaicos tipográficos sin foto. Recomendación: capturas reales, porque son la mejor prueba.
2. **La franja «Lo que no hago»:** confirmar o corregir cada frase.
3. **Conectia:** hoy la portada no muestra la cifra de facturación ni «5 personas a cargo». Se mantiene así salvo que Jonathan confirme esos datos.

## Decisiones tomadas tras la revisión (criterio de Claude, a confirmar por Jonathan al leer)

- **Casos sin imagen todavía:** la fila se construye para funcionar con o sin imagen. Mientras no haya capturas aprobadas, se usa un mosaico tipográfico (número, rubro y canales) del mismo tamaño que la imagen futura, así no hay salto (CLS) al cambiarla. No se bloquea la sección.
- **Textos nuevos:** los redacta Claude como provisionales, marcados en el HTML con un comentario `<!-- TEXTO A APROBAR -->`, y Jonathan los aprueba sobre la versión de prueba antes de publicar. No hay parada intermedia.
- **Los 5 frentes:** enlazan a páginas que ya existen: `/tiendanube`, `/mercado-libre`, `/contenido-ia` (Redes), `/seo-geo` y `/automatizaciones` (Procesos). La línea de cada celda sale de la meta descripción de esa página, recortada, sin texto inventado. Antes de construir se verifica que cada ruta responda 200.
- **Pruebas existentes:** se actualizan solo las que fijan el orden o las clases viejas de la portada, y cada cambio se informa. Nunca se aflojan pruebas de SEO, JSON-LD, medición, formulario ni seguridad.
- **Preguntas frecuentes:** se mantiene el marcado actual (`div.ia-faq-item` con `h3` y `p`, siempre visible), que fija `tests/visibilidad-ia.test.cjs` y que conviene para GEO. Solo cambia el estilo. Se descarta el acordeón.
- **Retrato en «Cómo trabajo conmigo»:** al aprobar este documento, Jonathan aprobó sumar su foto ahí. Se actualizan a propósito las pruebas de `confianza.test.cjs` que hoy exigen cero fotos en la portada.
- **Contacto:** se puede cambiar el estilo visual. Se conservan los ids, los `name` de los campos, las clases `track-*`, el honeypot y el JS del formulario. La lógica del servidor no se toca.
- **Línea base:** antes de publicar, Jonathan anota de GA4 las consultas de los 30 días previos (test, chequeo, formulario y WhatsApp). La comparación se hace a los 30 días de publicar, sabiendo que con poco tráfico es una señal y no una prueba.
- **Tokens:** papel y tinta se agregan a la vez en `design-tokens.json` y en `design-tokens.css`, y se verifica que ninguna prueba los compare de forma rígida.

## Lo que queda a criterio del constructor

Espaciados, breakpoints, la duración exacta de las animaciones, cómo se parte el CSS y los nombres de las clases nuevas, siempre dentro de los límites de arriba.

## Verificación antes de pedir el OK

- `node --test tests/`: todas pasan, más pruebas nuevas de estructura (orden de secciones, un solo h1, títulos en orden, clases `track-*` intactas, JSON-LD igual).
- Playwright a 1440, 1280, 1024, 768 y 390: sin desbordes, contraste AA, CLS < 0,1, la acción principal visible, teclado, «reducir movimiento» y sin JavaScript.
- Lighthouse en celular sin pérdida frente a la producción actual.
- Versión de prueba en Vercel para que Jonathan la revise en la computadora y en el celular.
