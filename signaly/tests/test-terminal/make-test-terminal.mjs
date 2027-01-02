// «Тест терминала» (Т30-1 А, Т31-4 А): тестовая история для проверки терминала с пакетом телефонов test-net-pack
// (как заметка тестировщика приложения, но для Twine). Пакет загружается в историю так же, как окно «Приложение»;
// сверху — экраны проверок (сначала новое в сборке). Движок и оформление ставит migrate-twee.
// Обновлять каждую сборку движка: список проверок — CHECKS ниже, номер сборки — BUILD.
// Запуск (из корня репозитория): npx tsc -p signaly/tools/tsconfig.json
//   node signaly/tests/test-terminal/make-test-terminal.mjs [пакет.sgpack] → signaly/tests/test-terminal/test-terminal.twee
import {createRequire} from 'module';
import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';

const require = createRequire(path.resolve('package.json'));
const here = path.dirname(new URL(import.meta.url).pathname);
const root = path.resolve(here, '../../..');
const tools = path.join(root, '.signaly-tools/src/util/signaly');
const {readSgpack, gameToStory} = require(path.join(tools, 'signaly-app.js'));
const {readCodes, writeCodes} = require(path.join(tools, 'signaly-codes.js'));
const {signalyEngineVersion} = require(path.join(tools, 'signaly-engine.js'));

const BUILD = 'Экспресс С4-4, 02.01.2027 (движок ' + signalyEngineVersion + ')';
const packPath = process.argv[2] || path.join(root, 'src/util/signaly/__tests__/fixtures/app-test-net-pack-p20.sgpack');
const out = path.join(here, 'test-terminal.twee');
const pack = readSgpack(new Uint8Array(fs.readFileSync(packPath)));
const r = gameToStory([], pack.game, Object.keys(pack.files));
// Терминал-07 (Т12 «Раскрытие»): сюжетные файлы — из пакета телефонов последнего релиза signaly-app (в нём они есть, в
// p20 — нет), чтобы окно раскрытого файла показывало текст. Пакета нет — node signaly/tools/app-pack.mjs.
const latestPath = path.join(root, 'signaly/tests/.app-pack/test-net-pack.sgpack');
const latest = fs.existsSync(latestPath) ? readSgpack(new Uint8Array(fs.readFileSync(latestPath))) : null;
const storyBlocks = latest
	? gameToStory([], {...latest.game, blocks: latest.game.blocks.filter(b => b.story && !pack.game.blocks.some(x => x.id === b.id))}, Object.keys(latest.files)).blocks
	: [];

// Личные коды: №N — NNN (№7 Психолог Тест — 777), чтобы проверять «у того, кто ввёл код».
const table = readCodes(r.codesText);
table.people = table.people.map(p => ({...p, pin: p.pin || p.id.repeat(3), raw: undefined}));
const entry = (code, label, actions, answer, title = 'ТЕСТ') => ({
	code, label, decoder: false, who: [], once: '', title, answer, goto: '', denied: '', used: '', when: '', lock: '',
	actions: actions.map(code => ({type: 'code', code})), multiline: false, extra: []
});
table.codes.push(
	entry('T1', 'Тест: +1 взлом у вводящего', ['<<sg-personal-add "hacks" 1>>'], '+1 взлом у того, кто ввёл код. Сейчас у вас: <<= sgPersonal("hacks", _who)>>'),
	entry('T0', 'Тест: взломы 0 у вводящего', ['<<sg-personal-set "hacks" 0>>'], 'Взломы у того, кто ввёл код, — 0.'),
	entry('T5', 'Тест: +5 у №7 (без личного кода)', ['<<sg-personal-add "hacks" 5 "7">>'], '+5 взломов у №7.')
);
const codesText = writeCodes(r.codesText, table);

const back = '\n\n[[← К списку проверок|Начало]]';
const value = expr => `<span class="sg-value"><<= ${expr}>></span>`;
const people = table.people.filter(p => p.phone).map(p => ({num: p.id, name: (JSON.parse(p.phone).name || '').replace(/ Тест$/, '')}));
const personalRows = people
	.map(p => `№${p.num} ${p.name}: ${value(`sgPersonal("hacks", "${p.num}")`)} · за 1 мин: ${value(`sgPersonalWin("hacks", "${p.num}", 1)`)}`)
	.join('\n');

/* Проверки: [пассаж, заголовок в списке, текст экрана]. Сначала — новое в сборке. */
const demoPic = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240"><rect width="320" height="240" fill="#234"/><circle cx="160" cy="100" r="50" fill="#9ab"/><rect x="80" y="165" width="160" height="75" rx="30" fill="#9ab"/></svg>').replace(/'/g, '%27');
// Терминал-12: сигнал и «голос» — короткие тоны внутри истории (папки медиа у «Теста терминала» нет): [Гц, секунд]…, 8 кГц, 8 бит.
function tones(...list) {
	const rate = 8000;
	const data = Buffer.concat(list.map(([hz, sec]) => Buffer.from(Array.from({length: Math.round(rate * sec)}, (_, i) =>
		Math.round(128 + 60 * Math.sin((2 * Math.PI * hz * i) / rate) * Math.min(1, i / 200, (rate * sec - i) / 200))))));
	const head = Buffer.alloc(44);

	head.write('RIFF', 0);
	head.writeUInt32LE(36 + data.length, 4);
	head.write('WAVEfmt ', 8);
	[[16, 16, 4], [20, 1, 2], [22, 1, 2], [24, rate, 4], [28, rate, 4], [32, 1, 2], [34, 8, 2]].forEach(([at, v, n]) => head.writeUIntLE(v, at, n));
	head.write('data', 36);
	head.writeUInt32LE(data.length, 40);
	return 'data:audio/wav;base64,' + Buffer.concat([head, data]).toString('base64');
}
const signalSound = tones([392, 0.2], [523, 0.2], [659, 0.5]);
const voiceSound = tones([196, 1.2], [165, 1.3]);
// Терминал-13 (Т87-6 б): музыка длиннее голоса — слышно, как она затихает после «ЗАКРЫТЬ».
const musicSound = tones([98, 3], [110, 3], [98, 3], [82, 5]);
const sirenSound = tones([520, 0.6], [390, 0.6]);
const netSet = (key, value) => `<<run SgTermNet.set('${key}', ${value})>>`;
// Экспресс Т18: отсеков в пробном пакете нет — свои, нейтральные.
const withRooms = text =>
	[
		text.replace(/\s*$/, ''),
		...[
			{id: 'tt-r1', name: 'Отсек 1', code: 'TT-ROOM-1', status: 'open', byCh: {}, text: 'Проба: описание отсека.'},
			{id: 'tt-r2', name: 'Отсек 2', code: 'TT-ROOM-2', status: 'locked', byCh: {}, text: 'Проба: открылся.'},
			{id: 'tt-r3', name: 'Отсек 3', code: 'TT-ROOM-3', status: 'unknown', byCh: {}},
			{id: 'tt-r4', name: 'Каюта', code: 'TT-ROOM-4', status: 'open', byCh: {}, owner: 'aA', text: 'Проба: каюта.'}
		].map(x => `<<app-room>>${JSON.stringify(x)}<</app-room>>`),
		// Экспресс Т25: задания, которым нужен терминал, — нейтральные
		...[
			{id: 'tt-q1', title: 'Проба: очередь, №1', chapter: 1, who: ['aA'], mode: 'one', picks: 1, open: 'manual', needTerm: true, opt: true},
			{id: 'tt-q2', title: 'Проба: очередь, №7', chapter: 1, who: ['aT'], mode: 'one', picks: 1, open: 'manual', needTerm: true, opt: true}
		].map(x => `<<app-task>>${JSON.stringify(x)}<</app-task>>`)
	].join('\n');
const CHECKS = [
	['new'],
	['Т23 Письма', 'Письма игроков, «цвета», финал на телефонах (движок 61)',
		'Экспресс Т27 (06, 203, 204, 541, 793). «Пробные» — вместо телефонов.\n\n' +
		'<<link "Пробные письма">>' + netSet('letter:aA', "{text: 'Проба: первое письмо. Оно печатается буква за буквой.', at: SgTermNet.now(), acc: 'aA', name: 'Проба 1', num: '1'}") + netSet('letter:aT', "{text: 'Проба: второе письмо.\\nВторая строка.', at: SgTermNet.now(), acc: 'aT', name: 'Проба 7', num: '7'}") +
		'<</link>> · <<link "Сначала">>' + ['letter:aA', 'letter:aT', 'letterback'].map(k => netSet(k, 'null')).join('') + '<<run delete State.variables.sgLetters, Engine.show()>><</link>>\n\n' +
		`<<sg-letters title "ВХОДЯЩИЕ" date "Дата: проба" pause 3 sound "${signalSound}" volume 10 back end>>\n\n` +
		'<<link "Ожидание решения">><<sg-net final wait>><</link>> · <<link "Личное «после»">><<sg-net final after>><</link>> · <<link "Убрать">><<sg-net final off>><</link>>\n\n' +
		'Должно быть: письма — по номерам, внизу каждого «НЕ ДОСТАВЛЕНО»; показаны все — у отправивших на телефоне окно с их письмом, здесь — листать. «Ожидание» — чёрный экран на всех телефонах, кроме телефона мастера.\n\n[[Цвета->Т23а Цвета]]'],
	['Т23а Цвета', '«Цвета»: слово на экране, ответы на телефонах (движок 61)',
		'<<sg-ink title "ПРОБА: КАКИМ ЦВЕТОМ НАПИСАНО?" seconds 15 pause 4>>\n<<sg-ink-row "Жёлтый" ok "Зелёный" color "#22cc44">>\n<<sg-ink-row "Красный" ok "Синий" color "#3366ff">>\n<<sg-ink-row "Синий" ok "Красный" color "#ff3322">>\n<</sg-ink>>\n\n' +
		'<<link "Сначала">><<run delete State.variables.sgInk, Engine.show()>><</link>>\n\n' +
		'Должно быть: на телефонах — названия цветов серым; верно — зелёный экран, неверно — красный. Ответили все или прошло 15 секунд — здесь верный цвет и сколько ответили верно, потом следующее слово. Ушли с экрана — телефоны свободны.'],
	['Т22 Очередь', 'Терминал занят, голосование за музыку, блокировка приложений, «сбой не устранён» (движок 54)',
		'Экспресс Т25 (06, 352, 525, 865, 867, 885, 886). Кнопки ставят то же, что телефоны.\n\n' +
		'ОЧЕРЕДЬ. <<link "№1 — задание у терминала">>' + netSet('taskopen:tt-q1', '{at: SgTermNet.now()}') + '<</link>> · <<link "№7 — тоже">>' + netSet('taskopen:tt-q2', '{at: SgTermNet.now()}') +
		'<</link>> · <<link "№1 закончил">>' + netSet('task:tt-q1', "{st: 'done', acc: 'aA', at: SgTermNet.now()}") + '<</link>> · <<link "Сначала">>' +
		['taskopen:tt-q1', 'taskopen:tt-q2', 'task:tt-q1', 'termbusy'].map(k => netSet(k, 'null')).join('') + '<<run delete State.variables.sgBusy>><</link>>\n' +
		'Должно быть (связь есть, глава начата): на всех телефонах, кроме №1, — «ТЕРМИНАЛ ЗАНЯТ: 1»; «№1 закончил» — занят №7.\n\n' +
		'МУЗЫКА. <<link "Включить плейлист 1">><<sg-mus play folder "Плейлист 1">><</link>> · <<link "Стоп">><<sg-mus stop>><</link>>\n' +
		'Должно быть: через 6 секунд плейлист кончился — на телефонах окно с тремя другими, на терминале справа вверху варианты и отсчёт; итог — здесь, играет выбранный; потом снова голосование, уже без прослушанных.\n\n' +
		'ПОСЛЕ ИГРЫ. <<link "Заблокировать приложения">><<sg-net lock on ask>><</link>> · <<link "Снять">><<sg-net lock off>><</link>>\n' +
		'Должно быть: терминал спросит; «ЗАБЛОКИРОВАТЬ» — приложения закрылись у всех, кроме телефона мастера; «Снять» — открылись.\n\n' +
		'СБОЙ НЕ УСТРАНЁН (здесь минута — 5 секунд). <<link "Сломать">><<set $tt_fault to 1>><</link>> · <<link "Починить">><<set $tt_fault to 2>><</link>>\n' +
		'Должно быть: через 5 с — сбой на телефонах, через 10 — ещё раз, через 15 — тревога, через 25 — сбой и красный экран; починили раньше — остальное не приходит, тревога снята.'],
	['Т22а Красный', 'Экран «устраните поломку»', 'Проба: УСТРАНИТЕ ПОЛОМКУ.\n\n<<link "Починить">><<set $tt_fault to 2>><</link>>'],
	['Т21 Объявления', 'Объявления терминала и таймер (движок 52)',
		'Экспресс Т23 (06, 192, 249, 367, 372, 884).\n\n<<link "Короткое">><<sg-say "Проба короткого">><</link>> · <<link "Длинное с тишиной">><<sg-say "Проба длинного">><</link>> · <<link "С таймером">><<sg-say "Проба таймера">><</link>>\n\n' +
		'Должно быть: короткое — внизу экрана, музыка играет дальше; длинное — на весь экран, музыка затихает, после него 10 секунд тишины; с таймером — через 3 секунды красный отсчёт сверху (20 секунд) и строкой вверху телефонов, работать на экране можно, в конце — надпись на весь экран.\n' +
		'Начинаются по одному: пока звучит одно, остальные ждут.'],
	['Т20 Сцены', 'Сцены: порицание, музыка, синтез (движок 51)',
		'Экспресс Т22 (06, 418, 527, 591, 863). Кнопки ставят то же, что телефоны.\n\n' +
		'<<sg-synth title "Проба: синтез" ask "Запустить?" yes "Да" box "TT-SYNTH" boxvar "$t22add" stock "$t22stock" hand "hacks" seconds 20 step 5 least 5>>\n\n' +
		`<<link "Порицание">>${netSet('shame', `{acc: 'aA', name: 'Проба', role: 'Роль для пробы', photo: "${demoPic}", at: SgTermNet.now()}`)}<</link>> · <<link "Сцена началась">>${netSet('scene', "{st: 'fall', victim: 'aA', at: SgTermNet.now()}")}<</link>> · <<link "Тишина">>${netSet('scene', "{st: 'gone', victim: 'aA', at: SgTermNet.now()}")}<</link>>\n` +
		`<<link "Сведения прочитаны">><<run $sgNet = $sgNet || {}, $sgNet.got = $sgNet.got || {}, $sgNet.got['event|scene-info|'] = 1>><</link>> · <<link "Отдали одну дозу">><<set $t22add to ($t22add || 0) + 1>><</link>> · <<link "Сначала">>${netSet('scene', 'null')}${netSet('shame', 'null')}<<run delete $sgSynth, $t22add = 0, $t22stock = 4, $sgNet && $sgNet.got && delete $sgNet.got['event|scene-info|']>><</link>>\n\n` +
		'Должно быть: «Порицание» — на весь экран снимок, роль, слово и отсчёт, через минуту пропало. «Сведения прочитаны» — появилась строка синтеза; число «сейчас» растёт от «Отдали одну дозу»; «ПРОДОЛЖИТЬ» — полоса до 90 % и назад, каждый раз быстрее. «Тишина» — строка пропала. Музыка сцены — если выбрана в «Строке событий».'],
	['Т19 Отсеки', 'Отсеки и их QR, запрос персонажу (движок 48)',
		'Экспресс Т18 (06, 176, 411, 529, 874, 886). Кнопки ставят то же, что телефоны.\n\n<<sg-rooms columns 3>><</sg-rooms>>\n\n' +
		`<<link "Открыть второй">><<sg-net room "tt-r2" open>><</link>> · <<link "Найден третий">><<sg-net room "tt-r3" locked>><</link>> · <<link "Сначала">>${['tt-r2', 'tt-r3'].map(id => netSet('room:' + id, 'null')).join('')}<</link>>\n` +
		'<<link "Спросить №1">><<sg-net ask "ПРОБА" "Подтвердить?" yes "proba-yes" no "proba-no" to "1">><</link>>\n\n' +
		'Должно быть: неизвестного третьего нет, пока его не нашли; у закрытых — замок; «Открыть второй» — замок пропал, телефонам — уведомление, на экране строки событий — «ОТКРЫТ ОТСЕК». Открытый — окно с описанием и QR на весь экран (30 с); у каюты QR нет. «Спросить» — на телефоне №1 окно с двумя кнопками.'],
	['Т18 Финал', 'Финальное меню и решение (движок 47)',
		'Экспресс Т20 (06, 433, 597, 598, 603). Код 0000000020 в любом поле кода открывает этот экран.\n\n' +
		`<<sg-finale code "0000000020" last "Последняя строка" goto "Т18а Решение">>\n<<sg-finale-row "Вопрос 1" who "Кто отвечает" text "Проба: ответ текстом и голосом." audio "${voiceSound}">>\n<<sg-finale-row "Вопрос 2" text "Проба: ответ только текстом.">>\n<</sg-finale>>\n\n` +
		'<<link "Сначала">><<run delete State.variables.sgFinale, delete State.variables.sgDecision, Engine.show()>><</link>>\n\n' +
		'Должно быть: выбранный вопрос исчезает из списка, голос замолкает по «ДАЛЬШЕ»; вопросы кончились — «Последняя строка» открывает решение.'],
	['Т18а Решение', 'Решение: вопросы персонажам, три исхода, голосование на телефонах (движок 47)',
		'<<sg-decision title "ПРОБНОЕ ГОЛОСОВАНИЕ" minutes 1 o1 "Исход 1" t1 "Описание первого." o2 "Исход 2" t2 "Описание второго." o3 "Исход 3" t3 "Описание третьего.">>\n' +
		[1, 2, 3].map(n => `<<sg-decision-row "Персонаж ${n}" text "Проба: вопрос ${n}" a "Ответ за исход 1" b "Ответ за исход 2" c "Ответ за исход 3">>`).join('\n') +
		'\n<</sg-decision>>\n\n<<link "Сначала">><<run delete State.variables.sgDecision, Engine.show()>><</link>>\n\n' +
		'Должно быть: три вопроса по одному, потом три исхода — ведущий по ответам светится — и минута на голосование с телефонов (в игре — 5). Проголосовали все или вышло время — выбранный остаётся ярким.'],
	['Т17 Ход главы', 'Конец дня, интерлюдия, экран главы (движок 46)',
		'Экспресс Т16 (06, 632, 687, 859, 887). Кнопки ставят то же, что телефоны и пульт.\n\n' +
		`<<link "Завершили все">>${netSet('daydone:1', 'true')}<</link>> · <<link "Интерлюдия">>${netSet('inter', '{n: 1, at: SgTermNet.now()}')}<</link>> · <<link "Интерлюдия окончена">>${netSet('interdone:1', 'true')}<</link>> · ` +
		'<<link "Глава 2">><<sg-net chapter 2>><</link>> · <<link "Глава 1">><<sg-net chapter 1>><</link>> · ' +
		`<<link "Сначала">>${['daydone:1', 'inter', 'interdone:1'].map(k => netSet(k, 'null')).join('')}<<run delete State.variables.sgTicker.dayDone, delete State.variables.sgTicker.dayMsg, delete State.variables.sgTicker.dayAfter>><</link>>\n\n` +
		'Должно быть: «Завершили все» — всё сереет, на экране строки событий — «ДЕНЬ ОКОНЧЕН» (сообщения нет: у главы пробного пакета его текст пуст). «Интерлюдия» — чёрный экран с заголовком; Esc — убрать; «окончена» — цвет вернулся. ' +
		'Экран главы появится, если у неё задан цвет («Приложение» → «Главы» → «Ход главы»); на телефонах — то же.'],
	['Т16 Каскад', 'Каскад поломок (движок 45)',
		'Экспресс Т17 (06, 241, 286, 886, 893).\n\n' +
		`<<sg-cascade every 20 limit 5 miss "cascade-miss" siren "${sirenSound}" volume 40 breaksound "${voiceSound}" fixsound "${signalSound}" soundvolume 60 failtime 5>>\n` +
		Array.from({length: 9}, (_, i) => `<<sg-cascade-row "Система ${i + 1}" event "fix-${i + 1}" code "T16-${i + 1}">>`).join('\n') +
		'\n<</sg-cascade>>\n\n<<link "Заново">><<run setup.signaly.cascadeStart()>><</link>> · ' +
		Array.from({length: 9}, (_, i) => `<<link "Починить ${i + 1}">><<sg-net event "fix-${i + 1}">><</link>>`).join(' · ') +
		' · <<link "Провал мини-игры">><<sg-net event "cascade-miss">><</link>>\n\n' +
		'Должно быть: девять плиток, четыре зелёные; раз в 20 секунд (в игре — минута) ломается случайная; сирена тем тише, чем больше зелёных. Кнопки «Починить» шлют то же событие, что телефон. ' +
		'Починили все — сирена замолчала; сломались все или прошло 5 минут — надпись. Щелчок по красной — QR.'],
	['Т15 Мостик', 'Мостик: разделы файлов плитками, плакаты; сводка главы по щелчку на цикл; системы, находки с кодом (движок 44)',
		'Экспресс Т14, Т15 (06, 860, 423, 886, 890…892, 901, 916…918).\n\n<<sg-bridge title "ФАЙЛЫ" columns 2 audio "true">>\n' +
		'<<sg-systems title "СИСТЕМЫ" columns 1>>\n<<sg-system "Не открыта" var "$t15a">>\n<<sg-system "Требует ремонта" var "$t15b" urgent "$t15b is 1">>\n<<sg-system "Работает" goto "Т13 Разделы">>\n<</sg-systems>>\n' +
		'<<sg-heaps>>\n<<sg-heap "Находка" text "Отсканируйте код с экрана." code "T15" tile "2" once "2">>\n<</sg-heaps>>\n\n' +
		'<<link "Открыть и починить">><<set $t15a to 2>><<set $t15b to 2>><</link>> · <<link "Сломать">><<set $t15b to 1>><</link>> · <<link "Глава 2">><<sg-net chapter 2>><</link>> · <<link "Глава 1">><<sg-net chapter 1>><</link>>\n\n' +
		'<<link "Сводка главы">><<run setup.signaly.dutyOpen()>><</link>>\n\n' +
		'Должно быть: десять плиток, «Реклама» — после «Видео»; без файлов — тусклые; изредка одна плитка мягко гаснет, мерцает или идёт рябью. ' +
		'Опубликовали файл с телефона — его раздел зажигается сам; щелчок — список на том же месте, «НАЗАД» — плитки. ' +
		'«Сводка главы» — по персонажам проценты заданий и файлов главы; выполнили или прочитали на телефоне — растут в открытом окне. ' +
		'«Системы» — серая с белым шумом, красная часто мигает, зелёная открывает экран; «Открыть и починить» — обе зелёные. «Находка» — в девятом разделе, в главе 2 — плиткой, после прочтения — снова в разделе; «ПОКАЗАТЬ КОД» — QR на весь экран 30 секунд.'],
	['Т14 С телефонов', 'Строка событий: кого ждём и «Благодарность» (движок 42)',
		'Терминал-11…13 (06, 748, 927; Т83-14 б, Т85-18…22, Т87-4…6): строка вверху — только на этом экране. Кнопки ниже ставят то же, что телефоны, — можно проверить и без них.\n\n' +
		`<<link "№7 завершил день">>${netSet('dayend:aT', '{ch: 1, at: SgTermNet.now()}')}<</link>> · <<link "№1 завершил день">>${netSet('dayend:aA', '{ch: 1, at: SgTermNet.now()}')}<</link>> · ` +
		`<<link "Завершили все">>${netSet('daydone:1', 'true')}<</link>> · <<link "Сначала">>${netSet('daydone:1', 'null')}${netSet('dayend:aT', 'null')}${netSet('dayend:aA', 'null')}<</link>>\n` +
		`<<link "Благодарность №7">><<run SgTermNet.set('thanksimg', "${demoPic}")>>${netSet('thanks', "{acc: 'aT', name: 'Психолог', num: '7', ch: 1, at: SgTermNet.now(), closed: SgTermNet.now(), shot: true}")}<</link>> · <<link "Благодарность через 5 с (уйти на другой экран)">><<run setTimeout(function () { SgTermNet.set('thanks', {acc: 'aT', name: 'Психолог', num: '7', at: SgTermNet.now(), closed: SgTermNet.now(), shot: false}); }, 5000)>><</link>> · <<link "Глава 2">><<sg-net chapter 2>><</link>> · <<link "Глава 1">><<sg-net chapter 1>><</link>>\n\n` +
		'Должно быть: после «№7 завершил день» на строке — «ЖДЁМ:» и номера остальных, без имён; «Завершили все» — пропало. ' +
		'«Благодарность» — надпись висит одна, пока не нажмут; нажали — окно на весь экран: заголовок, снимок (чёрно-белый, в рамке), имя, фраза, тихая музыка; кнопка «ЗАКРЫТЬ» появляется, когда «голос» (низкий тон, 2,5 с) дочитал; закрыли — музыка затихает за 3 с, строка пуста, второй раз не открыть. ' +
		'Появление — сигнал из трёх нот на любом экране (кнопка «через 5 с»), один раз. Не открыли, а «Завершили все» — окно открывается само. «Сначала», «Благодарность №7», «Глава 2» — открывается само через 5 с (в игре — минута).'],
	['Т13 Разделы', 'Раскрытие по разделам файлов, имя на экранах, плеер записи (движок 39)',
		'Терминал-08 (06, 860 — меняет 838; 836; Т70-6): опубликованные файлы — по разделам файлов (как в телефоне), без имён и номеров персонажей; ' +
		'имя — «Имя на экранах» сюжетного файла (пусто — название блока), в разделе — по дате в мире игры. Ниже — все разделы, потом только «Записи экипажа».\n\n' +
		'<<sg-published headings audio "true">>\n\n---\n\n' +
		'<<sg-published sec "Записи экипажа" headings audio "true" empty "В «ЗАПИСЯХ ЭКИПАЖА» ПОКА ПУСТО">>\n\n' +
		'<<link "Глава 2">><<sg-net chapter 2>><</link>> · <<link "Глава 1">><<sg-net chapter 1>><</link>>\n\n' +
		'Должно быть: файл «М», опубликованный с телефона, — в «Записях экипажа», обычный — в «Архиве», с «Б» в коде — в «Световолновой связи»; ' +
		'заголовка с номером и именем персонажа нет. В окне файла — кнопка «▶ ПРОСЛУШАТЬ ЗАПИСЬ»: нажали — шкала со временем, ' +
		'тянуть — перемотка, щелчок — пауза и снова кнопка. Искажённый файл планшета (у блока «искажён до главы N») здесь не виден, пока глава меньше N.'],
	['Т11 Номер', 'Команды «кому: №7» и «Глава 1» (исправлено)',
		'Замечания к build-44: всё, что адресовано номеру сотрудника («to "7"»), до телефона не доходило — телефон узнаёт только свой id персонажа, а не номер. Теперь терминал добавляет к номеру id (персонажей знает центр). «Глава 1» после «Глава 2» телефоны пропускали — теперь глава с терминала, как с пульта, меняется и назад.\n\n' +
		'<<link "Только №7">><<sg-net notify "ТЕРМИНАЛ" "Только Психологу" to "7">><</link>> · <<link "№7 — в строку, 1 проход">><<sg-net notify "ТЕРМИНАЛ" "Один проход — только №7" ticker repeat 1 to "7">><</link>>\n' +
		'<<link "Сбой экрана у №7">><<sg-net glitch "Сбой экрана" to "7">><</link>> · <<link "Снять сбои">><<sg-net fix "">><</link>>\n' +
		'<<link "Глава 2">><<sg-net chapter 2>><</link>> · <<link "Глава 1">><<sg-net chapter 1>><</link>>\n\n' +
		'Должно быть: уведомление, строка и сбой — только на 555555 (Психолог, №7), на 111111 — нет; «Глава 2», потом «Глава 1» — у всех телефонов снова глава 1.'],
	['prev'],
	['Т1 Личные', '1. Личные переменные «у каждого своя» с терминала',
		`Личная $hacks («Взломы»): у каждого персонажа своё значение (центр — «var:hacks@id»). Начальное у №7 — 1, максимум у №7 — 5 (окно «Переменные»).\n\n${personalRows}\n\n` +
		'<<link "+1 у №7 (Психолог)">><<sg-personal-add "hacks" 1 "7">><</link>> · <<link "−1 у №7">><<sg-personal-add "hacks" -1 "7">><</link>> · ' +
		'<<link "+1 у №1 (Инженер)">><<sg-personal-add "hacks" 1 "1">><</link>> · <<link "+1 у всех">><<sg-personal-add "hacks" 1 "all">><</link>> · ' +
		'<<link "Записать 0 у всех">><<sg-personal-set "hacks" 0 "all">><</link>>\n\n' +
		'Должно быть: на телефоне 555555 (Психолог, тестировщик) в шапке растут «ВЗЛОМЫ» (не выше 5) и «ЗА 1 МИН»; у Инженера (111111) — своё значение; на пульте мастера «ИГРА» → «ЛИЧНЫЕ ПЕРЕМЕННЫЕ» — те же числа. Числа здесь обновляются сами.'],
	['Т2 Код', '2. Код терминала «+1 у того, кто ввёл» (личный код)',
		'Введите код T1 — терминал спросит личный код (№7 — 777, №1 — 111). +1 взлом у того, чей личный код. T0 — записать 0 у вводящего, T5 — +5 у №7 без личного кода.\n\n<<sg-code button "ВВОД" table>>\n<</sg-code>>\n\n' +
		`Сейчас: ${personalRows.split('\n').slice(-1)[0]}\n\nДолжно быть: после T1 с кодом 777 у Психолога +1 (телефон 555555, шапка), у других — без изменений.`],
	['Т3 Условия', '3. Условия sgPersonal и «за N минут» (окно «События»)',
		'Два события терминала (окно «События», условие «Личная переменная сотрудника»):\n— «ПСИХОЛОГ: 3 ВЗЛОМА» — когда у №7 взломов не меньше 3 (sgPersonal("hacks", "7") gte 3), один раз;\n— «2 ВЗЛОМА ЗА МИНУТУ» — когда у №7 за 1 минуту прибавилось не меньше 2 (sgPersonalWin("hacks", "7", 1) gte 2), снова — после остывания.\n\n' +
		'<<link "+1 у №7">><<sg-personal-add "hacks" 1 "7">><</link>> · <<link "Записать 0 у №7">><<sg-personal-set "hacks" 0 "7">><</link>>\n\n' +
		`№7: ${value('sgPersonal("hacks", "7")')} · за 1 мин: ${value('sgPersonalWin("hacks", "7", 1)')}\n\nДолжно быть: два быстрых «+1» — окно «2 ВЗЛОМА ЗА МИНУТУ»; при 3 — окно «ПСИХОЛОГ: 3 ВЗЛОМА». На телефоне 555555 — авария «ПЕРЕГРЕВ» от правила центра (3 взлома за минуту), COOL — снять.`],
	['Т4 Без связи', '4. Прибавка без связи',
		'Ctrl+Shift+N → «ОТКЛЮЧИТЬ» (огонёк в углу станет серым/красным). Нажмите «+1 у №7» два раза — число здесь растёт сразу, в окне «Сеть» — «ждут отправки: 2». Подключите снова (адрес центра) — на телефоне 555555 «ВЗЛОМЫ» +2.\n\n' +
		`<<link "+1 у №7">><<sg-personal-add "hacks" 1 "7">><</link>>\n\n№7: ${value('sgPersonal("hacks", "7")')}`],
	['Т5 Строка', '5. Бегущая строка с терминала (галочка «в бегущую строку»)',
		'<<link "Всем — в строку">><<sg-net notify "ТЕРМИНАЛ" "Тест бегущей строки — всем" ticker>><</link>>\n' +
		'<<link "№7 — в строку, 1 проход">><<sg-net notify "ТЕРМИНАЛ" "Один проход — только №7" ticker repeat 1 to "7">><</link>>\n' +
		'<<link "Всем — обычным окном">><<sg-net notify "ТЕРМИНАЛ" "Обычное уведомление">><</link>>\n\n' +
		'Должно быть: первые два — строкой под шапкой (нажатие — текст целиком), второе — один проход и только у 555555; третье — окном. Убрать строку — код NEWS0 на телефоне.'],
	['Т6 Формы', '6. Формы Twine (проверить в программе)',
		'В программе «Twine СИГНАЛЫ» с этой историей (импорт test-terminal.twee):\n' +
		'— «Переменные» → $hacks: «У каждого своя (личная)», таблица «Персонаж — Начальное — Максимум».\n' +
		'— «Приложение» → «Шапка и меню»: «Размер шапки», «В шапке не больше N показателей», во второй строке «-» — без второй строки; у показателя — «За N минут».\n' +
		'— «Приложение» → «Сеть и события» → «Уведомления»: картинка, mp3, «Играть сразу», «В бегущую строку», проходы, «Уходит из строки», «Сохранять», папка; ниже — «Бегущая строка» (скорость, цвет, K, реклама).\n' +
		'— «События» → условие на телефонах «общая переменная» с $hacks: «За N минут», «Чья личная», в действиях «Кому» — «Тому, у кого сработало»; действие «Убрать из бегущей строки»; у «Аварии» — «Только этому телефону».\n' +
		'— «Коды» → код телефона: «После ввода», у условия «когда» — «За N минут» и «Чья личная»; персонаж — «Тестировщик».\n' +
		'— Ссылка или код терминала → действие «Личная переменная»; «Телефонам: уведомление» → «В бегущую строку»; условие → «Личная переменная сотрудника».'],
	['old'],
	['Т7 Уведомления', '7. Связь с центром и уведомления',
		`Связь: ${value('window.SgTermNet && SgTermNet.on ? "есть — " + SgTermNet.url : "нет (Ctrl+Shift+N)"')}\n\n` +
		'<<link "Уведомление всем">><<sg-net notify "ТЕРМИНАЛ" "Проверка связи">><</link>> · <<link "Только №7">><<sg-net notify "ТЕРМИНАЛ" "Только Психологу" to "7">><</link>>\n\n' +
		'Должно быть: огонёк в углу зелёный; уведомление на всех телефонах; второе — только на 555555.'],
	['Т8 Общие', '8. Общие переменные (терминал и телефоны)',
		`Энергия $power: ${value('$power')} · Шлюз $open: ${value('$open')} · Нагрев $heat: ${value('$heat')}\n\n` +
		'<<link "Энергия +1">><<set $power += 1>><</link>> · <<link "Энергия −1">><<set $power -= 1>><</link>> · <<link "Шлюз открыть/закрыть">><<set $open to !$open>><</link>>\n\n' +
		'Должно быть: в шапке телефонов «ЭНЕРГИЯ» и «ШЛЮЗ» меняются; код POW+ на телефоне — здесь +1.'],
	['Т9 Команды', '9. Сбой, глава, авария, событие правил',
		'<<link "Сбой экрана у №7">><<sg-net glitch "Сбой экрана" to "7">><</link>> · <<link "Снять сбои">><<sg-net fix "">><</link>>\n' +
		'<<link "Глава 2">><<sg-net chapter 2>><</link>> · <<link "Глава 1">><<sg-net chapter 1>><</link>>\n' +
		'<<link "Авария">><<sg-net alarm "ТРЕВОГА" "Тест аварии">><</link>> · <<link "Отбой">><<sg-net alarm off>><</link>>\n' +
		'<<link "Событие «breach» (правило «Пробой»)">><<sg-net event "breach">><</link>>\n\n' +
		'Должно быть: сбой только у 555555; глава меняется у всех; авария с сиреной и отбой; событие — правило центра «Пробой».'],
	['Т10 С телефона', '10. С телефона на терминал',
		`Код HACK с телефонов: ${value('setup.phone("code", "HACK")')} раз · с №7: ${value('setup.phone("code", "HACK", "7")')} · фраза «сигнал терминалу»: ${value('setup.phone("code", "сигнал терминалу")')}\n\n` +
		'Должно быть: код HACK на телефоне — счёт растёт; фраза «сигнал терминалу» голосом — окно «УСЛЫШАНО С ТЕЛЕФОНА».']
];

let list = `ТЕСТ ТЕРМИНАЛА — сборка: ${BUILD}\nПакет телефонов: test-net-pack из релиза signaly-app (П20). Центр — мастерский телефон; терминал: Ctrl+Shift+N → адрес центра или «QR камерой».\n\n`;
const screens = [];
let x = 200;
let num = 0;

CHECKS.forEach(c => {
	if (c[0] === 'new') {
		list += 'НОВОЕ В СБОРКЕ:\n';
	} else if (c[0] === 'prev') {
		list += '\nСБОРКА 40 (подтвердить):\n';
	} else if (c[0] === 'old') {
		list += '\nРАНЬШЕ (подтвердить):\n';
	} else {
		// номера — по порядку в списке (Т32-2 А: новое наверху, старое ниже)
		const title = ++num + '. ' + c[1].replace(/^\d+\. /, '');
		list += `[[${title}|${c[0]}]]\n`;
		screens.push(`:: ${c[0]} {"position":"${x},200","size":"100,100"}\n${c[1].replace(/^\d+\. /, '').toUpperCase()}\n\n${c[2]}${back}\n`);
		x += 125;
	}
});

const events = [
	// Экспресс Т25 (06, 865; дословно — 17д): шаги «сбой не устранён» — события терминала: починили раньше срока — шаг не придёт
	[':: Сбой 1 [sg-event] {"position":"575,400","size":"100,100"}', '<<sg-event repeat stay delay 5 $tt_fault is 1>>\n<<sg-event-do>><<sg-net glitch "Сбой экрана">><</sg-event-do>>', ''],
	[':: Сбой 2 [sg-event] {"position":"700,400","size":"100,100"}', '<<sg-event repeat stay delay 10 $tt_fault is 1>>\n<<sg-event-do>><<sg-net glitch "Сбой экрана">><</sg-event-do>>', ''],
	[':: Сбой 3 [sg-event] {"position":"825,400","size":"100,100"}', '<<sg-event repeat stay delay 15 $tt_fault is 1>>\n<<sg-event-do>><<sg-net alarm "ТРЕВОГА" "Проба: поломка не устранена">><</sg-event-do>>', ''],
	[':: Сбой 5 [sg-event] {"position":"950,400","size":"100,100"}', '<<sg-event repeat stay delay 25 $tt_fault is 1>>\n<<sg-event-do>><<sg-net glitch "Сбой экрана">><<sg-net event "tt-dark">><<goto "Т22а Красный">><</sg-event-do>>', ''],
	[':: Сбой устранён [sg-event] {"position":"1075,400","size":"100,100"}', '<<sg-event repeat stay $tt_fault is 2>>\n<<sg-event-do>><<sg-net alarm off>><<sg-net fix "">><<if passage() is "Т22а Красный">><<goto "Т22 Очередь">><</if>><</sg-event-do>>', ''],
	[':: Событие 3 взлома [sg-event] {"position":"200,400","size":"100,100"}', '<<sg-event popup title "ТЕРМИНАЛ" sgPersonal("hacks", "7") gte 3>>', 'ПСИХОЛОГ: 3 ВЗЛОМА (условие sgPersonal).'],
	[':: Событие 2 за минуту [sg-event] {"position":"325,400","size":"100,100"}', '<<sg-event popup repeat title "ТЕРМИНАЛ" sgPersonalWin("hacks", "7", 1) gte 2>>', '2 ВЗЛОМА ЗА МИНУТУ (условие sgPersonalWin, «за 1 мин»).'],
	[':: Событие с телефона [sg-event] {"position":"450,400","size":"100,100"}', '<<sg-event popup title "ТЕРМИНАЛ" setup.phone("code", "сигнал терминалу") gt 0>>', 'УСЛЫШАНО С ТЕЛЕФОНА: «сигнал терминалу».']
];

const passage = (name, tags, text, pos) => `:: ${name}${tags.length ? ` [${tags.join(' ')}]` : ''} {"position":"${pos}","size":"100,100"}\n${text.replace(/\s+$/, '')}\n`;
const twee = [
	':: StoryTitle\nТест терминала\n',
	`:: StoryData\n${JSON.stringify({ifid: 'B3F0C5E2-7A41-4C8E-9D2B-5A1E3C7F4D20', format: 'SugarCube', 'format-version': '2.37.3', start: 'Начало', 'tag-colors': {'app-block': 'blue', 'app-settings': 'purple'}, zoom: 1}, null, 2)}\n`,
	':: StoryScript [script]\n',
	':: StoryStylesheet [stylesheet]\nbody { background: #000; display: block; }\n/* Терминал-11: окно от верха экрана — строка событий (экран Т14) видна целиком */\n#story { margin: 0 0 0 18em; }\n#ui-bar.stowed ~ #story { margin-left: 4em; }\n#passages { box-sizing: border-box; height: 100vh; margin: 0; max-width: none; overflow: auto; padding: 20px; width: auto; }\n',
	passage('StoryInit', [], r.initText ?? '', '0,0'),
	passage('Начало', [], list, '0,200'),
	passage('Приложение', ['app-settings'], withRooms(r.settingsText), '0,400'),
	passage(
		'Объявления',
		['sg-announce'],
		`<<sg-announce "Проба короткого" manual text "Проба: короткое объявление." view line audio "${voiceSound}">>\n` +
			`<<sg-announce "Проба длинного" manual text "Проба: длинное объявление." audio "${voiceSound}" music pause>>\n` +
			'<<sg-announce "Проба таймера" manual text "Проба: сейчас начнётся отсчёт." seconds 3 timer 20 timerat 3 timertext "ПРОБНЫЙ ОТСЧЁТ" timerend "ВРЕМЯ ВЫШЛО">>\n' +
			'<<sg-announce "Проба события" event "tt-say" text "Проба: по событию телефона." seconds 2 view line>>',
		'0,600'
	),
	passage('Коды', ['sg-codes'], codesText, '0,550'),
	passage('Музыка', ['sg-music'], '<<sg-music volume 40 spin 0.8 auto vote 3 votesec 20 votetitle "ПРОБА: МУЗЫКА">>\n' + [1, 2, 3, 4].map(n => `<<sg-folder "Плейлист ${n}" section ambient>>\n<<sg-track "Трек ${n}" "${tones([200 + 60 * n, 3], [240 + 60 * n, 3])}">><</sg-track>>`).join('\n'), '0,650'),
	passage('Строка событий', ['sg-ticker'], '<<sg-ticker screen "Т14 С телефонов" height 48 size 22 speed 60 pause 2 hold 2 change 0.5 mode fade order "new,general,seen">>\n<<sg-news "Обычное">><<sg-text>>Обычное сообщение строки<</sg-news>>\n' +
		`<<sg-phones music "${musicSound}" musicvolume 40 late 5 voice "${voiceSound}" voicevolume 100 signal "${signalSound}" signalvolume 100 phrase "Проверка фразы под снимком">>`, '0,700'),
	...r.blocks.map((b, i) => passage(b.name, ['app-block'], b.text, `${700 + (i % 6) * 125},550`)),
	...storyBlocks.map((b, i) => passage(b.name, ['app-block'], b.text, `${700 + (i % 6) * 125},700`)),
	...screens,
	...events.map(([h, ev, t]) => `${h}\n${ev}\n${t}\n`)
].join('\n\n');

fs.writeFileSync(out, twee);
execFileSync('node', [path.join(root, '.signaly-tools/signaly/tools/migrate-twee.js'), out, out], {stdio: 'inherit'});
console.log('ok', out);
