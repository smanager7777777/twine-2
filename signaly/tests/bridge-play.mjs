// Экспресс Т14 (06, 860, 890…892, 899, 901, 917, 918), движок 43 — проверка в Chromium: мостик <<sg-bridge>> — разделы файлов
// плитками (порядок, тусклые без файлов, условие), файлы раздела на том же месте, раскрытые и общие, «Все плакаты» и слайд-шоу,
// эффекты старой панели; щелчок по циклу — сводка главы. Тексты — нейтральные (репозиторий открытый).
// Перед запуском: npx tsc -p signaly/tools/tsconfig.json
// node bridge-play.mjs <история.twee (шаблон)> <папка с media> <playwright> [<папка снимков>]
import {createRequire} from 'module';
import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';

const [storyPath, gameDir, playwrightPath, shots] = process.argv.slice(2);
const require = createRequire(path.resolve('package.json'));
const {chromium} = require(playwrightPath);
const here = path.dirname(new URL(import.meta.url).pathname);
const pic = color => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="420"><rect width="300" height="420" fill="${color}"/></svg>`);
let left = 0;
const block = (title, head, more, body = 'Текст') => `
:: ${title} [app-block] {"position":"${(left += 125)},300","size":"100,100"}
<<app-block ${head} more '${JSON.stringify(more)}'>>
${body}
`;
const test =
	fs.readFileSync(storyPath, 'utf8').replace(/\r\n/g, '\n').replace(/(:: StoryInit[^\n]*\n)/, '$1<<set $brComm to 0>><<set $brCycle to 1>>\n').replace(/\s*$/, '\n') +
	`
:: Мостик {"position":"100,0","size":"100,100"}
<<sg-bridge title "ФАЙЛЫ БОРТА" columns 2 when7 "$brComm is 1" idle 5 each 1 lock "ЗАКРЫТО">>
<<sg-systems title "СИСТЕМЫ" columns 1>>
<<sg-system "Узел А" var "$sysA" goto "Отсек А" tasks "t1,t2">>
<<sg-system "Узел Б" var "$sysB" urgent "$sysUrgent is true">>
<<sg-system "Узел В">>
<</sg-systems>>
<<sg-heaps seconds 2>>
<<sg-heap "Куча 1" after "Куча открыта" text "Просто **куча**" code "QR-HEAP-1" block "h1" from 3>>
<<sg-heap "Ящик" text "Требует ремонта" seen "Работает" code "QR-BOX" var "$box" tile "2,3" once "2">>
<</sg-heaps>>

:: Одни системы {"position":"200,0","size":"100,100"}
<<sg-systems title "ОТДЕЛЬНО" columns 3>>
<<sg-system "Узел Г" var "$sysA">>
<</sg-systems>>

:: Отсек А {"position":"300,0","size":"100,100"}
Экран отсека

:: Строка событий [sg-ticker] {"position":"0,900","size":"100,100"}
<<sg-ticker screen "Мостик" height 48 size 22 speed 60 pause 2 hold 2 change 0.5 mode fade order "new,general,seen">>
<<sg-phones duty "ПРОВЕРКА СВОДКИ">>
<<sg-cycle var "$brCycle" spin 1 gap 0.1 from "20,20,20,20,20" to "2,2,2,2,2">>
<<sg-cycle-at 1 "00001">>

:: Коды [sg-codes] {"position":"0,1000","size":"100,100"}
<<sg-codes>>
<<sg-person "2" pin "22" phone '{"id":"a2","name":"Имя Б","profession":""}'>>
<<sg-person "1" pin "11" phone '{"id":"a1","name":"Имя А","profession":"Роль А"}'>>
<<sg-person "9" pin "99">>
<</sg-codes>>

:: Приложение [app-settings] {"position":"800,300","size":"100,100"}
<<app-general>>{"story":{"docSecNames":["","","","","","","","","Свой девятый"]}}<</app-general>>
<<app-task>>{"id":"t1","chapter":1,"mode":"one","who":["a1"]}<</app-task>>
<<app-task>>{"id":"t2","chapter":1,"mode":"each","who":[]}<</app-task>>
<<app-task>>{"id":"t3","chapter":1,"mode":"one","who":[]}<</app-task>>
<<app-task>>{"id":"t4","chapter":2,"mode":"one","who":["a1"]}<</app-task>>
` +
	block('Справка', '"c1" chapter 0', {story: true, docSec: 1, audio: 'rec.mp3', showName: '−2 года. Общая справка'}) +
	block('Справка поздняя', '"c2" chapter 2 start', {story: true, docSec: 1, showName: 'Со второй главы'}) +
	block('Закрытая справка', '"c3"', {story: true, docSec: 1, showName: 'Не открыта с начала'}) +
	block('Не для всех', '"c4" who "1" start', {story: true, docSec: 1, showName: 'Личная с начала'}) +
	block('Скрытая', '"c5" start hidden', {story: true, docSec: 1, showName: 'Скрытая'}) +
	block('Снята', '"c6" start', {story: true, docSec: 1, pub: 'no', showName: 'Публикация снята'}) +
	block('Реклама/Плакатик', '"r1" start', {}, `<<app-img "${pic('green')}" "">>`) +
	block('Памятка/Не раздел', '"n1" start', {}) +
	block('Плакаты/Красный', '"p1" start', {}, `<<app-img "${pic('red')}" "">>\nПодпись плаката`) +
	block('Плакаты/Синий', '"p2" start', {}, `<<app-img "${pic('blue')}" "">>`) +
	block('Плакаты/Без картинки', '"p3" start', {}) +
	block('1-1-0010', '"f1" who "1"', {story: true, audio: 'rec.mp3', showName: '−1 год. Личный'}) +
	block('Поздний', '"f2" who "2"', {story: true, showName: '+3 года. Поздний'}) +
	block('2-2-Б009', '"f3" who "1,2"', {story: true, showName: 'Письмо'}) +
	block('Лист', '"h1" who "1"', {story: true, opt: true, docSec: 9, audio: 'rec.mp3'}, 'Что внутри кучи') +
	block('Вторая глава', '"f4" who "1" chapter 2', {story: true, showName: 'Вторая'});

fs.mkdirSync(gameDir, {recursive: true});
fs.writeFileSync(path.join(gameDir, 'bridge-test.twee'), test);
execFileSync('node', [path.join(here, 'publish-twee.mjs'), path.join(gameDir, 'bridge-test.twee'), path.join(gameDir, 'bridge-test.html')]);

const results = [];
const check = (name, ok, more = '') => {
	results.push(!!ok);
	console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${ok || !more ? '' : ' — ' + JSON.stringify(more)}`);
};
const browser = await chromium.launch({args: ['--autoplay-policy=no-user-gesture-required']});
const errors = [];
const page = await browser.newPage({viewport: {width: 1920, height: 1080}});

page.on('pageerror', e => errors.push(e.message));
page.on('console', m => m.type() === 'error' && !/Failed to load resource|ERR_FILE/.test(m.text()) && errors.push(m.text()));
await page.goto('file://' + path.join(path.resolve(gameDir), 'bridge-test.html'));
await page.waitForSelector('#sg-start');
await page.click('#sg-start');
await page.waitForSelector('.passage');
await page.waitForTimeout(300);
await page.evaluate(() => document.fullscreenElement && document.exitFullscreen());

const setState = async st => {
	await page.evaluate(s => {
		window.SgTermNet.state = s;
		SugarCube.setup.signaly.revealRefresh();
	}, st);
};
const go = async name => {
	await page.evaluate(n => SugarCube.Engine.play(n), name);
	await page.waitForTimeout(350);
};
const tiles = () => page.evaluate(() => [...document.querySelectorAll('.sg-bridge-tile[data-sec]')].map(t => ({sec: Number(t.dataset.sec), name: t.textContent, dim: t.disabled && t.classList.contains('sg-bridge-dim')})));
const list = () => page.evaluate(() => [...document.querySelectorAll('.sg-bridge-file')].map(t => t.textContent));
const open = async sec => {
	await page.click(`.sg-bridge-tile[data-sec="${sec}"]`);
	await page.waitForTimeout(100);
};
const back = () => page.click('.sg-bridge-back');
const close = () => page.evaluate(() => SugarCube.Dialog.close()).then(() => page.waitForTimeout(300));
const until = (fn, arg, ms = 6000) => page.waitForFunction(fn, arg, {timeout: ms}).then(() => true, () => false);

/* 1. Плитки */
await setState({});
await go('Мостик');
let t = await tiles();

check('порядок разделов: «Реклама» после «Видео»; раздел с условием скрыт', t.map(x => x.sec).join() === '1,2,3,4,10,5,6,8,9', t);
check('названия — из «Приложения»', t.at(-1)?.name === 'Свой девятый' && t[4]?.name === 'Реклама', t);
check('без файлов — тусклые, не нажимаются', t.filter(x => !x.dim).map(x => x.sec).join() === '1,3,10,9', t);
check('заголовок', (await page.textContent('.sg-bridge-files .sg-bridge-head')) === 'ФАЙЛЫ БОРТА');
if (shots) await page.waitForTimeout(1200).then(() => page.screenshot({path: path.join(shots, 'bridge.png')}));

/* 2. Общие файлы */
await open(1);
check('общие: с начала всем, глава не позже; личный, закрытый, скрытый, снятый — нет', (await list()).join('|') === '−2 года. Общая справка', await list());
check('раздел — на том же месте: заголовок — раздел, плиток нет', (await page.textContent('.sg-bridge-head')) === 'Земуслуги' && (await tiles()).length === 0);
await page.click('.sg-bridge-file');
await page.waitForTimeout(400);
check('общий файл: запись играет без условия', await page.evaluate(() => document.querySelectorAll('#ui-dialog-body .sg-rec').length === 1 && !document.querySelector('#ui-dialog-body .sg-published-lock')));
await close();
await setState({chapter: {n: 2}});
check('глава 2 — файл второй главы появился сам, раздел остался открыт', (await list()).length === 2, await list());
await back();
check('«Назад» — плитки', (await tiles()).length === 9);
await setState({});

/* 3. Раскрытые игроками */
const reveal = (id, acc, at) => ({[`reveal:${acc}:${id}`]: {id, acc, at}});

await setState({...reveal('f2', 'a2', 1), ...reveal('f1', 'a1', 2), ...reveal('f3', 'a1', 3), ...reveal('f3', 'a2', 4)});
check('игрок опубликовал — плитка зажглась', (await tiles()).find(x => x.sec === 5)?.dim === false, await tiles());
await open(5);
check('по дате в мире игры', (await list()).join('|') === '−1 год. Личный|+3 года. Поздний', await list());
await page.click('.sg-bridge-file >> nth=0');
await page.waitForTimeout(400);
check('личный: запись закрыта, пока условия нет', (await page.textContent('#ui-dialog-body .sg-published-lock')) === 'ЗАКРЫТО');
await close();
await back();
await page.evaluate(() => SugarCube.State.setVar('$brComm', 1));
check('условие раздела стало верным — плитка появилась сама', await until(() => !!document.querySelector('.sg-bridge-tile[data-sec="7"]')));
await open(7);
check('один файл двух владельцев — одной строкой', (await list()).join() === 'Письмо', await list());
await back();

/* 4. Плакаты */
await open(3);
check('«Все плакаты» — первой, блок из папки раздела — в разделе', (await list()).join('|') === 'Все плакаты|Красный|Синий|Без картинки', await list());
await page.click('.sg-bridge-file >> nth=0');
const src = () => page.evaluate(() => decodeURIComponent(document.querySelector('.sg-posters img')?.src || '').replace(/.*fill="(\w+)".*/, '$1'));

check('плакат на всё окно, стрелки', (await src()) === 'red' && (await page.isVisible('.sg-posters-next')), await src());
await page.click('.sg-posters-next');
const second = await src();
await page.click('.sg-posters-next');
check('стрелка — следующий, по кругу; без картинки — не показан', second === 'blue' && (await src()) === 'red', second);
await page.click('.sg-posters img');
await page.waitForTimeout(450);
check('щелчок по плакату — слайд-шоу без стрелок', (await page.isHidden('.sg-posters-next')) && /red|blue/.test(await src()), await src());
const was = await page.getAttribute('.sg-posters img', 'src');
check('плакаты сменяются сами', await until(x => document.querySelector('.sg-posters img').getAttribute('src') !== x, was));
await page.click('.sg-posters img');
await page.waitForTimeout(450);
check('щелчок в слайд-шоу — снова стрелки', await page.isVisible('.sg-posters-next'));
check('без движения — слайд-шоу само', await until(() => document.querySelector('.sg-posters').classList.contains('sg-posters-show'), null, 9000));
await page.keyboard.press('Escape');
if (shots) await page.screenshot({path: path.join(shots, 'bridge-show.png')});
check('Esc — закрыто', await until(() => !document.querySelector('.sg-posters')));
await page.click('.sg-bridge-file >> nth=1');
await page.waitForTimeout(400);
check('отдельный плакат — окно с картинкой и текстом', await page.evaluate(() => document.querySelectorAll('#ui-dialog-body img').length === 1 && document.querySelector('#ui-dialog-body').textContent.includes('Подпись плаката')));
await close();
await back();

/* 5. Старая панель */
const looks = await page.evaluate(() => new Set([...document.querySelectorAll('.sg-bridge-tile')].map(x => x.style.getPropertyValue('--sg-worn'))).size);

check('потёртости у плиток разные', looks > 4, looks);
check('эффекты — по одной плитке и пропадают', await page.evaluate(async () => {
	const real = Math.random;
	let most = 0;
	let seen = 0;

	Math.random = () => 0.1;
	for (let i = 0; i < 6; i++) {
		SugarCube.setup.signaly.bridgeTick();
		const n = document.querySelectorAll('.sg-bridge-tile[class*="sg-fx-"]:not(.sg-system-closed)').length;

		most = Math.max(most, n);
		seen += n;
	}
	Math.random = real;
	document.querySelector('.sg-bridge-tile[class*="sg-fx-"]:not(.sg-system-closed)').id = 'sgFxTile';
	return seen > 0 && most === 1;
}));
check('…эффект снят', await until(() => !/sg-fx-/.test(document.querySelector('#sgFxTile').className), null, 9000));

/* 6. Сводка главы */
const rows = () => page.evaluate(() => [...document.querySelectorAll('.sg-duty-row')].map(r => r.querySelector('.sg-duty-name').textContent + ' ' + r.querySelector('.sg-duty-pct').textContent));

await setState({});
check('цикл — кнопка', await page.evaluate(() => document.querySelector('.sg-tk-cycle').classList.contains('sg-duty-on')));
await page.click('.sg-tk-cycle');
await page.waitForTimeout(300);
check('сводка: заголовок, все с телефоном по номерам, профессия (нет — имя), с 0 %', (await page.textContent('#ui-dialog-title')) === 'ПРОВЕРКА СВОДКИ' && (await rows()).join('|') === 'Роль А 0%|Имя Б 0%', await rows());
// №1: файлов главы 1 — шесть (f1, f3, c4 и для всех: c3, c5, c6), прочитано 4; t1 сделано, t2 осталось → 5 из 8
await setState({'task:t1': {st: 'done', acc: 'a1'}, 'dayleft:a1': {ch: 1, t: 1, f: 2}, 'dayleft:a2': {ch: 2, t: 0, f: 0}});
check('проценты меняются в открытом окне; чужая глава — 0 %', await until(() => [...document.querySelectorAll('.sg-duty-pct')].map(x => x.textContent).join() === '62%,0%'), await rows());
if (shots) await page.screenshot({path: path.join(shots, 'bridge-duty.png')});
// общее задание t3 — тому, кому назначено
await setState({'task:t1': {st: 'done', acc: 'a1'}, 'task:t2@a1': {st: 'done'}, 'task:t3': {st: 'done', acc: 'a2'}, 'taskasg:t3': {acc: 'a2'}, 'dayleft:a1': {ch: 1, t: 0, f: 0}, 'dayleft:a2': {ch: 1, t: 1, f: 0}});
check('всё сделано — 100 %; общее задание — у назначенного', await until(() => [...document.querySelectorAll('.sg-duty-pct')].map(x => x.textContent).join() === '100%,85%', null, 3000), await rows());
await setState({chapter: {n: 2}, 'task:t1': {st: 'done', acc: 'a1'}, 'dayleft:a1': {ch: 2, t: 1, f: 2}});
check('новая глава — с 0 %', await until(() => [...document.querySelectorAll('.sg-duty-pct')].map(x => x.textContent).join() === '0%,0%', null, 3000), await rows());
await close();

/* 7. «Системы» (Т15) */
const systems = () => page.evaluate(() => [...document.querySelectorAll('.sg-system')].map(x => x.textContent + ' ' + [...x.classList].filter(c => /^sg-system-/.test(c)).map(c => c.slice(10)).join('+')));
const setVars = vars => page.evaluate(v => {
	Object.keys(v).forEach(k => SugarCube.State.setVar(k, v[k]));
	SugarCube.setup.signaly.bridgeTick();
}, vars);

await setState({});
await setVars({$sysA: 0, $sysB: 1, $sysUrgent: false});
check('правая часть мостика; серая, красная, без переменной — зелёная', (await systems()).join('|') === 'Узел А closed|Узел Б broken|Узел В ok' && (await page.locator('.sg-bridge > .sg-bridge-part').count()) === 2, await systems());
const widths = await page.evaluate(() => [...document.querySelectorAll('.sg-bridge-part')].map(x => x.getBoundingClientRect().width));
check('917: шире та часть, где плиток больше', widths[0] > widths[1] * 2, widths);
await page.click('.sg-system >> nth=0', {force: true});
check('не открытая — щелчок ничего не делает', await page.evaluate(() => SugarCube.State.passage === 'Мостик'));
await setVars({$sysA: 2, $sysUrgent: true});
check('работает, а в главе есть её задания — жёлтая, открытое — медленно мигает; срочная — часто', (await systems()).join('|') === 'Узел А task+slow|Узел Б broken+fast|Узел В ok', await systems());
await setState({'task:t1': {st: 'done', acc: 'a1'}, 'task:t2@a1': {st: 'done'}});
check('осталось задание у второго — ещё жёлтая', (await systems())[0] === 'Узел А task+slow', await systems());
await setState({'task:t1': {st: 'done', acc: 'a1'}, 'task:t2@a1': {st: 'done'}, 'task:t2@a2': {st: 'drop'}});
check('все задания закрыты — зелёная', (await systems())[0] === 'Узел А ok', await systems());
await page.waitForTimeout(400);
if (shots) await setVars({$sysA: 0}).then(() => page.screenshot({path: path.join(shots, 'bridge-systems.png')})).then(() => setVars({$sysA: 2}));
await page.click('.sg-system >> nth=0');
check('щелчок — экран отсека', await until(() => SugarCube.State.passage === 'Отсек А'));
await go('Одни системы');
check('без мостика — сами по себе', (await systems()).join() === 'Узел Г ok' && (await page.textContent('.sg-bridge-head')) === 'ОТДЕЛЬНО', await systems());
await go('Мостик');

/* 8. Кучи и находка (Т15) */
const heapTiles = () => page.evaluate(() => [...document.querySelectorAll('.sg-bridge-tile.sg-bridge-heap')].map(x => x.textContent));

await setState({});
check('глава 1: находка — в разделе 9, плиткой нет', (await heapTiles()).length === 0);
await open(9);
check('куч до их главы нет', (await list()).join() === 'Ящик', await list());
await page.click('.sg-bridge-file');
await page.waitForTimeout(400);
check('до скана — описание и кнопка кода', await page.evaluate(() => document.querySelector('#ui-dialog-body').textContent.includes('Требует ремонта') && document.querySelector('.sg-heap-code').textContent === 'ПОКАЗАТЬ КОД'));
await page.click('.sg-heap-code');
if (shots) await page.screenshot({path: path.join(shots, 'bridge-qr.png')});
const qr = await page.evaluate(async () => {
	const svg = document.querySelector('.sg-qr-show svg').outerHTML.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"');
	const img = new Image();

	img.src = 'data:image/svg+xml,' + encodeURIComponent(svg);
	await img.decode();
	const c = document.createElement('canvas');

	c.width = c.height = 600;
	const x = c.getContext('2d');

	x.drawImage(img, 0, 0, 600, 600);
	const read = window.jsQR(x.getImageData(0, 0, 600, 600).data, 600, 600);

	return read && read.data;
});
check('QR на экране читается', qr === 'QR-BOX', qr);
check('QR сам закрылся', await until(() => !document.querySelector('.sg-qr-show')));
await close();
await back();
await setState({chapter: {n: 2}});
check('глава 2 — плиткой (прочитано в главе 1 — не в счёт)', (await heapTiles()).join() === 'Ящик', await heapTiles());
await page.click('.sg-bridge-tile.sg-bridge-heap');
await page.waitForTimeout(400);
await close();
check('прочитали в главе 2 — снова в раздел', await until(() => !document.querySelector('.sg-bridge-tile.sg-bridge-heap')));
await setState({chapter: {n: 3}});
check('глава 3 — снова плиткой', (await heapTiles()).join() === 'Ящик', await heapTiles());
await setVars({$box: 1});
await page.click('.sg-bridge-tile.sg-bridge-heap');
await page.waitForTimeout(400);
check('переменная верна — описание после скана', (await page.textContent('#ui-dialog-body .sg-published-text')).includes('Работает'));
await close();
await open(9);
check('глава 3 — куча есть, прежнее название', (await list()).join() === 'Куча 1', await list());
await setState({chapter: {n: 3}, ...reveal('h1', 'a1', 1)});
check('блок опубликован с телефона — новое название, второй строкой файла нет', (await list()).join() === 'Куча открыта', await list());
await page.click('.sg-bridge-file');
await page.waitForTimeout(400);
check('содержимое блока и запись — кнопкой', await page.evaluate(() => document.querySelector('#ui-dialog-body').textContent.includes('Что внутри кучи') && document.querySelectorAll('#ui-dialog-body .sg-rec').length === 1));
await close();

check('ошибок в консоли нет', errors.length === 0, errors);
await browser.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);
