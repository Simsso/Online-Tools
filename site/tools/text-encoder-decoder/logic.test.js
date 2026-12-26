import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MODES, CodecError, encode, decode, detect, bytesToBase64, base64ToBytes, hexToBytes, encodeHtml, decodeHtml,
  parseState, serializeState, dataUrlMime, toBytes, MAX_HASH_TEXT,
} from './logic.js';

const SAMPLES = ['', 'a', 'ab', 'abc', 'Hello, World!', 'äöü ß €', '😀 emoji 👍🏽 family 👨‍👩‍👧', '日本語のテキスト', 'line\nbreak\ttab', '<a href="x?y=1&z=2">\'q\'</a>', '100% sure + more', '\u0000\u007f'];
const err = (fn) => { try { fn(); } catch (e) { return e instanceof CodecError ? e.message : `other: ${e.message}`; } return null; };

test('every mode round-trips Unicode text', () => {
  for (const mode of Object.keys(MODES)) {
    for (const s of SAMPLES) {
      for (const htmlScope of ['special', 'all']) {
        const enc = encode(mode, s, { htmlScope }).output;
        assert.equal(decode(mode, enc).output, s, `${mode}/${htmlScope}: ${JSON.stringify(s)} → ${enc}`);
      }
    }
  }
});

test('Base64 matches the platform and handles padding', () => {
  for (const s of SAMPLES) assert.equal(encode('base64', s).output, Buffer.from(s, 'utf8').toString('base64'));
  assert.equal(encode('base64', 'a').output, 'YQ==');
  assert.equal(encode('base64', 'ab').output, 'YWI=');
  assert.equal(encode('base64', 'abc').output, 'YWJj');
  assert.equal(encode('base64', '😀').output, '8J+YgA==');
  // missing padding, whitespace and line breaks are accepted
  assert.equal(decode('base64', 'YQ').output, 'a');
  assert.equal(decode('base64', 'YW\nJj\r\n ').output, 'abc');
  assert.equal(decode('base64', 'data:text/plain;base64,SGk=').output, 'Hi');
});

test('Base64URL uses - and _ without padding; both alphabets decode', () => {
  const bytes = Uint8Array.from([251, 255, 191, 0]);
  assert.equal(bytesToBase64(bytes), '+/+/AA==');
  assert.equal(bytesToBase64(bytes, { url: true }), '-_-_AA');
  assert.deepEqual(base64ToBytes('-_-_AA'), bytes);
  assert.deepEqual(base64ToBytes('+/+/AA=='), bytes);
  assert.equal(encode('base64url', '😀?').output, Buffer.from('😀?').toString('base64url'));
});

test('invalid Base64 is reported clearly', () => {
  assert.match(err(() => decode('base64', 'ab$c')), /Invalid Base64 character "\$" at position 3/);
  assert.match(err(() => decode('base64', 'abcde')), /length/);
  assert.match(err(() => decode('base64', 'YQ===')), /padding/);
  assert.match(err(() => decode('base64', 'YWJ==')), /padding/);
});

test('binary Base64 decodes to bytes with a warning', () => {
  const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const r = decode('base64', bytesToBase64(png));
  assert.deepEqual(r.bytes, png);
  assert.match(r.warning, /not UTF-8/);
  assert.equal(decode('base64', 'SGk=').warning, null);
  assert.equal(dataUrlMime('data:image/png;base64,AAAA'), 'image/png');
  assert.equal(dataUrlMime('data:;base64,AAAA'), 'text/plain');
  assert.equal(dataUrlMime('AAAA'), null);
});

test('URL encodings', () => {
  assert.equal(encode('url-component', 'a b&c=d/é').output, 'a%20b%26c%3Dd%2F%C3%A9');
  assert.equal(encode('url', 'https://x.org/a b?q=é&r=1#f').output, 'https://x.org/a%20b?q=%C3%A9&r=1#f');
  assert.equal(encode('form', 'a b+c').output, 'a+b%2Bc');
  assert.equal(decode('form', 'a+b%2Bc').output, 'a b+c');
  assert.equal(decode('url-component', 'a+b').output, 'a+b');
  assert.match(err(() => decode('url-component', '100%')), /Malformed escape "%" at position 4/);
  assert.match(err(() => decode('url-component', '%zz')), /Malformed escape "%zz"/);
  assert.match(err(() => decode('url-component', '%C3')), /not valid UTF-8/);
});

test('HTML entities', () => {
  assert.equal(encodeHtml('<b>"Tom" & \'Jerry\'</b>'), '&lt;b&gt;&quot;Tom&quot; &amp; &#39;Jerry&#39;&lt;/b&gt;');
  assert.equal(encodeHtml('é€😀 x'), 'é€😀 x');
  assert.equal(encodeHtml('é€😀\u00a0x', { scope: 'all' }), '&eacute;&euro;&#x1F600;&nbsp;x');
  assert.equal(decodeHtml('&amp;&lt;&gt;&quot;&apos;&#39;&nbsp;&copy;&euro;&hellip;').text, '&<>"\'\'\u00a0©€…');
  assert.equal(decodeHtml('&#x1F600; &#128512; &#X1f600;').text, '😀 😀 😀');
  assert.equal(decodeHtml('AT&T and &unknown; and &amp').text, 'AT&T and &unknown; and &amp');
  assert.deepEqual(decodeHtml('&bogus; &bogus;').unknown, ['&bogus;']);
  assert.match(decode('html', 'x &bogus;').warning, /&bogus;/);
  assert.equal(decodeHtml('&#0; &#xD800;').text, '\ufffd \ufffd');
});

test('hex', () => {
  assert.equal(encode('hex', 'Aé').output, '41 c3 a9');
  assert.equal(decode('hex', '0x41 0xC3:0xA9').output, 'Aé');
  assert.equal(decode('hex', '41c3a9').output, 'Aé');
  assert.match(err(() => decode('hex', '4g')), /Invalid hex character "g"/);
  assert.match(err(() => decode('hex', '414')), /Odd/);
});

test('detects encoded input', () => {
  assert.equal(detect('SGVsbG8sIFdvcmxkIQ=='), 'base64');
  assert.equal(detect('8J-YgCBoaQ'), 'base64url');
  assert.equal(detect('a%20b%26c'), 'url-component');
  assert.equal(detect('https://x.org/a%20b'), 'url');
  assert.equal(detect('Tom &amp; Jerry'), 'html');
  assert.equal(detect('48 65 6c 6c 6f'), 'hex');
  assert.equal(detect('data:text/plain;base64,SGk='), 'base64');
  for (const plain of ['Hello world', 'abc', 'password', 'Hello, World!', '100% sure', 'AT&T']) assert.equal(detect(plain), null, plain);
});

test('URL hash state', () => {
  assert.deepEqual(parseState('#mode=html&dir=decode&text=%26amp%3B'), { mode: 'html', dir: 'decode', html: null, text: '&amp;' });
  assert.deepEqual(parseState('#mode=evil&dir=x'), { mode: null, dir: null, html: null, text: null });
  const s = serializeState({ mode: 'base64', dir: 'encode', html: 'special', text: 'a b&c' });
  assert.deepEqual(parseState(s), { mode: 'base64', dir: 'encode', html: null, text: 'a b&c' });
  assert.equal(parseState(serializeState({ mode: 'html', dir: 'encode', html: 'all', text: '' })).html, 'all');
  assert.equal(parseState(serializeState({ mode: 'hex', dir: 'encode', html: 'special', text: 'x'.repeat(MAX_HASH_TEXT + 1) })).text, null);
  assert.equal(toBytes('é').length, 2);
});
