import { afterEach, describe, expect, it, vi } from 'vitest'
import handler from '../store.js'

function createMockRes() {
  return {
    headers: {},
    statusCode: 200,
    setHeader(name, value) {
      this.headers[name] = value
    },
    status(code) {
      this.statusCode = code
      return this
    },
    json(payload) {
      this.body = payload
      return this
    },
  }
}

async function get(appids) {
  const res = createMockRes()
  await handler({ method: 'GET', query: { appids, filters: 'genres' } }, res)
  return res
}

describe('steam store proxy', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('asks Steam only once for the same game', async () => {
    const fetchMock = vi.fn(async () => Response.json({ 10: { success: true } }))
    vi.stubGlobal('fetch', fetchMock)

    await get('10')
    const second = await get('10')

    expect(second.body).toEqual({ 10: { success: true } })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('asks for prices in euros', async () => {
    const fetchMock = vi.fn(async () => Response.json({}))
    vi.stubGlobal('fetch', fetchMock)

    await get('30')

    expect(fetchMock.mock.calls[0][0]).toContain('cc=FR')
  })

  it('does not keep an error response', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json(null, { status: 429 }))
      .mockResolvedValueOnce(Response.json({ 20: { success: true } }))
    vi.stubGlobal('fetch', fetchMock)

    const first = await get('20')
    const second = await get('20')

    expect(first.statusCode).toBe(429)
    expect(first.headers['Cache-Control']).toBeUndefined()
    expect(second.body).toEqual({ 20: { success: true } })
  })
})
