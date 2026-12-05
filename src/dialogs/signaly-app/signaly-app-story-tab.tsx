// «Twine СИГНАЛЫ», Терминал-02 (блок К2 плана claude/21): вкладка «Сюжетные файлы» окна «Приложение» —
// общие настройки game.story: напоминания о непрочитанном файле (первое — окно, второе — голосом, потом окно
// каждые N мин; несколько записей — по очереди или случайно), подпись кнопки «Прочтено», «тишина, мин»
// при первом чтении, папка просмотренных вспышек. Поля самого файла — в форме «Блок приложения».

import * as React from 'react';
import {Story} from '../../store/stories';
import {AppGame} from '../../util/signaly/signaly-app';
import {normStorySettings, remindVoices, storyVars, withRemindVoices} from '../../util/signaly/signaly-app-story';
import {ChoiceField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {AppMediaPick} from './signaly-app-media-pick';
import {AreaInput, NumField, usePhoneL} from './signaly-app-fields';
import {TabProps} from './signaly-app-tabs';

export const StoryTab: React.FC<TabProps & {story: Story}> = ({game, setGame, story}) => {
	const l = usePhoneL();
	const s = normStorySettings(game.story);
	const set = (patch: AppGame) => setGame({...game, story: {...(game.story ?? {}), ...patch}});
	const voices = remindVoices(s);
	const setVoices = (list: string[]) => setGame({...game, story: withRemindVoices({...(game.story ?? {})}, list)});

	return (
		<div className="signaly-app-story-tab">
			<div className="signaly-field-hint">{l('storySet.intro')}</div>
			<h3>{l('storySet.remind')}</h3>
			<NumField hint={l('storySet.remind1Hint')} label={l('storySet.remind1')} max={1440} onChange={v => set({remind1: Math.round(v)})} value={s.remind1} />
			<TextField label={l('storySet.remindTitle')} onChange={remindTitle => set({remindTitle})} value={s.remindTitle} />
			<AreaInput label={l('storySet.remind1Text')} onChange={remind1Text => set({remind1Text})} rows={2} value={s.remind1Text} />
			<NumField hint={l('storySet.remind2Hint')} label={l('storySet.remind2')} max={1440} onChange={v => set({remind2: Math.round(v)})} value={s.remind2} />
			<AreaInput hint={l('storySet.remind2TextHint')} label={l('storySet.remind2Text')} onChange={remind2Text => set({remind2Text})} rows={2} value={s.remind2Text} />
			<div className="signaly-field">
				<div className="signaly-field-label">{l('storySet.voices', {n: voices.length})}</div>
				{voices.map((v, i) => (
					<fieldset className="signaly-block-row" key={i}>
						<legend>{l('storySet.voiceN', {n: i + 1})}</legend>
						<AppMediaPick
							label={l('storySet.voiceFile')}
							onChange={file => setVoices(voices.map((x, k) => (k === i ? file : x)))}
							story={story}
							type="audio"
							value={v}
						/>
						<button className="signaly-button" onClick={() => setVoices(voices.filter((_, k) => k !== i))} type="button">
							{l('storySet.voiceRemove')}
						</button>
					</fieldset>
				))}
				<NewVoice onAdd={file => setVoices([...voices, file])} story={story} />
				<div className="signaly-field-hint">{l('storySet.voicesHint')}</div>
			</div>
			{voices.length > 1 && (
				<ChoiceField
					label={l('storySet.pick')}
					onChange={remind2Pick => set({remind2Pick})}
					options={[
						{label: l('storySet.pickSeq'), value: 'seq'},
						{label: l('storySet.pickRandom'), value: 'random'}
					]}
					value={s.remind2Pick}
				/>
			)}
			<NumField hint={l('storySet.everyHint')} label={l('storySet.every')} max={1440} onChange={v => set({remindEvery: Math.round(v)})} value={s.remindEvery} />
			<h3>{l('storySet.reading')}</h3>
			<TextField hint={l('storySet.readLabelHint')} label={l('storySet.readLabel')} onChange={readLabel => set({readLabel})} value={s.readLabel} />
			<NumField hint={l('storySet.quietHint')} label={l('storySet.quiet')} max={120} onChange={v => set({quietMin: Math.round(v)})} value={s.quietMin} />
			<TextField hint={l('storySet.videoFolderHint')} label={l('storySet.videoFolder')} onChange={videoFolder => set({videoFolder})} value={s.videoFolder} />
			<h3>{l('storySet.vars')}</h3>
			<div className="signaly-field-hint">
				{l('storySet.varsHint', {list: storyVars.map(v => `$${v.name} — ${v.label}`).join('; ')})}
			</div>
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
