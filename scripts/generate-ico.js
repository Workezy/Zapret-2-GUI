const fs = require('fs')
const path = require('path')
let pngToIco = require('png-to-ico')
if (pngToIco.default) pngToIco = pngToIco.default

async function generate() {
  const input = path.join(__dirname, '..', 'resources', 'icon.png')
  const output = path.join(__dirname, '..', 'resources', 'icon.ico')

  const buf = await pngToIco(input)
  fs.writeFileSync(output, buf)
  console.log('Successfully generated proper multi-layer Windows ICO:', buf.length, 'bytes')
}

generate().catch(console.error)
