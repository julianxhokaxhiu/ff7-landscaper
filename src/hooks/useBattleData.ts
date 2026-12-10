"use strict";

import { atom, useAtom } from 'jotai'
import { useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { BattleScene } from "./types";
import { useAppState } from './useAppState'
import { decodeJapaneseText } from '@/ff7/japanese-text'
import { GameLanguage } from '@/lib/ff7-data'

interface JapaneseSceneNames {
  enemies: number[][]
  attacks: [number, number[]][]
}

interface BattleDataState {
  battleScenes: BattleScene[]
  isLoading: boolean
  error: string | null
  loaded: boolean
  currentDataPath: string | null
  currentLanguage: GameLanguage | null
}

const battleDataStateAtom = atom<BattleDataState>({
  battleScenes: [],
  isLoading: false,
  error: null,
  loaded: false,
  currentDataPath: null,
  currentLanguage: null,
})

export function useBattleData() {
  const [state, setState] = useAtom(battleDataStateAtom)
  const { dataPath, language } = useAppState()

  const loadBattleScenes = async (path: string, selectedLanguage: GameLanguage) => {
    try {
      setState(prev => ({ ...prev, battleScenes: [], loaded: false, isLoading: true, error: null }))
      const scenes: BattleScene[] = await invoke("read_battle_scenes", { gameDirectory: path, language: selectedLanguage })
      if (selectedLanguage === "ja") {
        const names: JapaneseSceneNames[] = await invoke("read_japanese_scene_names", { gameDirectory: path })
        if (names.length !== scenes.length) throw new Error("Japanese battle scene count does not match parsed scenes")
        scenes.forEach((scene, index) => {
          const sceneNames = names[index]
          if (scene.enemies.length !== sceneNames.enemies.length || scene.attacks.length !== sceneNames.attacks.length) {
            throw new Error(`Japanese battle scene ${index} does not match its names`)
          }
          scene.enemies.forEach((enemy, i) => { enemy.name = decodeJapaneseText(Uint8Array.from([...sceneNames.enemies[i], 0xff])) })
          scene.attacks.forEach((attack, i) => {
            if (attack.id !== sceneNames.attacks[i][0]) throw new Error(`Japanese battle scene ${index} attack IDs do not match`)
            attack.name = decodeJapaneseText(Uint8Array.from([...sceneNames.attacks[i][1], 0xff]))
          })
        })
      }
      setState(prev => ({
        ...prev,
        battleScenes: scenes,
        isLoading: false,
        loaded: true,
        currentDataPath: path,
        currentLanguage: selectedLanguage,
        error: null
      }))
    } catch (err) {
      console.error("Failed to load battle scenes:", err)
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: err instanceof Error ? err.message : String(err),
        loaded: false,
        currentDataPath: path,
        currentLanguage: selectedLanguage
      }))
    }
  }

  useEffect(() => {
    if (!dataPath) {
      // Reset state if no dataPath
      setState(prev => ({
        ...prev,
        battleScenes: [],
        loaded: false,
        currentDataPath: null,
        currentLanguage: null,
        error: null
      }))
      return
    }

    // Only load if dataPath changed or we haven't loaded for this path
    if (state.isLoading) return
    if (dataPath !== state.currentDataPath || language !== state.currentLanguage || (!state.loaded && !state.error)) {
      loadBattleScenes(dataPath, language)
    }
  }, [dataPath, language, state.currentDataPath, state.currentLanguage, state.loaded, state.isLoading, state.error])

  const refetch = () => {
    if (dataPath) {
      loadBattleScenes(dataPath, language)
    }
  }

  return {
    battleScenes: state.battleScenes,
    isLoading: state.isLoading,
    error: state.error,
    loaded: state.loaded,
    refetch
  }
}

