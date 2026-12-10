// Character mappings derived from https://github.com/cebix/ff7tools,
// Copyright (C) Christian Bauer <www.cebix.net>.
// Permission to use, copy, modify, and/or distribute this software for any
// purpose with or without fee is hereby granted, provided that the above
// copyright notice and this permission notice appear in all copies.

const normal =
  "バばビびブぶベべボぼガがギぎグぐゲげゴごザ" +
  "ざジじズずゼぜゾぞダだヂぢヅづデでドどヴパ" +
  "ぱピぴプぷペぺポぽ0123456789、。" +
  " ハはヒひフふヘへホほカかキきクくケけコこ" +
  "サさシしスすセせソそタたチちツつテてトとウ" +
  "うアあイいエえオおナなニにヌぬネねノのマま" +
  "ミみムむメめモもラらリりルるレれロろヤやユ" +
  "ゆヨよワわンんヲをッっャゃュゅョょァぁィぃ" +
  "ゥぅェぇォぉ!?『』．+ABCDEFGHI" +
  "JKLMNOPQRSTUVWXYZ・*ー〜" +
  "…%/:&【】♥→αβ「」()-=   ⑬"

const kanji = [
  "必殺技地獄火炎裁雷大怒斬鉄剣槍海衝聖審判転" +
  "生改暗黒釜天崩壊零式自爆使放射臭息死宣告凶" +
  "破晄撃画龍晴点睛超究武神覇癒風邪気封印吹烙" +
  "星守護命鼓動福音掌打水面蹴乱闘合体疾迅明鏡" +
  "止抜山蓋世血祭鎧袖一触者滅森羅万象装備器攻" +
  "魔法召喚獣呼出持相手物確率弱投付与変化片方" +
  "行決定分直前真似覚列後位置防御発回連続敵全" +
  "即効果尾毒消金針乙女興奮剤鎮静能薬英雄榴弾" +
  "右腕砂時計糸戦惑草牙南極冷結晶電鳥角有害質" +
  "爪光月反巨目砲重力球空双野菜実兵単毛茶色髪",
  "安香花会員蜂蜜館下着入先不子供屋商品景交換" +
  "階模型部離場所仲間無制限殿様秘氷河図何材料" +
  "雪上進事古代種鍵娘紙町住奥眠楽最初村雨釘陸" +
  "吉揮叢雲軍異常通威父蛇矛青偃刀戟十字裏車円" +
  "輪卍折鶴倶戴螺貝突銀玉正宗具甲烈属性吸収半" +
  "減土高級状態縁闇睡石徐々的指混呪開始歩復盗" +
  "小治理同速遅逃去視複味沈黙還倍数瀕取返人今" +
  "差誰当拡散飛以外暴避振身中旋津波育機械擲炉" +
  "新両本君洞内作警特殊板強穴隊族亡霊鎖足刃頭" +
  "怪奇虫跳侍左首潜長親衛塔宝条像忍謎般見報充" +
  "填完了銃元経験値終獲得名悲蛙操成費背切替割",
  "由閉記憶選番街底忘都過艇路運搬船基心港末宿" +
  "西道艦家乗竜巻迷宮絶壁支社久件想秒予多落受" +
  "組余系標起迫日勝形引現解除磁互口廃棄汚染液" +
  "活令副隠主斉登温泉百段熱走急降奪響嵐移危戻" +
  "遠吠軟骨言葉震叫噴舞狩粉失敗眼激盤逆鱗踏喰" +
  "盾叩食凍退木吐線魅押潰曲翼教皇太陽界案挑援" +
  "赤往殴意東北参知聞来仕別集信用思毎悪枯考然" +
  "張好伍早各独配腐話帰永救感故売浮市加流約宇" +
  "礼束母男年待宙立残俺少精士私険関倒休我許郷" +
  "助要問係旧固荒稼良議導夢追説声任柱満未顔旅",
  "友伝夜探対調民読占頼若学識業歳争苦織困答準" +
  "恐認客務居他再幸役縮情豊夫近窟責建求迎貸期" +
  "工算湿難保帯届凝笑向可遊襲申次国素題普密望" +
  "官泣創術演輝買途浴老幼利門格原管牧炭彼房驚" +
  "禁注整衆語証深層査渡号科欲店括坑酬緊研権書" +
  "暇兄派造広川賛駅絡在党岸服捜姉敷胸刑谷痛岩" +
  "至勢畑姿統略抹展示修酸製歓接障災室索扉傷録" +
  "優基讐勇司境璧医怖狙協犯資設雇根億脱富躍純" +
  "写病依到練順園総念維検朽圧補公働因朝浪祝恋" +
  "郎勉春功耳恵緑美辺昇悩泊低酒影競二矢瞬希志",
  "孫継団給抗違提断島栄油就僕存企比浸非応細承" +
  "編排努締談趣埋営文夏個益損額区寒簡遣例肉博" +
  "幻量昔臓負討悔膨飲妄越憎増枚皆愚療庫涙照冗" +
  "壇坂訳抱薄義騒奴丈捕被概招劣較析繁殖耐論貴" +
  "称千歴史募容噂壱胞鳴表雑職妹氏踊停罪甘健焼" +
  "払侵頃愛便田舎孤晩清際領評課勤謝才偉誤価欠" +
  "寄忙従五送周頑労植施販台度嫌諸習緒誘仮借輩" +
  "席戒弟珍酔試騎霜鉱裕票券専祖惰偶怠罰熟牲燃" +
  "犠快劇拠厄抵適程繰腹橋白処匹杯暑坊週秀看軽" +
  "棊和平王姫庭観航横帳丘亭財律布規謀積刻陥類",
]

const special: Record<number, string> = {
  0xe7: "\n", 0xe8: "{NEWPAGE}", 0xea: "{CLOUD}", 0xeb: "{BARRET}",
  0xec: "{TIFA}", 0xed: "{AERITH}", 0xee: "{RED XIII}", 0xef: "{YUFFIE}",
  0xf0: "{CAIT SITH}", 0xf1: "{VINCENT}", 0xf2: "{CID}",
  0xf3: "{PARTY #1}", 0xf4: "{PARTY #2}", 0xf5: "{PARTY #3}",
  0xf6: "〇", 0xf7: "△", 0xf8: "☐", 0xf9: "✕",
}

const controls: Record<number, string> = {
  0xd2: "{GRAY}", 0xd3: "{BLUE}", 0xd4: "{RED}", 0xd5: "{PURPLE}",
  0xd6: "{GREEN}", 0xd7: "{CYAN}", 0xd8: "{YELLOW}", 0xd9: "{WHITE}",
  0xda: "{FLASH}", 0xdb: "{RAINBOW}", 0xdc: "{PAUSE}", 0xde: "{NUM}",
  0xdf: "{HEX}", 0xe0: "{SCROLL}", 0xe1: "{RNUM}", 0xe9: "{FIXED}",
}

export function decodeJapaneseTextRecord(data: Uint8Array): { text: string; length: number } {
  let text = ""
  let i = 0
  const next = () => {
    if (i >= data.length) throw new Error("Truncated Japanese text")
    return data[i++]
  }
  while (i < data.length) {
    const code = next()
    if (code === 0xff) return { text, length: i }
    if (code < 0xe7) {
      text += normal[code]
    } else if (code >= 0xfa && code <= 0xfe) {
      const value = next()
      if (code === 0xfe && value >= 0xd2) {
        if (value === 0xdd || value === 0xe2) {
          const a = next() | (next() << 8)
          if (value === 0xdd) text += `{WAIT ${a}}`
          else {
            const b = next() | (next() << 8)
            text += `{STR ${a.toString(16).padStart(4, "0")} ${b.toString(16).padStart(4, "0")}}`
          }
        } else {
          if (!controls[value]) throw new Error(`Unknown Japanese text control ${value.toString(16)}`)
          text += controls[value]
        }
      } else {
        const char = kanji[code - 0xfa]?.[value]
        if (!char) throw new Error(`Unknown Japanese character ${code.toString(16)} ${value.toString(16)}`)
        text += char
      }
    } else {
      const char = special[code]
      if (!char) throw new Error(`Unknown Japanese text code ${code.toString(16)}`)
      text += char + (code === 0xe8 ? "\n" : "")
    }
  }
  throw new Error("Japanese text is missing its terminator")
}

export function decodeJapaneseText(data: Uint8Array): string {
  return decodeJapaneseTextRecord(data).text
}

export function encodeJapaneseText(text: string): Uint8Array {
  const output: number[] = []
  for (let i = 0; i < text.length;) {
    if (text[i] === "{") {
      const end = text.indexOf("}", i)
      if (end < 0) throw new Error("Unclosed Japanese text command")
      const command = text.slice(i, end + 1)
      const specialEntry = Object.entries(special).find(([, value]) => value === command)
      const controlEntry = Object.entries(controls).find(([, value]) => value === command)
      const wait = /^\{WAIT (\d+)\}$/.exec(command)
      const str = /^\{STR ([\da-fA-F]{4}) ([\da-fA-F]{4})\}$/.exec(command)
      if (specialEntry) {
        output.push(Number(specialEntry[0]))
      } else if (controlEntry) output.push(0xfe, Number(controlEntry[0]))
      else if (wait) {
        const value = Number(wait[1])
        if (value > 0xffff) throw new Error("WAIT value exceeds 65535")
        output.push(0xfe, 0xdd, value & 0xff, value >> 8)
      } else if (str) {
        const a = parseInt(str[1], 16), b = parseInt(str[2], 16)
        output.push(0xfe, 0xe2, a & 0xff, a >> 8, b & 0xff, b >> 8)
      } else throw new Error(`Unknown Japanese text command ${command}`)
      i = end + 1
      if (command === "{NEWPAGE}" && text[i] === "\n") i++
      continue
    }
    const char = text[i++]
    const specialEntry = Object.entries(special).find(([, value]) => value === char)
    if (specialEntry) {
      output.push(Number(specialEntry[0]))
      continue
    }
    const index = normal.indexOf(char)
    if (index >= 0) {
      output.push(index)
      continue
    }
    const bank = kanji.findIndex((table, n) => {
      const index = table.indexOf(char)
      return index >= 0 && (n !== 4 || index < 0xd2)
    })
    if (bank < 0) throw new Error(`Unencodable Japanese character '${char}'`)
    output.push(0xfa + bank, kanji[bank].indexOf(char))
  }
  output.push(0xff)
  return Uint8Array.from(output)
}
