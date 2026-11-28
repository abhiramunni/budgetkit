/* BudgetKit QA — headless jsdom, no external resources.
   Ground truth (verified by hand, 28 Nov 2026; VM date is 28 Nov 2026):
   - Seeds: 23 expenses totalling 21,840.
     Food 6,420 (7) / Travel 2,980 (4) / Fun 3,150 (3) / Bills 5,840 (5)
     / Shopping 2,150 (2) / Health 1,300 (2).
   - Budget 30,000; left 8,160; days left incl. today 3; safe 2,720/day.
   - Pay day 1 Dec 2026, 3 days away. Cushion 45,000-30,000-12,000 = 3,000.
   - No-spend streak 4 (25-28 Nov). Month: 6 zero days, 22 spent days,
     avg 780/day, biggest single spend 2,450.
   - Bills: 5, total 16,748 (12,000+999+199+2,450+1,100).
   - Simulator default 150/day -> 450 by 30 Nov, 54,750/year.
   - Last 14 days (15-28 Nov): biggest day 15 Nov 1,250; 5 zero days.
*/
const fs = require('fs');
const { JSDOM, VirtualConsole } = require('/home/hatch/workspace/publish/washkit/node_modules/jsdom');

const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => {
  const msg = e.detail && e.detail.stack ? e.detail.stack.split('\n')[0] : e.message;
  if (/Could not load|getContext|Not implemented/.test(msg)) return;
  errors.push('jsdomError: ' + msg);
});
vc.on('error', e => errors.push('console.error: ' + (e && e.message ? e.message : e)));

let pass = 0, fail = 0;
function ok(cond, label) {
  if (cond) { pass++; }
  else { fail++; console.log('FAIL: ' + label); }
}
function eq(a, b, label) { ok(a === b, label + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')'); }
function has(str, label) { ok(html.indexOf(str) !== -1, label); }
function txt(id) { const el = document.getElementById(id); return el ? el.textContent.trim() : null; }

const dom = new JSDOM(html, {
  url: 'https://abhiramunni.github.io/budgetkit/',
  runScripts: 'dangerously',
  pretendToBeVisual: true,
  virtualConsole: vc
});
const { window } = dom;
const { document } = window;
const BK = window.BudgetKit;

/* --- structure --- */
ok(!/@@NEXT@@/.test(html), 'no @@NEXT@@ markers');
ok(!/\{\{HERO_IMG\}\}|\{\{FLATLAY_IMG\}\}/.test(html), 'no image placeholders');
eq((html.match(/data:image\/webp;base64/g) || []).length, 2, '2 embedded images');
ok(html.trimEnd().endsWith('</html>'), 'ends with </html>');
ok(html.indexOf('<script>') !== -1 && html.indexOf('</script>') !== -1, 'single script block');
ok(!/[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u.test(html), 'no pictographic emoji');
ok(!/[✓★☆⚠✔✕]/.test(html), 'no dingbat glyphs');
ok(BK && BK.version === '1.0.0', 'BudgetKit API exposed');

/* --- intro --- */
const intro = document.getElementById('intro');
ok(intro && !intro.classList.contains('hide'), 'intro visible on load');
intro.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
ok(intro.classList.contains('hide'), 'intro hides on tap');
ok(!document.getElementById('coachBack').classList.contains('open'), 'coach closed initially');

/* --- hero + stats --- */
eq(txt('safeToday').replace(/\s+/g, ' '), '₹2,720 a day, safely', 'safe-to-spend today');
eq(txt('safePct'), '27%', 'ring shows 27% left');
ok(txt('safeLine').indexOf('₹8,160 left') !== -1, 'safe line left amount');
ok(txt('safeLine').indexOf('3 days left') !== -1, 'safe line days left');
eq(txt('safeChip'), '₹2,720 a day', 'header safe chip');
eq(txt('stIncome'), '₹45,000', 'income stat');
eq(txt('stBudget'), '₹30,000', 'budget stat');
eq(txt('stSpent'), '₹21,840', 'spent stat');
eq(txt('stLeft'), '₹8,160', 'left stat');
ok(txt('stSpentSub').indexOf('73% of budget') !== -1, 'spent sub percent');
ok(txt('stSpentSub').indexOf('day 28 of 30') !== -1, 'spent sub day count');
ok(txt('stLeftSub').indexOf('₹3,000') !== -1, 'cushion 3,000');
eq(txt('payDateLabel'), '1 December 2026', 'pay day label');
eq(txt('payCount'), '3 days', 'pay countdown 3 days');
eq(txt('monthChip'), 'November 2026', 'month chip');

/* --- derived helpers --- */
eq(BK.sumExpenses(), 21840, 'seed total 21,840');
eq(BK.spentByCat('food'), 6420, 'food 6,420');
eq(BK.spentByCat('travel'), 2980, 'travel 2,980');
eq(BK.spentByCat('fun'), 3150, 'fun 3,150');
eq(BK.spentByCat('bills'), 5840, 'bills 5,840');
eq(BK.spentByCat('shop'), 2150, 'shopping 2,150');
eq(BK.spentByCat('health'), 1300, 'health 1,300');
const d = BK.derived();
eq(d.safe, 2720, 'derived safe 2,720');
eq(d.left, 8160, 'derived left 8,160');
eq(d.daysLeftIncl, 3, 'derived 3 days left incl today');
eq(d.payDays, 3, 'derived 3 days to pay day');
eq(d.cushion, 3000, 'derived cushion 3,000');
eq(BK.noSpendStreak(), 4, 'no-spend streak 4');
eq(BK.paceFor(6500, 6000, 0.93).cls, 'over', 'paceFor over-budget');
eq(BK.paceFor(5900, 6000, 0.90).cls, 'warn', 'paceFor over pace');
eq(BK.paceFor(5000, 8000, 0.93).cls, 'ok', 'paceFor under pace');

/* --- envelopes --- */
const envs = document.querySelectorAll('#envGrid .env');
eq(envs.length, 6, '6 envelope cards');
const foodCard = document.querySelector('#envGrid .env[data-cat="food"]');
ok(foodCard.textContent.indexOf('₹6,420') !== -1, 'food card spent');
ok(foodCard.textContent.indexOf('₹8,000') !== -1, 'food card limit');
ok(foodCard.textContent.indexOf('Under pace') !== -1, 'food under pace');
const billsCard = document.querySelector('#envGrid .env[data-cat="bills"]');
ok(billsCard.textContent.indexOf('₹5,840') !== -1, 'bills card spent');
ok(billsCard.textContent.indexOf('Under pace') !== -1, 'bills under pace (97% vs 93% elapsed + tolerance)');

/* --- log --- */
const rows = document.querySelectorAll('#logList .log-row');
eq(rows.length, 23, '23 log rows');
eq(txt('logHint').split(' ')[0], '23', 'log hint count');
ok(document.getElementById('logList').textContent.indexOf('24 November 2026') !== -1, 'newest day group 24 Nov');
ok(document.getElementById('logList').textContent.indexOf('Electricity bill') !== -1, 'electricity row present');

/* --- add + delete expense --- */
const before = BK.sumExpenses();
ok(BK.addExpense(240, 'food', 'Test chai', '2026-11-28', 'UPI'), 'addExpense returns true');
eq(BK.sumExpenses(), before + 240, 'spent grows by 240');
eq(BK.derived().safe, 2640, 'safe drops to 2,640 after +240');
const added = BK.state.expenses.find(e => e.note === 'Test chai');
ok(!!added, 'added expense in state');
BK.deleteExpense(added.id);
eq(BK.sumExpenses(), before, 'spent back to 21,840 after delete');
eq(BK.derived().safe, 2720, 'safe back to 2,720 after delete');

/* --- injection safety: note must render as text, never as markup --- */
BK.addExpense(100, 'food', '<b>bold</b>', '2026-11-28', 'UPI');
const noteEls = Array.from(document.querySelectorAll('#logList .log-row .n b'));
ok(noteEls.some(el => el.textContent === '<b>bold</b>'), 'injected note renders as plain text');
eq(document.querySelectorAll('#logList .log-row .n b b').length, 0, 'no nested bold element from injection');
const inj = BK.state.expenses.find(e => e.note === '<b>bold</b>');
BK.deleteExpense(inj.id);

/* --- chart fallback + streak --- */
ok(txt('chartNote').indexOf('15 Nov') !== -1 && txt('chartNote').indexOf('₹1,250') !== -1, 'chart note biggest day 15 Nov 1,250');
ok(txt('chartNote').indexOf('5 of the last 14 days') !== -1, 'chart note 5 zero days');
ok(txt('streakNum').indexOf('4') === 0, 'streak number 4');
ok(txt('monthNums').indexOf('6 days with no spending') !== -1, 'month nums zero days');
ok(txt('monthNums').indexOf('22 days with spending') !== -1, 'month nums spent days');
ok(txt('monthNums').indexOf('₹780 a day') !== -1, 'month nums avg 780');
ok(txt('monthNums').indexOf('₹2,450') !== -1, 'month nums biggest 2,450');

/* --- bills --- */
const billRows = document.querySelectorAll('#billList .bill-row');
eq(billRows.length, 5, '5 bill rows');
ok(txt('billTotal').indexOf('₹16,748') !== -1, 'bills total 16,748');
ok(txt('billTotal').indexOf('5 unpaid') !== -1, 'bills 5 unpaid');
const firstTick = document.querySelector('#billList .tick');
firstTick.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
ok(txt('billTotal').indexOf('4 unpaid') !== -1, 'toggling rent marks 1 paid');
ok(document.querySelector('#billList .bill-row').classList.contains('paid'), 'paid row styled');
firstTick.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
ok(txt('billTotal').indexOf('5 unpaid') !== -1, 'toggling back restores 5 unpaid');

/* --- simulator --- */
eq(txt('simMonth'), '₹450', 'simulator month 450 at 150/day');
eq(txt('simYear'), '₹54,750', 'simulator year 54,750 at 150/day');
const sim = document.getElementById('simRange');
sim.value = '500';
sim.dispatchEvent(new window.Event('input', { bubbles: true }));
eq(txt('simMonth'), '₹1,500', 'simulator month 1,500 at 500/day');
eq(txt('simYear'), '₹1,82,500', 'simulator year 1,82,500 at 500/day (Indian grouping)');
sim.value = '150';
sim.dispatchEvent(new window.Event('input', { bubbles: true }));
eq(txt('simMonth'), '₹450', 'simulator restored');

/* --- envelope sheet --- */
foodCard.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
ok(document.getElementById('sheetBack').classList.contains('open'), 'envelope sheet opens');
eq(txt('sheetTitle'), 'Food & groceries', 'sheet title');
eq(document.getElementById('sheetLimit').value, '8000', 'sheet limit 8000');
document.getElementById('sheetLimit').value = '9000';
document.getElementById('sheetSaveBtn').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
eq(BK.state.cats.food, 9000, 'food limit saved 9000');
eq(BK.derived().budget, 31000, 'total budget 31,000 after edit');
eq(BK.derived().safe, 3053, 'safe 3,053 after limit edit');
foodCard.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
document.getElementById('sheetLimit').value = '8000';
document.getElementById('sheetSaveBtn').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
eq(BK.state.cats.food, 8000, 'food limit restored 8000');

/* --- settings save scales envelopes --- */
document.getElementById('setBudget').value = '33000';
document.getElementById('saveSettingsBtn').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
eq(BK.derived().budget, 33000, 'settings scale to 33,000');
eq(BK.state.cats.food, 8800, 'food scales to 8,800');
document.getElementById('setBudget').value = '30000';
document.getElementById('saveSettingsBtn').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
eq(BK.derived().budget, 30000, 'settings restored to 30,000');

/* --- copy summary (jsdom: clipboard missing -> fallback, must not throw) --- */
let threw = false;
try {
  document.getElementById('copyBtn').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
} catch (e) { threw = true; }
ok(!threw, 'copy summary does not throw');
ok(document.getElementById('toast').classList.contains('show'), 'copy toast shows');

/* --- guides --- */
eq(document.querySelectorAll('#guideGrid .guide').length, 6, '6 guides');
ok(document.getElementById('guideGrid').textContent.indexOf('50 / 30 / 20') !== -1, '50/30/20 guide present');

/* --- images --- */
const heroImg = document.querySelector('.hero img.bg');
ok(heroImg && heroImg.src.indexOf('data:image/webp;base64') === 0, 'hero img embedded');
const flatImg = document.querySelector('.photoband img');
ok(flatImg && flatImg.src.indexOf('data:image/webp;base64') === 0, 'flat-lay img embedded');

/* --- destructive tests last: remove samples, then erase --- */
document.getElementById('removeSamplesBtn').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
eq(BK.state.expenses.length, 0, 'remove samples clears 23 spends');
eq(BK.state.bills.length, 0, 'remove samples clears 5 bills');
eq(BK.sumExpenses(), 0, 'spent 0 after remove samples');
ok(document.getElementById('logList').textContent.indexOf('Nothing logged yet') !== -1, 'empty log state shows');

/* erase-all: first tap arms, second erases */
const eraseBtn = document.getElementById('eraseBtn');
eraseBtn.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
eq(eraseBtn.textContent, 'Tap again to erase everything', 'erase arms on first tap');
eraseBtn.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
eq(BK.state.expenses.length, 0, 'erase leaves empty expenses');
eq(BK.state.samples, false, 'erase clears samples flag');

console.log('\nQA: ' + pass + ' passed, ' + fail + ' failed, ' + errors.length + ' jsdom errors');
if (errors.length) { console.log('JSDOM ERRORS:'); errors.forEach(e => console.log(' - ' + e)); }
process.exit(fail || errors.length ? 1 : 0);
