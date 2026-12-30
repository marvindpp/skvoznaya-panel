/* Панель сквозной аналитики: реклама, переписка, продажа.
   Устройство взято из own-your-data-marketing-dashboard (Nicola Da Dalto, лицензия MIT, текст в LICENSE-own-your-data.txt). */
'use strict';
{
const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const NB = '\u00a0';
const num = v => v == null || !isFinite(v) ? '–' : Math.round(v).toLocaleString('ru-RU').replace(/\s/g, NB);
const tg = v => v == null || !isFinite(v) ? '–' : num(v) + NB + '₸';
const Z = s => String(s).replace(/₸/g, '<small class="tg">₸</small>');   // знак тенге в крупных числах тоньше и меньше
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
const slovo = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? b : c;
const med = v => { v = v.filter(x => x != null).sort((a, b) => a - b); const n = v.length; return n ? Math.round((v[n >> 1] + v[(n - 1) >> 1]) / 2) : null; };
const vr = m => m == null ? 'нет ответа' : m < 1 ? 'сразу' : m < 60 ? m + NB + 'мин' : m < 1440 ? Math.floor(m / 60) + NB + 'ч' + (m % 60 ? ' ' + m % 60 + NB + 'мин' : '') : Math.floor(m / 1440) + NB + 'дн' + (Math.floor(m % 1440 / 60) ? ' ' + Math.floor(m % 1440 / 60) + NB + 'ч' : '');
const dm = s => s.slice(8) + '.' + s.slice(5, 7);
const spros = matchMedia('(prefers-reduced-motion:reduce)');
const den = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

let IST = {};
const izRek = x => x.ist === 'reklama' || x.ist === 'shablon';
const GR = { reklama: ['Реклама', izRek], efir: ['Эфир', x => x.ist === 'efir'], sajt: ['Сайт', x => x.ist === 'sajt'], neizv: ['Не видно откуда', x => x.ist === 'neizv'] };
const MET = { n: 'пришли', d: 'писали дальше', p: 'купили', usd: 'потратили, ₸', cpl: 'цена лида, ₸' };
const S = { tovar: '', razdel: '', ot: '', po: '', per: 'vse', ist: '', met: 'n', itog: '', rolik: '', q: '', zhdet: false, p: 0 };
let K = '', L = [], V = {}, MAX;

// ---------- выборки ----------
const T = () => V.tovary.find(t => t.k === S.tovar);
const h = r => '#' + (K ? K + '/' : '') + r;
const MES = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const dd = s => +s.slice(8) + ' ' + MES[+s.slice(5, 7) - 1];
const diap = (a, b) => a === b ? dd(a) : a.slice(0, 7) === b.slice(0, 7) ? +a.slice(8) + '–' + dd(b) : dd(a) + ' – ' + dd(b);
const kogda = () => diap(S.ot, S.po);
const vsego = () => L.filter(x => x.tovar === S.tovar);
const vDni = x => x.d >= S.ot && x.d <= S.po;
const vybor = () => vsego().filter(x => vDni(x) && (!S.ist || GR[S.ist][1](x)));
const metr = v => ({ n: v.length, o: v.filter(x => x.zhdal != null).length, d: v.filter(x => x.dalshe).length, s: v.filter(x => x.schet).length, p: v.filter(x => x.kod === 'oplata').length, r: sum(v, x => x.summa), z: v.filter(x => x.znal).length, m: med(v.filter(x => !x.pervye).map(x => x.zhdal)) });
const imya = x => x.rolik || '';
const kto = x => [x.kto, x.gorod].filter(Boolean).join(', ');
const dney = n => n + NB + slovo(n, 'день', 'дня', 'дней');
const zhdyot = x => { const md = x.posl.slice(3, 5) + '-' + x.posl.slice(0, 2), g = +MAX.slice(0, 4) - (md > MAX.slice(5)), n = Math.round((new Date(MAX) - new Date(g + '-' + md)) / 864e5); return n ? 'ждёт ' + dney(n) : 'ждёт с ' + dd(MAX); };
const chel = n => slovo(n, 'человек', 'человека', 'человек');
const tn = u => u * V.kurs;
// расход за выбранные дни: всё, что ушло, и отдельно то, что вело в WhatsApp
function rashod(ot, po) {
  const A = V.reklama.filter(a => a.tovar === S.tovar && a.meta), vse = ot === T().s && po === MAX, w = (a, i) => sum(Object.entries(a.meta.po).filter(([d]) => d >= ot && d <= po), x => x[1][i]);
  const W = A.filter(a => a.meta.n != null), us = tn(sum(A, a => w(a, 0))), wa = tn(sum(W, a => w(a, 0))), n = sum(W, a => vse ? a.meta.n : w(a, 1));
  return { vse: us, prof: us - wa, n, wa, cena: n && wa >= 1 ? wa / n : null, pok: sum(W, a => a.meta.pok), klik: sum(W, a => a.meta.klik) };
}

// ---------- куски страницы ----------
let ser = 0;
const sec = (z, body, sn = '', pod = '', ssylka = '') => `<section class="sec${ser++ % 2 ? ' se' : ''}"><div class="in">${z ? `<div class="sh"><h2>${Z(z)}${pod ? `<small>${pod}</small>` : ''}</h2>${ssylka}</div>` : ''}${body}${sn ? `<p class="sn">${sn}</p>` : ''}</div></section>`;
const pol = (k, w, i = 0) => `<span class="p"><i data-b="${esc(k)}" data-w="${w ? Math.max(.006, w).toFixed(4) : 0}" style="--w:0;--z:${Math.min(i, 8) * 40}ms"></i></span>`;
const bar = (t, n, mx, c = '', posle = '', i = 0, k = t) => `<div class="v ${c}"><span>${esc(t)}</span>${pol(k, mx ? n / mx : 0, i)}<b>${num(n)}${posle}</b></div>`;
const polosy = (P, k) => { const mx = Math.max(...P.map(x => x[2])); return P.map(([t, p, n], i) => `<div class="v w ${n === mx && n ? 'au' : ''}"><span>${esc(t)}<small>${esc(p)}</small></span>${pol(k + t, mx ? n / mx : 0, i)}<b>${tg(n)}</b></div>`).join(''); };
const karty = K3 => `<div class="ter">${K3.map(([n, p]) => `<div><b>${Z(n)}</b><p>${p}</p></div>`).join('')}</div>`;
function shapka() {
  const t = T(), r = S.razdel;
  $('#tov').innerHTML = V.tovary.map(({ k, imya: n }) => `<a href="${h(k + (r && r !== 'cifry' ? '-' + r : ''))}" ${S.tovar === k ? 'aria-current="true"' : ''}>${n}</a>`).join('');
  $('#logo').innerHTML = t.logo.length ? `<img src="${t.logo[0]}" alt=""><img src="${t.logo[1]}" alt="${esc(t.imya)}">` : `<span class="d">${esc(t.imya)}</span>`;
  $('#menu').innerHTML = [['', 'Сводка'], ['lyudi', 'Люди'], ['reklama', 'Реклама'], ['cifry', 'Откуда цифры']].map(([k, n]) => `<a href="${h(k === 'cifry' ? 'cifry' : S.tovar + (k ? '-' + k : ''))}" ${r === k ? 'aria-current="page"' : ''}>${n}</a>`).join('');
}
function filtry() {
  const v = vsego().filter(x => !S.ist || GR[S.ist][1](x)), dni = [], den1 = { n: x => x.length, d: x => x.filter(y => y.dalshe).length, p: x => x.filter(y => y.kod === 'oplata').length };
  const dengi = S.met === 'usd' || S.met === 'cpl';
  for (let d = T().s; d <= MAX; d = den(d, 1)) { const r = dengi && rashod(d, d); dni.push([d, dengi ? (S.met === 'usd' ? r.vse : r.cena) : den1[S.met](v.filter(x => x.d === d))]); }
  const mx = Math.max(1, ...dni.map(x => x[1] || 0)), vp = vsego().filter(vDni);
  return `<div class="bar"><div class="in"><div class="ch">
    <div class="chips" role="group" aria-label="Период">${[['vse', 'Всё время'], ['7', 'Последние 7 дней']].map(([k, t]) => `<button data-per="${k}" aria-pressed="${S.per === k}">${t}</button>`).join('')}</div>
    <div class="chips" role="group" aria-label="Откуда пришли"><button data-ist="" aria-pressed="${!S.ist}">Все<i>${vp.length}</i></button>${Object.entries(GR).map(([k, [t, g]]) => vsego().some(g) ? `<button data-ist="${k}" aria-pressed="${S.ist === k}">${t}<i>${vp.filter(g).length}</i></button>` : '').join('')}</div></div>
    <div class="kalh"><span>Нажми на день, увидишь только его</span><label><span>В клетке</span><select id="met" aria-label="Что показать в клетке"><button><selectedcontent></selectedcontent></button>${Object.entries(MET).map(([k, t]) => `<option value="${k}" ${S.met === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
    <div class="kal" style="--n:${dni.length}">${dni.map(([d, n], i) => `<button data-den="${d}" aria-pressed="${S.per === d}" aria-label="${dd(d)}, ${MET[S.met]}: ${n == null ? 'нет' : num(n)}"><b class="${dengi ? 'm' : ''}">${n == null ? '–' : num(n)}</b><span class="st"><i data-b="k${d}" data-w="${n ? Math.max(.04, n / mx).toFixed(3) : 0}" style="--w:0;--z:${i * 25}ms"></i></span>${dm(d)}</button>`).join('')}</div>
  </div></div>`;
}
function kpi(v) {
  const x = metr(v), k = (b, t, m, e) => `<div><b class="${m ? 'm' : ''}">${Z(b)}</b><span>${t}</span>${e ? `<em>${e}</em>` : ''}</div>`;
  return `<div class="kpi">${k(num(x.n), S.ist === 'reklama' ? 'пришли с рекламы' : 'написали нам', false, x.z ? `${x.z} писали и раньше` : '')}${k(x.m == null ? '–' : vr(x.m), 'обычно ждали ответа', true)}${k(num(x.d), 'писали дальше')}${k(num(x.s), 'посчитали заказ')}${k(num(x.p), T().vzyali)}${x.r ? k(tg(x.r), 'первые заказы, видно в чатах', true) : ''}</div>`;
}
function itogi(v) {
  const c = {}; v.forEach(y => c[y.itog] = (c[y.itog] || 0) + 1);
  let it = Object.entries(c).sort((a, b) => b[1] - a[1]); const mx = it[0][1], hv = it.slice(7); if (hv.length > 1) it = [...it.slice(0, 7), ['Остальное', sum(hv, y => y[1])]];
  return `<div class="g2"><div><h2 class="h3">Чем закончилось</h2>${it.map(([t, n], i) => bar(t, n, mx, t === 'Оплатил' ? 'au' : 'se', '', i, 'i' + t)).join('')}</div>
    <div><div class="sl"><h2 class="h3">Последние, кто писал</h2><a class="lnk" href="${h(S.tovar + '-lyudi')}">Все люди</a></div>${stroki([...v].reverse().slice(0, 3))}</div></div>`;
}
function stroki(v) {
  return `<div class="ltw"><ul class="lt">${v.map(x => `<li><button data-id="${x.id}"><span class="kd">${dm(x.d)}${x.t ? `<small>${x.t}</small>` : ''}<small>№ ${x.id + 1}</small></span>
    <span class="c2">${esc(imya(x) || IST[x.ist])}${x.znal ? `<small>писал и раньше</small>` : ''}</span>
    <span class="c3">${esc(x.chto) || (izRek(x) ? 'готовая фраза с рекламы' : 'без вопроса')}${kto(x) ? `<small>${esc(kto(x))}</small>` : ''}</span>
    <span class="c4">${x.zhdet ? `<span class="tag">${zhdyot(x)}</span>` : x.kod === 'oplata' ? '<span class="tag b">Купил</span>' : esc(x.itog)}<small>${x.pervye ? 'первыми написали мы' : x.zhdal == null ? 'не ответили' : (x.zhdet ? 'первый раз ' : '') + (x.zhdal < 1 ? 'ответили сразу' : 'ответили через ' + vr(x.zhdal))}</small></span>
    <span class="su">${x.summa ? tg(x.summa) : x.kod === 'oplata' ? 'сумма не видна' : ''}</span><i class="ar"></i></button></li>`).join('')}</ul></div>`;
}

// ---------- сводка ----------
function blok(b) {
  if (b.tip === 'karty') return sec(esc(b.h), karty(b.karty.map(x => x.map(esc))), 'За всё время, день сверху на это не влияет.');
  if (b.tip === 'tekst') return sec(esc(b.h), `<p class="big">${esc(b.p)}</p>`);
  if (b.tip === 'polosy') return sec(esc(b.h), polosy(b.polosy, b.h), esc(b.sn || ''));
  if (b.tip === 'krupno') { const mx = Math.max(...b.krupno.map(x => x[3])); return sec(esc(b.h), b.krupno.map(([d, g, t, r], i) => `<div class="krd"><span class="kd">${d}</span><span><strong>${esc(g)}</strong><small>${esc(t)}</small></span>${pol('k' + d, r / mx, i)}<b>${tg(r)}</b></div>`).join(''), esc(b.sn)); }
  if (b.tip === 'pisat') return `<div id="pisat"></div>` + sec(esc(b.h), b.pisat.map(([d, t, q]) => `<div class="pi"><span class="kd">${d}</span><span>${esc(t)}</span><button class="kop" data-copy="${esc(q)}">«${esc(q)}»</button></div>`).join(''), esc(b.sn));
  return '';
}
function dengi() {
  const R = rashod(S.ot, S.po), t = T(), nr = metr(vsego().filter(x => izRek(x) && !x.znal && vDni(x)));
  if (!R.vse) return `<p class="big">В эти дни рекламы не было.</p>`;
  return karty([[tg(R.vse), `ушло на рекламу ${S.ot === S.po ? '' : 'за '}${kogda()}.${R.prof >= 1 ? R.wa < 1 ? ' Всё на ролик, который ведёт в профиль, а не в WhatsApp.' : ` Из них ${tg(R.prof)} на ролик, который ведёт в профиль, а не в WhatsApp.` : ''}`],
    [R.cena == null ? '–' : tg(R.cena), R.cena != null ? `стоил один лид. Meta насчитала ${R.n}.` : R.n ? `цены лида нет. ${R.n} ${slovo(R.n, 'лид дошёл', 'лида дошли', 'лидов дошли')} с рекламы, которую уже выключили.` : 'лидов в WhatsApp в эти дни не было.'],
    nr.p ? [tg(R.vse / nr.p), `обошёлся один новый покупатель. Первых заказов с рекламы на ${tg(nr.r)}, закупка товара не вычтена.`] : ['0', t.nol ? t.nol + (vsego().some(x => izRek(x) && vDni(x) && x.itog === 'Взял другой товар') ? ' Один старый клиент взял другой товар, сумму не записали.' : '') : 'новых покупателей с рекламы за эти дни.']]);
}
function put6() {
  const R = rashod(T().s, MAX), a = metr(vsego().filter(izRek)), P = [[R.pok, 'показов'], [R.klik, 'нажали на рекламу'], [R.n, 'переписок по счёту Meta'], [a.n, 'видно в чатах'], [a.d, 'писали после ответа'], [a.p, 'новых купили']];
  return `<ol class="put6">${P.map(([n, t], i) => { const pr = i ? P[i - 1][0] : 0, k = n ? Math.round(pr / n) : 0; return `<li><b>${num(n)}</b><span>${t}</span>${i && i !== 3 && n && k > 1 ? `<em>1 из ${num(k)}</em>` : ''}</li>`; }).join('')}</ol>`;
}
function svodka() {
  const t = T(), a = vsego(), v = vybor(), zh = a.filter(x => x.zhdet).length, zam = a.filter(x => x.kod === 'razgovor' && !x.zhdet).length; ser = 0;
  const DN = Object.values(GR).map(([n, g]) => [n, metr(a.filter(x => g(x) && !x.znal))]).filter(x => x[1].n).sort((x, y) => y[1].r - x[1].r), est = DN[0][1].r;
  const b = a.filter(x => izRek(x) && !x.pervye && x.zhdal != null && x.zhdal <= 30), g = a.filter(x => izRek(x) && !x.pervye && x.zhdal > 30), dl = w => w.filter(x => x.dalshe).length, dolya = w => dl(w) / w.length;
  const pis = t.bloki.some(x => x.tip === 'pisat'), prof = sum(V.reklama.filter(x => x.tovar === S.tovar && x.meta && x.meta.n == null), x => x.meta.pok);
  const knopka = zh ? `<button class="go" data-spisok="zhdet">Ждут нашего ответа: ${zh}</button>` : pis ? `<button class="go" data-k="pisat">Кому написать про ERUM</button>` : zam ? `<button class="go" data-spisok="itog">Поговорили и замолчали: ${zam}</button>` : '';
  const gde = b.length > 9 && g.length > 9 && dolya(b) > 1.5 * dolya(g) ? sec('Кому ответили быстро, те писали дальше чаще', `<div class="g2"><div><h3>Ответили за 30 минут</h3>${bar('Писали дальше', dl(b), b.length, 'au', `<small> из ${b.length}</small>`, 0, 'b1')}</div><div><h3>Ответили позже</h3>${bar('Писали дальше', dl(g), g.length, '', `<small> из ${g.length}</small>`, 0, 'b2')}</div></div>`, 'Только люди с рекламы. Причина может быть и другой: кому отвечали поздно, тем чаще сразу слали ссылку.') : '';
  const B = k => t.bloki.filter(x => x.tip === k).map(blok).join('');
  return `<div class="hero ${t.lica.length ? 'f' : ''}">${t.lica.length ? `<div class="lica" aria-hidden="true">${t.lica.map(u => `<i style="background-image:url(${u})"></i>`).join('')}</div>` : ''}<div class="in"><h1>${t.h1.map(x => `<span>${esc(x)}</span>`).join(' ')}</h1>
    <p>${esc(t.p)}</p>
    <div class="facts">${t.fakty.map(([n, z, p], i) => `<div class="${i === 2 ? 'au' : ''}"><b class="${n > 99999 ? 'dl' : ''}" data-n="${n}" data-z="${z ? NB + z : ''}">${num(n)}${z ? NB + Z(z) : ''}</b><span>${esc(p)}</span></div>`).join('')}</div>${knopka}</div></div>
  <div id="fil">${filtry()}</div>
  <div id="po">${poDnyam(v)}</div>
  ${B('pisat')}${S.tovar === 'opt' ? B('polosy') : ''}
  ${est ? sec('Откуда пришли деньги', polosy(DN.map(([n, x]) => [n, `${x.n} ${slovo(x.n, 'новый', 'новых', 'новых')}, ${x.p ? 'купили ' + x.p : 'не купил никто'}`, x.r]), 'd'), 'Первые заказы новых за всё время.') : ''}
  ${B('karty')}${gde}
  ${sec('Путь от показа до заказа', put6(), `За всё время. Первые три числа из кабинета Meta, дальше из чатов, вместе с теми, кто писал раньше.${prof ? ` Ролик, который ведёт в профиль, сюда не входит, у него ещё ${num(prof)} показов.` : ''}`)}
  ${S.tovar === 'opt' ? '' : B('polosy') + B('krupno')}${B('tekst')}`;
}
// то, что меняется от дня и источника
function poDnyam(v) {
  ser = 0; const reklama = !S.ist || S.ist === 'reklama';
  return sec(S.ist ? GR[S.ist][0] : 'Все, кто писал', v.length ? kpi(v) : `<p class="big">За эти дни никто не писал.</p>`, '', kogda())
    + (reklama ? sec('Сколько стоила реклама', dengi(), (S.per === 'vse' ? esc(T().cena_sn) + ' ' : '') + `Расход из кабинета Meta, в тенге по курсу Нацбанка ${String(V.kurs).replace('.', ',')}.`) : '')
    + (v.length ? sec('', itogi(v)) : '');
}
// ---------- люди ----------
const PER = 25;
function spisok() {
  const q = S.q.trim().toLowerCase(), nom = q.match(/^№?\s*(\d{1,3})$/)?.[1];   // короткое число это номер строки
  return vybor().filter(x => (!S.itog || x.itog === S.itog) && (!S.rolik || imya(x) === S.rolik) && (!S.zhdet || x.zhdet) && (!q || (nom ? x.id + 1 === +nom : [x.chto, x.gorod, x.kto, x.itog, imya(x), IST[x.ist], dm(x.d), x.t, x.summa].join(' ').toLowerCase().includes(q)))).reverse();
}
function lyudiSpisok() {
  const v = spisok(), n = Math.ceil(v.length / PER); S.p = Math.min(S.p, Math.max(0, n - 1));
  return v.length ? `<p class="sn" style="margin:0 0 14px" role="status">Найдено: ${v.length}</p>${stroki(v.slice(S.p * PER, S.p * PER + PER))}${n > 1 ? `<nav class="str" aria-label="Страницы"><button data-p="${S.p - 1}" ${S.p ? '' : 'disabled'}>Назад</button>${[...Array(n).keys()].map(i => `<button data-p="${i}" ${i === S.p ? 'aria-current="page"' : ''}>${i + 1}</button>`).join('')}<button data-p="${S.p + 1}" ${S.p < n - 1 ? '' : 'disabled'}>Дальше</button></nav>` : ''}` : `<p class="big" role="status">Никого не нашлось. Убери часть фильтров.</p>`;
}
function lyudi() {
  const a = vybor(), uniq = f => [...new Set(a.map(f).filter(Boolean))].sort(), zh = a.filter(x => x.zhdet).length;
  if (S.itog && !a.some(x => x.itog === S.itog)) S.itog = ''; if (S.rolik && !a.some(x => imya(x) === S.rolik)) S.rolik = ''; if (!zh) S.zhdet = false;
  const o = (k, t, w) => `<select data-f="${k}" id="f-${k}" aria-label="${t}"><button><selectedcontent></selectedcontent></button><option value="">${t}</option>${w.map(y => `<option ${S[k] === y ? 'selected' : ''}>${esc(y)}</option>`).join('')}</select>`;
  return `<div id="fil">${filtry()}</div><section class="sec"><div class="in"><h1 class="h1">Кто писал</h1>
    <div class="fil"><input type="search" id="q" placeholder="${V.otkr ? 'Товар, итог, № строки' : 'Город, товар, № строки'}" aria-label="Поиск по людям" value="${esc(S.q)}">${o('rolik', 'Любая реклама', uniq(imya))}${o('itog', 'Любой итог', uniq(x => x.itog))}</div>
    ${zh ? `<div class="chips" style="margin:0 0 22px"><button data-zh aria-pressed="${S.zhdet}">Ждут нашего ответа<i>${zh}</i></button></div>${S.zhdet ? '<p class="sn" style="margin:-8px 0 22px">Последним написал человек. Автоответ за ответ не считаю.</p>' : ''}` : ''}
    <div id="sp">${lyudiSpisok()}</div><p class="sn">${esc(V.lyudi_sn)}</p></div></section>`;
}
// ---------- реклама ----------
const cel = (m, y) => `${y(tg(tn(m.usd)), 'потратили')}${y(num(m.pok), 'показов')}${m.vizity ? y(num(m.vizity), 'зашли в профиль') + y(tg(tn(m.usd) / m.vizity), 'один заход') : y(num(m.klik), 'нажали') + y(num(m.n), 'лидов по Meta') + y(m.n ? tg(tn(m.usd) / m.n) : '–', 'цена лида')}`;
const podryad = m => { let d = MAX; while (m.po[den(d, -1)]?.[0]) d = den(d, -1); return d; };   // с какого дня тратит без перерыва
function sravn(A) {   // какой ролик приводит тех, с кем есть разговор
  const X = A.filter(([a, x]) => a.meta?.n != null && x.n >= 10).map(([a, x]) => [a, x, x.d ? tn(a.meta.usd) / x.d : null]).sort((p, q) => (p[2] ?? 1e9) - (q[2] ?? 1e9)); if (X.length < 2) return '';
  return `<div class="tbw"><h2>Сколько стоит разговор</h2><table class="tb"><thead><tr><th>Ролик</th><th>Писали дальше</th><th>Купили</th><th>Один разговор</th></tr></thead><tbody>${X.map(([a, x, c]) => `<tr><th scope="row">${esc(a.imya)}</th><td>${x.d} из ${x.n}</td><td>${x.p || 0}</td><td><b>${c == null ? '–' : tg(c)}</b></td></tr>`).join('')}</tbody></table><p class="sn">Считаю новых, кто писал после нашего ответа: расход ролика делю на их число. Людей мало, разница может быть случайной. Ролики, с которых пришло меньше десяти новых, сюда не беру.</p></div>`;
}
function reklama() {
  const svoi = a => L.filter(x => x.tovar === a.tovar && x.ist === 'reklama' && x.post === a.k), sh = V.sh[S.tovar] || 0;
  const A = V.reklama.filter(a => a.tovar === S.tovar).map(a => [a, metr(svoi(a).filter(x => !x.znal)), svoi(a).filter(x => x.znal).length]).sort((a, b) => b[1].n - a[1].n || (b[0].meta?.usd || 0) - (a[0].meta?.usd || 0));
  const naz = a => a.url ? `<a href="${a.url}" target="_blank" rel="noopener">${esc(a.imya)}</a>` : esc(a.imya), y = (b, t, c = '') => `<div class="${c}"><b>${Z(b)}</b><span>${t}</span></div>`;
  return `<section class="sec"><div class="in"><h1 class="h1">Реклама</h1><p style="margin:18px 0 44px;color:var(--t2)">${diap(T().s, MAX)}. Расход, показы и лиды из кабинета Meta, остальное из чатов.${sravn(A) ? '' : ' Один разговор это расход на нового, кто писал после нашего ответа. Людей мало, цена может быть случайной.'}</p>
    ${sravn(A)}
    ${A.map(([a, x, zn]) => { const m = a.meta; return `<article class="ad ${a.img ? '' : 'bez'}" data-ad="${esc(a.k)}">${a.img ? `<div class="im"><img src="${a.img}" alt="Кадр рекламы «${esc(a.imya)}»" loading="lazy"></div>` : ''}<div><h2>${naz(a)}</h2>
      <p>${a.tekst ? `<span lang="kk">«${esc(a.tekst)}»</span><br>${esc(a.ru)}<br>` : ''}${m ? m.po[MAX]?.[0] ? 'Идёт с ' + dd(podryad(m)) + '.' : 'Шла ' + m.dni + '.' : ''}${x.n || !a.prim ? '' : ' ' + esc(a.prim) + '.'}</p>
      ${m || x.n || zn ? `<div class="adn">${m ? cel(m, y) : ''}${x.n || zn ? `${y(x.n, 'новых в чатах')}${y(zn, 'писали и раньше')}${y(x.d, 'новых писали дальше')}${y(x.p, T().vzyali)}${m?.n != null && x.n >= 10 && x.d ? y(tg(tn(m.usd) / x.d), 'один разговор') : ''}${x.r ? y(tg(x.r), 'первые заказы', 'au') : ''}` : ''}</div>` : ''}${x.n || zn ? `<button class="lnk" style="margin-top:20px" data-rolik="${esc(a.imya)}">Показать этих людей: ${x.n + zn}</button>` : ''}</div></article>`; }).join('')}
    ${sh ? `<p class="sn">Ещё ${sh} ${slovo(sh, 'человек написал', 'человека написали', 'человек написали')} готовой фразой с рекламы, но какой ролик, WhatsApp не сохранил. ${sh === 1 ? 'Его' : 'Их'} в карточках нет, в сводке ${sh === 1 ? 'есть' : 'есть все'}.</p>` : ''}</div></section>`;
}
const cifry = () => `<section class="sec"><div class="in"><h1 class="h1">Откуда цифры</h1><div class="txt">${V.cifry.map(([t, p]) => `<div><h2 class="h3">${esc(t)}</h2><p>${esc(p)}</p></div>`).join('')}</div></div></section>`;

// ---------- карточка человека ----------
let otkuda = null, zakr = 0;
function karta(id) {
  const x = L.find(y => y.id === id); if (!x) return; otkuda = document.activeElement; clearTimeout(zakr); $('.zat')?.remove();
  const d = $('#drawer'), r = (t, z) => z ? `<dt>${t}</dt><dd>${z}</dd>` : '', a = V.reklama.find(y => y.k === x.post);
  d.innerHTML = `<button class="x" aria-label="Закрыть" data-x>✕</button><h2>${dd(x.d)}${x.t ? ', ' + x.t : ''}</h2><p class="sn" style="margin-top:8px">№ ${x.id + 1}</p><dl>
    ${r('Откуда', a?.url ? `<a href="${a.url}" target="_blank" rel="noopener">${esc(a.imya)}</a>` : esc(imya(x) || IST[x.ist]))}
    ${r('Кто', esc(kto(x)) || 'не сказал')}${r('Раньше писал', x.znal ? (/^\d/.test(x.znal) ? 'с ' + esc(x.znal) : 'да') : '')}${r('Спросил', esc(x.chto))}${r('Ждал ответа', x.pervye ? 'первыми написали мы' : vr(x.zhdal))}${r('Отправили', esc(x.otpravili.join(', ')))}${r('Итог', x.zhdet ? 'Ждёт нашего ответа, ' + zhdyot(x).replace('ждёт ', '') : esc(x.itog))}${r('Сумма', x.summa ? tg(x.summa) : '')}${r('Последнее', x.posl)}</dl>
    <ul class="put">${x.put.map(([t, k, s], i) => `<li class="${k === 'm' ? 'm' : ''}"><time>${i && x.put[i - 1][0] === t ? '' : esc(t)}</time><div>${k ? `<small>${k === 'm' ? 'мы' : 'человек'}</small>` : ''}${esc(s)}</div></li>`).join('')}</ul>`;
  const z = document.createElement('button'); z.className = 'zat'; z.dataset.x = ''; z.tabIndex = -1; z.setAttribute('aria-label', 'Закрыть'); document.body.append(z);
  d.hidden = false; d.scrollTop = 0; d.offsetWidth; d.classList.add('on'); z.classList.add('on'); document.body.style.overflow = 'hidden'; $('.x', d).focus({ preventScroll: true });
  try { history.pushState({ karta: 1 }, ''); } catch {}
}
addEventListener('popstate', () => zakryt(true));
function zakryt(nazad) {
  const d = $('#drawer'), z = $('.zat'); if (!d.classList.contains('on')) return;
  if (!nazad && history.state?.karta) return history.back();
  d.classList.remove('on'); z?.classList.remove('on'); document.body.style.overflow = ''; otkuda?.isConnected && otkuda.focus({ preventScroll: true });
  zakr = setTimeout(() => { d.hidden = true; z?.remove(); }, 210);
}
function tost(t) { $('.toast')?.remove(); const e = document.createElement('div'); e.className = 'toast'; e.setAttribute('role', 'status'); e.textContent = t; document.body.append(e); setTimeout(() => e.remove(), 2200); }

// ---------- движение ----------
const rost = 'IntersectionObserver' in window ? new IntersectionObserver(E => E.forEach(e => { if (e.isIntersecting) { rost.unobserve(e.target); $$('i[data-b]', e.target).forEach(i => i.style.setProperty('--w', i.dataset.w)); } }), { rootMargin: '0px 0px -8% 0px' }) : null;
function polosyIdut(gde, byli) {   // полосы растут, когда до них долистали; при смене дня едут от старой длины к новой
  const I = $$('i[data-b]', gde); if (!rost || spros.matches) return I.forEach(i => i.style.setProperty('--w', i.dataset.w));
  if (byli) { I.forEach(i => { i.style.setProperty('--z', '0ms'); i.style.setProperty('--w', byli[i.dataset.b] ?? 0); }); gde.offsetWidth; return requestAnimationFrame(() => I.forEach(i => i.style.setProperty('--w', i.dataset.w))); }
  new Set(I.map(i => i.closest('.sec,.bar'))).forEach(s => rost.observe(s));
}
const videl = {};
function chisla() {   // считаем вверх один раз, при первом заходе на товар
  if (videl[S.tovar]) return; videl[S.tovar] = 1; if (spros.matches || document.hidden) return;
  $$('.facts b[data-n]').forEach(b => { const n = +b.dataset.n, t0 = performance.now() + 880; if (n < 2) return; const shag = t => { if (!b.isConnected) return; const q = Math.min(1, Math.max(0, (t - t0) / 620)); b.innerHTML = num(n * (1 - (1 - q) ** 4)) + Z(b.dataset.z); if (q < 1) requestAnimationFrame(shag); }; requestAnimationFrame(shag); });
}
const temno = () => document.body.classList.toggle('temno', !!$('.hero') && scrollY < 24);
addEventListener('scroll', temno, { passive: true });

// ---------- запуск и события ----------
function period(k) { S.per = k; S.p = 0; [S.ot, S.po] = { vse: [T().s, MAX], 7: [den(MAX, -6), MAX] }[k] || [k, k]; }
let vh = 0;
function risuj() {
  shapka(); const p = $('#page'), pervyj = !S.razdel && !videl[S.tovar];
  p.innerHTML = ({ lyudi, reklama, cifry }[S.razdel] || svodka)(); p.className = pervyj ? 'vhod' : S.razdel ? 'smena' : ''; clearTimeout(vh); vh = setTimeout(() => { p.classList.remove('vhod', 'smena'); $$('.facts b[data-n]').forEach(b => b.innerHTML = num(b.dataset.n) + Z(b.dataset.z)); }, 2400);
  $('#niz').innerHTML = `<div class="in"><p>${esc(V.niz)}</p></div>`;
  temno(); polosyIdut(p); if (!S.razdel) chisla();
}
function smena(sel) {   // день, источник: меняем только то, что от них зависит
  const po = $('#po'), byli = Object.fromEntries($$('#fil i[data-b],#po i[data-b]').map(i => [i.dataset.b, i.style.getPropertyValue('--w')]));
  if (po) { $('#fil').innerHTML = filtry(); po.innerHTML = poDnyam(vybor()); polosyIdut(po, byli); polosyIdut($('#fil'), byli); } else { const y = scrollY; $('#page').className = ''; $('#page').innerHTML = lyudi(); polosyIdut($('#fil'), byli); scrollTo(0, y); }
  sel && $(sel)?.focus({ preventScroll: true });
}
const adres = () => { const a = location.hash.slice(1), i = a.indexOf('/'); if (PUT) return ['', a]; return i < 0 ? [a, ''] : [a.slice(0, i), a.slice(i + 1)]; };
let kSpisku = false;   // пришли по кнопке со списком: сразу к строкам, мимо календаря
const PUT = document.documentElement.dataset.put;
function marshrut() {
  if (adres()[0] !== K) return location.reload();
  const [t, r = ''] = adres()[1].split('-'), pr = S.tovar;
  if (t === 'cifry') { S.razdel = 'cifry'; S.tovar ||= V.tovary[0].k; } else { S.tovar = V.tovary.some(y => y.k === t) ? t : V.tovary[0].k; S.razdel = ['lyudi', 'reklama'].includes(r) ? r : ''; }
  if (S.razdel === 'lyudi' && !kSpisku) Object.assign(S, { itog: '', rolik: '', q: '', zhdet: false, p: 0 });
  if (pr !== S.tovar) { Object.assign(S, { ist: '', itog: '', rolik: '', q: '', zhdet: false, p: 0 }); period('vse'); }
  document.title = `${T().imya}: ${{ lyudi: 'люди', reklama: 'реклама', cifry: 'откуда цифры' }[S.razdel] || 'сквозная аналитика'}`;
  zakryt(true); risuj(); scrollTo({ top: 0, behavior: 'instant' }); if (kSpisku) { kSpisku = false; $('.fil')?.scrollIntoView({ block: 'start', behavior: 'instant' }); } temno();
}
addEventListener('hashchange', marshrut);
addEventListener('keydown', e => { if (e.key === 'Escape') zakryt(); if (e.key === 'Tab' && $('#drawer').classList.contains('on')) { const f = $$('a,button', $('#drawer')), a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } });
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if ('x' in d) return zakryt();
  if (d.id) return karta(+d.id);
  if (d.per) { period(d.per); return smena(`[data-per="${d.per}"]`); }
  if (d.den) { period(S.per === d.den ? 'vse' : d.den); return smena(`[data-den="${d.den}"]`); }
  if (d.ist !== undefined) { S.ist = d.ist; S.p = 0; return smena(`[data-ist="${d.ist}"]`); }
  if (d.spisok) { Object.assign(S, { rolik: '', itog: d.spisok === 'itog' ? 'Поговорил и замолчал' : '', q: '', zhdet: d.spisok === 'zhdet', ist: '', p: 0 }); period('vse'); kSpisku = true; location.hash = h(S.tovar + '-lyudi'); return; }
  if (d.k) return $('#' + d.k)?.scrollIntoView({ block: 'start', behavior: spros.matches ? 'auto' : 'smooth' });
  if ('zh' in d) { S.zhdet = !S.zhdet; S.p = 0; return smena('[data-zh]'); }
  if (d.p !== undefined) { S.p = +d.p; $('#sp').innerHTML = lyudiSpisok(); $('#sp').scrollIntoView({ block: 'start' }); $('#sp .str [aria-current]')?.focus({ preventScroll: true }); return; }
  if (d.rolik) { Object.assign(S, { rolik: d.rolik, itog: '', q: '', zhdet: false, ist: '', p: 0 }); period('vse'); kSpisku = true; location.hash = h(S.tovar + '-lyudi'); return; }
  if (d.copy) { try { await navigator.clipboard.writeText(d.copy); tost('Скопировал: ' + d.copy); } catch { tost('Не скопировалось, вбей руками: ' + d.copy); } }
});
document.addEventListener('change', e => { const t = e.target; if (t.id === 'met') { S.met = t.value; const byli = Object.fromEntries($$('#fil i[data-b]').map(i => [i.dataset.b, i.style.getPropertyValue('--w')])); $('#fil').innerHTML = filtry(); polosyIdut($('#fil'), byli); $('#met').focus({ preventScroll: true }); } else if (t.dataset.f) { S[t.dataset.f] = t.value; S.p = 0; $('#sp').innerHTML = lyudiSpisok(); } });
document.addEventListener('input', e => { const t = e.target; if (t.id === 'q') { S.q = t.value; S.p = 0; $('#sp').innerHTML = lyudiSpisok(); } });
const b64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const vzyat = f => fetch(f, { cache: 'no-cache' }).then(r => { if (!r.ok) throw Error('data ' + r.status); return r; });
async function otkryt(k) {
  if (PUT) return (await vzyat(PUT)).json();
  const b = new Uint8Array(await (await vzyat('data/dannye.bin')).arrayBuffer()), key = await crypto.subtle.importKey('raw', b64(k), 'AES-GCM', false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12))));
}
(async () => {
  K = adres()[0]; const net = (t, p) => $('#page').innerHTML = `<div class="in pusto"><h1>${t}</h1><p>${p}</p></div>`;
  if (!PUT && !/^[\w-]{43}$/.test(K)) return net('Нужна полная ссылка', 'Цифры открываются только по ней. Попроси её у того, кто прислал.');
  try { V = await otkryt(K); L = V.lyudi; IST = V.ist; MAX = V.snyato; marshrut(); }
  catch (e) { net('Не открылось', 'Проверь, что ссылка скопирована целиком, и обнови страницу.'); console.error(e); }
})();
}
