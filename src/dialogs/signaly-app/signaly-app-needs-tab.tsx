// «Twine СИГНАЛЫ 2», экспресс Т19 (К9, К8; 06, 184, 185, 354, 360, 405, 862; app/05, П-153…П-155): вкладки «Вещества» (дозы, шкафчик,
// ящики) и «Зависимости», «Голос» → «Фильтр» с проверкой фразы. Слова и фразы пишет автор — в программе их нет.

import * as React from 'react';
import type {Story} from '../../store/stories';
import type {CodeTable} from '../../util/signaly/signaly-codes';
import type {AppGame} from '../../util/signaly/signaly-app';
import {randomDigits, uid} from '../../util/signaly/signaly-app-model';
import {censorFind, normBox, normCabinet, normCensor, normDep, normRes, voiceStrict} from '../../util/signaly/signaly-app-needs';
import {normAir, normLine} from '../../util/signaly/signaly-app-spyhack';
import {storySheets} from '../../util/signaly/signaly-app-rooms';
import {CheckField, ChoiceField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {accountLabel, AccountsField, AppActions, AppRefsContext, AreaInput, ChapterField, Checks, ItemList, NumField, usePhoneL} from './signaly-app-fields';
import {AppMediaPick} from './signaly-app-media-pick';
import {TabProps, usedCodes} from './signaly-app-tabs';

/* eslint-disable @typescript-eslint/no-explicit-any */

const listOf = (x: unknown): any[] => (Array.isArray(x) ? x : []);

/** Общая или личная переменная из окна «Переменные». */
const VarField: React.FC<{hint?: string; label: string; onChange: (v: string) => void; personal: boolean; value: string}> = ({hint, label, onChange, personal, value}) => {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const items = refs.shared.filter(v => !!v.personal === personal);

	return (
		<ChoiceField
			hint={hint}
			label={label}
			onChange={onChange}
			options={[
				{label: l('res.varNone'), value: ''},
				...(value && !items.some(v => v.name === value) ? [{label: l(personal ? 'res.varNotPersonal' : 'res.varNotShared', {name: value}), value}] : []),
				...items.map(v => ({label: v.label ? `${v.label} ($${v.name})` : `$${v.name}`, value: v.name}))
			]}
			value={value}
		/>
	);
};

export const RefField: React.FC<{hint?: string; items: Array<{id: string; name: string}>; label: string; none: string; onChange: (v: string) => void; value: string}> = props => {
	const l = usePhoneL();
	const {hint, items, label, none, onChange, value} = props;

	return (
		<ChoiceField
			hint={hint}
			label={label}
			onChange={onChange}
			options={[
				{label: none, value: ''},
				...(value && !items.some(x => x.id === value) ? [{label: l('res.gone', {id: value}), value}] : []),
				...items.map(x => ({label: x.name, value: x.id}))
			]}
			value={value}
		/>
	);
};

/** Вещество: своя форма у вкладки и у окна конструктора (КН-11). */
export const ResForm: React.FC<{res: AppGame; set: (patch: AppGame) => void}> = ({res, set}) => {
	const l = usePhoneL();
	const r = normRes(res);

	return (
		<div className="signaly-phone-form">
			<TextField label={l('res.name')} onChange={name => set({name})} value={r.name} />
			<VarField hint={l('res.varHint')} label={l('res.var')} onChange={v => set({var: v})} personal value={r.var} />
			<AreaInput rich label={l('apps.desc')} onChange={desc => set({desc})} value={r.desc} />
			<TextField hint={l('apps.voiceHint')} label={l('apps.voice')} onChange={voice => set({voice})} value={r.voice} />
			<TextField label={l('res.takeText')} onChange={takeText => set({takeText})} value={r.takeText} />
			<h5 className="signaly-block-subtitle">{l('res.takeActions')}</h5>
			<AppActions actions={r.takeActions} onChange={takeActions => set({takeActions})} self />
			<CheckField hint={l('res.anyHint')} label={l('res.any')} onChange={any => set({any})} value={r.any} />
			<CheckField hint={l('res.keepHint')} label={l('res.keep')} onChange={keep => set({keep})} value={r.keep} />
			<NumField hint={l('res.calmMinHint')} label={l('res.calmMin')} onChange={calmMin => set({calmMin: Math.max(0, calmMin)})} value={r.calmMin} />
			<NumField hint={l('res.denyChHint')} label={l('res.denyCh')} onChange={v => set({denyCh: Math.max(0, Math.round(v))})} value={r.denyCh} />
			{r.denyCh > 0 && (
				<>
					<NumField label={l('res.denyMin')} onChange={denyMin => set({denyMin: Math.max(0, denyMin)})} value={r.denyMin} />
					<TextField label={l('res.denyText')} onChange={denyText => set({denyText})} value={r.denyText} />
				</>
			)}
		</div>
	);
};

/** Медицинский шкаф с веществом. */
export const CabinetForm: React.FC<{game: AppGame; setGame: (g: AppGame) => void}> = ({game, setGame}) => {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const people = refs.accounts.map(a => ({id: a.id, name: accountLabel(a)}));
	const cab = normCabinet(game.cabinet);
	const setCab = (patch: AppGame) => setGame({...game, cabinet: {...(game.cabinet ?? {}), ...patch}});

	return (
		<>
			<CheckField hint={l('res.cabinetHint')} label={l('res.cabinetOn')} onChange={on => setCab({on})} value={cab.on} />
			{cab.on && (
				<>
					<TextField label={l('rooms.name')} onChange={name => setCab({name})} value={cab.name} />
					<TextField label={l('res.code')} onChange={code => setCab({code})} value={cab.code} />
					<RefField items={refs.res} label={l('res.cabRes')} none={l('res.choose')} onChange={v => setCab({res: v})} value={cab.res} />
					<VarField hint={l('res.cabVarHint')} label={l('res.cabVar')} onChange={v => setCab({var: v})} personal={false} value={cab.var} />
					<RefField items={people} label={l('res.medic')} none={l('res.choose')} onChange={medic => setCab({medic})} value={cab.medic} />
					<AreaInput rich label={l('res.cabText')} onChange={text => setCab({text})} value={cab.text} />
					<RefField hint={l('res.stealHint')} items={refs.games} label={l('res.steal')} none={l('res.stealNone')} onChange={stealGame => setCab({stealGame})} value={cab.stealGame} />
					<h5 className="signaly-block-subtitle">{l('res.break')}</h5>
					<AppActions actions={cab.breakActions} onChange={breakActions => setCab({breakActions})} self />
				</>
			)}
		</>
	);
};

/** Лоток (хранилище) с веществом. */
export const BoxForm: React.FC<{box: AppGame; set: (patch: AppGame) => void}> = ({box, set}) => {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const b = normBox(box);

	return (
		<>
			<TextField label={l('res.boxName')} onChange={name => set({name})} value={b.name} />
			<TextField label={l('res.boxCode')} onChange={code => set({code})} value={b.code} />
			<TextField label={l('res.boxText')} onChange={text => set({text})} value={b.text} />
			{/* Экспресс Т22 (П-158; 06, 863): хранилище синтеза — «сколько отдать» в общую переменную. */}
			<VarField hint={l('res.boxVarHint')} label={l('res.boxVar')} onChange={v => set({var: v})} personal={false} value={b.var} />
			{!!b.var && <RefField items={refs.res} label={l('res.boxRes')} none={l('res.choose')} onChange={v => set({res: v})} value={b.res} />}
		</>
	);
};

export const ResTab: React.FC<TabProps> = ({game, sel, setGame, setSel, table}) => {
	const l = usePhoneL();
	const res = listOf(game.res);
	const boxes = listOf(game.boxes);
	const i = Math.min(sel.res ?? 0, Math.max(0, res.length - 1));
	const r = res[i];
	const set = (patch: AppGame) => setGame({...game, res: res.map((x, k) => (k === i ? {...x, ...patch} : x))});
	const setBox = (at: number, patch: AppGame) => setGame({...game, boxes: boxes.map((x, k) => (k === at ? {...x, ...patch} : x))});
	const free = () => randomDigits(6, usedCodes(game, table));

	return (
		<>
			<div className="signaly-phone-split">
				<div className="signaly-phone-list">
					<div className="signaly-field-hint">{l('res.intro')}</div>
					<ItemList
						addLabel={l('res.add')}
						confirmDelete={x => l('confirmDelete', {name: x.name})}
						items={res}
						label={x => (
							<>
								{String(x.name ?? '')}
								<span className="signaly-sound-file">{x.var ? `$${x.var}` : l('res.noVar')}</span>
							</>
						)}
						onAdd={() => {
							setGame({...game, res: [...res, {id: uid('rs'), name: l('res.newName', {n: res.length + 1}), var: ''}]});
							setSel('res', res.length);
						}}
						onChange={next => setGame({...game, res: next})}
						onSelect={k => setSel('res', k)}
						selected={i}
					/>
				</div>
				{r && <ResForm res={r} set={set} />}
			</div>
			<h3>{l('res.cabinet')}</h3>
			<CabinetForm game={game} setGame={setGame} />
			<h3>{l('res.boxes')}</h3>
			<div className="signaly-field-hint">{l('res.boxesHint')}</div>
			{boxes.map((raw, at) => {
				const b = normBox(raw);

				return (
					<fieldset className="signaly-block-row" key={b.id}>
						<legend>
							{b.name}{' '}
							<button className="signaly-button" onClick={() => window.confirm(l('confirmDelete', {name: b.name})) && setGame({...game, boxes: boxes.filter((_, k) => k !== at)})} type="button">
								{l('res.boxDel')}
							</button>
						</legend>
						<BoxForm box={raw} set={patch => setBox(at, patch)} />
					</fieldset>
				);
			})}
			<button className="signaly-button" onClick={() => setGame({...game, boxes: [...boxes, {id: uid('bx'), name: l('res.boxNew', {n: boxes.length + 1}), code: free(), text: ''}]})} type="button">
				{l('res.boxAdd')}
			</button>
		</>
	);
};

/** Зависимость: своя форма у вкладки и у окна конструктора (КН-11). */
export const DepForm: React.FC<{dep: AppGame; set: (patch: AppGame) => void; story: Story; table: CodeTable}> = ({dep, set, story, table}) => {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const d = normDep(dep);
	const people = refs.accounts.map(a => ({id: a.id, name: accountLabel(a)}));
	const glitches = refs.glitches.map(g => ({id: String(g.id), name: String(g.name || g.id)}));
	// таблица «Коды» — рабочая (ещё не сохранённая)
	const sheets = React.useMemo(() => storySheets(story.passages, table), [story.passages, table]);
	const area = (key: string, hint = false) => <AreaInput hint={hint ? l(`deps.${key}Hint`) : undefined} label={l(`deps.${key}`)} onChange={v => set({[key]: v})} rows={4} value={d[key]} />;
	const text = (key: string) => <TextField label={l(`deps.${key}`)} onChange={v => set({[key]: v})} value={d[key]} />;
	const check = (key: string) => <CheckField label={l(`deps.${key}`)} onChange={v => set({[key]: v})} value={d[key]} />;
	const number = (key: string, hint = false) => <NumField hint={hint ? l(`deps.${key}Hint`) : undefined} label={l(`deps.${key}`)} onChange={v => set({[key]: Math.max(0, v)})} value={d[key]} />;
	const numbers = (key: string) => <NumbersField hint={l(`deps.${key}Hint`)} key={`${d.id}-${key}`} label={l(`deps.${key}`)} onChange={v => set({[key]: v})} value={d[key]} />;

	return (
		<div className="signaly-phone-form">
			<TextField hint={l('deps.nameHint')} label={l('deps.name')} onChange={name => set({name})} value={d.name} />
			<RefField items={people} label={l('deps.acc')} none={l('res.choose')} onChange={acc => set({acc})} value={d.acc} />
			<Checks empty={l('deps.resNone')} items={refs.res.map(r => ({id: r.id, label: r.name}))} label={l('deps.res')} onChange={res => set({res})} value={d.res} />
			{check('any')}
			{check('say')}
			{d.say && (
				<>
					<RefField items={people} label={l('deps.sayTo')} none={l('deps.sayAny')} onChange={sayTo => set({sayTo})} value={d.sayTo} />
					{area('says')}
					{text('sayHint')}
					{check('soft')}
					{number('sub')}
				</>
			)}
			<h3>{l('deps.when')}</h3>
			<NumField label={l('deps.fromCh')} min={1} onChange={v => set({fromCh: Math.max(1, Math.round(v))})} value={d.fromCh} />
			{number('fromMin')}
			{numbers('gap')}
			{numbers('steps')}
			{number('max')}
			{number('calmRead')}
			<h3>{l('deps.look')}</h3>
			{area('lines1', true)}
			{area('lines2')}
			{area('lines3')}
			<RefField items={glitches} label={l('deps.glitch2')} none={l('deps.none')} onChange={glitch2 => set({glitch2})} value={d.glitch2} />
			<RefField items={glitches} label={l('deps.glitch3')} none={l('deps.none')} onChange={glitch3 => set({glitch3})} value={d.glitch3} />
			{check('vib')}
			{check('cam')}
			{check('still')}
			{d.still && area('stillLines')}
			<AppMediaPick hint={l('deps.whisperHint')} label={l('deps.whisper')} onChange={whisper => set({whisper})} story={story} type="audio" value={d.whisper} />
			{d.whisper && <RefField items={sheets} label={l('deps.stopSheet')} none={l('deps.none')} onChange={stopSheet => set({stopSheet})} value={d.stopSheet} />}
			{[...d.voices, ''].map((file: string, k) => (
				<AppMediaPick
					key={k}
					label={l('deps.voices', {n: k + 1})}
					onChange={v => set({voices: [...d.voices.slice(0, k), v, ...d.voices.slice(k + 1)].filter(Boolean)})}
					story={story}
					type="audio"
					value={file}
				/>
			))}
			{area('fadeLines')}
			<h3>{l('deps.late')}</h3>
			{number('lateCh', true)}
			{d.lateCh > 0 && (
				<>
					{number('lateFrom')}
					{number('lateTo')}
					{text('lateText')}
					{text('lateText2')}
				</>
			)}
		</div>
	);
};

/** Счётчик, который глушит все зависимости разом. */
export const DepFadeField: React.FC<{game: AppGame; setGame: (g: AppGame) => void}> = ({game, setGame}) => {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);

	return (
		<ChoiceField
			hint={l('deps.fadeHint')}
			label={l('deps.fade')}
			onChange={depFade => setGame({...game, depFade: depFade || undefined})}
			options={[
				{label: l('res.varNone'), value: ''},
				...(game.depFade && !refs.shared.some(v => v.name === game.depFade) ? [{label: `$${game.depFade}`, value: String(game.depFade)}] : []),
				...refs.shared.map(v => ({label: v.label || `$${v.name}`, value: v.name}))
			]}
			value={String(game.depFade ?? '')}
		/>
	);
};

export const DepsTab: React.FC<TabProps & {story: Story}> = ({game, sel, setGame, setSel, story, table}) => {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const deps = listOf(game.deps);
	const i = Math.min(sel.deps ?? 0, Math.max(0, deps.length - 1));
	const d = deps[i];
	const set = (patch: AppGame) => setGame({...game, deps: deps.map((x, k) => (k === i ? {...x, ...patch} : x))});
	const people = refs.accounts.map(a => ({id: a.id, name: accountLabel(a)}));

	return (
		<div className="signaly-phone-split">
			<div className="signaly-phone-list">
				<div className="signaly-field-hint">{l('deps.intro')}</div>
				<ItemList
					addLabel={l('deps.add')}
					confirmDelete={x => l('confirmDelete', {name: x.name})}
					items={deps}
					label={x => (
						<>
							{String(x.name ?? '')}
							<span className="signaly-sound-file">{people.find(p => p.id === x.acc)?.name ?? l('deps.noAcc')}</span>
						</>
					)}
					onAdd={() => {
						setGame({...game, deps: [...deps, {id: uid('dp'), name: l('deps.newName', {n: deps.length + 1}), acc: refs.accounts[0]?.id ?? '', res: []}]});
						setSel('deps', deps.length);
					}}
					onChange={next => setGame({...game, deps: next})}
					onSelect={k => setSel('deps', k)}
					selected={i}
				/>
				<DepFadeField game={game} setGame={setGame} />
			</div>
			{d && <DepForm dep={d} set={set} story={story} table={table} />}
		</div>
	);
};

/** «90, 60» — список чисел; пока набирают — как набрано. */
export const NumbersField: React.FC<{hint: string; label: string; onChange: (v: number[]) => void; value: number[]}> = ({hint, label, onChange, value}) => {
	const [text, setText] = React.useState(value.join(', '));

	return (
		<TextField
			hint={hint}
			label={label}
			onChange={v => {
				setText(v);
				onChange(v.split(/[,;\s]+/).map(Number).filter(x => x > 0));
			}}
			value={text}
		/>
	);
};

/** «Голос» → «Фильтр» (06, 354, 405, 406, 875, 888): списки автора и проверка фразы. */
export const CensorFields: React.FC<{game: AppGame; setGame: (g: AppGame) => void}> = ({game, setGame}) => {
	const l = usePhoneL();
	const [said, setSaid] = React.useState('');
	const c = normCensor(game.censor);
	const set = (patch: AppGame) => setGame({...game, censor: {...(game.censor ?? {}), ...patch}});
	const area = (key: string) => <AreaInput hint={l(`censor.${key}Hint`)} label={l(`censor.${key}`)} onChange={v => set({[key]: v})} rows={key === 'pairs' || key === 'keys' ? 8 : 3} value={c[key]} />;
	const hit = said.trim() ? censorFind(c, said) : undefined;

	return (
		<>
			<div className="signaly-field-hint">{l('censor.intro')}</div>
			<CheckField label={l('censor.on')} onChange={on => set({on})} value={c.on} />
			<NumField label={l('censor.fromCh')} min={1} onChange={v => set({fromCh: Math.max(1, Math.round(v))})} value={c.fromCh} />
			<CheckField hint={l('censor.freeHint')} label={l('censor.free')} onChange={free => set({free})} value={c.free} />
			{area('pairs')}
			{area('keys')}
			{area('neg')}
			{area('notNeg')}
			{area('curse')}
			{area('except')}
			{area('curseText')}
			<TextField hint={l('censor.alertWordHint')} label={l('censor.alertWord')} onChange={alertWord => set({alertWord})} value={c.alertWord} />
			<TextField label={l('censor.alertText')} onChange={alertText => set({alertText})} value={c.alertText} />
			<h3>{l('censor.test')}</h3>
			<TextField hint={l('censor.testHint')} label={l('censor.said')} onChange={setSaid} value={said} />
			{said.trim() !== '' && (
				<div className="signaly-notice" role="status">
					{hit ? l('censor.hit', {answers: hit.answers.join(' / '), hit: hit.hit, why: l(`censor.why.${hit.why}`)}) : l('censor.miss')}
				</div>
			)}
			<LineFields game={game} setGame={setGame} />
			<AirFields game={game} setGame={setGame} />
		</>
	);
};

export const VoiceStrictField: React.FC<{game: AppGame; setGame: (g: AppGame) => void}> = ({game, setGame}) => {
	const l = usePhoneL();

	return (
		<NumField
			hint={l('voice.strictHint')}
			label={l('voice.strict')}
			max={100}
			min={30}
			onChange={strict => setGame({...game, voice: {...(game.voice ?? {}), strict: Math.max(30, Math.min(100, Math.round(strict)))}})}
			value={voiceStrict(game)}
		/>
	);
};

/** Горячая линия (экспресс Т21; П-157; 06, 879, 896, 914). */
const LineFields: React.FC<{game: AppGame; setGame: (g: AppGame) => void}> = ({game, setGame}) => {
	const l = usePhoneL();
	const x = normLine(game.line);
	const set = (patch: AppGame) => setGame({...game, line: {...(game.line ?? {}), ...patch}});
	const text = (key: string, hint = false) => <TextField hint={hint ? l(`line.${key}Hint`) : undefined} label={l(`line.${key}`)} onChange={v => set({[key]: v})} value={x[key]} />;

	return (
		<>
			<h3>{l('line.head')}</h3>
			<CheckField hint={l('line.onHint')} label={l('line.on')} onChange={on => set({on})} value={x.on} />
			{x.on && (
				<>
					<ChapterField label={l('line.ch')} onChange={ch => set({ch})} value={x.ch} />
					{text('code', true)}
					{text('title')}
					{text('ask')}
					<NumField label={l('line.secs')} min={5} onChange={secs => set({secs: Math.max(5, Math.round(secs))})} value={x.secs} />
					<CheckField label={l('line.useCensor')} onChange={useCensor => set({useCensor})} value={x.useCensor} />
					<AreaInput hint={l('line.triggersHint')} label={l('line.triggers')} onChange={triggers => set({triggers})} rows={4} value={x.triggers} />
					{text('okText')}
					{text('noText')}
					<AccountsField hint={l('line.denyWhoHint')} label={l('line.denyWho')} onChange={denyWho => set({denyWho})} value={x.denyWho} />
					{text('denyText', true)}
					<h5 className="signaly-block-subtitle">{l('line.okActions')}</h5>
					<AppActions actions={x.okActions} onChange={okActions => set({okActions})} self />
				</>
			)}
		</>
	);
};

/** Чужие записи на радио телефона (экспресс Т21; П-157; 06, 432, 680, 880). */
const AirFields: React.FC<{game: AppGame; setGame: (g: AppGame) => void}> = ({game, setGame}) => {
	const l = usePhoneL();
	const x = normAir(game.air);
	const set = (patch: AppGame) => setGame({...game, air: {...(game.air ?? {}), ...patch}});

	return (
		<>
			<h3>{l('air.head')}</h3>
			<CheckField hint={l('air.onHint')} label={l('air.on')} onChange={on => set({on})} value={x.on} />
			{x.on && (
				<>
					<ChapterField label={l('air.ch')} onChange={ch => set({ch})} value={x.ch} />
					<NumField label={l('air.n')} min={1} onChange={n => set({n: Math.max(1, Math.round(n))})} value={x.n} />
					<NumField label={l('air.sec')} min={1} onChange={sec => set({sec: Math.max(1, sec)})} value={x.sec} />
				</>
			)}
		</>
	);
};
