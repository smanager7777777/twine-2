// «Twine СИГНАЛЫ»: кнопка «Мини-игры» на вкладке «История» (Терминал-01, блок К0; Т25-2 А).

import {IconDeviceGamepad} from '@tabler/icons';
import * as React from 'react';
import {createPortal} from 'react-dom';
import {useTranslation} from 'react-i18next';
import {IconButton} from '../../components/control/icon-button';
import {Story} from '../../store/stories';
import {SignalyGamesWindow} from './signaly-games-window';

export interface SignalyGamesButtonProps {
	story: Story;
}

export const SignalyGamesButton: React.FC<SignalyGamesButtonProps> = ({story}) => {
	const [open, setOpen] = React.useState(false);
	const {t} = useTranslation();

	return (
		<>
			<IconButton icon={<IconDeviceGamepad />} label={t('signaly.gamesWindow.button')} onClick={() => setOpen(true)} />
			{open && createPortal(<SignalyGamesWindow onClose={() => setOpen(false)} story={story} />, document.body)}
		</>
	);
};
