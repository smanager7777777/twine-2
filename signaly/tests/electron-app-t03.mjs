// Проверка программы (Electron), Терминал-03: поля П35 во вкладке «Сюжетные файлы» (текст повтора, записи
// голосового напоминания у каждой главы, «Раздать главам») и остаток К0-б — подвкладки «Шпионаж» и «Взлом»
// вкладки «Сеть и события» (общие настройки шпионажа, взлома и шкалы); «Опубликовать пакет» — те же поля.
// Пакет — test-net-pack.sgpack из последнего релиза signaly-app (node signaly/tools/app-pack.mjs; ответ Ф-13 б).
// Запуск: TWEE=<шаблон> SHOT=<снимок.png> [PACKS=<папка с test-net-pack.sgpack>]
//   xvfb-run -a -s "-screen 0 1600x1000x24" node signaly/tests/electron-app-t03.mjs <playwright>
import {execFileSync} from 'child_process';
import {createRequire} from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';

const require = createRequire(path.resolve('package.json'));
const {_electron: electron} = require(process.argv[2] || 'playwright');
const {unzipSync, strFromU8} = require('fflate');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'signaly-t03-'));
const game = path.join(home, 'Игра СИГНАЛЫ');
const shot = name => (process.env.SHOT || path.join(home, 'shot.png')).replace('.png', `-${name}.png`);
const results = [];
const check = (name, ok, extra = '') => {
	results.push(ok);
	console.log(`${ok ? 'OK  ' : 'FAIL'} ${name} ${ok ? '' : String(extra).slice(0, 1500)}`);
};

const packs = process.env.PACKS || 'signaly/tests/.app-pack';
const packPath = path.join(packs, 'test-net-pack.sgpack');

if (!fs.existsSync(packPath)) {
	execFileSync('node', ['signaly/tools/app-pack.mjs'], {stdio: 'inherit'});
}

const source = JSON.parse(strFromU8(unzipSync(fs.readFileSync(packPath))['game.json']));

const app = await electron.launch({
	executablePath: process.env.ELECTRON_BIN || require('electron'),
	args: ['--no-sandbox', 'electron-build/main/src/electron/main-process/index.js'],
	env: {...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config')}
});
const win = await app.firstWindow();

await win.waitForLoadState('domcontentloaded');
await app.evaluate(({BrowserWindow}) => BrowserWindow.getAllWindows()[0].setBounds({x: 0, y: 0, width: 1600, height: 1000}));
await app.evaluate(({dialog}, dir) => {
	dialog.showOpenDialog = async () => ({canceled: false, filePaths: [dir]});
}, game);
win.on('dialog', d => d.accept());
await win.waitForTimeout(3000);

const btn = re => win.getByRole('button', {name: re});

check('программа — «Twine СИГНАЛЫ 2» со своими настройками', (await app.evaluate(({app}) => app.getName())) === 'Twine СИГНАЛЫ 2' &&
	(await app.evaluate(({app}) => app.getPath('userData'))).endsWith('Twine СИГНАЛЫ 2'));
await btn(/^Пропустить$/).click();
await win.getByRole('tab', {name: 'Библиотека'}).click();
await btn(/^Импорт$/).click();
await win.locator('input[type=file]').setInputFiles(process.env.TWEE);
await win.waitForTimeout(1000);
if (await btn(/Импортировать/).count()) await btn(/Импортировать/).last().click();
await win.waitForTimeout(1000);
await win.getByText('27,03,2025').first().click();
await win.getByRole('tab', {name: 'История'}).click();
await btn(/^Редактировать$/).first().click();
await win.waitForTimeout(1500);
await win.getByRole('tab', {name: 'История'}).click();
await btn(/^Подробности$/).click();
await win.waitForTimeout(500);
await btn(/Выбрать папку игры/).click();
await win.waitForTimeout(800);
await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').first().click();

const libDir = path.join(await app.evaluate(({app}) => app.getPath('documents')), 'Twine СИГНАЛЫ 2', 'Истории');
const storyFile = () =>
	fs
		.readFileSync(path.join(libDir, fs.readdirSync(libDir).find(f => f.startsWith('27_03_2025'))), 'utf8')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#39;/g, "'")
		.replace(/&amp;/g, '&');
const passageText = name => (new RegExp(`<tw-passagedata[^>]*name="${name}"[^>]*>([\\s\\S]*?)</tw-passagedata>`).exec(storyFile()) || [])[1] || '';
const general = () => JSON.parse((/<<app-general>>(.*?)<<\/app-general>>/.exec(passageText('Приложение')) || [])[1] || '{}');
const chaptersOf = () => [...passageText('Приложение').matchAll(/<<app-chapter>>(.*?)<<\/app-chapter>>/g)].map(m => JSON.parse(m[1]));
const appWin = () => win.locator('.signaly-app-window').first();
const field = (label, scope = appWin()) => scope.getByLabel(label, {exact: true});
const tool = async name => {
	await win.getByRole('tab', {name: 'История'}).click();
	await win.locator('button.icon-button', {hasText: new RegExp(`^${name}$`)}).first().click();
	await win.waitForTimeout(800);
};
const save = async () => {
	await appWin().getByRole('button', {name: 'Сохранить', exact: true}).click();
	await win.waitForTimeout(2500);
};

// 1. Пакет приложения из релиза — в историю.
await tool('Приложение');
await appWin().locator('input[type=file]').setInputFiles({name: 'СЕТЬ-ТЕСТ.sgpack', mimeType: 'application/zip', buffer: fs.readFileSync(packPath)});
await appWin().locator('.signaly-app-pending').waitFor({timeout: 15000});
await appWin().getByRole('button', {name: 'Загрузить в историю'}).click();
await win.waitForFunction(() => document.querySelector('.signaly-app-message')?.textContent.includes('Загружено'), null, {timeout: 15000});
await win.waitForTimeout(2500);
check('пакет загружен: шпионаж, взлом, шкала и текст повтора — в пассаже «Приложение»',
	general().spy?.breakCode === source.spy.breakCode && general().hack?.defendCode === source.hack.defendCode && general().wave?.channels === source.wave.channels &&
	general().story?.remindEveryText === source.story.remindEveryText, JSON.stringify(general()).slice(0, 600));

// 2. «Сеть и события» → «Шпионаж»: значения пакета, правка ползунка и глитча.
await appWin().getByRole('tab', {name: 'Сеть и события'}).click();
await appWin().getByRole('tab', {name: 'Шпионаж'}).click();
await win.waitForTimeout(400);
check('«Шпионаж»: название, код прерывания, ползунок и глитчи — из пакета',
	(await field('Название вкладки').inputValue()) === source.spy.name && (await field('Код прерывания').inputValue()) === source.spy.breakCode &&
	(await appWin().getByRole('checkbox', {name: 'Ползунок во время шпионажа'}).isChecked()) === !!source.spy.slider &&
	(await appWin().locator('.signaly-spy-fx').count()) === source.spy.fx.length, await appWin().innerText());
if (!(await appWin().getByRole('checkbox', {name: 'Ползунок во время шпионажа'}).isChecked())) {
	await appWin().getByRole('checkbox', {name: 'Ползунок во время шпионажа'}).check();
}
await field('Падает, % в секунду').fill('22');
await field('Упал до нуля').selectOption('expose');
await appWin().getByRole('button', {name: '+ Эффект'}).click();
await win.waitForTimeout(300);
await appWin().locator('.signaly-spy-fx').last().getByLabel('Вид', {exact: true}).selectOption('glitch');
await win.waitForTimeout(300);
check('глитч «сбой из „Сбоев и состояний“» — список сбоев игры', (await appWin().locator('.signaly-spy-fx').last().getByLabel('Сбой', {exact: true}).locator('option').count()) === source.glitches.length + 1);
await win.screenshot({path: shot('spy')});

// 3. «Взлом»: шкала и программа.
await appWin().getByRole('tab', {name: 'Взлом'}).click();
await win.waitForTimeout(400);
check('«Взлом»: каналов на шкале и код защиты — из пакета', (await field('Каналов на шкале').inputValue()) === String(source.wave.channels) &&
	(await field('Код или фраза защиты').inputValue()) === source.hack.defendCode, await appWin().innerText());
await field('Из них настоящих').fill('4');
await field('Итог защиты').selectOption('beep');
await win.screenshot({path: shot('hack')});

// 4. «Сюжетные файлы»: текст повтора, записи главы, «Раздать главам».
await appWin().getByRole('tab', {name: 'Сюжетные файлы'}).click();
await win.waitForTimeout(400);
check('«Сюжетные файлы»: текст повтора и общие записи из пакета', (await field('Текст повторного окна').inputValue()) === source.story.remindEveryText &&
	(await appWin().innerText()).includes(`Общие записи игры: ${[source.story.remind2Mp3, ...(source.story.remind2More || [])].filter(Boolean).length}`), await appWin().innerText());
await field('Текст повторного окна').fill('Повтор: файл ждёт');
await appWin().getByRole('button', {name: 'Раздать главам'}).click();
await win.waitForTimeout(400);
check('после «Раздать главам» общих записей нет', !(await appWin().innerText()).includes('Общие записи игры'));
await win.screenshot({path: shot('story')});
await save();

const g = general();
const own = c => [c?.remind2Mp3, ...(c?.remind2More || [])].filter(Boolean);

check('сохранено: шпионаж — ползунок 22, «жертва замечает», +1 глитч', g.spy?.sliderSpeed === 22 && g.spy?.sliderZero === 'expose' && g.spy?.fx?.length === source.spy.fx.length + 1 &&
	g.spy.fx.at(-1).kind === 'glitch', JSON.stringify(g.spy).slice(0, 600));
check('сохранено: шкала — 4 настоящих, взлом — «пищит»', g.wave?.real === 4 && g.hack?.result === 'beep', JSON.stringify({w: g.wave, h: g.hack}).slice(0, 600));
check('сохранено: текст повтора; главы без своих записей — общие, свои — как были; общих нет',
	g.story?.remindEveryText === 'Повтор: файл ждёт' && !g.story.remind2Mp3 && !(g.story.remind2More || []).length &&
	chaptersOf().length === source.chapters.length &&
	chaptersOf().every((c, i) => JSON.stringify(own(c)) === JSON.stringify(own(source.chapters[i]).length ? own(source.chapters[i]) : own(source.story))),
	JSON.stringify({s: g.story, c: chaptersOf().map(own)}));

// 5. «Опубликовать пакет»: те же поля; повторная загрузка — «совпадает».
await appWin().getByRole('button', {name: 'Опубликовать пакет (.sgpack)'}).click();
await win.waitForTimeout(3000);
if (await appWin().getByRole('button', {name: 'Собрать всё равно'}).count()) {
	console.log('проверка: ' + (await appWin().locator('.signaly-app-publish').innerText()).slice(0, 600));
	await appWin().getByRole('button', {name: 'Собрать всё равно'}).click();
}
await win.waitForFunction(() => /\.sgpack/.test(document.querySelector('.signaly-app-message')?.textContent || ''), null, {timeout: 20000});
const built = fs.readdirSync(game).filter(f => f.endsWith('.sgpack')).sort().pop();
const pack = JSON.parse(strFromU8(unzipSync(fs.readFileSync(path.join(game, built)))['game.json']));

check('в пакете: шпионаж, взлом, шкала — как в истории', pack.spy.sliderSpeed === 22 && pack.wave.real === 4 && pack.hack.result === 'beep' && pack.spy.fx.length === source.spy.fx.length + 1);
check('в пакете: текст повтора и записи глав', pack.story.remindEveryText === 'Повтор: файл ждёт' && JSON.stringify(pack.chapters.map(own)) === JSON.stringify(chaptersOf().map(own)));
await appWin().locator('input[type=file]').setInputFiles({name: built, mimeType: 'application/zip', buffer: fs.readFileSync(path.join(game, built))});
await appWin().locator('.signaly-app-pending').waitFor({timeout: 15000});
check('повторная загрузка собранного: «совпадает»', (await appWin().innerText()).includes('Пакет совпадает'), (await appWin().innerText()).slice(0, 800));
await appWin().getByRole('button', {name: 'Отмена'}).click();

await app.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);
