// Minimal Chrome DevTools Protocol helper for inspecting/controlling the Electron app.
// Usage:
//   node scripts/cdp.mjs eval "<js expression>"
//   node scripts/cdp.mjs screenshot <out.png>
//   node scripts/cdp.mjs text
import fs from 'node:fs';

const CDP_HTTP = process.env.CDP_HTTP || 'http://127.0.0.1:9222';

async function getPageTarget() {
  const targets = await (await fetch(`${CDP_HTTP}/json`)).json();
  const page = targets.find((t) => t.type === 'page' && t.title?.includes('DriveCut')) || targets.find((t) => t.type === 'page');
  if (!page) throw new Error('No page target found');
  return page;
}

class CDP {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.id = 0;
    this.pending = new Map();
    this.events = [];
  }
  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((res, rej) => {
      this.ws.addEventListener('open', res, { once: true });
      this.ws.addEventListener('error', rej, { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method) {
        this.events.push(msg);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() {
    this.ws.close();
  }
}

async function main() {
  const [cmd, ...args] = process.argv.slice(2);
  const target = await getPageTarget();
  const cdp = new CDP(target.webSocketDebuggerUrl);
  await cdp.connect();
  try {
    if (cmd === 'eval') {
      const expression = args.join(' ');
      const res = await cdp.send('Runtime.evaluate', {
        expression,
        returnByValue: true,
        awaitPromise: true,
        userGesture: true,
      });
      if (res.exceptionDetails) {
        console.error('EXCEPTION:', JSON.stringify(res.exceptionDetails, null, 2));
        process.exitCode = 1;
      } else {
        console.log(typeof res.result.value === 'string' ? res.result.value : JSON.stringify(res.result.value, null, 2));
      }
    } else if (cmd === 'screenshot') {
      const out = args[0] || 'screenshot.png';
      const res = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      fs.writeFileSync(out, Buffer.from(res.data, 'base64'));
      console.log('saved', out);
    } else if (cmd === 'text') {
      const res = await cdp.send('Runtime.evaluate', {
        expression: 'document.body.innerText',
        returnByValue: true,
      });
      console.log(res.result.value);
    } else if (cmd === 'targets') {
      const targets = await (await fetch(`${CDP_HTTP}/json`)).json();
      console.log(JSON.stringify(targets.map((t) => ({ id: t.id, title: t.title, type: t.type, url: t.url })), null, 2));
    } else {
      console.error('Unknown command:', cmd);
      process.exitCode = 1;
    }
  } finally {
    cdp.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
