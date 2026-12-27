// Конструктор-06: центр сети внутри программы — переведён с Java (tools/center.mjs). Полная сверка с настоящим — tests/center-parity.mjs.
import {readFileSync} from 'fs';
import {join} from 'path';
import {LocalCenter} from '../center';
import {J, SgJson} from '../java';

/* eslint-disable @typescript-eslint/no-explicit-any */

const soon = (ms = 20) => new Promise(done => setTimeout(done, ms));

function client(center: LocalCenter, who: string, hello: object) {
	const got: any[] = [];
	const link = center.connect(who, json => got.push(JSON.parse(json)), () => got.push({t: 'closed'}));
	const send = (m: object) => link.send(JSON.stringify(m));

	send({t: 'hello', epoch: null, since: 0, ...hello});
	return {got, link, send};
}

describe('LocalCenter', () => {
	let center: LocalCenter;
	const seen: string[] = [];

	beforeEach(() => {
		seen.length = 0;
		center = new LocalCenter((who, way, m) => seen.push(`${who} ${way} ${m.t}`));
	});
	afterEach(() => center.stop());

	it('сообщение — адресату, состояние — всем, правило — по событию', async () => {
		const master = client(center, 'you', {dev: 'm', role: 'master'});
		const phone = client(center, 'phone', {acc: 'a1', dev: 'p', role: 'phone'});
		const terminal = client(center, 'terminal', {dev: 't', role: 'terminal'});

		master.send({list: [{emit: [{body: {title: 'ОК'}, kind: 'notify', t: 'msg', to: ['all']}], event: 'pump', id: 'r', on: 'event'}], t: 'rules', ver: 1});
		master.send({key: 'var:x', t: 'set', value: 5});
		terminal.send({body: {name: 'pump'}, id: 'e1', kind: 'event', t: 'msg', to: ['role:master']});
		terminal.send({body: {text: 'лично'}, id: 'e2', kind: 'chat', t: 'msg', to: ['acc:a1']});
		await soon();
		expect(phone.got.map(m => m.kind ?? m.key ?? m.t)).toEqual(['welcome', 'var:x', 'notify', 'chat']);
		expect(terminal.got.some(m => m.kind === 'chat')).toBe(false);
		expect(center.state()['var:x']).toBe(5);
		expect(seen).toContain('terminal from msg');
		expect(seen).toContain('phone to msg');
	});

	it('пришёл позже — пропущенное получает', async () => {
		const terminal = client(center, 'terminal', {dev: 't', role: 'terminal'});

		terminal.send({body: {blocks: ['f']}, id: 'o1', kind: 'open', t: 'msg', to: ['all']});
		const phone = client(center, 'phone', {acc: 'a1', dev: 'p', role: 'phone'});

		await soon();
		expect(phone.got.map(m => m.kind ?? m.t)).toEqual(['welcome', 'open']);
	});

	it('таймер центра срабатывает сам', async () => {
		const master = client(center, 'you', {dev: 'm', role: 'master'});

		master.send({at: Date.now() + 100, emit: [{key: 'late', t: 'set', value: 1}], id: 'tm', t: 'timer'});
		await soon(1200);
		expect(center.state().late).toBe(1);
	});

	it('«сокет» для страницы: открытие, обмен, закрытие', async () => {
		const Socket = center.socket('phone');
		const ws = new Socket('ws://192.168.43.1:8790');
		const got: string[] = [];

		ws.onopen = () => ws.send(JSON.stringify({dev: 'p', role: 'phone', t: 'hello'}));
		ws.onmessage = e => got.push(JSON.parse(e.data).t);
		ws.onclose = () => got.push('закрыт');
		await soon();
		expect(ws.readyState).toBe(1);
		ws.close();
		await soon();
		expect(got).toEqual(['welcome', 'закрыт']);
		expect(ws.readyState).toBe(3);
	});
});

describe('java', () => {
	it('числа и строки — как в Java', () => {
		expect([J.dstr(5), J.dstr(2.5), J.str(null), J.str(7)]).toEqual(['5.0', '2.5', 'null', '7']);
		expect([J.Math_rint(2.5), J.Math_rint(3.5), J.Math_rint(-0.4)].map(x => x + 0)).toEqual([2, 4, 0]);
		expect(() => J.Long_parseLong('1x')).toThrow();
		expect(() => J.Map_get(null as any, 'x')).toThrow();
		expect(SgJson.str$(SgJson.obj$('{"a":[1,{"b":null}],"c":"й"}'))).toBe('{"a":[1,{"b":null}],"c":"й"}');
	});

	it('всё, что зовёт переведённый центр, в библиотеке есть', () => {
		const code = readFileSync(join(__dirname, '../center-java.ts'), 'utf8');
		const used = new Set([...code.matchAll(/\bJ\.([A-Za-z_]+)/g)].map(m => m[1]));

		expect([...used].filter(name => !(name in J))).toEqual([]);
	});
});
