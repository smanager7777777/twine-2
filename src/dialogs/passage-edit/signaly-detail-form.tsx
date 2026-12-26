// «Twine СИГНАЛЫ» и «Конструктор СИГНАЛЫ»: детали вместо кода (Конструктор-03) — «Список сообщений», «Шкала»,
// «Бегущий список имён», «Слово по номеру»; Конструктор-04 — «Тишина», «Входящие записи». Данные — строками в форме, текст экрана — команды движка (signaly-engine.ts).

import {IconArrowDown, IconArrowUp, IconTrash} from '@tabler/icons';
import * as React from 'react';
import {useTranslation} from 'react-i18next';
import {IconButton} from '../../components/control/icon-button';
import {findBlocks, PickOption, ScreenBlock, Value} from '../../util/signaly/signaly-screen-blocks';
import {KnownVariable} from '../../util/signaly/signaly-variables';
import {CheckField, ChoiceField, RangeField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {EventField} from '../signaly-app/signaly-event-field';
import {AreaField} from './signaly-block-panel';
import {CondListsContext, VariableChoice} from './signaly-logic-form';

export type DetailType = 'messages' | 'scale' | 'names' | 'nth' | 'silence' | 'inbox';

export interface DetailFormProps {
	block: ScreenBlock;
	/** Какой экран правят. */
	current: string;
	/** Все экраны истории — для «открыть экран». */
	passages: string[];
	/** Экраны, где заданы строки «Списка сообщений». */
	sources: string[];
	variables: KnownVariable[];
	write: (next: Omit<ScreenBlock, 'from' | 'to'>) => void;
}

const newRows: Partial<Record<DetailType, (n: number, name: string) => PickOption['values']>> = {
	inbox: (_, name) => ({name}),
	messages: (_, name) => ({name}),
	nth: (_, name) => ({label: name}),
	scale: () => ({from: 0, speed: 1, to: 100})
};

/** Экраны, на которых у «Списка сообщений» есть свои строки. */
export function messageSources(passages: Array<{name: string; text: string}>) {
	return passages.filter(p => p.text.includes('<<sg-message ') && findBlocks(p.text).some(b => b.type === 'messages' && b.options?.length)).map(p => p.name);
}

/** Число из поля: «0,35» — тоже число; пусто и прочее — не менять. */
function numberOf(text: string) {
	const n = Number(text.replace(',', '.').trim());

	return text.trim() !== '' && isFinite(n) ? n : undefined;
}

/** Поле числа, которое можно дописывать: «0,» не превращается в «0». */
const NumberField: React.FC<{hint?: string; label: string; onChange: (n: number) => void; value: number}> = ({hint, label, onChange, value}) => {
	const [text, setText] = React.useState(String(value));

	React.useEffect(() => setText(old => (numberOf(old) === value ? old : String(value))), [value]);
	return (
		<TextField
			hint={hint}
			label={label}
			onChange={next => {
				const n = numberOf(next);

				setText(next);
				if (n !== undefined) {
					onChange(n);
				}
			}}
			value={text}
		/>
	);
};

export const DetailForm: React.FC<DetailFormProps> = ({block, current, passages, sources, variables, write}) => {
	const type = block.type as DetailType;
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.blocks.${type}.${key}`, options);
	const lists = React.useContext(CondListsContext);
	const v = block.values;
	const rows = block.options ?? [];
	const set = (key: string, value: Value | undefined) => write({...block, values: {...v, [key]: value}});
	const setRows = (options: PickOption[]) => write({...block, options});
	const patchRow = (i: number, patch: PickOption['values']) => setRows(rows.map((r, k) => (k === i ? {...r, values: {...r.values, ...patch}} : r)));
	const move = (i: number, by: number) => {
		const next = rows.slice();
		const [row] = next.splice(i, 1);

		next.splice(i + by, 0, row);
		setRows(next);
	};
	const line = (key: string, hint = false) => <TextField hint={hint ? l(`${key}Hint`) : undefined} label={l(key)} onChange={x => set(key, x || undefined)} value={String(v[key] ?? '')} />;
	const screens = (value: Value | undefined, none: string) => [
		{label: none, value: ''},
		...[...new Set([...(value ? [String(value)] : []), ...passages])].map(p => ({label: p, value: p}))
	];
	const ownEvent = (key: 'on' | 'off') => (
		<EventField hint={l(`${key}Hint`)} hints={lists.app?.hints} label={l(key)} onChange={x => set(key, x.trim() || undefined)} value={String(v[key] ?? '')} />
	);
	const event = (i: number, key: 'on' | 'off' | 'after', hint?: string) => (
		<EventField hint={hint} hints={lists.app?.hints} label={l(key)} onChange={x => patchRow(i, {[key]: x.trim() || undefined})} value={String(rows[i].values[key] ?? '')} />
	);
	const row = (o: PickOption, i: number) => {
		switch (type) {
			case 'messages':
				return (
					<>
						<TextField label={l('name')} onChange={name => patchRow(i, {name})} value={String(o.values.name ?? '')} />
						<TextField label={l('to')} onChange={to => patchRow(i, {to: to || undefined})} value={String(o.values.to ?? '')} />
						<TextField
							hint={l('codeHint')}
							label={l('code')}
							list={lists.codes.map(c => ({label: c.label, value: c.code}))}
							onChange={code => patchRow(i, {code: code.trim() || undefined})}
							value={String(o.values.code ?? '')}
						/>
						{event(i, 'on', l('onHint'))}
						{event(i, 'off', l('offHint'))}
					</>
				);
			case 'inbox': {
				const screen = o.values.goto !== undefined;
				const files = lists.app?.files ?? [];
				const id = String(o.values.record ?? '');

				return (
					<>
						<TextField label={l('name')} onChange={name => patchRow(i, {name})} value={String(o.values.name ?? '')} />
						{event(i, 'after', l('afterHint'))}
						<ChoiceField
							label={l('open')}
							onChange={x => patchRow(i, x === 'goto' ? {goto: passages[0] ?? '', record: undefined} : {goto: undefined})}
							options={['record', 'goto'].map(value => ({label: l(`opens.${value}`), value}))}
							value={screen ? 'goto' : 'record'}
						/>
						{screen ? (
							<ChoiceField label={l('goto')} onChange={goto => patchRow(i, {goto})} options={screens(o.values.goto, l('choose'))} value={String(o.values.goto ?? '')} />
						) : (
							<ChoiceField
								hint={files.length ? undefined : l('noFiles')}
								label={l('record')}
								onChange={record => patchRow(i, {record})}
								options={[
									{label: l('choose'), value: ''},
									...files.map(f => ({label: f.name, value: f.id})),
									...(id && !files.some(f => f.id === id) ? [{label: id, value: id}] : [])
								]}
								value={id}
							/>
						)}
					</>
				);
			}
			case 'scale': {
				const chapter = o.values.chapter !== undefined;

				return (
					<>
						<ChoiceField
							label={l('start')}
							onChange={x => patchRow(i, x === 'chapter' ? {after: undefined, chapter: 2} : {after: '', chapter: undefined})}
							options={['event', 'chapter'].map(value => ({label: l(`starts.${value}`), value}))}
							value={chapter ? 'chapter' : 'event'}
						/>
						{chapter ? <RangeField label={l('chapter')} max={3} min={1} onChange={n => patchRow(i, {chapter: n})} unit="" value={Number(o.values.chapter)} /> : event(i, 'after')}
						<NumberField label={l('from')} onChange={from => patchRow(i, {from})} value={Number(o.values.from ?? 0)} />
						<NumberField hint={l('toHint')} label={l('stop')} onChange={to => patchRow(i, {to})} value={Number(o.values.to ?? 0)} />
						<NumberField hint={l('speedHint')} label={l('speed')} onChange={speed => patchRow(i, {speed: Math.abs(speed)})} value={Number(o.values.speed ?? 0)} />
						<p className="signaly-field-hint" data-testid="scale-line">
							{scaleText(o, l)}
						</p>
					</>
				);
			}
			default:
				return <TextField label={l('label')} onChange={label => patchRow(i, {label})} value={String(o.values.label ?? '')} />;
		}
	};

	return (
		<>
			<p className="signaly-field-hint">{l('hint')}</p>
			{type === 'messages' && (
				<>
					{line('head')}
					<AreaField label={l('note')} onChange={x => set('hint', x || undefined)} value={String(v.hint ?? '')} />
					<AreaField hint={l('noneHint')} label={l('none')} onChange={x => set('none', x || undefined)} value={String(v.none ?? '')} />
				</>
			)}
			{type === 'inbox' && <AreaField hint={l('noneHint')} label={l('none')} onChange={x => set('none', x || undefined)} value={String(v.none ?? '')} />}
			{type === 'silence' && (
				<>
					<RangeField label={l('seconds')} max={600} min={5} onChange={n => set('seconds', n)} step={5} unit={l('s')} value={Number(v.seconds ?? 120)} />
					{line('phones', true)}
					{ownEvent('on')}
					{ownEvent('off')}
					<ChoiceField hint={l('gotoHint')} label={l('goto')} onChange={x => set('goto', x || undefined)} options={screens(v.goto, l('stay'))} value={String(v.goto ?? '')} />
				</>
			)}
			{type === 'scale' && (
				<>
					{line('label')}
					{line('unit', true)}
					<NumberField hint={l('maxHint')} label={l('max')} onChange={n => set('max', n > 0 && n !== 100 ? n : undefined)} value={Number(v.max ?? 100)} />
				</>
			)}
			{type === 'names' && (
				<>
					<AreaField hint={l('listHint')} label={l('list')} rows={10} onChange={x => write({...block, content: `\n${x.replace(/<<|>>/g, '')}\n`})} value={(block.content ?? '').replace(/^\n|\n$/g, '')} />
					<RangeField label={l('columns')} max={6} min={1} onChange={n => set('columns', n)} unit="" value={Number(v.columns ?? 3)} />
					<RangeField label={l('height')} max={40} min={3} onChange={n => set('height', n)} unit={l('lines')} value={Number(v.height ?? 15)} />
					<RangeField hint={l('everyHint')} label={l('every')} max={1000} min={20} onChange={n => set('every', n)} step={10} unit={l('ms')} value={Number(v.every ?? 70)} />
				</>
			)}
			{type === 'nth' && (
				<>
					<VariableChoice label={l('var')} name={String(v.var ?? '').replace(/^\$/, '')} onChange={name => set('var', `$${name}`)} variables={variables} />
					{line('none', true)}
				</>
			)}
			{type !== 'names' && type !== 'silence' && (
				<>
					<h4 className="signaly-block-subtitle">{l('rows')}</h4>
					{type === 'messages' && rows.length === 0 && (
						<p className="signaly-notice" data-testid="messages-source">
							{sources.length ? l('elsewhere', {screens: sources.map(s => (s === current ? l('here') : `«${s}»`)).join(', ')}) : l('nowhere')}
						</p>
					)}
					{rows.map((o, i) => (
						<fieldset className="signaly-block-row" key={i}>
							<legend>
								{l('row', {n: i + 1})}
								<IconButton disabled={i === 0} icon={<IconArrowUp />} iconOnly label={t('signaly.blocks.pick.up')} onClick={() => move(i, -1)} />
								<IconButton disabled={i === rows.length - 1} icon={<IconArrowDown />} iconOnly label={t('signaly.blocks.pick.down')} onClick={() => move(i, 1)} />
								<IconButton
									disabled={type !== 'messages' && rows.length === 1}
									icon={<IconTrash />}
									iconOnly
									label={t('signaly.blocks.pick.remove')}
									onClick={() => setRows(rows.filter((_, k) => k !== i))}
								/>
							</legend>
							{row(o, i)}
						</fieldset>
					))}
					<div className="signaly-block-buttons">
						<button className="signaly-button" onClick={() => setRows([...rows, {extra: [], values: newRows[type]!(rows.length + 1, l('newRow', {n: rows.length + 1}))}])} type="button">
							{l('add')}
						</button>
					</div>
				</>
			)}
			{type === 'messages' && (
				<>
					<h4 className="signaly-block-subtitle">{l('look')}</h4>
					{line('whom', true)}
					<RangeField label={l('seconds')} max={120} min={5} onChange={n => set('seconds', n === 30 ? undefined : n)} unit={l('s')} value={Number(v.seconds ?? 30)} />
					<CheckField hint={l('gapHint')} label={l('gap')} onChange={on => set('gap', on || undefined)} value={v.gap === true} />
				</>
			)}
		</>
	);
};

/** Строка шкалы словами: «с 3 до 60 — за 163 мин». */
export function scaleText(row: PickOption, l: (key: string, options?: Record<string, unknown>) => string) {
	const from = Number(row.values.from ?? 0);
	const to = Number(row.values.to ?? 0);
	const speed = Math.abs(Number(row.values.speed ?? 0));

	return speed > 0 && from !== to ? l(to > from ? 'grows' : 'falls', {from, min: Math.round(Math.abs(to - from) / speed), to}) : l('still');
}
