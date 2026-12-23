import { describe, expect, it } from 'vitest'
import { formatLastPlayed, formatPlaytime, getStatusKind, sortAndFilterGames } from '@/utils/steamFormatters'

describe('steamFormatters', () => {
  it('formats playtime', () => {
    expect(formatPlaytime(90)).toBe('1.5 h')
  })

  it.each([
    [{ personastate: 0 }, 'offline'],
    [{ personastate: 1 }, 'online'],
    [{ personastate: 3 }, 'away'],
    [{ personastate: 1, gameid: '440' }, 'inGame'],
  ])('reads the status of %o', (player, kind) => {
    expect(getStatusKind(player)).toBe(kind)
  })

  it('says when a game was last played, in the language of the site', () => {
    const daysAgo = (days: number) => Date.now() / 1000 - days * 86400
    expect(formatLastPlayed(daysAgo(0), 'fr')).toBe('aujourd’hui')
    expect(formatLastPlayed(daysAgo(15), 'fr')).toBe('il y a 2 semaines')
    expect(formatLastPlayed(daysAgo(215), 'fr')).toBe('il y a 7 mois')
    expect(formatLastPlayed(daysAgo(215), 'en')).toBe('7 months ago')
    expect(formatLastPlayed(daysAgo(800), 'fr')).toBe('il y a 2 ans')
  })

  it('filters and sorts game library results', () => {
    const games = [
      { appid: 1, name: 'Portal 2', playtime_forever: 120, img_icon_url: '' },
      { appid: 2, name: 'Half-Life', playtime_forever: 30, img_icon_url: '' },
      { appid: 3, name: 'Counter-Strike', playtime_forever: 500, img_icon_url: '' },
    ]

    const result = sortAndFilterGames(games, 'life', 'playtime-asc')

    expect(result.map((game) => game.name)).toEqual(['Half-Life'])
  })
})
