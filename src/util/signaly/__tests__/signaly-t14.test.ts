// Экспресс Т14: мостик <<sg-bridge>> (06, 860, 890, 901, 917) — запись и чтение блока; сводка главы (891) — слова <<sg-phones>>.
// Проверка в игре — bridge-play.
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
