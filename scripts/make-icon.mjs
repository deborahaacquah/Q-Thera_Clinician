// Generates a simple placeholder Q-Thera icon (256x256) as both PNG and ICO,
// with no external dependencies. Replace with real brand artwork before release.
import fs from 'fs'
import path from 'path'
import zlib from 'zlib'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.join(__dirname, '..', 'resources', 'icons')
fs.mkdirSync(OUT, { recursive: true })

const SIZE = 256
// Q-Thera indigo background with a lighter ring motif.
const bg = [0x17, 0x10, 0x4d]
const ring = [0x7b, 0x63, 0xe8]

function crc32(buf) {
  let c = ~0
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i]
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1
  }
  return (~c) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const typeBuf = Buffer.from(type, 'ascii')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0)
  return Buffer.concat([len, typeBuf, data, crc])
}

function makePng() {
  const raw = Buffer.alloc(SIZE * (SIZE * 4 + 1))
  const cx = SIZE / 2
  const cy = SIZE / 2
  const rOuter = 96
  const rInner = 74
  let p = 0
  for (let y = 0; y < SIZE; y++) {
    raw[p++] = 0 // filter: none
    for (let x = 0; x < SIZE; x++) {
      const d = Math.hypot(x - cx, y - cy)
      const onRing = d <= rOuter && d >= rInner
      const tail = y > cy && x > cx && Math.abs(x - y - 6) < 10 && d < rOuter + 26
      const col = onRing || tail ? ring : bg
      raw[p++] = col[0]
      raw[p++] = col[1]
      raw[p++] = col[2]
      raw[p++] = 0xff
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(SIZE, 0)
  ihdr.writeUInt32BE(SIZE, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // colour type RGBA
  const idat = zlib.deflateSync(raw)
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0))
  ])
}

const png = makePng()
fs.writeFileSync(path.join(OUT, 'icon.png'), png)

// ICO wrapping a single 256x256 PNG entry (Vista+ PNG-in-ICO format).
const dir = Buffer.alloc(6)
dir.writeUInt16LE(0, 0)
dir.writeUInt16LE(1, 2) // type: icon
dir.writeUInt16LE(1, 4) // count
const entry = Buffer.alloc(16)
entry[0] = 0 // width 256 => 0
entry[1] = 0 // height 256 => 0
entry[2] = 0 // palette
entry[3] = 0
entry.writeUInt16LE(1, 4) // planes
entry.writeUInt16LE(32, 6) // bpp
entry.writeUInt32LE(png.length, 8)
entry.writeUInt32LE(6 + 16, 12) // offset
fs.writeFileSync(path.join(OUT, 'icon.ico'), Buffer.concat([dir, entry, png]))

console.log('Wrote icon.png and icon.ico to', OUT)
