/* Панель сквозной аналитики: реклама, переписка, продажа.
   Устройство взято из own-your-data-marketing-dashboard (Nicola Da Dalto, лицензия MIT, текст в LICENSE-own-your-data.txt). */
'use strict';
{
const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const NB = '\u00a0';
const num = v => v == null || !isFinite(v) ? '–' : Math.round(v).toLocaleString('ru-RU').replace(/\s/g, NB);
const tg = v => v == null || !isFinite(v) ? '–' : num(v) + NB + '₸';
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
const slovo = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? b : c;
const med = v => { v = v.filter(x => x != null).sort((a, b) => a - b); const n = v.length; return n ? Math.round((v[n >> 1] + v[(n - 1) >> 1]) / 2) : null; };
const vr = m => m == null ? 'нет ответа' : m < 1 ? 'сразу' : m < 60 ? m + NB + 'мин' : m < 1440 ? Math.floor(m / 60) + NB + 'ч' + (m % 60 ? ' ' + m % 60 + NB + 'мин' : '') : Math.floor(m / 1440) + NB + 'дн' + (Math.floor(m % 1440 / 60) ? ' ' + Math.floor(m % 1440 / 60) + NB + 'ч' : '');
const dm = s => s.slice(8) + '.' + s.slice(5, 7);
const den = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

let IST = { reklama: 'Реклама', efir: 'Прямой эфир', sajt: 'Сайт', neizv: 'Не видно откуда' };
const izRek = x => x.ist === 'reklama' || x.ist === 'shablon';
const GR = { reklama: ['Реклама', izRek], efir: ['Эфир', x => x.ist === 'efir'], sajt: ['Сайт', x => x.ist === 'sajt'], neizv: ['Не видно откуда', x => x.ist === 'neizv'] };
const MET = { n: ['Пришли', () => 1], d: ['Писали дальше', x => +x.dalshe], p: ['Купили', x => +(x.kod === 'oplata')] };
const S = { tovar: '', razdel: '', ot: '', po: '', per: 'vse', ist: '', met: 'n', itog: '', rolik: '', q: '', zhdet: false, p: 0 };
let K = '', L = [], V = {}, MIN, MAX, SNYATO = '';

// ---------- выборки ----------
const T = () => V.tovary.find(t => t.k === S.tovar);
const nach = () => T()?.s || MIN;
const h = r => '#' + K + '/' + r;
const imT = () => T().imya;
const MES = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const diap = () => nach().slice(0, 7) === MAX.slice(0, 7) ? +nach().slice(8) + '–' + dd(MAX) : dd(nach()) + ' – ' + dd(MAX);
const dd = s => +s.slice(8) + ' ' + MES[+s.slice(5, 7) - 1];
const vsego = () => L.filter(x => x.tovar === S.tovar);
const vybor = () => vsego().filter(x => x.d >= S.ot && x.d <= S.po && (!S.ist || GR[S.ist][1](x)));
const metr = v => ({ n: v.length, o: v.filter(x => x.zhdal != null).length, d: v.filter(x => x.dalshe).length, s: v.filter(x => x.schet).length, p: v.filter(x => x.kod === 'oplata').length, r: sum(v, x => x.summa), m: med(v.map(x => x.zhdal)) });
const imya = x => x.rolik ? V.reklama.find(a => a.k === x.post)?.imya || x.rolik : '';
const kto = x => [x.kto, x.gorod].filter(Boolean).join(', ');

// ---------- куски страницы ----------
const sec = (h, body, sn = '') => `<section class="sec"><div class="in">${h ? `<h2>${h}</h2>` : ''}${body}${sn ? `<p class="sn">${sn}</p>` : ''}</div></section>`;
const bar = (t, n, mx, c = '', posle = '') => `<div class="v ${c}"><span>${esc(t)}</span><i style="width:${mx ? n / mx * 100 : 0}%"></i><b>${num(n)}${posle}</b></div>`;
function shapka() {
  $('#tov').innerHTML = V.tovary.map(({ k, imya: t }) => `<a href="${h(k + (S.razdel && S.razdel !== 'cifry' ? '-' + S.razdel : ''))}" ${S.tovar === k ? 'aria-current="true"' : ''}>${t}</a>`).join('');
  $('#menu').innerHTML = [['', 'Сводка'], ['lyudi', 'Люди'], ['reklama', 'Реклама'], ['cifry', 'Откуда цифры']].map(([k, t]) => `<a href="${h(k === 'cifry' ? 'cifry' : S.tovar + (k ? '-' + k : ''))}" ${S.razdel === k ? 'aria-current="page"' : ''}>${t}</a>`).join('');
}
function filtry() {
  const v = vsego().filter(x => !S.ist || GR[S.ist][1](x)), f = MET[S.met][1], dni = [];
  for (let d = nach(); d <= MAX; d = den(d, 1)) dni.push([d, sum(v.filter(x => x.d === d), f)]);
  const mx = Math.max(1, ...dni.map(x => x[1])), P = [['vse', 'Всё время'], ['7', 'Последние 7 дней']];
  const dn = v.length, vp = vsego().filter(x => x.d >= S.ot && x.d <= S.po);
  return `<div class="bar"><div class="in">
    <div class="chips" role="group" aria-label="Период">${P.map(([k, t]) => `<button data-per="${k}" aria-pressed="${S.per === k}">${t}</button>`).join('')}</div>
    <div class="chips" role="group" aria-label="Откуда пришли"><button data-ist="" aria-pressed="${!S.ist}">Все<i>${vp.length}</i></button>${Object.entries(GR).map(([k, [t, g]]) => { const n = vp.filter(g).length; return vsego().some(g) ? `<button data-ist="${k}" aria-pressed="${S.ist === k}">${t}<i>${n}</i></button>` : ''; }).join('')}</div>
    <div class="kalh"><span>Нажми на день, увидишь только его</span><label>Цифра в клетке <select id="met">${Object.entries(MET).map(([k, [t]]) => `<option value="${k}" ${S.met === k ? 'selected' : ''}>${t.toLowerCase()}</option>`).join('')}</select></label></div>
    <div class="kal" style="--n:${dni.length}">${dni.map(([d, n]) => { const q = n / mx; return `<button data-den="${d}" aria-pressed="${S.per === d}" style="background:${n ? `color-mix(in srgb, #c08d33 ${Math.round(18 + q * 82)}%, #fff)` : '#eceef1'}" aria-label="${dm(d)}, ${MET[S.met][0].toLowerCase()}: ${n}"><b>${n}</b>${dm(d)}</button>`; }).join('')}</div>
  </div></div>`;
}
function kpi(v) {
  const x = metr(v), k = (b, t, m) => `<div><b class="${m ? 'm' : ''}">${b}</b><span>${t}</span></div>`;
  return `<div class="kpi">${k(num(x.n), S.ist === 'reklama' ? 'пришли с рекламы' : 'написали нам')}${k(x.m == null ? '–' : vr(x.m), 'обычно ждали ответа', true)}${k(num(x.d), 'писали дальше')}${k(num(x.s), 'посчитали заказ')}${k(num(x.p), 'купили')}${k(tg(x.r), 'видно в чатах', true)}</div>`;
}
const chto = () => `${S.ist ? GR[S.ist][0] : 'Все, кто писал'}, ${S.per === 'vse' ? diap() : S.per === '7' ? 'последние 7 дней' : dd(S.per)}`;
function put(v) {
  const x = metr(v), c = {}; v.forEach(y => c[y.itog] = (c[y.itog] || 0) + 1);
  let it = Object.entries(c).sort((a, b) => b[1] - a[1]); const mx = it[0]?.[1], hv = it.slice(7); if (hv.length > 1) it = [...it.slice(0, 7), ['Остальное', sum(hv, y => y[1])]];
  if (!v.length) return `<div class="card"><p>За эти дни никого. Выбери другой день или «Всё время».</p></div>`;
  return `<div class="g2"><div class="card"><h3>Путь до покупки</h3>${bar('Написали', x.n, x.n)}${bar('Мы ответили', x.o, x.n)}${bar('Писали дальше', x.d, x.n)}${bar('Посчитали заказ', x.s, x.n)}${bar('Купили', x.p, x.n, 'au')}</div>
    <div class="card"><h3>Чем закончилось</h3>${it.map(([t, n]) => bar(t, n, mx, t === 'Оплатил' ? 'au' : 'se')).join('')}</div></div>`;
}
function stroki(v) {
  return `<ul class="lt">${v.map(x => `<li><button data-id="${x.id}"><span class="kd">${dm(x.d)}${x.t ? `<small>${x.t}</small>` : ''}</span>
    <span class="c2">${esc(imya(x) || IST[x.ist])}${x.znal ? `<small>писал и раньше</small>` : ''}</span>
    <span class="c3">${esc(x.chto) || (izRek(x) ? 'готовая фраза с рекламы' : 'без вопроса')}${kto(x) ? `<small>${esc(kto(x))}</small>` : ''}</span>
    <span class="c4">${x.zhdet ? '<span class="tag">Ждёт ответа</span>' : x.kod === 'oplata' ? '<span class="tag b">Купил</span>' : esc(x.itog)}<small>${x.zhdal == null ? 'не ответили' : x.zhdal < 1 ? 'ответили сразу' : 'ответили через ' + vr(x.zhdal)}</small></span>
    <span class="su">${x.summa ? tg(x.summa) : x.kod === 'oplata' ? 'сумма не видна' : ''}</span></button></li>`).join('')}</ul>`;
}

// ---------- сводка ----------
function blok(b) {
  if (b.karty) return sec(esc(b.h), `<div class="ter">${b.karty.map(([n, p]) => `<div class="card"><b>${esc(n)}</b><p>${esc(p)}</p></div>`).join('')}</div>`, esc(b.sn || ''));
  const mx = Math.max(...b.polosy.map(x => x[2]));
  return sec(esc(b.h), `<div class="card">${b.polosy.map(([t, p, n]) => `<div class="v w ${n === mx ? 'au' : ''}"><span>${esc(t)}<small>${esc(p)}</small></span><i style="width:${n / mx * 100}%"></i><b>${tg(n)}</b></div>`).join('')}</div>`, esc(b.sn || ''));
}
function svodka() {
  const t = T(), a = vsego(), rek = metr(a.filter(izRek)), v = vybor(), R = rashod(S.tovar), zh = a.filter(x => x.zhdet).reverse();
  const DN = Object.values(GR).map(([t, g]) => [t, metr(a.filter(g))]).filter(x => x[1].n).sort((x, y) => y[1].r - x[1].r), mt = DN[0][1].r;
  const b = a.filter(x => izRek(x) && x.zhdal != null && x.zhdal <= 30), g = a.filter(x => izRek(x) && x.zhdal != null && x.zhdal > 30);
  return `<div class="hero"><div class="in"><div><h1>${esc(t.h1)}</h1>
    <p>${esc(t.p)}</p>
    <div class="facts">${t.fakty.map(([b, p], i) => `<div class="${i === 2 ? 'au' : ''}"><b>${esc(b)}</b><span>${esc(p)}</span></div>`).join('')}</div>${zh.length ? `<button class="go" data-k="zhdut">Ждут нашего ответа: ${zh.length}</button>` : ''}</div>${t.img ? `<img src="${t.img}" alt="Кадр рекламы ${esc(t.imya)}" width="171" height="307">` : ''}</div></div>
  ${filtry()}
  ${sec(chto(), kpi(v))}
  ${sec('Сколько стоила реклама', `<div class="ter"><div class="card"><b>${tg(R.vse)}</b><p>потратили за ${diap()}.${R.prof ? ` Из них ${tg(R.prof)} ушло на ролик, который ведёт в профиль, а не в WhatsApp.` : ''}</p></div>
    <div class="card"><b>${tg(R.cena)}</b><p>стоил один лид. Meta насчитала ${R.n}.</p></div>
    <div class="card"><b>${R.p ? tg(R.vse / R.p) : '0'}</b><p>${R.p ? `обошёлся один покупатель. Реклама принесла ${tg(rek.r)}, это ${rek.r > R.vse ? 'больше' : 'меньше'}, чем потратили.` : 'заказов пришло с этих денег.'}</p></div></div>`, `Расход из кабинета Meta. Тенге по курсу Нацбанка ${String(V.kurs).replace('.', ',')}.`)}
  ${t.bloki.filter(b => b.karty).map(blok).join('')}
  ${zh.length ? `<div id="zhdut"></div>` + sec('Ждут нашего ответа', stroki(zh), 'Последним написал человек, мы не ответили.') : ''}
  ${!mt ? '' : sec('Откуда пришли деньги', `<div class="card">${DN.map(([t, x], i) => `<div class="v w ${i ? '' : 'au'}"><span>${t}<small>${x.n} ${slovo(x.n, 'человек', 'человека', 'человек')}, ${x.p ? 'купили ' + x.p : 'не купил никто'}</small></span><i style="width:${mt ? x.r / mt * 100 : 0}%"></i><b>${tg(x.r)}</b></div>`).join('')}</div>`)}
  ${sec('', put(v))}
  ${t.bloki.filter(b => b.polosy).map(blok).join('')}
  ${b.length && g.length ? sec('Быстрый ответ и разговор', `<div class="g2"><div class="card"><h3>Ответили за 30 минут</h3>${bar('Писали дальше', b.filter(x => x.dalshe).length, b.length, 'au', `<small>/${b.length}</small>`)}</div><div class="card"><h3>Ответили позже</h3>${bar('Писали дальше', g.filter(x => x.dalshe).length, g.length, '', `<small>/${g.length}</small>`)}</div></div>`, 'Только люди с рекламы. Это связь, а не доказанная причина.') : ''}
  ${sec('Последние, кто писал', stroki([...v].reverse().slice(0, 4)) + `<a class="lnk" style="display:inline-block" href="${h(S.tovar + '-lyudi')}">Все люди</a>`)}`;
}
// ---------- люди ----------
const PER = 25;
function spisok() {
  const q = S.q.trim().toLowerCase();
  return vybor().filter(x => (!S.itog || x.itog === S.itog) && (!S.rolik || imya(x) === S.rolik) && (!S.zhdet || x.zhdet) && (!q || [x.chto, x.gorod, x.kto, x.itog, imya(x), IST[x.ist], dm(x.d), x.summa].join(' ').toLowerCase().includes(q))).reverse();
}
function lyudiSpisok() {
  const v = spisok(), n = Math.ceil(v.length / PER); S.p = Math.min(S.p, Math.max(0, n - 1));
  return v.length ? `<p class="sn" style="margin:0 0 12px" role="status">Найдено: ${v.length}</p>${stroki(v.slice(S.p * PER, S.p * PER + PER))}${n > 1 ? `<nav class="str" aria-label="Страницы"><button data-p="${S.p - 1}" ${S.p ? '' : 'disabled'}>Назад</button>${[...Array(n).keys()].map(i => `<button data-p="${i}" ${i === S.p ? 'aria-current="page"' : ''}>${i + 1}</button>`).join('')}<button data-p="${S.p + 1}" ${S.p < n - 1 ? '' : 'disabled'}>Дальше</button></nav>` : ''}` : `<div class="card"><p>Никого не нашлось. Убери часть фильтров.</p></div>`;
}
function lyudi() {
  const a = vybor(), uniq = f => [...new Set(a.map(f).filter(Boolean))].sort(), zh = a.filter(x => x.zhdet).length;
  const o = (k, t, w) => `<select data-f="${k}" id="f-${k}" aria-label="${t}"><option value="">${t}</option>${w.map(y => `<option ${S[k] === y ? 'selected' : ''}>${esc(y)}</option>`).join('')}</select>`;
  return `${filtry()}<section class="sec"><div class="in"><h1 style="font-size:clamp(28px,3.6vw,40px)">Кто писал: ${esc(imT())}</h1>
    <div class="fil"><input type="search" id="q" placeholder="Товар, итог, сумма" aria-label="Поиск по людям" value="${esc(S.q)}">${o('rolik', 'Любая реклама', uniq(imya))}${o('itog', 'Любой итог', uniq(x => x.itog))}</div>
    ${zh ? `<div class="chips" style="margin:-4px 0 16px"><button data-zh aria-pressed="${S.zhdet}">Ждут нашего ответа<i>${zh}</i></button></div>` : ''}
    <div id="sp">${lyudiSpisok()}</div><p class="sn">Нажми на строку, откроется ход разговора. Имён, номеров и городов здесь нет.</p></div></section>`;
}
// ---------- реклама ----------
const tn = u => u * V.kurs, dol = u => '$' + u.toFixed(2).replace('.', ',');
const cl = m => m && m.n ? tg(tn(m.usd) / m.n) : '–';
function schet(a, x) {
  const m = a.meta; if (!m) return '';
  return `<div class="adr"><b>${tg(tn(m.usd))}</b><span>потратили ${m.dni}, ${dol(m.usd)}</span><dl>${(m.vizity ? [['Зашли в профиль', num(m.vizity)], ['Один заход', tg(tn(m.usd) / m.vizity)]]
    : [['Лидов по Meta', num(m.n)], ['Цена лида', cl(m)], ['Покупатель обошёлся', x.p ? tg(tn(m.usd) / x.p) : 'нет покупок']]).map(([t, z]) => `<dt>${t}</dt><dd>${z}</dd>`).join('')}</dl></div>`;
}
function rashod(t) {
  const A = V.reklama.filter(a => a.tovar === t && a.meta), W = A.filter(a => a.meta.n != null), vse = tn(sum(A, a => a.meta.usd)), wa = tn(sum(W, a => a.meta.usd)), n = sum(W, a => a.meta.n), m = metr(L.filter(x => x.tovar === t && izRek(x)));
  return { vse, wa, prof: vse - wa, n, cena: wa / n, ...{ p: m.p, r: m.r } };
}
const svoi = a => L.filter(x => x.tovar === a.tovar && !x.znal && x.ist === 'reklama' && x.post === a.k);
function reklama() {
  const A = V.reklama.filter(a => a.tovar === S.tovar).map(a => [a, metr(svoi(a)), L.filter(x => x.post === a.k && x.znal).length]).sort((a, b) => b[1].n - a[1].n);
  return `<section class="sec"><div class="in"><h1 style="font-size:clamp(28px,3.6vw,40px)">Реклама: ${esc(imT())}</h1>
    <p style="margin-top:12px">Расход за ${diap()}, из кабинета Meta. Тенге по курсу Нацбанка ${String(V.kurs).replace('.', ',')}.</p>
    ${A.filter(([, x]) => x.n).map(([a, x, zn]) => `<article class="ad" data-ad="${esc(a.k)}">${a.img ? `<img src="${a.img}" alt="Кадр рекламы «${esc(a.imya)}»">` : '<div class="net">ролик</div>'}<div><h3>${esc(a.imya)}</h3>
      <p>${a.tekst ? `«${esc(a.tekst)}»${a.ru ? `<br>${esc(a.ru)}` : ''}<br>` : ''}Заявки видны ${a.s === a.po ? a.s : `с ${a.s} по ${a.po}`}</p>
      <div class="adn"><div><b>${x.n}</b><span>новых</span></div><div><b>${x.d}</b><span>писали дальше</span></div><div><b>${x.p}</b><span>купили</span></div><div><b>${x.r ? tg(x.r) : '0'}</b><span>принесла</span></div>${zn ? `<div><b>${zn}</b><span>писали и раньше</span></div>` : ''}</div>
      ${x.n ? `<button class="lnk" data-rolik="${esc(a.imya)}">Показать этих людей</button>` : ''}</div>
      ${schet(a, x)}</article>`).join('')}
    ${A.filter(([, x]) => !x.n).map(([a]) => `<div class="card" style="margin-top:14px"><h3>${esc(a.imya)}</h3><p style="margin-top:6px">${esc(a.prim)}.${a.meta ? ` Потратили ${tg(tn(a.meta.usd))}${a.meta.vizity ? `, в профиль зашли ${num(a.meta.vizity)} ${slovo(a.meta.vizity, 'раз', 'раза', 'раз')}` : ''}.` : ''}</p></div>`).join('')}
    <p class="sn">Выручка здесь только с первых заказов новых людей.</p></div></section>`;
}
// ---------- откуда цифры ----------
function cifry() {
  return `<section class="sec"><div class="in"><h1 style="font-size:clamp(28px,3.6vw,40px)">Откуда цифры</h1><div class="card txt" style="margin-top:20px">
    <h3>Когда снято</h3><p>${SNYATO}. Цифры настоящие, из WhatsApp и кабинета Meta. Сами не обновляются.</p>
    <h3>Как связаны человек и реклама</h3><p>Когда человек жмёт на рекламу с кнопкой WhatsApp, в первое сообщение попадает метка объявления. По ней видно, какой ролик его привёл.</p>
    <h3>Купил</h3><p>Прислал чек или написал, что оплатил, а мы подтвердили заказ. Суммы из переписки, с Kaspi не сверены.</p>
    <h3>Ждали ответа</h3><p>До первого живого сообщения. Автоответ не считается.</p>
    <h3>Цена лида</h3><p>Расход из кабинета Meta делим на число переписок оттуда же. Meta считает и тех, кто писал раньше, поэтому у неё их больше, чем новых людей в чатах.</p>
    <h3>Чего здесь нет</h3><p>Прибыли: для неё нужна закупочная цена. Имён, номеров и городов: их убрали.</p></div></div></section>`;
}
// ---------- карточка человека ----------
let otkuda = null;
function karta(id) {
  const x = L.find(y => y.id === id); if (!x) return; otkuda = document.activeElement;
  const d = $('#drawer'), r = (t, z) => z ? `<dt>${t}</dt><dd>${z}</dd>` : '';
  d.innerHTML = `<button class="x" aria-label="Закрыть" data-x>✕</button><h2>${dm(x.d)}</h2><dl>
    ${r('Откуда', esc(imya(x) || IST[x.ist]))}
    ${r('Кто', esc(kto(x)) || 'не сказал')}${r('Раньше писал', x.znal ? 'да' : '')}${r('Спросил', esc(x.chto))}${r('Ждал ответа', vr(x.zhdal))}${r('Отправили', esc(x.otpravili.join(', ')))}${r('Итог', x.zhdet ? 'Ждёт нашего ответа' : esc(x.itog))}${r('Сумма', x.summa ? tg(x.summa) : '')}${r('Последнее', x.posl)}</dl>
    <ul class="put">${x.put.map(([t, k, s]) => `<li class="${k === 'm' ? 'm' : ''}"><time>${esc(t)}</time><div>${k ? `<small>${k === 'm' ? 'мы' : 'человек'}</small>` : ''}${esc(s)}</div></li>`).join('')}</ul>`;
  d.hidden = false; const z = document.createElement('button'); z.className = 'zat'; z.dataset.x = ''; z.tabIndex = -1; z.setAttribute('aria-label', 'Закрыть'); document.body.append(z); document.body.style.overflow = 'hidden'; d.scrollTop = 0; $('.x', d).focus();
}
function zakryt() { if ($('#drawer').hidden) return; $('#drawer').hidden = true; $('.zat')?.remove(); document.body.style.overflow = ''; otkuda?.isConnected && otkuda.focus(); }
function tost(t) { $('.toast')?.remove(); const e = document.createElement('div'); e.className = 'toast'; e.setAttribute('role', 'status'); e.textContent = t; document.body.append(e); setTimeout(() => e.remove(), 2200); }

// ---------- запуск и события ----------
function period(k) { S.per = k; S.p = 0; const m = { vse: [nach(), MAX], 7: [den(MAX, -6), MAX] }[k] || [k, k]; [S.ot, S.po] = m; }
function risuj() {
  shapka(); const R = { '': svodka, lyudi, reklama, cifry };
  $('#page').innerHTML = (R[S.razdel] || R[''])();
  $('#niz').innerHTML = `<p>${SNYATO}.</p><p>Устройство взято из открытого проекта <a href="https://github.com/ljkhgjvchf/own-your-data-marketing-dashboard" target="_blank" rel="noopener">own-your-data-marketing-dashboard</a>, лицензия MIT.</p>`;
}
function put_(sel) { const y = scrollY; risuj(); scrollTo(0, y); sel && $(sel)?.focus({ preventScroll: true }); }
const adres = () => { const a = location.hash.slice(1), i = a.indexOf('/'); return i < 0 ? [a, ''] : [a.slice(0, i), a.slice(i + 1)]; };
function marshrut() {
  if (adres()[0] !== K) return location.reload();
  const [t, r = ''] = adres()[1].split('-'), pr = S.tovar;
  if (t === 'cifry') { S.razdel = 'cifry'; S.tovar ||= V.tovary[0].k; } else { S.tovar = V.tovary.some(y => y.k === t) ? t : V.tovary[0].k; S.razdel = ['lyudi', 'reklama'].includes(r) ? r : ''; }
  if (pr !== S.tovar) { Object.assign(S, { ist: '', itog: '', rolik: '', q: '', zhdet: false, p: 0 }); period('vse'); }
  zakryt(); risuj(); scrollTo(0, 0);
}
addEventListener('hashchange', marshrut);
addEventListener('keydown', e => { if (e.key === 'Escape') zakryt(); if (e.key === 'Tab' && !$('#drawer').hidden) { const f = $$('a,button', $('#drawer')), a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } });
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if ('x' in d) return zakryt();
  if (d.id) return karta(+d.id);
  if (d.per) { period(d.per); return put_(`[data-per="${d.per}"]`); }
  if (d.den) { period(S.per === d.den ? 'vse' : d.den); return put_(`[data-den="${d.den}"]`); }
  if (d.ist !== undefined) { S.ist = d.ist; S.p = 0; return put_(`[data-ist="${d.ist}"]`); }
  if (d.k) return $('#' + d.k)?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  if ('zh' in d) { S.zhdet = !S.zhdet; S.p = 0; return put_('[data-zh]'); }
  if (d.p !== undefined) { S.p = +d.p; $('#sp').innerHTML = lyudiSpisok(); $('#sp').scrollIntoView({ block: 'start' }); return; }
  if (d.rolik) { Object.assign(S, { rolik: d.rolik, itog: '', q: '', zhdet: false, ist: '', p: 0 }); period('vse'); location.hash = h(S.tovar + '-lyudi'); return; }

});
document.addEventListener('change', e => { const t = e.target; if (t.id === 'met') { S.met = t.value; put_('#met'); } else if (t.dataset.f) { S[t.dataset.f] = t.value; S.p = 0; $('#sp').innerHTML = lyudiSpisok(); } });
document.addEventListener('input', e => { const t = e.target; if (t.id === 'q') { S.q = t.value; S.p = 0; $('#sp').innerHTML = lyudiSpisok(); } });
const b64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function otkryt(k) {
  const b = new Uint8Array(await fetch('data/dannye.bin', { cache: 'no-cache' }).then(r => { if (!r.ok) throw Error('data ' + r.status); return r.arrayBuffer(); }));
  const key = await crypto.subtle.importKey('raw', b64(k), 'AES-GCM', false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12))));
}
(async () => {
  K = adres()[0];
  if (!/^[\w-]{43}$/.test(K)) return $('#page').innerHTML = '<div class="in pusto"><h1>Нужна полная ссылка</h1><p>Цифры открываются только по ней. Попроси её у того, кто прислал.</p></div>';
  try {
    V = await otkryt(K); L = V.lyudi; IST = { ...IST, ...V.ist }; MIN = L.reduce((m, x) => x.d < m ? x.d : m, L[0].d); MAX = V.snyato; SNYATO = `Снято ${dd(MAX)}`;
    marshrut();
  } catch (e) { $('#page').innerHTML = '<div class="in pusto"><h1>Не открылось</h1><p>Проверь, что ссылка скопирована целиком, и обнови страницу.</p></div>'; console.error(e); }
})();
}
