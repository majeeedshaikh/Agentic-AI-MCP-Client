import { EventEmitter } from 'node:events';


export class FramedJsonRpc extends EventEmitter {
private buf = Buffer.alloc(0);
constructor(private writeFn: (chunk: Buffer) => void) { super(); }


feed(chunk: Buffer) {
this.buf = Buffer.concat([this.buf, chunk]);
while (true) {
const sep = this.buf.indexOf('\r\n\r\n');
if (sep === -1) return;
const header = this.buf.slice(0, sep).toString('utf8');
const m = header.match(/Content-Length:\s*(\d+)/i);
if (!m) { this.buf = this.buf.slice(sep + 4); continue; }
const len = parseInt(m[1], 10);
const total = sep + 4 + len;
if (this.buf.length < total) return;
const body = this.buf.slice(sep + 4, total).toString('utf8');
this.buf = this.buf.slice(total);
try {
const msg = JSON.parse(body);
this.emit('message', msg);
} catch (e) {
this.emit('error', e);
}
}
}


send(obj: any) {
const json = Buffer.from(JSON.stringify(obj), 'utf8');
const head = Buffer.from(`Content-Length: ${json.length}\r\n\r\n`, 'utf8');
this.writeFn(Buffer.concat([head, json]));
}
}