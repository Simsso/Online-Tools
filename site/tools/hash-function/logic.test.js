import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, getHashes } from 'node:crypto';
import * as hashwasm from 'hash-wasm';
import { ALGORITHMS, hash, findAlgorithm } from './logic.js';

// Reference values from Node's OpenSSL where available.
const NODE_NAMES = { md5: 'md5', sha1: 'sha1', sha224: 'sha224', sha256: 'sha256', sha384: 'sha384', sha512: 'sha512',
  'sha3-224': 'sha3-224', 'sha3-256': 'sha3-256', 'sha3-384': 'sha3-384', 'sha3-512': 'sha3-512',
  ripemd160: 'ripemd160', blake2b: 'blake2b512', blake2s: 'blake2s256', sm3: 'sm3', md4: 'md4', whirlpool: 'whirlpool' };
const available = new Set(getHashes());

for (const input of ['', 'abc', 'Hello, Wörld! 😀']) {
  test(`matches OpenSSL for "${input}"`, async () => {
    for (const [id, name] of Object.entries(NODE_NAMES)) {
      if (!available.has(name)) continue;
      assert.equal(await hash(hashwasm, id, input), createHash(name).update(input, 'utf8').digest('hex'), id);
    }
  });
}

test('known checksum values', async () => {
  assert.equal(await hash(hashwasm, 'crc32', 'abc'), '352441c2');
  assert.equal(await hash(hashwasm, 'crc32c', 'abc'), '364b3fb7');
  assert.equal(await hash(hashwasm, 'adler32', 'abc'), '024d0127');
  assert.equal(await hash(hashwasm, 'keccak-256', ''), 'c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470');
  assert.equal(await hash(hashwasm, 'md4', 'abc'), 'a448017aaf21d8525fc10ae87aa6729d');
  assert.equal(await hash(hashwasm, 'whirlpool', 'abc'), '4e2448a4c6f486bb16b6562c73b4020bf3043e3a731bce721ae1b303d97e6d4c7181eebdb6c57e277d0e34957114cbd6c797fc9d95d8b582d225292076d4eef5');
  assert.equal(await hash(hashwasm, 'blake3', 'abc'), '6437b3ac38465133ffb63b75273a8db548c558465d79db03fd359c6cd5bd9d85');
});

test('every algorithm runs and ids are unique', async () => {
  assert.equal(new Set(ALGORITHMS.map((a) => a.id)).size, ALGORITHMS.length);
  for (const a of ALGORITHMS) assert.match(await hash(hashwasm, a.id, 'x'), /^[0-9a-f]+$/, a.id);
  assert.equal(findAlgorithm('nope').id, 'sha256');
});
