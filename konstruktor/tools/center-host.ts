// Конструктор СИГНАЛЫ (КН-06): тот же центр (src/net/center.ts), но на настоящем порту — чтобы проверки центра из signaly-app
// прошли по нему, а не по Java. Как запускать — konstruktor/tests/center-parity.sh. Доводы — как у SgCenter.main: порт, файл.
// @ts-expect-error — описания типов у ws нет
import {WebSocketServer} from 'ws';
import {LocalCenter} from '../src/net/center';

const port = Number(process.argv[2] || 8790);
const center = new LocalCenter();
const server = new WebSocketServer({maxPayload: 8 * 1024 * 1024, port}, () => console.log(`SIGNALY CENTER ${port} GEN 0`));

server.on('connection', (socket: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
	const link = center.connect('?', json => socket.send(json), () => socket.close());

	socket.on('message', (data: unknown) => link.send(String(data)));
	socket.on('close', () => link.close());
});
