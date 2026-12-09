// Lista de páginas que ya están en papel (las usan las pruebas y los scripts de migración).
const SERVICE_AND_LEGAL = [
  'analisis-mensual', 'arrepentimiento', 'automatizaciones', 'contenido-ia', 'eliminacion-de-datos', 'ga4', 'google-business',
  'google-shopping', 'identidad-visual', 'inpi', 'mercado-libre', 'meta-ads', 'privacidad', 'seo-geo',
  'terminos', 'tiendanube', 'whatsapp-business',
].map((name) => `${name}.html`);
const GUIDES_BLOG_RESOURCES = [
  'automatizaciones-sin-codigo.html', 'blog.html', 'como-usar-claude-en-tu-pyme.html', 'conectar-tus-canales.html',
  'diagnostico-10-puntos.html', 'diagnostico-digital.html', 'metricas-que-importan.html', 'seo-local-pymes.html',
  'whatsapp-business-setup.html', 'soluciones.html', 'recursos.html',
  'blog/aumentar-ventas-tiendanube.html', 'blog/fichas-de-producto-tiendanube.html', 'blog/ga4-ecommerce-pymes.html',
  'blog/proteger-tu-marca-argentina.html', 'blog/tiendanube-guia-completa.html', 'blog/tiendanube-vs-mercado-libre.html',
  'recursos/auditoria-tienda-claude.html', 'recursos/guia-catalogo-mercado-libre.html', 'recursos/prompts-claude-whatsapp.html',
];
const DIAGNOSTICO_WEB_AUDITORIA = ['diagnostico.html', 'web-profesional.html', 'auditoria-web.html'];
const PAPER_PAGES = [...SERVICE_AND_LEGAL, ...GUIDES_BLOG_RESOURCES, ...DIAGNOSTICO_WEB_AUDITORIA];

module.exports = { SERVICE_AND_LEGAL, GUIDES_BLOG_RESOURCES, DIAGNOSTICO_WEB_AUDITORIA, PAPER_PAGES };