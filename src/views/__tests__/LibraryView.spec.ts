import { flushPromises, mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import SearchPalette from '@/components/ui/SearchPalette.vue'
import router from '@/router'
import LibraryView from '../LibraryView.vue'

const games = ['Portal', 'Hades'].map((name, i) => ({ appid: i + 1, name, playtime_forever: 60, img_icon_url: '', rtime_last_played: i }))
vi.mock('@/services/steamApi', () => ({ getOwnedGames: async () => games, getStoreGenres: async () => [] }))

it('ouvre le jeu choisi dans la recherche, même deux fois de suite', async () => {
  await router.push('/library')
  const global = { plugins: [router], stubs: { teleport: true } }
  const library = mount(LibraryView, { global })
  const palette = mount(SearchPalette, { props: { open: true, games }, global })
  await flushPromises()
  const shown = () => library.findAll('.gname').map((el) => el.text())
  expect(shown()).toEqual(['Hades', 'Portal']) // joué le plus récemment d'abord

  const pickPortal = async () => {
    await palette.get('input').setValue('portal')
    await palette.get('.sf-palette-item').trigger('click')
    await flushPromises()
  }

  await pickPortal()
  expect(shown()).toEqual(['Portal'])

  await library.get('input').setValue('')
  expect(shown()).toHaveLength(2)
  await pickPortal()
  expect(shown()).toEqual(['Portal'])

  await router.push('/library')
  await flushPromises()
  expect(shown()).toHaveLength(2)
})
