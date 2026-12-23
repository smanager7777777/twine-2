// «Twine СИГНАЛЫ», Терминал-02 (блок К2 плана claude/21): вкладка «Сюжетные файлы» окна «Приложение» —
// общие настройки game.story: напоминания о непрочитанном файле (первое — окно, второе — голосом, потом окно
// каждые N мин; несколько записей — по очереди или случайно), подпись кнопки «Прочтено», «тишина, мин»
// при первом чтении, папка просмотренных вспышек. Поля самого файла — в форме «Блок приложения».
// Терминал-03 (поля П35; Т51-5): текст повторного окна; записи голосового напоминания — у каждой главы свои
// (не заданы — без голоса); прежние общие записи игры — «Раздать главам».
// Терминал-08 (06, 860): названия девяти разделов файлов (docSecNames; пусто — по умолчанию).

import * as React from 'react';
import {Story, useStoriesContext} from '../../store/stories';
import {storyDelayFixes} from '../../util/signaly/signaly-app-model';
import {AppGame} from '../../util/signaly/signaly-app';
import {
	chapterPick,
	chapterVoices,
	docSecDefaults,
	docSecOrder,
	normStorySettings,
	remindVoices,
	spreadVoices,
	storyVars,
	withRemindVoices
} from '../../util/signaly/signaly-app-story';
import {CheckField, ChoiceField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {AppMediaPick} from './signaly-app-media-pick';
import {AreaInput, NumField, usePhoneL} from './signaly-app-fields';
import {TabProps} from './signaly-app-tabs';

export const StoryTab: React.FC<TabProps & {story: Story}> = ({game, setGame, story}) => {
	const l = usePhoneL();
	const s = normStorySettings(game.story);
	const set = (patch: AppGame) => setGame({...game, story: {...(game.story ?? {}), ...patch}});
	const voices = remindVoices(s);
	const setVoices = (list: string[]) => setGame({...game, story: withRemindVoices({...(game.story ?? {})}, list)});
	const chapters: AppGame[] = Array.isArray(game.chapters) ? game.chapters : [];
	const setChapter = (i: number, c: AppGame) => setGame({...game, chapters: chapters.map((x, k) => (k === i ? c : x))});
	const {dispatch} = useStoriesContext();
	// Т49-5 б: сюжетные файлы с задержкой 60 с (прежнее значение по умолчанию) — одной кнопкой на 15 с.
	const delayFixes = React.useMemo(() => storyDelayFixes(story.passages), [story.passages]);
	const fixDelays = () =>
		delayFixes.forEach(f => dispatch({type: 'updatePassage', storyId: story.id, passageId: f.id, props: {text: f.text}}));

	return (
		<div className="signaly-app-story-tab">
			<div className="signaly-field-hint">{l('storySet.intro')}</div>
			<h3>{l('storySet.remind')}</h3>
			<NumField hint={l('storySet.remind1Hint')} label={l('storySet.remind1')} max={1440} onChange={v => set({remind1: Math.round(v)})} value={s.remind1} />
			<TextField label={l('storySet.remindTitle')} onChange={remindTitle => set({remindTitle})} value={s.remindTitle} />
			<AreaInput label={l('storySet.remind1Text')} onChange={remind1Text => set({remind1Text})} rows={2} value={s.remind1Text} />
			<NumField hint={l('storySet.remind2Hint')} label={l('storySet.remind2')} max={1440} onChange={v => set({remind2: Math.round(v)})} value={s.remind2} />
			<AreaInput hint={l('storySet.remind2TextHint')} label={l('storySet.remind2Text')} onChange={remind2Text => set({remind2Text})} rows={2} value={s.remind2Text} />
			<NumField hint={l('storySet.everyHint')} label={l('storySet.every')} max={1440} onChange={v => set({remindEvery: Math.round(v)})} value={s.remindEvery} />
			<AreaInput
				hint={l('storySet.everyTextHint')}
				label={l('storySet.everyText')}
				onChange={remindEveryText => set({remindEveryText})}
				rows={2}
				value={s.remindEveryText}
			/>
			<h3>{l('storySet.chVoices')}</h3>
			<div className="signaly-field-hint">{l('storySet.chVoicesHint')}</div>
			{chapters.map((c, i) => {
				const own = chapterVoices(c);

				return (
					<fieldset className="signaly-block-row signaly-story-chapter" key={i}>
						<legend>{l('storySet.chapterN', {n: i + 1, name: String(c.name ?? '')})}</legend>
						<VoiceList onChange={list => setChapter(i, withRemindVoices({...c}, list))} story={story} voices={own} />
						{own.length > 1 && (
							<ChoiceField
								label={l('storySet.pick')}
								onChange={remind2Pick => setChapter(i, {...c, remind2Pick})}
								options={[
									{label: l('storySet.pickGame', {how: l(s.remind2Pick === 'random' ? 'storySet.pickRandom' : 'storySet.pickSeq')}), value: ''},
									{label: l('storySet.pickSeq'), value: 'seq'},
									{label: l('storySet.pickRandom'), value: 'random'}
								]}
								value={chapterPick(c)}
							/>
						)}
					</fieldset>
				);
			})}
			<ChoiceField
				hint={l('storySet.pickDefaultHint')}
				label={l('storySet.pickDefault')}
				onChange={remind2Pick => set({remind2Pick})}
				options={[
					{label: l('storySet.pickSeq'), value: 'seq'},
					{label: l('storySet.pickRandom'), value: 'random'}
				]}
				value={s.remind2Pick}
			/>
			{voices.length > 0 && (
				<fieldset className="signaly-block-row signaly-story-common">
					<legend>{l('storySet.common', {n: voices.length})}</legend>
					<div className="signaly-field-hint">{l('storySet.commonHint')}</div>
					<VoiceList onChange={setVoices} story={story} voices={voices} />
					<button className="signaly-button" onClick={() => setGame(spreadVoices(game))} type="button">
						{l('storySet.spread')}
					</button>
				</fieldset>
			)}
			<h3>{l('storySet.reading')}</h3>
			{delayFixes.length > 0 && (
				<div className="signaly-notice">
					{l('storySet.delay60', {n: delayFixes.length})}{' '}
					<button className="signaly-button" onClick={fixDelays} type="button">
						{l('storySet.delay60Fix')}
					</button>
				</div>
			)}
			<TextField hint={l('storySet.readLabelHint')} label={l('storySet.readLabel')} onChange={readLabel => set({readLabel})} value={s.readLabel} />
			<NumField hint={l('storySet.quietHint')} label={l('storySet.quiet')} max={120} onChange={v => set({quietMin: Math.round(v)})} value={s.quietMin} />
			<TextField hint={l('storySet.videoFolderHint')} label={l('storySet.videoFolder')} onChange={videoFolder => set({videoFolder})} value={s.videoFolder} />
			{/* Терминал-07 (П45 — app/05, П-131; 06, 675, 795): «РАСКРЫТИЕ» — минуты, заголовок и текст подсказки. */}
			<h3>{l('storySet.reveal')}</h3>
			<NumField hint={l('storySet.revealMinHint')} label={l('storySet.revealMin')} max={1440} onChange={v => set({revealMin: Math.round(v)})} value={s.revealMin} />
			<TextField label={l('storySet.revealTitle')} onChange={revealTitle => set({revealTitle})} value={s.revealTitle} />
			<AreaInput hint={l('storySet.revealHintHint')} label={l('storySet.revealHint')} onChange={revealHint => set({revealHint})} value={s.revealHint} />
			{/* Терминал-08 (06, 860): разделы файлов — одни на терминале и в телефоне; у девятого — своё название. */}
			<h3>{l('storySet.secs')}</h3>
			<div className="signaly-field-hint">{l('storySet.secsHint')}</div>
			<CheckField hint={l('storySet.docSecsHint')} label={l('storySet.docSecs')} onChange={docSecs => set({docSecs})} value={s.docSecs} />
			{docSecOrder.map(n => n - 1).map(i => (
				<TextField
					hint={l('storySet.secDefault', {name: docSecDefaults[i]})}
					key={i}
					label={`${l('storySet.sec')} ${i + 1}`}
					onChange={v => {
						const names = docSecDefaults.map((_, k) => String((Array.isArray(game.story?.docSecNames) ? game.story!.docSecNames[k] : '') ?? ''));

						names[i] = v;
						set({docSecNames: names.some(x => x.trim()) ? names : undefined});
					}}
					value={String((Array.isArray(game.story?.docSecNames) ? game.story!.docSecNames[i] : '') ?? '')}
				/>
			))}
			<h3>{l('storySet.vars')}</h3>
			<div className="signaly-field-hint">
				{l('storySet.varsHint', {list: storyVars.map(v => `$${v.name} — ${v.label}`).join('; ')})}
			</div>
		</div>
	);
};

/** Список записей голосового напоминания: выбор файла, «Убрать», «+ Запись». */
const VoiceList: React.FC<{story: Story; voices: string[]; onChange: (list: string[]) => void}> = ({onChange, story, voices}) => {
	const l = usePhoneL();

	return (
		<div className="signaly-field">
			<div className="signaly-field-label">{l('storySet.voices', {n: voices.length})}</div>
			{voices.map((v, i) => (
				<fieldset className="signaly-block-row" key={i}>
					<legend>{l('storySet.voiceN', {n: i + 1})}</legend>
					<AppMediaPick
						label={l('storySet.voiceFile')}
						onChange={file => onChange(voices.map((x, k) => (k === i ? file : x)))}
						story={story}
						type="audio"
						value={v}
					/>
					<button className="signaly-button" onClick={() => onChange(voices.filter((_, k) => k !== i))} type="button">
						{l('storySet.voiceRemove')}
					</button>
				</fieldset>
			))}
			<NewVoice onAdd={file => onChange([...voices, file])} story={story} />
		</div>
	);
};

/** «+ Запись»: выбор файла сразу добавляет запись в список. */
const NewVoice: React.FC<{story: Story; onAdd: (file: string) => void}> = ({onAdd, story}) => {
	const l = usePhoneL();
	const [file, setFile] = React.useState('');

	return (
		<fieldset className="signaly-block-row">
			<legend>{l('storySet.voiceAdd')}</legend>
			<AppMediaPick label={l('storySet.voiceFile')} onChange={setFile} story={story} type="audio" value={file} />
			<button
				className="signaly-button"
				disabled={!file.trim()}
				onClick={() => {
					onAdd(file.trim());
					setFile('');
				}}
				type="button"
			>
				{l('storySet.voiceAddDo')}
			</button>
		</fieldset>
	);
};
