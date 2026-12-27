// Конструктор-05: «случайно», «Объявление», «Пульс», у картинки — «пока файла нет».
import fs from 'fs';
import {renameAnnounces} from '../signaly-announce';
import {parseAction, writeAction} from '../signaly-actions';
import {signalyEngineBlock} from '../signaly-engine';
import {parseExpr, writeExpr} from '../signaly-logic';
import {findBlocks, newBlock, writeBlock} from '../signaly-screen-blocks';

const locale = (lang: string) => JSON.parse(fs.readFileSync(`public/locales/${lang}.json`, 'utf8')).signaly;

it('условие «случайно» — туда и обратно', () => {
	expect(parseExpr('setup.chance(2, 3)')?.conds).toEqual([{kind: 'chance', name: '', of: 3, op: 'on', value: 2}]);
	expect(writeExpr([{kind: 'chance', name: '', of: 3, op: 'on', value: 2}], 'and')).toBe('setup.chance(2, 3)');
	expect(parseExpr('setup.chance($n, 3)')).toBeUndefined();
	['ru', 'en-US'].forEach(lang => expect(typeof locale(lang).logic.cond.kinds.chance).toBe('string'));
});

it('действие «Объявление»', () => {
	expect(parseAction('<<sg-say "Сбор «А»">>')).toMatchObject({name: 'Сбор «А»', type: 'say'});
	expect(writeAction({name: 'Сбор', type: 'say'})).toBe('<<sg-say "Сбор">>');
	expect(parseAction('<<run setup.signaly.cascadeStart()>>')).toEqual({raw: '<<run setup.signaly.cascadeStart()>>', type: 'cascade'});
	expect(writeAction({type: 'cascade'})).toBe('<<run setup.signaly.cascadeStart()>>');
	expect(parseAction('<<sg-say $name>>').type).toBe('code');
	['ru', 'en-US'].forEach(lang => expect(typeof locale(lang).actions.types.say).toBe('string'));
});

it('переименовали объявление — действия зовут новое имя', () => {
	const names = new Map([['Сбор', 'Сбор «А»']]);

	expect(renameAnnounces('<<sg-say "Сбор">> <<sg-say \'Сбор\'>> <<sg-say "Сборы">>', names)).toBe('<<sg-say "Сбор «А»">> <<sg-say "Сбор «А»">> <<sg-say "Сборы">>');
});

it('блоки: пульс и надпись вместо файла картинки', () => {
	const pulse = '<<sg-pulse color "#00ff00" height 6 seconds 1.5>>';

	expect(findBlocks(`а ${pulse} б`)[0]).toMatchObject({type: 'pulse', values: {color: '#00ff00', height: 6, seconds: 1.5}});
	expect(writeBlock(findBlocks(pulse)[0])).toBe(pulse);
	expect(writeBlock(newBlock('pulse'))).toBe('<<sg-pulse>>');
	expect(findBlocks('<<sg-image "a.png" alt "◆">>')[0].values).toEqual({alt: '◆', src: 'a.png'});
	expect(signalyEngineBlock().split("Macro.add('sg-pulse'")).toHaveLength(2);
	['ru', 'en-US'].forEach(lang => expect(typeof locale(lang).blocks.pulse.title).toBe('string'));
});
