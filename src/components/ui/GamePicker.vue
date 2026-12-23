<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import PixelIcon from '@/components/shared/PixelIcon.vue'
import { useI18n } from '@/composables/useI18n'
import { useSound } from '@/composables/useSound'
import type { SteamOwnedGame } from '@/types/steam'
import { buildGameHeaderUrl, sortAndFilterGames } from '@/utils/steamFormatters'

const props = defineProps<{ games: SteamOwnedGame[] }>()
const selectedId = defineModel<number | null>({ required: true })
defineOptions({ name: 'GamePicker' })

const { t } = useI18n()
const { click } = useSound()

const open = ref(false)
const q = ref('')
const sel = ref(0)
const root = useTemplateRef('root')
const trigger = useTemplateRef('trigger')
const inputEl = useTemplateRef('inputEl')

const current = computed(() => props.games.find(g => g.appid === selectedId.value))
const results = computed(() => sortAndFilterGames(props.games, q.value, 'name-asc'))
const highlighted = computed(() => results.value[sel.value])

function highlight(index: number) {
  sel.value = Math.max(0, Math.min(results.value.length - 1, index))
  // `?.` : jsdom ne connaît pas scrollIntoView
  nextTick(() => root.value?.querySelector('.on')?.scrollIntoView?.({ block: 'nearest' }))
}

async function toggle() {
  click()
  if (open.value) return close()
  q.value = ''
  open.value = true
  highlight(results.value.findIndex(g => g.appid === selectedId.value))
  await nextTick()
  inputEl.value?.focus()
}

function close() {
  open.value = false
  trigger.value?.focus()
}

function pick(game: SteamOwnedGame | undefined) {
  if (!game) return
  click()
  selectedId.value = game.appid
  close()
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'ArrowDown') { e.preventDefault(); highlight(sel.value + 1) }
  else if (e.key === 'ArrowUp') { e.preventDefault(); highlight(sel.value - 1) }
  else if (e.key === 'Enter') { e.preventDefault(); pick(highlighted.value) }
  else if (e.key === 'Escape') { e.preventDefault(); close() }
}

function onFocusOut(e: FocusEvent) {
  if (!root.value?.contains(e.relatedTarget as Node | null)) open.value = false
}
</script>

<template>
  <!-- mousedown.prevent : le champ garde le focus, sinon la liste se ferme avant le clic (Safari) -->
  <div ref="root" class="game-picker" @focusout="onFocusOut">
    <button
      ref="trigger"
      type="button"
      class="field"
      aria-haspopup="listbox"
      :aria-expanded="open"
      @mousedown.prevent
      @click="toggle"
    >
      <PixelIcon kind="library" :size="14" color="var(--text-mute)" />
      <span class="game-picker-name">{{ current?.name ?? t('ach.chooseGame') }}</span>
      <span class="muted" aria-hidden="true">▾</span>
    </button>

    <div v-if="open" class="sf-palette" tabindex="-1" @keydown="onKey">
      <div class="sf-palette-h">
        <PixelIcon kind="search" :size="14" color="var(--accent)" />
        <input
          ref="inputEl"
          v-model="q"
          role="combobox"
          aria-expanded="true"
          aria-controls="game-picker-list"
          :aria-activedescendant="highlighted && `game-${highlighted.appid}`"
          :aria-label="t('ach.chooseGame')"
          :placeholder="t('lib.placeholder')"
          @input="highlight(0)"
        />
      </div>
      <div id="game-picker-list" class="sf-palette-list" role="listbox" :aria-label="t('ach.chooseGame')" @mousedown.prevent>
        <div
          v-for="(game, i) in results"
          :id="`game-${game.appid}`"
          :key="game.appid"
          class="sf-palette-item"
          :class="{ on: i === sel }"
          role="option"
          :aria-selected="game.appid === selectedId"
          @mouseenter="sel = i"
          @click="pick(game)"
        >
          <img :src="buildGameHeaderUrl(game.appid)" alt="" loading="lazy" @error="($event.target as HTMLImageElement).style.visibility = 'hidden'" />
          <span class="sf-pi-name">{{ game.name }}</span>
          <PixelIcon v-if="game.appid === selectedId" kind="star" :size="12" color="var(--accent)" />
        </div>
      </div>
      <p v-if="results.length === 0" class="game-picker-empty">{{ t('common.noResults') }}</p>
    </div>
  </div>
</template>
