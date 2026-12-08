const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'diagnostico.html'), 'utf8');
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(s => s.includes('var answers ='));
function harness(reply, search = '') {
  const elements = new Map();
  function element(id) {
    if (!elements.has(id)) elements.set(id, { value: '', textContent: '', innerHTML: '', disabled: false, hidden: false, style: {}, listeners: {}, classList: { add(){}, remove(){} }, setAttribute(){}, addEventListener(type, fn){ this.listeners[type] = fn; }, focus(){ this.focused = true; }, querySelector(){ return element('heading'); } });
    return elements.get(id);
  }
  const events = [], requests = [], pixels = [], urls = [];
  const context = vm.createContext({ document: { addEventListener(){}, querySelectorAll: () => [], getElementById: element }, window: { fbq: (...args) => pixels.push(JSON.parse(JSON.stringify(args))), dataLayer: events, location: { hostname: 'ejemplo.invalid', pathname: '/diagnostico', search }, fetch: async (url, options) => { urls.push(url); requests.push(JSON.parse(options.body)); return reply(); }, matchMedia: () => ({ matches: true }), scrollTo(){} }, console, URLSearchParams, AbortController, setTimeout, clearTimeout });
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..','medicion.js'),'utf8'),context);
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..','contact-client.js'),'utf8'),context);
  vm.runInContext(script, context);
  context.answers = { q1:['whatsapp'], q2:['boca'], q3:'mide_bien', q5:'sin_tiempo' };
  element('inp-nombre').value = 'TEST POTENCIAR PYMES'; element('inp-wa').value = '+54000000000';
  return { context, element, events, requests, pixels, urls };
}
test('profesional con referidos no recibe brechas por canales que no declaró necesitar', () => {
  const h = harness();
  assert.equal(h.context.getGaps().some(g => /Mercado Libre|e-commerce|SEO ni GEO|Sin canal/.test(g.title)), false);
});
test('el problema declarado ocupa la primera prioridad para los cinco problemas', () => {
  const h = harness();
  for (const pain of ['sin_clientes','ads_sin_retorno','desconectado','sin_tiempo','sin_datos']) { h.context.answers.q5 = pain; assert.equal(h.context.getGaps()[0].id, pain); }
});
test('cantidad de canales no producen juicio de madurez', () => {
  const h = harness();
  const first = JSON.stringify(h.context.getNivel());
  h.context.answers.q1 = ['ml','tiendanube','redes']; h.context.answers.q2 = ['ads','mlads','seo'];
  assert.equal(JSON.stringify(h.context.getNivel()), first);
  assert.match(first, /Orientación basada en respuestas/);
});
for (const [name, body] of [['200 sin recibo',{ok:true}], ['guardado false',{stored:false,leadId:'x'}], ['sin identificador',{stored:true}]]) {
  test(name + ': no registra lead, conserva contacto y permite reintentar', async () => {
    const h = harness(() => ({ok:true,json:async()=>body}));
    h.context.showResult();
    await h.context.sendDiagnosticContact();
    assert.equal(h.events.some(e => ['generate_lead','diagnostico_contact_saved','diagnostico_contact_sent'].includes(e.event)), false);
    assert.equal(h.pixels.some(e => e[1] === 'Lead'), false);
    assert.equal(h.element('inp-nombre').value, 'TEST POTENCIAR PYMES');
    assert.equal(h.element('diagnosticContactSubmit').disabled, false);
    assert.equal(h.element('diagnosticContactForm').hidden, false);
    assert.equal(h.element('resultStep').style.display, 'block');
    assert.match(h.element('diagnosticContactStatus').textContent, /reintentar/i);
  });
}
test('guardado confirmado conserva orientación y emite conversiones después del recibo', async () => {
  const h = harness(() => ({ok:true,json:async()=>({ok:true,stored:true,leadId:'test-local-1',notification:{status:'failed'}})}));
  h.context.showResult();
  await h.context.sendDiagnosticContact();
  assert.equal(h.events.filter(e=>e.event==='generate_lead').length,1);
  assert.equal(h.element('resultStep').style.display,'block');
  assert.match(h.element('res-titulo').textContent,/tiempo/i);
  assert.equal(h.requests[0].score,null);
  assert.equal(h.requests[0].problema_declarado,'sin_tiempo');
  assert.equal(h.element('diagnosticContactStatus').textContent, 'Listo, recibí tus datos. Te voy a escribir por WhatsApp');
  assert.equal(h.element('diagnosticContactForm').hidden, true);
  assert.equal(h.element('diagnosticContactSubmit').hidden, true);
  assert.deepEqual(h.pixels.filter(e => e[1] === 'Lead'), [['track','Lead',{content_name:'test_4_preguntas'}]]);
  assert.equal(h.events.filter(e=>e.event==='diagnostico_contact_saved').length,1);
  assert.equal(h.events.some(e=>JSON.stringify(e).includes('TEST POTENCIAR')),false);
});
test('doble clic durante envío realiza una sola solicitud y conserva respuestas ante error de red', async () => {
  let rejectRequest;
  const pending = new Promise((resolve,reject)=>{rejectRequest=reject;});
  const h = harness(() => pending);
  h.context.showResult();
  const first = h.context.sendDiagnosticContact(); const second = h.context.sendDiagnosticContact();
  assert.equal(h.requests.length,1);
  rejectRequest(new Error('offline'));
  await Promise.all([first,second]);
  assert.equal(h.context.answers.q5,'sin_tiempo');
  assert.equal(h.element('diagnosticContactSubmit').disabled,false);
  assert.equal(h.pixels.some(e=>e[1]==='Lead'),false);
});
test('un error HTTP conserva idempotencia y el reintento confirmado guarda una sola vez', async () => {
  let attempt = 0;
  const h = harness(() => ++attempt === 1 ? {ok:false,json:async()=>({stored:false,retryable:true})} : {ok:true,json:async()=>({ok:true,stored:true,leadId:'test-retry',notification:{status:'sent'}})});
  h.context.showResult();
  await h.context.sendDiagnosticContact();
  assert.equal(h.element('resultStep').style.display,'block');
  assert.equal(h.events.filter(e=>e.event==='generate_lead').length,0);
  await h.context.sendDiagnosticContact();
  assert.equal(h.requests[0].requestId,h.requests[1].requestId);
  assert.equal(h.events.filter(e=>e.event==='generate_lead').length,1);
  assert.equal(h.element('resultStep').style.display,'block');
});
test('perfiles comercio, profesional y servicio local mantienen la prioridad declarada sin prescribir canales nuevos', () => {
  const h = harness();
  for (const profile of [
    {q1:['whatsapp'],q2:['boca'],q3:'no_mide',q5:'sin_clientes'},
    {q1:['ml','tiendanube'],q2:['ads'],q3:'mide_algo',q5:'ads_sin_retorno'},
    {q1:['redes'],q2:['nada'],q3:'mide_bien',q5:'desconectado'}
  ]) {
    h.context.answers=profile;
    const priorities=h.context.getGaps();
    assert.equal(priorities[0].id,profile.q5);
    assert.equal(priorities.some(g=>/Sin presencia|Sin e-commerce|Sin SEO|GA4 configurado|complemento necesario/.test(g.title+' '+g.desc)),false);
  }
});
test('no atraigo actualmente es excluyente con canales declarados y permite deseleccionar', () => {
  const h=harness();
  h.context.answers.q2=['ads','seo'];
  h.context.toggleMultiAnswer('q2','nada');
  assert.equal(JSON.stringify(h.context.answers.q2),'["nada"]');
  h.context.toggleMultiAnswer('q2','boca');
  assert.equal(JSON.stringify(h.context.answers.q2),'["boca"]');
  h.context.toggleMultiAnswer('q2','boca');
  assert.equal(JSON.stringify(h.context.answers.q2),'[]');
});
test('envío aceptado por Resend registra una conversión sin marcar guardado', async () => {
  const h=harness(()=>({ok:true,json:async()=>({ok:true,stored:false,delivery:{status:'accepted',provider:'resend'}})}));
  h.context.showResult();
  await h.context.sendDiagnosticContact();
  assert.equal(h.element('resultStep').style.display,'block');
  assert.equal(h.element('diagnosticContactStatus').textContent, 'Listo, recibí tus datos. Te voy a escribir por WhatsApp');
  for (const event of ['generate_lead', 'diagnostico_completado', 'diagnosis_completed']) {
    assert.equal(h.events.filter(e=>e.event===event).length,1);
  }
  assert.equal(h.events.some(e=>e.event==='diagnostico_contact_saved'),false);
  assert.equal(h.events.filter(e=>e.event==='diagnostico_contact_sent').length,1);
});
test('el contacto no puede volver a las preguntas y conserva la orientación durante y después del error', async () => {
  let rejectRequest;
  const pending=new Promise((resolve,reject)=>{rejectRequest=reject;});
  const h=harness(()=>pending);
  h.context.currentStep=4;
  h.context.showResult();
  const submit=h.context.sendDiagnosticContact();
  h.context.goTo(4);
  assert.equal(h.context.currentStep,4);
  assert.equal(h.element('step4').style.display,'none');
  assert.equal(h.element('resultStep').style.display,'block');
  rejectRequest(new Error('offline'));
  await submit;
  h.context.goTo(4);
  assert.equal(h.context.currentStep,4);
  assert.equal(h.element('step4').style.display,'none');
  assert.equal(h.context.answers.q5,'sin_tiempo');
});

for (const source of ['guia-auditoria-claude', 'guia-prompts-claude-whatsapp']) {
  test('registra ' + source + ' solo en la conversión confirmada', async () => {
    const h = harness(() => ({ok:true,json:async()=>({ok:true,stored:true,leadId:'test-source'})}), '?source=' + source);
    h.context.showResult();
    await h.context.sendDiagnosticContact();
    assert.equal(h.events.find(e => e.event === 'generate_lead').source, source);
    assert.equal(Object.hasOwn(h.requests[0], 'source'), false);
  });
}

test('cuatro respuestas muestran la orientación completa sin contacto ni pedidos de red, una vez por carga', () => {
  const h = harness(() => { throw new Error('no debe pedir red'); });
  h.element('inp-nombre').value = ''; h.element('inp-wa').value = '';
  h.context.currentStep = 4;
  h.context.trackDiagnosisStart(); h.context.trackDiagnosisStart();
  h.context.showResult(); h.context.showResult();
  assert.equal(h.requests.length, 0);
  assert.equal(h.element('resultStep').style.display, 'block');
  assert.match(h.element('res-titulo').textContent, /Tu primer tema: recuperar tiempo en la operación\./);
  assert.match(h.element('res-gaps').innerHTML, /Recuperar tiempo en la operación/);
  assert.equal(h.element('res-titulo').focused, true);
  assert.equal(h.element('res-titulo').tabIndex, -1);
  for (const event of ['diagnostico_iniciado','diagnostico_answers_completed','diagnostico_completado','diagnosis_completed','diagnostico_result_shown']) {
    assert.equal(h.events.filter(e=>e.event===event).length,1,event);
  }
  assert.deepEqual(h.pixels, [['trackCustom','TestIniciado'],['trackCustom','TestCompletado']]);
  assert.equal(h.events.some(e=> /contact|lead/.test(e.event)), false);
  const result = html.slice(html.indexOf('<!-- RESULT -->'), html.indexOf('</main>'));
  for (const text of ['Diagnóstico Digital Completo','/auditoria-web','¿Querés que la conversemos?','/privacidad']) assert.ok(result.includes(text), text);
  assert.ok(result.indexOf('id="res-web-check"') < result.indexOf('id="diagnosticContactForm"'));
  assert.match(html, /id="next4" onclick="showResult\(\)" disabled>Ver mi orientación/);
});

test('una respuesta faltante no permite resultado ni envío', async () => {
  for (const [key, value] of [['q1',[]],['q2',[]],['q3',''],['q5','']]) {
    const h = harness(); h.context.answers[key] = value;
    h.context.showResult();
    await h.context.sendDiagnosticContact();
    assert.equal(h.requests.length,0);
    assert.notEqual(h.element('resultStep').style.display,'block');
    assert.equal(h.events.length,0);
    assert.equal(h.pixels.length,0);
  }
});

test('progreso en cuatro pasos: 25, 50, 75 y 100 por ciento', () => {
  const h = harness();
  [25,50,75,100].forEach((pct,index)=>{
    h.context.updateProgress(index+1);
    assert.equal(h.element('progressPct').textContent,pct+'%');
    assert.equal(h.element('progressFill').style.width,pct+'%');
    assert.equal(h.element('progressLabel').textContent,'Pregunta '+(index+1)+' de 4');
  });
  assert.match(html, /id="progressPct">25%/);
  assert.match(html, /id="progressFill" style="width:25%"/);
});

test('Lead espera un recibo correcto y no se duplica después del éxito', async () => {
  let resolveRequest;
  const h = harness(()=>new Promise(resolve=>{resolveRequest=resolve;}));
  h.context.showResult();
  const first = h.context.sendDiagnosticContact();
  const second = h.context.sendDiagnosticContact();
  assert.equal(h.requests.length,1);
  assert.equal(h.events.filter(e=>e.event==='diagnostico_contact_submitted').length,1);
  assert.equal(h.events.some(e=>e.event==='generate_lead'),false);
  assert.equal(h.pixels.some(e=>e[1]==='Lead'),false);
  resolveRequest({ok:true,json:async()=>({ok:true,stored:true,leadId:'confirmed'})});
  await Promise.all([first,second]);
  await h.context.sendDiagnosticContact(); h.context.showResult();
  assert.equal(h.requests.length,1);
  assert.equal(h.events.filter(e=>e.event==='generate_lead').length,1);
  assert.equal(h.pixels.filter(e=>e[1]==='Lead').length,1);
  assert.equal(h.pixels.filter(e=>e[1]==='TestCompletado').length,1);
  assert.equal(h.events.filter(e=>e.event==='diagnostico_completado').length,1);
  assert.deepEqual(h.urls,['/api/diagnostic-lead']);
  assert.deepEqual({...h.requests[0],requestId:'id'}, {
    nombre:'TEST POTENCIAR PYMES', whatsapp:'+54000000000',score:null,
    nivel:'Orientación basada en respuestas',canales:'whatsapp',brechas:'Recuperar tiempo en la operación',
    problema_declarado:'sin_tiempo',respuestas:{q1:['whatsapp'],q2:['boca'],q3:'mide_bien',q5:'sin_tiempo'},requestId:'id'
  });
});

test('ningún enlace ni evento lleva nombre, teléfono ni source arbitrario en éxito o error', async () => {
  for (const fail of [false,true]) {
    const h = harness(()=>({ok:!fail,json:async()=>fail?{error:'unconfirmed'}:{ok:true,stored:true,leadId:'confirmed'}}), '?source=NombrePrivado');
    h.element('inp-nombre').value='NombrePrivado'; h.element('inp-wa').value='+5491199988877';
    h.context.showResult();
    const direct = h.element('res-result-whatsapp').href;
    assert.equal(new URL(direct).searchParams.get('text'),'Hola, hice el test y mi primer tema es: Recuperar tiempo en la operación. Quiero conversar sobre por dónde empezar.');
    await h.context.sendDiagnosticContact();
    for (const id of ['res-result-whatsapp','diagnosticFailureWhatsApp']) {
      assert.doesNotMatch(decodeURIComponent(h.element(id).href || ''), /NombrePrivado|5491199988877/);
    }
    assert.doesNotMatch(JSON.stringify([h.events,h.pixels]), /NombrePrivado|5491199988877/);
    if(fail) {
      assert.equal(h.element('diagnosticFailureWhatsApp').hidden,false);
      assert.equal(h.element('inp-wa').value,'+5491199988877');
    }
  }
});

test('un WhatsApp rechazado conserva el contacto y la salida directa sin convertir', async () => {
  const h = harness(()=>({ok:false,json:async()=>({error:'invalid_whatsapp'})}));
  h.context.showResult();
  await h.context.sendDiagnosticContact();
  assert.match(h.element('diagnosticContactStatus').textContent,/Revisá el número de WhatsApp/);
  assert.equal(h.element('inp-nombre').value,'TEST POTENCIAR PYMES');
  assert.equal(h.element('inp-wa').value,'+54000000000');
  assert.equal(h.element('diagnosticContactForm').hidden,false);
  assert.equal(h.element('diagnosticContactSubmit').disabled,false);
  assert.match(h.element('res-result-whatsapp').href,/^https:\/\/wa\.me\//);
  assert.equal(h.events.some(e=>e.event==='generate_lead'),false);
  assert.equal(h.pixels.some(e=>e[1]==='Lead'),false);
});

test('empezar a escribir contacto cuenta una vez y no hace pedidos de red', () => {
  const h = harness();
  h.context.showResult();
  const input = h.element('diagnosticContactForm').listeners.input;
  input(); input();
  assert.equal(h.events.filter(e=>e.event==='start_diagnosis_contact').length,1);
  assert.equal(h.events.some(e=>e.event==='diagnostico_contact_submitted'||e.event==='generate_lead'),false);
  assert.equal(h.requests.length,0);
});

test('campos del contacto opcional conservan límites y máscara de Clarity', () => {
  for (const [id,max] of [['inp-nombre',100],['inp-wa',30]]) {
    const tag = [...html.matchAll(/<input\b[^>]*>/g)].find(([tag])=>tag.includes('id="'+id+'"'))?.[0];
    assert.ok(tag,id);
    assert.ok(tag.includes('maxlength="'+max+'"'));
    assert.ok(tag.includes('data-clarity-mask="true"'));
  }
});
