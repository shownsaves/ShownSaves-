/* ShownSaves – vanilla JS single-page app. State lives in localStorage; no backend. */
const KEY = 'shownsaves.v1';
const SYM = { INR: '₹', USD: '$', GBP: '£', EUR: '€', AED: 'AED ', SAR: 'SAR ', QAR: 'QAR ', KWD: 'KWD ', OMR: 'OMR ', BHD: 'BHD ' };
const CATS = ['Food', 'Transport', 'Shopping', 'Bills', 'Fun', 'Other'];
const MOODS = ['😰', '😕', '😐', '🙂', '😄', '🤑'];
const def = { done: false, name: '', cur: 'INR', earn: 'salary', salary: '', payday: 1, save: 10, wage: '', dpw: 6, bills: [], tx: [], tasks: [], theme: 'light', emiLimit: 30 };
let S = Object.assign({}, def, JSON.parse(localStorage.getItem(KEY) || '{}'));
let step = S.done ? 'app' : 'welcome';
let tab = 'home', range = 'day';
const $ = (s) => document.querySelector(s);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => (n < 0 ? '-' : '') + (SYM[S.cur] || '') + Math.abs(Math.round(n)).toLocaleString('en-IN');
const save = () => { localStorage.setItem(KEY, JSON.stringify(S)); document.documentElement.dataset.theme = S.theme === 'system' ? (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light') : S.theme; };
const today = () => new Date().toISOString().slice(0, 10);
const ym = (d) => d.slice(0, 7);

/* ---- money maths ---- */
const base = () => (S.earn === 'salary' ? +S.salary || 0 : (+S.wage || 0) * S.dpw * 4.33);
const billsTotal = () => S.bills.reduce((a, b) => a + b.a, 0);
const saveAmt = () => base() * S.save / 100;
const dailyLimit = () => Math.max(0, Math.round((base() - saveAmt() - billsTotal()) / 30));
const sum = (list, t) => list.filter((x) => x.t === t).reduce((a, x) => a + x.a, 0);
const inRange = (d) => {
  const n = new Date(today()), x = new Date(d);
  if (range === 'day') return d === today();
  if (range === 'week') { const s = new Date(n); s.setDate(n.getDate() - ((n.getDay() + 6) % 7)); const e = new Date(s); e.setDate(s.getDate() + 6); return x >= s && x <= e; }
  return ym(d) === ym(today());
};

/* ---- views ---- */
const flow = (n, body, back) => `<div class="steps">${[1, 2, 3, 4].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>${back ? '<button class="back" data-go="' + back + '">← Back</button>' : ''}${body}`;
const views = {
  welcome: () => `<div class="logo">S</div><h1>Save first,<br>then spend.</h1><p class="muted">Set aside your savings the day money arrives, keep bills and EMIs under control, and see what is safe to spend today. Your data stays on this device.</p><button class="btn" data-go="basics">Get started with ShownSaves</button>`,
  basics: () => flow(1, `<h1>First, the basics.</h1><label>Your first name</label><input id="name" value="${esc(S.name)}" placeholder="Ameen" autocomplete="given-name"><label>Currency</label><select id="cur">${Object.keys(SYM).map((c) => `<option ${c === S.cur ? 'selected' : ''}>${c}</option>`).join('')}</select><button class="btn" id="n1">Continue</button>`, 'welcome'),
  earn: () => flow(2, `<h1>How do you earn?</h1><button class="opt" data-earn="salary">💼 Monthly salary</button><button class="opt" data-earn="wage">📅 Daily wage</button>`, 'basics'),
  money: () => flow(3, S.earn === 'salary'
    ? `<h1>Your salary.</h1><label>Monthly take-home salary</label><input id="sal" type="number" min="1" inputmode="numeric" value="${S.salary}" placeholder="25000"><label>Salary comes on day</label><select id="pd">${[1, 5, 10, 15, 20, 25, 28].map((d) => `<option value="${d}" ${d == S.payday ? 'selected' : ''}>${d}${d == 1 ? 'st' : 'th'} of every month</option>`).join('')}</select><label>Save first every month (%)</label><input id="sv" type="number" min="0" max="90" value="${S.save}"><p class="muted">Start with 10%. Even small amounts grow. You can change this any time.</p><button class="btn" id="n3">Continue</button>`
    : `<h1>Your daily wage.</h1><label>Daily wage</label><input id="wg" type="number" min="1" inputmode="numeric" value="${S.wage}" placeholder="900"><label>Work days per week</label><select id="dw">${[1, 2, 3, 4, 5, 6, 7].map((d) => `<option ${d == S.dpw ? 'selected' : ''}>${d}</option>`).join('')}</select><label>Save first from every wage (%)</label><input id="sv" type="number" min="0" max="90" value="${S.save}"><button class="btn" id="n3">Continue</button>`, 'earn'),
  bills: () => flow(4, `<h1>Fixed bills each month.</h1><p class="muted">Add the big ones now. You can add more later in Plan.</p>${S.bills.map((b, i) => `<div class="row"><span>${esc(b.n)}</span><span>${money(b.a)} · day ${b.d} <button class="ibtn" data-rm="${i}" aria-label="Remove">✕</button></span></div>`).join('')}<div class="grid" style="margin-top:12px"><input id="bn" placeholder="Rent"><input id="ba" type="number" placeholder="6000"></div><input id="bd" type="number" min="1" max="31" placeholder="Due day" style="margin-top:10px"><button class="btn alt" id="addb">Add bill</button><button class="btn" id="fin">Finish setup</button>`, 'money'),
};

const home = () => {
  const m = S.tx.filter((x) => ym(x.date) === ym(today())), spent = sum(S.tx.filter((x) => x.date === today()), 'out'), lim = dailyLimit();
  const used = lim ? Math.min(100, Math.round(spent / lim * 100)) : 0, hr = new Date().getHours();
  const left = Math.max(0, base() - saveAmt() - billsTotal() - sum(m, 'out'));
  const days = Math.max(1, S.payday - new Date().getDate() + (S.payday <= new Date().getDate() ? 30 : 0));
  const mood = localStorage.getItem('ss.mood') || '';
  return `${head(`Good ${hr < 12 ? 'morning' : hr < 17 ? 'afternoon' : 'evening'}${S.name ? ', ' + esc(S.name) : ''}`, new Date().toDateString().slice(0, 10))}
  <div class="card hero"><div class="top"><div><span class="muted">Safe to spend today</span><div class="big">${money(Math.max(0, lim - spent))}</div><span class="muted">Daily limit ${money(lim)} · spent ${money(spent)}</span></div><div class="ring" style="--p:${used}"><span>${used}%</span></div></div><p class="muted">${money(left)} left to spend · ${days} days to payday</p></div>
  <div class="card"><span class="muted">Saved this month</span><div class="big pos">${money(saveAmt())}</div><span class="muted">At this pace in a year: ${money(saveAmt() * 12)}</span></div>
  <div class="grid" style="margin-top:12px"><div class="card"><span class="muted">Spent today</span><h2>${money(spent)}</h2></div><div class="card"><span class="muted">Earned this month</span><h2 class="pos">${money(sum(m, 'in'))}</h2></div><div class="card"><span class="muted">Bills each month</span><h2>${money(billsTotal())}</h2></div><div class="card"><span class="muted">Logging streak</span><h2>${streak()} day${streak() == 1 ? '' : 's'}</h2></div></div>
  <div class="card"><h2>Today</h2>${txList(S.tx.filter((x) => x.date === today())) || '<p class="muted">Nothing logged yet. Tap + to add.</p>'}</div>
  <div class="card"><h2>Top 3 money tasks</h2>${S.tasks.map((t, i) => `<label style="display:flex;gap:8px;margin:6px 0"><input type="checkbox" style="width:auto" data-task="${i}" ${t.d ? 'checked' : ''}>${esc(t.t)}</label>`).join('')}${S.tasks.length < 3 ? '<div class="grid" style="grid-template-columns:1fr auto;margin-top:8px"><input id="task" placeholder="e.g. Move 500 to savings"><button class="btn sm" id="addt">Add</button></div>' : ''}</div>
  <div class="card"><h2>Daily check-in</h2><p class="muted">How do you feel about money today?</p><div class="chips">${MOODS.map((e) => `<button class="chip" data-mood="${e}" style="${mood == e ? 'background:var(--y);color:var(--y-ink)' : ''}">${e}</button>`).join('')}</div></div>`;
};
const streak = () => { let n = 0; const d = new Date(today()); while (S.tx.some((x) => x.date === d.toISOString().slice(0, 10))) { n++; d.setDate(d.getDate() - 1); } return n; };
const head = (t, sub) => `<div class="top"><div><h1 style="margin-top:0;font-size:1.5rem">${t}</h1><span class="muted">${sub}</span></div><button class="ibtn" data-sheet="settings" aria-label="Settings">⚙</button></div>`;
const txList = (l) => l.map((x) => `<div class="row"><span>${esc(x.note || x.cat)}<br><span class="muted">${esc(x.cat)} · ${x.date}</span></span><span class="${x.t == 'in' ? 'pos' : 'neg'}">${x.t == 'in' ? '+' : '-'}${money(x.a)}</span></div>`).join('');

const activity = () => {
  const l = S.tx.filter((x) => inRange(x.date)), i = sum(l, 'in'), o = sum(l, 'out');
  const cats = CATS.map((c) => [c, l.filter((x) => x.t == 'out' && x.cat == c).reduce((a, x) => a + x.a, 0)]).filter((c) => c[1]);
  return `${head('Activity', 'Your money, day by day')}<div class="seg" style="margin-top:12px">${['day', 'week', 'month'].map((r) => `<button data-range="${r}" class="${r == range ? 'on' : ''}">${r[0].toUpperCase() + r.slice(1)}</button>`).join('')}</div>
  <div class="grid" style="margin-top:12px"><div class="card"><span class="muted">In</span><h2 class="pos">${money(i)}</h2></div><div class="card"><span class="muted">Out</span><h2 class="neg">${money(o)}</h2></div><div class="card"><span class="muted">Net</span><h2>${money(i - o)}</h2></div><div class="card"><span class="muted">Save rate</span><h2>${i ? Math.round((i - o) / i * 100) : 0}%</h2></div></div>
  <div class="card"><h2>Where it went</h2>${cats.map(([c, v]) => `<div>${c} <b style="float:right">${money(v)}</b><div class="bar"><i style="width:${Math.round(v / o * 100)}%"></i></div></div>`).join('') || '<p class="muted">No spending in this period.</p>'}</div>
  <div class="card"><h2>All transactions (${l.length})</h2>${txList(l) || '<p class="muted">Nothing here yet.</p>'}</div>
  <div class="card"><h2>Reflection</h2><textarea id="refl" rows="3" placeholder="My money win this ${range}…">${esc(localStorage.getItem('ss.refl.' + range) || '')}</textarea></div>`;
};

const plan = () => {
  const emi = S.bills.filter((b) => b.k == 'EMI').reduce((a, b) => a + b.a, 0), b0 = base(), pct = b0 ? Math.round(emi / b0 * 100) : 0;
  return `${head('Plan', 'Bills, EMIs and cards')}
  <div class="grid" style="margin-top:12px"><div class="card"><span class="muted">Every month</span><h2>${money(billsTotal())}</h2></div><div class="card"><span class="muted">EMIs vs income</span><h2>${pct}% <span class="muted">(safe ${S.emiLimit}%)</span></h2></div></div>
  <div class="card"><div class="top"><h2>Bills, EMIs & subscriptions</h2><button class="btn sm" data-sheet="bill">Add</button></div>${S.bills.map((b, i) => `<div class="row"><span>${esc(b.n)}<br><span class="muted">${b.k || 'Bill'} · due day ${b.d}</span></span><span>${money(b.a)} <button class="ibtn" data-rm="${i}" aria-label="Remove">✕</button></span></div>`).join('') || '<p class="muted">No bills yet.</p>'}</div>
  <div class="card"><h2>Before you take a new EMI</h2><p class="muted">Even “no cost EMI” can carry a processing fee, and 18% GST on the fee and interest.</p><div class="grid"><div><label>EMI / month</label><input id="e1" type="number"></div><div><label>Months</label><input id="e2" type="number"></div><div><label>Processing fee</label><input id="e3" type="number" value="0"></div><div><label>Interest added</label><input id="e4" type="number" value="0"></div></div><button class="btn" id="chk">Check it</button><p id="eres"></p></div>`;
};

const coachAns = {
  'How am I doing?': () => `You have saved ${money(saveAmt())} this month and spent ${money(sum(S.tx.filter((x) => ym(x.date) == ym(today())), 'out'))}.`,
  'Safe to spend today?': () => `About ${money(dailyLimit() - sum(S.tx.filter((x) => x.date == today()), 'out'))} is safe today.`,
  'Upcoming bills': () => S.bills.length ? S.bills.map((b) => `${b.n} ${money(b.a)} on day ${b.d}`).join('; ') + '.' : 'No bills added yet.',
  'Savings timeline': () => `At ${S.save}% you save ${money(saveAmt() * 12)} in a year.`,
  'Motivate me': () => 'Every rupee you save today buys you calm tomorrow.',
  'Top spending': () => { const o = S.tx.filter((x) => x.t == 'out'); if (!o.length) return 'No spending logged yet.'; const m = {}; o.forEach((x) => m[x.cat] = (m[x.cat] || 0) + x.a); const t = Object.entries(m).sort((a, b) => b[1] - a[1])[0]; return `${t[0]} leads at ${money(t[1])}.`; },
};
let chat = [];
const coach = () => `${head('Coach', 'Answers from your own numbers')}<div class="card"><h2>🔥 ${streak()} day logging streak</h2><p class="muted">Log something today to keep it.</p></div><div class="card"><h2>Ask your money coach</h2><div class="chips">${Object.keys(coachAns).map((q) => `<button class="chip" data-q="${q}">${q}</button>`).join('')}</div>${chat.map((m) => `<div class="msg ${m.me ? 'me' : ''}">${esc(m.t)}</div>`).join('') || '<div class="msg">Hi! I only read the numbers in this app, on your device.</div>'}</div>`;

const sheets = {
  add: () => `<h2>Add money</h2><div class="seg"><button data-kind="out" class="on" id="k-out">Expense</button><button data-kind="in" id="k-in">Income</button></div><label>Amount</label><input id="amt" type="number" inputmode="numeric"><label>Category</label><select id="cat">${CATS.map((c) => `<option>${c}</option>`).join('')}<option>Salary</option><option>Daily wage</option><option>Bonus</option></select><label>Note</label><input id="note" placeholder="Lunch, Diwali incentive…"><button class="btn" id="addtx">Add</button>`,
  bill: () => `<h2>New bill</h2><label>Name</label><input id="bn" placeholder="Rent, Bike EMI, Netflix"><div class="grid"><div><label>Amount</label><input id="ba" type="number"></div><div><label>Due day</label><input id="bd" type="number" min="1" max="31" value="5"></div></div><label>Type</label><select id="bk"><option>Bill</option><option>EMI</option><option>Credit card</option><option>Rent</option><option>Subscription</option><option>Insurance</option></select><button class="btn" id="addbill">Add bill</button>`,
  settings: () => `<h2>Settings</h2><label>Name</label><input id="sn" value="${esc(S.name)}"><label>Theme</label><select id="st"><option value="system" ${S.theme == 'system' ? 'selected' : ''}>Match my phone</option><option value="dark" ${S.theme == 'dark' ? 'selected' : ''}>Dark (black + yellow)</option><option value="light" ${S.theme == 'light' ? 'selected' : ''}>Light (white + yellow)</option></select><label>Save first (%)</label><input id="ss" type="number" value="${S.save}"><label>Safe EMI limit (%)</label><input id="se" type="number" value="${S.emiLimit}"><button class="btn" id="saveset">Save settings</button><button class="btn alt" id="export">Back up data</button><button class="btn alt neg" id="clear">Clear all data</button>`,
};

/* ---- render + events ---- */
function render() {
  save();
  const app = $('#app');
  const isFlow = step != 'app';
  app.className = isFlow ? 'flow' : '';
  app.innerHTML = isFlow ? views[step]() : { home, activity, plan, coach }[tab]() +
    `<nav><div class="in">${[['home', '🏠', 'Home'], ['activity', '📊', 'Activity']].map(nv).join('')}<button class="fab" data-sheet="add" aria-label="Add">+</button>${[['plan', '🗓', 'Plan'], ['coach', '💬', 'Coach']].map(nv).join('')}</div></nav>`;
}
const nv = ([id, ic, l]) => `<a href="#${id}" class="${tab == id ? 'on' : ''}" data-tab="${id}">${ic}<br>${l}</a>`;
const open = (n) => { $('#sheet-root').innerHTML = `<div class="scrim" data-close><div class="sheet" role="dialog" aria-modal="true">${sheets[n]()}</div></div>`; };
const close = () => { $('#sheet-root').innerHTML = ''; };

document.addEventListener('click', (e) => {
  const t = e.target, d = t.closest('[data-go],[data-earn],[data-tab],[data-sheet],[data-range],[data-q],[data-mood],[data-rm],[data-kind]') || t, g = (k) => d.dataset[k];
  if (t.matches('.scrim')) return close();
  if (g('go')) { step = g('go'); return render(); }
  if (g('earn')) { S.earn = g('earn'); step = 'money'; return render(); }
  if (g('tab')) { e.preventDefault(); tab = g('tab'); return render(); }
  if (g('sheet')) return open(g('sheet'));
  if (g('range')) { range = g('range'); return render(); }
  if (g('mood')) { localStorage.setItem('ss.mood', g('mood')); return render(); }
  if (g('rm')) { S.bills.splice(+g('rm'), 1); return render(); }
  if (g('q')) { chat.push({ me: 1, t: g('q') }, { t: coachAns[g('q')]() }); return render(); }
  if (g('kind')) { window.kind = g('kind'); document.querySelectorAll('.sheet .seg button').forEach((b) => b.classList.toggle('on', b === d)); return; }
  const v = (id) => ($(id) || {}).value;
  switch (t.id) {
    case 'n1': S.name = v('#name').trim(); S.cur = v('#cur'); step = 'earn'; break;
    case 'n3': if (S.earn == 'salary') { if (!(+v('#sal') > 0)) return $('#sal').reportValidity(); S.salary = +v('#sal'); S.payday = +v('#pd'); } else { if (!(+v('#wg') > 0)) return $('#wg').reportValidity(); S.wage = +v('#wg'); S.dpw = +v('#dw'); } S.save = +v('#sv'); step = 'bills'; break;
    case 'addb': if (v('#bn') && +v('#ba') > 0) S.bills.push({ n: v('#bn'), a: +v('#ba'), d: +v('#bd') || 1, k: 'Bill' }); break;
    case 'fin': S.done = true; step = 'app'; if (S.earn == 'salary' && !S.tx.length) S.tx.push({ t: 'in', a: S.salary, cat: 'Salary', note: 'Salary', date: today() }); break;
    case 'addt': if (v('#task')) S.tasks.push({ t: v('#task'), d: 0 }); break;
    case 'addtx': if (!(+v('#amt') > 0)) return $('#amt').reportValidity(); S.tx.push({ t: window.kind || 'out', a: +v('#amt'), cat: v('#cat'), note: v('#note'), date: today() }); window.kind = 'out'; close(); break;
    case 'addbill': if (v('#bn') && +v('#ba') > 0) S.bills.push({ n: v('#bn'), a: +v('#ba'), d: +v('#bd') || 1, k: v('#bk') }); close(); break;
    case 'saveset': S.name = v('#sn'); S.theme = v('#st'); S.save = +v('#ss'); S.emiLimit = +v('#se'); close(); break;
    case 'export': { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' })); a.download = 'shownsaves-backup.json'; a.click(); return; }
    case 'clear': if (confirm('Clear all ShownSaves data on this device?')) { localStorage.clear(); S = Object.assign({}, def); step = 'welcome'; close(); } break;
    case 'chk': { const emi = +v('#e1') || 0, mo = +v('#e2') || 1, fee = +v('#e3') || 0, int = +v('#e4') || 0, extra = (fee + int) * 1.18, pct = base() ? Math.round((emi + S.bills.filter((b) => b.k == 'EMI').reduce((a, b) => a + b.a, 0)) / base() * 100) : 0; $('#eres').innerHTML = `${pct <= S.emiLimit ? '✅ OK' : '⚠️ Too high'}: EMIs would be ${pct}% of income. Extra cost: <b>${money(extra)}</b> (fee + 18% GST + interest). Total paid: ${money(emi * mo + extra)}.`; return; }
    default: return;
  }
  render();
});
document.addEventListener('change', (e) => { if (e.target.dataset.task != null) { S.tasks[+e.target.dataset.task].d = e.target.checked ? 1 : 0; save(); } });
document.addEventListener('input', (e) => { if (e.target.id == 'refl') localStorage.setItem('ss.refl.' + range, e.target.value); });
render();
