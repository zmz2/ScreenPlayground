<template>
  <div class="monkey">
    <v-dialog v-model="showAd" max-width="420" persistent>
      <v-card class="position-relative pa-4">
        <v-card-item class="pe-12">
          <v-card-title class="text-wrap">{{ currentAd.title }}</v-card-title>
          <v-card-subtitle>{{ currentAd.subtitle }}</v-card-subtitle>
        </v-card-item>
        <v-card-text class="text-body-2">
          {{ currentAd.message }}
        </v-card-text>
        <v-card-actions class="justify-end">
          <v-btn color="primary" @click="dismissAd">
            {{ currentAd.actionLabel }}
          </v-btn>
        </v-card-actions>
        <v-btn
          class="monkey-close"
          color="secondary"
          :style="closeButtonStyle"
          variant="flat"
          @click="dismissAd"
        >
          关闭
        </v-btn>
      </v-card>
    </v-dialog>

    <v-snackbar
      v-model="showNetworkIssue"
      class="text-body-2"
      color="warning"
      location="bottom"
      timeout="-1"
    >
      {{ networkMessage }}
      <template #actions>
        <v-btn color="black" variant="text" @click="dismissNetworkIssue">
          好的
        </v-btn>
      </template>
    </v-snackbar>
  </div>
</template>

<script setup lang="js">
  import { inject, onBeforeUnmount, onMounted, ref } from 'vue'
  import { GREMLINS_SYMBOL } from '@/plugins/gremlins'

  const showAd = ref(false)
  const showNetworkIssue = ref(false)
  const currentAd = ref({
    title: '',
    subtitle: '',
    message: '',
    actionLabel: '',
  })
  const networkMessage = ref('')
  const closeButtonStyle = ref({})

  let adTimer = null
  let networkTimer = null
  let networkHideTimer = null
  let gremlinTimer = null
  let horde = null

  const ads = [
    {
      title: '超值会员限时优惠',
      subtitle: '立即升级，享受更多特权',
      message: '现在成为黄金会员即可获得 50% 折扣和专属客服支持，错过将再等一年！',
      actionLabel: '立即抢购',
    },
    {
      title: '下载我们的移动应用',
      subtitle: '随时随地管理你的任务',
      message: '通过移动端应用即可获得实时通知和离线能力，还可领取新用户礼包。',
      actionLabel: '前往下载',
    },
    {
      title: '调查问卷邀请',
      subtitle: '帮助我们改进产品体验',
      message: '完成 3 分钟问卷即可赢取神秘奖品，名额有限，快来参加！',
      actionLabel: '立即参与',
    },
  ]

  const networkMessages = [
    '检测到网络波动，加载可能会稍有延迟…',
    '当前连接不稳定，部分功能可能暂时不可用。',
    '服务器响应较慢，请耐心等待片刻。',
  ]

  const closePositions = [
    { top: '8px', left: '50%', transform: 'translateX(-50%)' },
    { bottom: '8px', left: '50%', transform: 'translateX(-50%)' },
    { top: '8px', left: '8px' },
    { top: '8px', right: '8px' },
    { bottom: '8px', left: '8px' },
    { bottom: '8px', right: '8px' },
    { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' },
  ]

  const loadGremlins = inject(GREMLINS_SYMBOL, () => Promise.resolve(null))

  function randomBetween (min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min
  }

  function pickRandom (items) {
    return items[Math.floor(Math.random() * items.length)]
  }

  function updateClosePosition () {
    const style = pickRandom(closePositions)
    closeButtonStyle.value = {
      position: 'absolute',
      zIndex: 2,
      ...style,
    }
  }

  function scheduleAd () {
    clearTimeout(adTimer)
    adTimer = window.setTimeout(() => {
      const ad = pickRandom(ads)
      currentAd.value = { ...ad }
      updateClosePosition()
      showAd.value = true
    }, randomBetween(15e3, 30e3))
  }

  function dismissAd () {
    showAd.value = false
    scheduleAd()
  }

  function scheduleNetworkIssue () {
    clearTimeout(networkTimer)
    networkTimer = window.setTimeout(() => {
      networkMessage.value = pickRandom(networkMessages)
      showNetworkIssue.value = true
      clearTimeout(networkHideTimer)
      networkHideTimer = window.setTimeout(() => {
        showNetworkIssue.value = false
        scheduleNetworkIssue()
      }, randomBetween(4e3, 7e3))
    }, randomBetween(12e3, 26e3))
  }

  function dismissNetworkIssue () {
    showNetworkIssue.value = false
    clearTimeout(networkHideTimer)
    scheduleNetworkIssue()
  }

  async function scheduleGremlins () {
    clearTimeout(gremlinTimer)
    gremlinTimer = window.setTimeout(async () => {
      await unleashGremlins()
      scheduleGremlins()
    }, randomBetween(20e3, 35e3))
  }

  async function unleashGremlins () {
    if (typeof window === 'undefined') {
      return
    }

    const gremlins = await loadGremlins()
    if (!gremlins) {
      return
    }

    if (!horde) {
      horde = gremlins.createHorde()
    }

    horde.seed(Date.now())
    horde.unleash({ nb: randomBetween(15, 40), delay: randomBetween(30, 120) })
    window.setTimeout(() => {
      if (horde) {
        horde.stop()
      }
    }, 3e3)
  }

  onMounted(() => {
    scheduleAd()
    scheduleNetworkIssue()
    scheduleGremlins()
  })

  onBeforeUnmount(() => {
    clearTimeout(adTimer)
    clearTimeout(networkTimer)
    clearTimeout(networkHideTimer)
    clearTimeout(gremlinTimer)
    if (horde) {
      horde.stop()
    }
  })
</script>

<style scoped>
  .monkey-close {
    min-width: auto;
  }
</style>
