// Конструктор СИГНАЛЫ (КН-06): центр сети внутри программы — для пробы. Код центра тот же, что на телефоне мастера (center-java.ts);
// вместо Wi-Fi — функции: терминал и телефон пробы получают «сокет» отсюда и наружу не выходят, какой бы адрес у них ни стоял.

import {SgCenter} from './center-java';
import {Conn, javaTime, SgJson} from './java';

/** Что прошло через центр: from — кто прислал центру, to — кому центр отдал. */
export type Watch = (who: string, way: 'from' | 'to', message: Record<string, any>) => void; // eslint-disable-line @typescript-eslint/no-explicit-any

export interface Link {
	close: () => void;
	send: (json: string) => void;
}

export class LocalCenter {
	private core = new SgCenter(null) as any; // eslint-disable-line @typescript-eslint/no-explicit-any
	private timer: ReturnType<typeof setInterval> | undefined;

	/** speed — во сколько раз быстрее идут часы (now — их время). */
	constructor(private watch?: Watch, private clock?: {now: () => number; speed: number}) {
		if (clock) {
			javaTime.now = () => clock.now();
		}
		this.core.running = true;
		// Шаг часов центра — как в «потоке» Java: раз в полсекунды (сон в java.ts прерывает цикл после одного шага).
		this.timer = setInterval(() => this.core.running && this.core.tickLoop$(), Math.max(20, 500 / (clock?.speed ?? 1)));
	}

	connect(who: string, onText: (json: string) => void, onClose: () => void): Link {
		const conn = new Conn(
			who,
			json => {
				this.tell(who, 'to', json);
				onText(json);
			},
			() => {
				this.core.onClose$(conn);
				onClose();
			}
		);

		this.core.onOpen$(conn);
		return {
			close: () => conn.close$(),
			send: json => {
				if (conn.isOpen$()) {
					this.tell(who, 'from', json);
					this.core.onText$(conn, json);
				}
			}
		};
	}

	/** Замена WebSocket для страницы: любой адрес ведёт в этот центр. */
	socket(who: string): typeof WebSocket {
		const connect = this.connect.bind(this);

		class LocalSocket {
			static readonly CONNECTING = 0;
			static readonly OPEN = 1;
			static readonly CLOSING = 2;
			static readonly CLOSED = 3;
			binaryType = 'blob';
			bufferedAmount = 0;
			extensions = '';
			onclose: ((e: object) => void) | null = null;
			onerror: ((e: object) => void) | null = null;
			onmessage: ((e: object) => void) | null = null;
			onopen: ((e: object) => void) | null = null;
			protocol = '';
			readyState = 0;
			url: string;
			private link: Link | undefined;

			constructor(url: string) {
				this.url = String(url);
				setTimeout(() => {
					if (this.readyState !== 0) {
						return;
					}
					this.link = connect(
						who,
						data => this.readyState === 1 && this.onmessage?.({data}),
						() => this.gone()
					);
					this.readyState = 1;
					this.onopen?.({});
				}, 0);
			}
			send(data: string) {
				if (this.readyState !== 1) {
					throw new Error('Связи нет');
				}
				this.link!.send(String(data));
			}
			close() {
				if (this.readyState > 1) {
					return;
				}
				if (this.link) {
					this.readyState = 2;
					this.link.close();
				} else {
					setTimeout(() => this.gone(), 0);
				}
			}
			private gone() {
				if (this.readyState !== 3) {
					this.readyState = 3;
					this.onclose?.({});
				}
			}
		}
		return LocalSocket as unknown as typeof WebSocket;
	}

	/** Общее состояние игры у центра — копией. */
	state(): Record<string, any> { // eslint-disable-line @typescript-eslint/no-explicit-any
		return SgJson.plain$(this.core.state);
	}

	stop() {
		clearInterval(this.timer);
		if (this.clock) {
			javaTime.now = () => Date.now();
		}
		this.core.running = false;
		for (const conn of [...this.core.conns]) {
			conn.close$();
		}
	}

	private tell(who: string, way: 'from' | 'to', json: string) {
		if (this.watch) {
			try {
				this.watch(who, way, JSON.parse(json));
			} catch (e) {
				console.error('Журнал пробы:', e);
			}
		}
	}
}
