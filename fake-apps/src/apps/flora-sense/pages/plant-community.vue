<template>
  <section class="community-page" data-testid="flora-community-page">
    <header class="page-header">
      <button class="back-btn" type="button" @click="router.back()">
        <svg
          fill="none"
          height="20"
          stroke="currentColor"
          stroke-width="2"
          viewBox="0 0 24 24"
          width="20"
        ><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
      </button>
      <h1>Plant Community</h1>
    </header>

    <section class="tabs">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        class="tab-btn"
        :class="{ active: activeTab === tab.key }"
        type="button"
        @click="activeTab = tab.key"
      >
        {{ tab.label }}
      </button>
    </section>

    <section class="posts">
      <article v-for="post in filteredPosts" :key="post.id" class="post-card">
        <div class="post-header">
          <div class="avatar">{{ post.user[0] }}</div>
          <div class="post-meta">
            <strong>{{ post.user }}</strong>
            <small>{{ post.time }}</small>
          </div>
        </div>
        <p class="post-content">{{ post.content }}</p>
        <div v-if="post.image" class="post-image">
          <span class="plant-emoji">{{ post.image }}</span>
        </div>
        <div class="post-actions">
          <button class="action-btn" :class="{ liked: post.liked }" type="button" @click="toggleLike(post)">
            {{ post.liked ? '❤️' : '🤍' }} {{ post.likes }}
          </button>
          <button class="action-btn" type="button">
            💬 {{ post.comments }}
          </button>
        </div>
      </article>
    </section>
  </section>
</template>

<script setup>
  import { computed, ref } from 'vue'
  import { useRouter } from 'vue-router'
  const router = useRouter()

  const tabs = [
    { key: 'latest', label: 'Latest' },
    { key: 'hot', label: 'Hot' },
    { key: 'follow', label: 'Following' },
  ]
  const activeTab = ref('latest')

  const posts = ref([
    { id: 1, user: 'Plant Expert', time: '2 hours ago', content: 'Today my Monstera grew a new leaf, so happy! Care tip: indirect light + water once a week.', image: '🌿', likes: 128, comments: 34, liked: false },
    { id: 2, user: 'Balcony Garden', time: '5 hours ago', content: 'Fiddle Leaf Fig finally adapted to the new environment, leaves getting bigger. Key is not moving it too often.', image: '🌳', likes: 96, comments: 21, liked: false },
    { id: 3, user: 'Succulent Lover', time: '1 day ago', content: 'Sharing a succulent arrangement, color matching is important!', image: '🌵', likes: 256, comments: 67, liked: true },
    { id: 4, user: 'Garden Helper', time: '2 days ago', content: 'Spring is a good time for repotting, changed all plants to fresh soil today.', image: '🪴', likes: 182, comments: 45, liked: false },
  ])

  const filteredPosts = computed(() => {
    if (activeTab.value === 'hot') return [...posts.value].sort((a, b) => b.likes - a.likes)
    return posts.value
  })

  function toggleLike (post) {
    post.liked = !post.liked
    post.likes += post.liked ? 1 : -1
  }
</script>

<style scoped>
.community-page { min-height: calc(100vh - 24px); padding: 18px; padding-bottom: 80px; background: #f8faf6; color: #1a3d2a; }
.page-header { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
.back-btn { background: none; border: none; cursor: pointer; color: #2d6a4f; }
.page-header h1 { margin: 0; font-size: 20px; }

.tabs { display: flex; gap: 8px; margin-bottom: 16px; }
.tab-btn { background: #fff; border: 1px solid rgba(82,183,136,0.3); border-radius: 999px; padding: 8px 16px; cursor: pointer; font-size: 12px; }
.tab-btn.active { background: #40916c; color: #fff; border-color: #40916c; }

.posts { display: grid; gap: 14px; }
.post-card { background: #fff; border-radius: 16px; padding: 16px; border: 1px solid rgba(122,210,158,0.15); }
.post-header { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
.avatar { width: 36px; height: 36px; border-radius: 50%; background: linear-gradient(135deg, #40916c, #2d6a4f); color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 14px; }
.post-meta { display: flex; flex-direction: column; }
.post-meta strong { font-size: 14px; }
.post-meta small { color: rgba(45,106,79,0.5); }
.post-content { margin: 0 0 10px; font-size: 14px; line-height: 1.6; }
.post-image { text-align: center; padding: 20px; background: rgba(125,217,158,0.1); border-radius: 12px; margin-bottom: 10px; }
.plant-emoji { font-size: 48px; }
.post-actions { display: flex; gap: 16px; }
.action-btn { background: none; border: none; cursor: pointer; font-size: 13px; color: rgba(45,106,79,0.7); padding: 6px 0; }
.action-btn.liked { color: #e85d3b; }
</style>
