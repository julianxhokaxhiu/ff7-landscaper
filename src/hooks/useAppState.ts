import { atom, useAtom } from 'jotai'
import { useCallback, useEffect } from 'react'
import { invoke } from "@tauri-apps/api/core";
import { GameLanguage } from '@/lib/ff7-data'

interface AppState {
  dataPath: string | null
  language: GameLanguage
  opened: boolean
  openedTime: number
  connected: boolean
  liveGameSupported: boolean | null
  loading: boolean
  loadingStep: string
  currentTab: string
  alert: {
    show: boolean
    title: string
    message: string
  }
  unsavedChanges: boolean
}

const appStateAtom = atom<AppState>({
  dataPath: null,
  language: 'en',
  opened: false,
  openedTime: 0,
  connected: false,
  liveGameSupported: null,
  loading: false,
  loadingStep: '',
  currentTab: 'messages',
  alert: {
    show: false,
    title: '',
    message: ''
  },
  unsavedChanges: false
})

export function useAppState() {
  const [state, setState] = useAtom(appStateAtom)

  const setDataPath = (path: string, language: GameLanguage) => {
    setState(prev => ({
      ...prev,
      dataPath: path,
      language,
      opened: true,
      openedTime: Date.now(),
      unsavedChanges: false
    }))
  }

  const setLoading = (loading: boolean) => {
    setState(prev => ({ ...prev, loading, loadingStep: loading ? prev.loadingStep : '' }))
  }

  const setCurrentTab = (tab: string) => {
    setState(prev => ({ ...prev, currentTab: tab }))
  }

  const setLoadingStep = (step: string) => {
    setState(prev => ({ ...prev, loading: true, loadingStep: step }))
  }

  const showAlert = (title: string, message: string) => {
    setState(prev => ({
      ...prev,
      alert: {
        show: true,
        title,
        message
      }
    }))
  }

  const hideAlert = () => {
    setState(prev => ({
      ...prev,
      alert: {
        show: false,
        title: '',
        message: ''
      }
    }))
  }

  const markUnsavedChanges = useCallback(() => {
    setState(prev => (prev.unsavedChanges ? prev : { ...prev, unsavedChanges: true }))
  }, [setState])

  const clearUnsavedChanges = useCallback(() => {
    setState(prev => (prev.unsavedChanges ? { ...prev, unsavedChanges: false } : prev))
  }, [setState])

  const checkConnection = async () => {
    try {
      const isRunning = await invoke<boolean>('is_ff7_running')
      setState(prev => ({ ...prev, connected: isRunning }))
    } catch (error) {
      console.error('Failed to check FF7 connection:', error)
      setState(prev => ({ ...prev, connected: false }))
    }
  }

  useEffect(() => {
    if (state.liveGameSupported !== null) return
    invoke<boolean>('is_live_game_supported')
      .then(supported => setState(prev => ({ ...prev, liveGameSupported: supported })))
      .catch(error => console.error('Failed to check live game support:', error))
  }, [])

  useEffect(() => {
    if (!state.liveGameSupported) return
    checkConnection()
    const interval = setInterval(checkConnection, 2000)
    return () => clearInterval(interval)
  }, [state.liveGameSupported])

  return {
    ...state,
    setDataPath,
    setLoading,
    setLoadingStep,
    setCurrentTab,
    showAlert,
    hideAlert,
    markUnsavedChanges,
    clearUnsavedChanges
  }
}