// Экспресс Т14: мостик <<sg-bridge>> (06, 860, 890, 901, 917) — запись и чтение блока; сводка главы (891) — слова <<sg-phones>>.
// Проверка в игре — bridge-play.
import {renameScreen} from '../signaly-rename';
import {blockMacros, findBlocks, newBlock, writeBlock} from '../signaly-screen-blocks';
import {signalyEngineBlock} from '../signaly-engine';
import {docSecOrder} from '../signaly-app-story';
import {defaultPhones, readTicker, writePhones, writeTicker} from '../signaly-ticker';

it('блок «Мостик»: свой макрос, один раз; поля — туда и обратно', () => {
	const text = '<<sg-bridge title "Файлы" columns 3 audio "$x is 1" idle 90 when7 "$comm is 1" still>>';
	const block = findBlocks(text)[0];

	expect(blockMacros.bridge).toBe('sg-bridge');
	expect(signalyEngineBlock().match(/Macro\.add\('sg-bridge'/g)).toHaveLength(1);
	expect(block).toMatchObject({type: 'bridge', values: {title: 'Файлы', columns: 3, audio: '$x is 1', idle: 90, when7: '$comm is 1', still: true}});
	expect(findBlocks(writeBlock(block))[0].values).toEqual(block.values);
	expect(findBlocks(writeBlock(newBlock('bridge')))[0].values).toMatchObject({columns: 2});
});

it('Т15: «Системы» и «Кучи» — со строками, туда и обратно; экран системы переименовывается вместе с пассажем', () => {
	const text =
		'<<sg-systems title "С" columns 1>>\n<<sg-system "А" var "$a" goto "Экран" tasks "t1,t2" urgent "$b is 1">>\n<<sg-system "Б">>\n<</sg-systems>>\n' +
		'<<sg-heaps sec 8>>\n<<sg-heap "К" after "О" text "т" code "Q" block "b1" from 3 tile "2,3" once "2">>\n<</sg-heaps>>';
	const blocks = findBlocks(text);

	expect(blocks.map(b => [b.type, b.options?.length])).toEqual([['systems', 2], ['heaps', 1]]);
	expect(blocks[0].options![0].values).toEqual({label: 'А', var: '$a', goto: 'Экран', tasks: 't1,t2', urgent: '$b is 1'});
	expect(blocks[1].options![0].values).toEqual({label: 'К', after: 'О', text: 'т', code: 'Q', block: 'b1', from: 3, tile: '2,3', once: '2'});
	expect(blocks.map(writeBlock).join('\n')).toBe(text);
	expect(renameScreen(text, 'Экран', 'Новый')).toContain('goto "Новый"');
	['sg-systems', 'sg-heaps'].forEach(m => expect(signalyEngineBlock().split(`Macro.add('${m}'`)).toHaveLength(2));
});

it('порядок разделов в движке — как в формах', () => {
	expect(signalyEngineBlock()).toContain(`var revealSecOrder = [${docSecOrder.join(', ')}];`);
});

it('сводка главы: по умолчанию включена и команды нет; слова читаются и известны движку', () => {
	const text = '/* */\n<<sg-ticker "Start">>';
	const phones = {...defaultPhones, dutyOn: false, duty: 'Своё "название"', dutyNames: 'name' as const};
	const args = /Macro\.add\('sg-phones'[\s\S]*?\);/.exec(signalyEngineBlock())![0];

	expect(writePhones(defaultPhones)).toBe('');
	expect(readTicker(writeTicker(text, {...readTicker(text, 'Start'), phones}), 'Start').phones).toEqual(phones);
	['duty', 'dutynames', 'noduty'].forEach(w => expect(args).toContain(`'${w}'`));
});
