---
name: Potenciar Pymes
description: Identidad editorial vigente del sitio web
colors:
  ink: "#11110F"
  ink-soft: "#1A1A17"
  paper: "#F0EEE8"
  lime: "#D7FF3F"
  lime-hover: "#B9DC35"
typography:
  display:
    fontFamily: "Bricolage Grotesque, Arial, sans-serif"
    fontWeight: 650
  body:
    fontFamily: "Manrope, Arial, sans-serif"
    fontWeight: 400
    lineHeight: 1.7
rounded:
  none: "0"
  small: "4px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.lime}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "17px 21px"
---

# Design System: Potenciar Pymes

## Overview

**Creative North Star: "Editorial de marca"**

Identidad editorial contemporánea: titulares con carácter, contraste fuerte, aire y un acento lima reconocible. El contenido de negocio y los cinco frentes de trabajo sostienen la comunicación; los efectos acompañan su lectura.

Este documento registra la identidad vigente del código y las decisiones confirmadas por el usuario. No propone un rediseño. Los valores compartidos se mantienen en design-tokens.json; este registro no reemplaza su proceso de generación. Los ajustes específicos del hero están en home-hero.css y home-hero.js.

**Key Characteristics:**

- Tipografía expresiva y jerarquía clara.
- Negro cálido, papel y lima como identidad.
- Composición editorial con separación entre mensaje y demostración.
- Movimiento controlado y reversible.

## Colors

### Primary

LIME dirige la atención a acciones y palabras clave. Su variante hover pertenece al sistema compartido; los componentes locales pueden invertir sus colores según su CSS vigente.

### Neutral

INK sostiene los fondos oscuros; PAPER aporta contraste en texto y superficies claras. INK SOFT separa superficies sin introducir otra identidad cromática.

El hero de la portada usa el lienzo PAPER con tinta INK; el lima solo marca el frente activo, la acción principal y el resaltado «NO PARA TODO.». #E5E2D9 (papel un tono más oscuro) separa el esquema y el frente elegido. Los colores de WhatsApp, Instagram y Facebook, cuando aparecen, identifican redes y no sustituyen la paleta institucional.

## Typography

**Display Font:** Bricolage Grotesque, con Arial/sans-serif como fallback.

**Body Font:** Manrope, con Arial/sans-serif como fallback.

**Serif Accent:** Georgia itálica, como único acento serif local para palabras destacadas; no descarga otra fuente.

Conservar la familia y la expresividad de los titulares aprobados. No volver a Barlow o Barlow Condensed: eran referencias antiguas del documento de producto.

El titular del hero usa Bricolage Grotesque 700 angosta (wdth 82), clamp(2.8rem, 8.2vw, 8.4rem), a todo el ancho en dos líneas (cuatro en celular). Su respaldo es Arial con size-adjust 66 % («Hero Display Fallback»): ocupa el mismo ancho mientras carga la fuente y el titular no cambia de líneas. «te necesita.» y la nota marginal usan la itálica serif del sistema (Georgia): es el único acento serif y no descarga otra fuente. No aplicar estos valores a todas las páginas: el sistema compartido y las páginas existentes tienen sus propias jerarquías.

## Layout

El sitio usa contenedores y secciones de ancho completo. El máximo compartido es 1440px; el hero usa 1360px. Arriba, el titular a todo el ancho con la nota marginal. Debajo, en escritorio, la bajada, las acciones y el tablero split-flap a la izquierda y el esquema SVG a la derecha; después, una franja con los cinco frentes (01 Tiendanube, 02 Mercado Libre, 03 Redes, 04 SEO y GEO, 05 Procesos) y una cinta de servicios en INK que se desplaza despacio.

Hasta 960px todo pasa a una columna: titular, bajada y acciones, tablero, esquema y frentes. En la portada el menú va sólido en INK porque el hero es claro. El orden DOM coincide con la secuencia visual.

## Elevation & Depth

La página se organiza principalmente por contraste y capas tonales. En el hero, la acción principal, el resaltado del titular y el núcleo del esquema llevan una sombra dura de 4px en INK (estilo impreso); no hay sombras difusas ni brillos.

## Shapes

Controles principales rectos, bordes finos de 1,5px en INK y composiciones amplias. Las fichas del tablero son rectángulos con una línea al medio.

## Components

### Buttons

CTA principal lima con texto oscuro y etiqueta breve en mayúsculas. El hero conserva altura mínima de 54px; su foco visible se distingue del hover. La acción principal del home lleva a /diagnostico.

### Navigation

Logo oficial, enlaces claros y acceso al diagnóstico. En móvil se conserva el menú y la acción Empezar. No reemplazar el logo por una recreación tipográfica.

### Hero

Opción 1 refinada (diciembre de 2026): lienzo PAPER, sin retrato del fundador. Titular aprobado en dos líneas, nota marginal, bajada en primera persona, dos acciones (test de 4 preguntas y chequeo web) con efecto de botón impreso que se hunde al hacer clic, tablero split-flap de 13 fichas con pestañas 01–05, esquema SVG decorativo con íconos y núcleo en forma de ventana, cinco botones de frentes y cinta de servicios (la segunda copia de la lista es aria-hidden). Un solo ciclo GSAP sincroniza tablero, nodos, cables y botones (3,6 s por frente); elegir un frente lo muestra al instante y el ciclo sigue desde ahí. El titular se revela como una cortina, «NO PARA TODO.» se pinta como un marcador (técnica Hi-Liter de text-effects, MIT) y, solo con mouse, sus letras reaccionan al cursor. Con el menú de escritorio (desde 961px) los enlaces no se parten en dos filas. Todo comparte el botón de pausa, se detiene fuera de pantalla o con la pestaña oculta y respeta «reducir movimiento». El tablero y el esquema son decorativos (aria-hidden): la información y el estado accesible están en los botones (aria-pressed). El texto completo está en el HTML; sin script se ve quieto y legible.

### Componentes compartidos de la etapa 1

Piezas pp- de design-system.css para las secciones de la portada. Tokens --pp-paper (#F0EEE8), --pp-paper-alt (#E5E2D9), --pp-ink (#11110F) y --pp-lime (#D7FF3F), generados desde design-tokens.json (grupo editorial). La lima solo marca: resaltado, acción principal y estado activo; nunca es texto sobre papel.

- .pp-eyebrow: etiqueta en mayúsculas, Manrope 800 con tracking .09em.
- .pp-section-title: Bricolage 700 con 'wdth' 82, respaldo 'Hero Display Fallback' (definido en design-system.css, lo comparte el hero) para que no cambie de líneas al cargar la fuente. em va en Georgia itálica y mark con resaltado lima.
- .pp-numgrid + .pp-numgrid-item + .pp-numgrid-num: grilla con bordes de 1px en tinta al 16 %, número en Bricolage. Con enlaces, fondo papel oscuro en hover y foco visible de 3px; sin transición con «reducir movimiento».
- .pp-stance + .pp-stance-list: franja en tinta con texto lima en Bricolage, mayúsculas y separadores «✦». Cada frase lleva su propio «✦» delante (oculto a lectores de pantalla), así al cortar línea ninguno queda colgado al principio o al final.

### Fields

Conservar los campos y validación del formulario existente. El foco y las etiquetas deben seguir siendo perceptibles; este registro no cambia estilos ni comportamiento de formularios.

## Do's and Don'ts

### Do:

- **Do** preservar colores, fuentes y logo oficiales.
- **Do** mantener legible el titular durante las animaciones.
- **Do** separar tonos decorativos de estados y acciones.
- **Do** verificar composición móvil y pausa al cambiar movimiento.

### Don't:

- **Don't** presentar notificaciones ficticias como mensajes reales.
- **Don't** transformar la comunicación en una venta de CRM.
- **Don't** propagar el fondo diagonal a otras secciones automáticamente.
- **Don't** publicar una nueva dirección visual por el solo hecho de estar documentada.
