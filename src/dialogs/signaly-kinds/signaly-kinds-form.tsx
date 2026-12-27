// «Twine СИГНАЛЫ»: настройки одного вида кнопок и ссылок — ссылка, кнопка, звуки (шаг 1.3, 2.2).
// Конструктор-09: вынесены из окна «Виды кнопок и ссылок» — та же форма стоит в окне «Оформление» конструктора.

import * as React from 'react';
import {useTranslation} from 'react-i18next';
import {cloneLook, Kind, Look} from '../../util/signaly/signaly-kinds';
import {KindSounds, SignalySounds} from '../../util/signaly/signaly-sounds';
import {CheckField, ChoiceField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {playSet} from '../signaly-sounds/signaly-sound-player';
import {LookEditor} from './signaly-kinds-look';

export type KindTarget = 'link' | 'button' | 'sounds';

export const KindForm: React.FC<{
	folder?: string;
	kind: Kind;
	onKind: (patch: Partial<Kind>) => void;
	onRemove: () => void;
	onSaveColor: (color: string) => void;
	onSounds: (sounds: SignalySounds) => void;
	onTarget: (target: KindTarget) => void;
	savedColors: string[];
	sounds: SignalySounds;
	target: KindTarget;
	/** Во скольких местах стоит. */
	used: number;
}> = ({folder, kind, onKind, onRemove, onSaveColor, onSounds, onTarget, savedColors, sounds, target, used}) => {
	const {t} = useTranslation();
	const look = target === 'button' && !kind.buttonAsLink ? kind.button : kind.link;

	function changeLook(look: Look) {
		onKind(target === 'link' ? {link: look} : {button: look});
	}

	// Звуки вида (шаг 2.2, ответ 1А): '__base__' — как у «Обычного».
	function changeSound(which: keyof KindSounds, value: string) {
		const current = {...(sounds.kinds[kind.cls] ?? {})};

		if (value === '__base__') {
			delete current[which];
		} else {
			current[which] = value;
		}
		onSounds({...sounds, kinds: {...sounds.kinds, [kind.cls]: current}});
	}

	return (
		<>
			<section>
				<h3>{kind.name}</h3>
				<TextField
					label={t('signaly.kinds.fields.name')}
					onChange={name => onKind({name})}
					value={kind.name}
				/>
				<p className="signaly-field-hint">
					{kind.cls === ''
						? t('signaly.kinds.baseHint')
						: t('signaly.kinds.code', {
								code: `<span class="${kind.cls}">…</span>`,
								count: used
						  })}
				</p>
				{kind.cls !== '' && (
					<button
						className="signaly-button"
						onClick={onRemove}
						type="button"
					>
						{t('signaly.kinds.delete')}
					</button>
				)}
			</section>
			<div className="signaly-tabs" role="tablist">
				{(['link', 'button', 'sounds'] as const).map(name => (
					<button
						aria-selected={target === name}
						className="signaly-tab"
						key={name}
						onClick={() => onTarget(name)}
						role="tab"
						type="button"
					>
						{t(`signaly.kinds.targets.${name}`)}
					</button>
				))}
			</div>
			{target === 'button' && (
				<CheckField
					hint={t('signaly.kinds.hints.buttonAsLink')}
					label={t('signaly.kinds.fields.buttonAsLink')}
					onChange={value =>
						onKind({
							buttonAsLink: value,
							// Отключили «как у ссылок» — начинаем с того, что было видно.
							...(value ? {} : {button: cloneLook(kind.link)})
						})
					}
					value={kind.buttonAsLink}
				/>
			)}
			{target === 'sounds' &&
				(['hover', 'click'] as const).map(which => {
					const own = sounds.kinds[kind.cls]?.[which];
					const value = own === undefined ? (kind.cls === '' ? '' : '__base__') : own;
					const name = value === '__base__' ? sounds.kinds['']?.[which] : value;

					return (
						<div className="signaly-sound-row" key={which}>
							<ChoiceField
								label={t(`signaly.sounds.kind.${which}`)}
								onChange={v => changeSound(which, v)}
								options={[
									...(kind.cls === '' ? [] : [{label: t('signaly.sounds.kind.base'), value: '__base__'}]),
									{label: t('signaly.sounds.kind.none'), value: ''},
									...sounds.sets.map(s => ({label: s.name, value: s.name}))
								]}
								value={value}
							/>
							<button
								className="signaly-small-button"
								disabled={!folder || !name}
								onClick={() => playSet(folder, sounds.sets.find(s => s.name === name))}
								title={t('signaly.sounds.listen')}
								type="button"
							>
								▶
							</button>
						</div>
					);
				})}
			{target === 'sounds' && (
				<p className="signaly-field-hint">
					{sounds.sets.length ? t('signaly.sounds.kind.hint') : t('signaly.sounds.kind.noSets')}
				</p>
			)}
			{target !== 'sounds' && !(target === 'button' && kind.buttonAsLink) && (
				<LookEditor
					key={`${kind.cls}/${target}`}
					onChange={changeLook}
					onSaveColor={onSaveColor}
					savedColors={savedColors}
					value={look}
				/>
			)}
		</>
	);
};
