import { expect, it, vi } from 'vitest'
import router from '@/router'

vi.mock('@/views/DashboardView.vue', () => ({ default: { template: '<i />' } }))
vi.mock('@/views/FriendsView.vue', () => {
  throw new Error('Failed to fetch dynamically imported module')
})

it("recharge la page demandée quand son fichier n'existe plus, sans boucler", async () => {
  const reloads: string[] = []
  const { protocol, host, pathname, search, hash } = window.location
  const assign = (url: string) => reloads.push(url)
  vi.stubGlobal('location', { protocol, host, pathname, search, hash, assign })

  // Au premier affichage, recharger ne changerait rien et bouclerait.
  await router.push('/friends').catch(() => {})
  const onFirstLoad = [...reloads]
  await router.push('/dashboard')
  await router.push('/friends').catch(() => {})
  vi.unstubAllGlobals()

  expect(onFirstLoad).toEqual([])
  expect(reloads).toEqual(['/friends'])
})
