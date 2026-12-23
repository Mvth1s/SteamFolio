<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import Sidebar from '@/components/layout/Sidebar.vue'
import Topbar from '@/components/layout/Topbar.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import BootLoader from '@/components/ui/BootLoader.vue'
import Particles from '@/components/ui/Particles.vue'
import PageTransition from '@/components/ui/PageTransition.vue'
import SearchPalette from '@/components/ui/SearchPalette.vue'
import BottomNav from '@/components/ui/BottomNav.vue'
import CookieBanner from '@/components/ui/CookieBanner.vue'
import { usePlayerSummary } from '@/composables/usePlayerSummary'
import { useTheme, SF_THEMES } from '@/composables/useTheme'
import { useSound } from '@/composables/useSound'
import { useI18n } from '@/composables/useI18n'
import { getOwnedGames } from '@/services/steamApi'
import type { SteamOwnedGame } from '@/types/steam'

const { player } = usePlayerSummary()
const { themeKey } = useTheme()
const { click } = useSound()
const { lang } = useI18n()
const route = useRoute()

const sidebarCollapsed = ref(false)

// ——— Boot loader ———
const booting = ref(!sessionStorage.getItem('sf-booted'))

function onBootDone() {
  booting.value = false
  sessionStorage.setItem('sf-booted', '1')
}

// ——— Favicon from Steam avatar ———
watch(player, (p) => {
  if (!p?.avatarfull) return
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]') ?? document.createElement('link')
  link.rel = 'icon'
  link.href = p.avatarfull
  if (!link.parentNode) document.head.appendChild(link)
}, { immediate: true })

// ——— Page transitions ———
const transKind = ref<'pixel' | 'fade' | 'glitch' | 'warp' | 'leaves' | 'tide' | null>(null)

watch(route, () => {
  const theme = SF_THEMES[themeKey.value]
  transKind.value = theme.pageTransition as typeof transKind.value
})

function onTransDone() {
  transKind.value = null
}

// ——— Search palette ———
const paletteOpen = ref(false)
const libraryGames = ref<SteamOwnedGame[]>([])

onMounted(async () => {
  try {
    libraryGames.value = await getOwnedGames()
  } catch { /* non-critical */ }
})

function openPalette() {
  paletteOpen.value = true
}

function onGlobalKey(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault()
    paletteOpen.value = true
    click()
    return
  }
  if (!paletteOpen.value && e.key === '/' && (e.target as HTMLElement).tagName !== 'INPUT') {
    e.preventDefault()
    paletteOpen.value = true
    click()
    return
  }
  checkKonami(e.key)
}

onMounted(() => window.addEventListener('keydown', onGlobalKey))
onUnmounted(() => window.removeEventListener('keydown', onGlobalKey))

// ——— Konami easter egg ———
const KONAMI = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a']
const konamiSeq = ref<string[]>([])
const konamiActive = ref(false)
const showCoins = ref(false)
const konamiCoins = ref<{ left: string; delay: string; dur: string }[]>([])

function checkKonami(key: string) {
  konamiSeq.value = [...konamiSeq.value, key].slice(-KONAMI.length)
  if (konamiSeq.value.join(',') === KONAMI.join(',')) {
    triggerKonami()
  }
}

function triggerKonami() {
  konamiActive.value = true
  showCoins.value = true
  konamiCoins.value = Array.from({ length: 40 }, () => ({
    left: `${Math.random() * 100}%`,
    delay: `${(Math.random() * 0.6).toFixed(2)}s`,
    dur: `${(0.8 + Math.random() * 0.6).toFixed(2)}s`,
  }))
  setTimeout(() => { showCoins.value = false }, 3000)
  setTimeout(() => { konamiActive.value = false }, 4000)
  konamiSeq.value = []
}

</script>

<template>
  <div>
    <!-- Ambient particles (fixed, behind everything) -->
    <Particles />

    <!-- Boot loader (once per session) -->
    <BootLoader v-if="booting" @done="onBootDone" />

    <!-- Page transition overlay -->
    <PageTransition
      v-if="transKind"
      :kind="transKind"
      @done="onTransDone"
    />

    <!-- Search palette -->
    <SearchPalette
      :open="paletteOpen"
      :games="libraryGames"
      @close="paletteOpen = false"
    />

    <!-- Konami coin rain -->
    <Teleport to="body">
      <div v-if="showCoins" class="sf-coin-rain">
        <div
          v-for="(coin, i) in konamiCoins"
          :key="i"
          class="sf-coin"
          :style="`left:${coin.left};animation-delay:${coin.delay};animation-duration:${coin.dur}`"
        />
      </div>
      <div v-if="konamiActive" class="sf-konami-toast">
        ↑↑↓↓←→←→BA · ACHIEVEMENT UNLOCKED
      </div>
    </Teleport>

    <!-- Main app shell -->
    <div class="app" :class="{ collapsed: sidebarCollapsed }">
      <Sidebar :collapsed="sidebarCollapsed" @toggle="sidebarCollapsed = !sidebarCollapsed" />
      <main class="main">
        <Topbar @search="openPalette" />
        <div class="page">
          <!-- Changer de langue recharge la page : une partie des textes vient de Steam -->
          <RouterView :key="lang" />
          <AppFooter />
        </div>
      </main>
    </div>

    <!-- Mobile bottom nav -->
    <BottomNav />

    <!-- Analytics consent -->
    <CookieBanner v-if="!booting" />
  </div>
</template>
