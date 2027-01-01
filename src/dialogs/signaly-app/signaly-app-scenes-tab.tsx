// «Twine СИГНАЛЫ 2», экспресс Т22 (К12; 06, 182, 186, 187, 412, 418, 546, 591, 888; app/05, П-158…П-160): вкладка «Сцены» — потасовка,
// кража, багаж, экспедиции, Рекреация, психотест. «Проба» ставит справа, в предпросмотре, нужного персонажа и главу.

import * as React from 'react';
import type {Story} from '../../store/stories';
import type {AppGame} from '../../util/signaly/signaly-app';
import {cascadeRowsOf} from '../../util/signaly/signaly-app-late';
import {randomDigits, uid} from '../../util/signaly/signaly-app-model';
import {normBag, normDuel, normPsy, normRest, normSpeech, normTheft, normTrip, theftMins} from '../../util/signaly/signaly-app-scenes';
import {CheckField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {accountLabel, AccountsField, AppActions, AppRefsContext, AreaInput, ChapterField, NumField, usePhoneL} from './signaly-app-fields';
import {LightSub} from './signaly-app-light-fields';
import {CascadeSub, FinalSub, FlowersSub, TabletsSub, TcamSub} from './signaly-app-late-fields';
import {AppMediaPick} from './signaly-app-media-pick';
import {NumbersField, RefField} from './signaly-app-needs-tab';
import {TabProps, usedCodes} from './signaly-app-tabs';

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface Probe {
	account: string;
	chapter: number;
	/** Растёт с каждым нажатием. */
	n: number;
}

const listOf = (x: unknown): any[] => (Array.isArray(x) ? x : []);
const subs = ['duel', 'theft', 'bags', 'trips', 'rest', 'psy', 'speech', 'tablets', 'cascade', 'flowers', 'final', 'tcam', 'light'] as const;
type Sub = (typeof subs)[number];

interface Props extends TabProps {
	story: Story;
	/** Показать в предпросмотре этого персонажа в этой главе. */
	probe?: (account: string, chapter: number) => void;
}

/** Поля сцен: подпись — по ключу перевода. */
function useSceneFields(story: Story) {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const people = refs.accounts.map(a => ({id: a.id, name: accountLabel(a)}));
	const k = (key: string, options?: Record<string, unknown>) => l(`scenes.${key}`, options);

	/** Поля одного предмета настройки: пишется только тронутое. */
	return (x: AppGame, set: (patch: AppGame) => void, group: string) => ({
		text: (key: string, hint = false) => <TextField hint={hint ? k(`${group}.${key}Hint`) : undefined} key={key} label={k(`${group}.${key}`)} onChange={v => set({[key]: v})} value={String(x[key] ?? '')} />,
		area: (key: string, hint = false) => <AreaInput hint={hint ? k(`${group}.${key}Hint`) : undefined} key={key} label={k(`${group}.${key}`)} onChange={v => set({[key]: v})} rows={3} value={x[key]} />,
		num: (key: string, min = 0, hint = false) => <NumField hint={hint ? k(`${group}.${key}Hint`) : undefined} key={key} label={k(`${group}.${key}`)} min={min} onChange={v => set({[key]: Math.max(min, v)})} value={Number(x[key])} />,
		check: (key: string, hint = false) => <CheckField hint={hint ? k(`${group}.${key}Hint`) : undefined} key={key} label={k(`${group}.${key}`)} onChange={v => set({[key]: v})} value={!!x[key]} />,
		who: (key: string, hint = false) => <AccountsField hint={hint ? k(`${group}.${key}Hint`) : undefined} key={key} label={k(`${group}.${key}`)} onChange={v => set({[key]: v})} value={x[key]} />,
		person: (key: string, none: string) => <RefField items={people} key={key} label={k(`${group}.${key}`)} none={k(`${group}.${none}`)} onChange={v => set({[key]: v})} value={String(x[key] ?? '')} />,
		media: (key: string, type: 'image' | 'audio') => <AppMediaPick key={key} label={k(`${group}.${key}`)} onChange={v => set({[key]: v})} story={story} type={type} value={String(x[key] ?? '')} />,
		actions: (key: string) => (
			<React.Fragment key={key}>
				<h5 className="signaly-block-subtitle">{k(`${group}.${key}`)}</h5>
				<AppActions actions={x[key]} onChange={v => set({[key]: v})} self />
			</React.Fragment>
		)
	});
}

/** Вещи одного персонажа: контейнер и что внутри. Конструктор-09: вынесено из вкладки — форма стоит и на карточке персонажа. */
export const BagForm: React.FC<{bag: AppGame; onRemove: () => void; set: (patch: AppGame) => void; story: Story}> = ({bag: b, children, onRemove, set, story}) => {
	const l = usePhoneL();
	const k = (key: string, options?: Record<string, unknown>) => l(`scenes.${key}`, options);
	const fields = useSceneFields(story);
	const f = fields(b, set, 'bags');
	const button = (label: string, onClick: () => void) => (
		<button className="signaly-button" onClick={onClick} type="button">
			{label}
		</button>
	);

	return (
		<fieldset className="signaly-block-row">
			<legend>
				{b.name} {button(k('remove'), onRemove)}
			</legend>
			{children}
			{[f.text('name'), f.text('code'), f.person('owner', 'common')]}
			<ChapterField label={k('bags.ch')} onChange={ch => set({ch})} value={b.ch} />
			{[f.num('n'), f.text('text')]}
			{b.items.map((x: AppGame, j: number) => {
				const setItem = (patch: AppGame) => set({items: b.items.map((y: AppGame, n: number) => (n === j ? {...y, ...patch} : y))});
				const g = fields(x, setItem, 'bagItem');

				return (
					<fieldset className="signaly-block-row" key={x.id}>
						<legend>
							{k('bagItem.legend', {n: j + 1})} {button(k('remove'), () => set({items: b.items.filter((_: AppGame, n: number) => n !== j)}))}
						</legend>
						{[g.text('text'), g.who('who', true)]}
						<ChapterField label={k('bags.ch')} onChange={ch => setItem({ch})} value={x.ch} />
						{g.actions('actions')}
					</fieldset>
				);
			})}
			{button(k('bagItem.add'), () => set({items: [...b.items, {id: uid('bi'), who: [], ch: b.ch, text: '', actions: []}]}))}
		</fieldset>
	);
};

/** Психотест: своя форма у вкладки и у окна конструктора (КН-11). */
export const PsyForm: React.FC<{set: (patch: AppGame) => void; story: Story; test: AppGame}> = ({set, story, test}) => {
	const l = usePhoneL();
	const k = (key: string, options?: Record<string, unknown>) => l(`scenes.${key}`, options);
	const fields = useSceneFields(story);
	const t = normPsy(test);
	const f = fields(t, set, 'psy');
	const button = (label: string, onClick: () => void) => (
		<button className="signaly-button" onClick={onClick} type="button">
			{label}
		</button>
	);

	return (
		<>
			{[f.text('title'), f.person('by', 'choose')]}
			<ChapterField label={k('bags.ch')} onChange={ch => set({ch})} value={t.ch} />
			{[f.who('who', true), f.num('flashSec', 0.5)]}
			{t.steps.map((q: AppGame, j: number) => {
				const setStep = (patch: AppGame) => set({steps: t.steps.map((y: AppGame, n: number) => (n === j ? {...y, ...patch} : y))});
				const g = fields(q, setStep, 'psyStep');

				return (
					<fieldset className="signaly-block-row" key={j}>
						<legend>
							{k('psyStep.legend', {n: j + 1})} {button(k('remove'), () => set({steps: t.steps.filter((_: AppGame, n: number) => n !== j)}))}
						</legend>
						{[g.text('q'), g.media('pic', 'image'), g.media('flash', 'image')]}
						{q.a.map((a: AppGame, n: number) => {
							const h = fields(a, patch => setStep({a: q.a.map((y: AppGame, m: number) => (m === n ? {...y, ...patch} : y))}), 'psyAnswer');

							return (
								<div key={n}>
									<div className="signaly-field-label">{k('psyAnswer.legend', {n: n + 1})}</div>
									{[h.text('short'), h.area('long'), h.text('par', true), h.check('stop', true)]}
								</div>
							);
						})}
					</fieldset>
				);
			})}
			{button(k('psyStep.add'), () => set({steps: [...t.steps, {q: '', a: [{}, {}]}]}))}
			{[f.area('result', true), f.actions('doneActions')]}
		</>
	);
};

export const ScenesTab: React.FC<Props> = props => {
	const {game, probe, setGame, story, table} = props;
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const [sub, setSub] = React.useState<Sub>('duel');
	const free = () => randomDigits(6, usedCodes(game, table));
	const k = (key: string, options?: Record<string, unknown>) => l(`scenes.${key}`, options);
	const fields = useSceneFields(story);
	/** Список: изменить, убрать, добавить. */
	const items = (key: string) => {
		const list = listOf(game[key]);

		return {
			list,
			set: (i: number, patch: AppGame) => setGame({...game, [key]: list.map((x, j) => (j === i ? {...x, ...patch} : x))}),
			remove: (i: number, name: string) => window.confirm(l('confirmDelete', {name})) && setGame({...game, [key]: list.filter((_, j) => j !== i)}),
			add: (x: AppGame) => setGame({...game, [key]: [...list, x]})
		};
	};
	const one = (key: string) => (patch: AppGame) => setGame({...game, [key]: {...(game[key] ?? {}), ...patch}});
	const tryRow = (account: string, chapter: number, hint: string) => (
		<div className="signaly-sound-actions">
			<button className="signaly-button" disabled={!probe || !refs.accounts.length} onClick={() => probe?.(account || refs.accounts[0]?.id || '', Math.min(chapter, refs.chapters.length))} type="button">
				{k('try')}
			</button>
			<span className="signaly-field-hint">{hint}</span>
		</div>
	);
	const button = (label: string, onClick: () => void) => (
		<button className="signaly-button" onClick={onClick} type="button">
			{label}
		</button>
	);
	const blocks = refs.blocks.map(b => ({id: b.id, name: b.title || b.name}));
	let body: React.ReactNode;

	if (sub === 'duel') {
		const d = normDuel(game.duel);
		const set = one('duel');
		const f = fields(d, set, 'duel');

		body = (
			<>
				{f.check('on', true)}
				{d.on && (
					<>
						{tryRow(d.cheat, 2, k('duel.tryHint'))}
						{[f.num('pickSec', 1), f.num('restSec', 1), f.num('lives', 1), f.num('maxDraw', 1), f.num('minPick', 1), f.person('cheat', 'nobody')]}
						{f.check('scene', true)}
						{d.scene && (
							<>
								{f.num('fallMin', 0, true)}
								<RefField items={blocks} label={k('duel.fallInfo')} none={k('duel.none')} onChange={fallInfo => set({fallInfo})} value={d.fallInfo} />
								<RefField items={blocks} label={k('duel.fallSynth')} none={k('duel.none')} onChange={fallSynth => set({fallSynth})} value={d.fallSynth} />
								{[f.media('fallAudio', 'audio'), f.num('goneSec'), f.media('goneImg', 'image'), f.num('deadMin'), f.media('deadAudio', 'audio'), f.num('backSec'), f.num('doseLeft', -1, true)]}
								<details className="signaly-fall-by">
									<summary>{k('duel.fallBy')}</summary>
									{refs.accounts.map(a => (
										<AppMediaPick
											key={a.id}
											label={accountLabel(a)}
											onChange={file => set({fallBy: Object.fromEntries(Object.entries({...d.fallBy, [a.id]: file}).filter(([, v]) => v))})}
											story={story}
											type="audio"
											value={String(d.fallBy[a.id] ?? '')}
										/>
									))}
								</details>
								<RefField items={refs.palette.map(c => ({id: String(c.id), name: String(c.name || c.id)}))} label={k('duel.backColor')} none={k('duel.same')} onChange={backColor => set({backColor})} value={d.backColor} />
							</>
						)}
					</>
				)}
			</>
		);
	} else if (sub === 'theft') {
		const t = normTheft(game.theft);
		const set = one('theft');
		const f = fields(t, set, 'theft');

		body = (
			<>
				{f.check('on', true)}
				{t.on && (
					<>
						{f.person('boss', 'nobody')}
						{theftMins.map(([key]) => (
							<NumbersField hint={k('theft.byChapter')} key={key} label={k(`theft.${key}`)} onChange={v => set({[key]: v})} value={t[key]} />
						))}
						{[f.num('moreMin', 0.5), f.num('shameCh', 1, true), f.area('noTexts', true)]}
						<h5 className="signaly-block-subtitle">{k('theft.except')}</h5>
						{refs.accounts.map(a => (
							<AccountsField
								key={a.id}
								label={accountLabel(a)}
								onChange={v => {
									const except = {...t.except, [a.id]: v};

									if (!v.length) {
										delete except[a.id];
									}
									set({except});
								}}
								value={t.except[a.id]}
							/>
						))}
					</>
				)}
			</>
		);
	} else if (sub === 'bags') {
		const bags = items('bags');

		body = (
			<>
				<div className="signaly-field-hint">{k('bags.intro')}</div>
				{bags.list.map((raw, i) => {
					const b = normBag(raw);

					return (
						<BagForm bag={b} key={b.id} onRemove={() => bags.remove(i, b.name)} set={patch => bags.set(i, patch)} story={story}>
							{tryRow(b.items[0]?.who[0] ?? '', b.ch, k('tryCode', {code: b.code || '—'}))}
						</BagForm>
					);
				})}
				{button(k('bags.add'), () => bags.add({id: uid('bg'), name: k('bags.newName', {n: bags.list.length + 1}), code: free(), items: []}))}
			</>
		);
	} else if (sub === 'trips') {
		const trips = items('trips');

		body = (
			<>
				<div className="signaly-field-hint">{k('trips.intro')}</div>
				{trips.list.map((raw, i) => {
					const t = normTrip(raw);
					const set = (patch: AppGame) => trips.set(i, patch);
					const f = fields(t, set, 'trips');

					return (
						<fieldset className="signaly-block-row" key={t.id}>
							<legend>
								{t.name} {button(k('remove'), () => trips.remove(i, t.name))}
							</legend>
							{tryRow(t.who[0] ?? '', refs.chapters.length, k('tryCode', {code: t.code || '—'}))}
							{[f.text('name'), f.text('code'), f.text('line', true), f.area('text'), f.who('who', true)]}
							{t.points.map((p: AppGame, j: number) => {
								const setPoint = (patch: AppGame) => set({points: t.points.map((y: AppGame, n: number) => (n === j ? {...y, ...patch} : y))});
								const g = fields(p, setPoint, 'tripPoint');

								return (
									<fieldset className="signaly-block-row" key={p.id}>
										<legend>
											{k('tripPoint.legend', {n: j + 1})} {button(k('remove'), () => set({points: t.points.filter((_: AppGame, n: number) => n !== j)}))}
										</legend>
										{[g.text('title'), g.text('code', true), g.num('need', 1), g.area('text'), g.who('who', true), g.check('opt'), g.actions('actions')]}
									</fieldset>
								);
							})}
							{button(k('tripPoint.add'), () => set({points: [...t.points, {id: uid('tp'), title: '', code: free(), who: [], need: 1, text: '', actions: []}]}))}
							{[f.text('wrongText'), f.actions('wrongActions'), f.actions('startActions'), f.actions('doneActions')]}
						</fieldset>
					);
				})}
				{button(k('trips.add'), () => trips.add({id: uid('tr'), name: k('trips.newName', {n: trips.list.length + 1}), code: free(), who: [], points: []}))}
			</>
		);
	} else if (sub === 'rest') {
		const r = normRest(game.rest);
		const set = one('rest');
		const f = fields(r, set, 'rest');

		body = (
			<>
				{f.check('on', true)}
				{r.on && (
					<>
						{tryRow('', 1, k('tryCode', {code: [r.code, r.music[0]?.code].filter(Boolean).join(' → ') || '—'}))}
						{[f.text('name'), f.text('code'), f.num('min', 0.1), f.num('perCh', 1), f.num('gapMin'), f.text('text'), f.text('startText', true), f.text('earlyText'), f.text('enoughText')]}
						{r.music.map((m: AppGame, j: number) => {
							const setMusic = (patch: AppGame) => set({music: r.music.map((y: AppGame, n: number) => (n === j ? {...y, ...patch} : y))});
							const g = fields(m, setMusic, 'restMusic');

							return (
								<fieldset className="signaly-block-row" key={m.id}>
									<legend>
										{k('restMusic.legend', {n: j + 1})} {button(k('remove'), () => set({music: r.music.filter((_: AppGame, n: number) => n !== j)}))}
									</legend>
									{[g.text('title'), g.text('code'), g.media('file', 'audio')]}
								</fieldset>
							);
						})}
						{button(k('restMusic.add'), () => set({music: [...r.music, {id: uid('rm'), code: free(), title: '', file: ''}]}))}
					</>
				)}
			</>
		);
	} else if (sub === 'speech') {
		// Экспресс Т23 (П-161; 06, 367, 884): речь по кускам с телефонов.
		const speeches = items('speeches');

		body = (
			<>
				<div className="signaly-field-hint">{k('speech.intro')}</div>
				{speeches.list.map((raw, i) => {
					const x = normSpeech(raw);
					const set = (patch: AppGame) => speeches.set(i, patch);
					const f = fields(x, set, 'speech');

					return (
						<fieldset className="signaly-block-row" key={x.id}>
							<legend>
								{x.name} {button(k('remove'), () => speeches.remove(i, x.name))}
							</legend>
							{[f.text('name'), f.num('sec', 0.5, true), f.num('spread', 0, true)]}
							{[...x.files, ''].map((file: string, j: number) => (
								<AppMediaPick
									key={j}
									label={k('speech.file', {n: j + 1})}
									onChange={v => set({files: [...x.files.slice(0, j), v, ...x.files.slice(j + 1)].filter(Boolean)})}
									story={story}
									type="audio"
									value={file}
								/>
							))}
						</fieldset>
					);
				})}
				{button(k('speech.add'), () => speeches.add({id: uid('sp'), name: k('speech.newName', {n: speeches.list.length + 1}), files: []}))}
			</>
		);
	} else if (sub === 'tablets') {
		// Экспресс Т25 (П-163…П-165): планшеты, каскад, предмет на бейдж другого.
		body = <TabletsSub free={free} game={game} setGame={setGame} story={story} />;
	} else if (sub === 'cascade') {
		body = <CascadeSub free={free} game={game} rows={story.passages.flatMap(p => cascadeRowsOf(p.text))} setGame={setGame} story={story} />;
	} else if (sub === 'flowers') {
		body = <FlowersSub free={free} game={game} setGame={setGame} story={story} />;
	} else if (sub === 'final') {
		// Экспресс Т27 (П-170).
		body = <FinalSub free={free} game={game} setGame={setGame} story={story} />;
	} else if (sub === 'tcam') {
		// Экспресс Т28 (П-172).
		body = <TcamSub free={free} game={game} setGame={setGame} story={story} />;
	} else if (sub === 'light') {
		// Экспресс С3-4 (П-181).
		body = <LightSub game={game} setGame={setGame} />;
	} else {
		const tests = items('psy');

		body = (
			<>
				<div className="signaly-field-hint">{k('psy.intro')}</div>
				{tests.list.map((raw, i) => {
					const t = normPsy(raw);
					const set = (patch: AppGame) => tests.set(i, patch);

					return (
						<fieldset className="signaly-block-row" key={t.id}>
							<legend>
								{t.title} {button(k('remove'), () => tests.remove(i, t.title))}
							</legend>
							{tryRow(t.by, t.ch, k('psy.tryHint'))}
							<PsyForm set={set} story={story} test={raw} />
						</fieldset>
					);
				})}
				{button(k('psy.add'), () => tests.add({id: uid('ps'), title: k('psy.newName', {n: tests.list.length + 1}), by: '', who: [], steps: []}))}
			</>
		);
	}

	return (
		<>
			<div className="signaly-tabs" role="tablist">
				{subs.map(name => (
					<button aria-selected={sub === name} className="signaly-tab" key={name} onClick={() => setSub(name)} role="tab" type="button">
						{k(`subs.${name}`)}
					</button>
				))}
			</div>
			{body}
		</>
	);
};
