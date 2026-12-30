"""Делает выдуманные данные для примера: data/lyudi.json и data/svod.json.
Запуск: python3 primer.py . Настоящих людей здесь нет, всё берётся из генератора случайных чисел."""
import json, os, random, datetime as dt
random.seed(11)
HERE = os.path.dirname(os.path.abspath(__file__)); START = dt.date(2026, 11, 16); DNEY = 14
TOVARY = [dict(k='brend', imya='Свой бренд'), dict(k='opt', imya='Опт')]
REKLAMA = [  # k, товар, название, текст, доля заявок, расход $, доля купивших
    ('r1', 'brend', 'Стенд в магазине', 'У вас магазин? Поставьте наш стенд', 30, 96.4, .16),
    ('r2', 'brend', 'Распаковка набора', 'Что внутри набора', 14, 58.2, .0),
    ('r3', 'opt', 'Обзор склада', 'Весь товар на складе, цены в WhatsApp', 46, 61.7, .07),
    ('r4', 'opt', 'Товар с ценой', 'Цена сразу на экране', 27, 40.3, .08),
    ('r5', 'opt', 'Обзор магазина', 'Заходите посмотреть', 12, 33.9, .0)]
GORODA = ['Город А', 'Город Б', 'Город В', 'Город Г', '', '']
KTO = ['магазин', 'салон', 'на продажу', 'себе', '', '', '']
VOPROS = {'brend': ['условия для магазина', 'сколько стоит стенд', 'прайс', 'есть ли набор', ''], 'opt': ['прайс', 'минимальный заказ', 'кремы и маски', 'доставка в другой город', 'есть ли в наличии', '']}
L = []
def chelovek(tovar, ist, post, rolik, dolya):
    d = START + dt.timedelta(days=random.randrange(DNEY)); m = random.choice([*range(9 * 60, 21 * 60, 7), *range(21 * 60, 24 * 60, 23)])
    zhdal = random.choice([0, 1, 3, 6, 12, 18, 25, 28, 47, 95, 160, 320, 610]); net = random.random() < .06
    dalshe = not net and random.random() < (.68 if zhdal <= 30 else .28)
    kupil = dalshe and random.random() < dolya * 2; schet = kupil or (dalshe and random.random() < .2)
    zhdet = net or (dalshe and not kupil and random.random() < .08); summa = random.randrange(38, 260) * 1000 + random.randrange(0, 10) * 100 if kupil else 0
    chto = random.choice(VOPROS[tovar]); t0 = dt.datetime.combine(d, dt.time()) + dt.timedelta(minutes=m); put = []
    def shag(posle, k, s): put.append([(t0 + dt.timedelta(minutes=posle)).strftime('%d.%m %H:%M'), k, s])
    shag(0, 'k', 'Спросил: ' + chto if chto else 'Нажал на рекламу и отправил готовую фразу' if ist == 'reklama' else 'Написал «здравствуйте»')
    if not net: shag(zhdal, 'm', 'Ответили и отправили каталог')
    if dalshe: shag(zhdal + 9, 'k', 'Спросил про цену и доставку')
    if schet: shag(zhdal + 30, 'm', 'Посчитали заказ')
    if kupil: shag(zhdal + 95, 'k', 'Прислал чек')
    kod = 'oplata' if kupil else 'net_otveta' if net else 'zamolchal' if dalshe else 'tishina'
    L.append(dict(tovar=tovar, d=d.isoformat(), t=t0.strftime('%H:%M'), ist=ist, post=post, rolik=rolik, kto=random.choice(KTO), gorod=random.choice(GORODA), chto=chto,
        zhdal=None if net else zhdal, dalshe=dalshe, otpravili=[] if net else ['каталог'], schet=schet, kod=kod,
        itog={'oplata': 'Оплатил', 'net_otveta': 'Мы не ответили', 'zamolchal': 'Поговорил и замолчал', 'tishina': 'Не написал после нашего ответа'}[kod],
        summa=summa, znal='', zhdet=zhdet, posl=put[-1][0], put=put))
svod = []
for k, t, imya, tekst, n, usd, dolya in REKLAMA:
    for _ in range(n): chelovek(t, 'reklama', k, imya, dolya)
    dni = sorted(x['d'] for x in L if x['post'] == k); f = lambda s: s[8:] + '.' + s[5:7]
    svod.append(dict(k=k, tovar=t, imya=imya, tekst=tekst, ru='', s=f(dni[0]), po=f(dni[-1]), img='', meta=dict(usd=usd, n=n + random.randrange(0, 6), dni='за две недели')))
for t, ist, n, dolya in [('brend', 'sajt', 6, .2), ('brend', 'neizv', 9, .12), ('opt', 'efir', 13, .35), ('opt', 'neizv', 21, .15)]:
    for _ in range(n): chelovek(t, ist, '', '', dolya)
L.sort(key=lambda x: (x['d'], x['t']))
for i, x in enumerate(L): x['id'] = i
os.makedirs(HERE + '/data', exist_ok=True)
json.dump(dict(snyato=(START + dt.timedelta(days=DNEY - 1)).isoformat() + ' 20:00', lyudi=L), open(HERE + '/data/lyudi.json', 'w'), ensure_ascii=False, indent=1)
json.dump(dict(kurs=450, tovary=TOVARY, reklama=svod), open(HERE + '/data/svod.json', 'w'), ensure_ascii=False, indent=1)
print(len(L), 'выдуманных человек, купили', sum(x['kod'] == 'oplata' for x in L))
