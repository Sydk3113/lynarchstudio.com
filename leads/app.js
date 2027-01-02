'use strict';
const API = 'https://script.google.com/macros/s/AKfycbz8U3v8m0TGiD8q-IG8p5j8ScHTDfg0tVxBSS-DFPzvDbPGlE8dVJkYvs1tsU8RRYc1og/exec';
const STATUSES = ['Called', 'No answer', 'Meeting booked', 'Won', 'Not interested'];
const HELLO = 'Hello, this is Lynarch Studio. Thank you for your enquiry.\n\nHere is our work: https://lynarchstudio.com/work.html\nInstagram: https://www.instagram.com/lynarch.studio\n\nIf you like what you see, reply YES with your area in Chennai and a photo of your floor plan, if you have one. We will call you to talk it through.\n\nSyed and Amreen, Lynarch Studio';
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
let code = localStorage.getItem('code') || '', leads = [], tab = 'call', open = null, status = '', loading = false;

const day = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const closed = l => l.status === 'Won' || l.status === 'Not interested';
const FILTERS = {
  call: ['To call', l => !l.status || l.status === 'No answer', 'Nobody waiting for a call.'],
  due: ['Follow up', l => l.follow && l.follow <= day() && !closed(l), 'No follow-ups due today.'],
  all: ['All', () => true, 'No leads yet. New ones appear here by themselves.']
};

async function api(action, data) {
  if (local) return demo(action, data);
  // Plain text body: Google does not answer the extra browser check that JSON would trigger.
  const r = await fetch(API, { method: 'POST', body: JSON.stringify({ code, action, ...data }) });
  return r.json();
}

function ago(t) {
  const m = Math.round((Date.now() - new Date(t)) / 60000);
  if (!(m >= 0)) return '';
  if (m < 60) return m < 1 ? 'now' : m + ' min ago';
  if (m < 1440) return Math.floor(m / 60) + ' h ago';
  return new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}
const nice = d => new Date(d + 'T12:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

function contact(l) {
  const box = el('div', 'acts'), digits = l.phone.replace(/\D/g, '');
  const call = el('a', '', 'Call'), wa = el('a', '', 'WhatsApp');
  call.href = 'tel:+' + digits;
  wa.href = 'https://wa.me/' + digits + '?text=' + encodeURIComponent(HELLO);
  wa.target = '_blank'; wa.rel = 'noopener';
  // So the result is ready to be filled in when they come back from the call.
  call.onclick = () => { if (!open) show(l); };
  box.append(call, wa);
  return box;
}

function draw() {
  const todo = leads.filter(FILTERS.call[1]).length;
  $('sub').textContent = todo ? todo + ' to call' : leads.length ? 'Everyone has been called' : 'No leads yet';
  if (navigator.setAppBadge) navigator.setAppBadge(todo).catch(() => {});
  $('tabs').replaceChildren(...Object.entries(FILTERS).map(([k, f]) => {
    const n = leads.filter(f[1]).length, b = el('button', '', f[0] + (n ? ' (' + n + ')' : ''));
    b.setAttribute('aria-pressed', k === tab); b.onclick = () => { tab = k; draw(); };
    return b;
  }));
  const rows = leads.filter(FILTERS[tab][1]);
  if (tab === 'due') rows.sort((a, b) => a.follow.localeCompare(b.follow)); else rows.sort((a, b) => new Date(b.time) - new Date(a.time));
  $('list').replaceChildren(...(rows.length ? rows.map(card) : [el('p', 'empty', FILTERS[tab][2])]));
}

function card(l) {
  const c = el('article', 'card'), b = el('button'), line = el('div', 'line'), tags = el('div', 'tags');
  line.append(el('h2', '', l.name || 'No name'), el('span', 'when', ago(l.time)));
  tags.append(el('span', 'tag' + (!l.status ? ' new' : l.status === 'Won' || l.status === 'Meeting booked' ? ' good' : ''), l.status || 'New'));
  if (l.follow && !closed(l)) tags.append(el('span', 'tag' + (l.follow <= day() ? ' due' : ''), 'Follow up ' + (l.follow === day() ? 'today' : nice(l.follow))));
  b.append(line, el('p', 'budget', l.budget), el('p', '', [l.area, l.home, l.start].filter(Boolean).join(' · ')), tags);
  b.onclick = () => show(l);
  c.append(b, contact(l));
  return c;
}

function show(l) {
  open = l; status = l.status;
  $('dName').textContent = l.name || 'No name';
  $('facts').replaceChildren(...[['Phone', l.phone], ['Area', [l.area, l.city].filter(Boolean).join(', ')], ['Home', l.home], ['Budget', l.budget], ['Start', l.start],
    ['Came in', new Date(l.time).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })]].flatMap(([a, b]) => [el('dt', '', a), el('dd', '', b)]));
  $('dActs').replaceChildren(...contact(l).childNodes);
  $('follow').value = l.follow; $('notes').value = l.notes;
  $('by').textContent = l.by ? 'Last saved by ' + l.by : '';
  $('saveMsg').textContent = '';
  chips(); $('sheet').showModal(); $('sheet').scrollTop = 0;
}
function chips() {
  $('statuses').replaceChildren(...STATUSES.map(s => {
    const b = el('button', '', s); b.type = 'button'; b.setAttribute('aria-pressed', s === status);
    b.onclick = () => { status = s === status ? '' : s; chips(); };
    return b;
  }));
}

async function load() {
  if (loading || !code) return;
  loading = true; $('refresh').classList.add('busy');
  try {
    const used = code, r = await api('list');
    if (code !== used) return; // logged out while the leads were on their way: show nothing
    if (!r.ok) { if (r.error === 'code') return signOut('That code does not work. Check it and try again.'); throw new Error(r.error); }
    leads = r.leads; localStorage.setItem('code', code);
    $('login').hidden = true; $('app').hidden = false; draw(); bell();
  } catch (e) {
    const msg = 'Could not reach the leads. Check your internet and try again.';
    if ($('app').hidden) $('loginMsg').textContent = msg; else $('sub').textContent = msg;
    if ($('app').hidden) $('login').hidden = false;
  } finally { loading = false; $('refresh').classList.remove('busy'); }
}
function signOut(msg) {
  code = ''; leads = []; localStorage.removeItem('code'); localStorage.removeItem('push'); bellDone = false; $('bell').hidden = true;
  if (canPush) navigator.serviceWorker.ready.then(r => r.pushManager.getSubscription()).then(s => s && s.unsubscribe()).catch(() => {});
  $('app').hidden = true; $('login').hidden = false; $('list').replaceChildren(); $('loginMsg').textContent = msg || '';
}

// Notifications: offered once logged in, on phones that support them.
const canPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && !local;
let bellDone = false;
async function bell() {
  if (bellDone || !canPush) return;
  bellDone = true;
  if (Notification.permission === 'default') { $('bell').hidden = false; return; }
  // Already allowed: make sure this phone is still on the list, without sending a test each time.
  if (Notification.permission === 'granted' && !localStorage.getItem('push')) $('bell').hidden = false;
}
$('bellOn').onclick = async () => {
  const b = $('bellOn'); b.disabled = true; b.textContent = 'Wait...';
  try {
    if (await Notification.requestPermission() !== 'granted') throw new Error('blocked');
    const k = await api('key');
    if (!k.ok) throw new Error('server');
    const reg = await navigator.serviceWorker.ready, old = await reg.pushManager.getSubscription();
    if (old) await old.unsubscribe();
    const raw = atob(k.key.replace(/-/g, '+').replace(/_/g, '/'));
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(raw, c => c.charCodeAt(0)) });
    const r = await api('subscribe', { endpoint: sub.endpoint });
    if (!r.ok || !r.sent) throw new Error('server');
    localStorage.setItem('push', '1');
    $('bellText').textContent = 'Notifications are on. A test one is on its way.'; b.hidden = true;
    setTimeout(() => { $('bell').hidden = true; }, 8000);
  } catch (e) {
    $('bellText').textContent = e.message === 'blocked'
      ? 'Notifications are blocked. Allow them for Lynarch Leads in your phone settings.' : 'Could not turn them on. Please try again.';
    b.disabled = false; b.textContent = 'Try again';
  }
};

$('loginForm').onsubmit = async e => { e.preventDefault(); $('loginMsg').textContent = ''; code = $('code').value.trim(); const b = e.target.querySelector('button'); b.disabled = true; b.textContent = 'Opening...'; await load(); b.disabled = false; b.textContent = 'Open my leads'; };
$('edit').onsubmit = async e => {
  e.preventDefault();
  const l = open, data = { id: l.id, status, follow: $('follow').value, notes: $('notes').value.trim() };
  $('save').disabled = true; $('save').textContent = 'Saving...'; $('saveMsg').textContent = '';
  try {
    const r = await api('save', data);
    if (!r.ok) throw new Error(r.error);
    Object.assign(l, data, { by: 'you, just now' }); $('sheet').close(); draw(); load();
  } catch (err) { $('saveMsg').textContent = 'Not saved. Check your internet and press Save again.'; }
  $('save').disabled = false; $('save').textContent = 'Save';
};
document.querySelectorAll('[data-days]').forEach(b => b.onclick = () => { $('follow').value = day(+b.dataset.days); });
$('close').onclick = () => $('sheet').close();
$('sheet').onclose = () => { open = null; };
$('sheet').onclick = e => { if (e.target === $('sheet')) $('sheet').close(); };
$('refresh').onclick = load;
$('logout').onclick = () => signOut();
document.addEventListener('visibilitychange', () => { if (!document.hidden && !open) load(); });
setInterval(() => { if (!document.hidden && !open) load(); }, 60000);

const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
if (!installed) $('installHint').textContent = /iPhone|iPad/.test(navigator.userAgent)
  ? 'First add this to your Home Screen: tap Share, then Add to Home Screen. Open it from there and type your code.'
  : 'To install: open the browser menu and choose Install app or Add to Home screen.';
if ('serviceWorker' in navigator && !local) navigator.serviceWorker.register('sw.js');
if (code) load(); else $('login').hidden = false;

// Made-up leads, used only on this computer for testing.
function demo(action, d) {
  const t = m => new Date(Date.now() - m * 60000).toISOString();
  const x = demo.x = demo.x || [
    { id: 'l:1', time: t(4), name: 'Priya Raman', phone: '+910000000001', area: 'Velachery', city: 'Chennai', home: '3 BHK', budget: '₹10–20 lakh', start: 'As soon as possible', status: '', follow: '', notes: '', by: '' },
    { id: 'l:2', time: t(190), name: 'Karthik Subramanian Venkataraghavan', phone: '+910000000002', area: 'Palavakkam', city: 'Chennai', home: '4 BHK or villa', budget: 'Over ₹20 lakh', start: 'In the next few months', status: 'No answer', follow: day(), notes: 'Try after 6 pm', by: 'Syed, 27 Dec, 1:10 pm' },
    { id: 'l:3', time: t(3000), name: '<b>Test</b>', phone: '+910000000003', area: 'Anna Nagar', city: '', home: '2 BHK', budget: 'Not sure yet', start: 'Just exploring', status: 'Meeting booked', follow: day(2), notes: '', by: '' }];
  return new Promise(r => setTimeout(() => {
    if (code !== 'TEST') return r({ ok: false, error: 'code' });
    if (action === 'save') { Object.assign(x.find(l => l.id === d.id), d, { by: 'Syed, now' }); return r({ ok: true }); }
    r({ ok: true, user: 'Syed', leads: x.map(l => ({ ...l })) });
  }, 250));
}
