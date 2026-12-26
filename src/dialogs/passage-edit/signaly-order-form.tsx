// «Twine СИГНАЛЫ» и «Конструктор СИГНАЛЫ»: форма «Замок по порядку» (Конструктор-01) — кнопки, которые
// игроки нажимают в заданном порядке. Строки — в том порядке, как стоят на экране; «Нажимать» — какой по счёту.

import {IconArrowDown, IconArrowUp, IconTrash} from '@tabler/icons';
import * as React from 'react';
import {useTranslation} from 'react-i18next';
import {IconButton} from '../../components/control/icon-button';
import {parseAction, splitBody, writeActions} from '../../util/signaly/signaly-actions';
import {PickOption, ScreenBlock, Value} from '../../util/signaly/signaly-screen-blocks';
import {ChoiceField, RangeField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {ActionContext, ActionList} from './signaly-action-list';
import {AreaField} from './signaly-block-panel';

export interface OrderFormProps extends ActionContext {
	block: ScreenBlock;
	kinds: Array<{cls: string; name: string}>;
	write: (next: Omit<ScreenBlock, 'from' | 'to'>) => void;
}

const stepOf = (row: PickOption) => Math.max(0, Math.round(Number(row.values.step)) || 0);

/** Номера без пропусков: 1, 2, 3… в том же порядке; 0 — лишняя кнопка. */
export function tidySteps(rows: PickOption[]): PickOption[] {
	const order = [...new Set(rows.map(stepOf).filter(n => n > 0))].sort((a, b) => a - b);

	return rows.map(row => {
		const step = stepOf(row);

		return {...row, values: {...row.values, step: step ? order.indexOf(step) + 1 : 0}};
	});
}

/** Поставить кнопке номер: тот, у кого он был, получает прежний номер этой кнопки. */
export function setStep(rows: PickOption[], index: number, step: number): PickOption[] {
	const old = stepOf(rows[index]);

	return tidySteps(
		rows.map((row, i) =>
			i === index
				? {...row, values: {...row.values, step}}
				: step > 0 && stepOf(row) === step
				? {...row, values: {...row.values, step: old || rows.length + 1}}
				: row
		)
	);
}

/** Новая кнопка — последняя по счёту. */
export function addRow(rows: PickOption[], label: string): PickOption[] {
	return tidySteps([...rows, {values: {label, step: Math.max(0, ...rows.map(stepOf)) + 1}, extra: []}]);
}

export const OrderForm: React.FC<OrderFormProps> = props => {
	const {block, kinds, write} = props;
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.blocks.order.${key}`, options);
	const v = block.values;
	const rows = block.options ?? [];
	const hack = block.hack ?? {win: '', fail: '', miss: ''};
	const set = (key: string, value: Value | undefined) => write({...block, values: {...v, [key]: value}});
	const setRows = (options: PickOption[]) => write({...block, options});
	const swap = (i: number, by: number) => {
		const next = rows.slice();
		const [row] = next.splice(i, 1);

		next.splice(i + by, 0, row);
		setRows(next);
	};
	const count = rows.filter(row => stepOf(row) > 0).length;
	const inOrder = rows.filter(row => stepOf(row) > 0).sort((a, b) => stepOf(a) - stepOf(b));
	const list = (part: 'win' | 'miss') => (
		<ActionList
			{...props}
			actions={splitBody(hack[part]).map(parseAction)}
			nested
			onChange={next => write({...block, hack: {...hack, [part]: writeActions(next, false).trim()}})}
		/>
	);

	return (
		<>
			<p className="signaly-field-hint">{l('hint')}</p>
			<p className="signaly-order-line" data-testid="order-line">
				{l('line')} <b>{inOrder.map(row => String(row.values.label ?? '')).join(' → ')}</b>
			</p>
			{rows.map((row, i) => (
				<fieldset className="signaly-block-row" key={i}>
					<legend>
						{l('row', {n: i + 1})}
						<IconButton disabled={i === 0} icon={<IconArrowUp />} iconOnly label={l('up')} onClick={() => swap(i, -1)} />
						<IconButton disabled={i === rows.length - 1} icon={<IconArrowDown />} iconOnly label={l('down')} onClick={() => swap(i, 1)} />
						<IconButton
							disabled={rows.length < 3}
							icon={<IconTrash />}
							iconOnly
							label={l('remove')}
							onClick={() => setRows(tidySteps(rows.filter((_, k) => k !== i)))}
						/>
					</legend>
					<TextField
						label={l('label')}
						onChange={label => setRows(rows.map((r, k) => (k === i ? {...r, values: {...r.values, label}} : r)))}
						value={String(row.values.label ?? '')}
					/>
					<ChoiceField
						label={l('step')}
						onChange={step => setRows(setStep(rows, i, Number(step)))}
						options={[
							...Array.from({length: Math.max(count, stepOf(row)) + (stepOf(row) ? 0 : 1)}, (_, n) => ({label: l('stepN', {n: n + 1}), value: String(n + 1)})),
							{label: l('extra'), value: '0'}
						]}
						value={String(stepOf(row))}
					/>
				</fieldset>
			))}
			<div className="signaly-block-buttons">
				<button className="signaly-button" onClick={() => setRows(addRow(rows, l('newLabel', {n: rows.length + 1})))} type="button">
					{l('add')}
				</button>
			</div>
			<AreaField label={l('ok')} onChange={ok => set('ok', ok || undefined)} value={String(v.ok ?? '')} />
			<AreaField label={l('bad')} onChange={bad => set('bad', bad || undefined)} value={String(v.bad ?? '')} />
			<h4 className="signaly-block-subtitle">{l('done')}</h4>
			{list('win')}
			<h4 className="signaly-block-subtitle">{l('slip')}</h4>
			{list('miss')}
			<h4 className="signaly-block-subtitle">{l('look')}</h4>
			<ChoiceField
				label={l('form')}
				onChange={form => set('form', form || undefined)}
				options={[
					{label: l('forms.link'), value: ''},
					{label: l('forms.button'), value: 'button'}
				]}
				value={v.form === 'button' ? 'button' : ''}
			/>
			<ChoiceField label={l('kind')} onChange={kind => set('kind', kind || undefined)} options={kinds.map(k => ({label: k.name, value: k.cls}))} value={String(v.kind ?? '')} />
			<RangeField label={l('columns')} max={4} min={1} onChange={n => set('columns', n > 1 ? n : undefined)} unit="" value={Number(v.columns ?? 1)} />
		</>
	);
};
