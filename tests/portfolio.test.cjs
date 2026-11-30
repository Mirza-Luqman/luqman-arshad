const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const script = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
function setup(t, {hash = '', storageBlocked = false, observers = false} = {}) {
  const dom = new JSDOM(html, {url: 'https://mirza-luqman.github.io/luqman-arshad/' + hash, runScripts: 'outside-only', pretendToBeVisual: true});
  t.after(() => dom.window.close());
  const w = dom.window, d = w.document;
  w.matchMedia = () => ({matches: false, addEventListener() {}});
  w.HTMLCanvasElement.prototype.getContext = () => null;
  if (storageBlocked) Object.defineProperty(w, 'localStorage', { get() { throw new Error('Blocked'); }});
  w.eval(script);
  return { w, d, click: (selector) => d.querySelector(selector).click() };
}
test('unavailable canvas does not break the rest of the site', (t) => {
  const {d, click} = setup(t); assert.ok(d.documentElement.classList.contains('js-ready'));
  click('[data-project-detail="chronofret"]'); assert.equal(d.querySelector('#dossier-modal').hidden, false);
});
test('all twelve project details open with title and actions', (t) => {
  const {d, click} = setup(t);
  const ids = [...new Set([...d.querySelectorAll('[data-project-detail]')].map(b=>b.dataset.projectDetail))];
  assert.equal(ids.length, 12);
  for (const id of ids) {
    click(`[data-project-detail="${id}"]`);
    assert.ok(d.querySelector('#dossier-title').textContent.length > 3, id);
    assert.ok(d.querySelector('#dossier-actions').children.length, id);
    click('#dossier-close');
  }
});
test('dialog isolates background, wraps focus and restores trigger', (t) => {
  const {w,d,click} = setup(t);
  const trigger = d.querySelector('[data-project-detail="chronofret"]'); trigger.focus(); trigger.click();
  assert.equal(d.querySelector('main').inert, true);
  assert.equal(d.activeElement.id, 'dossier-close');
  d.activeElement.dispatchEvent(new w.KeyboardEvent('keydown', {key:'Tab', shiftKey:true, bubbles:true, cancelable:true}));
  assert.equal(d.activeElement.id, 'share-project');
  d.activeElement.dispatchEvent(new w.KeyboardEvent('keydown', {key:'Tab', bubbles:true, cancelable:true}));
  assert.equal(d.activeElement.id, 'dossier-close');
  d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
  assert.ok(d.querySelector('#dossier-modal').hidden); assert.ok(!d.querySelector('main').inert);
  assert.equal(d.activeElement, trigger);
});
test('project deep links open and browser history restores dialog state', (t) => {
  const {w,d} = setup(t, {hash:'#project/c2rust-verifier'});
  assert.match(d.querySelector('#dossier-title').textContent, /v1.2/);
  assert.equal(d.querySelector('#dossier-actions a'), null);
  assert.match(d.querySelector('#dossier-actions').textContent, /Private/);
  w.history.pushState(null, '', '#library'); w.dispatchEvent(new w.PopStateEvent('popstate'));
  assert.equal(d.querySelector('#dossier-modal').hidden,true);
});
test('unknown or malformed project hashes are safe', (t) => {
  for (const hash of ['#project/__proto__', '#project/unknown', '#project/%E0%A4%A']) {
    const {d} = setup(t, {hash}); assert.equal(d.querySelector('#dossier-modal').hidden,true);
  }
});
test('filters and multiword search intersect; reset restores all projects', (t) => {
  const {w,d,click} = setup(t); click('[data-filter="formal"]');
  const input=d.querySelector('#library-search'); input.value='cvc5 heap'; input.dispatchEvent(new w.Event('input'));
  assert.equal(d.querySelector('#project-count').textContent,'1 project');
  input.value='no-such-project'; input.dispatchEvent(new w.Event('input'));
  assert.equal(d.querySelector('#empty-library').hidden,false);
  click('.reset-library'); assert.equal(d.querySelector('#project-count').textContent,'12 projects');
  assert.equal(d.querySelector('#clear-search').hidden,true);
});
test('research and model tabs support keyboard selection and a single tab stop', (t) => {
  const {w,d} = setup(t);
  for (const group of d.querySelectorAll('[role="tablist"]')) {
    const tabs=[...group.querySelectorAll('[role="tab"]')];
    tabs[0].dispatchEvent(new w.KeyboardEvent('keydown',{key:'End',bubbles:true,cancelable:true}));
    assert.equal(d.activeElement,tabs.at(-1));
    assert.equal(tabs.at(-1).getAttribute('aria-selected'),'true');
    assert.equal(tabs.filter(t=>t.tabIndex===0).length,1);
    tabs.at(-1).dispatchEvent(new w.KeyboardEvent('keydown',{key:'Home',bubbles:true,cancelable:true}));
    assert.equal(d.activeElement,tabs[0]);
  }
  assert.equal(d.querySelector('#panel-c2rust').hidden,false);
  assert.equal(d.querySelector('#panel-sair').hidden,true);
});
test('mobile drawer closes on navigation, outside click and Escape', (t) => {
  const {w,d,click} = setup(t); click('#mobile-menu-btn');
  assert.equal(d.querySelector('#mobile-drawer').hidden,false);
  click('#mobile-drawer a'); assert.equal(d.querySelector('#mobile-drawer').hidden,true);
  click('#mobile-menu-btn'); click('main'); assert.equal(d.querySelector('#mobile-drawer').hidden,true);
  click('#mobile-menu-btn'); d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
  assert.equal(d.activeElement.id,'mobile-menu-btn'); assert.equal(d.querySelector('#mobile-menu-btn').getAttribute('aria-expanded'),'false');
});
test('theme remains usable when storage is blocked and updates browser color', (t) => {
  const {d,click}=setup(t,{storageBlocked:true}); click('#theme-toggle');
  assert.equal(d.documentElement.dataset.theme,'dark'); click('#theme-toggle');
  assert.equal(d.querySelector('meta[name="theme-color"]').content,'#ffffff');
});
test('redaction previews and verification traces switch correctly', (t) => {
  const {d,click}=setup(t); click('[data-sv-sample="prompt"]');
  assert.match(d.querySelector('#shareveil-output').textContent,/REDACTED_GITHUB_TOKEN/);
  click('[data-sv-view="raw"]'); assert.match(d.querySelector('#shareveil-output').textContent,/ghp_Demo/);
  click('[data-terminal-mode="counterexample"]'); assert.match(d.querySelector('#proof-terminal').textContent,/DISPROVED/);
  click('[data-eval-stage="score"]'); assert.match(d.querySelector('#eval-terminal').textContent,/pass@k/);
});
test('copy actions report success and denial without unexpected navigation', async (t) => {
  const {w,d,click}=setup(t); let copied;
  Object.defineProperty(w.navigator,'clipboard',{configurable:true,value:{writeText:async(text)=>{copied=text;}}});
  click('#copy-email-btn'); await new Promise(resolve => setImmediate(resolve)); assert.equal(copied,'arshadluqman474@gmail.com');
  click('[data-project-detail="chronofret"]'); click('#share-project'); await new Promise(resolve => setImmediate(resolve));
  assert.ok(copied.endsWith('#project/chronofret'));
  w.navigator.clipboard.writeText=async()=>{throw new Error('Denied');};
  click('#copy-cmd-btn'); await new Promise(resolve => setImmediate(resolve)); assert.ok(w.getSelection().toString().includes('pnpm'));
  click('#dossier-close'); const before=w.location.href; click('#copy-email-btn'); await new Promise(resolve => setImmediate(resolve));
  assert.equal(w.location.href,before); assert.match(d.querySelector('#action-status').textContent,/Clipboard unavailable/);
});
test('static page keeps useful content and links without executing scripts', () => {
  const dom=new JSDOM(html); const d=dom.window.document;
  assert.equal(d.querySelectorAll('.library-row').length,12);
  assert.ok(d.querySelector('a[href="mailto:arshadluqman474@gmail.com"]'));
  assert.ok(d.querySelector('a[href="assets/luqman-arshad-resume.pdf"]'));
  assert.equal(d.documentElement.classList.contains('js'),false); dom.window.close();
});
test('canvas animation runs only while visible and motion is allowed', (t) => {
  const dom=new JSDOM(html,{url:'https://example.test/',runScripts:'outside-only',pretendToBeVisual:true});
  t.after(()=>dom.window.close()); const w=dom.window,d=w.document;
  const media={matches:false,listeners:[],addEventListener(_,fn){this.listeners.push(fn);}};
  w.matchMedia=()=>media;
  const observers=[]; w.IntersectionObserver=class {constructor(callback){this.callback=callback;observers.push(this);} observe(el){this.el=el;} unobserve(){}};
  const ctx=new Proxy({}, {get:(target,key)=>target[key]||(()=>{}),set:(target,key,value)=>(target[key]=value,true)});
  w.HTMLCanvasElement.prototype.getContext=()=>ctx;
  const frames=new Map(); let id=0;
  w.requestAnimationFrame=(cb)=>{frames.set(++id,cb);return id;}; w.cancelAnimationFrame=(id)=>frames.delete(id);
  w.eval(script);
  frames.clear();
  const observer=observers.find(o=>o.el.id==='landmark-canvas');
  assert.ok(observer); observer.callback([{isIntersecting:true}]); assert.equal(frames.size,1);
  observer.callback([{isIntersecting:false}]); assert.equal(frames.size,0);
  observer.callback([{isIntersecting:true}]); assert.equal(frames.size,1);
  Object.defineProperty(d,'hidden',{configurable:true,value:true});d.dispatchEvent(new w.Event('visibilitychange')); assert.equal(frames.size,0);
  Object.defineProperty(d,'hidden',{configurable:true,value:false});d.dispatchEvent(new w.Event('visibilitychange')); assert.equal(frames.size,1);
  media.listeners.forEach(fn=>fn({matches:true})); assert.equal(frames.size,0);
});
