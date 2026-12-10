import { describe, expect, it } from 'vitest'
import { FF7ExeFile } from './ff7exefile'

function executable(rawOffset: number): Uint8Array {
  const data = new Uint8Array(0x600)
  const view = new DataView(data.buffer)
  view.setUint16(0, 0x5a4d, true)
  view.setUint32(0x3c, 0x80, true)
  view.setUint32(0x80, 0x4550, true)
  view.setUint16(0x86, 1, true)
  view.setUint16(0x94, 0xe0, true)
  const section = 0x178
  view.setUint32(section + 12, 0x56de80, true)
  view.setUint32(section + 16, 0x100, true)
  view.setUint32(section + 20, rawOffset, true)
  data[rawOffset + 0x20] = 9
  return data
}

describe('FF7 executable terrain table', () => {
  it('uses the PE section mapping for each executable', () => {
    for (const rawOffset of [0x200, 0x400]) {
      const source = executable(rawOffset)
      const file = new FF7ExeFile(source)
      expect(file.getTerrainType(0, 0)).toBe(9)
      file.setTerrainType(0, 0, 17)
      const written = file.writeFile()
      expect(written[rawOffset + 0x20]).toBe(17)
      expect(source[rawOffset + 0x20]).toBe(9)
    }
  })

  it('rejects an invalid executable or terrain table', () => {
    expect(() => new FF7ExeFile(new Uint8Array(128))).toThrow()
    const data = executable(0x200)
    data[0x220] = 0xff
    expect(() => new FF7ExeFile(data)).toThrow()
  })
})
