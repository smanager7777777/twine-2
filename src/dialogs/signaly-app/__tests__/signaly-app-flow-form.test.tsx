// Экспресс Т16 (К7; app/05, П-149): «Ход главы» во вкладке «Главы» — поля пишутся только тронутые.
import {fireEvent, render, screen} from '@testing-library/react';
import * as React from 'react';
import type {AppGame} from '../../../util/signaly/signaly-app';
import {ChapterFlowFields} from '../signaly-app-flow-form';

const L = (k: string) => `signaly.phone.flow.${k}`;
const show = (chapter: AppGame, i = 0, count = 3) => {
	const set = jest.fn();

	render(<ChapterFlowFields chapter={chapter} count={count} i={i} set={set} />);
	return set;
};

it('по умолчанию: пауза включена, интерлюдии нет; галочка интерлюдии — inter.on', () => {
	const set = show({});

	expect((screen.getByLabelText(L('pause')) as HTMLInputElement).checked).toBe(true);
	expect(screen.queryByLabelText(L('btnMin'))).toBeNull();
	fireEvent.click(screen.getByLabelText(L('inter')));
	expect(set).toHaveBeenCalledWith({inter: {on: true}});
});

it('у последней главы паузы нет — и полей конца дня нет', () => {
	show({}, 2, 3);
	expect((screen.getByLabelText(L('pause')) as HTMLInputElement).checked).toBe(false);
	expect(screen.queryByLabelText(L('endTitle'))).toBeNull();
});

it('экран главы — цвет; темы — по строкам, остальное в интерлюдии не трогается', () => {
	const set = show({inter: {on: true, title: 'И'}});

	fireEvent.change(screen.getByLabelText(L('screen')), {target: {value: 'red'}});
	expect(set).toHaveBeenCalledWith({screen: 'red'});
	fireEvent.change(screen.getByLabelText(L('topics')), {target: {value: 'первая\nвторая'}});
	expect(set).toHaveBeenLastCalledWith({inter: {on: true, title: 'И', topics: ['первая', 'вторая']}});
});
