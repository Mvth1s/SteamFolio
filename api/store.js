const STORE_API_URL = 'https://store.steampowered.com/api/appdetails'

// shortcut: cache en mémoire, vidé au redémarrage et au-delà de 5000 jeux ; passer à une base si le trafic augmente.
const cache = new Map()
const DAY_MS = 24 * 60 * 60 * 1000

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Method Not Allowed' })
  }

  const { appids, filters, l } = req.query
  if (!appids) {
    return res.status(400).json({ error: 'Missing appids query parameter' })
  }

  // Build URL manually — URLSearchParams would encode commas to %2C but Steam
  // uses literal commas as separators in both appids and filters values.
  const rawAppids = Array.isArray(appids) ? appids[0] : appids
  const rawFilters = Array.isArray(filters) ? filters[0] : filters
  const rawL = Array.isArray(l) ? l[0] : l
  // Sans pays, Steam donne les prix de celui du serveur (en dollars).
  const parts = [`appids=${rawAppids}`, 'cc=FR']
  if (rawFilters) parts.push(`filters=${rawFilters}`)
  if (rawL) parts.push(`l=${rawL}`)
  const targetUrl = `${STORE_API_URL}?${parts.join('&')}`

  const cached = cache.get(targetUrl)
  if (cached && Date.now() - cached.at < DAY_MS) return res.status(200).json(cached.data)

  try {
    const response = await fetch(targetUrl)
    const data = await response.json()
    if (response.ok) {
      if (cache.size >= 5000) cache.clear()
      cache.set(targetUrl, { at: Date.now(), data })
      res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400')
    }
    return res.status(response.status).json(data)
  } catch (error) {
    console.error('Store API proxy error:', error)
    return res.status(502).json({ error: 'Failed to reach Steam Store API' })
  }
}
