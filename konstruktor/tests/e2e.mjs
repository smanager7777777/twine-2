// Проверка программы «Конструктор СИГНАЛЫ» целиком (Electron): открыть, выбрать, править на месте, добавить,
// переставить, отменить, попробовать, сохранить; чужая правка файла; папка копий.
// Запуск: node konstruktor/tools/build.mjs && LC_ALL=C.UTF-8 xvfb-run -a -s "-screen 0 1920x1080x24" node konstruktor/tests/e2e.mjs [playwright]
//   APP=<программа> — проверить упакованную; SHOT=<папка> — снимки. История — «Тест терминала» и несколько нейтральных экранов: текстов игры здесь нет.
import {createRequire} from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';

const require = createRequire(path.resolve('package.json'));
const {_electron: electron} = require(process.argv[2] || 'playwright');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'konstruktor-e2e-'));
// Windows (сборка GitHub): настройки и «Документы» — настоящие папки пользователя, на чистой машине.
const windows = process.platform === 'win32';
const conf = windows ? path.join(process.env.APPDATA, 'Конструктор СИГНАЛЫ') : path.join(home, '.config', 'Конструктор СИГНАЛЫ');
const copies = path.join(windows ? path.join(os.homedir(), 'Documents') : path.join(home, 'Documents'), 'Конструктор СИГНАЛЫ', 'Копии', 'Проба');
const file = path.join(home, 'Проба.twee');
const results = [];
const check = (name, ok, extra = '') => {
	results.push(!!ok);
	console.log(`${ok ? 'OK  ' : 'FAIL'} ${name} ${ok ? '' : String(extra).slice(0, 1200)}`);
};
const picture = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAADCAIAAAA7ljmRAAAAD0lEQVR4nGNgWGCDQDg5AMZvClGIbHSxAAAAAElFTkSuQmCC';
const screens = `

:: Шлюз {"position":"100,3000","size":"100,100"}
<div class="t-head">ШЛЮЗ</div><div class="t-box"><<if $kkDoor is 1>>ОТКРЫТО<<else>>''ЗАКРЫТО''

Нажимайте по порядку.

<<sg-order ok "Дальше." bad "Сначала.">>
<<sg-order-row "Третья" 3>>
<<sg-order-row "Первая" 1>>
<<sg-order-row "Вторая" 2>>
<<sg-order-done>><<set $kkDoor to 1>><<sg-net event "door-open">><<goto "Шлюз">>
<</sg-order>><</if>></div>

[[Дальше|Коридор]]
<<link "Сигнал">><<sg-net event "beep">><</link>>


:: Коридор [t-black] {"position":"200,3000","size":"100,100"}
Простой текст коридора.

<<for _i to 0; _i lt 2; _i++>>код<</for>>


:: Е: дверь [sg-event] {"position":"300,3000","size":"100,100"}
<<sg-event setup.phone("event", "from-phone") gt 0>>
<<sg-event-do>><<set $kkDoor to 1>><</sg-event-do>>
<<goto "Коридор">>


:: Пост {"position":"400,3000","size":"100,100"}
Услышано: <span class="sg-value"><<= setup.marked("Звонки")>></span>
<<link "Как будто звонят">><<sg-got "bell" send>><</link>>


:: Е: звонок [sg-event] {"position":"500,3000","size":"100,100"}
<<sg-event stay setup.phone("event", "bell") gt 0>>
<<sg-event-do>><<sg-mark "Звонки" "первый">><<sg-net event "heard" once>><</sg-event-do>>


:: Почта {"position":"600,3000","size":"100,100"}
<<if setup.messages() gt 0>>Есть новое.<<else>>Тихо.<</if>>
<<sg-messages head "НОВЫЕ" hint "Нажмите на номер." none "Пусто." whom "КОМУ: ">>
<<sg-message "1-А" to "Второй" code "0042" on "msg-1" off "read-1">>
<</sg-messages>>


:: Насосная {"position":"700,3000","size":"100,100"}
Сломано: <<sg-nth var "$kkPump">>
<<sg-nth-row "НАСОС">>
<<sg-nth-row "ШЛЮЗ">>
<</sg-nth>>


:: Связь {"position":"800,3000","size":"100,100"}
<div class="t-box"><<sg-inbox none "Пусто.">>
<<sg-inbox-row "Первая запись" after "in-1" record "нет такой">>
<</sg-inbox>></div>
<<if setup.trip("tr-x") is "wait">>Собираются: <span class="sg-value"><<= setup.tripReady("tr-x")>> из 8</span><<else>>Все дома.<</if>>


:: Е: сбор [sg-event] {"position":"900,3000","size":"100,100"}
<<sg-event setup.trip("tr-x") is "wait">>
<<sg-event-do>><<sg-sheet "k-x">><<sg-net final after vote>><</sg-event-do>>
<<goto "Связь">>


:: Стенд {"position":"850,3000","size":"100,100"}
<div class="t-head">СТЕНД</div><<sg-image "${picture}" width 300 place center>>
Подпись под картинкой.
<<sg-image "${picture}" width 120 place screen corner br x 40 y 60>>
<div class="t-box"><<timed 1s t8n>>Первая<<next 2s>>Вторая<<next 3s>><<goto "Пост">><</timed>></div>
<<link "Окно">><<sg-open "Справка">><div class='t-mid'>Слова ''окна''</div><</sg-open>><</link>>


:: Помпа {"position":"950,3000","size":"100,100"}
<div class="t-head">НАСОС</div>Вентиль закрыт.

<<link "Прорыв">><<sg-net event "breach">><</link>>
<<link "Код вентиля">><<run setup.signaly.qrShow("4711", "ВЕНТИЛЬ", 30)>><</link>>


:: Вода {"position":"960,3000","size":"100,100"}
Вода пошла.


:: Е: вентиль [sg-event] {"position":"970,3000","size":"100,100"}
<<sg-event passage() is "Помпа" and setup.phone("event", "valve-open") gt 0>>
<<goto "Вода">>


:: Главы [sg-chapters] {"position":"0,3000","size":"100,100"}
/* Главы и порядок экранов — меняются в программе «Конструктор СИГНАЛЫ» */
# Проба
Шлюз
Коридор
Е: дверь
Пост
Е: звонок
Почта
Насосная
Связь
Е: сбор
Стенд
Помпа
Вода
Е: вентиль
`;
/** КН-06: код на телефоне, на который ждёт терминал. */
const valve = '<<sg-entry "4711" "Вентиль" where phone>>\n<<sg-phone>>{"id":"kValve","answer":"Вентиль повёрнут","qrName":"Вентиль","actions":[{"type":"event","name":"valve-open"}]}\n<</sg-entry>>\n';
const source = fs.readFileSync('signaly/tests/test-terminal/test-terminal.twee', 'utf8').replace(/\r\n/g, '\n').replace(/\s*$/, '\n').replace('<<sg-entry "BADGE-A"', `${valve}<<sg-entry "BADGE-A"`) + screens;

fs.mkdirSync(conf, {recursive: true});
fs.mkdirSync(path.join(home, 'Documents'), {recursive: true});
fs.mkdirSync(path.join(home, '.config'), {recursive: true});
fs.writeFileSync(path.join(home, '.config', 'user-dirs.dirs'), 'XDG_DOCUMENTS_DIR="$HOME/Documents"\n');
fs.writeFileSync(file, source);
fs.writeFileSync(path.join(conf, 'recent.json'), JSON.stringify([file]));

const launch = () =>
	electron.launch({
		// APP — готовая программа после упаковки; без него — сборка из konstruktor/build.
		args: process.env.APP ? (windows ? [] : ['--no-sandbox']) : ['--no-sandbox', 'konstruktor/build/app/konstruktor/electron/main.js'],
		env: {...process.env, HOME: home, LC_ALL: 'C.UTF-8', XDG_CONFIG_HOME: path.join(home, '.config')},
		executablePath: process.env.APP || require('electron')
	});
const app = await launch();
const win = await app.firstWindow();
const errors = [];

const watch = page => page.on('pageerror', e => errors.push(String(e.stack)));

watch(win);
win.setDefaultTimeout(20000);
await win.setViewportSize({height: 980, width: 1900});

const read = () => fs.readFileSync(file, 'utf8');
const passage = name => read().split(/^:: /m).find(p => p.startsWith(`${name} `)) ?? '';
const saved = async test => {
	for (let i = 0; i < 100; i++) {
		if (test()) {
			return true;
		}
		await win.waitForTimeout(100);
	}
	return false;
};
const live = win.frameLocator('iframe[title="Экран терминала"]').locator('.passage');
const tree = name => win.locator('.kk-tree-row', {hasText: name});
const props = win.getByTestId('properties');
const shot = async name => process.env.SHOT && win.screenshot({path: path.join(process.env.SHOT, `${name}.png`)});
const wait = ms => win.waitForTimeout(ms);

/* ----- Открыть ----- */
// Первый запуск на холодной машине — до минуты.
await win.click('.kk-recent', {timeout: 90000}).catch(async e => {
	console.log('окно начала:', JSON.stringify((await win.locator('body').innerText()).slice(0, 600)), errors.join('\n'), fs.readFileSync(path.join(conf, 'recent.json'), 'utf8'));
	throw e;
});
await live.locator('.sg-order').waitFor();
check('история открыта: главы слева, первый экран — в центре', (await win.locator('.kk-chapter-name').first().innerText()).startsWith('Проба') && (await win.locator('.kk-title h1').innerText()) === 'Шлюз');
await wait(1500);
check('открыли и ничего не меняли — файл тот же до буквы', read() === source);
check('копия файла — в папке «Копии»', fs.readdirSync(copies).length === 1);
check('счётчик «кодом» у экрана со вставкой', (await win.locator('.kk-screen', {hasText: 'Коридор'}).locator('.kk-code-dot').innerText()) === '1');
await shot('1-открыто');

/* ----- Выбрать щелчком, поправить на месте ----- */
await live.locator('.t-head').click();
await wait(300);
check('щелчок по экрану выбирает деталь', (await win.locator('.kk-crumbs [aria-current="true"]').innerText()).includes('Заголовок'), await win.locator('.kk-crumbs').innerText());
await live.locator('.t-head .kk').dblclick();
await win.keyboard.type('ШЛЮЗ НОМЕР ДВА');
await live.locator('.t-box').first().click({position: {x: 5, y: 5}});
await win.keyboard.press('Escape');
check('правка текста на месте — в файле', await saved(() => passage('Шлюз').includes('<div class="t-head">ШЛЮЗ НОМЕР ДВА</div>')), passage('Шлюз'));
check('остальной файл не тронут', read().replace('ШЛЮЗ НОМЕР ДВА', 'ШЛЮЗ') === source);
await wait(300);
await live.locator('a', {hasText: 'Дальше'}).last().dblclick();
await win.keyboard.type('Вперёд');
await win.keyboard.press('Enter');
check('надпись кнопки — на месте', await saved(() => passage('Шлюз').includes('[[Вперёд|Коридор]]')), passage('Шлюз'));

/* ----- «Замок по порядку»: четвёртая кнопка и другой порядок ----- */
await tree('Замок по порядку').click();
await props.getByText('Добавить кнопку').click();
await props.getByLabel('Надпись').nth(3).fill('Четвёртая');
check('четвёртая кнопка видна на экране', await live.locator('.sg-order a', {hasText: 'Четвёртая'}).isVisible());
await props.getByLabel('Нажимать').nth(3).selectOption('1');
check('новый порядок — фразой', (await win.getByTestId('order-line').innerText()).includes('Четвёртая → Вторая → Третья → Первая'), await win.getByTestId('order-line').innerText());
check('порядок — в файле', await saved(() => passage('Шлюз').includes('<<sg-order-row "Четвёртая" 1>>') && passage('Шлюз').includes('<<sg-order-row "Первая" 4>>')), passage('Шлюз'));
await shot('2-замок');

/* ----- Попробовать ----- */
await win.locator('.kk-tools .kk-main').click();

const game = win.frameLocator('iframe[title="Проба терминала"]').locator('.passage');

await game.locator('.sg-order a').first().waitFor();
await wait(400);
await game.locator('.sg-order a', {hasText: 'Третья'}).click();
check('проба: ошибка — «сначала»', (await game.locator('.sg-order-note').innerText()) === 'Сначала.');
for (const name of ['Четвёртая', 'Вторая', 'Третья']) {
	await game.locator('.sg-order a', {hasText: name}).click();
}
check('проба: верно — «дальше»', (await game.locator('.sg-order-note').innerText()) === 'Дальше.');
await game.locator('.sg-order a', {hasText: 'Первая'}).click();
await game.getByText('ОТКРЫТО').waitFor();
check('проба: замок открылся, событие ушло телефонам', (await win.locator('.kk-log').innerText()).includes('door-open'), await win.locator('.kk-log').innerText());
await win.getByLabel('Событие с телефона').fill('from-phone');
await win.getByText('Прислать', {exact: true}).click();
await game.getByText('Простой текст коридора.').waitFor();
check('проба: событие с телефона открыло экран', true);
await shot('3-проба');
await win.getByText('Вернуться к правке').click();
check('проба файла не меняет', !read().includes('Проба конструктора'));

/* ----- Конструктор-06: рядом с терминалом — настоящий телефон ----- */
const phone = win.frameLocator('iframe[title="Проба телефона"]');
const journal = win.locator('.kk-log');
const memory = () => win.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
const before = {file: read(), memory: await memory()};

await win.locator('.kk-screen', {hasText: 'Помпа'}).click();
await win.getByRole('button', {name: '▶ Попробовать экран'}).click();
await phone.locator('#bar-net.up').waitFor();
await phone.locator('#scr-main.on').waitFor();
await game.getByText('Вентиль закрыт.').waitFor();
check('проба: телефон вошёл сам и на связи', true);
check('проба: видно, чего экран ждёт с телефона и чем это присылают', /Ждёт с телефона[^]*Вентиль[^]*Отсканировать «Вентиль»/.test(await win.locator('.kk-try-waits').innerText()), await win.locator('.kk-try-waits').innerText());
await win.getByLabel('Чей телефон').selectOption({label: '2 · Медик Тест'});
await phone.locator('#bar-name', {hasText: 'Медик Тест'}).waitFor();
await phone.locator('#bar-net.up').waitFor();
check('проба: телефон другого персонажа, терминал остался на месте', await game.getByText('Вентиль закрыт.').isVisible());
await wait(500);
await game.getByText('Прорыв').click();
check('нажали на терминале — телефон ответил', await phone.locator('#dlg.on', {hasText: 'Пробой корпуса!'}).waitFor().then(() => true, () => false), await journal.innerText());
check('журнал: событие терминала и ответ правил', /Терминал → правилам телефонов: событие «breach»/.test(await journal.innerText()) && /Правила → всем: уведомление «ПРОБОЙ»/.test(await journal.innerText()), await journal.innerText());
await shot('3а-телефон');
await phone.locator('#dlg.on .dlg-btns .btn').last().click();
await phone.locator('#dlg:not(.on)').waitFor({state: 'attached'});
// Камера телефона видит QR-код, который сейчас на терминале.
await phone.locator('body').evaluate(() => document.getElementById('code-scan').click());
await phone.locator('.scanning').waitFor();
await game.getByText('Код вентиля').click();
check('отсканировали на телефоне — терминал ответил', await game.getByText('Вода пошла.').waitFor().then(() => true, () => false), await journal.innerText());
await journal.getByText('открыт экран «Вода»').waitFor();
check('журнал: код и событие с телефона, экран терминала', /Телефон → терминалу: введён код «Вентиль»/.test(await journal.innerText()) && /Телефон → терминалу: событие «valve-open»/.test(await journal.innerText()) && /открыт экран «Вода»/.test(await journal.innerText()), await journal.innerText());
await shot('3б-скан');
await win.getByText('Сначала', {exact: true}).click();
await game.getByText('Вентиль закрыт.').waitFor();
await phone.locator('#bar-name', {hasText: 'Медик Тест'}).waitFor();
await phone.locator('#bar-net.up').waitFor();
await wait(500);
await win.getByRole('button', {name: 'Отсканировать «Вентиль»'}).click();
check('то же — кнопкой из списка «Ждёт с телефона»', await game.getByText('Вода пошла.').waitFor().then(() => true, () => false), await journal.innerText());
await win.getByLabel('Глава пробы').selectOption({label: 'Глава 2'});
await phone.locator('#bar-chap', {hasText: 'Глава 2'}).waitFor();
check('проба: другая глава — на телефоне и на терминале', await win.locator('iframe[title="Проба терминала"]').evaluate(async f => {
	for (let i = 0; i < 60; i++) {
		if (f.contentWindow.SgTermNet?.on && f.contentWindow.SgTermNet.state.chapter?.n === 2) {
			return true;
		}
		await new Promise(done => setTimeout(done, 100));
	}
	return false;
}));
await win.getByLabel('Чей телефон').selectOption('master');
check('проба: вместо телефона — пульт мастера', await phone.locator('#console.on').waitFor().then(() => true, () => false));
await win.getByText('Вернуться к правке').click();
const events = win.locator('.kk-events .kk-chapter-name').first();

await events.click();
await win.locator('.kk-screen', {hasText: 'Е: вентиль'}).click();
await win.getByRole('button', {name: '▶ Попробовать событие'}).click();
await game.getByText('Вентиль закрыт.').waitFor();
check('проба события: сначала экран, где его ждут, потом оно случилось', await game.getByText('Вода пошла.').waitFor().then(() => true, () => false), await journal.innerText());
await win.getByText('Вернуться к правке').click();
await events.click();
check('проба не тронула ни файл, ни память программы', read() === before.file && (await memory()) === before.memory);
check('память телефонов проб убрана', await win.evaluate(async () => {
	for (let i = 0; i < 80; i++) {
		if (!(await indexedDB.databases()).some(d => /-kk\d/.test(d.name))) {
			return true;
		}
		await new Promise(done => setTimeout(done, 100));
	}
	return false;
}));
await win.locator('.kk-screen', {hasText: 'Шлюз'}).first().click();
await live.locator('.sg-order').waitFor();

/* ----- Каталог, перестановка, отмена ----- */
await win.locator('.kk-crumbs button').first().click();
await win.getByText('Добавить деталь').click();
await win.getByLabel('Найти деталь').fill('замок');
check('каталог ищет', (await win.locator('.kk-card').count()) === 1);
await win.getByLabel('Найти деталь').fill('поле для кода');
await win.locator('.kk-card').first().click();
await live.locator('input').first().waitFor();
check('деталь из каталога — на экране и в файле', await saved(() => passage('Шлюз').includes('<<sg-code')), passage('Шлюз'));
await win.locator('.kk-tools').getByText('Убрать').click();
check('убрали', await saved(() => !passage('Шлюз').includes('<<sg-code')), passage('Шлюз'));
await win.getByLabel('Отменить').click();
check('отменили — вернулось', await saved(() => passage('Шлюз').includes('<<sg-code')));
await win.getByLabel('Вернуть').click();
check('вернули — убрано', await saved(() => !passage('Шлюз').includes('<<sg-code')));

await tree('Кнопка').filter({hasText: 'Сигнал'}).click();
await wait(300);

const handle = await win.locator('.kk-handle').boundingBox();
const frame = await win.locator('iframe[title="Экран терминала"]').boundingBox();
const target = await live.locator('.t-head').boundingBox();

await win.mouse.move(handle.x + 10, handle.y + 10);
await win.mouse.down();
await win.mouse.move(target.x + 20, target.y + 30, {steps: 5});
await win.mouse.move(target.x + 20, target.y + 2, {steps: 5});
check('при перетаскивании видно, куда встанет', await win.locator('.kk-drop').isVisible(), JSON.stringify({frame, target}));
await win.mouse.up();
check('перетащили кнопку наверх', await saved(() => passage('Шлюз').indexOf('<<link "Сигнал">>') < passage('Шлюз').indexOf('ШЛЮЗ НОМЕР ДВА')), passage('Шлюз'));

/* ----- Условие и событие ----- */
await tree('Показывать по условию').click();
check('условие — фразой', (await props.locator('.kk-phrase').first().innerText()).includes('= 1'), await props.locator('.kk-phrase').first().innerText());
await props.getByText('Показать на экране').first().click();
check('другая ветка видна на экране', await live.getByText('ОТКРЫТО').isVisible());
await props.getByLabel('Что проверить').first().selectOption('event');
await props.getByLabel('Событие').first().fill('alarm-go');
check('условие выбрано из списков', await saved(() => passage('Шлюз').includes('<<if setup.phone("event", "alarm-go") gt 0>>')), passage('Шлюз'));

await win.locator('.kk-events .kk-chapter-name').first().click();
await win.locator('.kk-screen', {hasText: 'Е: дверь'}).click();

const board = win.getByTestId('event-board');

check('событие — фразой «когда → что → кому»', /Когда пришло событие «from-phone» → \$?.*→ терминал → открыть экран «Коридор»/.test(await board.locator('.kk-event-phrase').innerText()), await board.locator('.kk-event-phrase').innerText());
await board.getByLabel('Добавить сюда действие').selectOption('goto');
await board.getByLabel('На какой экран').selectOption('Шлюз');
check('действие добавлено', await saved(() => passage('Е: дверь').includes('<<goto "Шлюз">>')), passage('Е: дверь'));
await shot('4-событие');

/* ----- Детали Конструктора-02: «каждый раз заново», «как будто пришло», отметки, «один раз» ----- */
await win.locator('.kk-screen', {hasText: 'Е: звонок'}).click();
check('действия события — фразами', /отметить «первый» в списке «Звонки»[^]*сообщить событие «heard» — один раз за игру/.test(await board.innerText()), await board.innerText());
await board.getByLabel('Что проверить').first().selectOption('eventnew');
await board.getByLabel('Событие', {exact: true}).first().fill('bell');
check('«каждый раз заново» — из списка', await saved(() => passage('Е: звонок').includes('<<sg-event repeat stay setup.phoneNew("event", "bell")>>')), passage('Е: звонок'));
await win.locator('.kk-screen', {hasText: 'Пост'}).click();
await live.getByText('Как будто звонят').waitFor();
await win.getByText('Попробовать экран').click();
await game.getByText('Как будто звонят').click();
check('проба: событие сработало, отметка на экране', await game.locator('.sg-value', {hasText: '1'}).waitFor().then(() => true, () => false));
{
	const text = await win.locator('.kk-log').innerText();

	check('проба: журнал — «как будто пришло», отметка, событие', /сделать вид, что пришло событие «bell»/.test(text) && /отметить «первый»/.test(text) && /«heard»/.test(text), text);
}
await win.getByText('Вернуться к правке').click();
await win.locator('.kk-crumbs button').first().click();
await win.getByText('Добавить деталь').click();
await win.getByLabel('Найти деталь').fill('после видео');
await win.locator('.kk-card').first().click();
await props.getByLabel('Какой экран открыть').selectOption('Шлюз');
check('«После видео — экран» — из каталога и списка', await saved(() => passage('Пост').includes('<<sg-after-video "Шлюз">>')), passage('Пост'));
await shot('4б-детали');

/* ----- Детали Конструктора-03: список сообщений, шкала, бегущий список имён, слово по номеру ----- */
await win.locator('.kk-screen', {hasText: 'Почта'}).click();
await live.locator('.sg-messages a').first().waitFor();
check('список сообщений виден при правке целиком', /НОВЫЕ[^]*1-А[^]*Нажмите на номер/.test(await live.locator('.sg-messages').innerText()), await live.innerText());
await tree('Список сообщений').click();
check('сообщение — строкой в форме', (await props.getByLabel('Кому').inputValue()) === 'Второй' && (await props.getByLabel('Появляется, когда пришло событие').inputValue()) === 'msg-1');
await props.getByText('+ Сообщение').click();
await props.getByLabel('Номер или название').nth(1).fill('2-Б');
await props.getByLabel('Появляется, когда пришло событие').nth(1).fill('msg-2');
check('второе сообщение — в файле и на экране', (await saved(() => passage('Почта').includes('<<sg-message "2-Б" on "msg-2">>'))) && (await live.locator('.sg-messages a').count()) === 2, passage('Почта'));
await shot('4в-сообщения');
await win.locator('.kk-tools .kk-main').click();
await game.locator('.sg-messages a').nth(1).waitFor();
check('проба детали: сообщения уже пришли, условие «есть новые» верно', (await game.innerText()).includes('Есть новое.'), await game.innerText());
await game.locator('.sg-messages a').first().click();
check('проба: нажали — QR-код и кому', (await win.frameLocator('iframe[title="Проба терминала"]').locator('.sg-qr-name').innerText()) === '1-А · КОМУ: ВТОРОЙ');
await win.getByText('Вернуться к правке').click();
await tree('Показывать по условию').click();
check('условие — фразой и из списка', (await props.locator('.kk-phrase').first().innerText()).includes('есть новые сообщения') && (await props.getByLabel('Что проверить').first().inputValue()) === 'messages');
for (const [find, ready] of [['шкала', '.sg-scale-bar'], ['бегущий', '.sg-names']]) {
	await win.locator('.kk-crumbs button').first().click();
	await win.getByText('Добавить деталь').click();
	await win.getByLabel('Найти деталь').fill(find);
	await win.locator('.kk-card').first().click();
	await live.locator(ready).first().waitFor();
}
check('шкала и бегущий список — из каталога на экран', await saved(() => passage('Почта').includes('<<sg-scale "Готово" unit " %">>') && passage('Почта').includes('<<sg-names columns 3 height 15 every 70>>')), passage('Почта'));
await tree('Шкала').click();
await props.getByLabel('Событие').fill('go');
await props.getByLabel('От', {exact: true}).fill('80');
await props.getByLabel('До', {exact: true}).fill('0');
await props.getByLabel('На сколько меняется за минуту').fill('0,5');
check('шкала: дробное число через запятую, словами — «убывает»', (await saved(() => passage('Почта').includes('<<sg-scale-row after "go" from 80 to 0 speed 0.5>>'))) && (await win.getByTestId('scale-line').innerText()).trim() === 'Убывает с 80 до 0 — за 160 мин.', passage('Почта'));
await shot('4г-шкала');
await win.locator('.kk-screen', {hasText: 'Насосная'}).click();
await tree('Слово по номеру').click();
await props.getByText('+ Слово').click();
check('слово по номеру: третье слово', await saved(() => passage('Насосная').includes('<<sg-nth-row "Слово 3">>')), passage('Насосная'));
check('экраны с новыми деталями — без счётчика «кодом»', (await win.locator('.kk-screen', {hasText: 'Почта'}).locator('.kk-code-dot').count()) === 0 && (await win.locator('.kk-screen', {hasText: 'Насосная'}).locator('.kk-code-dot').count()) === 0);

/* ----- Детали Конструктора-04: входящие записи, тишина, экспедиция, «экран нельзя перебивать», «по очереди» ----- */
await win.locator('.kk-screen', {hasText: 'Связь'}).click();
await live.locator('.sg-inbox a').first().waitFor();
await tree('Входящие записи').click();
check('запись — строкой в форме', (await props.getByLabel('Название').inputValue()) === 'Первая запись' && (await props.getByLabel('Что открывает').inputValue()) === 'record');
await props.getByText('+ Запись').click();
await props.getByLabel('Название').nth(1).fill('Письма');
await props.getByLabel('Появляется, когда пришло событие').nth(1).fill('in-2');
await props.getByLabel('Что открывает').nth(1).selectOption('goto');
await props.getByLabel('Экран', {exact: true}).selectOption('Почта');
check('вторая запись открывает экран — в файле и на экране', (await saved(() => passage('Связь').includes('<<sg-inbox-row "Письма" after "in-2" goto "Почта">>'))) && (await live.locator('.sg-inbox a').count()) === 2, passage('Связь'));
await shot('4д-входящие');
await win.locator('.kk-tools .kk-main').click();
await game.locator('.sg-inbox a').nth(1).waitFor();
await game.locator('.sg-inbox a').nth(1).click();
check('проба: записи пришли, строка открывает экран', await game.getByText('НОВЫЕ').or(game.getByText('Пусто.')).first().waitFor().then(() => true, () => false), await game.innerText());
await win.getByText('Вернуться к правке').click();
await tree('Показывать по условию').click();
check('условие «экспедиция» — фразой и из списка', (await props.locator('.kk-phrase').first().innerText()).includes('экспедиция «tr-x» — собираются') && (await props.getByLabel('Стадия').inputValue()) === 'wait', await props.innerText());
await win.locator('.kk-crumbs button').first().click();
{
	const screen = win.getByTestId('screen-properties');

	await screen.getByLabel('Этот экран нельзя перебивать').check();
	check('«нельзя перебивать» — галочкой у экрана', await saved(() => /^Связь \[sg-solo\] /.test(passage('Связь'))), passage('Связь'));
}
await win.getByText('Добавить деталь').click();
await win.getByLabel('Найти деталь').fill('тишина');
await win.locator('.kk-card').first().click();
await live.locator('.sg-silence').waitFor();
await props.getByLabel('Потом открыть экран').selectOption('Шлюз');
check('тишина — из каталога, отсчёт виден при правке', (await live.locator('.sg-silence').innerText()) === '2:00' && (await saved(() => passage('Связь').includes('<<sg-silence seconds 120 phones "ТИШИНА" goto "Шлюз">>'))), passage('Связь'));
await shot('4е-тишина');
await win.locator('.kk-screen', {hasText: 'Е: сбор'}).click();
check('событие главы — фразами, без кода', /экспедиция «tr-x» — собираются[^]*лист опознан: k-x[^]*личное «после» — по решению/.test(await board.innerText()), await board.innerText());
await board.getByLabel('Что проверить').first().selectOption('calm');
check('«экран можно перебить» — из списка', await saved(() => passage('Е: сбор').includes('<<sg-event setup.calm()>>')), passage('Е: сбор'));
await board.getByLabel('Что проверить').first().selectOption('turn');
await board.getByLabel('Из скольких').fill('5');
check('«по очереди» — из списка', await saved(() => passage('Е: сбор').includes('<<sg-event setup.turn(1, 5)>>')), passage('Е: сбор'));
await board.getByLabel('Добавить сюда действие').selectOption('again');
await board.getByLabel('Экран с решением').selectOption('Пост');
check('«начать решение заново» — из списка', await saved(() => passage('Е: сбор').includes('<<sg-decision-again "Пост">>')), passage('Е: сбор'));
check('экраны с деталями главы 3 — без счётчика «кодом»', (await win.locator('.kk-screen', {hasText: 'Связь'}).locator('.kk-code-dot').count()) === 0 && (await win.locator('.kk-screen', {hasText: 'Е: сбор'}).locator('.kk-code-dot').count()) === 0);

/* ----- Конструктор-05: случайно, объявление, каскад — из списков ----- */
await board.getByLabel('Что проверить').first().selectOption('chance');
await board.getByLabel('Из скольких').fill('4');
check('«случайно» — из списка', await saved(() => passage('Е: сбор').includes('<<sg-event setup.chance(1, 4)>>')), passage('Е: сбор'));
await board.getByLabel('Что проверить').first().selectOption('not');
check('«кроме случая, когда» — без кода', (await saved(() => /<<sg-event not \(?setup\.phone/.test(passage('Е: сбор')))) && !(await board.innerText()).includes('кодом'), passage('Е: сбор'));
await board.getByLabel('Добавить сюда действие').selectOption('say');
await board.getByLabel('Добавить сюда действие').selectOption('cascade');
check('объявление и каскад — действиями; «Команды» в списке нет', (await saved(() => /<<sg-say "">>\s*<<run setup\.signaly\.cascadeStart\(\)>>/.test(passage('Е: сбор')))) && (await board.getByLabel('Добавить сюда действие').locator('option[value="code"]').count()) === 0, passage('Е: сбор'));

/* ----- Поле «текст и детали»: слова и плашки ----- */
await win.locator('.kk-screen', {hasText: 'Стенд'}).click();
await live.locator('.t-head').waitFor();
await tree('Эффект').first().click();
check('строки появления правятся здесь же', (await props.getByLabel('Текст строки 1', {exact: true}).innerText()) === 'Первая' && (await props.getByLabel('Текст строки 3', {exact: true}).innerText()).includes('перейти на экран «Пост»'), await props.innerText());
await props.getByLabel('Текст строки 2', {exact: true}).fill('<<goto "Дом">> и $x');
check('набранные знаки команд — просто текст', await saved(() => passage('Стенд').includes('<<next 2s>>&lt;&lt;goto "Дом">> и &#36;x<<next 3s>>')), passage('Стенд'));
await props.getByLabel('Текст строки 3', {exact: true}).locator('.kk-chip').click();
await props.locator('.kk-markup').getByLabel('На какой экран').selectOption('Шлюз');
check('плашка: щелчок — настройки действия', await saved(() => passage('Стенд').includes('<<next 3s>><<goto "Шлюз">><</timed>>')), passage('Стенд'));
await props.getByLabel('Вставить: Текст строки 1', {exact: true}).selectOption({label: 'Значение'});
check('значение вставлено плашкой', (await saved(() => /<<timed 1s t8n>>Первая<span class="sg-value"><<= .*?>><\/span><<next 2s>>/.test(passage('Стенд')))) && (await props.getByLabel('Текст строки 1', {exact: true}).locator('.kk-chip.kk-on').count()) === 1, passage('Стенд'));
await tree('Кнопка').first().click();
const inWindow = props.getByLabel('Текст окна', {exact: true});
check('«Текст окна» — слова без разметки', (await inWindow.innerText()) === 'Слова окна' && (await inWindow.locator('b').innerText()) === 'окна', await inWindow.innerHTML());
await inWindow.press('Control+End');
await win.keyboard.type(' и ещё');
await win.keyboard.press('Enter');
await win.keyboard.type('строка');
check('дописали с новой строки — рамка и жирный целы', await saved(() => /<div class='t-mid'>Слова ''окна(?: и ещё\nстрока''|'' и ещё\nстрока)<\/div>/.test(passage('Стенд'))), passage('Стенд'));
await shot('9-поле');

/* ----- Мышью: двигать и растягивать ----- */
const scale = (await win.locator('iframe[title="Экран терминала"]').boundingBox()).width / 1920;
const drag = async (from, dx, dy) => {
	await win.mouse.move(from.x, from.y);
	await win.mouse.down();
	for (let i = 1; i <= 6; i++) {
		await win.mouse.move(from.x + (dx * i) / 6, from.y + (dy * i) / 6);
	}
	await wait(80);
	await win.mouse.up();
};
const middle = async el => {
	const b = await el.boundingBox();

	return {x: b.x + b.width / 2, y: b.y + b.height / 2};
};
const image = i => live.locator('img').nth(i);
const command = i => (passage('Стенд').match(/<<sg-image[^>]*>>/g) ?? [])[i] ?? '';
const near = (n, want) => Math.abs(n - want) <= 2;

await drag(await middle(image(1)), -50, -30);
check('картинка «на экране» — за неё саму: x и y от своего угла', await saved(() => { const m = /x (-?\d+) y (-?\d+)>>/.exec(command(1)); return m && near(Number(m[1]), 40 + 50 / scale) && near(Number(m[2]), 60 + 30 / scale); }), command(1));
check('после перетаскивания она и выбрана', (await win.locator('.kk-crumbs [aria-current="true"]').innerText()).includes('Картинка'));
await image(0).click();
await win.locator('.kk-grip').waitFor();
{
	const grip = await middle(win.locator('.kk-grip'));
	const picture = await image(0).boundingBox();

	check('уголок — у самой картинки, а не у края строки', Math.abs(grip.x - picture.x - picture.width) < 12, JSON.stringify({grip, picture}));
}
await drag(await middle(win.locator('.kk-grip')), 40, 0);
check('уголок: по центру растёт в обе стороны', await saved(() => near(Number(/width (\d+)/.exec(command(0))?.[1]), 300 + 80 / scale)), command(0));
await image(1).click();
await win.locator('.kk-grip.kk-left').waitFor();
await drag(await middle(win.locator('.kk-grip')), -20, 0);
check('у правого края — уголок слева', await saved(() => near(Number(/width (\d+)/.exec(command(1))?.[1]), 120 + 20 / scale)), command(1));
{
	const from = await middle(image(0));
	const to = await live.locator('.t-head').boundingBox();

	await drag(from, 0, to.y + 3 - from.y);
}
check('картинка в тексте — встаёт между соседями', await saved(() => passage('Стенд').indexOf('<<sg-image') < passage('Стенд').indexOf('t-head')), passage('Стенд').slice(0, 300));
await shot('10-мышь');

/* ----- Экран: переименовать, новый ----- */
await win.locator('.kk-screen', {hasText: 'Коридор'}).click();
await win.getByText('Переименовать', {exact: true}).click();
await win.getByLabel('Название экрана').fill('Длинный коридор');
await win.getByText('Готово').click();
check('переименован: ссылки и главы — следом', await saved(() => read().includes('[[Вперёд|Длинный коридор]]') && /# Проба\nШлюз\nДлинный коридор/.test(read()) && read().includes(':: Длинный коридор [t-black]')), passage('Главы'));
await win.getByLabel('Новый экран в «Проба»').click();
await win.getByLabel('Как назвать экран?').fill('Архив');
await win.getByText('Готово').click();
await live.getByText('Новый экран').waitFor();
check('новый экран открыт и записан', await saved(() => passage('Архив').includes('Новый экран')));

/* ----- Чужая правка файла ----- */
fs.writeFileSync(file, read().replace('Простой текст коридора.', 'Чужая правка.'));
await live.getByText('Новый экран').dblclick();
await win.keyboard.type('Моя правка');
await win.keyboard.press('Escape');
await win.getByText('Файл изменился снаружи').waitFor();
check('чужая правка замечена, файл не затёрт', read().includes('Чужая правка.') && !read().includes('Моя правка'));
await win.getByText('Моё — то, что на экране').click();
check('записано моё, чужое — в копиях', (await saved(() => read().includes('Моя правка'))) && fs.readdirSync(copies).some(n => n.includes('чужая правка')));

/* ----- Конструктор-07: «Задания», «Коды», «События» ----- */
{
	const nav = name => win.getByRole('navigation', {name: 'Что править'}).getByText(name, {exact: true}).click();
	const form = win.getByTestId('library-form');
	const row = name => win.locator('.kk-row-item', {hasText: name}).first();
	const tasks = () => read().split('\n').filter(l => l.startsWith('<<app-task>>'));

	await nav('Задания');
	await win.getByRole('button', {name: '+ Задание'}).click();
	await form.getByLabel(/^Название/).fill('Проверить насос');
	await form.getByLabel('Текст задания').fill('Посмотрите, качает ли.');
	check('новое задание: в списке, на карточке и в файле', (await saved(() => tasks().some(l => l.includes('Проверить насос') && l.includes('качает ли')))) && (await row('Проверить насос').isVisible()) && (await win.getByTestId('task-card').innerText()).includes('качает ли'), tasks().join('\n'));
	await win.getByRole('button', {name: '+ QR-код, который его выполняет'}).click();
	await win.getByTestId('code-card').waitFor();
	check('код к заданию: QR рядом, действие — фразой', (await win.getByTestId('code-card').locator('.kk-qr svg').isVisible()) && /задание «Проверить насос» — выполнено/.test(await win.getByTestId('code-card').innerText()), await win.getByTestId('code-card').innerText());
	await shot('6-код');

	const phrase = form.locator('.signaly-phrase').last();

	check('действие в форме — фразой, форма раскрывается щелчком', (await phrase.innerText()).includes('задание «Проверить насос» — выполнено') && (await phrase.getAttribute('aria-expanded')) === 'false', await phrase.innerText());
	await phrase.click();
	await form.locator('.signaly-phone-actions').last().getByLabel('Задание', {exact: true}).waitFor();
	await nav('Задания');
	await win.getByRole('button', {name: 'QR-код Выполняет: Проверить насос выполняет его'}).click();
	check('«Где используется»: щелчок открывает код', (await win.getByTestId('code-card').locator('h1').innerText()) === 'Выполняет: Проверить насос');

	// Проба: код сразу к месту, задание выполняется им.
	await nav('Задания');
	await win.locator('.kk-tools .kk-main >> visible=true').click();

	const phone = () => win.locator('iframe[title="Проба телефона"]').elementHandle().then(e => e?.contentFrame());
	const until = async test => {
		for (let i = 0; i < 150; i++) {
			if (await test().catch(() => false)) {
				return true;
			}
			await wait(100);
		}
		return false;
	};
	const has = kind => async () => (await phone()).evaluate(k => window.sgPlayer.P[k]().some(t => t.title === 'Проверить насос'), kind);

	check('проба задания: оно уже на телефоне', await until(has('tasksOpen')), await win.locator('.kk-try').innerText());
	await wait(1200);
	await win.locator('.kk-start .kk-link').first().click();
	check('проба задания: отсканировали код — выполнено', await until(has('tasksDone')), await win.locator('.kk-try-log').innerText());
	await shot('7-проба-задания');
	await win.getByRole('button', {name: 'Вернуться к правке'}).click();

	// События: кто присылает, кто ждёт; щелчок — экран с деталью.
	await nav('События');
	await win.getByLabel('Найти событие').fill('valve-open');
	await row('valve-open').click();

	const event = win.getByTestId('event-card');

	check('событие: кто присылает и кто ждёт', /Кто присылает 1\s*QR-код[^]*Вентиль[^]*Кто ждёт[^]*Е: вентиль/.test(await event.innerText()), await event.innerText());
	await event.getByRole('button', {name: /Е: вентиль/}).click();
	check('щелчок — событие терминала, внизу — кто его присылает', (await win.locator('.kk-title h1 >> visible=true').innerText()) === 'Е: вентиль' && /Событие «valve-open»[^]*Вентиль[^]*присылает его/.test(await win.getByTestId('event-board').innerText()), await win.getByTestId('event-board').innerText());

	// Отмена общая: задание удалено — вернулось.
	await nav('Задания');
	await row('Проверить насос').click();
	win.once('dialog', d => d.accept());
	await win.locator('.kk-tools >> visible=true').getByText('Удалить').click();
	check('задание удалено', await saved(() => !tasks().some(l => l.includes('Проверить насос'))));
	await win.getByLabel('Отменить').click();
	check('отмена вернула задание', await saved(() => tasks().some(l => l.includes('Проверить насос'))));

	// Файл из «Где используется» — своим окном.
	const texts = await win.evaluate(() => [...document.querySelectorAll('.kk-library input, .kk-library textarea, [data-testid="library-form"] textarea')].map(e => e.value).join('\n'));

	check('в полях нет команд', !/<<|setup\./.test(texts), texts);

	/* ----- Конструктор-08: файлы, персонажи, предметы, отсеки, правила, мини-игры ----- */

	// Файл: слова правят прямо на экране телефона, знаков разметки не видно.
	await nav('Файлы');
	await win.getByRole('button', {name: '+ Файл'}).click();

	const paper = win.getByRole('textbox', {name: 'Текст файла'});

	await paper.click();
	await win.keyboard.type('Отчёт');
	await win.getByRole('button', {exact: true, name: 'Заголовок'}).click();
	await win.keyboard.press('End');
	await win.keyboard.press('Enter');
	await win.keyboard.type('Насос ');
	await win.getByTestId('file-phone').getByRole('button', {name: 'Жирный'}).click();
	await win.keyboard.type('стоит');
	await win.getByTestId('file-phone').getByRole('button', {name: 'Жирный'}).click();
	await win.keyboard.type('.');
	check('файл: заголовок и жирное кнопками, в поле — без знаков', (await saved(() => read().includes('# Отчёт\nНасос **стоит**.'))) && !/[#*<]/.test(await paper.innerText()), read().split('[app-block]').pop().slice(0, 400));
	await win.getByLabel('Вставить картинку или звук').selectOption('image|');
	check('картинка — плашкой, команды не видно', (await paper.locator('.kk-plate').count()) === 1 && !(await paper.innerText()).includes('<<') && (await saved(() => /\*\*\.\n<<app-img /.test(read()))), await paper.innerText());
	await win.getByLabel('Название файла').fill('Отчёт о насосе');
	await win.keyboard.press('Enter');
	check('файл переименован, текст на месте', (await saved(() => /^:: (?:[^\n]*\/)?Отчёт о насосе \[app-block\]/m.test(read()) && read().includes('Насос **стоит**.'))) && (await row('Отчёт о насосе').isVisible()));
	await shot('8-файл');

	// Правило: пришло событие — открыть файл; «где используется» — с обеих сторон.
	await nav('Правила');
	await win.getByRole('button', {name: '+ Правило'}).click();
	await form.getByLabel('Название (для мастера)').fill('Насос встал');
	await form.getByLabel('Название события').fill('valve-open');
	await form.getByLabel(/^Добавить действие/).selectOption('open');
	await form.locator('.signaly-phone-actions').getByLabel(/Отчёт о насосе/).check();

	const rule = win.getByTestId('rule-card');

	check(
		'правило словами: когда и что делает',
		(await saved(() => read().includes('Насос встал'))) && /когда пришло событие «valve-open»[^]*открыть файл «Отчёт о насосе»[^]*Кто присылает[^]*Вентиль/.test(await rule.innerText()),
		await rule.innerText()
	);
	await nav('Файлы');
	check('файл: видно, что его открывает правило', /Чем открывают 1\s*Правило\s*Насос встал/.test(await win.getByTestId('file-card').innerText()), await win.getByTestId('file-card').innerText());

	// Проба: правило срабатывает само — файл приходит на телефон; файл открывается сам.
	const inPhone = test => async () => (await phone()).evaluate(test);

	await nav('Правила');
	await win.locator('.kk-tools .kk-main >> visible=true').click();
	check('проба правила: файл открылся на телефоне', await until(inPhone(() => window.sgPlayer.game().blocks.some(b => b.title === 'Отчёт о насосе' && window.sgPlayer.P.mine().unlocked.includes(b.id)))), await win.locator('.kk-try').innerText());
	check('в журнале — правило по имени', /сработало правило «Насос встал»/.test(await win.locator('.kk-try-log').innerText()), await win.locator('.kk-try-log').innerText());
	await win.getByRole('button', {name: 'Вернуться к правке'}).click();
	await nav('Файлы');
	await win.locator('.kk-tools .kk-main >> visible=true').click();
	check('проба файла: он открыт на телефоне таким же', await until(inPhone(() => /Отчёт[^]*Насос стоит\./.test(document.querySelector('#view.on #view-body')?.innerText ?? ''))), await win.locator('.kk-try').innerText());
	await shot('9-проба-файла');
	await win.getByRole('button', {name: 'Вернуться к правке'}).click();

	// Предмет, отсек, мини-игра: новая запись, карточка, файл истории.
	await nav('Предметы');
	await win.getByRole('button', {name: '+ Предмет'}).click();
	await form.getByLabel(/^Название/).fill('Щуп');
	await form.getByRole('textbox', {name: /^Описание/}).fill('Длинный');
	check('предмет: в списке и в файле', (await saved(() => /"name":\s*"Щуп"/.test(read()) && read().includes('Длинный'))) && (await row('Щуп').isVisible()));
	await nav('Отсеки');
	await win.getByRole('button', {name: '+ Отсек'}).click();
	await form.getByLabel('Название', {exact: true}).fill('Трюм');
	check('отсек: QR двери рядом', (await saved(() => /"name":\s*"Трюм"/.test(read()))) && (await win.getByTestId('room-card').locator('.kk-qr svg').isVisible()));
	await nav('Мини-игры');
	await win.getByRole('button', {name: '+ Игра'}).click();
	await form.getByLabel(/^Название/).fill('Искра');
	check('мини-игра: карточка словами', (await saved(() => /"name":\s*"Искра"/.test(read()))) && /Её пока никто не запускает/.test(await win.getByTestId('game-card').innerText()), await win.getByTestId('game-card').innerText());

	// Персонаж: бейдж и что у него есть; щелчок ведёт к заданию.
	await nav('Персонажи');
	await win.locator('.kk-row-item').first().click();
	check('персонаж: бейдж и списки', (await win.getByTestId('person-card').locator('.kk-qr svg').isVisible()) && /Задания[^]*Файлы[^]*Предметы[^]*QR-коды/.test(await win.getByTestId('person-card').innerText()), await win.getByTestId('person-card').innerText());
	await shot('10-персонаж');
	await nav('Экраны');
}

/* ----- Окна Twine ----- */
await win.getByText('Вся игра').click();
await win.locator('.kk-windows').getByText('Переменные').click();
check('окно Twine открывается здесь же', await win.getByRole('dialog').first().isVisible());
await shot('5-окно');
await win.keyboard.press('Escape');
await win.getByRole('dialog').first().waitFor({state: 'detached'});

/* ----- Конструктор-09: «Строка событий», «Объявления», «Музыка», «Радио», «Уведомления», «Оформление» ----- */
{
	const nav = name => win.getByRole('navigation', {name: 'Что править'}).getByText(name, {exact: true}).click();
	const form = win.getByTestId('library-form');
	const row = name => win.locator('.kk-row-item', {hasText: name}).first();
	const tool = name => win.locator('.kk-tools >> visible=true').getByRole('button', {exact: true, name});
	const until = async test => {
		for (let i = 0; i < 150; i++) {
			if (await test().catch(() => false)) {
				return true;
			}
			await wait(100);
		}
		return false;
	};
	const terminal = win.frameLocator('iframe[title="Проба терминала"]');
	const tryIt = () => win.getByRole('button', {name: '▶ Попробовать'}).filter({visible: true}).click();
	const back = () => win.getByRole('button', {name: 'Вернуться к правке'}).click();
	const turns = () => [...passage('Строка событий').matchAll(/setup\.turn\((\d+, \d+)\)/g)].map(m => m[1]).join(' | ');

	// Реклама: «которая из скольких» считает программа.
	await nav('Строка событий');
	await win.getByRole('button', {name: '+ Сообщение'}).click();
	await form.getByLabel('Название', {exact: true}).fill('Реклама: Насосы');
	await form.getByRole('textbox', {name: /^Текст/}).fill('Насосы «Вечность».');
	await form.getByLabel('По очереди с другой рекламой').check();
	check('реклама: одна в очереди', await saved(() => read().includes('Насосы «Вечность».') && turns() === '1, 1'), turns());
	await win.getByRole('button', {name: '+ Сообщение'}).click();
	check('добавили вторую — пересчитались обе', await saved(() => turns() === '1, 2 | 2, 2'), turns());
	win.once('dialog', d => d.accept());
	await tool('Удалить').click();
	check('убрали — снова одна', await saved(() => turns() === '1, 1'), turns());
	await row('Насосы').click();
	await form.getByLabel('Показывать', {exact: true}).selectOption('cond');
	await form.getByLabel('Что проверить').first().selectOption('not');
	check('условие строки — теми же списками, очередь на месте', (await saved(() => /<<sg-news "Реклама: Насосы"[^\n]*>>not [^\n]* and setup\.turn\(1, 1\)<<sg-text>>/.test(read()))) && !(await form.innerText()).includes('<<'), passage('Строка событий').slice(-400));
	await shot('11-строка');
	await tryIt();
	check('проба: на терминале — эта строка', await until(async () => (await terminal.locator('#sg-ticker').innerText()).includes('Вечность')), await win.locator('.kk-try').innerText());
	await back();

	// Объявление: звучит в пробе само; переименовали — действие на экране зовёт его по-новому.
	await nav('Объявления');
	await win.getByRole('button', {name: '+ Объявление'}).click();
	await form.getByLabel('Название', {exact: true}).fill('Насос');
	await form.getByLabel('Текст', {exact: true}).fill('Насос пущен.\nСпасибо.');
	check('объявление: в списке, на карточке, в файле', (await saved(() => /<<sg-announce "Насос" manual text "Насос пущен\.\\nСпасибо\."/.test(read()))) && /Насос пущен/.test(await win.getByTestId('announce-card').innerText()), passage('Объявления'));
	await nav('Экраны');
	await win.locator('.kk-screen', {hasText: 'Е: сбор'}).click();
	await win.locator('.kk-event-board').getByText(/объявление «не выбрано»/).first().click();
	await win.locator('.kk-event-board').getByRole('combobox', {name: 'Объявление'}).selectOption('Насос');
	check('действие зовёт объявление', await saved(() => passage('Е: сбор').includes('<<sg-say "Насос">>')), passage('Е: сбор'));
	await nav('Объявления');
	await row('Насос').click();
	check('«Где его запускают» — событие терминала', /Е: сбор/.test(await win.getByTestId('announce-card').innerText()), await win.getByTestId('announce-card').innerText());
	await form.getByLabel('Название', {exact: true}).fill('Насос пущен');
	check('переименовали — и в событии', await saved(() => passage('Е: сбор').includes('<<sg-say "Насос пущен">>') && read().includes('<<sg-announce "Насос пущен"')), passage('Е: сбор'));
	await tryIt();
	check('проба: объявление на терминале', await until(async () => (await terminal.locator('body').innerText()).includes('Спасибо.')), await win.locator('.kk-try').innerText());
	await back();

	// Музыка: папка и трек; пустой файл виден в списке.
	await nav('Музыка');
	await win.getByRole('button', {name: '+ Папка'}).click();
	await form.getByLabel('Название папки').fill('Записи');
	await win.getByRole('button', {name: '+ Трек'}).click();
	await form.getByLabel('Название трека').fill('Гул');
	check('музыка: папка и трек в файле, без файла — «!»', (await saved(() => /<<sg-folder "Записи" section radio>>\s*<<sg-track "Гул"/.test(read()))) && (await row('Гул').getByText('!').isVisible()), passage('Музыка').slice(-300));

	// Прослушать на месте: файл из папки игры; нет файла — так и сказано.
	const game = path.join(home, 'Игра');
	const wav = Buffer.alloc(44 + 16000);

	wav.write('RIFF', 0);
	wav.writeUInt32LE(36 + 16000, 4);
	wav.write('WAVEfmt ', 8);
	wav.writeUInt32LE(16, 16);
	wav.writeUInt16LE(1, 20);
	wav.writeUInt16LE(1, 22);
	wav.writeUInt32LE(8000, 24);
	wav.writeUInt32LE(8000, 28);
	wav.writeUInt16LE(1, 32);
	wav.writeUInt16LE(8, 34);
	wav.write('data', 36);
	wav.writeUInt32LE(16000, 40);
	wav.fill(128, 44);
	fs.mkdirSync(path.join(game, 'media', 'audio'), {recursive: true});
	fs.writeFileSync(path.join(game, 'media', 'audio', 'гул.wav'), wav);
	await app.evaluate(({dialog}, dir) => (dialog.showOpenDialog = async () => ({canceled: false, filePaths: [dir]})), game);
	await win.getByRole('button', {name: 'Выбрать папку игры'}).click();
	await nav('Радио');
	await nav('Музыка');
	await form.getByLabel('Файл', {exact: true}).selectOption('media/audio/гул.wav');
	await win.getByRole('button', {name: 'Прослушать: Гул'}).click();
	check('трек слышно на месте', await until(() => win.getByRole('button', {name: 'Остановить: Гул'}).isVisible()), await win.getByTestId('track-card').innerText());
	fs.rmSync(path.join(game, 'media', 'audio', 'гул.wav'), {force: true, maxRetries: 5, retryDelay: 300});
	await nav('Объявления');
	await nav('Музыка');
	await win.getByRole('button', {name: 'Прослушать: Гул'}).click();
	check('файла нет — сказано', await until(() => win.getByText(/Этого файла в папке игры нет/).isVisible()));

	// Радио: живое, крупно.
	await nav('Радио');
	await win.getByRole('button', {name: '+ Радио'}).click();
	check('радио: живой образец', await until(() => win.getByTestId('radio-card').frameLocator('iframe').locator('.sg-radio').first().isVisible()));
	await shot('12-радио');

	// Уведомление: приходит на телефон в пробе.
	await nav('Уведомления');
	await win.getByRole('button', {name: '+ Уведомление'}).click();
	await form.getByLabel('Заголовок', {exact: true}).fill('ПРОВЕРКА НАСОСА');
	check('уведомление: в файле; никто не присылает — «!»', (await saved(() => read().includes('ПРОВЕРКА НАСОСА'))) && /Никто не вызывает/.test(await win.getByTestId('notice-card').innerText()));
	await tryIt();
	check('проба: уведомление на телефоне', await until(async () => (await win.frameLocator('iframe[title="Проба телефона"]').locator('body').innerText()).includes('ПРОВЕРКА НАСОСА')));
	await shot('12-уведомление');
	await back();

	// Оформление: своя рамка — без кода; образец — настоящий экран.
	await nav('Оформление');
	await win.getByRole('button', {name: 'Новый вид рамки'}).click();
	await form.getByLabel('Название', {exact: true}).fill('Записка');
	await form.getByLabel('Добавить настройку').selectOption('color');
	await form.getByLabel('Цвет текста', {exact: true}).first().fill('#ff8800');

	const box = win.getByTestId('look-sample').frameLocator('iframe').locator('.vid-1').first();

	check('оформление: рамка видна на образце своим цветом', await until(async () => (await box.evaluate(e => getComputedStyle(e).color)) === 'rgb(255, 136, 0)'));
	check('рамка — в стилях истории, с названием', await saved(() => /\/\* вид «Записка» \*\/\s*\.vid-1 \{[^}]*color: #ff8800;/.test(read())));
	await shot('13-оформление');
	await row('Цвет букв, фон, шрифт').click();
	await form.getByLabel('Цвет текста', {exact: true}).first().fill('#00ccaa');
	check('цвет всего терминала', await saved(() => read().includes('--sg-text: #00ccaa;')));
	await win.getByLabel('Отменить').click();
	check('отмена вернула цвет', await saved(() => !read().includes('--sg-text: #00ccaa;')));
	await nav('Экраны');
	await win.locator('.kk-screen', {hasText: 'Коридор'}).click();
	await live.getByText('Простой текст коридора').waitFor();
}

/* ----- Конструктор-10: собрать игру, напечатать QR, взять новое из файла агента ----- */
{
	const game = path.join(home, 'Папка игры');
	const agent = path.join(home, 'Агент.twee');
	const answer = p => app.evaluate(({dialog}, p) => (dialog.showOpenDialog = async () => ({canceled: false, filePaths: [p]})) && undefined, p);
	const quiet = async () => {
		await win.waitForTimeout(1200);
		await win.getByTestId('status').getByText(/записано|открыто/).waitFor();
	};
	const page = win.getByTestId('build');

	fs.mkdirSync(path.join(game, 'media/app/doc'), {recursive: true});
	fs.writeFileSync(path.join(game, 'media/app/doc/гул.mp3'), 'звук');
	fs.writeFileSync(path.join(game, 'media/app/doc/гул.txt'), 'описание');
	await quiet();
	await win.getByRole('button', {name: 'Собрать игру'}).click();
	await answer(game);
	await page.getByRole('button', {name: /папк[ау] игры…/i}).click();
	await page.getByText(game, {exact: true}).waitFor();
	await page.getByTestId('build-check').getByText(/Ошибок нет|Мешает/).waitFor();
	check('проверка — словами', !/<<|setup\.|undefined/.test(await page.getByTestId('build-check').innerText()), await page.getByTestId('build-check').innerText());
	await page.getByRole('button', {name: /^Собрать/}).click();
	await page.getByTestId('build-done').waitFor();
	await shot('14-сборка');

	const made = () => fs.readdirSync(game).filter(f => /\.(html|sgpack)$/.test(f)).sort();
	const html = made().find(f => f.endsWith('.html'));

	check('терминал и пакет — в папке', made().length === 2 && /^Конструктор-проба|\.html$/.test(html), made().join());
	check('в терминале — экраны, служебного нет', /Простой текст коридора/.test(fs.readFileSync(path.join(game, html), 'utf8')) && !/Для конструктора/.test(fs.readFileSync(path.join(game, html), 'utf8')));

	const zip = require('fflate').unzipSync(new Uint8Array(fs.readFileSync(path.join(game, made().find(f => f.endsWith('.sgpack'))))));

	check('в пакете — звук, описания .txt нет', !!zip['media/doc/гул.mp3'] && !zip['media/doc/гул.txt'] && !!zip['game.json'], Object.keys(zip).join());
	await quiet();
	await page.getByRole('button', {name: /^Собрать/}).click();
	await page.getByTestId('build-done').waitFor();
	check('ничего не поменялось — номер пакета прежний', made().length === 2, made().join());

	// QR для печати: лист, «напечатано» помнит история.
	await win.getByRole('button', {name: 'QR-коды для печати…'}).click();

	const list = win.getByRole('button', {name: /Сделать лист/});

	await list.waitFor();
	await win.getByRole('button', {name: /^Все/}).click();
	check('QR: есть что печатать', !(await list.isDisabled()));
	await list.click();
	await win.getByTestId('print-note').waitFor();

	const sheet = fs.readdirSync(path.join(game, 'QR'));

	check('лист — PDF', sheet.length === 1 && fs.readFileSync(path.join(game, 'QR', sheet[0])).subarray(0, 5).toString() === '%PDF-', sheet.join());
	check('новых не осталось', /\(0\)/.test(await win.getByRole('button', {name: /^Только новые/}).innerText()));
	check('напечатанное — в файле истории', await saved(() => /:: Для конструктора \[annotation\][^\n]*\n[^\n]*\n\{[^\n]*"printed":\{"/.test(read())));

	// Файл агента: он поправил один экран и добавил другой, я — третий; один и тот же экран правили оба.
	await quiet();
	fs.writeFileSync(
		agent,
		read()
			.replace('Простой текст коридора.', 'Текст коридора от агента.')
			.replace('Вода пошла.', 'Вода пошла к агенту.')
			.replace(':: Вода ', ':: Склад агента {"position":"1000,3100","size":"100,100"}\nНовый склад.\n\n\n:: Вода ')
	);

	const {execFileSync} = await import('child_process');

	// Номер выпуска ставит тот же инструмент, что и в зеркале.
	execFileSync(process.execPath, [path.resolve('konstruktor/tools/story.mjs'), 'release', agent, file, 'проба'], {stdio: 'pipe'});
	await win.getByRole('navigation', {name: 'Что править'}).getByText('Экраны', {exact: true}).click();
	await win.locator('.kk-screen', {hasText: 'Вода'}).first().click();
	await live.getByText('Вода пошла').dblclick();
	await live.locator('[contenteditable]').first().fill('Вода пошла ко мне.');
	await win.locator('.kk-title h1').click();
	check('моя правка — в файле', await saved(() => read().includes('Вода пошла ко мне.')));
	await quiet();
	await win.getByRole('button', {name: 'Взять новое…'}).click();
	await answer(agent);
	await win.getByRole('button', {name: 'Выбрать файл агента…'}).click();
	await win.getByTestId('take-sum').waitFor();

	const rows = await win.getByTestId('take-list').innerText();

	check('отличия — списком, спорное помечено', /коридор/i.test(rows) && /Склад агента/.test(rows) && /Вода[^]*спорное/.test(rows), rows);
	await win.getByRole('button', {name: /Вода/}).click();
	await win.waitForTimeout(1500);
	await shot('15-взять-новое');
	check('спорное: рядом оба варианта, выбрано моё', /ко мне[^]*к агенту/.test(await win.getByTestId('take').innerText()) && (await win.getByRole('radio', {name: 'Моё'}).isChecked()));
	await win.getByRole('button', {name: /Взять отмеченное/}).click();
	await win.getByTestId('taken').waitFor();
	check('новое пришло, моё осталось', await saved(() => ['Текст коридора от агента.', ':: Склад агента ', 'Вода пошла ко мне.'].every(t => read().includes(t)) && !read().includes('Вода пошла к агенту.')));
	await win.getByLabel('Отменить').click();
	check('отмена вернула прежнее', await saved(() => read().includes('Простой текст коридора.') && !read().includes(':: Склад агента ')));
}

/* ----- КН-11: «Проверка», поиск и замена, прогон главы, справка, новые окна ----- */
{
	const top = win.locator('.kk-top');
	const nav = win.getByRole('navigation', {name: 'Что править'});
	const quiet = async () => {
		await win.waitForTimeout(1200);
		await win.getByTestId('status').getByText(/записано|открыто/).waitFor();
	};

	// Проверка: щелчок открывает ту самую деталь.
	await top.getByRole('button', {name: 'Проверка'}).click();

	const lists = win.getByTestId('check-lists');

	await lists.getByText(/Ошибок нет|Мешает/).waitFor();
	await shot('16-проверка');
	check('проверка: у каждой строки — место', (await lists.locator('button.kk-note').count()) > 5 && (await lists.locator('div.kk-note').count()) === (await lists.locator('[data-kind=files] div.kk-note').count()), await lists.innerText());
	check('проверка — словами', !/<<|setup\.|undefined/.test(await lists.innerText()), await lists.innerText());

	// КН-12: «так и задумано» — вниз, в свёрнутый список, и обратно; отметка — в самой истории.
	const todo = lists.locator('[data-kind=todo] li');
	const first = todo.locator('.kk-note b').first();
	const kept = await first.innerText();
	const total = await todo.count();

	await todo.first().getByRole('button', {name: /^так и задумано/}).click();
	await lists.getByText('Так и задумано: 1.').waitFor();
	check('«так и задумано»: строка ушла вниз', (await todo.count()) === total - 1 && (await saved(() => /"fine":\["/.test(read()))));
	await lists.locator('[data-kind=fine] summary').click();
	await shot('16-задумано');
	await lists.locator('[data-kind=fine]').getByRole('button', {name: /^вернуть/}).click();
	await lists.locator('[data-kind=fine]').waitFor({state: 'detached'});
	check('вернули — снова в «Не доделано»', (await todo.count()) === total && (await lists.locator('[data-kind=todo]').innerText()).includes(kept) && (await saved(() => !/"fine"/.test(read()))));

	const missing = lists.locator('.kk-note', {hasText: /Событие «/}).first();
	const lost = /«(.+)»/.exec(await missing.locator('b').innerText())[1];

	await missing.click();
	check('щелчок открыл это событие', (await win.locator('.kk-library [aria-current="true"]').first().innerText()).includes(lost));

	// Поиск и замена — одной отменой.
	await top.getByRole('button', {name: 'Найти…'}).click();

	const find = win.getByTestId('find');
	const before = read();

	await find.getByLabel('Найти', {exact: true}).fill('вентиль');
	await find.getByTestId('found-count').waitFor();
	await wait(400);

	const areas = await find.locator('.kk-found h3').allInnerTexts();

	check('нашлось и на экранах, и в кодах', areas.includes('Экраны') && areas.includes('QR-коды'), areas.join());
	check('имя события не меняется', (await find.locator('.kk-found-row input:disabled').count()) > 0);
	await find.getByLabel('Заменить на').fill('кран');
	await shot('17-поиск');
	await find.getByRole('button', {name: /Заменить отмеченное/}).click();
	await win.getByTestId('replaced').waitFor();
	check('заменено, большие буквы — большими', await saved(() => read().includes('Кран закрыт.') && read().includes('"ВЕНТИЛЬ"') === false && read().includes('"qrName":"Кран"') && read().includes(':: Е: вентиль')), passage('Помпа'));
	await win.getByLabel('Отменить').click();
	check('одна отмена вернула всё', await saved(() => read() === before));
	await find.locator('.kk-found-row .kk-note', {hasText: 'закрыт'}).first().click();
	check('щелчок открыл экран', (await win.locator('.kk-title h1').first().innerText()) === 'Помпа');

	// Новые окна: главы, вещества, психотесты — список, карточка, форма.
	for (const [name, add, id] of [['Главы', '+ Глава', 'chapter-card'], ['Вещества', '+ Вещество', 'need-card'], ['Психотесты', '+ Тест', 'psy-card']]) {
		await nav.getByText(name, {exact: true}).click();
		await win.getByRole('button', {exact: true, name: add}).click();
		check(`«${name}»: новая запись открыта`, await win.getByTestId(id).isVisible().catch(() => false) || (await win.getByTestId(id).waitFor().then(() => true, () => false)));
		check(`«${name}»: форма без команд`, !/<<|setup\.|undefined|signaly\./.test(await win.getByTestId('library-form').innerText()), await win.getByTestId('library-form').innerText());
		await quiet();
	}
	check('новое — в файле', /<<app-res>>/.test(read()) && /<<app-psy>>/.test(read()));

	// Пакеты: «до игры» — в свою папку, прежний — в подпапку.
	await top.getByRole('button', {name: 'Собрать игру'}).click();

	const page = win.getByTestId('build');
	const game = path.join(home, 'Папка игры');

	await page.getByLabel(/и пакеты «до игры»/).check();
	await page.getByRole('button', {name: /^Собрать/}).click();
	await page.getByTestId('build-done').waitFor();

	const packs = dir => (fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.sgpack')) : []);

	check('в папке игры — один пакет, прежний — в подпапке', packs(game).length === 1 && packs(path.join(game, 'Прежние пакеты')).length === 1, [packs(game), packs(path.join(game, 'Прежние пакеты'))].join(' | '));

	// Прогон главы: терминал и телефон идут сами, часы — быстрее.
	await top.getByRole('button', {name: 'Прогнать главу'}).click();
	await win.getByLabel('Скорость').selectOption('120');
	await win.getByRole('button', {name: '▶ Прогнать'}).click();
	await win.locator('.kk-run[data-phase="play"], .kk-run[data-phase="stop"]').waitFor({timeout: 90000});

	const went = await win
		.waitForFunction(() => document.querySelectorAll('.kk-run .kk-try-log li').length > 1 || document.querySelector('.kk-run').dataset.phase !== 'play', null, {timeout: 90000})
		.then(() => true, () => false);

	await shot('18-прогон');
	check('прогон: телефон действует сам', went, await win.locator('.kk-run').innerText());
	check('прогон: какой свет когда — с начала главы', /^0:00 /.test((await win.getByRole('list', {name: 'Свет по ходу главы'}).locator('li').first().innerText().catch(() => '')).trim()), await win.locator('.kk-run-below').innerText());

	const place = win.locator('.kk-run .kk-note').first();

	if (await place.count()) {
		await place.click();
		check('из прогона — к месту', (await win.locator('.kk-run').count()) === 0);
	} else {
		await win.getByRole('button', {name: 'Закончить'}).click();
	}

	// Справка: из каждого окна — своя страница с картинкой.
	for (const name of ['Файлы', 'Правила', 'Вещества']) {
		await nav.getByText(name, {exact: true}).click();
		await win.keyboard.press('F1');
		await win.getByTestId('help').waitFor();
		await wait(300);
		await shot(`20-${name}`);
		check(`справка: «${name}»`, (await win.getByTestId('help').locator('h1').innerText()) === name && (await win.getByTestId('help').locator('img').evaluate(async x => (await x.decode().catch(() => undefined), x.naturalWidth))) > 600);
		await win.getByRole('button', {name: '← Вернуться'}).click();
		await wait(500);
		await shot(`21-${name}`);
	}
	await shot('19-справка');
}

/* ----- Конструктор-12: свои детали, новая игра, образцы ----- */
const docs = path.join(windows ? path.join(os.homedir(), 'Documents') : path.join(home, 'Documents'), 'Конструктор СИГНАЛЫ');
{
	const nav = win.locator('.kk-views');
	const ready = win.getByRole('button', {exact: true, name: 'Готово'});
	const catalog = win.getByRole('dialog', {name: 'Каталог деталей'});
	const own = win.getByTestId('own-parts');

	await nav.getByText('Экраны', {exact: true}).click();
	await win.locator('.kk-screen', {hasText: 'Стенд'}).click();
	await live.locator('.t-head').waitFor();
	await wait(600);
	await tree('Заголовок').first().click();
	await wait(400);
	await win.getByRole('button', {name: 'Сохранить как свою'}).click();
	await win.getByLabel('Как назвать деталь?').fill('Табличка');
	await ready.click();
	await win.getByTestId('taken').getByText('Сохранено в свои детали: «Табличка»').waitFor();
	await win.getByRole('button', {exact: true, name: 'Добавить деталь'}).click();
	{
		// Снимок делает само окно; на сборке GitHub (Windows) экран меньше страницы — тогда вместо снимка картинка из каталога.
		const photo = own.locator('.kk-own img');
		const taken = (await photo.count()) > 0 && (await photo.evaluate(async x => (await x.decode().catch(() => undefined), x.naturalWidth > 20)));

		check('своя деталь — первой в каталоге, с картинкой', taken || (windows && (await own.locator('.kk-own .kk-art').count()) === 1), await own.innerText());
		taken || console.log('     (картинка — из каталога, снимка нет)');
	}
	await own.getByRole('button', {name: 'Переименовать'}).click();
	await win.getByLabel('Как назвать деталь?').fill('Вывеска');
	await ready.click();
	await own.getByText('Вывеска', {exact: true}).waitFor();
	await shot('22-свои-детали');
	await win.getByLabel('Закрыть каталог').click();
	await win.locator('.kk-screen', {hasText: 'Вода'}).click();
	await live.getByText('Вода пошла').waitFor();
	await win.getByRole('button', {exact: true, name: 'Добавить деталь'}).click();
	await own.locator('.kk-card').click();
	check('своя деталь — на другом экране', await saved(() => /t-head/.test(passage('Вода'))), passage('Вода'));
	check('каталог закрылся', (await catalog.count()) === 0);
	check('файл своих деталей — в «Документах»', fs.readFileSync(path.join(docs, 'Свои детали.json'), 'utf8').includes('"Вывеска"'));
}
check('ошибок в программе нет', errors.length === 0, errors.join('\n'));
await app.close();

{
	// Второй запуск: окно начала.
	const again = await launch();
	const w = await again.firstWindow();
	const menu = what => again.evaluate(({BrowserWindow}, name) => BrowserWindow.getAllWindows().find(x => x.getTitle() === 'Конструктор СИГНАЛЫ').webContents.send('k-menu', name), what);
	const screen = w.frameLocator('iframe[title="Экран терминала"]').locator('.passage');
	const button = name => w.getByRole('button', {exact: true, name});
	const snap = async name => process.env.SHOT && w.screenshot({path: path.join(process.env.SHOT, `${name}.png`)});
	const pause = ms => w.waitForTimeout(ms);
	const folder = path.join(docs, 'Игры', 'Старый маяк');
	const twee = () => fs.readFileSync(path.join(folder, 'Старый маяк.twee'), 'utf8');
	const later = async (test, ms = 15000) => {
		for (const end = Date.now() + ms; Date.now() < end; await pause(100)) {
			if (test()) {
				return true;
			}
		}
		return false;
	};

	w.setDefaultTimeout(30000);
	await w.setViewportSize({height: 940, width: 1680});
	watch(w);
	fs.rmSync(folder, {force: true, recursive: true});

	// Меню и справка работают и без открытой игры, туда и обратно.
	await button('Новая игра…').waitFor({timeout: 90000});
	for (let i = 0; i < 2; i++) {
		await menu('new');
		await w.getByRole('dialog', {name: 'Новая игра'}).waitFor();
		await button('Отмена').click();
		await w.keyboard.press('F1');
		await w.getByTestId('help').getByRole('heading', {level: 1, name: 'Новая игра'}).waitFor();
		await button('← Вернуться').click();
	}
	check('окно начала: меню «Файл» и справка работают, назад — тоже', (await button('Новая игра…').count()) === 1);
	await snap('23-начало');

	await button('Новая игра…').click();
	await w.getByLabel('Как она называется').fill('Старый маяк');
	await snap('24-новая-игра');
	await button('Создать').click();
	await screen.getByText('НАЧАТЬ ИГРУ').waitFor({timeout: 90000});
	check('новая игра: открыта с «Начала», папка игры выбрана сама', (await w.locator('.kk-title h1').innerText()) === 'Начало' && (await w.locator('.kk-folder').innerText()).includes('Старый маяк'));
	check('папка игры: файл истории и места для картинок, звуков, видео', ['app', 'audio', 'fonts/DSEG7Classic-Regular.woff2', 'img', 'video'].every(x => fs.existsSync(path.join(folder, 'media', x))) && fs.existsSync(path.join(folder, 'Старый маяк.twee')));
	check('подсказка, что дальше', (await w.getByTestId('hello').innerText()).includes('уже играется'));
	await snap('25-создана');

	// Образцы экранов.
	for (const [name, sign] of [['Меню', 'Первый пункт'], ['Замок с кодом', 'Введите код'], ['Переключатели', 'Питания нет.'], ['Тревога', 'ТРЕВОГА'], ['Голосование', 'ОБЩЕЕ РЕШЕНИЕ']]) {
		await w.getByLabel('Новый экран в «Глава 1»').click();

		const card = w.locator('.kk-new-screen .kk-card', {has: w.getByText(name, {exact: true})});

		if (name === 'Меню') {
			const shots = await w.locator('.kk-new-screen .kk-card').evaluateAll(cards => cards.map(c => !!c.querySelector('img')?.naturalWidth));

			check('у каждого образца — картинка', shots.length >= 18 && shots.every(Boolean), shots);
			await snap('26-образцы');
			await card.dblclick();
		} else {
			await card.click();
			await button('Готово').click();
		}
		await screen.getByText(sign).first().waitFor();
		check(`образец «${name}» — на экране и в файле`, await later(() => twee().includes(`\n:: ${name}`)));
	}
	check('образец назвал персонажей этой игры', twee().includes('<<sg-decision-row "Персонаж 1"'));
	check('рычаги заведены вместе с экраном', twee().includes('<<set $lever1 to 0>>'));
	await button('Добавить деталь').first().click();
	await w.getByTestId('own-parts').locator('.kk-card', {hasText: 'Вывеска'}).click();
	check('своя деталь из другой игры', await later(() => /:: Голосование[^]*?t-head[^]*?t-head[^]*?\n:: |:: Голосование[^]*t-head[^]*t-head/.test(twee())));

	// «Проверка» и проба: терминал и телефон — до открытой двери.
	await w.locator('.kk-jobs').getByRole('button', {name: 'Проверка'}).click();
	await w.getByText('Ошибок нет, можно собирать.').waitFor();
	check('«Проверка» новой игры — без ошибок', true);
	await w.locator('.kk-views').getByText('Экраны', {exact: true}).click();
	await w.locator('.kk-screen', {hasText: 'Начало'}).first().click();
	await screen.getByText('НАЧАТЬ ИГРУ').waitFor();
	await w.locator('.kk-top .kk-main').click();

	const terminal = w.locator('.kk-try iframe').first().contentFrame();
	const phone = w.locator('.kk-try .kk-phone iframe').contentFrame();

	await terminal.locator('.passage a', {hasText: 'НАЧАТЬ ИГРУ'}).click();
	await terminal.locator('.passage button', {hasText: 'Дверь'}).waitFor();
	await phone.getByText('НОВОЕ ЗАДАНИЕ').waitFor();
	check('проба: глава началась, телефон получил задание', true);

	const code = /^<<sg-entry "(\d+)"/m.exec(twee().split('\n:: Коды')[1])[1];

	await terminal.locator('.passage button', {hasText: 'Дверь'}).click();
	await terminal.locator('.passage input').first().fill(code);
	await terminal.locator('.passage button', {hasText: 'ОТКРЫТЬ'}).click();
	await terminal.locator('.passage').getByText('вы справились').waitFor();
	check('проба: код открыл дверь', await w.locator('.kk-log').innerText().then(t => /задание «Открыть дверь» — выполнено/.test(t)), await w.locator('.kk-log').innerText());
	await snap('27-проба');
	await button('Вернуться к правке').click();

	// Сборка: первый пакет — номер 1, и настоящий телефон его читает.
	await menu('build');
	await w.getByTestId('build').getByRole('button', {name: /^Собрать/}).click();
	await w.getByTestId('build-done').waitFor();
	check('собрано: терминал и первый пакет', ['Старый маяк.html', 'Старый маяк-v1.sgpack'].every(f => fs.existsSync(path.join(folder, f))), fs.readdirSync(folder));

	const keys = await w.getByTestId('build-keys').innerText();
	const login = /Персонаж 1 — (\d+)/.exec(keys)?.[1];

	check('под «Готово» — чем входить', /Мастерский код — \d{8}/.test(keys) && !!login, keys);
	await snap('28-собрано');

	const opened = again.waitForEvent('window');

	const player = path.join(home, 'player.html');

	fs.writeFileSync(player, await w.evaluate(() => window.konstruktor.player()));
	await again.evaluate(({BrowserWindow}, file) => void new BrowserWindow({height: 800, show: false, webPreferences: {partition: 'phone'}, width: 420}).loadFile(file), player);

	const handset = await opened;

	await handset.locator('#scr-boot.on').waitFor();
	await handset.setInputFiles('#file', {buffer: fs.readFileSync(path.join(folder, 'Старый маяк-v1.sgpack')), mimeType: 'application/zip', name: 'game.sgpack'});
	await handset.locator('#scr-login.on').waitFor();
	for (const ch of login) {
		await handset.locator('[data-pad=login] .pad button', {hasText: new RegExp(`^${ch}$`)}).evaluate(el => el.click());
	}
	await handset.locator('[data-pad=login] .pad button.ok').evaluate(el => el.click());
	await handset.locator('#scr-main.on').waitFor();
	check('настоящий телефон: пакет загружен, вход по коду', (await handset.locator('#bar-name').textContent()) === 'Персонаж 1');
	await handset.close();

	// Ещё одна игра — из меню, поверх открытой; та же папка не занимается.
	await menu('new');
	await w.getByLabel('Как она называется').fill('Старый маяк');
	await button('Создать').click();
	await w.locator('.kk-folder', {hasText: 'Старый маяк 2'}).waitFor();
	check('вторая с тем же названием — в соседней папке', fs.existsSync(path.join(docs, 'Игры', 'Старый маяк 2', 'Старый маяк.twee')) && twee().includes(':: Переключатели'));

	// Своя деталь удаляется; там, где стоит, остаётся.
	w.once('dialog', d => d.accept());
	await screen.getByText('НАЧАТЬ ИГРУ').waitFor();
	await button('Добавить деталь').first().click();
	await w.getByTestId('own-parts').getByRole('button', {name: 'Удалить'}).click();
	await w.getByTestId('own-parts').getByText('Пока нет.').waitFor();
	await w.keyboard.press('Escape');
	check('своя деталь удалена', !fs.readFileSync(path.join(docs, 'Свои детали.json'), 'utf8').includes('Вывеска'));
	check('ошибок во втором запуске нет', errors.length === 0, errors.join('\n'));
	await w.waitForFunction(() => !/записываю/.test(document.querySelector('.kk-status').textContent));
	await pause(1200);
	await again.close();
	for (const dir of [folder, `${folder} 2`]) {
		fs.rmSync(dir, {force: true, maxRetries: 5, recursive: true, retryDelay: 300});
	}
}
fs.rmSync(home, {force: true, maxRetries: 5, recursive: true, retryDelay: 300});
console.log(`${results.filter(Boolean).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);
