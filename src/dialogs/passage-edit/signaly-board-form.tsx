// «Twine СИГНАЛЫ 2», экспресс Т15 (06, 423, 886, 890, 892, 916, 917): формы частей мостика — «Системы» (<<sg-systems>>, строка —
// плитка: переменная, экран, задания, «срочно») и «Кучи и находки» (<<sg-heaps>>, строка — описание, код, название после скана).

import {IconArrowDown, IconArrowUp, IconTrash} from '@tabler/icons';
import * as React from 'react';
import {useTranslation} from 'react-i18next';
import {IconButton} from '../../components/control/icon-button';
import type {AppGame} from '../../util/signaly/signaly-app';
import {taskLabel} from '../../util/signaly/signaly-app-tasks';
import {PickOption, ScreenBlock, Value} from '../../util/signaly/signaly-screen-blocks';
import {CheckField, ChoiceField, RangeField, TextField} from '../signaly-appearance/signaly-appearance-fields';

export interface BoardFormProps {
	block: ScreenBlock;
	/** Блоки приложения: id и название (кучи — содержимое после скана). */
	blocks: Array<{id: string; name: string}>;
	names: string[];
	passages: string[];
	tasks: AppGame[];
	write: (next: Omit<ScreenBlock, 'from' | 'to'>) => void;
}

const move = <T,>(list: T[], index: number, by: number) => {
	const next = [...list];
	const [item] = next.splice(index, 1);

	next.splice(index + by, 0, item);
	return next;
};

const words = (v: Value | undefined) =>
	String(v ?? '')
		.split(',')
		.map(x => x.trim())
		.filter(Boolean);

/** Строка систем: задания отмечаются, экран — из списка. */
export const BoardForm: React.FC<BoardFormProps> = ({block, blocks, names, passages, tasks, write}) => {
	const {t} = useTranslation();
	const systems = block.type === 'systems';
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.blocks.${systems ? 'systems' : 'heaps'}.${key}`, options);
	const rows = block.options ?? [];
	const setRows = (next: PickOption[]) => write({...block, options: next});
	const set = (key: string, value: Value | undefined) => write({...block, values: {...block.values, [key]: value}});
	const setRow = (index: number, key: string, value: Value | undefined) =>
		setRows(rows.map((o, i) => (i === index ? {...o, values: {...o.values, [key]: value}} : o)));
	const text = (o: PickOption, index: number, key: string, hint = false) => (
		<TextField hint={hint ? l(`${key}Hint`) : undefined} label={l(key)} onChange={v => setRow(index, key, v.trim() === '' ? undefined : v)} value={String(o.values[key] ?? '')} />
	);

	return (
		<>
			<p className="signaly-field-hint">{l('hint')}</p>
			{systems ? (
				<>
					<TextField label={l('head')} onChange={v => set('title', v)} value={block.values.title === undefined ? 'СИСТЕМЫ' : String(block.values.title)} />
					<RangeField label={l('columns')} max={5} min={1} onChange={v => set('columns', v)} unit="" value={Number(block.values.columns ?? 2)} />
				</>
			) : (
				<>
					<ChoiceField
						label={l('sec')}
						onChange={v => set('sec', v === '9' ? undefined : Number(v))}
						options={names.map((name, i) => ({label: `${i + 1}. ${name}`, value: String(i + 1)}))}
						value={String(block.values.sec ?? 9)}
					/>
					<TextField label={l('button')} onChange={v => set('button', v.trim() === '' ? undefined : v)} value={String(block.values.button ?? '')} />
					<RangeField label={l('seconds')} max={120} min={5} onChange={v => set('seconds', v === 30 ? undefined : v)} unit={l('sec1')} value={Number(block.values.seconds ?? 30)} />
				</>
			)}
			{rows.map((o, i) => (
				<fieldset className="signaly-block-row" key={i}>
					<legend>
						{i + 1}
						<IconButton disabled={i === 0} icon={<IconArrowUp />} iconOnly label={t('signaly.blocks.pick.up')} onClick={() => setRows(move(rows, i, -1))} />
						<IconButton disabled={i === rows.length - 1} icon={<IconArrowDown />} iconOnly label={t('signaly.blocks.pick.down')} onClick={() => setRows(move(rows, i, 1))} />
						<IconButton icon={<IconTrash />} iconOnly label={t('signaly.blocks.pick.remove')} onClick={() => setRows(rows.filter((_, k) => k !== i))} />
					</legend>
					<TextField label={l('label')} onChange={v => setRow(i, 'label', v)} value={String(o.values.label ?? '')} />
					{text(o, i, 'var', true)}
					{systems ? (
						<>
							<ChoiceField
								label={l('goto')}
								onChange={v => setRow(i, 'goto', v || undefined)}
								options={[
									{label: l('gotoNone'), value: ''},
									...[...new Set([...(o.values.goto ? [String(o.values.goto)] : []), ...passages])].map(p => ({label: p, value: p}))
								]}
								value={String(o.values.goto ?? '')}
							/>
							{text(o, i, 'urgent', true)}
							{tasks.length > 0 && <div className="signaly-field-label">{l('tasks')}</div>}
							{tasks.map(g => {
								const ids = words(o.values.tasks);
								const id = String(g.id);

								return (
									<CheckField
										key={id}
										label={taskLabel(g)}
										onChange={on => setRow(i, 'tasks', (on ? [...ids, id] : ids.filter(x => x !== id)).join(',') || undefined)}
										value={ids.includes(id)}
									/>
								);
							})}
						</>
					) : (
						<>
							{text(o, i, 'after', true)}
							{text(o, i, 'text')}
							{text(o, i, 'code', true)}
							<ChoiceField
								hint={l('blockHint')}
								label={l('block')}
								onChange={v => setRow(i, 'block', v || undefined)}
								options={[
									{label: l('blockNone'), value: ''},
									...(o.values.block && !blocks.some(b => b.id === String(o.values.block)) ? [{label: l('blockGone', {id: o.values.block}), value: String(o.values.block)}] : []),
									...blocks.map(b => ({label: b.name, value: b.id}))
								]}
								value={String(o.values.block ?? '')}
							/>
							{text(o, i, 'seen', true)}
							<ChoiceField
								label={l('from')}
								onChange={v => setRow(i, 'from', v === '1' ? undefined : Number(v))}
								options={['1', '2', '3'].map(value => ({label: value, value}))}
								value={String(o.values.from ?? 1)}
							/>
							{text(o, i, 'tile', true)}
							{text(o, i, 'once', true)}
						</>
					)}
				</fieldset>
			))}
			<div className="signaly-block-buttons">
				<button className="signaly-button" onClick={() => setRows([...rows, {values: {label: l('newRow', {n: rows.length + 1})}, extra: []}])} type="button">
					{l('add')}
				</button>
			</div>
		</>
	);
};

export interface CascadeFormProps {
	audio: string[];
	block: ScreenBlock;
	fileChoice: (label: string, value: string, files: string[], onChange: (value: string) => void, none?: string) => React.ReactNode;
	passages: string[];
	write: (next: Omit<ScreenBlock, 'from' | 'to'>) => void;
}

/** Каскад поломок (экспресс Т17; 06, 241, 286, 886, 893). */
export const CascadeForm: React.FC<CascadeFormProps> = ({audio, block, fileChoice, passages, write}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.blocks.cascade.${key}`, options);
	const v = block.values;
	const rows = block.options ?? [];
	const setRows = (next: PickOption[]) => write({...block, options: next});
	const set = (key: string, value: Value | undefined) => write({...block, values: {...v, [key]: value}});
	const setRow = (index: number, key: string, value: Value | undefined) =>
		setRows(rows.map((o, i) => (i === index ? {...o, values: {...o.values, [key]: value}} : o)));
	const num = (key: string, min: number, max: number, def: number, unit = '') => (
		<RangeField hint={['limit', 'ok'].includes(key) ? l(`${key}Hint`) : undefined} label={l(key)} max={max} min={min} onChange={x => set(key, x === def ? undefined : x)} unit={unit} value={Number(v[key] ?? def)} />
	);
	const text = (key: string) => (
		<TextField hint={l(`${key}Hint`)} label={l(key)} onChange={x => set(key, x.trim() === '' ? undefined : x)} value={String(v[key] ?? '')} />
	);
	const sound = (key: string) => <React.Fragment key={key}>{fileChoice(l(key), String(v[key] ?? ''), audio, x => set(key, x || undefined), l('noSound'))}</React.Fragment>;
	const screen = (key: string) => (
		<ChoiceField
			label={l(key)}
			onChange={x => set(key, x || undefined)}
			options={[{label: l('stay'), value: ''}, ...[...new Set([...(v[key] ? [String(v[key])] : []), ...passages])].map(p => ({label: p, value: p}))]}
			value={String(v[key] ?? '')}
		/>
	);
	const flag = (key: string) => <CheckField hint={l(`${key}Hint`)} label={l(key)} onChange={on => set(key, on || undefined)} value={v[key] === true} />;

	return (
		<>
			<p className="signaly-field-hint">{l('hint')}</p>
			{num('columns', 1, 5, 3)}
			{num('ok', 0, Math.max(1, rows.length - 1), 4)}
			{num('every', 5, 300, 60, l('s'))}
			{num('limit', 0, 60, 10, l('m'))}
			{text('miss')}
			{flag('inline')}
			{flag('manual')}
			<h4 className="signaly-block-subtitle">{l('sounds')}</h4>
			{sound('siren')}
			{v.siren !== undefined && num('volume', 0, 100, 100, '%')}
			{['breaksound', 'fixsound', 'lastsound'].map(sound)}
			{num('soundvolume', 0, 100, 100, '%')}
			<h4 className="signaly-block-subtitle">{l('ends')}</h4>
			{screen('win')}
			{text('winevent')}
			{text('failtext')}
			{num('failtime', 0, 60, 15, l('s'))}
			{screen('fail')}
			{text('failevent')}
			{text('var')}
			<h4 className="signaly-block-subtitle">{l('rows')}</h4>
			{rows.map((o, i) => (
				<fieldset className="signaly-block-row" key={i}>
					<legend>
						{i + 1}
						<IconButton disabled={rows.length === 1} icon={<IconTrash />} iconOnly label={t('signaly.blocks.pick.remove')} onClick={() => setRows(rows.filter((_, k) => k !== i))} />
					</legend>
					{['label', 'event', 'code'].map(key => (
						<TextField
							hint={key === 'label' ? undefined : l(`${key}Hint`)}
							key={key}
							label={l(key)}
							onChange={x => setRow(i, key, x.trim() === '' && key !== 'label' ? undefined : x)}
							value={String(o.values[key] ?? '')}
						/>
					))}
				</fieldset>
			))}
			<div className="signaly-block-buttons">
				<button className="signaly-button" onClick={() => setRows([...rows, {values: {label: l('newRow', {n: rows.length + 1}), event: `fix-${rows.length + 1}`}, extra: []}])} type="button">
					{l('add')}
				</button>
			</div>
		</>
	);
};
