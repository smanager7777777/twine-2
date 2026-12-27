// Конструктор СИГНАЛЫ (КН-07): место, которое открывают щелчком в «Где используется» и у которого в конструкторе ещё нет
// своего окна, — готовым окном Twine сразу на нужной записи.

import * as React from 'react';
import {createPortal} from 'react-dom';
import {SignalyAnnounceWindow} from '../../src/dialogs/signaly-announce/signaly-announce-window';
import type {AppTab} from '../../src/dialogs/signaly-app/signaly-app-tabs';
import {SignalyAppWindow} from '../../src/dialogs/signaly-app/signaly-app-window';
import {SignalyBusyWindow} from '../../src/dialogs/signaly-busy/signaly-busy-window';
import {SignalyMusicWindow} from '../../src/dialogs/signaly-music/signaly-music-window';
import {SignalyTickerWindow} from '../../src/dialogs/signaly-ticker/signaly-ticker-window';
import {Story} from '../../src/store/stories';
import {Place} from './model/uses';

export type OutPlace = Extract<Place, {kind: 'app' | 'window'}>;

/** Вкладки «Приложения», у которых в конструкторе свои окна: «Файлы», «Предметы», «Отсеки». */
export const ownTabs: AppTab[] = ['apps', 'blocks', 'rooms'];

export const PlaceWindow: React.FC<{onClose: () => void; place: OutPlace; story: Story}> = ({onClose, place, story}) => {
	switch (place.kind) {
		case 'app':
			return createPortal(<SignalyAppWindow onClose={onClose} start={place} story={story} without={ownTabs} />, document.body);
		default:
			if (place.name === 'announce') {
				return createPortal(<SignalyAnnounceWindow onClose={onClose} story={story} />, document.body);
			}
			if (place.name === 'ticker') {
				return createPortal(<SignalyTickerWindow onClose={onClose} story={story} />, document.body);
			}
			if (place.name === 'music') {
				return createPortal(<SignalyMusicWindow onClose={onClose} story={story} />, document.body);
			}
			return createPortal(<SignalyBusyWindow onClose={onClose} story={story} />, document.body);
	}
};
