import { Button } from "@/components/ui/button"
import { CircleHelp, FolderOpen, Save } from "lucide-react"
import { TabsList, TabsTrigger } from "@/components/ui/tabs"

import { useStatusBar } from "@/hooks/useStatusBar"
import { useAppState } from "@/hooks/useAppState"
import { useMessagesState } from "@/hooks/useMessagesState"
import { open } from "@tauri-apps/plugin-dialog"
import { GameLanguage, validateFF7Directory } from "@/lib/ff7-data"
import { AlertDialog } from "@/components/ui/AlertDialog"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { useEffect, useRef, useState } from "react"
import { useLgpState } from "@/hooks/useLgpState"
import { useMaps } from "@/hooks/useMaps"

import { useScriptsState } from "@/hooks/useScriptState"
import { useLocationsState } from "@/hooks/useLocationsState"
import { useKeyboardShortcuts, getShortcutDisplay } from "@/hooks/useKeyboardShortcuts"
import { useEncountersState } from "@/hooks/useEncountersState"
import { useTextureAtlas } from "@/hooks/useTextureAtlas"
import { Window } from "@tauri-apps/api/window"
import { Webview } from "@tauri-apps/api/webview"


export function Navbar() {
  const { setMessage } = useStatusBar()
  const { alert, showAlert, hideAlert, setDataPath, setLoading, unsavedChanges, currentTab, loading, markUnsavedChanges } = useAppState()
  const { saveMessages, loadMessages } = useMessagesState()
  const { saveMap, loadMap, mapType } = useMaps()
  const { saveScripts, loadScripts } = useScriptsState()
  const { saveLocations, loadLocations } = useLocationsState()
  const { saveEncounters, loadEncounters, loadExeFile, saveExeFile } = useEncountersState()
  const { loadLgp, opened, openedTime } = useLgpState()
  const { resetTextureAtlas } = useTextureAtlas()
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false)
  const [pendingDirectory, setPendingDirectory] = useState<{ path: string; languages: GameLanguage[] } | null>(null)
  const [languageDialogOpen, setLanguageDialogOpen] = useState(false)
  const [dataReady, setDataReady] = useState(false)

  const helpWindowRef = useRef<Window | null>(null)
  const helpWebviewRef = useRef<Webview | null>(null)
  const helpResizeUnlisten = useRef<(() => void) | null>(null)

  const clearFocus = () => {
    document.activeElement instanceof HTMLElement && document.activeElement.blur()
  }

  const handleOpenDirectory = async () => {
    try {
      if (loading) return
      clearFocus()

      const selected = await open({
        directory: true,
        multiple: false,
        title: "Select FF7 Game Directory",
      })

      if (selected) {
        const validation = await validateFF7Directory(selected as string)
        console.debug("[Navbar] Validating FF7 directory:", validation)
        if (validation.valid === true) {
          const selection = { path: selected as string, languages: validation.languages }
          if (unsavedChanges) {
            setPendingDirectory(selection)
            setConfirmDialogOpen(true)
          } else {
            await selectLanguage(selection)
          }
        } else {
          showAlert("Invalid Directory", validation.error)
        }
      }
    } catch (error) {
      showAlert("Error", "Failed to open directory: " + (error as Error).message)
      console.error(error)
    }
  }

  const selectLanguage = async (selection: { path: string; languages: GameLanguage[] }) => {
    if (selection.languages.length === 1) {
      await proceedWithDirectory(selection.path, selection.languages[0])
    } else {
      setPendingDirectory(selection)
      setLanguageDialogOpen(true)
    }
  }

  const proceedWithDirectory = async (directory: string, language: GameLanguage) => {
    setDataReady(false)
    setDataPath(directory, language)
    setLoading(true)
    resetTextureAtlas()
    setMessage(`Loading ${language === "en" ? "world_us.lgp" : "world_ja.lgp"}...`)
    try {
      await loadLgp(directory, language)
    } catch (error) {
      setLoading(false)
      showAlert("Error", "Failed to load world archive: " + (error as Error).message)
    }
  }

  const handleConfirmOpenDirectory = async () => {
    if (pendingDirectory) {
      const selection = pendingDirectory
      setPendingDirectory(null)
      setConfirmDialogOpen(false)
      await selectLanguage(selection)
      return
    }
    setConfirmDialogOpen(false)
  }

  const handleCancelOpenDirectory = () => {
    setPendingDirectory(null)
    setConfirmDialogOpen(false)
  }

  useEffect(() => {
    const loadData = async () => {
      if (!opened) return

      try {
        setMessage("Loading messages...")
        await loadMessages()

        setMessage("Loading encounters...")
        await loadEncounters()
        await loadExeFile()

        setMessage("Loading locations...")
        await loadLocations()

        setMessage("Loading map...")
        await loadMap(mapType)

        setMessage("Loading scripts...")
        const scripts = await loadScripts("WM0")
        if (!scripts) throw new Error("Failed to load world scripts")

        setDataReady(true)
        setMessage("Game data loaded successfully!")
      } catch (error) {
        showAlert("Error", "Failed to load game data: " + (error as Error).message)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [opened, openedTime])

  const cleanupHelpWindow = () => {
    helpResizeUnlisten.current?.()
    helpResizeUnlisten.current = null
    helpWebviewRef.current = null
    helpWindowRef.current = null
  }

  const handleOpenHelp = async () => {
    try {
      clearFocus()

      if (helpWindowRef.current) {
        try {
          await helpWindowRef.current.setFocus()
        } catch (error) {
          console.warn("[Navbar] Failed to focus help window", error)
        }
        await syncHelpTab(currentTab)
        return
      }

      console.log("[Navbar] Opening help window")

      const helpWindow = new Window("landscaper-help", {
        parent: Window.getCurrent(),
        title: "Landscaper Help",
        theme: "dark",
        resizable: true,
        visible: false,
        center: true,
        width: 1100,
        height: 850,
        backgroundColor: "#0d0f12",
      })

      helpWindowRef.current = helpWindow

      helpWindow.once("tauri://created", async () => {
        console.log("[help] window created")
        try {
          const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:1420"
          const helpUrl = `${origin}/help.html`
          console.log("[help] computed URL:", helpUrl)

          const webview = new Webview(helpWindow, "landscaper-help", {
            url: helpUrl,
            x: 0,
            y: 0,
            width: 1100,
            height: 850,
            focus: true,
            backgroundColor: "#0d0f12",
          })

          console.log("[help] webview created")
          helpWebviewRef.current = webview

          const resize = async () => {
            try {
              const size = await helpWindow.innerSize()
              await webview.setSize(size)
            } catch (sizeError) {
              console.error("[Navbar] Failed to resize help window", sizeError)
            }
          }

          webview.once("tauri://created", async () => {
            console.log("[help] webview ready")
            await resize()
            try {
              const anyWebview = webview as unknown as { openDevtools?: () => Promise<void> }
              if (anyWebview.openDevtools) {
                await anyWebview.openDevtools()
              } else {
                console.warn("[help] devtools not available on this platform/version")
              }
            } catch (devtoolsError) {
              console.warn("[help] devtools failed to open (permission?)", devtoolsError)
            }
            await helpWindow.show()
            await helpWindow.setFocus()
            await syncHelpTab(currentTab)
            setTimeout(() => {
              // Retry once after the help webview has likely mounted its listener
              syncHelpTab(currentTab)
            }, 150)
            helpResizeUnlisten.current = await helpWindow.listen("tauri://resize", resize)
          })

          webview.once("tauri://error", (e: any) => {
            console.error("[help] webview error", e)
          })

          await helpWindow.onCloseRequested(() => {
            cleanupHelpWindow()
          })
        } catch (initError) {
          console.error("[Navbar] Failed to initialize help webview", initError)
          cleanupHelpWindow()
        }
      })
    } catch (error) {
      console.error("[Navbar] Failed to open help", error)
      cleanupHelpWindow()
    }
  }


  const syncHelpTab = async (tab: string) => {
    if (!helpWebviewRef.current) return
    try {
      await helpWebviewRef.current.emit("landscaper-help:set-tab", { tab })
    } catch (error) {
      console.error("[Navbar] Failed to sync help tab", error)
    }
  }

  useEffect(() => {
    if (!helpWebviewRef.current) return
    syncHelpTab(currentTab)
  }, [currentTab])

  // Centralized map loading on mapType changes (and initial)
  const handleSave = async () => {
    try {
      if (!dataReady || loading) {
        setMessage("Game data is not ready to save", true)
        return
      }
      clearFocus()
      await saveMessages()
      await saveMap()
      await saveScripts()
      await saveLocations()
      await saveEncounters()
      await saveExeFile()
      setMessage("Game data saved successfully!")
    } catch (error) {
      markUnsavedChanges()
      showAlert("Error", (error as Error).message)
    }
  }

  // Set up keyboard shortcuts
  const shortcuts = [
    {
      key: "o",
      ctrlOrCmd: true,
      action: handleOpenDirectory,
      description: "Open FF7 game directory",
    },
    {
      key: "s",
      ctrlOrCmd: true,
      action: handleSave,
      description: "Save changes",
    },
  ]

  useKeyboardShortcuts(shortcuts)
  useEffect(() => {
    return () => {
      if (helpWindowRef.current) {
        helpWindowRef.current.close()
      }
      cleanupHelpWindow()
    }
  }, [])


  return (
    <>
      <nav className="flex items-center gap-2 p-1 bg-zinc-900 border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <TooltipProvider delayDuration={100}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="sm" className="px-2" onClick={handleOpenDirectory} disabled={loading}>
                  <FolderOpen className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Open FF7 game directory ({getShortcutDisplay({ key: "o", ctrlOrCmd: true, action: () => {} })})</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider delayDuration={100} disableHoverableContent={true}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="px-2 disabled:opacity-50"
                  onClick={handleSave}
                  disabled={!opened || loading || !dataReady}
                >
                  <Save className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Save changes ({getShortcutDisplay({ key: "s", ctrlOrCmd: true, action: () => {} })})</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        <div className="w-px h-6 bg-zinc-800" />
        <TabsList className="bg-transparent border-0">
          <TabsTrigger value="messages" disabled={!opened || loading || !dataReady}>
            Messages
          </TabsTrigger>
          <TabsTrigger value="map" disabled={!opened || loading || !dataReady}>
            Map
          </TabsTrigger>
          <TabsTrigger value="textures" disabled={!opened || loading || !dataReady}>
            Textures
          </TabsTrigger>
          <TabsTrigger value="locations" disabled={!opened || loading || !dataReady}>
            Locations
          </TabsTrigger>
          <TabsTrigger value="encounters" disabled={!opened || loading || !dataReady}>
            Encounters
          </TabsTrigger>
          <TabsTrigger value="scripts" disabled={!opened || loading || !dataReady}>
            Scripts
          </TabsTrigger>
        </TabsList>
        <div className="ml-auto flex items-center">
          <TooltipProvider delayDuration={100}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="px-2"
                  onClick={handleOpenHelp}>
                  <CircleHelp className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Open Help window</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </nav>

      <AlertDialog open={alert.show} onClose={hideAlert} title={alert.title} description={alert.message} />

      <Dialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Unsaved Changes</DialogTitle>
            <DialogDescription>
              You will lose unsaved changes. Do you want to continue opening a new directory?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={handleCancelOpenDirectory}>
              Cancel
            </Button>
            <Button onClick={handleConfirmOpenDirectory}>
              Continue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={languageDialogOpen} onOpenChange={(open) => {
        setLanguageDialogOpen(open)
        if (!open) setPendingDirectory(null)
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Select Game Language</DialogTitle>
            <DialogDescription>Choose which game files to open and edit.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            {(["en", "ja"] as const).map(language => (
              <Button key={language} onClick={async () => {
                if (!pendingDirectory) return
                const directory = pendingDirectory.path
                setLanguageDialogOpen(false)
                setPendingDirectory(null)
                await proceedWithDirectory(directory, language)
              }}>
                {language === "en" ? "English" : "Japanese"}
              </Button>
            ))}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}


