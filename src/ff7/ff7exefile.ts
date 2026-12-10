import { Parser } from 'binary-parser';

export interface TerrainRegion {
  terrainTypes: number[]; // 4 terrain type IDs (1 byte each)
}

export interface FF7ExeData {
  terrainRegions: TerrainRegion[]; // 16 regions
}

const terrainRegionParser = new Parser()
  .array('terrainTypes', {
    type: 'uint8',
    length: 4
  });

const ff7ExeParser = new Parser()
  .array('terrainRegions', {
    type: terrainRegionParser,
    length: 16
  });

export class FF7ExeFile {
  data: FF7ExeData;
  private originalData: Uint8Array;
  private terrainOffset: number;

  constructor(data: Uint8Array) {
    this.originalData = data;
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    if (data.length < 0x40 || view.getUint16(0, true) !== 0x5a4d) throw new Error('Invalid FF7 executable');
    const pe = view.getUint32(0x3c, true);
    if (pe + 24 > data.length || view.getUint32(pe, true) !== 0x4550) throw new Error('Invalid PE header');
    const sectionCount = view.getUint16(pe + 6, true);
    const sectionTable = pe + 24 + view.getUint16(pe + 20, true);
    if (sectionTable + sectionCount * 40 > data.length) throw new Error('Invalid PE section table');
    const terrainRva = 0x56dea0;
    let offset = -1;
    for (let i = 0; i < sectionCount; i++) {
      const section = sectionTable + i * 40;
      const rva = view.getUint32(section + 12, true);
      const rawSize = view.getUint32(section + 16, true);
      const rawOffset = view.getUint32(section + 20, true);
      if (terrainRva >= rva && terrainRva + 64 <= rva + rawSize) {
        offset = rawOffset + terrainRva - rva;
        break;
      }
    }
    if (offset < 0) throw new Error('Terrain table is not present in the executable');
    if (data.length < offset + 64) { // 16 regions * 4 bytes each
      throw new Error(`File too small. Expected at least ${offset + 64} bytes, got ${data.length}`);
    }
    this.terrainOffset = offset;
    const terrainData = data.slice(offset, offset + 64); // 16 * 4 bytes
    if (terrainData.some(value => value > 31)) throw new Error('Invalid terrain table in executable');
    this.data = ff7ExeParser.parse(terrainData);
  }

  getTerrainRegion(index: number): TerrainRegion {
    if (index < 0 || index >= 16) throw new Error('Index must be in the range of 0-15.');
    return this.data.terrainRegions[index];
  }

  setTerrainRegion(index: number, value: Partial<TerrainRegion>) {
    if (index < 0 || index >= 16) throw new Error('Index must be in the range of 0-15.');
    const prev = this.data.terrainRegions[index];
    this.data.terrainRegions[index] = { ...prev, ...value } as TerrainRegion;
  }

  getTerrainType(regionIndex: number, terrainIndex: number): number {
    if (regionIndex < 0 || regionIndex >= 16) throw new Error('Region index must be in the range of 0-15.');
    if (terrainIndex < 0 || terrainIndex >= 4) throw new Error('Terrain index must be in the range of 0-3.');
    return this.data.terrainRegions[regionIndex].terrainTypes[terrainIndex];
  }

  setTerrainType(regionIndex: number, terrainIndex: number, value: number) {
    if (regionIndex < 0 || regionIndex >= 16) throw new Error('Region index must be in the range of 0-15.');
    if (terrainIndex < 0 || terrainIndex >= 4) throw new Error('Terrain index must be in the range of 0-3.');
    if (value < 0 || value > 31) throw new Error('Terrain type must be in the range of 0-31.');
    this.data.terrainRegions[regionIndex].terrainTypes[terrainIndex] = value;
  }

  writeFile(): Uint8Array {
    // Create a copy of the original data
    const result = new Uint8Array(this.originalData.length);
    result.set(this.originalData);

    const offset = this.terrainOffset;
    const view = new DataView(result.buffer);

    for (let regionIndex = 0; regionIndex < 16; regionIndex++) {
      const region = this.data.terrainRegions[regionIndex];
      const regionOffset = offset + (regionIndex * 4);

      for (let terrainIndex = 0; terrainIndex < 4; terrainIndex++) {
        const terrainType = region.terrainTypes[terrainIndex];
        view.setUint8(regionOffset + terrainIndex, terrainType);
      }
    }

    return result;
  }
}
