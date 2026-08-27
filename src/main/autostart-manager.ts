import { exec } from 'child_process'
import { app } from 'electron'

const TASK_NAME = 'Zapret2GUI_Autostart'

export class AutostartManager {
  static async isEnabled(): Promise<boolean> {
    if (process.platform !== 'win32') return false

    return new Promise((resolve) => {
      exec(`schtasks /query /tn "${TASK_NAME}"`, (err) => {
        // If error is null, task exists in Task Scheduler
        resolve(!err)
      })
    })
  }

  static async setEnabled(enabled: boolean): Promise<boolean> {
    if (process.platform !== 'win32') return false

    if (enabled) {
      const exePath = process.execPath
      const command = `schtasks /create /tn "${TASK_NAME}" /tr "\\"${exePath}\\"" /sc onlogon /rl highest /f`

      return new Promise((resolve) => {
        exec(command, (err) => {
          if (err) {
            console.error('Error creating autostart task:', err)
            resolve(false)
          } else {
            resolve(true)
          }
        })
      })
    } else {
      return new Promise((resolve) => {
        exec(`schtasks /delete /tn "${TASK_NAME}" /f`, (err) => {
          // Task deleted or didn't exist
          resolve(true)
        })
      })
    }
  }
}
