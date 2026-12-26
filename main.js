import { createFur } from './fur.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const rub = n => n.toLocaleString('ru-RU') + ' ₽';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ───── Кожа и волоски ───── */
const stage = $('.stage'), hero = $('#hero'), word = $('#word'), skin = $('#skin');
let fur = null;
try { fur = createFur($('#fur')); } catch (e) { console.error(e); }
if (!fur) document.documentElement.classList.add('nogl');
else {
  let W = 0, H = 0, sweep = 0, em = 300, fired = false, finished = false;
  const clearEls = $$('[data-clear]');

  function fitWord() {
    const lines = innerWidth <= 860 ? ['ГЛАД'] : ['ГЛАДКО'];
    const c = document.createElement('canvas').getContext('2d'); c.font = '850 100px Comm';
    const wide = Math.max(...lines.map(l => c.measureText(l).width)) / 100;
    const k = innerWidth <= 860 ? .4 : .62;
    em = Math.min(innerWidth * .93 / wide, hero.clientHeight * k / (innerWidth <= 860 ? 1.45 : 1));
    word.style.fontSize = em + 'px';
  }
  function carve(intro) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.font = `850 ${em}px Comm`; x.textBaseline = 'alphabetic';
    for (const s of word.children) {
      const r = s.getBoundingClientRect(), top = r.top + scrollY, m = x.measureText(s.textContent);
      const base = top + (r.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
      x.fillText(s.textContent, r.left + (r.width - m.width) / 2, base);
    }
    if (intro && !calm) { sweep = performance.now() + 450; fur.shave(x, px => .45 + 1.7 * px / W); }
    else fur.shave(x, () => -5);
  }
  function layout(intro) {
    W = stage.clientWidth; H = stage.clientHeight; finished = false;
    fitWord(); fur.build(W, H, em); carve(intro); base = fur.done; hud();
  }
  let base = 0;
  const pct = $('#pct'), hintText = $('#hintText'), regrow = $('#regrow');
  function hud() {
    const p = clamp((fur.done - base) / (.97 - base)); pct.textContent = Math.round(p * 100) + '%';
    regrow.hidden = p < .04;
    if (!fired) hintText.textContent = matchMedia('(hover:none)').matches ? 'Проведите пальцем по волоскам' : 'Проведите по волоскам, они исчезнут';
    else hintText.textContent = finished ? 'Гладко. Вживую понадобится 5\u201110\u00a0сеансов' : 'уже гладко';
  }
  let last = null;
  hero.addEventListener('pointermove', e => {
    const x = e.clientX, y = e.clientY - stage.getBoundingClientRect().top;
    const s = fur.st, dx = last ? x - last.x : 0, dy = last ? y - last.y : 0;
    s.px = x; s.py = y; s.hand = 1; s.vx = clamp(dx / 14, -1.2, 1.2); s.vy = clamp(dy / 14, -1.2, 1.2);
    if (last && !e.target.closest('a,button') && scrollY < innerHeight * .5 && performance.now() > sweep + 1900) {
      const d = Math.hypot(dx, dy), r = clamp(em * .13, 26, 46), k = Math.max(1, Math.ceil(d / (r * .6)));
      if (d > 0) { for (let i = 1; i <= k; i++) fur.fire(last.x + dx * i / k, last.y + dy * i / k, r); fired = true; }
      if (!finished && (fur.done - base) / (.97 - base) > .82) { finished = true; fur.all(x, y); }
      hud();
    }
    last = { x, y }; wake();
  });
  const leave = () => { last = null; fur.st.hand = 0; fur.st.vx = fur.st.vy = 0; };
  hero.addEventListener('pointerleave', leave); hero.addEventListener('pointercancel', leave); hero.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') leave(); });
  regrow.addEventListener('click', () => { fur.reset(); finished = false; fired = false; carve(true); base = fur.done; hud(); });

  const steps = $$('.step'), sess = $('#sess'), sessText = $('#sessText'), course = $('#course');
  function scrollState() {
    const vh = innerHeight, st = fur.st, top = course.getBoundingClientRect().top;
    st.grow = clamp((vh * .95 - top) / (vh * .75));
    // Курс начинается со второго шага и заканчивается за экран до конца блока
    const from = steps[1].getBoundingClientRect().top - vh * .35, len = course.offsetHeight - steps[1].offsetTop - vh * 1.0;
    st.course = clamp(-from / len) * 6;
    const f = st.course % 1; st.beamY = st.course > 0 && st.course < 6 ? f * 1.25 * H : -999;
    const n = st.course <= 0 ? 0 : Math.min(6, Math.floor(st.course) + 1);
    sess.textContent = n; sessText.textContent = n ? `сеанс из шести` : 'до курса';
    let i = 0; const oy = stage.getBoundingClientRect().top;
    fur.boxes.fill(0);
    for (const el of clearEls) {
      const r = el.getBoundingClientRect(); if (r.bottom < -40 || r.top > vh + 40 || !r.width || i >= fur.BOXES) continue;
      fur.boxes.set([r.left - 14, r.top - oy - 12, r.right + 14, r.bottom - oy + 10], i++ * 4);
    }
  }
  let raf = 0, on = true, slow = 0, prev = 0; fur.st.wind = calm ? 0 : 1;
  function frame() {
    raf = 0; if (!on || document.hidden) return;
    const t = performance.now(), s = fur.st;
    // Слабая видеокарта: через секунду тормозов отключаем тени волосков
    if (!s.lite && prev && t - prev < 200) { slow = t - prev > 30 ? slow + 1 : Math.max(0, slow - 1); if (slow > 30) s.lite = true; } prev = t;
    const p = (t - sweep) / 1700; s.beamX = sweep && p > -.05 && p < 1.05 ? p * W : -999;
    s.vx *= .94; s.vy *= .94;
    scrollState(); fur.render();
    raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
  new IntersectionObserver(e => { on = e[0].isIntersecting; if (on) wake(); }, { rootMargin: '80px' }).observe(skin);
  addEventListener('scroll', wake, { passive: true }); document.addEventListener('visibilitychange', wake);
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (Math.abs(stage.clientWidth - W) > 2 || Math.abs(stage.clientHeight - H) > 130) { layout(false); wake(); } }, 180); });
  $('#fur').addEventListener('webglcontextlost', () => document.documentElement.classList.add('nogl'));
  document.fonts.load('850 100px Comm', 'ГЛАДКО').finally(() => { layout(scrollY < 50); wake(); });
  window.__fur = fur;
}

/* ───── До и после ───── */
$$('.ba').forEach(b => b.querySelector('input').addEventListener('input', e => b.style.setProperty('--p', e.target.value + '%')));

/* ───── Цены: закреплённый прайс группы ───── */
const Z = [['lip', 'Верхняя губа', 290], ['chin', 'Подбородок', 240], ['face', 'Лицо полностью', 1090], ['arm', 'Подмышки', 540], ['fore', 'Руки до локтя', 990], ['arms', 'Руки полностью', 1590], ['belly', 'Живот, дорожка', 290], ['bikini', 'Бикини классика', 1390], ['deep', 'Бикини глубокое', 1790], ['butt', 'Ягодицы', 490], ['thigh', 'Бёдра', 1390], ['shin', 'Голени', 1390], ['legs', 'Ноги полностью', 2090]];
const PRICE = Object.fromEntries(Z.map(z => [z[0], z[2]])), NAME = Object.fromEntries(Z.map(z => [z[0], z[1]]));
const WIDER = { lip: ['face'], chin: ['face'], fore: ['arms'], bikini: ['deep'], thigh: ['legs'], shin: ['legs'] };
const SETS = [
  { p: 3290, z: ['deep', 'shin', 'arm', 'belly'], t: 'Глубокое бикини, голени, подмышки, дорожка на животе и верхняя губа или подбородок' },
  { p: 4190, z: ['deep', 'legs', 'arm', 'belly'], t: 'Глубокое бикини, ноги полностью, подмышки, дорожка на животе и верхняя губа или подбородок' },
  { p: 4590, z: ['deep', 'legs', 'arms', 'arm', 'belly'], t: 'Глубокое бикини, ноги и руки полностью, подмышки, дорожка на животе и верхняя губа или подбородок' }];
const zones = $('#zones');
zones.innerHTML = Z.map(([id, n, p], k) => {
  let hairs = ''; const N = innerWidth <= 860 ? 16 : 34;
  for (let i = 0; i < N; i++) { const x = (i + .2 + ((i * 37 + k * 13) % 10) / 14) / N * 100, h = 13 + (i * 29 + k * 17) % 13, b = 3 + (i * 11 + k * 7) % 6; hairs += `<svg x="${x.toFixed(1)}%" overflow="visible"><path style="--i:${i};--r:${(i * 7 + k) % 9}" d="M0 28q1 ${-h * .6} ${b} ${-h}"/></svg>`; }
  return `<label class="zone"><input type="checkbox" value="${id}"><span class="n">${n}</span><svg aria-hidden="true">${hairs}</svg><span class="c">${rub(p)}</span></label>`;
}).join('');
const box = id => zones.querySelector(`[value=${id}]`);
/* Комплекс выгоден, если он вместе с зонами вне его дешевле, чем всё по отдельности */
export function quote(sel) {
  const full = sel.reduce((s, z) => s + PRICE[z], 0); let best = { total: full, set: -1 };
  SETS.forEach((c, i) => {
    const has = z => c.z.includes(z) || (WIDER[z] || []).some(w => c.z.includes(w));
    let gift = true; const rest = sel.filter(z => { if (has(z)) return false; if (gift && (z === 'lip' || (z === 'chin' && !sel.includes('lip')))) return gift = false; return true; });
    const total = c.p + rest.reduce((s, z) => s + PRICE[z], 0);
    if (total < best.total) best = { total, set: i };
  });
  return { full, ...best };
}
const selected = () => [...zones.querySelectorAll(':checked')].map(i => i.value);
let shown = 0, anim = 0;
function roll(to) {
  cancelAnimationFrame(anim); const from = shown, t0 = performance.now(), el = $('#sum');
  if (calm) { shown = to; el.textContent = rub(to); return; }
  const go = t => { const k = clamp((t - t0) / 500), v = Math.round(from + (to - from) * (1 - (1 - k) ** 4)); shown = v; el.textContent = rub(v); if (k < 1) anim = requestAnimationFrame(go); };
  anim = requestAnimationFrame(go);
}
function bill() {
  const s = selected(), q = quote(s);
  $('#billList').textContent = s.length ? s.map(z => NAME[z]).join(', ') : 'Пока ничего не выбрано';
  roll(q.total); const cheap = q.total < q.full;
  $('#was').hidden = !cheap; $('#was').textContent = rub(q.full);
  let tip = '';
  if (cheap) { const missing = SETS[q.set].z.filter(z => !s.includes(z)); tip = `Считаем по комплексу ${q.set + 1}, выгода ${rub(q.full - q.total)}.` + (missing.length ? ` В него уже входит: ${missing.map(z => NAME[z].toLowerCase()).join(', ')}.` : ''); }
  $('#tip').textContent = tip;
}
zones.addEventListener('change', e => {
  const id = e.target.value;
  if (e.target.checked) { (WIDER[id] || []).forEach(w => box(w).checked = false); Object.keys(WIDER).forEach(z => { if (WIDER[z].includes(id)) box(z).checked = false; }); }
  bill();
});
zones.addEventListener('submit', e => e.preventDefault());
$('#sets').innerHTML = SETS.map((c, i) => `<button class="set" type="button" data-i="${i}"><span>${c.t}</span><b>${rub(c.p)}</b><u>Выбрать</u></button>`).join('');
$('#sets').addEventListener('click', e => {
  const b = e.target.closest('.set'); if (!b) return; const c = SETS[b.dataset.i];
  zones.querySelectorAll('input').forEach(i => i.checked = c.z.includes(i.value) || i.value === 'lip'); bill();
  zones.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
});
$('#book').addEventListener('click', async () => {
  const s = selected(), note = $('#bookNote');
  window.open('https://vk.me/club12495682', '_blank', 'noopener');
  if (!s.length) return;
  const text = `Здравствуйте! Хочу записаться на лазерную эпиляцию: ${s.map(z => NAME[z].toLowerCase()).join(', ')}. На сайте получилось ${rub(quote(s).total)}.`;
  try { await navigator.clipboard.writeText(text); note.textContent = 'Список зон скопирован, вставьте его в чат.'; } catch { note.textContent = 'Откроется чат со студией. Напишите, какие зоны выбрали.'; }
});
bill();

/* ───── Календарь ───── */
const DAYS = [
  [-30, 'Последний раз воск, шугаринг, эпилятор или пинцет. Дальше только бритва.'],
  [-14, 'Стоп пляж, солярий, автозагар и химические пилинги.'],
  [-3, 'Убираем скрабы, спиртосодержащую косметику, баню и сауну.'],
  [-1, 'Никаких кремов, масел и лосьонов. За 6-24 часа до визита побрейте зону.'],
  [0, 'Кожа чистая, без дезодоранта и косметики. Первые 6 часов после процедуры без ванны и душа, 12 часов без спиртосодержащих средств.'],
  [3, 'Можно в бассейн, снова можно мочалку.'],
  [5, 'Можно массаж в зоне эпиляции.'],
  [7, 'Можно баню и сауну.'],
  [14, 'Можно на солнце. Солярий ждёт до конца курса.'],
  [30, 'Время следующего сеанса, перерыв 30-35 дней.']];
const date = $('#date'), iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
date.min = iso(new Date()); date.value = iso(plus(new Date(), 30));
function days() {
  if (!date.value) return; const [y, m, d] = date.value.split('-').map(Number), v = new Date(y, m - 1, d);
  $('#days').innerHTML = DAYS.map(([n, t]) => { const x = plus(v, n); return `<li${n ? '' : ' class="now"'}><time datetime="${iso(x)}">${x.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}</time><p>${t}</p></li>`; }).join('');
}
date.addEventListener('input', days); days();
