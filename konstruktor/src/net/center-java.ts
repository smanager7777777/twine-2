// Собрано из signaly-app (MIT): SgCenter.java, sha256 25bfca3828b89b14, коммит c360f4c. Руками не править — node konstruktor/tools/center.mjs.
/* eslint-disable */
// @ts-nocheck
import {J, SgJson, SgLight, SgWs} from './java';

class SgCenter {
static newEpoch$() {
return J.str(J.Long_toString(J.System_currentTimeMillis(), 36)) + J.str(J.Integer_toString(J.SecureRandom_nextInt(SgWs.RND, 1296), 36));
}
start$(port) { }
formerLoop$() { }
port$() {
return this.server === null ? 0 : this.server.port$();
}
stop$() {
this.running = false;
{
this.save$();
if (!this.dirty) this.flushGots$();
}
if (this.server !== null) this.server.stop$();
{
this.save$();
}
}
online$() {
{
return J.List_size(this.conns);
}
}
onOpen$(c) {
{
if (SgLight.mine$(c)) this.light.open$(c);
else J.List_add(this.conns, c);
}
}
onClose$(c) {
{
if (SgLight.mine$(c)) {
this.light.close$(c);
return;
}
J.List_remove(this.conns, c);
J.Map_remove(this.reps, c);
J.Map_remove(this.gots, c);
let p = SgJson.m$(c.tag);
if (p !== null) {
let other = false;
for (const x of J.each(this.conns)) {
let q = SgJson.m$(x.tag);
if (q !== null && J.equals(SgJson.s$(q, "dev"), SgJson.s$(p, "dev"))) other = true;
}
let info = J.Map_get(this.peers, SgJson.s$(p, "dev"));
if (info !== null && !other) {
J.Map_put(info, "online", false);
J.Map_put(info, "last", SgCenter.now$());
}
this.sendPeers$();
}
}
if (this.listener !== null) this.listener(this.online$());
}
onText$(c, text) {
let o;
try {
o = SgJson.obj$(text);
} catch (e) {
return;
}
{
try {
if (SgLight.mine$(c)) this.light.text$(c, o);
else this.handle$(c, o);
} catch (e) {
J.RuntimeException_printStackTrace(e);
}
}
}
static now$() {
return J.System_currentTimeMillis();
}
handle$(c, o) {
let t = SgJson.s$(o, "t");
if (t === null) return;
let me = SgJson.m$(c.tag);
switch (t) {
case "hello":
this.hello$(c, o);
break;
case "ping":
c.send$(SgJson.str$(SgJson.map$("t", "pong", "id", J.Map_get(o, "id"), "now", SgCenter.now$())));
break;
default:
if (me === null) return;
{
let pi = SgJson.m$(J.Map_get(this.peers, SgJson.s$(me, "dev")));
if (pi !== null) J.Map_put(pi, "last", SgCenter.now$());
}
if (SgJson.s$(o, "cs") !== null && !this.take$(c, SgJson.s$(me, "dev"), SgJson.s$(o, "cs"), SgJson.l$(o, "cn", 0))) {
if (J.equals("set", t) && SgJson.s$(o, "key") !== null && J.Map_get(o, "add") === null && !SgCenter.same$(J.Map_get(this.state, SgJson.s$(o, "key")), J.Map_get(o, "value"))) c.send$(SgJson.str$(SgJson.map$("t", "state", "key", SgJson.s$(o, "key"), "value", J.Map_get(this.state, SgJson.s$(o, "key")), "by", "center")));
return;
}
if (SgJson.m$(J.Map_get(o, "act")) !== null && J.equals("master", SgJson.s$(me, "role")) && !this.act$(c, me, o, SgJson.m$(J.Map_get(o, "act")))) return;
switch (t) {
case "msg":
this.msg$(c, me, o);
break;
case "asst":
this.light.ask.ask$(c, me, o);
break;
case "asown":
this.light.ask.own$(c, me, o);
break;
case "set":
this.setIn$(me, o);
break;
case "claim":
this.claim$(c, me, o);
break;
case "unclaim":
this.unclaim$(SgJson.s$(o, "id"));
break;
case "keep":
if (J.isString(J.Map_get(me, "acc")) && SgJson.m$(J.Map_get(o, "data")) !== null) {
J.Map_put(this.keeps, SgJson.s$(me, "acc"), SgJson.map$("dev", J.Map_get(me, "dev"), "at", SgCenter.now$(), "seq", SgJson.l$(o, "seq", 0), "data", J.Map_get(o, "data")));
this.dirty = true;
}
break;
case "rules":
if (J.equals("master", SgJson.s$(me, "role"))) this.rulesSet$(o);
break;
case "timer":
this.timer$(o);
break;
case "stat":
this.stat$(me, o);
break;
case "live":
this.live$(me, o);
break;
case "scr":
this.scr$(c, me, o);
break;
case "admin":
if (J.equals("master", SgJson.s$(me, "role"))) this.admin$(c, o);
break;
default:
break;
}
}
}
act$(c, me, o, am) {
let t = SgCenter.now$();
let at = J.Math_min(t, SgJson.l$(am, "at", t));
let ttl = SgJson.l$(am, "ttl", 0);
let id = J.str(J.Map_get(am, "id"));
let k = SgJson.s$(am, "k");
let dev = SgJson.s$(me, "dev");
J.List_removeIf(this.actK, (x) => (t - SgJson.l$(x, "seen", 0) > 60000));
if (ttl > 0 && t - at > ttl) {
this.actNo$(c, o, id, am, SgJson.map$("late", true));
return false;
}
if (k !== null) for (const x of J.each(this.actK)) if (J.equals(k, SgJson.s$(x, "k")) && !J.equals(J.str(dev), SgJson.s$(x, "dev")) && at - SgJson.l$(x, "at", 0) < SgCenter.ACT_SAME) {
this.actNo$(c, o, id, am, SgJson.map$("dup", true, "by", J.Map_get(x, "by"), "was", J.Map_get(x, "n")));
return false;
}
let by = SgJson.map$("dev", dev, "name", J.Map_get(me, "name"), "acc", J.Map_get(me, "acc"));
let slot = J.equals("set", SgJson.s$(o, "t")) ? SgJson.s$(o, "key") : null;
if (slot !== null) J.List_removeIf(this.actK, (x) => (J.equals(slot, SgJson.s$(x, "slot"))));
J.List_add(this.actK, SgJson.map$("k", k, "slot", slot, "id", id, "dev", dev, "at", at, "seen", t, "n", J.Map_get(am, "n"), "by", by));
for (let i = J.List_size(this.acts) - 1; i >= 0 && i >= J.List_size(this.acts) - 20; i--) if (J.equals(id, SgJson.s$(SgJson.m$(J.List_get(this.acts, i)), "id"))) return true;
let a = SgJson.map$("id", id, "n", J.Map_get(am, "n"), "at", t, "by", by);
J.List_add(this.acts, a);
while (J.List_size(this.acts) > 300) J.List_removeAt(this.acts, 0);
this.dirty = true;
let out = SgJson.map$("t", "acted");
J.Map_putAll(out, a);
let txt = SgJson.str$(out);
for (const x of J.each(this.conns)) if (J.equals("master", SgJson.s$(SgJson.m$(x.tag), "role"))) x.send$(txt);
return true;
}
actNo$(c, o, id, am, why) {
if (J.equals("set", SgJson.s$(o, "t")) && SgJson.s$(o, "key") !== null) c.send$(SgJson.str$(SgJson.map$("t", "state", "key", SgJson.s$(o, "key"), "value", J.Map_get(this.state, SgJson.s$(o, "key")), "by", "center")));
if (J.equals(id, this.actTold)) return;
this.actTold = id;
let out = SgJson.map$("t", "acted", "id", id, "n", J.Map_get(am, "n"), "at", SgCenter.now$());
J.Map_putAll(out, why);
c.send$(SgJson.str$(out));
}
static same$(a, b) {
return a === null || b === null ? a === b : J.equals(SgJson.str$(SgJson.map$("v", a)), SgJson.str$(SgJson.map$("v", b)));
}
take$(c, dev, cs, cn) {
let k = J.str(J.str(dev) + "/") + J.str(cs);
let was = SgJson.l$(this.taken, k, 0);
let g = J.Map_get(this.gots, c);
if (g === null) J.Map_put(this.gots, c, g = J.newLinkedHashMap());
J.Map_put(g, cs, J.Math_max(was, cn));
if (cn <= was) return false;
J.Map_remove(this.taken, k);
J.Map_put(this.taken, k, cn);
while (J.Map_size(this.taken) > 300) J.Map_remove(this.taken, J.Iterator_next(J.Coll_iterator(J.Map_keySet(this.taken))));
this.nv++;
return true;
}
flushGots$() {
for (const e of J.each(J.Map_entrySet(this.gots))) for (const g of J.each(J.Map_entrySet(J.Entry_getValue(e)))) J.Entry_getKey(e).send$(SgJson.str$(SgJson.map$("t", "got", "cs", J.Entry_getKey(g), "cn", J.Entry_getValue(g))));
J.Map_clear(this.gots);
}
hello$(c, o) {
let dev = SgJson.s$(o, "dev");
if (dev === null || J.String_isEmpty(dev)) dev = "?" + J.str(c.remote);
if (!this.stale && J.equals(this.epoch, SgJson.s$(o, "epoch")) && SgJson.l$(o, "gen", 0) > this.gen) this.becomeStale$(SgJson.l$(o, "gen", 0));
if (this.stale) {
c.send$(SgJson.str$(SgJson.map$("t", "stale", "gen", this.gen)));
c.close$();
return;
}
let acc = J.Map_get(o, "acc");
if (J.isString(acc)) {
for (const x of J.each(this.conns)) {
if (x === c || !x.isOpen$()) continue;
let q = SgJson.m$(x.tag);
if (q !== null && J.equals(acc, J.Map_get(q, "acc")) && !J.equals(dev, SgJson.s$(q, "dev"))) {
c.send$(SgJson.str$(SgJson.map$("t", "busy", "acc", acc, "name", J.Map_get(o, "name"))));
acc = null;
break;
}
}
}
let p = SgJson.map$("dev", dev, "acc", acc, "role", SgJson.s$(o, "role") === null ? "phone" : SgJson.s$(o, "role"), "name", acc === null && J.Map_get(o, "acc") !== null ? null : J.Map_get(o, "name"), "ver", J.Map_get(o, "ver"));
let num = J.Map_get(o, "num");
if (acc !== null && num !== null && !J.String_isEmpty(J.str(num))) J.Map_put(p, "num", J.str(num));
c.tag = p;
let info = J.newLinkedHashMap(p);
J.Map_put(info, "online", true);
J.Map_put(info, "last", SgCenter.now$());
J.Map_put(info, "ip", c.remote);
let was = SgJson.m$(J.Map_get(this.peers, dev));
if (was !== null) for (const k of J.each(["bat", "voice", "heard", "apk", "ui"])) if (J.Map_containsKey(was, k)) J.Map_put(info, k, J.Map_get(was, k));
if (J.Map_get(o, "pack") !== null) J.Map_put(info, "pack", J.Map_get(o, "pack"));
if (J.Map_get(o, "vmode") !== null) J.Map_put(info, "vmode", J.Map_get(o, "vmode"));
J.Map_put(this.peers, dev, info);
let same = J.equals(this.epoch, SgJson.s$(o, "epoch"));
let since = same ? J.Math_min(SgJson.l$(o, "since", 0), this.seq) : 0;
let w = SgJson.map$("t", "welcome", "epoch", this.epoch, "seq", this.seq, "now", SgCenter.now$(), "state", this.state, "rulesVer", J.Map_get(this.rules, "ver"), "gen", this.gen, "rel", 1);
if (J.equals("master", SgJson.s$(p, "role"))) {
J.Map_put(w, "peers", this.peerList$());
J.Map_put(w, "later", this.laterList$());
J.Map_put(w, "acts", this.acts);
J.Map_put(w, "scr", 1);
J.Map_put(w, "flow", SgJson.map$("ev", this.evs, "fired", this.fired, "at", this.flowAt));
J.Map_put(w, "light", this.light.view$());
J.Map_put(w, "asks", this.light.ask.view$());
}
let kp = J.isString(acc) ? SgJson.m$(J.Map_get(this.keeps, acc)) : null;
if (kp !== null && !J.equals(dev, SgJson.s$(kp, "dev"))) {
c.send$(SgJson.str$(SgJson.map$("t", "keep", "acc", acc, "at", J.Map_get(kp, "at"), "epoch", this.epoch, "seq", J.Map_get(kp, "seq"), "data", J.Map_get(kp, "data"))));
since = J.Math_min(since, SgJson.l$(kp, "seq", 0));
}
c.send$(SgJson.str$(w));
let miss = J.newArrayList();
for (const x of J.each(this.log)) {
let mm = SgJson.m$(x);
if (SgJson.l$(mm, "seq", 0) > since && SgCenter.routes$(p, SgJson.a$(J.Map_get(mm, "to")))) J.List_add(miss, mm);
}
let from = J.Math_max(0, J.List_size(miss) - 400);
let got = J.newHashSet();
for (let k = 0; k < J.List_size(miss); k++) {
let mm = SgJson.m$(J.List_get(miss, k));
if (k < from && !J.Coll_contains(SgCenter.MUST, J.str(J.Map_get(mm, "kind")))) continue;
let full = SgJson.str$(mm);
let v = SgCenter.view$(mm, p, full);
c.send$(v);
if (J.equals(v, full)) J.Coll_add(got, SgJson.l$(mm, "seq", 0));
}
let rp = SgJson.m$(J.Map_get(o, "rep"));
if (rp !== null) {
let r = new SgCenter_Rep();
if (J.equals(this.epoch, SgJson.s$(rp, "epoch"))) {
r.upto = SgJson.l$(rp, "upto", 0);
r.cv = SgJson.l$(rp, "cv", -1);
r.rv = SgJson.l$(rp, "rv", -1);
r.tv = SgJson.l$(rp, "tv", -1);
r.lv = SgJson.l$(rp, "lv", -1);
r.all = SgJson.l$(rp, "fn", -1) !== J.Map_size(this.fired);
let ks = SgJson.m$(J.Map_get(rp, "ks"));
if (ks !== null) for (const k of J.each(J.Map_keySet(ks))) J.Map_put(r.ks, k, SgJson.l$(ks, k, 0));
}
for (const x of J.each(this.log)) {
let mm = SgJson.m$(x);
let sq = SgJson.l$(mm, "seq", 0);
if (sq > r.upto && !J.Coll_contains(got, sq)) J.List_add(r.pending, mm);
}
J.Map_put(this.reps, c, r);
this.flushRep$(c, r);
}
else J.Map_remove(this.reps, c);
this.sendPeers$();
if (this.listener !== null) this.listener(J.List_size(this.conns));
}
stat$(me, o) {
let pi = SgJson.m$(J.Map_get(this.peers, SgJson.s$(me, "dev")));
if (pi === null) return;
for (const k of J.each(["bat", "voice", "apk", "pack", "vmode", "hands"])) if (J.Map_get(o, k) !== null) J.Map_put(pi, k, J.Map_get(o, k));
if (J.Map_get(o, "ui") !== null) {
J.Map_put(pi, "ui", J.Map_get(o, "ui"));
let txt = SgJson.str$(SgJson.map$("t", "ui", "dev", J.Map_get(me, "dev"), "ui", J.Map_get(o, "ui")));
for (const x of J.each(this.conns)) if (J.equals("master", SgJson.s$(SgJson.m$(x.tag), "role"))) x.send$(txt);
if (J.Map_size(o) === 2) return;
}
let hd = SgJson.m$(J.Map_get(o, "heard"));
if (hd !== null) {
J.Map_put(pi, "heard", hd);
let h = SgJson.map$("t", "heard", "dev", J.Map_get(me, "dev"), "acc", J.Map_get(me, "acc"), "name", J.Map_get(me, "name"), "at", SgCenter.now$());
J.Map_putAll(h, hd);
let txt = SgJson.str$(h);
for (const x of J.each(this.conns)) if (J.equals("master", SgJson.s$(SgJson.m$(x.tag), "role"))) x.send$(txt);
return;
}
this.sendPeers$();
}
live$(me, o) {
let to = SgJson.a$(J.Map_get(o, "to"));
if (J.List_isEmpty(to)) return;
let txt = SgJson.str$(SgJson.map$("t", "live", "from", SgJson.map$("dev", J.Map_get(me, "dev"), "acc", J.Map_get(me, "acc"), "name", J.Map_get(me, "name")), "to", to, "body", J.Map_get(o, "body"), "at", SgCenter.now$()));
for (const x of J.each(this.conns)) {
let p = SgJson.m$(x.tag);
if (p === null || !x.isOpen$() || J.equals(SgJson.s$(p, "dev"), SgJson.s$(me, "dev"))) continue;
let hit = false;
for (const y of J.each(to)) {
let t = J.str(y);
if ((J.Map_get(p, "acc") !== null && J.equals(t, "acc:" + J.str(J.Map_get(p, "acc")))) || J.equals(t, "role:" + J.str(SgJson.s$(p, "role"))) || J.equals(t, "dev:" + J.str(SgJson.s$(p, "dev")))) hit = true;
if (J.equals(t, "all") && J.Map_get(p, "acc") !== null) hit = true;
}
if (hit) x.send$(txt);
}
}
scr$(c, me, o) {
let ask = J.equals("master", SgJson.s$(me, "role"));
let to = SgJson.s$(o, "to");
if (to === null) return;
for (const x of J.each(this.conns)) {
let p = SgJson.m$(x.tag);
if (p === null || !x.isOpen$() || !J.equals(to, SgJson.s$(p, "dev")) || !J.equals((ask ? "phone" : "master"), SgJson.s$(p, "role"))) continue;
let lag = x.waiting$() > SgCenter.SCR_LAG;
if (ask) {
if (lag) c.send$(SgJson.str$(SgJson.map$("t", "scr", "dev", to, "id", J.Map_get(o, "id"), "lag", 1)));
else x.send$(SgJson.str$(SgJson.map$("t", "scr", "by", J.Map_get(me, "dev"), "ask", J.Map_get(o, "id"), "have", J.Map_get(o, "have"), "at", SgCenter.now$())));
}
else if (!lag) {
let r = SgJson.map$("t", "scr", "dev", J.Map_get(me, "dev"), "id", J.Map_get(o, "id"));
for (const k of J.each(["h", "f", "same", "off"])) if (J.Map_get(o, k) !== null) J.Map_put(r, k, J.Map_get(o, k));
x.send$(SgJson.str$(r));
}
return;
}
}
peerList$() {
return J.newArrayList(J.Map_values(this.peers));
}
sendPeers$() {
let txt = SgJson.str$(SgJson.map$("t", "peers", "peers", this.peerList$()));
for (const x of J.each(this.conns)) if (J.equals("master", SgJson.s$(SgJson.m$(x.tag), "role"))) x.send$(txt);
}
static routes$(p, to) {
if (p === null) return false;
let role = SgJson.s$(p, "role");
let acc = SgJson.s$(p, "acc");
let dev = SgJson.s$(p, "dev");
let num = SgJson.s$(p, "num");
if (J.equals("master", role)) return true;
for (const x of J.each(to)) {
let t = J.str(x);
if (J.equals(t, "all")) return true;
if (acc !== null && J.equals(t, "acc:" + J.str(acc))) return true;
if (J.equals(t, "role:" + J.str(role))) return true;
if (J.equals(t, "dev:" + J.str(dev))) return true;
if (num !== null && J.equals(t, "num:" + J.str(num))) return true;
}
return false;
}
static view$(mm, p, full) {
if (full === null) full = SgJson.str$(mm);
let body = SgJson.m$(J.Map_get(mm, "body"));
if (body === null || !J.equals(J.Boolean_TRUE(), J.Map_get(body, "anon")) || J.equals("master", SgJson.s$(p, "role"))) return full;
let f = SgJson.m$(J.Map_get(mm, "from"));
if (p !== null && f !== null && SgJson.s$(p, "dev") !== null && J.equals(SgJson.s$(p, "dev"), SgJson.s$(f, "dev"))) return full;
let v = J.newLinkedHashMap(mm);
J.Map_put(v, "from", SgJson.map$("role", "phone", "anon", true));
return SgJson.str$(v);
}
laterList$() {
return J.newArrayList(J.Map_values(this.later));
}
sendLater$() {
let txt = SgJson.str$(SgJson.map$("t", "later", "list", this.laterList$()));
for (const x of J.each(this.conns)) if (J.equals("master", SgJson.s$(SgJson.m$(x.tag), "role"))) x.send$(txt);
}
msg$(c, from, o) {
let id = SgJson.s$(o, "id");
if (id !== null && J.Map_containsKey(this.ids, id)) {
if (c !== null) c.send$(SgJson.str$(SgJson.map$("t", "ack", "id", id, "seq", J.Map_get(this.ids, id), "dup", true)));
return;
}
let body0 = SgJson.m$(J.Map_get(o, "body"));
let real = from !== null && J.Map_containsKey(from, "later") ? SgJson.m$(J.Map_get(from, "from")) : from;
if (real !== null && body0 !== null && !J.equals("master", SgJson.s$(real, "role"))) J.Map_remove(body0, "as");
let at = SgJson.l$(o, "at", 0);
if (c !== null && id !== null && at > SgCenter.now$() + 500) {
if (!J.Map_containsKey(this.later, id)) {
J.Map_put(this.later, id, SgJson.map$("id", id, "at", at, "from", SgJson.map$("dev", J.Map_get(from, "dev"), "acc", J.Map_get(from, "acc"), "role", J.Map_get(from, "role"), "name", J.Map_get(from, "name")), "to", J.Map_get(o, "to"), "kind", J.Map_get(o, "kind"), "body", J.Map_get(o, "body")));
this.dirty = true;
this.lv++;
this.sendLater$();
}
c.send$(SgJson.str$(SgJson.map$("t", "ack", "id", id, "later", true, "at", SgJson.l$(SgJson.m$(J.Map_get(this.later, id)), "at", at))));
return;
}
if (body0 !== null && J.equals("notify", SgJson.s$(o, "kind"))) {
for (const f of J.each(["title", "text"])) {
let v = J.Map_get(body0, f);
if (J.isString(v) && J.String_contains((v), "{{")) J.Map_put(body0, f, SgCenter.fillVars$(v, this.withInit$()));
}
}
let mm = J.newLinkedHashMap();
J.Map_put(mm, "t", "msg");
J.Map_put(mm, "seq", ++this.seq);
J.Map_put(mm, "at", SgCenter.now$());
J.Map_put(mm, "id", id);
J.Map_put(mm, "from", from === null ? SgJson.map$("role", "center") : J.Map_containsKey(from, "later") ? SgJson.m$(J.Map_get(from, "from")) : SgJson.map$("dev", J.Map_get(from, "dev"), "acc", J.Map_get(from, "acc"), "role", J.Map_get(from, "role"), "name", J.Map_get(from, "name")));
if (from !== null && !J.Map_containsKey(from, "later") && J.Map_get(from, "num") !== null) J.Map_put(SgJson.m$(J.Map_get(mm, "from")), "num", J.Map_get(from, "num"));
let to = SgJson.a$(J.Map_get(o, "to"));
if (J.List_isEmpty(to)) J.List_add(to, "all");
J.Map_put(mm, "to", to);
J.Map_put(mm, "kind", J.Map_get(o, "kind"));
J.Map_put(mm, "body", J.Map_get(o, "body"));
if (id !== null) {
J.Map_put(this.ids, id, this.seq);
while (J.Map_size(this.ids) > 8000) {
let it = J.Coll_iterator(J.Map_keySet(this.ids));
J.Iterator_next(it);
J.Iterator_remove(it);
}
}
J.List_add(this.log, mm);
while (J.List_size(this.log) > SgCenter.LOG_MAX) J.List_removeAt(this.log, 0);
this.dirty = true;
let txt = SgJson.str$(mm);
for (const x of J.each(this.conns)) {
let full = false;
if (SgCenter.routes$(SgJson.m$(x.tag), to)) {
let v = SgCenter.view$(mm, SgJson.m$(x.tag), txt);
x.send$(v);
full = v === txt;
}
let r = J.Map_get(this.reps, x);
if (r !== null && !full) J.List_add(r.pending, mm);
}
if (c !== null && id !== null) c.send$(SgJson.str$(SgJson.map$("t", "ack", "id", id, "seq", this.seq)));
if (from !== null && J.Map_containsKey(from, "later")) {
let dev = SgJson.s$(SgJson.m$(J.Map_get(mm, "from")), "dev");
let ack = SgJson.str$(SgJson.map$("t", "ack", "id", id, "seq", this.seq));
for (const x of J.each(this.conns)) if (dev !== null && J.equals(dev, SgJson.s$(SgJson.m$(x.tag), "dev"))) x.send$(ack);
}
if (J.equals("event", SgJson.s$(mm, "kind"))) {
let body = SgJson.m$(J.Map_get(mm, "body"));
this.evSeen$(SgJson.s$(body, "name"), SgJson.l$(mm, "at", 0));
this.fireRules$("event", SgJson.s$(body, "name"), null);
}
}
evSeen$(name, at) {
if (name === null || J.String_isEmpty(name)) return;
J.Map_put(this.evs, name, SgJson.map$("at", at, "n", SgJson.l$(SgJson.m$(J.Map_get(this.evs, name)), "n", 0) + 1));
while (J.Map_size(this.evs) > 2000) {
let it = J.Coll_iterator(J.Map_keySet(this.evs));
J.Iterator_next(it);
J.Iterator_remove(it);
}
}
ruleFired$(id) {
if (id === null) return;
J.Map_put(this.fired, id, SgCenter.now$());
J.Map_put(this.firedNew, id, SgCenter.now$());
for (const r of J.each(J.Map_values(this.reps))) J.Map_put(r.fired, id, SgCenter.now$());
}
set$(from, key, value) {
if (key === null) return;
let side = null;
if (J.isNumber(value) && J.String_startsWith(key, "var:")) {
for (const x of J.each(SgJson.a$(J.Map_get(this.rules, "list")))) {
let r = SgJson.m$(x);
if (r === null || !J.equals("bounds", SgJson.s$(r, "on")) || !J.equals(key, SgJson.s$(r, "key"))) continue;
let v = J.Number_doubleValue((value));
if (J.isNumber(J.Map_get(r, "max")) && v > J.Number_doubleValue((J.Map_get(r, "max")))) {
value = J.Map_get(r, "max");
side = "max";
}
else if (J.isNumber(J.Map_get(r, "min")) && v < J.Number_doubleValue((J.Map_get(r, "min")))) {
value = J.Map_get(r, "min");
side = "min";
}
}
}
if (J.equals("chapter", key) && value !== null && !J.equals(SgJson.str$(value), SgJson.str$(J.Map_get(this.state, key)))) {
if (J.Coll_removeIf(J.Map_values(this.timers), (x) => (SgJson.m$(x) !== null && J.Map_containsKey(SgJson.m$(x), "ch")))) this.tv++;
this.evSeen$("@" + J.str(SgJson.l$(SgJson.m$(value), "n", 1)), J.Math_min(SgCenter.now$(), SgJson.l$(SgJson.m$(value), "at", SgCenter.now$())));
}
if (J.String_startsWith(key, "light:") && SgJson.b$(SgJson.m$(value), "ev")) {
this.light.event$(J.String_substring(key, 6), SgJson.l$(SgJson.m$(value), "sec", 0));
return;
}
if (value === null) J.Map_remove(this.state, key);
else J.Map_put(this.state, key, value);
this.dirty = true;
let txt = SgJson.str$(SgJson.map$("t", "state", "key", key, "value", value, "by", from === null ? "center" : J.Map_get(from, "dev")));
for (const x of J.each(this.conns)) x.send$(txt);
this.light.sync$();
this.fireRules$("state", key, value);
if (side !== null) this.fireRules$("limit", key, side);
}
setIn$(from, o) {
let key = SgJson.s$(o, "key");
if (key === null) return;
let at = J.String_indexOf(key, "@#");
if (at > 0) {
let id = this.accByNum$(J.String_substring(key, at + 2));
if (id === null) return;
key = J.str(J.String_substring(key, 0, at + 1)) + J.str(id);
o = J.newLinkedHashMap(o);
J.Map_put(o, "key", key);
}
let v = this.setValue$(o);
let add = J.Map_get(o, "add");
if (J.isNumber(add) && J.Number_doubleValue((add)) > 0 && J.String_startsWith(key, "var:")) {
let h = SgJson.a$(J.Map_get(this.hist, key));
if (!J.Map_containsKey(this.hist, key)) J.Map_put(this.hist, key, h);
J.List_add(h, J.newArrayList(J.Arrays_asList(SgCenter.now$(), add)));
if (J.List_size(h) > 2000) J.List_clear(J.List_subList(h, 0, J.List_size(h) - 2000));
}
this.set$(from, key, v);
if (J.Map_containsKey(this.wins, key)) this.winUpdate$(key, SgCenter.now$());
}
accByNum$(num) {
for (const x of J.each(SgJson.a$(J.Map_get(this.state, "accs")))) {
let q = SgJson.m$(x);
if (q !== null && J.equals(num, J.str(J.Map_get(q, "num"))) && SgJson.s$(q, "id") !== null) return SgJson.s$(q, "id");
}
return null;
}
winUpdate$(key, t) {
let ms = J.Map_get(this.wins, key);
if (ms === null) return;
let h = SgJson.a$(J.Map_get(this.hist, key));
let keep = 0;
for (const mn of J.each(ms)) keep = J.Math_max(keep, mn);
while (!J.List_isEmpty(h) && SgCenter.li$(SgCenter.m0$(J.List_get(h, 0)), 0) < t - Math.trunc((keep * 60000))) J.List_removeAt(h, 0);
for (const mn of J.each(ms)) {
let sum = 0;
for (const x of J.each(h)) {
let e = SgJson.a$(x);
if (J.List_size(e) > 1 && SgCenter.li$(e, 0) >= t - Math.trunc((mn * 60000)) && J.isNumber(J.List_get(e, 1))) sum += J.Number_doubleValue((J.List_get(e, 1)));
}
let val = sum === J.Math_rint(sum) ? Math.trunc(sum) : sum;
let wk = J.str(J.str("win:" + J.str(J.String_substring(key, 4))) + ":") + J.str((mn === J.Math_rint(mn) ? J.Long_toString(J.Double_longValue(mn)) : J.Double_toString(mn)));
let was = J.Map_get(this.state, wk);
if (was === null && sum === 0) continue;
if (J.isNumber(was) && J.Number_doubleValue((was)) === sum) continue;
this.set$(null, wk, val);
}
}
static m0$(x) {
return SgJson.a$(x);
}
static li$(e, i) {
return J.List_size(e) > i && J.isNumber(J.List_get(e, i)) ? J.Number_longValue((J.List_get(e, i))) : 0;
}
winsFromRules$() {
J.Map_clear(this.wins);
for (const x of J.each(SgJson.a$(J.Map_get(this.rules, "list")))) {
let r = SgJson.m$(x);
if (r === null || !J.equals("win", SgJson.s$(r, "on")) || SgJson.s$(r, "key") === null || !(J.isNumber(J.Map_get(r, "min")))) continue;
let mn = J.Number_doubleValue((J.Map_get(r, "min")));
if (mn <= 0) continue;
let ms = J.Map_get(this.wins, SgJson.s$(r, "key"));
if (ms === null) J.Map_put(this.wins, SgJson.s$(r, "key"), ms = J.newArrayList());
if (!J.List_contains(ms, mn)) J.List_add(ms, mn);
}
}
setValue$(o) {
let add = J.Map_get(o, "add");
if (!(J.isNumber(add))) return J.Map_get(o, "value");
let cur = J.Map_get(this.state, SgJson.s$(o, "key"));
if (!(J.isNumber(cur))) cur = this.initOf$(SgJson.s$(o, "key"));
let base = J.isNumber(cur) ? J.Number_doubleValue((cur)) : J.isNumber(J.Map_get(o, "base")) ? J.Number_doubleValue((J.Map_get(o, "base"))) : 0;
let v = base + J.Number_doubleValue((add));
if (v === J.Math_rint(v) && J.Math_abs(v) < 1.0E15) return Math.trunc(v);
return v;
}
static fillVars$(text, st) {
if (text === null || !J.String_contains(text, "{{") || st === null) return text;
let mt = J.Pattern_matcher(SgCenter.VAR, text);
let b = J.newStringBuffer();
while (J.Matcher_find(mt)) {
let v = J.Map_get(st, "var:" + J.str(J.Matcher_group(mt, 1)));
let r = v === null ? J.Matcher_group(mt, 0) : J.equals(J.Boolean_TRUE(), v) ? "да" : J.equals(J.Boolean_FALSE(), v) ? "нет" : J.isDouble(v) && (v) === J.Math_rint(v) ? J.Long_toString(J.Double_longValue((v))) : J.str(v);
J.Matcher_appendReplacement(mt, b, J.Matcher_quoteReplacement(r));
}
J.Matcher_appendTail(mt, b);
return J.StringBuffer_toString(b);
}
initOf$(key) {
for (const x of J.each(SgJson.a$(J.Map_get(this.rules, "list")))) {
let r = SgJson.m$(x);
if (r !== null && J.equals("init", SgJson.s$(r, "on")) && key !== null && J.equals(key, SgJson.s$(r, "key"))) return J.Map_get(r, "value");
}
return null;
}
withInit$() {
let st = J.newLinkedHashMap(this.state);
for (const x of J.each(SgJson.a$(J.Map_get(this.rules, "list")))) {
let r = SgJson.m$(x);
if (r !== null && J.equals("init", SgJson.s$(r, "on")) && SgJson.s$(r, "key") !== null && !J.Map_containsKey(st, SgJson.s$(r, "key")) && J.Map_get(r, "value") !== null) J.Map_put(st, SgJson.s$(r, "key"), J.Map_get(r, "value"));
}
return st;
}
static test$(v, op, w) {
if (op === null) op = "=";
let x = SgCenter.num$(v);
let y = SgCenter.num$(w);
if (x !== null && y !== null) {
switch (op) {
case ">":
return x > y;
case ">=":
return x >= y;
case "<":
return x < y;
case "<=":
return x <= y;
case "!=":
return J.Double_doubleValue(x) !== J.Double_doubleValue(y);
default:
return J.Double_doubleValue(x) === J.Double_doubleValue(y);
}
}
let a = v === null ? "" : J.String_toLowerCase(J.String_trim(J.str(v)));
let b = w === null ? "" : J.String_toLowerCase(J.String_trim(J.str(w)));
if (J.equals("!=", op)) return !J.equals(a, b);
if (J.equals("=", op)) return J.equals(a, b);
return false;
}
static num$(v) {
if (J.isNumber(v)) return J.Number_doubleValue((v));
if (J.isString(v)) {
try {
return J.Double_parseDouble(J.String_replace(J.String_trim((v)), 44, 46));
} catch (e) {
return null;
}
}
return null;
}
ruleTrue$(r) {
let tst = SgJson.m$(J.Map_get(r, "test"));
let v = J.Map_containsKey(this.state, SgJson.s$(r, "key")) ? J.Map_get(this.state, SgJson.s$(r, "key")) : J.Map_get(r, "init");
return tst !== null && SgCenter.test$(v, SgJson.s$(tst, "op"), J.Map_get(tst, "value"));
}
truthsReset$() {
J.Map_clear(this.truths);
for (const x of J.each(SgJson.a$(J.Map_get(this.rules, "list")))) {
let r = SgJson.m$(x);
if (r !== null && J.equals("state", SgJson.s$(r, "on")) && J.Map_get(r, "test") !== null) J.Map_put(this.truths, SgJson.s$(r, "id"), this.ruleTrue$(r));
}
}
claim$(c, me, o) {
let key = SgJson.s$(o, "key");
let acc = SgJson.s$(o, "acc") !== null ? SgJson.s$(o, "acc") : SgJson.s$(me, "acc");
if (key === null || acc === null) return;
let r = SgJson.map$("t", "claimed", "id", J.Map_get(o, "id"), "key", key);
if (SgJson.b$(o, "voice")) {
this.voice$(c, o, key, r);
return;
}
let need = SgJson.l$(o, "sign", 0);
if (need > 1) {
let win = J.Math_max(5, SgJson.l$(o, "window", 60)) * 1000;
let sg = J.Map_get(this.signs, key);
if (sg === null) {
sg = J.newLinkedHashMap();
J.Map_put(this.signs, key, sg);
}
let t = SgCenter.now$();
let it = J.Coll_iterator(J.Map_entrySet(sg));
while (J.Iterator_hasNext(it)) if (t - J.Entry_getValue(J.Iterator_next(it)) > win) J.Iterator_remove(it);
J.Map_put(sg, acc, t);
J.Map_put(r, "have", J.Map_size(sg));
J.Map_put(r, "need", need);
if (J.Map_size(sg) >= need) {
let who = J.newArrayList(J.Map_keySet(sg));
J.Map_remove(this.signs, key);
J.Map_put(r, "ok", true);
J.Map_put(r, "signers", who);
let to = J.newArrayList();
for (const w of J.each(who)) if (!J.equals(acc, w)) J.List_add(to, "acc:" + J.str(w));
if (!J.List_isEmpty(to)) this.msg$(null, null, SgJson.map$("to", to, "kind", "signed", "body", SgJson.map$("key", key, "signers", who)));
}
else {
J.Map_put(r, "ok", false);
J.Map_put(r, "reason", "wait");
}
c.send$(SgJson.str$(r));
return;
}
let rec = SgJson.m$(J.Map_get(this.claims, key));
if (rec === null) {
rec = SgJson.map$("n", 0, "by", J.newLinkedHashMap());
J.Map_put(this.claims, key, rec);
}
let by = SgJson.m$(J.Map_get(rec, "by"));
let n = SgJson.l$(rec, "n", 0);
let mine = SgJson.l$(by, acc, 0);
let limit = SgJson.l$(o, "limit", 0);
let per = SgJson.b$(o, "per");
if (per && mine > 0) {
J.Map_put(r, "ok", false);
J.Map_put(r, "reason", "mine");
J.Map_put(r, "n", n);
J.Map_put(r, "mine", mine);
}
else if (limit > 0 && n >= limit) {
J.Map_put(r, "ok", false);
J.Map_put(r, "reason", "empty");
J.Map_put(r, "n", n);
J.Map_put(r, "mine", mine);
}
else {
n++;
mine++;
J.Map_put(rec, "n", n);
J.Map_put(by, acc, mine);
this.dirty = true;
this.cv++;
J.Map_put(r, "ok", true);
J.Map_put(r, "n", n);
J.Map_put(r, "mine", mine);
J.Map_put(r, "left", limit > 0 ? limit - n : -1);
if (SgJson.s$(o, "id") !== null) {
J.Map_put(this.grants, SgJson.s$(o, "id"), [key, acc]);
while (J.Map_size(this.grants) > 500) J.Map_remove(this.grants, J.Iterator_next(J.Coll_iterator(J.Map_keySet(this.grants))));
}
this.set$(null, "claim:" + J.str(key), SgJson.map$("n", n, "limit", limit));
}
c.send$(SgJson.str$(r));
}
unclaim$(id) {
let g = id === null ? null : J.Map_remove(this.grants, id);
let rec = g === null ? null : SgJson.m$(J.Map_get(this.claims, g[0]));
if (rec === null) return;
let by = SgJson.m$(J.Map_get(rec, "by"));
let was = SgJson.m$(J.Map_get(this.state, "claim:" + J.str(g[0])));
let n = J.Math_max(0, SgJson.l$(rec, "n", 0) - 1);
let mine = SgJson.l$(by, g[1], 0) - 1;
J.Map_put(rec, "n", n);
if (mine > 0) J.Map_put(by, g[1], mine);
else J.Map_remove(by, g[1]);
this.cv++;
this.dirty = true;
this.set$(null, "claim:" + J.str(g[0]), n === 0 ? null : SgJson.map$("n", n, "limit", SgJson.l$(was, "limit", 0)));
}
voice$(c, o, key, r) {
let max = SgJson.l$(o, "max", 0);
let every = SgJson.l$(o, "every", 0);
let t = SgCenter.now$();
let v = J.Map_get(this.voices, key);
if (v !== null && t - v[0] < SgCenter.VOICE_SPAN && (max <= 0 || v[1] < max)) {
v[1]++;
J.Map_put(r, "ok", true);
}
else if (v !== null && t - v[0] < SgCenter.VOICE_SPAN) {
J.Map_put(r, "ok", false);
J.Map_put(r, "reason", "busy");
}
else if (v !== null && t - v[0] < every) {
J.Map_put(r, "ok", false);
J.Map_put(r, "reason", "cool");
}
else {
J.Map_put(this.voices, key, [t, 1]);
J.Map_put(r, "ok", true);
}
c.send$(SgJson.str$(r));
}
rulesSet$(o) {
this.rules = SgJson.map$("ver", J.Map_get(o, "ver"), "list", SgJson.a$(J.Map_get(o, "list")));
J.Coll_removeIf(J.Map_keySet(this.timers), (k) => (J.String_startsWith(k, "rule:")));
this.rv++;
this.tv++;
for (const x of J.each(SgJson.a$(J.Map_get(this.rules, "list")))) {
let r = SgJson.m$(x);
if (r !== null && J.equals("every", SgJson.s$(r, "on")) && SgJson.l$(r, "every", 0) >= 5000) {
J.Map_put(this.timers, "rule:" + J.str(SgJson.s$(r, "id")), SgJson.map$("id", "rule:" + J.str(SgJson.s$(r, "id")), "at", SgCenter.now$() + SgJson.l$(r, "every", 0), "every", J.Map_get(r, "every"), "emit", J.Map_get(r, "emit"), "chapters", J.Map_get(r, "chapters"), "auto", true));
}
}
this.winsFromRules$();
for (const x of J.each(SgJson.a$(J.Map_get(this.rules, "list")))) {
let r = SgJson.m$(x);
if (r !== null && J.equals("accs", SgJson.s$(r, "on")) && !J.equals(SgJson.str$(J.Map_get(r, "list")), SgJson.str$(J.Map_get(this.state, "accs")))) this.set$(null, "accs", J.Map_get(r, "list"));
}
this.truthsReset$();
this.light.sync$();
this.light.tell = true;
this.light.ask.tell = true;
this.dirty = true;
}
autoOff$() {
return J.equals(J.Boolean_FALSE(), J.Map_get(this.state, "auto"));
}
paused$() {
let n = this.chapterNow$();
if (!J.equals(J.Boolean_TRUE(), J.Map_get(this.state, "daydone:" + J.str(n)))) return false;
for (const x of J.each(SgJson.a$(J.Map_get(this.rules, "list")))) {
let r = SgJson.m$(x);
if (r === null || !J.equals("pause", SgJson.s$(r, "on"))) continue;
for (const y of J.each(SgJson.a$(J.Map_get(r, "list")))) if (J.isNumber(y) && J.Number_longValue((y)) === n) return true;
}
return false;
}
chapterNow$() {
return SgJson.l$(SgJson.m$(J.Map_get(this.state, "chapter")), "n", 1);
}
inChapters$(chapters) {
let ch = SgJson.a$(chapters);
if (J.List_isEmpty(ch)) return true;
let n = this.chapterNow$();
for (const x of J.each(ch)) if (J.isNumber(x) && J.Number_longValue((x)) === n) return true;
return false;
}
fireRules$(on, key, value) {
if (this.autoOff$()) return;
for (const x of J.each(SgJson.a$(J.Map_get(this.rules, "list")))) {
let r = SgJson.m$(x);
if (r === null || !J.equals(on, SgJson.s$(r, "on"))) continue;
if (J.equals("state", on) && J.Map_get(r, "test") !== null) {
if (!J.equals(key, SgJson.s$(r, "key"))) continue;
let now = this.ruleTrue$(r);
let was = J.equals(J.Boolean_TRUE(), J.Map_get(this.truths, SgJson.s$(r, "id")));
J.Map_put(this.truths, SgJson.s$(r, "id"), now);
if (now && !was && this.inChapters$(J.Map_get(r, "chapters"))) this.emit$3(SgJson.a$(J.Map_get(r, "emit")), 0, SgJson.s$(r, "id"));
continue;
}
if (!this.inChapters$(J.Map_get(r, "chapters"))) continue;
if (J.equals("event", on)) {
if (key === null || !J.equals(key, SgJson.s$(r, "event"))) continue;
}
else if (J.equals("limit", on)) {
if (!J.equals(key, SgJson.s$(r, "key"))) continue;
let sd = SgJson.s$(r, "side");
if (sd !== null && !J.equals("any", sd) && !J.equals(sd, value)) continue;
}
else {
if (!J.equals(key, SgJson.s$(r, "key"))) continue;
if (J.Map_containsKey(r, "n") && SgJson.l$(SgJson.m$(value), "n", -1) !== SgJson.l$(r, "n", -2)) continue;
if (J.equals("chapter", key) && J.Map_containsKey(r, "n")) {
this.emit$3(SgJson.a$(J.Map_get(r, "emit")), SgJson.l$(r, "n", 0), SgJson.s$(r, "id"));
continue;
}
}
this.emit$3(SgJson.a$(J.Map_get(r, "emit")), 0, SgJson.s$(r, "id"));
}
}
timer$(o) {
let id = SgJson.s$(o, "id");
if (id === null) return;
this.tv++;
if (SgJson.b$(o, "cancel")) {
J.Map_remove(this.timers, id);
this.dirty = true;
return;
}
let at = J.Map_containsKey(o, "at") ? SgJson.l$(o, "at", 0) : SgCenter.now$() + SgJson.l$(o, "delay", 0);
J.Map_put(this.timers, id, SgJson.map$("id", id, "at", at, "every", J.Map_get(o, "every"), "emit", J.Map_get(o, "emit")));
this.dirty = true;
}
emit$1(items) {
this.emit$3(items, 0, null);
}
emit$3(items, ch, rid) {
let t = SgCenter.now$();
let told = false;
for (const x of J.each(items)) {
let it = SgJson.m$(SgJson.copy$(x));
if (it === null) continue;
let delay = SgJson.l$(it, "delay", 0);
if (delay <= 0) SgCenter.fill$(it, t);
if (delay > 0) {
J.Map_remove(it, "delay");
let one = J.newArrayList();
J.List_add(one, it);
let id = J.str(J.str("d" + J.str((++this.timerN))) + "-") + J.str(t);
let tm = SgJson.map$("id", id, "at", t + delay, "emit", one);
if (ch > 0) J.Map_put(tm, "ch", ch);
if (rid !== null) J.Map_put(tm, "rid", rid);
J.Map_put(this.timers, id, tm);
this.tv++;
continue;
}
if (!told) {
told = true;
this.ruleFired$(rid);
}
let k = SgJson.s$(it, "t");
if (J.equals("msg", k)) this.msg$(null, null, it);
else if (J.equals("set", k)) this.setIn$(null, it);
}
this.dirty = true;
}
static fill$(m, t) {
for (const e of J.each(J.Map_entrySet(m))) {
let v = J.Entry_getValue(e);
if (J.isString(v) && J.String_contains((v), "{{")) J.Entry_setValue(e, SgCenter.sub$(v, t));
else if (J.isMap(v)) SgCenter.fill$(v, t);
else if (J.isList(v)) {
let l = v;
for (let k = 0; k < J.List_size(l); k++) {
let y = J.List_get(l, k);
if (J.isMap(y)) SgCenter.fill$(y, t);
else if (J.isString(y)) J.List_set(l, k, SgCenter.sub$(y, t));
}
}
}
}
static sub$(v, t) {
let mt = J.Pattern_matcher(SgCenter.NOW, v);
if (J.Matcher_matches(mt)) return t + (J.Matcher_group(mt, 1) === null ? 0 : J.Long_parseLong(J.Matcher_group(mt, 1)));
let b = J.newStringBuffer();
J.Matcher_reset(mt);
while (J.Matcher_find(mt)) J.Matcher_appendReplacement(mt, b, J.Long_toString(t + (J.Matcher_group(mt, 1) === null ? 0 : J.Long_parseLong(J.Matcher_group(mt, 1)))));
J.Matcher_appendTail(mt, b);
return J.StringBuffer_toString(b);
}
admin$(c, o) {
let op = SgJson.s$(o, "op");
if (J.equals("dump", op)) {
if (c !== null) c.send$(SgJson.str$(SgJson.map$("t", "dump", "id", J.Map_get(o, "id"), "data", SgCenter.fitDump$(SgCenter.noKey$(this.snapshot$()), SgJson.b$(o, "light") ? 0 : Math.trunc(SgWs.MAX_FRAME / 2)))));
return;
}
if (J.equals("light", op)) {
this.light.admin$(c, o);
return;
}
if (J.equals("assist", op)) {
this.light.ask.admin$(o);
return;
}
if (J.equals("restore", op)) {
this.restore$(SgJson.m$(J.Map_get(o, "data")));
return;
}
if (J.equals("fire", op)) {
let id = SgJson.s$(o, "id");
for (const x of J.each(SgJson.a$(J.Map_get(this.rules, "list")))) {
let r = SgJson.m$(x);
if (r === null || id === null || !J.equals(id, SgJson.s$(r, "id")) || J.List_isEmpty(SgJson.a$(J.Map_get(r, "emit")))) continue;
if (J.Coll_removeIf(J.Map_values(this.timers), (y) => (SgJson.m$(y) !== null && J.equals(id, SgJson.s$(SgJson.m$(y), "rid"))))) this.tv++;
let items = J.newArrayList();
for (const y of J.each(SgJson.a$(J.Map_get(r, "emit")))) {
let it = SgJson.m$(SgJson.copy$(y));
if (it !== null) {
J.Map_remove(it, "delay");
J.List_add(items, it);
}
}
this.emit$3(items, 0, id);
return;
}
if (c !== null) c.send$(SgJson.str$(SgJson.map$("t", "flow", "miss", id)));
return;
}
if (J.equals("chapterEnd", op)) {
let n = this.chapterNow$();
let due = J.newArrayList();
for (const x of J.each(J.Map_values(this.timers))) {
let tm = SgJson.m$(x);
if (tm !== null && SgJson.l$(tm, "ch", 0) === n) J.List_add(due, tm);
}
J.List_sort(due, (p, q) => (J.Long_compare(SgJson.l$(p, "at", 0), SgJson.l$(q, "at", 0))));
for (const tm of J.each(due)) {
J.Map_remove(this.timers, SgJson.s$(tm, "id"));
this.tv++;
}
for (const tm of J.each(due)) this.emit$3(SgJson.a$(J.Map_get(tm, "emit")), 0, SgJson.s$(tm, "rid"));
this.dirty = true;
return;
}
if (J.equals("reset", op)) {
this.epoch = SgCenter.newEpoch$();
this.seq = 0;
J.List_clear(this.log);
J.Map_clear(this.state);
J.Map_clear(this.claims);
J.Map_clear(this.keeps);
J.Map_clear(this.evs);
J.Map_clear(this.fired);
J.Map_clear(this.firedNew);
this.flowAt = SgCenter.now$();
if (J.List_size(this.acts) > 1) J.List_clear(J.List_subList(this.acts, 0, J.List_size(this.acts) - 1));
J.Map_clear(this.voices);
this.truthsReset$();
J.Map_clear(this.signs);
J.Map_clear(this.ids);
J.Coll_removeIf(J.Map_keySet(this.timers), (k) => (!J.String_startsWith(k, "rule:")));
J.Map_clear(this.later);
this.cv++;
this.tv++;
this.lv++;
for (const r of J.each(J.Map_values(this.reps))) {
J.List_clear(r.pending);
r.upto = 0;
J.Map_clear(r.fired);
J.Map_clear(r.ks);
r.all = true;
}
this.dirty = true;
this.sendLater$();
this.light.sync$();
this.light.ask.clear$();
for (const x of J.each(this.conns)) x.send$(SgJson.str$(SgJson.map$("t", "reset", "epoch", this.epoch)));
}
else if (J.equals("drop", op)) {
let it = SgJson.m$(J.Map_remove(this.later, SgJson.s$(o, "id")));
if (it !== null) {
this.dirty = true;
this.lv++;
let dev = SgJson.s$(SgJson.m$(J.Map_get(it, "from")), "dev");
let txt = SgJson.str$(SgJson.map$("t", "dropped", "id", SgJson.s$(o, "id")));
for (const x of J.each(this.conns)) {
let q = SgJson.m$(x.tag);
if (q !== null && (dev !== null && J.equals(dev, SgJson.s$(q, "dev")) || J.equals("master", SgJson.s$(q, "role")))) x.send$(txt);
}
this.sendLater$();
}
}
else if (J.equals("unclaim", op)) {
J.Map_remove(this.claims, SgJson.s$(o, "key"));
this.cv++;
this.set$(null, "claim:" + J.str(SgJson.s$(o, "key")), null);
}
}
tickLoop$() {
while (this.running) {
try {
J.Thread_sleep(500);
} catch (e) {
return;
}
{
try {
let t = SgCenter.now$();
let due = J.newArrayList();
let hold = this.paused$() || this.autoOff$();
for (const x of J.each(J.newArrayList(J.Map_values(this.timers)))) {
let tm = SgJson.m$(x);
if (tm !== null && SgJson.l$(tm, "at", 0) <= t && !(J.Map_containsKey(tm, "ch") && hold)) J.List_add(due, tm);
}
J.List_sort(due, (p, q) => (J.Long_compare(SgJson.l$(p, "at", 0), SgJson.l$(q, "at", 0))));
for (const x of J.each(J.newArrayList(J.Map_values(this.later)))) {
let it = SgJson.m$(x);
if (it === null || SgJson.l$(it, "at", 0) > t) continue;
J.Map_remove(this.later, SgJson.s$(it, "id"));
this.lv++;
let f = SgJson.map$("later", true, "from", J.Map_get(it, "from"));
this.msg$(null, f, SgJson.map$("id", J.Map_get(it, "id"), "to", J.Map_get(it, "to"), "kind", J.Map_get(it, "kind"), "body", J.Map_get(it, "body")));
this.sendLater$();
}
for (const tm of J.each(due)) {
let every = SgJson.l$(tm, "every", 0);
if (every >= 1000) {
let at = SgJson.l$(tm, "at", t);
while (at <= t) at += every;
J.Map_put(tm, "at", at);
}
else {
J.Map_remove(this.timers, SgJson.s$(tm, "id"));
this.tv++;
}
if (SgJson.b$(tm, "auto") && (this.autoOff$() || hold || !this.inChapters$(J.Map_get(tm, "chapters")))) continue;
if (J.Map_containsKey(tm, "ch") && SgJson.l$(tm, "ch", 0) !== this.chapterNow$()) continue;
this.emit$3(SgJson.a$(J.Map_get(tm, "emit")), 0, SgJson.s$(tm, "rid"));
}
if (!J.Map_isEmpty(this.firedNew)) {
let fl = SgJson.str$(SgJson.map$("t", "flow", "fired", this.firedNew));
J.Map_clear(this.firedNew);
for (const x of J.each(this.conns)) if (J.equals("master", SgJson.s$(SgJson.m$(x.tag), "role"))) x.send$(fl);
}
if (t - this.winAt >= 1000 && !J.Map_isEmpty(this.wins)) {
this.winAt = t;
for (const k of J.each(J.newArrayList(J.Map_keySet(this.wins)))) this.winUpdate$(k, t);
}
this.light.tick$();
if (!this.dirty && !J.Map_isEmpty(this.gots)) this.flushGots$();
if (t - this.repAt >= 2000) {
this.repAt = t;
for (const e of J.each(J.newArrayList(J.Map_entrySet(this.reps)))) this.flushRep$(J.Entry_getKey(e), J.Entry_getValue(e));
}
else for (const e of J.each(J.newArrayList(J.Map_entrySet(this.reps)))) if (!J.List_isEmpty(J.Entry_getValue(e).pending)) this.flushLog$(J.Entry_getKey(e), J.Entry_getValue(e));
} catch (e) {
J.RuntimeException_printStackTrace(e);
}
}
this.saveSoft$();
}
}
saveSoft$() {
let txt;
let acks;
let t0;
let n;
{
t0 = SgCenter.now$();
if (!this.dirty || t0 - this.savedAt <= this.saveGap) return;
if (this.file === null) {
this.save$();
return;
}
txt = SgJson.str$(this.snapshot$());
n = ++this.saveN;
this.dirty = false;
this.savedAt = t0;
acks = J.newLinkedHashMap(this.gots);
J.Map_clear(this.gots);
}
let done = this.write$(txt, n);
{
this.saveGap = J.Math_min(20000, J.Math_max(2000, (SgCenter.now$() - t0) * 20));
if (done) {
let rest = J.newLinkedHashMap(this.gots);
J.Map_clear(this.gots);
J.Map_putAll(this.gots, acks);
this.flushGots$();
J.Map_putAll(this.gots, rest);
}
else {
this.dirty = true;
J.Map_forEach(acks, (c, m) => {
if (J.List_contains(this.conns, c)) J.Map_merge(this.gots, c, m, (a, b) => (a));
});
}
}
}
write$(txt, n) { }
save$() {
if (this.file === null) {
this.dirty = false;
return;
}
if (!this.write$(SgJson.str$(this.snapshot$()), ++this.saveN)) return;
this.dirty = false;
this.savedAt = SgCenter.now$();
}
load$() { }
snapshot$() {
return SgJson.map$("epoch", this.epoch, "seq", this.seq, "gen", this.gen, "state", this.state, "log", this.log, "claims", this.claims, "rules", this.rules, "timers", this.timers, "later", this.later, "vers", SgJson.map$("c", this.cv, "r", this.rv, "t", this.tv, "l", this.lv), "hist", this.hist, "former", this.former, "taken", this.taken, "keeps", this.keeps, "acts", this.acts, "evs", this.evs, "fired", this.fired, "flowAt", this.flowAt, "light", SgJson.map$("key", this.light.key, "off", this.light.off), "at", SgCenter.now$());
}
static noKey$(d) {
J.Map_remove(d, "light");
return d;
}
flowLoad$(d) {
this.evs = SgJson.m$(J.Map_get(d, "evs")) !== null ? SgJson.m$(J.Map_get(d, "evs")) : J.newLinkedHashMap();
this.fired = SgJson.m$(J.Map_get(d, "fired")) !== null ? SgJson.m$(J.Map_get(d, "fired")) : J.newLinkedHashMap();
J.Map_clear(this.firedNew);
this.flowAt = SgJson.l$(d, "flowAt", SgCenter.now$());
if (J.Map_isEmpty(this.evs)) for (const x of J.each(this.log)) {
let mm = SgJson.m$(x);
if (mm !== null && J.equals("event", SgJson.s$(mm, "kind"))) this.evSeen$(SgJson.s$(SgJson.m$(J.Map_get(mm, "body")), "name"), SgJson.l$(mm, "at", 0));
}
}
static fitDump$(d, max) {
let len = J.String_length(SgJson.str$(d));
if (len <= max) return d;
let out = J.newLinkedHashMap(d);
let l2 = J.newArrayList();
for (const x of J.each(SgJson.a$(J.Map_get(d, "log")))) J.List_add(l2, x);
J.Map_put(out, "log", l2);
let cut = 0;
for (let k = 0; k < J.List_size(l2) && len > max; k++) {
let mm = SgJson.m$(J.List_get(l2, k));
let body = mm === null ? null : SgJson.m$(J.Map_get(mm, "body"));
if (body === null || !(J.isString(J.Map_get(body, "photo")))) continue;
let b2 = J.newLinkedHashMap(body);
len -= J.String_length((J.Map_get(body, "photo"))) - 8;
J.Map_remove(b2, "photo");
J.Map_put(b2, "photoCut", true);
let m2 = J.newLinkedHashMap(mm);
J.Map_put(m2, "body", b2);
J.List_set(l2, k, m2);
cut++;
}
J.Map_put(out, "photoCut", cut);
return out;
}
static fitDumpForTest$(d, max) {
return SgCenter.fitDump$(d, max);
}
flushLog$(c, r) {
if (!c.isOpen$()) {
J.Map_remove(this.reps, c);
return;
}
let out = J.newArrayList();
let bytes = 0;
while (!J.List_isEmpty(r.pending) && (J.List_isEmpty(out) || bytes < SgCenter.REP_BYTES)) {
let mm = J.List_removeAt(r.pending, 0);
bytes += J.String_length(SgJson.str$(mm));
J.List_add(out, mm);
}
c.send$(SgJson.str$(SgJson.map$("t", "rep", "log", out, "seq", this.seq, "gen", this.gen)));
}
flushRep$(c, r) {
if (!c.isOpen$()) {
J.Map_remove(this.reps, c);
return;
}
let o = SgJson.map$("t", "rep");
let any = false;
if (!J.List_isEmpty(r.pending)) {
let out = J.newArrayList();
let bytes = 0;
while (!J.List_isEmpty(r.pending) && (J.List_isEmpty(out) || bytes < SgCenter.REP_BYTES)) {
let mm = J.List_removeAt(r.pending, 0);
bytes += J.String_length(SgJson.str$(mm));
J.List_add(out, mm);
}
J.Map_put(o, "log", out);
any = true;
}
if (r.cv < this.cv) {
J.Map_put(o, "claims", this.claims);
J.Map_put(o, "cv", this.cv);
r.cv = this.cv;
any = true;
}
if (r.rv < this.rv) {
J.Map_put(o, "rules", this.rules);
J.Map_put(o, "rv", this.rv);
r.rv = this.rv;
any = true;
}
if (r.tv < this.tv) {
J.Map_put(o, "timers", this.timers);
J.Map_put(o, "tv", this.tv);
r.tv = this.tv;
any = true;
}
if (r.lv < this.lv) {
J.Map_put(o, "later", this.later);
J.Map_put(o, "lv", this.lv);
r.lv = this.lv;
any = true;
}
if (r.nv < this.nv) {
J.Map_put(o, "taken", this.taken);
r.nv = this.nv;
any = true;
}
if (r.all) {
J.Map_put(o, "fired", this.fired);
J.Map_put(o, "firedAll", true);
J.Map_put(o, "flowAt", this.flowAt);
any = true;
}
else if (!J.Map_isEmpty(r.fired)) {
J.Map_put(o, "fired", J.newLinkedHashMap(r.fired));
any = true;
}
r.all = false;
J.Map_clear(r.fired);
let ks = this.keepsFor$(r);
if (!J.Map_isEmpty(ks)) {
J.Map_put(o, "keeps", ks);
any = true;
}
if (J.List_isEmpty(r.pending) && r.upto < this.seq) {
r.upto = this.seq;
J.Map_put(o, "upto", this.seq);
any = true;
}
if (!any) return;
J.Map_put(o, "seq", this.seq);
J.Map_put(o, "gen", this.gen);
c.send$(SgJson.str$(o));
}
keepsFor$(r) {
let out = J.newLinkedHashMap();
for (const e of J.each(J.Map_entrySet(this.keeps))) {
let at = SgJson.l$(SgJson.m$(J.Entry_getValue(e)), "at", 0);
if (SgCenter.now$() - at < SgCenter.KEEP_OFF || J.equals(J.Long_valueOf(at), J.Map_get(r.ks, J.Entry_getKey(e)))) continue;
let up = false;
for (const x of J.each(this.conns)) {
let q = SgJson.m$(x.tag);
if (q !== null && J.equals(J.Entry_getKey(e), SgJson.s$(q, "acc"))) {
up = true;
break;
}
}
if (up) continue;
J.Map_put(out, J.Entry_getKey(e), J.Entry_getValue(e));
J.Map_put(r.ks, J.Entry_getKey(e), at);
}
return out;
}
becomeStale$(newer) {
this.stale = true;
let txt = SgJson.str$(SgJson.map$("t", "stale", "gen", newer));
for (const x of J.each(J.newArrayList(this.conns))) {
x.send$(txt);
x.close$();
}
this.light.drop$();
J.Map_clear(this.reps);
let sl = this.staleListener;
if (sl !== null) {
let t = J.newThread(() => (sl(newer)), "sg-stale");
J.Thread_setDaemon(t, true);
J.Thread_start(t);
}
}
isStale$() {
return this.stale;
}
kill$() {
this.running = false;
if (this.server !== null) this.server.stop$();
}
snapshotCopy$() {
{
return SgJson.copy$(this.snapshot$());
}
}
gen$() {
{
return this.gen;
}
}
restore$(d) {
if (d === null || SgJson.s$(d, "epoch") === null) return;
let g = J.Math_max(this.gen, SgJson.l$(d, "gen", 0)) + 1;
let sq = J.Math_max(this.seq, SgJson.l$(d, "seq", 0)) + SgCenter.SEQ_GAP;
this.epoch = SgJson.s$(d, "epoch");
this.state = SgJson.m$(J.Map_get(d, "state")) !== null ? SgJson.m$(J.Map_get(d, "state")) : J.newLinkedHashMap();
this.log = SgJson.a$(J.Map_get(d, "log"));
this.claims = SgJson.m$(J.Map_get(d, "claims")) !== null ? SgJson.m$(J.Map_get(d, "claims")) : J.newLinkedHashMap();
if (SgJson.m$(J.Map_get(d, "rules")) !== null) this.rules = SgJson.m$(J.Map_get(d, "rules"));
this.timers = SgJson.m$(J.Map_get(d, "timers")) !== null ? SgJson.m$(J.Map_get(d, "timers")) : J.newLinkedHashMap();
this.later = SgJson.m$(J.Map_get(d, "later")) !== null ? SgJson.m$(J.Map_get(d, "later")) : J.newLinkedHashMap();
this.hist = SgJson.m$(J.Map_get(d, "hist")) !== null ? SgJson.m$(J.Map_get(d, "hist")) : J.newLinkedHashMap();
this.winsFromRules$();
this.keeps = SgJson.m$(J.Map_get(d, "keeps")) !== null ? SgJson.m$(J.Map_get(d, "keeps")) : J.newLinkedHashMap();
this.acts = SgJson.a$(J.Map_get(d, "acts"));
this.flowLoad$(d);
SgCenter.advanceTimers$(this.timers, SgCenter.now$());
this.seq = sq;
this.gen = g;
this.cv++;
this.rv++;
this.tv++;
this.lv++;
J.Map_clear(this.ids);
for (const x of J.each(this.log)) {
let mm = SgJson.m$(x);
if (SgJson.s$(mm, "id") !== null) J.Map_put(this.ids, SgJson.s$(mm, "id"), SgJson.l$(mm, "seq", 0));
}
J.Map_clear(this.signs);
J.Map_clear(this.voices);
this.truthsReset$();
this.light.sync$();
this.dirty = true;
this.save$();
for (const x of J.each(J.newArrayList(this.conns))) x.close$();
}
static advanceTimers$(timers, t) {
for (const x of J.each(J.Map_values(timers))) {
let tm = SgJson.m$(x);
if (tm === null) continue;
let every = SgJson.l$(tm, "every", 0);
let at = SgJson.l$(tm, "at", 0);
if (every >= 1000 && at <= t) {
while (at <= t) at += every;
J.Map_put(tm, "at", at);
}
}
}
static forTakeover$(snap) {
let d = J.newLinkedHashMap(snap);
J.Map_put(d, "gen", SgJson.l$(snap, "gen", 0) + 1);
let tm = SgJson.m$(J.Map_get(d, "timers"));
if (tm !== null) SgCenter.advanceTimers$(tm, SgCenter.now$());
J.Map_remove(d, "upto");
return d;
}
static writeFile$(f, d) { }
static main$(args) { }
constructor(file) {
this.staleListener = null;
this.lock = J.newObject();
this.file = null;
this.server = null;
this.running = false;
this.ticker = null;
this.listener = null;
this.epoch = null;
this.seq = 0;
this.state = J.newLinkedHashMap();
this.log = J.newArrayList();
this.claims = J.newLinkedHashMap();
this.rules = SgJson.map$("ver", 0, "list", J.newArrayList());
this.timers = J.newLinkedHashMap();
this.later = J.newLinkedHashMap();
this.signs = J.newHashMap();
this.truths = J.newHashMap();
this.ids = J.newLinkedHashMap();
this.taken = J.newLinkedHashMap();
this.gots = J.newLinkedHashMap();
this.evs = J.newLinkedHashMap();
this.fired = J.newLinkedHashMap();
this.flowAt = SgCenter.now$();
this.firedNew = J.newLinkedHashMap();
this.keeps = J.newLinkedHashMap();
this.grants = J.newLinkedHashMap();
this.peers = J.newLinkedHashMap();
this.conns = J.newArrayList();
this.dirty = false;
this.savedAt = 0;
this.timerN = 0;
this.gen = 0;
this.stale = false;
this.cv = 0;
this.rv = 0;
this.tv = 0;
this.lv = 0;
this.nv = 0;
this.reps = J.newLinkedHashMap();
this.repAt = 0;
this.light = new SgLight(this);
this.former = J.newArrayList();
this.formerEvery = 20000;
this.acts = J.newArrayList();
this.actK = J.newArrayList();
this.actTold = "";
this.hist = J.newLinkedHashMap();
this.wins = J.newLinkedHashMap();
this.winAt = 0;
this.voices = J.newLinkedHashMap();
this.saveGap = 2000;
this.fileLock = J.newObject();
this.saveN = 0;
this.wroteN = 0;
this.file = file;
this.load$();
if (this.epoch === null) this.epoch = SgCenter.newEpoch$();
}
}
class SgCenter_Rep {
constructor() {
this.upto = 0;
this.cv = -1;
this.rv = -1;
this.tv = -1;
this.lv = -1;
this.nv = -1;
this.all = true;
this.pending = J.newArrayList();
this.fired = J.newLinkedHashMap();
this.ks = J.newLinkedHashMap();
}
}
SgCenter.PORT = 8790;
SgCenter.LOG_MAX = 4000;
SgCenter.SEQ_GAP = 1000;
SgCenter.KEEP_OFF = 60000;
SgCenter.REP_BYTES = 400 * 1024;
SgCenter.ACT_SAME = 4000;
SgCenter.MUST = J.newHashSet(J.Arrays_asList("open", "module", "app"));
SgCenter.SCR_LAG = 64 * 1024;
SgCenter.VAR = J.Pattern_compile("\\{\\{\\s*\\$?([A-Za-z_][A-Za-z0-9_]*(?:@[A-Za-z0-9_\\-]+)?)\\s*\\}\\}");
SgCenter.VOICE_SPAN = 3000;
SgCenter.NOW = J.Pattern_compile("\\{\\{now(?:\\+(\\d+))?\\}\\}");

export {SgCenter};
