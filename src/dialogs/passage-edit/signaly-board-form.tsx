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
import {ColorInput} from '../signaly-app/signaly-app-fields';
import {EventField} from '../signaly-app/signaly-event-field';
import {KnownVariable} from '../../util/signaly/signaly-variables';
import {CondListsContext, ExprField} from './signaly-logic-form';
import {AreaField} from './signaly-block-panel';

export interface BoardFormProps {
	block: ScreenBlock;
	/** Блоки приложения: id и название (кучи — содержимое после скана). */
	blocks: Array<{id: string; name: string}>;
	names: string[];
	passages: string[];
	/** Экспресс Т18: коды — красные листы (id и подпись). */
	sheets?: Array<{id: string; name: string}>;
	tasks: AppGame[];
	variables: KnownVariable[];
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
export const BoardForm: React.FC<BoardFormProps> = ({block, blocks, names, passages, sheets = [], tasks, variables, write}) => {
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
	// Конструктор-04: в описаниях бывают абзацы — в однострочном поле первая же правка склеила бы их.
	const long = (o: PickOption, index: number, key: string, hint = false) => (
		<AreaField hint={hint ? l(`${key}Hint`) : undefined} label={l(key)} onChange={v => setRow(index, key, v.trim() === '' ? undefined : v)} phone value={String(o.values[key] ?? '')} />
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
							<ExprField hint={l('urgentHint')} label={l('urgent')} onChange={x => setRow(i, 'urgent', x.trim() === '' ? undefined : x)} value={String(o.values.urgent ?? '')} variables={variables} />
							<ExprField hint={l('blinkHint')} label={l('blink')} onChange={x => setRow(i, 'blink', x.trim() === '' ? undefined : x)} value={String(o.values.blink ?? '')} variables={variables} />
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
							{long(o, i, 'text')}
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
							{(sheets.length > 0 || !!o.values.sheet) && (
								<ChoiceField
									hint={l('sheetHint')}
									label={l('sheet')}
									onChange={v => setRow(i, 'sheet', v || undefined)}
									options={[
										{label: l('blockNone'), value: ''},
										...(o.values.sheet && !sheets.some(s => s.id === String(o.values.sheet)) ? [{label: l('blockGone', {id: o.values.sheet}), value: String(o.values.sheet)}] : []),
										...sheets.map(s => ({label: s.name, value: s.id}))
									]}
									value={String(o.values.sheet ?? '')}
								/>
							)}
							{long(o, i, 'seen', true)}
							<ChoiceField
								label={l('from')}
								onChange={v => setRow(i, 'from', v === '1' ? undefined : Number(v))}
								options={['1', '2', '3'].map(value => ({label: value, value}))}
								value={String(o.values.from ?? 1)}
							/>
							{/* Конструктор-04: до главы N — другое описание, кода нет. */}
							<ChoiceField
								hint={l('readyHint')}
								label={l('ready')}
								onChange={v => setRows(rows.map((x, k) => (k === i ? {...x, values: {...x.values, early: v === '1' ? undefined : x.values.early, ready: v === '1' ? undefined : Number(v)}} : x)))}
								options={['1', '2', '3'].map(value => ({label: value === '1' ? l('readyNow') : l('readyFrom', {n: value}), value}))}
								value={String(o.values.ready ?? 1)}
							/>
							{Number(o.values.ready ?? 1) > 1 && long(o, i, 'early', true)}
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
	const hints = React.useContext(CondListsContext).app?.hints?.filter(h => h.key === 'repair' || h.key === 'cascadeMiss' || h.key === 'own');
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
			<EventField hint={l('missHint')} hints={hints} label={l('miss')} onChange={x => set('miss', x.trim() === '' ? undefined : x)} value={String(v.miss ?? '')} />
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
						<EventField
							hint={key === 'label' ? undefined : l(`${key}Hint`)}
							hints={key === 'event' ? hints : undefined}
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

/** Финальное меню и решение (экспресс Т20; 06, 433, 597, 598, 603). */
export const EndingForm: React.FC<CascadeFormProps & {variables: KnownVariable[]}> = ({audio, block, fileChoice, passages, variables, write}) => {
	const {t} = useTranslation();
	const finale = block.type === 'finale';
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.blocks.${finale ? 'finale' : 'decision'}.${key}`, options);
	const v = block.values;
	const rows = block.options ?? [];
	const setRows = (next: PickOption[]) => write({...block, options: next});
	const set = (key: string, value: Value | undefined) => write({...block, values: {...v, [key]: value}});
	const setRow = (index: number, key: string, value: Value | undefined) =>
		setRows(rows.map((o, i) => (i === index ? {...o, values: {...o.values, [key]: value}} : o)));
	const text = (key: string, hint = false, label = l(key)) => (
		<TextField hint={hint ? l(`${key}Hint`) : undefined} key={key} label={label} onChange={x => set(key, x.trim() === '' ? undefined : x)} value={String(v[key] ?? '')} />
	);
	const screens = (value: Value | undefined, none: string) => [
		{label: none, value: ''},
		...[...new Set([...(value ? [String(value)] : []), ...passages])].map(p => ({label: p, value: p}))
	];

	return (
		<>
			<p className="signaly-field-hint">{l('hint')}</p>
			{finale ? (
				<>
					{text('code', true)}
					{text('last', true)}
					<ChoiceField label={l('goto')} onChange={x => set('goto', x || undefined)} options={screens(v.goto, l('none'))} value={String(v.goto ?? '')} />
					<CheckField label={l('early')} onChange={on => set('early', on || undefined)} value={v.early === true} />
					{text('back')}
					{text('event', true)}
				</>
			) : (
				<>
					{text('title', false, l('name'))}
					<RangeField label={l('minutes')} max={30} min={1} onChange={x => set('minutes', x === 5 ? undefined : x)} unit={l('m')} value={Number(v.minutes ?? 5)} />
					{[1, 2, 3].map(n => (
						<fieldset className="signaly-block-row" key={n}>
							<legend>{l('outcome', {n})}</legend>
							{text(`o${n}`, false, l('outcomeName'))}
							<AreaField label={l('outcomeText')} onChange={x => set(`t${n}`, x.trim() === '' ? undefined : x)} value={String(v[`t${n}`] ?? '')} />
							<ChoiceField label={l('outcomeGoto')} onChange={x => set(`goto${n}`, x || undefined)} options={screens(v[`goto${n}`], l('none'))} value={String(v[`goto${n}`] ?? '')} />
						</fieldset>
					))}
					<RangeField label={l('show')} max={60} min={0} onChange={x => set('show', x === 6 ? undefined : x)} unit={l('s')} value={Number(v.show ?? 6)} />
					{text('var', true)}
					{text('event', true)}
					{/* Экспресс Т27 (06, 204): экран финала на телефонах. */}
					<CheckField hint={l('waitHint')} label={l('wait')} onChange={on => set('wait', on || undefined)} value={v.wait === true} />
					<CheckField hint={l('afterOnHint')} label={l('afterOn')} onChange={on => set('after', on ? 0 : undefined)} value={v.after !== undefined} />
					{v.after !== undefined && <RangeField label={l('after')} max={600} min={0} onChange={x => set('after', x)} unit={l('s')} value={Number(v.after)} />}
				</>
			)}
			<h4 className="signaly-block-subtitle">{l('rows')}</h4>
			{rows.map((o, i) => (
				<fieldset className="signaly-block-row" key={i}>
					<legend>
						{i + 1}
						<IconButton disabled={i === 0} icon={<IconArrowUp />} iconOnly label={t('signaly.blocks.pick.up')} onClick={() => setRows(move(rows, i, -1))} />
						<IconButton disabled={i === rows.length - 1} icon={<IconArrowDown />} iconOnly label={t('signaly.blocks.pick.down')} onClick={() => setRows(move(rows, i, 1))} />
						<IconButton disabled={rows.length === 1} icon={<IconTrash />} iconOnly label={t('signaly.blocks.pick.remove')} onClick={() => setRows(rows.filter((_, k) => k !== i))} />
					</legend>
					{(finale ? ['label', 'who', 'text'] : ['label', 'text', 'a', 'b', 'c']).map(key => {
						const props = {label: l(`row.${key}`), onChange: (x: string) => setRow(i, key, x), value: String(o.values[key] ?? '')};

						return key === 'text' ? <AreaField key={key} phone {...props} /> : <TextField key={key} {...props} />;
					})}
					{!finale && (
						<>
							{/* Конструктор-04: другой вопрос, если условие верно. */}
							<CheckField hint={l('row.altOnHint')} label={l('row.altOn')} onChange={on => setRows(rows.map((x, k) => (k === i ? {...x, values: {...x.values, alt: undefined, when: on ? `$${variables[0]?.name ?? 'x'}` : undefined}} : x)))} value={o.values.when !== undefined} />
							{o.values.when !== undefined && (
								<>
									<ExprField label={l('row.when')} onChange={x => setRow(i, 'when', x)} value={String(o.values.when ?? '')} variables={variables} />
									<AreaField label={l('row.alt')} onChange={x => setRow(i, 'alt', x)} phone value={String(o.values.alt ?? '')} />
								</>
							)}
						</>
					)}
					{finale && (
						<>
							{fileChoice(l('row.audio'), String(o.values.audio ?? ''), audio, x => setRow(i, 'audio', x || undefined), l('noSound'))}
							<ChoiceField hint={l('row.passageHint')} label={l('row.passage')} onChange={x => setRow(i, 'passage', x || undefined)} options={screens(o.values.passage, l('none'))} value={String(o.values.passage ?? '')} />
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

/** Письма игроков и «цвета» (экспресс Т27; 06, 203, 541, 793). */
export const PhonesForm: React.FC<CascadeFormProps> = ({audio, block, fileChoice, passages, write}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.blocks.${block.type}.${key}`, options);
	const v = block.values;
	const rows = block.options ?? [];
	const set = (key: string, value: Value | undefined) => write({...block, values: {...v, [key]: value}});
	const setRows = (next: PickOption[]) => write({...block, options: next});
	const setRow = (index: number, key: string, value: Value | undefined) =>
		setRows(rows.map((o, i) => (i === index ? {...o, values: {...o.values, [key]: value}} : o)));
	const text = (key: string, hint = false) => (
		<TextField hint={hint ? l(`${key}Hint`) : undefined} label={l(key)} onChange={x => set(key, x.trim() === '' ? undefined : x)} value={String(v[key] ?? '')} />
	);
	const num = (key: string, min: number, max: number, def: number, unit = 's') => (
		<RangeField label={l(key)} max={max} min={min} onChange={x => set(key, x === def ? undefined : x)} unit={l(unit)} value={Number(v[key] ?? def)} />
	);
	const goto = (
		<ChoiceField
			label={l('goto')}
			onChange={x => set('goto', x || undefined)}
			options={[{label: l('stay'), value: ''}, ...[...new Set([...(v.goto ? [String(v.goto)] : []), ...passages])].map(p => ({label: p, value: p}))]}
			value={String(v.goto ?? '')}
		/>
	);

	if (block.type === 'letters') {
		return (
			<>
				<p className="signaly-field-hint">{l('hint')}</p>
				{text('title')}
				{text('from', true)}
				{text('date', true)}
				{text('why')}
				{num('speed', 5, 100, 25, 'cps')}
				{num('pause', 0, 60, 8)}
				{fileChoice(l('sound'), String(v.sound ?? ''), audio, x => set('sound', x || undefined), l('noSound'))}
				{!!v.sound && <RangeField label={l('volume')} max={100} min={0} onChange={x => set('volume', x === 40 ? undefined : x)} unit="%" value={Number(v.volume ?? 40)} />}
				<ChoiceField hint={l('backHint')} label={l('back')} onChange={x => set('back', x || undefined)} options={['', 'start', 'end'].map(value => ({label: l(`backN.${value || 'none'}`), value}))} value={['start', 'end'].includes(String(v.back)) ? String(v.back) : ''} />
				{text('empty')}
				{text('event')}
				{goto}
			</>
		);
	}
	return (
		<>
			<p className="signaly-field-hint">{l('hint')}</p>
			{text('title')}
			{text('button')}
			{num('seconds', 3, 120, 20)}
			{num('pause', 0, 30, 4)}
			{text('opts', true)}
			{text('end')}
			{text('event')}
			{goto}
			<h4 className="signaly-block-subtitle">{l('rows')}</h4>
			{rows.map((o, i) => (
				<fieldset className="signaly-block-row" key={i}>
					<legend>
						{l('round', {n: i + 1})}
						<IconButton disabled={i === 0} icon={<IconArrowUp />} iconOnly label={t('signaly.blocks.pick.up')} onClick={() => setRows(move(rows, i, -1))} />
						<IconButton disabled={i === rows.length - 1} icon={<IconArrowDown />} iconOnly label={t('signaly.blocks.pick.down')} onClick={() => setRows(move(rows, i, 1))} />
						<IconButton disabled={rows.length === 1} icon={<IconTrash />} iconOnly label={t('signaly.blocks.pick.remove')} onClick={() => setRows(rows.filter((_, k) => k !== i))} />
					</legend>
					<TextField label={l('word')} onChange={x => setRow(i, 'label', x)} value={String(o.values.label ?? '')} />
					<TextField hint={l('okHint')} label={l('ok')} onChange={x => setRow(i, 'ok', x)} value={String(o.values.ok ?? '')} />
					<ColorInput label={l('color')} onChange={color => setRow(i, 'color', color)} value={String(o.values.color ?? '#22cc44')} />
					{fileChoice(l('audio'), String(o.values.audio ?? ''), audio, x => setRow(i, 'audio', x || undefined), l('noSound'))}
				</fieldset>
			))}
			<div className="signaly-block-buttons">
				<button className="signaly-button" onClick={() => setRows([...rows, {values: {label: '', ok: '', color: '#22cc44'}, extra: []}])} type="button">
					{l('add')}
				</button>
			</div>
		</>
	);
};

/** Отсеки на терминале (экспресс Т18; 06, 411, 529, 874, 886): список — из пакета, строка — что своё у отсека. */
export const RoomsForm: React.FC<CascadeFormProps & {images: string[]; rooms: AppGame[]}> = ({audio, block, fileChoice, images, passages, rooms, write}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.blocks.rooms.${key}`, options);
	const v = block.values;
	const rows = block.options ?? [];
	const set = (key: string, value: Value | undefined) => write({...block, values: {...v, [key]: value}});
	const seconds = <RangeField label={l('seconds')} max={120} min={5} onChange={x => set('seconds', x === 30 ? undefined : x)} unit={l('s')} value={Number(v.seconds ?? 30)} />;
	const button = <TextField label={l('button')} onChange={x => set('button', x.trim() === '' ? undefined : x)} value={String(v.button ?? '')} />;
	const setRow = (id: string, key: string, value: Value | undefined) => {
		const at = rows.findIndex(o => String(o.values.room) === id);
		const next = at < 0 ? [...rows, {values: {room: id, [key]: value}, extra: []}] : rows.map((o, i) => (i === at ? {...o, values: {...o.values, [key]: value}} : o));

		// строка без своего — не нужна
		write({...block, options: next.filter(o => Object.keys(o.values).some(k => k !== 'room' && o.values[k] !== undefined))});
	};

	if (block.type === 'roomcode') {
		return (
			<>
				<p className="signaly-field-hint">{l('codeHint')}</p>
				<ChoiceField
					label={l('room')}
					onChange={x => set('room', x)}
					options={[
						...(rooms.some(r => String(r.id) === String(v.room)) ? [] : [{label: v.room ? String(v.room) : l('roomNone'), value: String(v.room ?? '')}]),
						...rooms.map(r => ({label: String(r.name), value: String(r.id)}))
					]}
					value={String(v.room ?? '')}
				/>
				{button}
				{seconds}
			</>
		);
	}
	return (
		<>
			<p className="signaly-field-hint">{l('hint')}</p>
			<TextField label={l('head')} onChange={x => set('title', x)} value={v.title === undefined ? 'ОТСЕКИ' : String(v.title)} />
			<RangeField label={l('columns')} max={5} min={1} onChange={x => set('columns', x)} unit="" value={Number(v.columns ?? 2)} />
			{button}
			{seconds}
			{fileChoice(l('locksound'), String(v.locksound ?? ''), audio, x => set('locksound', x || undefined), l('noSound'))}
			{!!v.locksound && <RangeField label={l('volume')} max={100} min={0} onChange={x => set('volume', x === 100 ? undefined : x)} unit="%" value={Number(v.volume ?? 100)} />}
			{rooms.length === 0 && <p className="signaly-notice">{l('empty')}</p>}
			{rooms.map(r => {
				const id = String(r.id);
				const o = rows.find(x => String(x.values.room) === id)?.values ?? {};

				return (
					<fieldset className="signaly-block-row" key={id}>
						<legend>{String(r.name)}</legend>
						<CheckField label={l('hide')} onChange={on => setRow(id, 'hide', on || undefined)} value={o.hide === true} />
						{o.hide !== true && (
							<>
								<ChoiceField
									hint={l('gotoHint')}
									label={l('goto')}
									onChange={x => setRow(id, 'goto', x || undefined)}
									options={[{label: l('gotoNone'), value: ''}, ...[...new Set([...(o.goto ? [String(o.goto)] : []), ...passages])].map(p => ({label: p, value: p}))]}
									value={String(o.goto ?? '')}
								/>
								{!o.goto && (
									<>
										{fileChoice(l('img'), String(o.img ?? ''), images, x => setRow(id, 'img', x || undefined), l('noImg'))}
										<TextField hint={l('textHint')} label={l('text')} onChange={x => setRow(id, 'text', x.trim() === '' ? undefined : x)} value={String(o.text ?? '')} />
										{r.owner ? (
											<CheckField hint={l('qrHint')} label={l('qr')} onChange={on => setRow(id, 'qr', on || undefined)} value={o.qr === true} />
										) : (
											<CheckField label={l('noqr')} onChange={on => setRow(id, 'noqr', on || undefined)} value={o.noqr === true} />
										)}
									</>
								)}
							</>
						)}
					</fieldset>
				);
			})}
		</>
	);
};

/** Синтез в сцене (экспресс Т22; 06, 418, 527, 863). */
export const SynthForm: React.FC<{block: ScreenBlock; glitches: string[]; passages: string[]; write: CascadeFormProps['write']}> = ({block, glitches, passages, write}) => {
	const {t} = useTranslation();
	const l = (key: string) => t(`signaly.blocks.synth.${key}`);
	const v = block.values;
	const set = (key: string, value: Value | undefined) => write({...block, values: {...v, [key]: value}});
	const text = (key: string, hint = false) => (
		<TextField hint={hint ? l(`${key}Hint`) : undefined} label={l(key)} onChange={x => set(key, x.trim() === '' ? undefined : x)} value={String(v[key] ?? '')} />
	);
	const num = (key: string, max: number, def: number) => <RangeField label={l(key)} max={max} min={0} onChange={x => set(key, x === def ? undefined : x)} unit="" value={Number(v[key] ?? def)} />;
	const pick = (key: string, list: string[], none: string) => (
		<ChoiceField label={l(key)} onChange={x => set(key, x || undefined)} options={[{label: none, value: ''}, ...[...new Set([...(v[key] ? [String(v[key])] : []), ...list])].map(p => ({label: p, value: p}))]} value={String(v[key] ?? '')} />
	);

	return (
		<>
			<p className="signaly-field-hint">{l('hint')}</p>
			{text('title')}
			{text('show', true)}
			<CheckField label={l('always')} onChange={on => set('always', on || undefined)} value={v.always === true} />
			{text('ask')}
			{text('yes')}
			{text('box', true)}
			{text('boxvar', true)}
			{text('stock', true)}
			{text('hand', true)}
			{num('extra', 20, 5)}
			{text('text', true)}
			{text('go')}
			{text('back')}
			{num('seconds', 180, 60)}
			{num('step', 60, 10)}
			{num('least', 60, 10)}
			{pick('glitch', glitches, l('none'))}
			{text('event')}
			{pick('exit', passages, l('stay'))}
		</>
	);
};
