// Проверка программы (Electron), экспресс Т27 (П72, П73 — app/05, П-170, П-171; движок 61): задание «письмо», мини-игры «вопрос и четыре
// варианта» и «камеры вместе», сбой «{роль}» с действиями, «Сцены» → «Финал».
// Запуск: TWEE=<шаблон> SHOT=<снимок.png> [PACKS=<папка с test-net-pack.sgpack>]
//   xvfb-run -a -s "-screen 0 1600x1000x24" node signaly/tests/electron-app-t27.mjs <playwright>
import {execFileSync} from 'child_process';
import {createRequire} from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';

const require = createRequire(path.resolve('package.json'));
const {_electron: electron} = require(process.argv[2] || 'playwright');
const {unzipSync, zipSync, strFromU8, strToU8} = require('fflate');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'signaly-t27-'));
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
const packTasks = (source.tasks || []).length;

fs.mkdirSync(game, {recursive: true});
const twee = process.env.TWEE;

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
await win.locator('input[type=file]').setInputFiles(twee);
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

const passageIn = (file, name) => {
	const tag = new RegExp(`<tw-passagedata[^>]*name="${name}"[^>]*>`).exec(file);

	return tag ? file.slice(tag.index + tag[0].length, file.indexOf('</tw-passagedata>', tag.index)) : '';
};
const closeDialogs = async () => {
	await win.keyboard.press('Escape');
	await win.waitForTimeout(300);
	while ((await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').count()) > 0) {
		await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').first().click({timeout: 3000}).catch(() => {});
		await win.waitForTimeout(300);
	}
};
const blockMore = title => {
	const t = passageText(`[^"]*${title}`);
	const m = /^<<app-block[^\n]*more '(\{.*?\})'/.exec(t);

	return m ? JSON.parse(m[1].replace(/\\'/g, "'").replace(/\\\\/g, '\\')) : {};
};

const taskLines = () => [...passageText('Приложение').matchAll(/<<app-task>>(.*?)<<\/app-task>>/g)].map(m => JSON.parse(m[1]));

const tasksWin = () => win.locator('.signaly-tasks-window').first();


// 1. Пакет — в историю.
await tool('Приложение');
await appWin().locator('input[type=file]').setInputFiles(packPath);
await appWin().locator('.signaly-app-pending').waitFor({timeout: 15000});
await appWin().getByRole('button', {name: 'Загрузить в историю'}).click();
await win.waitForFunction(() => document.querySelector('.signaly-app-message')?.textContent.includes('Загружено'), null, {timeout: 15000});
await win.waitForTimeout(2500);
check('пакет загружен, заданий столько же', taskLines().length === packTasks, String(taskLines().length));
await closeDialogs();

const pickText = (scope, text) => scope.getByText(text, {exact: false}).count();

// 2. Задание «письмо».
await tool('Задания');
await tasksWin().waitFor({timeout: 10000});
await tasksWin().getByRole('button', {name: '+ Добавить', exact: true}).click();
await field('Название (видно игроку на плашке)', tasksWin()).fill('Т27 Письмо');
await field('Особое задание ведёт приложение', tasksWin()).selectOption('letter');
check('письмо «одному» — предупреждение', (await pickText(tasksWin(), 'Режим не «каждому своё»')) === 1);
await field('Кому', tasksWin()).first().selectOption('each');
await field('Подсказка над полем', tasksWin()).fill('Проба подсказки');
await field('Минут на письмо', tasksWin()).fill('3');
await field('Не больше знаков', tasksWin()).fill('0');
await win.screenshot({path: shot('letter')});
await tasksWin().getByRole('button', {name: 'Сохранить', exact: true}).click();
await win.waitForTimeout(2500);

const task = taskLines().find(x => x.title === 'Т27 Письмо');

check('письмо: вид, подсказка, минуты, без предела знаков', !!task && task.perf === 'letter' && task.mode === 'each' && task.perfText === 'Проба подсказки' && task.letterMin === 3 && task.letterMax === 0, JSON.stringify(task));
await closeDialogs();

// 3. Мини-игры.
const gw = () => win.locator('.signaly-games-window');

await tool('Мини-игры');
await gw().getByRole('button', {name: '+ Добавить', exact: true}).click();
await field('Вид', gw()).selectOption('quiz');
await field('Название (для мастера и действий)', gw()).fill('Т27 Вопросы');

const ask = gw().locator('.signaly-game-pair').first();

await ask.getByLabel('Текст вопроса', {exact: true}).fill('Проба?');
await ask.getByLabel('Верный ответ', {exact: true}).fill('Да');
for (const [i, t] of ['Нет', 'Может', 'Позже'].entries()) await ask.getByLabel(`Неверный ответ ${i + 1}`, {exact: true}).fill(t);
await win.screenshot({path: shot('quiz')});
await gw().getByRole('button', {name: '+ Добавить', exact: true}).click();
await field('Вид', gw()).selectOption('qrall');
await field('Название (для мастера и действий)', gw()).fill('Т27 Вместе');

const crew = gw().getByRole('group', {name: 'Участники'}).locator('input[type=checkbox]');

await crew.nth(0).check();
await crew.nth(1).check();
await field('У группы свой цвет', gw()).check();

const qrs = gw().getByLabel(/^QR участника: /);

check('«камеры вместе»: QR — у каждого участника, «Вариантов» нет', (await qrs.count()) === 2 && (await gw().getByLabel('Вариантов', {exact: true}).count()) === 0, String(await qrs.count()));
await qrs.nth(0).fill('T27-1');
await qrs.nth(1).fill('T27-2');
await win.screenshot({path: shot('crew')});
await gw().getByRole('button', {name: 'Сохранить', exact: true}).click();
await win.waitForTimeout(2500);

const rows = tag => [...passageText('Приложение').matchAll(new RegExp(`<<app-${tag}>>(.*?)<</app-${tag}>>`, 'g'))].map(m => JSON.parse(m[1]));
const quiz = rows('game').find(x => x.name === 'Т27 Вопросы');
const all = rows('game').find(x => x.name === 'Т27 Вместе');

check('вопрос и четыре варианта — в истории', quiz?.kind === 'quiz' && JSON.stringify(quiz.pairs[0]) === JSON.stringify({q: 'Проба?', ok: 'Да', no: 'Нет', no2: 'Может', no3: 'Позже'}), JSON.stringify(quiz));
check('камеры вместе — участники, их QR, цвет', all?.kind === 'qrall' && all.partners.length === 2 && Object.values(all.qrBy).join() === 'T27-1,T27-2' && /^#[0-9a-f]{6}$/.test(all.crewColor), JSON.stringify(all));
await closeDialogs();

// 4. Сбой с названием роли; финал.
const tab = name => appWin().getByRole('tab', {name, exact: true}).click();

await tool('Приложение');
await tab('Сеть и события');
await appWin().getByRole('tab', {name: /^Сбои и состояния/}).click();
await appWin().getByRole('button', {name: '+ Добавить', exact: true}).click();
await field('Название (видно игроку на полосе сверху; его же выбирает терминал)').fill('Т27 Роль');
await field('Как проходит').selectOption('say');
await field('Фраза, которая снимает сбой').fill('{роль}');
await field('Добавить действие телефона').last().selectOption('letterback');
await win.screenshot({path: shot('glitch')});
await tab('Сцены');
await tab('Финал');

const one = appWin().locator('fieldset').first();

await one.getByLabel('Любой итог', {exact: true}).fill('Проба «после»');
await one.getByLabel('Итог 2', {exact: true}).fill('Проба второго');
await field('Кнопка «ЗАКРЫТЬ» под текстом').uncheck();
await win.screenshot({path: shot('final')});
await save();

const glitch = rows('glitch').find(x => x.name === 'Т27 Роль');
const fin = general().final;

check('сбой: {роль} и действие, когда снял сам', glitch?.fix === 'say' && glitch.say === '{роль}' && glitch.fixActions?.[0]?.type === 'letterback', JSON.stringify(glitch));
check('финал: тексты первого персонажа, без кнопки', fin?.close === false && Object.keys(fin.after).length === 1 && Object.values(fin.after)[0].any === 'Проба «после»' && Object.values(fin.after)[0].e2 === 'Проба второго', JSON.stringify(fin));

await app.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);
