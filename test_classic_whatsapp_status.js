const assert = require('node:assert/strict');

const fs = require('node:fs');

const vm = require('node:vm');



const page = fs.readFileSync('./admin.html', 'utf8');

const start = page.indexOf('function whatsappConnectionStatus(input)');

assert.notEqual(start, -1, 'classic admin exposes a shared WhatsApp classifier');

const bodyStart = page.indexOf('{', start);

let depth = 0;

let end = -1;

for (let i = bodyStart; i < page.length; i += 1) {
  
  if (page[i] === '{') depth += 1;
  
  if (page[i] === '}') {
    
    depth -= 1;
    
    if (depth === 0) {
      
      end = i + 1;
      
      break;
      
    }
    
  }
  
}

assert.notEqual(end, -1, 'classifier function is complete');

const classify = vm.runInNewContext(`${page.slice(start, end)}; whatsappConnectionStatus`);



const qr = classify({ ready: false, sessionConnected: false, whatsappState: 'qr' });

assert.equal(qr.ready, false);

assert.equal(qr.connected, false);

assert.equal(qr.label, 'بانتظار مسح QR');

assert.equal(qr.tone, 'bad');



const setupConnected = classify({ ready: false, sessionConnected: true, whatsappState: 'setup_only' });

assert.equal(setupConnected.ready, false);

assert.equal(setupConnected.connected, true);

assert.equal(setupConnected.label, 'متصل · وضع الإعداد');

assert.equal(setupConnected.tone, 'warn');



const staleConfiguredFlag = classify({ ready: false, sessionConnected: false, botConnected: true, whatsappState: 'disconnected' });

assert.equal(staleConfiguredFlag.connected, false, 'explicit session state overrides legacy configured-phone flags');

assert.equal(staleConfiguredFlag.label, 'غير متصل · disconnected');



const ready = classify({ ready: true, sessionConnected: true, whatsappState: 'ready' });

assert.equal(ready.ready, true);

assert.equal(ready.connected, true);

assert.equal(ready.label, 'جاهز');

assert.equal(ready.tone, 'ok');



assert.ok(page.includes("['WhatsApp',whatsappConnectionStatus(status).label]"));

assert.doesNotMatch(page, /status\.whatsappState\|\|status\.ready/);

assert.ok(page.includes("setMetric('wa',wa.label,wa.tone)"));



console.log('classic admin WhatsApp status classification (QR/setup-only/ready): PASS');










