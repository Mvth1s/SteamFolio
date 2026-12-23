import type { LibrarySortOption, SteamOwnedGame, SteamPlayer } from '@/types/steam'

/** Le libellé est la traduction `common.<statut>`. */
export type StatusKind = 'inGame' | 'online' | 'away' | 'offline'

export const STATUS_COLORS: Record<StatusKind, string> = {
  inGame: 'var(--accent)',
  online: 'var(--good)',
  away: 'var(--xp)',
  offline: 'var(--text-mute)',
}

export function getStatusKind({ personastate, gameid }: Pick<SteamPlayer, 'personastate' | 'gameid'>): StatusKind {
  if (gameid) return 'inGame'
  if (personastate === 0) return 'offline'
  if (personastate === 3 || personastate === 4) return 'away'
  return 'online'
}

export function formatUnixDate(timestamp: number, lang: string): string {
  return new Date(timestamp * 1000).toLocaleDateString(lang)
}

export function formatLastPlayed(timestamp: number, lang: string): string {
  const days = Math.max(0, Math.floor((Date.now() / 1000 - timestamp) / 86400))
  const [count, unit]: [number, Intl.RelativeTimeFormatUnit] =
    days < 7 ? [days, 'day']
    : days < 30 ? [Math.floor(days / 7), 'week']
    : days < 365 ? [Math.floor(days / 30), 'month']
    : [Math.floor(days / 365), 'year']
  return new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(-count, unit)
}

export function formatPlaytime(minutes: number): string {
  return `${(minutes / 60).toFixed(1)} h`
}

export function sortAndFilterGames(
  games: SteamOwnedGame[],
  search: string,
  sort: LibrarySortOption,
): SteamOwnedGame[] {
  const normalizedSearch = search.trim().toLowerCase()

  return [...games]
    .filter((game) => game.name.toLowerCase().includes(normalizedSearch))
    .sort((a, b) => {
      switch (sort) {
        case 'name-desc':
          return b.name.localeCompare(a.name)
        case 'playtime-asc':
          return a.playtime_forever - b.playtime_forever
        case 'playtime-desc':
          return b.playtime_forever - a.playtime_forever
        case 'recent':
          return (b.rtime_last_played ?? 0) - (a.rtime_last_played ?? 0)
        case 'name-asc':
        default:
          return a.name.localeCompare(b.name)
      }
    })
}

export function buildGameHeaderUrl(appId: number): string {
  return `https://cdn.akamai.steamstatic.com/steam/apps/${appId}/header.jpg`
}

export function buildGameIconUrl(appId: number, iconHash?: string): string {
  if (!iconHash) {
    return 'https://placehold.co/64x64?text=?'
  }

  return `https://media.steampowered.com/steamcommunity/public/images/apps/${appId}/${iconHash}.jpg`
}
