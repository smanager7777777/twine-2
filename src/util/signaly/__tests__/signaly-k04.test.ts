// Конструктор-04 (движок 68): «Тишина с отсчётом», «Входящие записи», действия «Лист опознан» и «Начать решение заново», условия
// «экран можно перебить», «экспедиция», «по очереди», число готовых; куча «с главы N», другой вопрос решения, личное «после» — по
// решению. Поведение в игре — details3-play.
import {readFileSync} from 'fs';
import {join} from 'path';
import {newAction, parseAction, writeAction} from '../signaly-actions';
import {storySheets} from '../signaly-app-rooms';
import {signalyEngineBlock} from '../signaly-engine';
import {Cond, findValues, parseExpr, writeExpr, writeValue} from '../signaly-logic';
import {renameScreen} from '../signaly-rename';
import {BlockType, blockTypes, findBlocks, newBlock, writeBlock} from '../signaly-screen-blocks';

const locale = (lang: string) => JSON.parse(readFileSync(join(__dirname, `../../../../public/locales/${lang}.json`), 'utf8')).signaly;
const types: BlockType[] = ['silence', 'inbox'];
const texts: Record<string, string> = {
	silence: '<<sg-silence seconds 90 phones "ТИХО" on "sil-1" off "sil-0" goto "Дом">>',
	inbox: '<<sg-inbox none "Пусто.\\nЖдите.">>\n<<sg-inbox-row "Письма" after "in-1" goto "Почта">>\n<<sg-inbox-row "+25. «Сигнал»" after "in-2" record "f-1">>\n<</sg-inbox>>'
};

describe('блоки', () => {
	it.each(types)('%s: читается, пишется буква в букву, есть новый, подписан на обоих языках', type => {
		const [block] = findBlocks(texts[type]);

		expect(block).toMatchObject({extra: [], from: 0, to: texts[type].length, type});
		expect(writeBlock(block)).toBe(texts[type]);
		expect(blockTypes).toContain(type);
		expect(findBlocks(writeBlock(newBlock(type)))[0]).toMatchObject({extra: [], type});
		['ru', 'en-US'].forEach(lang => {
			expect(typeof locale(lang).blocks.add[type]).toBe('string');
			expect(typeof locale(lang).blocks[type].title).toBe('string');
		});
	});

	it('после блока разбор идёт дальше; строки «Входящих» — данными', () => {
		expect(findBlocks(types.map(t => texts[t]).join('\n')).map(b => b.type)).toEqual(types);
		expect(findBlocks(texts.inbox)[0].options!.map(o => o.values)).toEqual([{after: 'in-1', goto: 'Почта', name: 'Письма'}, {after: 'in-2', name: '+25. «Сигнал»', record: 'f-1'}]);
	});

	it('куча: до главы N — другое описание; вопрос решения: другой, если…', () => {
		const heap = '<<sg-heaps>>\n<<sg-heap "Ящик" text "Чинить." code "42" from 1 ready 3 early "Рано.\\nПозже.">>\n<</sg-heaps>>';
		const ask = '<<sg-decision title "ЧТО?">>\n<<sg-decision-row "ПЕРВЫЙ" text "Жив?" a "Да" alt "Нет?" when "$a is 1">>\n<</sg-decision>>';

		expect(findBlocks(heap)[0].options![0].values).toMatchObject({early: 'Рано.\nПозже.', ready: 3});
		expect(findBlocks(ask)[0].options![0].values).toMatchObject({alt: 'Нет?', when: '$a is 1'});
		[heap, ask].forEach(t => expect(writeBlock(findBlocks(t)[0])).toBe(t));
	});

	it('команды есть в движке — каждая один раз', () => {
		['silence', 'inbox', 'sheet', 'decision-again'].forEach(name => expect([name, signalyEngineBlock().split(`Macro.add('sg-${name}'`).length]).toEqual([name, 2]));
	});
});

it('условия — туда и обратно', () => {
	const all: Array<[string, Cond]> = [
		['setup.calm()', {kind: 'calm', name: '', op: 'on'}],
		['not setup.calm()', {kind: 'calm', name: '', op: 'off'}],
		['setup.trip("tr-1") is "wait"', {kind: 'trip', name: '', op: 'eq', stage: 'wait', trip: 'tr-1'}],
		['setup.trip("tr-1") is ""', {kind: 'trip', name: '', op: 'eq', stage: '', trip: 'tr-1'}],
		['setup.turn(2, 8)', {kind: 'turn', name: '', of: 8, op: 'on', value: 2}],
		['setup.turn(2, 8, 10)', {kind: 'turn', minutes: 10, name: '', of: 8, op: 'on', value: 2}]
	];

	all.forEach(([expr, cond]) => {
		expect(parseExpr(expr)!.conds).toEqual([cond]);
		expect(writeExpr([cond], 'and')).toBe(expr);
	});
	expect(parseExpr(all.map(x => x[0]).join(' and '))!.conds).toHaveLength(all.length);
	['setup.trip("a") is "где"', 'setup.trip("a") isnot "on"', 'setup.turn($n, 8)', 'setup.calm() is 1'].forEach(expr => expect([expr, parseExpr(expr)]).toEqual([expr, undefined]));
	['calm', 'trip', 'turn'].forEach(kind => ['ru', 'en-US'].forEach(lang => expect(typeof locale(lang).logic.cond.kinds[kind]).toBe('string')));
});

it('значение «сколько готовы»', () => {
	const text = '<span class="sg-value">ГОТОВЫ: <<= setup.tripReady("tr-1")>> из 8</span>';
	const [value] = findValues(text);

	expect(value).toMatchObject({label: 'ГОТОВЫ', name: '', of: 8, trip: 'tr-1'});
	expect(writeValue(value)).toBe(text);
	expect(findValues('<span class="sg-value"><<= $a ? "да" : "нет">></span>')[0]).toMatchObject({name: 'a', no: 'нет', yes: 'да'});
});

describe('действия', () => {
	it.each([
		['<<sg-sheet "k-1" "k-2">>', {ids: ['k-1', 'k-2'], type: 'sheet'}],
		['<<sg-decision-again "Решение">>', {passage: 'Решение', type: 'again'}],
		['<<sg-net final after vote>>', {a: 'after', b: 'vote', op: 'final', type: 'net'}],
		['<<sg-net final after 2>>', {a: 'after', b: '2', op: 'final', type: 'net'}]
	])('%s', (text, action) => {
		const read = parseAction(text);

		expect(read).toMatchObject(action);
		expect(writeAction({...read, raw: undefined} as typeof read)).toBe(text);
	});

	it('новые — без кода; непонятное остаётся кодом', () => {
		(['sheet', 'again'] as const).forEach(type => {
			expect(parseAction(writeAction(newAction(type))).type).toBe(type);
			['ru', 'en-US'].forEach(lang => expect(typeof locale(lang).actions.types[type]).toBe('string'));
		});
		['<<sg-sheet $list>>', '<<sg-net final after setup.x()>>'].forEach(t => expect([t, parseAction(t).type]).toEqual([t, 'code']));
	});
});

it('красный лист в списках — с понятным названием: заметка кода, потом подпись QR', () => {
	const text = `<<sg-codes>>\n<<sg-entry "77" "Черновик" where phone>>\n<<sg-phone>>{"id":"k-1","sheet":2,"note":"Лист первого","qrName":"Лист"}\n<</sg-entry>>\n<<sg-entry "78" "Черновик" where phone>>\n<<sg-phone>>{"id":"k-2","sheet":2}\n<</sg-entry>>\n<</sg-codes>>`;

	expect(storySheets([{name: 'Коды', tags: ['sg-codes'], text}])).toEqual([{id: 'k-1', name: 'Лист первого — 77'}, {id: 'k-2', name: 'Черновик — 78'}]);
});

it('экран переименовали — имя поправлено и в новых командах', () => {
	expect(renameScreen(`${texts.silence}<<sg-decision-again "Дом">>${texts.inbox}`, 'Дом', 'Мост')).toBe(`${texts.silence}<<sg-decision-again "Дом">>${texts.inbox}`.replace(/"Дом"/g, '"Мост"'));
	expect(renameScreen(texts.inbox, 'Почта', 'Ящик')).toContain('goto "Ящик"');
	expect(renameScreen('<<sg-event passage() is "Дом" and passage() isnot "Дом 2">>', 'Дом', 'Мост')).toBe('<<sg-event passage() is "Мост" and passage() isnot "Дом 2">>');
});
