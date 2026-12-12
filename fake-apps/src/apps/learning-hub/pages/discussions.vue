<template>
  <v-container class="discussions-page" data-testid="learning-discussions-page" fluid>
    <div class="bg-grid" />
    <div class="bg-orb bg-orb--1" />
    <div class="bg-orb bg-orb--2" />

    <v-row align="center" class="mb-4" justify="space-between">
      <div class="page-hero">
        <div class="breadcrumb">
          <button class="breadcrumb-link" @click="router.push('/apps/learning-hub')">Today's Learning</button>
          <svg class="breadcrumb-sep" fill="none" viewBox="0 0 12 12"><path
            d="M4 2l4 4-4 4"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="1.2"
          /></svg>
          <span class="breadcrumb-current">Course Discussion</span>
        </div>
        <h1 class="page-title">Discussion Forum</h1>
        <p class="page-subtitle">Exchange learning insights and answer questions with classmates</p>
      </div>
      <div class="d-flex ga-2 nav-btns">
        <v-btn variant="text" @click="router.push('/apps/learning-hub')">Today's Learning</v-btn>
      </div>
    </v-row>

    <v-row class="mt-2" dense>
      <v-col cols="12" lg="8">
        <div class="topics-list">
          <div
            v-for="topic in discussionTopics"
            :key="topic.id"
            class="topic-card"
            :class="{ 'topic-card--pinned': topic.isPinned }"
            @click="viewTopic(topic)"
          >
            <div v-if="topic.isPinned" class="topic-card__pinned">
              <svg fill="none" viewBox="0 0 12 12"><path d="M8.5 1.5L6.5 3.5L10.5 7.5L12.5 5.5C13.1 4.9 13.1 4.1 12.5 3.5L10.5 1.5C9.9 0.9 9.1 0.9 8.5 1.5ZM3.5 5.5L6.5 3.5L4.5 1.5L1.5 4.5L3.5 5.5ZM1 8L3.5 5.5L5.5 7.5L3 10L1 8Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1" /></svg>
              <span>Pinned</span>
            </div>
            <div class="topic-card__header">
              <h3 class="topic-card__title">{{ topic.title }}</h3>
              <span class="topic-card__course">{{ topic.courseTitle }}</span>
            </div>
            <p class="topic-card__content">{{ topic.content.substring(0, 150) }}{{ topic.content.length > 150 ? '...' : '' }}</p>
            <div class="topic-card__footer">
              <div class="topic-card__author">
                <span class="topic-card__avatar" :style="{ background: getAvatarColor(topic.author.name) }">{{ topic.author.avatar }}</span>
                <span class="topic-card__name">{{ topic.author.name }}</span>
                <span class="topic-card__level">{{ topic.author.level }}</span>
              </div>
              <div class="topic-card__meta">
                <span class="topic-card__stat">
                  <svg fill="none" viewBox="0 0 12 12"><path d="M6 1l1.4 3.1L11 4.5l-2.4 2.5.6 3.5L6 9 2.8 10.5l.6-3.5L1 4.5l3.6-.4L6 1z" fill="currentColor" /></svg>
                  {{ topic.views }}
                </span>
                <span class="topic-card__stat">
                  <svg fill="none" viewBox="0 0 12 12"><path d="M2 3h8v6H4l-2 2V3z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.2" /></svg>
                  {{ topic.replies.length }}
                </span>
                <span class="topic-card__time">{{ timeAgo(topic.createdAt) }}</span>
              </div>
            </div>
            <div class="topic-card__tags">
              <span v-for="tag in topic.tags" :key="tag" class="topic-tag">{{ tag }}</span>
            </div>
          </div>

          <div v-if="discussionTopics.length === 0" class="topics-empty">
            <svg class="topics-empty__art" fill="none" viewBox="0 0 80 80">
              <circle
                cx="40"
                cy="40"
                fill="rgba(74,144,217,0.06)"
                r="36"
                stroke="rgba(74,144,217,0.15)"
                stroke-width="2"
              />
              <path d="M26 32h28v24H32l-6 6V32z" stroke="rgba(74,144,217,0.3)" stroke-linejoin="round" stroke-width="2" />
            </svg>
            <p class="topics-empty__title">No discussion topics yet</p>
            <p class="topics-empty__sub">Be the first to post and start the discussion!</p>
          </div>
        </div>
      </v-col>

      <v-col cols="12" lg="4">
        <v-card class="new-topic-card" elevation="0">
          <div class="new-topic-card__header">
            <svg fill="none" viewBox="0 0 20 20"><path d="M4 4h12v12H6l-2 2V4z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5" /></svg>
            <span>Post Topic</span>
          </div>
          <v-card-text class="pa-4">
            <v-select
              v-model="topicCourse"
              density="compact"
              hide-details
              item-title="title"
              item-value="id"
              :items="courseOptions"
              label="Related Course"
              variant="outlined"
            />
            <v-text-field
              v-model="topicTitle"
              class="mt-3"
              density="compact"
              hide-details
              label="Topic Title"
              variant="outlined"
            />
            <v-textarea
              v-model="topicContent"
              class="mt-3"
              density="comfortable"
              hide-details
              label="Content"
              placeholder="Describe your question or share your thoughts..."
              rows="6"
              variant="outlined"
            />
            <v-btn
              block
              class="btn-post-topic mt-3"
              color="primary"
              :disabled="!topicCourse || !topicTitle.trim() || !topicContent.trim() || postingTopic"
              :loading="postingTopic"
              variant="flat"
              @click="handlePostTopic"
            >
              {{ postingTopic ? 'Posting...' : 'Post Topic' }}
            </v-btn>
          </v-card-text>
        </v-card>

        <v-card v-if="selectedTopic" class="reply-card mt-4" elevation="0">
          <div class="reply-card__header">
            <button class="reply-card__close" @click="selectedTopic = null">
              <svg fill="none" viewBox="0 0 12 12"><path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" /></svg>
            </button>
            <span>Reply to Topic</span>
          </div>
          <v-card-text class="pa-4">
            <p class="reply-card__topic-title">{{ selectedTopic.title }}</p>
            <v-textarea
              v-model="replyContent"
              density="comfortable"
              hide-details
              placeholder="Write your reply..."
              rows="4"
              variant="outlined"
            />
            <v-btn
              block
              class="btn-reply mt-3"
              color="primary"
              :disabled="!replyContent.trim() || postingReply"
              :loading="postingReply"
              variant="flat"
              @click="handlePostReply"
            >
              {{ postingReply ? 'Sending...' : 'Send Reply' }}
            </v-btn>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <transition name="toast-fade">
      <aside v-if="toastText" class="toast">
        <svg fill="none" height="16" viewBox="0 0 24 24" width="16"><path d="M12 6v6l4 2m4-4a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" stroke-linecap="round" stroke-width="2" /></svg>
        {{ toastText }}
      </aside>
    </transition>
  </v-container>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useLearningHubStore } from '@/apps/learning-hub/stores/learningHub'

  const store = useLearningHubStore()
  const router = useRouter()

  const toastText = ref('')
  let toastTimer = null
  const postingTopic = ref(false)
  const postingReply = ref(false)
  const topicCourse = ref('')
  const topicTitle = ref('')
  const topicContent = ref('')
  const replyContent = ref('')
  const selectedTopic = ref(null)

  function showToast (message, duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  const discussionTopics = computed(() => store.discussionTopics || [])
  const courseOptions = computed(() => (store.courses || []).map(c => ({ id: c.id, title: c.title })))

  function getAvatarColor (name) {
    const colors = ['#4A90D9', '#E8634A', '#2B8C6F', '#F5A623', '#9C27B0']
    let hash = 0
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
    return colors[Math.abs(hash) % colors.length]
  }

  function timeAgo (ts) {
    const diff = Date.now() - ts
    const mins = Math.floor(diff / 60_000)
    if (mins < 60) return `${mins}m ago`
    const hours = Math.floor(mins / 60)
    if (hours < 24) return `${hours}h ago`
    const days = Math.floor(hours / 24)
    return `${days}d ago`
  }

  function viewTopic (topic) {
    selectedTopic.value = topic
    replyContent.value = ''
  }

  function handlePostTopic () {
    if (!topicCourse.value || !topicTitle.value.trim() || !topicContent.value.trim() || postingTopic.value) return
    postingTopic.value = true
    store.postDiscussion({ title: topicTitle.value.trim(), content: topicContent.value.trim(), courseId: topicCourse.value })
    setTimeout(() => {
      postingTopic.value = false
      topicTitle.value = ''
      topicContent.value = ''
      showToast('Topic posted')
    }, 400)
  }

  function handlePostReply () {
    if (!selectedTopic.value || !replyContent.value.trim() || postingReply.value) return
    postingReply.value = true
    store.postDiscussionReply({ topicId: selectedTopic.value.id, content: replyContent.value.trim() })
    setTimeout(() => {
      postingReply.value = false
      replyContent.value = ''
      showToast('Reply sent')
    }, 400)
  }

  onMounted(async () => {
    await store.prepareEntry()
  })
</script>

<style scoped>
.discussions-page { position: relative; max-width: 1240px; margin: 0 auto; padding: 18px 14px 24px; background: radial-gradient(circle at 95% 5%, rgba(74,144,217,0.08) 0%, transparent 40%), radial-gradient(circle at 5% 90%, rgba(156,39,176,0.05) 0%, transparent 35%), linear-gradient(180deg, #FFF9F6 0%, #FFFCF9 50%, #F7F4F0 100%); min-height: 100vh; overflow: hidden; }
.bg-grid { position: fixed; inset: 0; pointer-events: none; z-index: 0; background-image: linear-gradient(rgba(74,144,217,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(74,144,217,0.02) 1px, transparent 1px); background-size: 40px 40px; mask-image: radial-gradient(ellipse at center, black 0%, transparent 70%); -webkit-mask-image: radial-gradient(ellipse at center, black 0%, transparent 70%); }
.bg-orb { position: fixed; border-radius: 50%; pointer-events: none; z-index: 0; }
.bg-orb--1 { top: -80px; right: -80px; width: 320px; height: 320px; background: radial-gradient(circle, rgba(74,144,217,0.07) 0%, transparent 70%); }
.bg-orb--2 { bottom: 40px; left: -60px; width: 240px; height: 240px; background: radial-gradient(circle, rgba(156,39,176,0.05) 0%, transparent 70%); }
.page-hero { position: relative; z-index: 1; }
.breadcrumb { display: flex; align-items: center; gap: 6px; margin-bottom: 8px; }
.breadcrumb-link { background: none; border: none; padding: 0; font-size: 0.78rem; color: rgba(74,144,217,0.7); font-weight: 600; cursor: pointer; transition: color 0.15s; }
.breadcrumb-link:hover { color: #4A90D9; }
.breadcrumb-sep { width: 12px; height: 12px; color: rgba(43,36,32,0.3); }
.breadcrumb-current { font-size: 0.78rem; color: rgba(43,36,32,0.5); font-weight: 500; }
.page-title { margin: 4px 0 0; font-size: 1.85rem; font-weight: 900; color: #2B2420; letter-spacing: -0.02em; }
.page-subtitle { margin: 6px 0 0; font-size: 0.82rem; color: rgba(43,36,32,0.5); }
.nav-btns { flex-shrink: 0; position: relative; z-index: 1; }

.topics-list { display: flex; flex-direction: column; gap: 12px; }
.topic-card { position: relative; padding: 18px; border-radius: 16px; background: rgba(255,255,255,0.97); border: 1.5px solid rgba(0,0,0,0.06); box-shadow: 0 2px 12px rgba(0,0,0,0.04); cursor: pointer; transition: transform 0.15s, box-shadow 0.15s; }
.topic-card:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(0,0,0,0.08); }
.topic-card--pinned { border-color: rgba(232,99,74,0.2); }
.topic-card__pinned { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; background: rgba(232,99,74,0.08); color: #E8634A; font-size: 0.62rem; font-weight: 600; margin-bottom: 8px; }
.topic-card__pinned svg { width: 12px; height: 12px; }
.topic-card__header { margin-bottom: 8px; }
.topic-card__title { margin: 0 0 4px; font-size: 1rem; font-weight: 700; color: #2B2420; }
.topic-card__course { font-size: 0.72rem; color: #4A90D9; font-weight: 600; }
.topic-card__content { margin: 0 0 12px; font-size: 0.85rem; color: rgba(43,36,32,0.7); line-height: 1.5; }
.topic-card__footer { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 8px; }
.topic-card__author { display: flex; align-items: center; gap: 6px; }
.topic-card__avatar { width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; color: white; font-size: 0.62rem; font-weight: 700; }
.topic-card__name { font-size: 0.78rem; font-weight: 600; color: #2B2420; }
.topic-card__level { font-size: 0.62rem; font-weight: 700; color: #F5A623; background: rgba(245,166,35,0.1); padding: 1px 5px; border-radius: 4px; }
.topic-card__meta { display: flex; gap: 10px; }
.topic-card__stat { display: flex; align-items: center; gap: 3px; font-size: 0.68rem; color: rgba(43,36,32,0.45); }
.topic-card__stat svg { width: 10px; height: 10px; }
.topic-card__time { font-size: 0.65rem; color: rgba(43,36,32,0.35); }
.topic-card__tags { display: flex; gap: 4px; flex-wrap: wrap; }
.topic-tag { padding: 2px 8px; border-radius: 999px; font-size: 0.62rem; font-weight: 600; background: rgba(74,144,217,0.08); color: #4A90D9; border: 1px solid rgba(74,144,217,0.15); }

.topics-empty { display: flex; flex-direction: column; align-items: center; padding: 40px 20px; background: rgba(255,255,255,0.7); border-radius: 16px; border: 1px dashed rgba(74,144,217,0.2); }
.topics-empty__art { width: 64px; height: 64px; margin-bottom: 12px; }
.topics-empty__title { margin: 0 0 4px; font-size: 0.95rem; font-weight: 700; color: rgba(43,36,32,0.6); }
.topics-empty__sub { margin: 0; font-size: 0.8rem; color: rgba(43,36,32,0.4); text-align: center; }

.new-topic-card { position: relative; border-radius: 20px; background: rgba(255,255,255,0.97); border: 1.5px solid rgba(232,99,74,0.1); box-shadow: 0 4px 24px rgba(232,99,74,0.07); overflow: hidden; }
.new-topic-card__header { display: flex; align-items: center; gap: 8px; padding: 16px 20px 0; font-size: 1rem; font-weight: 800; color: #2B2420; }
.new-topic-card__header svg { width: 18px; height: 18px; color: #E8634A; }
.btn-post-topic { border-radius: 999px !important; font-weight: 700 !important; }

.reply-card { position: relative; border-radius: 20px; background: rgba(255,255,255,0.97); border: 1.5px solid rgba(74,144,217,0.15); box-shadow: 0 4px 24px rgba(74,144,217,0.08); overflow: hidden; }
.reply-card__header { display: flex; align-items: center; gap: 8px; padding: 12px 16px; font-size: 0.85rem; font-weight: 800; color: #2B2420; background: rgba(74,144,217,0.04); }
.reply-card__header svg { width: 16px; height: 16px; color: #4A90D9; }
.reply-card__close { border: none; background: none; padding: 4px; cursor: pointer; display: grid; place-items: center; color: rgba(43,36,32,0.4); margin-left: auto; }
.reply-card__close svg { width: 12px; height: 12px; }
.reply-card__topic-title { margin: 0 0 10px; font-size: 0.88rem; font-weight: 600; color: #2B2420; }
.btn-reply { border-radius: 999px !important; font-weight: 700 !important; }

.toast { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); background: linear-gradient(135deg, #4A90D9, #6BA3E0); color: white; padding: 12px 20px; border-radius: 10px; font-size: 14px; font-weight: 500; display: flex; align-items: center; gap: 8px; box-shadow: 0 4px 16px rgba(74, 144, 217, 0.4); z-index: 9999; }
.toast-fade-enter-active, .toast-fade-leave-active { transition: opacity 0.25s ease, transform 0.25s ease; }
.toast-fade-enter-from, .toast-fade-leave-to { opacity: 0; transform: translateX(-50%) translateY(10px); }
</style>
