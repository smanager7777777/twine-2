import {parseAction} from '../../../../src/util/signaly/signaly-actions';
import {annotate, choiceFor} from '../annotate';
import {chaptersOf, readChapters, writeChapters} from '../chapters';
import {condCode, parseCond, writeCond} from '../cond';
import {addBranch, duplicatePart, insertPart, movePart, pathAt, removeBranch, removePart, setBranchExpr, stepPart} from '../edit';
import {actionPhrase, condPhrase, emptyDict, partHint, partName} from '../names';
import {codeBits, linkOf, Part, partAt, parseParts, rawOf, walk, writeBoxHead} from '../parts';
import {setupFor} from '../satisfy';
import {isScreen, readTwee, writePassage, writeTwee} from '../story-file';

const room = `<div class="t-head">ШЛЮЗ</div><div class="t-room"><div class="t-photo"><<sg-image "media/img/a.jpg" width 480>></div><div class="t-about"><<if $door gte 2>>Дверь открыта.<<elseif $door is 1>>Почти.<<else>>''ЗАКРЫТО''

Нажимайте по порядку.

<<sg-order ok "Дальше." bad "Сначала.">>
<<sg-order-row "Третья" 3>>
<<sg-order-row "Первая" 1>>
<<sg-order-row "Вторая" 2>>
<<sg-order-done>><<set $door to 1>><<sg-net event "door">><<goto "Шлюз">>
<</sg-order>><</if>>
<<sg-roomcode "r1">></div></div><div class="t-foot">[[НАЗАД|Мостик]]</div>`;

const join = (text: string, parts: Part[]) => parts.map(p => rawOf(text, p)).join('');

describe('разбор экрана на детали', () => {
	it('детали вместе дают текст буква в букву, на каждом уровне', () => {
		const parts = parseParts(room);

		expect(join(room, parts)).toBe(room);
		walk(parts, part => part.slots?.forEach(s => expect(join(room, s.parts)).toBe(room.slice(s.from, s.to))));
	});

	it('узнаёт рамки, ветки, блоки и ссылки; кода не остаётся', () => {
		const parts = parseParts(room);
		const about = partAt(parts, '1._.1')!;
		const lock = partAt(parts, '1._.1._.0')!;

		expect(parts.map(p => p.type)).toEqual(['box', 'box', 'box']);
		expect(about.cls).toBe('t-about');
		expect(lock.slots!.map(s => s.key)).toEqual(['if0', 'if1', 'else']);
		expect(lock.slots!.map(s => s.expr)).toEqual(['$door gte 2', '$door is 1', undefined]);
		expect(partAt(parts, '1._.1._.0.else.2')!.block).toBe('order');
		expect(partAt(parts, '2._.0')!.type).toBe('link');
		expect(codeBits(room)).toEqual([]);
	});

	it('непонятное — вставкой кода и в счётчике', () => {
		const text = 'Текст <<for _i range $list>>x<</for>> <<if $a.b>>y<</if>> <<run f()>>';

		expect(codeBits(text).map(b => b.kind)).toEqual(['вставка <<for>>', 'условие', 'действие <<run>>']);
		expect(join(text, parseParts(text))).toBe(text);
	});

	it('рамка: вид, имя, отступ и размер — деталь; прочий стиль — код', () => {
		const part = parseParts('<div class="t-mid" style="padding-top:0.5em;font-size:1.4em">a</div>')[0];

		expect(part).toMatchObject({cls: 't-mid', pad: 0.5, size: 1.4, type: 'box'});
		expect(writeBoxHead(part)).toBe('<div class="t-mid" style="padding-top:0.5em;font-size:1.4em">');
		expect(writeBoxHead(parseParts('<div class="t-mid" style="padding-top:0">a</div>')[0])).toBe('<div class="t-mid" style="padding-top:0">');
		expect(parseParts('<div style="top:1px">a</div>')[0].type).toBe('code');
		expect(parseParts('<div class="t-mid" id="x">a</div>')[0]).toMatchObject({type: 'box', cls: 't-mid', id: 'x'});
	});

	it('отступы по краям текста — отдельно, действия подряд — одной деталью', () => {
		const text = 'Строка\n\n[[А|Б]]\n<<set $a to 1>><<goto "Б">>';

		expect(parseParts(text).map(p => p.type)).toEqual(['text', 'gap', 'link', 'gap', 'do']);
		expect(parseParts(text)[4].actions!.map(a => a.type)).toEqual(['set', 'goto']);
	});
});

describe('условия', () => {
	const same = [
		'$a gte 2 and setup.phone("event", "x") gt 0',
		'setup.ch() gte 3',
		'$a is 1 or $b is 2 and $c is 3',
		'($a is 1 or $b is 2) and $c is 3',
		'$fail % 10 is 1 and $sys is 1',
		'passage() isnot "Экран и ещё"',
		'setup.visits("А and Б") gte 3',
		'not (setup.ch() is 2)'
	];

	it.each(same)('%s — читается и пишется', expr => {
		const node = parseCond(expr);

		expect(condCode(node)).toEqual([]);
		expect(parseCond(writeCond(node))).toEqual(node);
	});

	it('старшинство «и» и «или» — как в игре', () => {
		expect(parseCond('$a or $b and $c')).toMatchObject({kind: 'group', join: 'or', items: [{kind: 'simple'}, {kind: 'group', join: 'and'}]});
		expect(writeCond(parseCond('($a or $b) and $c'))).toBe('($a or $b) and $c');
	});

	it('фразой', () => {
		const dict = {...emptyDict, vars: {door: 'Дверь'}, events: {go: 'Старт'}};

		expect(condPhrase(parseCond('$door gte 2 and setup.phone("event", "go") gt 0'), dict)).toBe('«Дверь» не меньше 2 и пришло событие «Старт»');
		expect(condPhrase(parseCond('setup.ch() gte 3'), dict)).toBe('идёт глава не меньше 3');
	});
});

describe('правка деталей', () => {
	it('перестановка: отступы на местах, остальное буква в букву', () => {
		const text = 'А\n\n[[Б|Б]]\n[[В|В]]';
		const moved = movePart(text, '4', '0', 'before');

		expect(moved.text).toBe('[[В|В]]\n\nА\n[[Б|Б]]');
		expect(pathAt(moved.text, moved.at)).toBe('0');
		expect(stepPart(text, '2', 1).text).toBe('А\n\n[[В|В]]\n[[Б|Б]]');
		expect(stepPart(text, '0', -1).text).toBe(text);
	});

	it('в другую зону', () => {
		const text = '<div class="t-box">А</div>\n[[Б|Б]]';
		const inside = movePart(text, '2', '0._.0', 'after');

		expect(inside.text).toBe('<div class="t-box">А\n[[Б|Б]]</div>');
		expect(pathAt(inside.text, inside.at)).toBe('0._.2');
		expect(movePart(inside.text, '0._.2', '0', 'after').text).toBe('<div class="t-box">А</div>\n[[Б|Б]]');
		expect(movePart(text, '0', '0._.0', 'after').text).toBe(text);
	});

	it('добавить, копия, убрать', () => {
		const text = '<div class="t-foot">[[А|А]]</div>';

		expect(insertPart(text, '0._', undefined, '[[Б|Б]]').text).toBe('<div class="t-foot">[[А|А]] · [[Б|Б]]</div>');
		expect(insertPart('А\n', '', undefined, 'Б').text).toBe('А\nБ\n');
		expect(insertPart('', '', undefined, 'Б')).toEqual({text: 'Б', at: 0});
		expect(insertPart('А', '', 0, '[[Б|Б]]').text).toBe('[[Б|Б]]\nА');
		expect(duplicatePart('[[А|А]]\nБ', '0').text).toBe('[[А|А]]\n[[А|А]]\nБ');
		expect(removePart('А\n\n[[Б|Б]]\nВ', '2').text).toBe('А\n\nВ');
		expect(removePart('[[Б|Б]]\nВ', '0').text).toBe('В');
		expect(removePart('В\n[[Б|Б]]', '2').text).toBe('В');
	});

	it('ветки условия', () => {
		const text = '<<if $a>>А<<else>>Б<</if>>';

		expect(setBranchExpr(text, '0', 'if0', '$b gte 2')).toBe('<<if $b gte 2>>А<<else>>Б<</if>>');
		expect(addBranch(text, '0', '$c', 'В')).toBe('<<if $a>>А<<elseif $c>>В<<else>>Б<</if>>');
		expect(addBranch('<<if $a>>А<</if>>', '0', undefined, 'Б')).toBe(text);
		expect(removeBranch('<<if $a>>А<<elseif $c>>В<<else>>Б<</if>>', '0', 'if1')).toBe(text);
		expect(removeBranch('<<if $a>>А<<elseif $c>>В<<else>>Б<</if>>', '0', 'if0')).toBe('<<if $c>>В<<else>>Б<</if>>');
		expect(removeBranch(text, '0', 'if0')).toBe('Б');
		expect(removeBranch('<<if $a>>А<<else>>Б<<if $x>>1<<else>>2<</if>><</if>>', '0', 'else')).toBe('<<if $a>>А<</if>>');
	});
});

describe('показ и проба', () => {
	it('метки деталей; действия молчат; видна выбранная ветка', () => {
		const a = annotate(room);

		expect(a.shown).toEqual({'1._.1._.0': 'else'});
		expect(a.text).toContain('<div class="t-about" data-kk="1._.1">');
		expect(a.text).not.toContain('Дверь открыта.');
		expect(annotate(room, {'1._.1._.0': 'if0'}).text).toContain('Дверь открыта.');
		expect(annotate('<<sg-sound "a.mp3" volume 9>><<set $x to 1>><<goto "Б">>').text).toBe('<<set $x to 1>>');
		expect(choiceFor('1._.1._.0.if1.0')).toEqual({'1._.1._.0': 'if1'});
	});

	it('системы и кучи рисуются внутри «Файлов борта» — между ними нет меток', () => {
		const a = annotate('<<sg-bridge title "А">>\n<<sg-systems title "Б">>\n<<sg-system "В" var "$v">>\n<</sg-systems>>\n<<sg-heaps sec 9>>\n<<sg-heap "Г" text "т">>\n<</sg-heaps>>\nТекст');

		expect(a.text).toMatch(/^<span class="kk" data-kk="0"><<sg-bridge[^]*<<sg-systems[^]*<<sg-heaps[^]*<\/sg-heaps>><\/span>\n<span class="kk kk-in" data-kk="6">Текст/);
		expect(a.inside).toEqual([{owner: '0', path: '2', selector: '.sg-bridge-part:nth-child(2)'}]);
		expect(annotate('<<sg-systems title "Б">>\n<</sg-systems>>').text).toContain('data-kk="0"');
	});

	it('что поставить, чтобы деталь была видна', () => {
		expect(setupFor(parseParts(room), '1._.1._.0.else.2').vars).toEqual({door: 2});
		expect(setupFor(parseParts('<<if setup.phone("event", "x") gt 0 and $a gte 3>>А<</if>>'), '0.if0.0')).toMatchObject({vars: {a: 3}, got: {'event|x|': 1}});
	});
});

describe('фразы', () => {
	it('деталь и действия словами', () => {
		const text = '<<link "Пуск">><<set $a to 1>><<sg-net event "go">><<goto "Б">><</link>>';
		const [part] = parseParts(text);

		expect(partName(part)).toBe('Кнопка');
		expect(partHint(text, part, emptyDict)).toBe('Пуск');
		expect(linkOf(text, part)!.actions.map(a => actionPhrase(a, emptyDict))).toEqual([
			{what: '$a = 1', whom: 'терминал'},
			{what: 'сообщить событие «go»', whom: 'всем телефонам'},
			{what: 'перейти на экран «Б»', whom: 'терминал'}
		]);
	});
});

describe('детали Конструктора-02', () => {
	const film = '<<sg-after-video "Дом" event "end">><<sg-video "media/video/a.mp4" width 960 autoplay>><div class="sg-video-text n2-sub">Текст.</div>\n<<link "ВЫКЛ">><<sg-net event "end" once>><<goto "Дом">><</link>>\nНашли <span class="sg-value"><<= setup.marked("Своё")>></span> из 8';
	const event = '<<sg-event repeat stay passage() is "База" and setup.phoneNew("event", "gate")>>\n<<sg-event-do>><<sg-mark "Своё" "1">><<sg-record "f1">><<sg-got "x" send>><</sg-event-do>>';

	it('кода не остаётся', () => {
		expect(codeBits(film)).toEqual([]);
		expect(codeBits(event)).toEqual([]);
		expect(codeBits('<<sg-event setup.musicOn() and $a gt 0>>')).toEqual([]);
	});

	it('фразами', () => {
		const dict = {...emptyDict, files: {f1: 'Дневник'}};
		const phrase = (path: string, text: string) => partAt(parseParts(text), path)!.actions!.map(a => actionPhrase(a, dict));

		expect(phrase('0', film)).toEqual([{what: 'после видео — экран «Дом» и событие «end» (один раз)', whom: 'терминал и все телефоны'}]);
		expect(phrase('2', event).map(p => p.what)).toEqual(['отметить «1» в списке «Своё»', 'открыть запись «Дневник» на терминале', 'сделать вид, что пришло событие «x»']);
		expect(partName(parseParts(film)[2])).toBe('Текст вместо видео');
		expect(condPhrase(parseCond('setup.phoneNew("event", "gate")'), dict)).toBe('пришло событие «gate» — каждый раз заново');
		expect(condPhrase(parseCond('setup.marked("Своё") gte 3 and not setup.musicOn()'), dict)).toBe('в списке «Своё» отмечено не меньше 3 и музыка не играет');
	});

	it('проба ставит отметки и музыку', () => {
		const text = '<<if setup.marked("Своё") gte 2 and setup.musicOn()>>да<<else>>нет<</if>>';

		expect(setupFor(parseParts(text), '0.if0.0')).toMatchObject({marks: {Своё: ['проба 1', 'проба 2']}, unknown: [], vars: {sgMusic: {playing: true}}});
		expect(setupFor(parseParts('<<if setup.marked("Своё", "1") gt 0>>да<</if>>'), '0.if0.0').marks).toEqual({Своё: ['1']});
	});
});

describe('детали Конструктора-03', () => {
	const rows = '<<sg-message "1-А" to "Второй" code "42" on "msg-1">>\n';
	const post = `<<if setup.ch() gte 3>><<sg-messages head "А" gap>>\n<</sg-messages>><<else>><<sg-messages head "Б">>\n${rows}<</sg-messages>><</if>>`;
	const scale = '<<sg-scale "Готово">>\n<<sg-scale-row after "go" from 0 to 9 speed 1>>\n<<sg-scale-row chapter 2 from 9 to 0 speed 1>>\n<</sg-scale>>';

	it('экран из них — без кода; условие в плитке тоже проверяется', () => {
		[post, scale, '<<sg-names columns 2>>\nПервый\n<</sg-names>>', '<<sg-nth var "$n">>\n<<sg-nth-row "Раз">>\n<</sg-nth>>', '<<if setup.messages() is 0>>тихо<</if>>'].forEach(t => expect([t, codeBits(t)]).toEqual([t, []]));
		expect(codeBits('<<sg-systems>>\n<<sg-system "А" blink "setup.messages() gt 0">>\n<</sg-systems>>')).toEqual([]);
		expect(codeBits('<<sg-systems>>\n<<sg-system "А" blink "setup.x()">>\n<</sg-systems>>')).toHaveLength(1);
	});

	it('фразы и названия', () => {
		expect(condPhrase(parseCond('setup.ch() gte 2 and setup.messages() gt 0'), emptyDict)).toBe('идёт глава не меньше 2 и есть новые сообщения');
		expect(condPhrase(parseCond('setup.messages() is 0'), emptyDict)).toBe('новых сообщений нет');
		expect(partName(parseParts(scale)[0])).toBe('Шкала');
	});

	it('при правке видны и строки, заданные в другом варианте этого экрана', () => {
		expect(annotate(post, {'0': 'if0'}).text).toContain(`<<sg-messages head "А" gap>>\n${rows}<</sg-messages>>`);
		expect(annotate(post, {'0': 'else'}).text).toContain(`<<sg-messages head "Б">>\n${rows}<</sg-messages>>`);
		expect(annotate('<<sg-messages>>\n<</sg-messages>>').text).toBe('<span class="kk" data-kk="0"><<sg-messages>>\n<</sg-messages>></span>');
	});

	it('проба детали: сообщения пришли, событие шкалы — тоже', () => {
		expect(setupFor(parseParts(post), '0.else.0', post)).toMatchObject({messages: true, unknown: []});
		expect(setupFor(parseParts(scale), '0', scale).got).toEqual({'event|go|': 1});
		expect(setupFor(parseParts('<<if setup.messages() is 0>>тихо<</if>>'), '0.if0.0').messages).toBe(false);
	});
});

describe('детали Конструктора-04', () => {
	const inbox = '<<sg-inbox none "Пусто.">>\n<<sg-inbox-row "А" after "in-1" record "f1">>\n<<sg-inbox-row "Б" after "in-2" goto "Дом">>\n<</sg-inbox>>';

	it('экран из них — без кода; условие другого вопроса тоже проверяется', () => {
		[
			inbox,
			'<<sg-silence seconds 60 phones "ТИХО" on "a" off "b" goto "Дом">>',
			'<<if setup.trip("tr") is "wait">>ждём<<elseif setup.trip("tr") is "">>дома<</if>>',
			'<span class="sg-value"><<= setup.tripReady("tr")>></span>',
			'<<sg-event stay setup.phone("event", "x") gt 0 and setup.calm() and setup.turn(1, 3)>>\n<<sg-event-do>><<sg-sheet "k1" "k2">><</sg-event-do>>\n',
			'<<link "А">><<sg-decision-again "Дом">><</link>><<sg-net final after vote>>',
			'<<sg-decision title "?">>\n<<sg-decision-row "А" text "Б" alt "В" when "$x is 1">>\n<</sg-decision>>',
			'<<sg-heaps>>\n<<sg-heap "А" text "Б" code "1" ready 3 early "В">>\n<</sg-heaps>>'
		].forEach(t => expect([t, codeBits(t)]).toEqual([t, []]));
		expect(codeBits('<<sg-decision title "?">>\n<<sg-decision-row "А" text "Б" alt "В" when "setup.x()">>\n<</sg-decision>>')).toHaveLength(1);
	});

	it('фразы', () => {
		const dict = {...emptyDict, sheets: {k1: 'Лист 1'}, trips: {tr: 'Шахта'}};
		const doing = (t: string) => actionPhrase(parseAction(t), dict).what;

		expect(condPhrase(parseCond('setup.phone("event", "x") gt 0 and setup.calm()'), dict)).toBe('пришло событие «x» и открыт обычный экран (его можно перебить)');
		expect(condPhrase(parseCond('setup.trip("tr") is "wait"'), dict)).toBe('экспедиция «Шахта» — собираются');
		expect(condPhrase(parseCond('setup.turn(2, 8)'), dict)).toBe('по очереди: 2-й из 8, смена раз в 6 мин');
		expect(doing('<<sg-sheet "k1" "k2">>')).toBe('листы опознаны: Лист 1, k2');
		expect(doing('<<sg-decision-again "Дом">>')).toBe('начать решение заново — экран «Дом»');
		expect(doing('<<sg-net final after vote>>')).toBe('финал: личное «после» — по решению');
	});

	it('проба: экспедиция в нужной стадии, события «Входящих» пришли', () => {
		const trip = '<<if setup.trip("tr") is "wait">>ждём<<else>>дома<</if>>';

		expect(setupFor(parseParts(trip), '0.if0.0')).toMatchObject({trip: {id: 'tr', st: 'wait'}, unknown: []});
		expect(setupFor(parseParts(trip), '0.else.0')).toMatchObject({trip: {id: 'tr', st: ''}, unknown: []});
		expect(setupFor(parseParts(inbox), '0', inbox).got).toEqual({'event|in-1|': 1, 'event|in-2|': 1});
		expect(setupFor(parseParts('<<if setup.calm()>>да<</if>>'), '0.if0.0').unknown).toEqual([]);
	});
});

describe('файл истории', () => {
	const file = `:: StoryTitle\nПроба\n\n\n:: StoryData\n{"ifid":"X","start":"А"}\n\n\n:: StoryScript [script]\nvar a = 1;\n\n\n:: Б [t-black] {"position":"0,0","size":"100,100"}\nТекст Б\n\n\n:: А {"position":"100,0","size":"100,100"}\n\\:: не заголовок\n\n\n:: Коды [sg-codes] {"position":"0,100","size":"100,100"}\nx\n`;
	const all = () => readTwee(file).passages.filter(p => !['StoryTitle', 'StoryData', 'StoryScript'].includes(p.name));

	it('без правок файл тот же до буквы', () => {
		expect(writeTwee(file, all())).toBe(file);
		expect(all().filter(isScreen).map(p => p.name)).toEqual(['Б', 'А']);
		expect(all()[1].text).toBe(':: не заголовок');
	});

	it('меняется только тронутое; новое — в конец; убранное — прочь', () => {
		const next = writeTwee(file, all().map(p => (p.name === 'Б' ? {...p, text: 'Новый'} : p)));

		expect(next.replace('Новый', 'Текст Б')).toBe(file);
		expect(readTwee(writeTwee(file, [...all(), {...all()[0], name: 'В', text: 'в'}])).passages.map(p => p.name)).toEqual(['StoryTitle', 'StoryData', 'StoryScript', 'Б', 'А', 'Коды', 'В']);
		expect(readTwee(writeTwee(file, all().slice(1))).passages.some(p => p.name === 'Б')).toBe(false);
		expect(readTwee(writeTwee(file, all(), {StoryScript: 'var b;'})).passages[2].text).toBe('var b;');
		expect(writePassage(all()[0])).toBe(all()[0].raw);
	});

	it('главы: записанные, остальное — отдельно', () => {
		const text = writeChapters([{name: 'Пролог', items: ['А', 'Нет такого']}]);

		expect(readChapters(text)).toEqual([{name: 'Пролог', items: ['А', 'Нет такого']}]);
		expect(chaptersOf([...all(), {...all()[0], name: 'Главы', tags: ['sg-chapters'], text}])).toEqual([
			{name: 'Пролог', items: ['А']},
			{name: 'Без главы', items: ['Б']}
		]);
		expect(chaptersOf(all())).toEqual([{name: 'Экраны', items: ['Б', 'А']}]);
	});
});
