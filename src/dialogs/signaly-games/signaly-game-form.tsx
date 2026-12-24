// «Twine СИГНАЛЫ»: форма мини-игры окна «Мини-игры» (Терминал-01, блок К0; Т25-2 А — собирать в Twine,
// окно «Мини-игры»). Поля — как вкладка «Мини-игры» редактора приложения (П25 — конструктор, app/05
// П-91; П29 — камера на QR, П-105; П30 — развилки, П-106): game.games[] (normGame — signaly-app-games.ts).

import * as React from 'react';
import {AppGame} from '../../util/signaly/signaly-app';
import {gameCo, gameKinds, gameQr, gameRepeats, newBranch, newFork, normGame} from '../../util/signaly/signaly-app-games';
import {CheckField, ChoiceField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {
	AccountsField,
	AppActions,
	AppRefsContext,
	AreaInput,
	ChapterField,
	ColorInput,
	NumField,
	usePhoneL,
	WhenList
} from '../signaly-app/signaly-app-fields';

/* eslint-disable @typescript-eslint/no-explicit-any */

const arr = (v: unknown): AppGame[] => (Array.isArray(v) ? v : []);

/** Целое поле игры в пределах формата (как nm() редактора и пределы normGame). */
const Int: React.FC<{
	hint?: string;
	label: string;
	min: number;
	max: number;
	onChange: (v: number) => void;
	value: unknown;
}> = ({hint, label, max, min, onChange, value}) => (
	<NumField hint={hint} label={label} max={max} min={min} onChange={v => onChange(Math.round(v))} value={Number(value) || 0} />
);

const Branch: React.FC<{
	b: AppGame;
	coop: boolean;
	first: boolean;
	j: number;
	onDelete: () => void;
	set: (patch: AppGame) => void;
	voice: boolean;
}> = ({b, coop, first, j, onDelete, set, voice}) => {
	const l = usePhoneL();

	return (
		<fieldset className="signaly-block-row signaly-game-branch">
			<legend>
				{l(first ? 'games.branchFirst' : 'games.branchN', {n: j + 1})}{' '}
				<button className="signaly-button" onClick={onDelete} type="button">
					{l('games.delete')}
				</button>
			</legend>
			<TextField label={l('games.branchName')} onChange={name => set({name})} value={String(b.name ?? '')} />
			<TextField label={l('games.branchHint')} onChange={hint => set({hint})} value={String(b.hint ?? '')} />
			{voice && <TextField label={l('games.branchVoice')} onChange={v => set({voice: v})} value={String(b.voice ?? '')} />}
			<TextField label={l('games.branchValue')} onChange={value => set({value})} value={String(b.value ?? '')} />
			<AccountsField label={l('games.branchWho')} onChange={who => set({who})} value={b.who} />
			<ChapterField label={l('games.branchChapter')} onChange={chapter => set({chapter})} value={b.chapter} />
			<div className="signaly-field-label">{l('games.branchWhen')}</div>
			<WhenList onChange={when => set({when})} value={b.when} />
			<TextField label={l('games.branchOther')} onChange={otherText => set({otherText})} value={String(b.otherText ?? '')} />
			<TextField label={l('games.branchOk')} onChange={okText => set({okText})} value={String(b.okText ?? '')} />
			<TextField label={l('games.branchFail')} onChange={failText => set({failText})} value={String(b.failText ?? '')} />
			<div className="signaly-field-label">{l('games.branchOkActions')}</div>
			<AppActions actions={b.okActions} co={coop} onChange={okActions => set({okActions})} self />
			<div className="signaly-field-label">{l('games.branchFailActions')}</div>
			<AppActions actions={b.failActions} co={coop} loud onChange={failActions => set({failActions})} self />
		</fieldset>
	);
};

const Forks: React.FC<{x: AppGame; set: (patch: AppGame) => void}> = ({set, x}) => {
	const l = usePhoneL();
	const forks = arr(x.forks);
	const stages = Number(x.stages) || 1;
	const coop = gameCo(x);
	const where = [
		...Array.from({length: Math.max(0, stages - 1)}, (_, i) => ({label: l('games.forkAfterStage', {n: i + 1}), value: String(i + 1)})),
		{label: l('games.forkAfterWin'), value: '99'}
	];
	const setFork = (i: number, patch: AppGame) => set({forks: forks.map((f, k) => (k === i ? {...f, ...patch} : f))});

	return (
		<>
			<h5 className="signaly-block-subtitle">{l('games.forks', {n: forks.length})}</h5>
			<div className="signaly-field-hint">{l('games.forksHint')}</div>
			{forks.map((f, i) => {
				const branches = arr(f.branches);
				const setBranch = (j: number, patch: AppGame) => setFork(i, {branches: branches.map((b, k) => (k === j ? {...b, ...patch} : b))});
				const after = Number(f.after) >= stages ? 99 : Number(f.after) || 99;

				return (
					<fieldset className="signaly-block-row signaly-game-fork" key={i}>
						<legend>
							{l('games.forkN', {n: i + 1})}{' '}
							<button className="signaly-button" onClick={() => set({forks: forks.filter((_, k) => k !== i)})} type="button">
								{l('games.delete')}
							</button>
						</legend>
						<ChoiceField label={l('games.forkWhere')} onChange={v => setFork(i, {after: Number(v) || 99})} options={where} value={String(after)} />
						<Int hint={l('games.forkSecHint')} label={l('games.forkSec')} max={3600} min={0} onChange={sec => setFork(i, {sec})} value={f.sec} />
						<TextField label={l('games.forkTitle')} onChange={title => setFork(i, {title})} value={String(f.title ?? '')} />
						<TextField label={l('games.forkText')} onChange={text => setFork(i, {text})} value={String(f.text ?? '')} />
						<TextField label={l('games.forkWatch')} onChange={watchText => setFork(i, {watchText})} value={String(f.watchText ?? '')} />
						<TextField hint={l('games.forkVarHint')} label={l('games.forkVar')} onChange={v => setFork(i, {var: v})} value={String(f.var ?? '')} />
						{coop && (
							<ChoiceField
								label={l('games.forkBy')}
								onChange={by => setFork(i, {by})}
								options={['lead', 'each'].map(v => ({label: l(`games.forkBys.${v}`), value: v}))}
								value={f.by === 'each' ? 'each' : 'lead'}
							/>
						)}
						{branches.map((b, j) => (
							<Branch
								b={b}
								coop={coop}
								first={j === 0}
								j={j}
								key={j}
								onDelete={() => setFork(i, {branches: branches.filter((_, k) => k !== j)})}
								set={patch => setBranch(j, patch)}
								voice={x.kind === 'voice2'}
							/>
						))}
						<button className="signaly-button" onClick={() => setFork(i, {branches: [...branches, newBranch()]})} type="button">
							{l('games.branchAdd')}
						</button>
					</fieldset>
				);
			})}
			<button className="signaly-button" onClick={() => set({forks: [...forks, newFork()]})} type="button">
				{l('games.forkAdd')}
			</button>
		</>
	);
};

export const GameForm: React.FC<{x: AppGame; set: (patch: AppGame) => void}> = ({set, x}) => {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const pairs = arr(x.pairs);
	const partners: string[] = Array.isArray(x.partners) ? x.partners : [];
	const qrBy: AppGame = x.qrBy && typeof x.qrBy === 'object' ? x.qrBy : {};
	const own = x.kind === 'qr' || gameCo(x);
	const coop = gameCo(x);
	const setPair = (i: number, patch: AppGame) => set({pairs: pairs.map((p, k) => (k === i ? {...p, ...patch} : p))});
	// Строки QR — как набраны (пустые строки не пропадают при наборе); форма пересоздаётся на каждую игру (key).
	const [qrText, setQrText] = React.useState(() => arr(x.qrList).join('\n'));

	return (
		<>
			<h5 className="signaly-block-subtitle">{l('games.game')}</h5>
			<ChoiceField
				label={l('games.kind')}
				onChange={kind => set(kind === 'circle' || kind === 'quiz' || kind === 'qrall' ? normGame({...x, kind}) : {kind})}
				options={gameKinds.map(v => ({label: l(`games.kinds.${v}`), value: v}))}
				value={String(x.kind || 'voice2')}
			/>
			<TextField label={l('games.name')} onChange={name => set({name})} value={String(x.name ?? '')} />
			<TextField label={l('games.title')} onChange={title => set({title})} value={String(x.title ?? '')} />
			<Int label={l('games.stages')} max={50} min={1} onChange={stages => set({stages})} value={x.stages} />
			<Int hint={x.kind === 'circle' ? l('games.maxErrCircle') : undefined} label={l('games.maxErr')} max={50} min={x.kind === 'circle' ? 0 : 1} onChange={maxErr => set({maxErr})} value={x.maxErr} />
			<ChoiceField
				label={l('games.repeat')}
				onChange={repeat => set({repeat})}
				options={gameRepeats.map(v => ({label: l(`games.repeats.${v}`), value: v}))}
				value={String(x.repeat || 'any')}
			/>
			{x.repeat === 'pause' && <Int label={l('games.pauseMin')} max={1440} min={0} onChange={pauseMin => set({pauseMin})} value={x.pauseMin} />}
			{(x.kind === 'voice2' || x.kind === 'quiz') && <CheckField label={l(x.kind === 'quiz' ? 'games.randomQuiz' : 'games.random')} onChange={random => set({random})} value={x.random !== false} />}
			<ChoiceField
				label={l('games.failFrom')}
				onChange={failFrom => set({failFrom})}
				options={['zero', 'stage'].map(v => ({label: l(`games.failFroms.${v}`), value: v}))}
				value={x.failFrom === 'stage' ? 'stage' : 'zero'}
			/>

			{x.kind === 'voice2' && (
				<>
					<h5 className="signaly-block-subtitle">{l('games.pairs')}</h5>
					<div className="signaly-field-hint">{l('games.pairsHint')}</div>
					{pairs.map((p, i) => (
						<fieldset className="signaly-block-row signaly-game-pair" key={i}>
							<legend>
								{l('games.pairN', {n: i + 1})}{' '}
								<button className="signaly-button" onClick={() => set({pairs: pairs.filter((_, k) => k !== i)})} type="button">
									{l('games.delete')}
								</button>
							</legend>
							<TextField label={l('games.pairQ')} onChange={q => setPair(i, {q})} value={String(p.q ?? '')} />
							<TextField label={l('games.pairOk')} onChange={ok => setPair(i, {ok})} value={String(p.ok ?? '')} />
							<TextField label={l('games.pairNo')} onChange={no => setPair(i, {no})} value={String(p.no ?? '')} />
						</fieldset>
					))}
					<button className="signaly-button" onClick={() => set({pairs: [...pairs, {q: '', ok: '', no: ''}]})} type="button">
						{l('games.pairAdd')}
					</button>
				</>
			)}

			{/* Экспресс Т27 (П-170; 06, 615): вопрос и четыре варианта. */}
			{x.kind === 'quiz' && (
				<>
					<h5 className="signaly-block-subtitle">{l('games.quiz')}</h5>
					<div className="signaly-field-hint">{l('games.quizHint')}</div>
					{pairs.map((p, i) => (
						<fieldset className="signaly-block-row signaly-game-pair" key={i}>
							<legend>
								{l('games.quizN', {n: i + 1})}{' '}
								<button className="signaly-button" onClick={() => set({pairs: pairs.filter((_, k) => k !== i)})} type="button">
									{l('games.delete')}
								</button>
							</legend>
							<TextField label={l('games.quizQ')} onChange={q => setPair(i, {q})} value={String(p.q ?? '')} />
							<TextField label={l('games.quizOk')} onChange={ok => setPair(i, {ok})} value={String(p.ok ?? '')} />
							{['no', 'no2', 'no3'].map((key, n) => (
								<TextField key={key} label={l('games.quizNo', {n: n + 1})} onChange={v => setPair(i, {[key]: v})} value={String(p[key] ?? '')} />
							))}
						</fieldset>
					))}
					<button className="signaly-button" onClick={() => set({pairs: [...pairs, {q: '', ok: '', no: '', no2: '', no3: ''}]})} type="button">
						{l('games.quizAdd')}
					</button>
				</>
			)}

			{x.kind === 'slider' && (
				<>
					<h5 className="signaly-block-subtitle">{l('games.slider')}</h5>
					<div className="signaly-field-hint">{l('games.sliderHint')}</div>
					<Int label={l('games.speed')} max={200} min={1} onChange={speed => set({speed})} value={x.speed} />
					<Int label={l('games.band')} max={80} min={4} onChange={band => set({band})} value={x.band} />
					<Int label={l('games.holdSec')} max={120} min={1} onChange={holdSec => set({holdSec})} value={x.holdSec} />
					<Int label={l('games.silent')} max={100} min={0} onChange={silent => set({silent})} value={x.silent} />
				</>
			)}

			{x.kind === 'code' && (
				<>
					<h5 className="signaly-block-subtitle">{l('games.code')}</h5>
					<div className="signaly-field-hint">{l('games.codeHint')}</div>
					<Int label={l('games.digits')} max={12} min={1} onChange={digits => set({digits})} value={x.digits} />
					<Int label={l('games.showSec')} max={30} min={1} onChange={showSec => set({showSec})} value={x.showSec} />
					<Int label={l('games.grow')} max={4} min={0} onChange={grow => set({grow})} value={x.grow} />
				</>
			)}

			{/* Экспресс Т25 (П69; П-115): круг со стрелкой и зоной. */}
			{x.kind === 'circle' && (
				<>
					<h5 className="signaly-block-subtitle">{l('games.circle')}</h5>
					<div className="signaly-field-hint">{l('games.circleHint')}</div>
					<NumField label={l('games.zone')} max={300} min={10} onChange={zone => set({zone})} value={Number(x.zone ?? 90)} />
					<NumField label={l('games.turnSec')} max={20} min={0.5} onChange={turnSec => set({turnSec})} value={Number(x.turnSec ?? 2)} />
					<NumField label={l('games.zoneCut')} max={90} onChange={zoneCut => set({zoneCut})} value={Number(x.zoneCut ?? 30)} />
					<NumField label={l('games.zoneUp')} max={200} onChange={zoneUp => set({zoneUp})} value={Number(x.zoneUp ?? 30)} />
					<CheckField hint={l('games.easeHint')} label={l('games.ease')} onChange={ease => set({ease})} value={x.ease !== false} />
				</>
			)}

			{(x.kind === 'qr' || x.kind === 'qrall') && (
				<>
					<h5 className="signaly-block-subtitle">{l('games.load')}</h5>
					<div className="signaly-field-hint">{l('games.loadHint')}</div>
					<Int label={l('games.loadSec')} max={120} min={1} onChange={holdSec => set({holdSec})} value={x.holdSec} />
				</>
			)}

			{coop && (
				<>
					<h5 className="signaly-block-subtitle">{l(x.kind === 'qrall' ? 'games.crew' : 'games.coop')}</h5>
					<div className="signaly-field-hint">{l(x.kind === 'qrall' ? 'games.crewHint' : 'games.coopHint')}</div>
					{x.kind === 'qrall' && (
						<>
							<CheckField label={l('games.crewOn')} onChange={on => set({crewColor: on ? '#22aa44' : ''})} value={!!x.crewColor} />
							{!!x.crewColor && <ColorInput label={l('games.crewColor')} onChange={crewColor => set({crewColor})} value={x.crewColor} />}
						</>
					)}
					<AccountsField hint={l('games.partnersHint')} label={l('games.partners')} onChange={p => set({partners: p})} value={partners} />
					{partners.map(id => {
						const a = refs.accounts.find(x => x.id === id);

						return a ? (
							<TextField
								hint={l('games.qrByHint')}
								key={id}
								label={l('games.qrBy', {name: a.name || a.id})}
								onChange={v => {
									const next = {...qrBy};

									if (v.trim()) {
										next[id] = v.trim();
									} else {
										delete next[id];
									}
									set({qrBy: next});
								}}
								value={String(qrBy[id] ?? '')}
							/>
						) : null;
					})}
					{x.kind === 'qr2' && (
						<ChoiceField
							label={l('games.coopOpts')}
							onChange={v => set({coopOpts: Number(v)})}
							options={[2, 3, 4].map(n => ({label: l(`games.coopOptsN.${n}`), value: String(n)}))}
							value={String(Number(x.coopOpts) || 2)}
						/>
					)}
				</>
			)}

			{x.kind === 'wires' && (
				<>
					<h5 className="signaly-block-subtitle">{l('games.wiresTitle')}</h5>
					<div className="signaly-field-hint">{l('games.wiresHint')}</div>
					<Int label={l('games.wires')} max={8} min={2} onChange={wires => set({wires})} value={x.wires} />
					<Int label={l('games.cuts')} max={8} min={1} onChange={cuts => set({cuts})} value={x.cuts} />
					<AccountsField label={l('games.wiresPartner')} onChange={p => set({partners: p})} value={partners} />
				</>
			)}

			<h5 className="signaly-block-subtitle">{l('games.qr')}</h5>
			{!own && <CheckField label={l('games.qrHold')} onChange={qrHold => set({qrHold})} value={!!x.qrHold} />}
			{gameQr(x) && (
				<>
					<div className="signaly-field-hint">{l('games.qrHint')}</div>
					<Int label={l('games.qrEvery')} max={30} min={1} onChange={qrEvery => set({qrEvery})} value={x.qrEvery} />
					<Int label={l('games.qrLost')} max={600} min={2} onChange={qrLost => set({qrLost})} value={x.qrLost} />
					<Int hint={l('games.qrLostMaxHint')} label={l('games.qrLostMax')} max={3600} min={0} onChange={qrLostMax => set({qrLostMax})} value={x.qrLostMax} />
					<Int label={l('games.joinSec')} max={600} min={5} onChange={joinSec => set({joinSec})} value={x.joinSec} />
					<ChoiceField
						label={l('games.qrTime')}
						onChange={qrTime => set({qrTime})}
						options={['stop', 'run'].map(v => ({label: l(`games.qrTimes.${v}`), value: v}))}
						value={x.qrTime === 'run' ? 'run' : 'stop'}
					/>
					<AreaInput
						hint={l('games.qrListHint')}
						label={l('games.qrList')}
						onChange={v => {
							setQrText(v);
							set({
								qrList: v
									.split('\n')
									.map(q => q.trim())
									.filter(Boolean)
							});
						}}
						value={qrText}
					/>
				</>
			)}

			<h5 className="signaly-block-subtitle">{l(x.kind === 'voice2' ? 'games.timeButtons' : 'games.time')}</h5>
			<Int hint={l('games.stageSecHint')} label={l('games.stageSec')} max={3600} min={0} onChange={stageSec => set({stageSec})} value={x.stageSec} />
			<Int hint={l('games.totalSecHint')} label={l('games.totalSec')} max={36000} min={0} onChange={totalSec => set({totalSec})} value={x.totalSec} />
			{x.kind === 'voice2' && (
				<Int
					hint={l('games.buttonsAfterHint')}
					label={l('games.buttonsAfter')}
					max={3600}
					min={0}
					onChange={buttonsAfter => set({buttonsAfter})}
					value={x.buttonsAfter}
				/>
			)}

			<h5 className="signaly-block-subtitle">{l('games.result')}</h5>
			<TextField label={l('games.okText')} onChange={okText => set({okText})} value={String(x.okText ?? '')} />
			<TextField label={l('games.failText')} onChange={failText => set({failText})} value={String(x.failText ?? '')} />
			<div className="signaly-field-label">{l('games.okActions')}</div>
			<AppActions actions={x.okActions} co={coop} onChange={okActions => set({okActions})} self />
			<div className="signaly-field-label">{l(x.kind === 'circle' ? 'games.errCircle' : 'games.errActions')}</div>
			<AppActions actions={x.errActions} onChange={errActions => set({errActions})} self />
			<div className="signaly-field-label">{l('games.failActions')}</div>
			<AppActions actions={x.failActions} co={coop} loud onChange={failActions => set({failActions})} self />

			<Forks set={set} x={x} />

			<h5 className="signaly-block-subtitle">{l('games.watchTitle')}</h5>
			<CheckField hint={l('games.watchHint')} label={l('games.watch')} onChange={watch => set({watch})} value={!!x.watch} />
		</>
	);
};
