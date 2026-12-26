// Hash algorithms, all computed locally with hash-wasm (https://github.com/Daninet/hash-wasm).
// Every entry: fn(hashwasm, data) → Promise<hex string>. data: string (hashed as UTF-8) or Uint8Array.
export const ALGORITHMS = [
  { id: 'md4', label: 'MD4', fn: (h, d) => h.md4(d) },
  { id: 'md5', label: 'MD5', fn: (h, d) => h.md5(d) },
  { id: 'sha1', label: 'SHA-1', fn: (h, d) => h.sha1(d) },
  { id: 'sha224', label: 'SHA-224', fn: (h, d) => h.sha224(d) },
  { id: 'sha256', label: 'SHA-256', fn: (h, d) => h.sha256(d) },
  { id: 'sha384', label: 'SHA-384', fn: (h, d) => h.sha384(d) },
  { id: 'sha512', label: 'SHA-512', fn: (h, d) => h.sha512(d) },
  { id: 'sha3-224', label: 'SHA3-224', fn: (h, d) => h.sha3(d, 224) },
  { id: 'sha3-256', label: 'SHA3-256', fn: (h, d) => h.sha3(d, 256) },
  { id: 'sha3-384', label: 'SHA3-384', fn: (h, d) => h.sha3(d, 384) },
  { id: 'sha3-512', label: 'SHA3-512', fn: (h, d) => h.sha3(d, 512) },
  { id: 'keccak-224', label: 'Keccak-224', fn: (h, d) => h.keccak(d, 224) },
  { id: 'keccak-256', label: 'Keccak-256', fn: (h, d) => h.keccak(d, 256) },
  { id: 'keccak-384', label: 'Keccak-384', fn: (h, d) => h.keccak(d, 384) },
  { id: 'keccak-512', label: 'Keccak-512', fn: (h, d) => h.keccak(d, 512) },
  { id: 'ripemd160', label: 'RIPEMD-160', fn: (h, d) => h.ripemd160(d) },
  { id: 'whirlpool', label: 'Whirlpool', fn: (h, d) => h.whirlpool(d) },
  { id: 'blake2b', label: 'BLAKE2b-512', fn: (h, d) => h.blake2b(d, 512) },
  { id: 'blake2s', label: 'BLAKE2s-256', fn: (h, d) => h.blake2s(d, 256) },
  { id: 'blake3', label: 'BLAKE3', fn: (h, d) => h.blake3(d) },
  { id: 'sm3', label: 'SM3', fn: (h, d) => h.sm3(d) },
  { id: 'crc32', label: 'CRC32', fn: (h, d) => h.crc32(d) },
  { id: 'crc32c', label: 'CRC32C (Castagnoli)', fn: (h, d) => h.crc32(d, 0x82f63b78) },
  { id: 'crc64', label: 'CRC64 (ECMA)', fn: (h, d) => h.crc64(d) },
  { id: 'adler32', label: 'Adler-32', fn: (h, d) => h.adler32(d) },
  { id: 'xxhash32', label: 'xxHash32', fn: (h, d) => h.xxhash32(d) },
  { id: 'xxhash64', label: 'xxHash64', fn: (h, d) => h.xxhash64(d) },
  { id: 'xxhash3', label: 'XXH3 (64 bit)', fn: (h, d) => h.xxhash3(d) },
  { id: 'xxhash128', label: 'XXH128', fn: (h, d) => h.xxhash128(d) },
];

export const DEFAULT_ALGORITHM = 'sha256';

export function findAlgorithm(id) {
  return ALGORITHMS.find((a) => a.id === id) ?? ALGORITHMS.find((a) => a.id === DEFAULT_ALGORITHM);
}

export function hash(hashwasm, id, text) {
  return findAlgorithm(id).fn(hashwasm, text);
}
