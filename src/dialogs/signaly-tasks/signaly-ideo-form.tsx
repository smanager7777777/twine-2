// «Twine СИГНАЛЫ 2», Терминал-11 (К6-г — терминальная; «Поля для Twine» — app/05, П-144): карточка «Особые задания» окна
// «Задания» — game.ideo (как ideoCard редактора приложения). Терминал-12 (П-146; Т85-2 б, 15 а): награда — у самого задания;
// «Благодарность» (одна на игру) — за выбранное задание; прежние награды по счёту показываются, только если они есть в
// пакете, — перенести и удалить. Музыка и голос терминала — окно «Строка событий».

import * as React from 'react';
import {useTranslation} from 'react-i18next';
import {AppGame} from '../../util/signaly/signaly-app';
import {oldIdeoRewards, taskLabel} from '../../util/signaly/signaly-app-tasks';
import {CheckField, ChoiceField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {AccountsField, AppActions, AreaInput, ChapterField} from '../signaly-app/signaly-app-fields';

export const IdeoForm: React.FC<{ideo: AppGame; onChange: (ideo: AppGame) => void; tasks: AppGame[]}> = ({ideo, onChange, tasks}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.tasksWindow.ideo.${key}`, options);
	const set = (patch: AppGame) => onChange({...ideo, ...patch});
	const th: AppGame = ideo.thanks;
	const setThanks = (patch: AppGame) => set({thanks: {...th, ...patch}});
	const setFirst = (i: number, patch: AppGame) => set({first: ideo.first.map((r: AppGame, k: number) => (k === i ? {...r, ...patch} : r))});
	const choices = tasks.filter(x => x.ideo || x.id === th.task);

	return (
		<fieldset className="signaly-block-row signaly-tasks-ideo">
			<legend>{l('title')}</legend>
			<p className="signaly-field-hint">{l('hint')}</p>
			{oldIdeoRewards(ideo) && (
				<fieldset className="signaly-block-row signaly-tasks-ideo-old">
					<legend>{l('old')}</legend>
					<p className="signaly-field-hint">{l('oldHint')}</p>
					{ideo.first.map((r: AppGame, i: number) => (
						<fieldset className="signaly-block-row" key={String(r.id)}>
							<legend>{l('first', {n: i + 1})}</legend>
							<AccountsField label={l('who')} onChange={who => setFirst(i, {who})} value={r.who} />
							<AreaInput label={l('text')} onChange={text => setFirst(i, {text})} rows={2} value={r.text} />
							<AppActions actions={r.actions} onChange={actions => setFirst(i, {actions})} self />
							<button className="signaly-button" onClick={() => set({first: ideo.first.filter((_: AppGame, k: number) => k !== i)})} type="button">
								{l('remove')}
							</button>
						</fieldset>
					))}
					<fieldset className="signaly-block-row">
						<legend>{l('rest')}</legend>
						<AreaInput label={l('restText')} onChange={restText => set({restText})} rows={2} value={ideo.restText} />
						<AppActions actions={ideo.rest} onChange={rest => set({rest})} self />
					</fieldset>
					<button className="signaly-button" onClick={() => set({first: [], rest: [], restText: ''})} type="button">
						{l('oldRemove')}
					</button>
				</fieldset>
			)}
			<fieldset className="signaly-block-row">
				<legend>{l('thanks')}</legend>
				<CheckField hint={l('thanksHint')} label={l('thanksOn')} onChange={on => setThanks({on})} value={!!th.on} />
				{th.on && (
					<>
						<ChoiceField
							hint={l('thanksTaskHint')}
							label={l('thanksTask')}
							onChange={task => setThanks({task})}
							options={[
								{label: l('thanksTaskNone'), value: ''},
								...choices.map(x => ({label: taskLabel(x), value: String(x.id)})),
								...(th.task && !choices.some(x => x.id === th.task) ? [{label: t('signaly.tasksWindow.taskGone'), value: String(th.task)}] : [])
							]}
							value={String(th.task || '')}
						/>
						{!th.task && <ChapterField label={l('thanksChapter')} onChange={chapter => setThanks({chapter})} value={th.chapter} />}
						<TextField hint={l('thanksTitleHint')} label={l('thanksTitle')} onChange={title => setThanks({title})} value={th.title} />
						<AreaInput rich label={l('thanksText')} onChange={text => setThanks({text})} rows={8} value={th.text} />
					</>
				)}
			</fieldset>
		</fieldset>
	);
};
