import * as https from 'https'
import { join } from 'path'
import { existsSync, readFileSync } from 'fs'

export interface UpdateCheckResult {
  updateAvailable: boolean
  currentVersion: string
  latestVersion: string
  releaseName: string
  releaseNotes: string
  releaseUrl: string
  downloadUrl: string | null
  publishedAt: string
  error?: string | null
}

export class UpdateManager {
  private repoOwner = 'Workezy'
  private repoName = 'Zapret-2-GUI'

  getCurrentVersion(): string {
    const candidates = [
      (process as any).resourcesPath ? join((process as any).resourcesPath, 'resources', 'app-info.json') : '',
      (process as any).resourcesPath ? join((process as any).resourcesPath, 'app-info.json') : '',
      join(process.cwd(), 'resources', 'app-info.json'),
      join(__dirname, '../../resources/app-info.json'),
      join(__dirname, 'app-info.json')
    ].filter(Boolean)

    for (const p of candidates) {
      if (existsSync(p)) {
        try {
          const info = JSON.parse(readFileSync(p, 'utf-8'))
          if (info.appVersion) return info.appVersion
        } catch {}
      }
    }

    return '1.0.0'
  }

  async checkForUpdates(): Promise<UpdateCheckResult> {
    const currentVersion = this.getCurrentVersion()

    return new Promise((resolve) => {
      const options = {
        hostname: 'api.github.com',
        path: `/repos/${this.repoOwner}/${this.repoName}/releases/latest`,
        method: 'GET',
        headers: {
          'User-Agent': 'Zapret-2-GUI-Desktop-App',
          'Accept': 'application/vnd.github.v3+json'
        },
        timeout: 10000
      }

      const req = https.request(options, (res) => {
        let rawData = ''

        res.on('data', (chunk) => {
          rawData += chunk
        })

        res.on('end', () => {
          if (res.statusCode === 200) {
            try {
              const release = JSON.parse(rawData)
              const latestTag = (release.tag_name || '').replace(/^v/, '').trim()
              const releaseName = release.name || `Релиз ${release.tag_name}`
              const releaseNotes = release.body || 'Нет описания релиза.'
              const releaseUrl = release.html_url || `https://github.com/${this.repoOwner}/${this.repoName}/releases`
              const publishedAt = release.published_at ? new Date(release.published_at).toLocaleDateString('ru-RU') : ''

              // Find .exe asset if uploaded
              let downloadUrl: string | null = null
              if (Array.isArray(release.assets)) {
                const exeAsset = release.assets.find((a: any) => a.name && a.name.endsWith('.exe'))
                if (exeAsset && exeAsset.browser_download_url) {
                  downloadUrl = exeAsset.browser_download_url
                }
              }

              const updateAvailable = this.isNewerVersion(latestTag, currentVersion)

              resolve({
                updateAvailable,
                currentVersion,
                latestVersion: latestTag || currentVersion,
                releaseName,
                releaseNotes,
                releaseUrl,
                downloadUrl: downloadUrl || releaseUrl,
                publishedAt,
                error: null
              })
            } catch (err: any) {
              resolve({
                updateAvailable: false,
                currentVersion,
                latestVersion: currentVersion,
                releaseName: '',
                releaseNotes: '',
                releaseUrl: '',
                downloadUrl: null,
                publishedAt: '',
                error: `Ошибка разбора ответа GitHub: ${err.message}`
              })
            }
          } else if (res.statusCode === 404) {
            resolve({
              updateAvailable: false,
              currentVersion,
              latestVersion: currentVersion,
              releaseName: '',
              releaseNotes: '',
              releaseUrl: `https://github.com/${this.repoOwner}/${this.repoName}/releases`,
              downloadUrl: null,
              publishedAt: '',
              error: null // No releases found on GitHub repo yet
            })
          } else {
            resolve({
              updateAvailable: false,
              currentVersion,
              latestVersion: currentVersion,
              releaseName: '',
              releaseNotes: '',
              releaseUrl: '',
              downloadUrl: null,
              publishedAt: '',
              error: `Ответ GitHub API: HTTP ${res.statusCode}`
            })
          }
        })
      })

      req.on('error', (e) => {
        resolve({
          updateAvailable: false,
          currentVersion,
          latestVersion: currentVersion,
          releaseName: '',
          releaseNotes: '',
          releaseUrl: '',
          downloadUrl: null,
          publishedAt: '',
          error: `Ошибка соединения: ${e.message}`
        })
      })

      req.on('timeout', () => {
        req.destroy()
        resolve({
          updateAvailable: false,
          currentVersion,
          latestVersion: currentVersion,
          releaseName: '',
          releaseNotes: '',
          releaseUrl: '',
          downloadUrl: null,
          publishedAt: '',
          error: 'Таймаут проверки обновлений'
        })
      })

      req.end()
    })
  }

  private isNewerVersion(latest: string, current: string): boolean {
    if (!latest) return false
    const lParts = latest.split('.').map(n => parseInt(n, 10) || 0)
    const cParts = current.split('.').map(n => parseInt(n, 10) || 0)

    for (let i = 0; i < Math.max(lParts.length, cParts.length); i++) {
      const l = lParts[i] || 0
      const c = cParts[i] || 0
      if (l > c) return true
      if (l < c) return false
    }
    return false
  }
}
