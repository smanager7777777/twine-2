// Проверка программы (Electron), экспресс Т18, Т19, Т21, Т22 (К5, К8…К12 — app/05, П-150…П-160; движки 48…51): вкладки «Отсеки» (отсек, точка,
// ответ персонажу), «Вещества», «Зависимости», «Голос» → «Фильтр»; всё сохранилось; тот же пакет — без отличий.
// Запуск: TWEE=<шаблон> SHOT=<снимок.png> [PACKS=<папка с test-net-pack.sgpack>]
//   xvfb-run -a -s "-screen 0 1600x1000x24" node signaly/tests/electron-app-t19.mjs <playwright>
import {execFileSync} from 'child_process';
import {createRequire} from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';

const require = createRequire(path.resolve('package.json'));
const {_electron: electron} = require(process.argv[2] || 'playwright');
const {unzipSync, zipSync, strFromU8, strToU8} = require('fflate');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'signaly-t13-'));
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

const lines = tag => [...passageText('Приложение').matchAll(new RegExp(`<<app-${tag}>>(.*?)<</app-${tag}>>`, 'g'))].map(m => JSON.parse(m[1]));
const tab = name => appWin().getByRole('tab', {name, exact: true}).click();
const press = name => appWin().getByRole('button', {name, exact: true}).click();

// 2. Отсек: статус с главы 2, точка, ответ персонажу.
await tool('Приложение');
await tab('Отсеки');
await press('+ Отсек');
await field('Название').fill('Проба отсека');
await field('QR отсека').fill('T19-ROOM');
await field('С начала главы 2').selectOption('open');
await press('+ Точка');
await appWin().locator('.signaly-rooms-table textarea').nth(0).fill('Видят все');
await appWin().locator('.signaly-rooms-table textarea').nth(1).fill('Видит один');
await win.screenshot({path: shot('rooms')});

// 3. Вещество, шкафчик, зависимость, фильтр.
await tab('Вещества');
await press('+ Вещество');
await field('Название').first().fill('Проба вещества');
await win.screenshot({path: shot('res')});
await tab('Зависимости');
await press('+ Зависимость');
await field('Проба вещества').check();
await field('Фразы: слабо').fill('Проба фразы');
await win.screenshot({path: shot('deps')});
await tab('Голос');
await tab('Фильтр');
await field('Фразы').fill('раз два | нет');
await field('Сказано').fill('ну раз, два');
check('проверка фразы — сработает', (await appWin().getByRole('status').innerText()).includes('раз два'), await appWin().getByRole('status').innerText());
await win.screenshot({path: shot('censor')});
// Т21: горячая линия — под фильтром; временный инструмент — в «Шпионаже».
await field('Линия работает').check();
await field('Номер').fill('T21-LINE');
await win.screenshot({path: shot('line')});
await tab('Сеть и события');
await tab('Шпионаж');
await field('В игре есть').check();
await field('Название предмета').fill('Проба инструмента');
await win.screenshot({path: shot('temp')});
// Т22: сцены — багаж, экспедиция, тест; «Проба сцены» — персонаж в предпросмотре.
await tab('Сцены');
await field('В игре есть потасовка').check();
await win.screenshot({path: shot('duel')});
await tab('Багаж');
await press('+ Багаж');
await press('+ Находка');
await field('Что нашёл').fill('Проба находки');
await press('Проба сцены');
await win.waitForTimeout(500);
check('«Проба сцены» — в предпросмотре выбран персонаж', (await field('Персонаж', win.locator('.signaly-phone-preview').first()).inputValue()) !== '');
await tab('Психотест');
await press('+ Тест');
await press('+ Вопрос');
await field('Вопрос (произносит ведущий)').fill('Проба вопроса');
await win.screenshot({path: shot('psy')});
await save();

// в пробном пакете приложения с build-136 есть и свои отсеки, вещества, сцены — ищем по названию
const named = (tag, name, key = 'name') => lines(tag).find(x => x[key] === name) || {};
const room = named('room', 'Проба отсека');
const codes = [...passageText('Коды').matchAll(/<<sg-phone>>(.*)/g)].map(m => { try { return JSON.parse(m[1]); } catch (e) { return {}; } });
const point = codes.find(c => c.room === room.id) || {};

check('отсек сохранён: закрыт, с главы 2 открыт', room.name === 'Проба отсека' && room.code === 'T19-ROOM' && room.status === 'locked' && room.byCh?.[2] === 'open', JSON.stringify(room));
check('точка: ответ всем и свой — первому персонажу', point.answer === 'Видят все' && point.variants?.length === 1 && point.variants[0].answer === 'Видит один' && point.variants[0].who.length === 1, JSON.stringify(point));
check('вещество и зависимость с ним', !!named('res', 'Проба вещества').id && named('dep', 'Проба фразы', 'lines1').res?.[0] === named('res', 'Проба вещества').id, JSON.stringify([lines('res'), lines('dep')]));
check('горячая линия и временный инструмент', general().line?.on === true && general().line?.code === 'T21-LINE' && general().temp?.name === 'Проба инструмента', JSON.stringify([general().line, general().temp]));
check('сцены сохранились', general().duel?.on === true && lines('bag')[0]?.items?.[0]?.text === 'Проба находки' && lines('psy')[0]?.steps?.[0]?.q === 'Проба вопроса', JSON.stringify([general().duel, lines('bag'), lines('psy')]));
check('фильтр — в общих настройках', general().censor?.pairs === 'раз два | нет', JSON.stringify(general().censor));

/* Экспресс Т23: речь с телефонов — на «Сценах»; окно «Объявления» — сохранить, открыть снова, увидеть то же */
await tab('Сцены');
await tab('Речь с телефонов');
await press('+ Речь');
await win.screenshot({path: shot('speech')});
await save();
check('речь с телефонов сохранилась', lines('speech')[0]?.name === 'Речь 1', JSON.stringify(lines('speech')));
await appWin().getByRole('button', {name: 'Закрыть', exact: true}).click();
await win.waitForTimeout(400);

const say = win.locator('.signaly-announce-window');
const sayField = label => say.getByLabel(label, {exact: true});
const openSay = async () => {
	await win.getByRole('tab', {name: 'История'}).click();
	await win.locator('button.icon-button', {hasText: /^Объявления$/}).first().click();
	await win.waitForTimeout(500);
};

await openSay();
await say.getByRole('button', {name: '+ Объявление'}).click();
await sayField('Название').fill('Проба');
await sayField('Событие').fill('proba-end');
await sayField('Текст').fill('Раз\\nдва');
await sayField('Речь с телефонов').selectOption({label: 'Речь 1'});
await sayField('Музыка терминала').selectOption('pause').catch(() => check('поле музыки', false));
await say.locator('label', {hasText: 'аймер'}).first().click();
await win.waitForTimeout(200);
await win.screenshot({path: shot('say')});
await say.getByRole('button', {name: 'Сохранить', exact: true}).click();
await win.waitForTimeout(2000);
await say.getByRole('button', {name: 'Закрыть', exact: true}).click();
await win.waitForTimeout(1500);
const said = passageText('Объявления');
check('объявление сохранено экраном «Объявления»', said.includes(`<<sg-announce "Проба" event "proba-end" timer 180 music pause text "Раз\\nдва" speech "${lines('speech')[0]?.id}">>`), said);
await openSay();
check('окно открыто снова — то же', (await say.locator('textarea').first().inputValue()) === 'Раз\nдва' && (await sayField('Событие').inputValue()) === 'proba-end');

await app.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);
