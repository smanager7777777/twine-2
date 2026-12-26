// Конструктор-03 (движок 67): «Список сообщений», «Шкала», «Бегущий список имён», «Слово по номеру», «есть новые
// сообщения», «плитка мигает, когда»; названия разделов в строке «Сейчас в истории». Поведение в игре — details2-play.
import {readFileSync} from 'fs';
import {join} from 'path';
import {messageSources, scaleText} from '../../../dialogs/passage-edit/signaly-detail-form';
import {appSections} from '../signaly-app';
import {signalyEngineBlock} from '../signaly-engine';
import {parseExpr, writeExpr} from '../signaly-logic';
import {BlockType, blockTypes, findBlocks, newBlock, writeBlock} from '../signaly-screen-blocks';

const locale = (lang: string) => JSON.parse(readFileSync(join(__dirname, `../../../../public/locales/${lang}.json`), 'utf8')).signaly;
const types: BlockType[] = ['messages', 'scale', 'names', 'nth'];
const texts: Record<string, string> = {
	messages: `<<sg-messages head "НОВЫЕ" hint "Нажмите.\\nИ ждите." none "Пусто." whom "КОМУ: " seconds 20 gap>>
<<sg-message "1-А" to "Второй" code "0042" on "msg-1" off "msgoff-1">>
<<sg-message "2-Б">>
<</sg-messages>>`,
	names: '<<sg-names columns 2 height 8 every 100>>\nПервый П.\nВторой В.\n<</sg-names>>',
	nth: '<<sg-nth var "$n" none "нет">>\n<<sg-nth-row "ШЛЮЗ">>\n<<sg-nth-row "НАСОС">>\n<</sg-nth>>',
	scale: `<<sg-scale "Готово" unit " %" max 50>>
<<sg-scale-row after "start" from 3 to 60 speed 0.35>>
<<sg-scale-row chapter 3 from 60 to 96 speed 0.24>>
<</sg-scale>>`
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

	it('данные — строками', () => {
		expect(findBlocks(texts.messages)[0].options!.map(o => o.values)).toEqual([{code: '0042', name: '1-А', off: 'msgoff-1', on: 'msg-1', to: 'Второй'}, {name: '2-Б'}]);
		expect(findBlocks(texts.scale)[0].options!.map(o => o.values)).toEqual([{after: 'start', from: 3, speed: 0.35, to: 60}, {chapter: 3, from: 60, speed: 0.24, to: 96}]);
		expect(findBlocks(texts.nth)[0].options!.map(o => o.values.label)).toEqual(['ШЛЮЗ', 'НАСОС']);
		expect(findBlocks(texts.names)[0].content).toBe('\nПервый П.\nВторой В.\n');
	});

	it('после блока разбор идёт дальше, непонятое слово не теряется', () => {
		expect(findBlocks(types.map(t => texts[t]).join('\n')).map(b => b.type)).toEqual(types);
		expect(writeBlock(findBlocks('<<sg-nth var "$n" прочее>>\n<</sg-nth>>')[0])).toBe('<<sg-nth var "$n" прочее>>\n<</sg-nth>>');
	});

	it('плитка системы: «мигает, когда»', () => {
		const text = '<<sg-systems columns 2>>\n<<sg-system "Связь" var "$link" urgent "$a is 1" blink "setup.messages() gt 0">>\n<</sg-systems>>';

		expect(findBlocks(text)[0].options![0].values).toMatchObject({blink: 'setup.messages() gt 0', urgent: '$a is 1'});
		expect(writeBlock(findBlocks(text)[0])).toBe(text);
	});

	it('команды есть в движке — каждая один раз', () => {
		types.forEach(type => expect([type, signalyEngineBlock().split(`Macro.add('sg-${type}'`).length]).toEqual([type, 2]));
	});
});

describe('форма', () => {
	it('где заданы строки списка', () => {
		expect(messageSources([{name: 'Пост', text: texts.messages}, {name: 'Дом', text: '<<sg-messages head "А">>\n<</sg-messages>>'}])).toEqual(['Пост']);
	});

	it('шкала словами: растёт, убывает, стоит', () => {
		const l = (key: string, o?: Record<string, unknown>) => `${key} ${JSON.stringify(o ?? {})}`;
		const row = (from: number, to: number, speed: number) => scaleText({extra: [], values: {from, speed, to}}, l);

		expect(row(3, 60, 0.35)).toBe('grows {"from":3,"min":163,"to":60}');
		expect(row(100, 0, 2)).toBe('falls {"from":100,"min":50,"to":0}');
		expect(row(5, 5, 1)).toBe('still {}');
		expect(row(5, 9, 0)).toBe('still {}');
	});
});

it('условие «есть новые сообщения» — туда и обратно', () => {
	([['setup.messages() gt 0', 'on'], ['setup.messages() is 0', 'off']] as const).forEach(([expr, op]) => {
		expect(parseExpr(expr)!.conds).toEqual([{kind: 'messages', name: '', op}]);
		expect(writeExpr(parseExpr(expr)!.conds, 'and')).toBe(expr);
	});
	expect(parseExpr('setup.messages() gt 2')).toBeUndefined();
});

it('окно «Приложение», «Сейчас в истории»: у каждого раздела — название, а не служебное слово', () => {
	['ru', 'en-US'].forEach(lang => appSections.forEach(([key]) => expect([key, typeof locale(lang).app.sections[key]]).toEqual([key, 'string'])));
});
