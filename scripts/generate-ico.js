const fs = require('fs')
const path = require('path')

const pngPath = path.join(__dirname, '..', 'resources', 'icon.png')
const icoPath = path.join(__dirname, '..', 'resources', 'icon.ico')

if (fs.existsSync(pngPath)) {
  const pngBuf = fs.readFileSync(pngPath)

  // Build standard PNG-embedded ICO header
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0) // reserved
  header.writeUInt16LE(1, 2) // type 1 = icon
  header.writeUInt16LE(1, 4) // count = 1

  const dirEntry = Buffer.alloc(16)
  dirEntry.writeUInt8(0, 0) // width: 256
  dirEntry.writeUInt8(0, 1) // height: 256
  dirEntry.writeUInt8(0, 2) // colors
  dirEntry.writeUInt8(0, 3) // reserved
  dirEntry.writeUInt16LE(1, 4) // planes
  dirEntry.writeUInt16LE(32, 6) // bpp
  dirEntry.writeUInt32LE(pngBuf.length, 8) // size of PNG
  dirEntry.writeUInt32LE(22, 12) // offset from start (6 + 16 = 22)

  const icoBuf = Buffer.concat([header, dirEntry, pngBuf])
  fs.writeFileSync(icoPath, icoBuf)
  console.log('Successfully created resources/icon.ico, size:', icoBuf.length)
}
