<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { getFriends, getFriendsSummary } from '@/services/steamApi'
import type { SteamPlayer } from '@/types/steam'
import { getStatusKind, STATUS_COLORS } from '@/utils/steamFormatters'
import { useI18n } from '@/composables/useI18n'
import { useSound } from '@/composables/useSound'
import { usePlayerSummary } from '@/composables/usePlayerSummary'

const { t } = useI18n()
const { click } = useSound()
const { player } = usePlayerSummary()

const friends = ref<SteamPlayer[]>([])
const loading = ref(true)
const error = ref('')
const filter = ref<'all' | 'online' | 'offline'>('all')

const sorted = computed(() => [...friends.value].sort((a, b) => {
  const order = { inGame: 0, online: 1, away: 2, offline: 3 }
  return order[getStatusKind(a)] - order[getStatusKind(b)]
}))

const visible = computed(() => {
  if (filter.value === 'all') return sorted.value
  if (filter.value === 'online') return sorted.value.filter(f => getStatusKind(f) !== 'offline')
  return sorted.value.filter(f => getStatusKind(f) === 'offline')
})

const onlineCount = computed(() => friends.value.filter(f => getStatusKind(f) !== 'offline').length)
const offlineCount = computed(() => friends.value.filter(f => getStatusKind(f) === 'offline').length)

onMounted(async () => {
  try {
    const friendList = await getFriends()
    friends.value = await getFriendsSummary(friendList.map(f => f.steamid))
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Unable to load friends list.'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div>
    <div class="section-h">
      <h1>{{ t('nav.friends').toUpperCase() }}</h1>
      <span class="meta" v-if="!loading">
        {{ friends.length }} {{ t('friends.total') }}
        · {{ onlineCount }} {{ t('common.online').toLowerCase() }}
      </span>
    </div>

    <div class="toolbar">
      <button
        v-for="[key, label] in ([
          ['all',     `${t('friends.all')} · ${friends.length}`],
          ['online',  `${t('friends.online')} · ${onlineCount}`],
          ['offline', `${t('friends.offline')} · ${offlineCount}`],
        ] as [string, string][])"
        :key="key"
        class="chip"
        :class="{ active: filter === key }"
        @click="filter = key as typeof filter; click()"
      >{{ label }}</button>
      <div style="flex:1" />
      <a
        v-if="player"
        class="chip"
        :href="`steam://friends/add/${player.steamid}`"
        style="color:var(--accent);border-color:var(--accent-dim);text-decoration:none"
        @click="click()"
      >{{ t('friends.addFriend') }}</a>
    </div>

    <p v-if="loading" style="color:var(--text-mute);padding:40px;text-align:center;font-family:var(--pixel);font-size:10px;">
      {{ t('friends.loading') }}
    </p>
    <p v-else-if="error" style="color:var(--bad);padding:20px;">{{ error }}</p>

    <div v-else-if="visible.length === 0" class="pcard" style="padding:40px;text-align:center;color:var(--text-mute)">
      {{ t('friends.noFilter') }}
    </div>

    <div v-else class="grid friends">
      <div
        v-for="friend in visible"
        :key="friend.steamid"
        class="pcard friend-card"
      >
        <div style="position:relative;flex-shrink:0">
          <img
            :src="friend.avatarfull"
            :alt="friend.personaname"
            width="184" height="184"
            loading="lazy" decoding="async"
            class="avatar"
            style="width:56px;height:56px;border:1px solid var(--line-soft)"
          />
          <span
            class="dot"
            style="position:absolute;right:-2px;bottom:-2px"
            :style="{ color: STATUS_COLORS[getStatusKind(friend)] }"
          />
        </div>
        <div style="min-width:0">
          <div class="fname">{{ friend.personaname }}</div>
          <div class="fstat" :style="{ color: STATUS_COLORS[getStatusKind(friend)] }">
            <span class="dot" />
            <span>{{ t(`common.${getStatusKind(friend)}`) }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
