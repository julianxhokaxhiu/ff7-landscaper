import { describe, expect, it } from 'vitest'
import { decodeJapaneseText, encodeJapaneseText } from './japanese-text'
import { MesFile } from './mesfile'

describe('Japanese FF7 text', () => {
  it('decodes kana, kanji banks, and field commands', () => {
    const bytes = Uint8Array.from([
      0x7e, 0x9c, 0x26, 0x0a, 0x8a, 0xfa, 0x00, 0xfe, 0x00,
      0xe7, 0xea, 0xfe, 0xd5, 0xff,
    ])
    expect(decodeJapaneseText(bytes)).toBe('ミッドガル必孫\n{CLOUD}{PURPLE}')
    expect(encodeJapaneseText(decodeJapaneseText(bytes))).toEqual(bytes)
  })

  it('reads terminator-valued command arguments inside message files', () => {
    const text = 'あ{WAIT 255}{STR 00ff 0100}{NEWPAGE}\nい'
    const mes = new MesFile(undefined, 'ja')
    mes.setMessages([text])
    const parsed = new MesFile(mes.writeMessages(), 'ja')
    expect(parsed.readMessage(0).text).toBe(text)
  })

  it('preserves the original bytes of unchanged Japanese messages', () => {
    const mes = new MesFile(Uint8Array.from([1, 0, 4, 0, 0xe3, 0xff]), 'ja')
    mes.setMessages([mes.readMessage(0).text])
    expect(Array.from(mes.writeMessages().slice(4, 6))).toEqual([0xe3, 0xff])
  })

  it('rejects invalid and unencodable data', () => {
    expect(() => decodeJapaneseText(Uint8Array.from([0xfa]))).toThrow()
    expect(() => encodeJapaneseText('😀')).toThrow()
    expect(() => encodeJapaneseText('{WAIT 65536}')).toThrow()
  })
})
