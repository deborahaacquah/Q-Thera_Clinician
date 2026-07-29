import { app, Menu, type BrowserWindow, type MenuItemConstructorOptions } from 'electron'

// Application menu with keyboard shortcuts. Renderer routes react to the
// 'menu:navigate' / 'menu:action' messages pushed over the (read-only) channel.
export function buildAppMenu(win: BrowserWindow): void {
  const send = (channel: string, payload?: unknown) => win.webContents.send(channel, payload)

  const template: MenuItemConstructorOptions[] = [
    {
      label: 'Q-Thera',
      submenu: [
        { label: 'About Q-Thera Clinician', enabled: false },
        { type: 'separator' },
        {
          label: 'Settings',
          accelerator: 'CmdOrCtrl+,',
          click: () => send('menu:navigate', '/settings')
        },
        { type: 'separator' },
        { role: 'quit' }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' }
      ]
    },
    {
      label: 'Go',
      submenu: [
        { label: 'Global search', accelerator: 'CmdOrCtrl+K', click: () => send('menu:action', 'search') },
        { type: 'separator' },
        { label: 'Overview', accelerator: 'CmdOrCtrl+1', click: () => send('menu:navigate', '/overview') },
        { label: 'Review Queue', accelerator: 'CmdOrCtrl+2', click: () => send('menu:navigate', '/review-queue') },
        { label: 'Patients', accelerator: 'CmdOrCtrl+3', click: () => send('menu:navigate', '/patients') },
        { label: 'Sessions', accelerator: 'CmdOrCtrl+4', click: () => send('menu:navigate', '/sessions') },
        { type: 'separator' },
        { label: 'New (context)', accelerator: 'CmdOrCtrl+N', click: () => send('menu:action', 'new') },
        { label: 'Refresh data', accelerator: 'CmdOrCtrl+Shift+R', click: () => send('menu:action', 'refresh') }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    }
  ]

  if (process.platform === 'darwin') {
    template.unshift({ role: 'appMenu' })
  }
  void app
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}
