/**
 * Application Selector
 * 
 * Component for selecting and switching between applications.
 * Similar to ProjectSwitcher but for applications.
 */

import { t } from 'i18next'
import { ChevronsUpDown, Package, Plus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useState } from 'react'
import React from 'react'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Button } from '@/components/ui/button'
import { SidebarMenuButton } from '@/components/ui/sidebar-shadcn'
import { useApplicationContext } from '@/contexts/application-context'
import { authenticationSession } from '@/lib/authentication-session'
import { cn } from '@/lib/utils'

export function ApplicationSelector() {
  const { selectedApplication, setSelectedApplication, applications, isLoading } = useApplicationContext()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  // Debug logging
  React.useEffect(() => {
    console.log('[ApplicationSelector] Applications:', applications)
    console.log('[ApplicationSelector] Applications count:', applications.length)
    console.log('[ApplicationSelector] Is loading:', isLoading)
  }, [applications, isLoading])

  const handleSelect = (appId: string | null) => {
    setOpen(false) // Close the dropdown first
    console.log('[ApplicationSelector] handleSelect called with appId:', appId)
    console.log('[ApplicationSelector] Available applications:', applications)
    
    if (appId === null) {
      console.log('[ApplicationSelector] Setting selectedApplication to null')
      setSelectedApplication(null)
    } else {
      const app = applications.find(a => a.id === appId)
      console.log('[ApplicationSelector] Found app:', app)
      if (app) {
        console.log('[ApplicationSelector] Setting selectedApplication to:', app.name)
        setSelectedApplication(app)
      } else {
        console.warn('[ApplicationSelector] Application not found in list:', appId)
      }
    }
    // Don't refresh the page - let React handle the state update
    // navigate(0)
  }

  const handleCreateNew = (e?: React.MouseEvent) => {
    e?.preventDefault()
    e?.stopPropagation()
    const projectId = authenticationSession.getProjectId()
    if (projectId) {
      setOpen(false) // Close the dropdown
      const targetPath = authenticationSession.appendProjectRoutePrefix('/applications')
      // Use requestAnimationFrame to ensure dropdown closes before navigation
      requestAnimationFrame(() => {
        navigate(targetPath, { replace: false })
      })
    }
  }

  if (isLoading) {
    return (
      <div className="px-2 py-1.5 text-sm text-muted-foreground">
        {t('Loading applications...')}
      </div>
    )
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton
          className={cn(
            "w-full justify-between",
            !selectedApplication && "text-muted-foreground"
          )}
        >
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <Package className="h-4 w-4 shrink-0" />
            <span className="truncate">
              {selectedApplication ? selectedApplication.name : t('All Applications')}
            </span>
          </div>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-[300px] p-0" align="start">
        <Command>
          <CommandInput placeholder={t('Search applications...')} />
          <CommandList>
            <CommandEmpty>{t('No applications found.')}</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value="all"
                onSelect={() => handleSelect(null)}
                className={cn(
                  "cursor-pointer",
                  !selectedApplication && "bg-accent"
                )}
              >
                <Package className="mr-2 h-4 w-4" />
                <span>{t('All Applications')}</span>
              </CommandItem>
              {applications.map((app) => (
                <CommandItem
                  key={app.id}
                  value={app.id}
                  onSelect={() => handleSelect(app.id)}
                  className={cn(
                    "cursor-pointer",
                    selectedApplication?.id === app.id && "bg-accent"
                  )}
                >
                  <Package className="mr-2 h-4 w-4" />
                  <div className="flex flex-col flex-1 min-w-0">
                    <span className="truncate">{app.name}</span>
                    {app.description && (
                      <span className="text-xs text-muted-foreground truncate">
                        {app.description}
                      </span>
                    )}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
            <div className="border-t p-1">
              <Button
                variant="ghost"
                className="w-full justify-start"
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  handleCreateNew()
                }}
              >
                <Plus className="mr-2 h-4 w-4" />
                <span>{t('Create New Application')}</span>
              </Button>
            </div>
          </CommandList>
        </Command>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

