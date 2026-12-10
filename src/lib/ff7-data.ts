import { exists } from "@tauri-apps/plugin-fs"

export type GameLanguage = "en" | "ja"

export function worldArchivePath(path: string, language: GameLanguage): string {
  return `${path}/data/wm/world_${language === "en" ? "us" : "ja"}.lgp`
}

export async function validateFF7Directory(path: string): Promise<
  { valid: true; languages: GameLanguage[] } | { valid: false; error: string }
> {
  try {
    const wmMapPath = `${path}/data/wm/WM0.MAP`

    const [hasEnglish, hasJapanese, hasWmMap] = await Promise.all([
      exists(worldArchivePath(path, "en")),
      exists(worldArchivePath(path, "ja")),
      exists(wmMapPath)
    ])

    if ((!hasEnglish && !hasJapanese) || !hasWmMap) {
      return {
        valid: false,
        error: "Selected directory does not contain required FF7 world map files. Please select a valid FF7 game directory."
      }
    }

    const languages: GameLanguage[] = []
    if (hasEnglish) languages.push("en")
    if (hasJapanese) languages.push("ja")
    return { valid: true, languages }
  } catch (error) {
    return {
      valid: false,
      error: "Failed to validate FF7 directory: " + (error as Error).message
    }
  }
}
