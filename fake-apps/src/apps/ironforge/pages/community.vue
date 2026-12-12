<template>
  <section class="community-page">
    <header class="community-header">
      <button class="icon-btn" type="button" @click="goBack">
        <svg
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2.5"
          viewBox="0 0 24 24"
        >
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>
      <div class="header-center">
        <h1>Ironforge Community</h1>
        <p class="subline">Share workouts, grow stronger together</p>
      </div>
      <button class="icon-btn" type="button" @click="showCreatePost = !showCreatePost">
        <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <line x1="12" x2="12" y1="5" y2="19" />
          <line x1="5" x2="19" y1="12" y2="12" />
        </svg>
      </button>
    </header>

    <section v-if="showCreatePost" class="create-post-card">
      <textarea
        v-model="postContent"
        class="post-textarea"
        placeholder="What did you train today? Share your workout results..."
        rows="3"
      />
      <div class="post-meta-row">
        <select v-model="postWorkout" class="small-select">
          <option value="">Select exercise (optional)</option>
          <option value="deadlift">Deadlift</option>
          <option value="squat">Squat</option>
          <option value="bench">Bench Press</option>
          <option value="ohp">Overhead Press</option>
        </select>
        <button class="primary-btn small" :disabled="!postContent.trim() || posting" type="button" @click="publishPost">
          <span v-if="posting" class="btn-spinner" />
          {{ posting ? 'Posting...' : 'Post' }}
        </button>
      </div>
    </section>

    <section class="friends-strip">
      <h2>Friends</h2>
      <div class="friends-scroll">
        <div v-for="friend in friends" :key="friend.id" class="friend-chip">
          <span class="friend-avatar">{{ friend.avatar }}</span>
          <span class="friend-name">{{ friend.userName }}</span>
          <button
            class="follow-btn"
            :class="{ following: friend.following }"
            type="button"
            @click="toggleFollowFriend(friend.id)"
          >
            {{ friend.following ? 'Following' : '+ Follow' }}
          </button>
        </div>
      </div>
    </section>

    <section class="posts-list">
      <article v-for="post in posts" :key="post.id" class="post-card">
        <div class="post-author">
          <span class="author-avatar">{{ post.userAvatar }}</span>
          <div class="author-info">
            <strong>{{ post.userName }}</strong>
            <span class="post-time">{{ formatTime(post.timestamp) }}</span>
          </div>
          <div v-if="post.workoutName" class="post-workout-tag">
            {{ post.workoutName }} {{ post.weight }}kg × {{ post.reps }}
          </div>
        </div>

        <p class="post-content">{{ post.content }}</p>

        <div class="post-actions">
          <button
            class="action-btn like-btn"
            :class="{ liked: post.liked }"
            type="button"
            @click="toggleLike(post.id)"
          >
            <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
            </svg>
            <span>{{ post.likes }}</span>
          </button>
          <button class="action-btn" type="button" @click="toggleComments(post.id)">
            <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
            </svg>
            <span>{{ post.comments.length }}</span>
          </button>
        </div>

        <div v-if="showCommentsFor === post.id" class="comments-section">
          <div v-for="comment in post.comments" :key="comment.id" class="comment-row">
            <span class="comment-user">{{ comment.userName }}:</span>
            <span class="comment-text">{{ comment.content }}</span>
          </div>
          <div class="comment-input-row">
            <input
              v-model="commentInputs[post.id]"
              class="comment-input"
              placeholder="Write your comment..."
              @keyup.enter="addComment(post.id)"
            >
            <button class="send-btn" type="button" @click="addComment(post.id)">Send</button>
          </div>
        </div>
      </article>
    </section>

    <div v-if="toastText" class="ironforge-toast">{{ toastText }}</div>
  </section>
</template>

<script setup>
  import { onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import {
    addComment as addCommentApi,
    createPost,
    fetchCommunityPosts,
    fetchFriends,
    toggleFollow,
    toggleLikePost,
  } from '@/apps/ironforge/services/mockApi'
  import { useIronforgeStore } from '@/apps/ironforge/stores/ironforge'

  const router = useRouter()
  const store = useIronforgeStore()

  const posts = ref([])
  const friends = ref([])
  const showCreatePost = ref(false)
  const postContent = ref('')
  const postWorkout = ref('')
  const posting = ref(false)
  const showCommentsFor = ref(null)
  const commentInputs = ref({})
  const toastText = ref('')
  let toastTimer = null

  function showToast (msg) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = msg
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, 2500)
  }

  function formatTime (ts) {
    const diff = Date.now() - ts
    const mins = Math.floor(diff / 60_000)
    if (mins < 60) return `${mins} min ago`
    const hours = Math.floor(mins / 60)
    if (hours < 24) return `${hours} hours ago`
    return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  async function toggleLike (postId) {
    const res = await toggleLikePost(postId)
    if (res.ok) {
      const post = posts.value.find(p => p.id === postId)
      if (post) {
        post.liked = res.liked
        post.likes = res.likes
      }
    }
  }

  function toggleComments (postId) {
    showCommentsFor.value = showCommentsFor.value === postId ? null : postId
  }

  async function addComment (postId) {
    const content = commentInputs.value[postId]?.trim()
    if (!content) return
    const res = await addCommentApi(postId, content)
    if (res.ok) {
      const post = posts.value.find(p => p.id === postId)
      if (post) {
        post.comments.push(res.comment)
      }
      commentInputs.value[postId] = ''
      showToast('Comment sent')
    }
  }

  async function publishPost () {
    if (!postContent.value.trim() || posting.value) return
    posting.value = true
    try {
      const res = await createPost({ content: postContent.value })
      if (res.ok) {
        posts.value.unshift(res.post)
        postContent.value = ''
        showCreatePost.value = false
        showToast('Posted successfully!')
      }
    } finally {
      posting.value = false
    }
  }

  async function toggleFollowFriend (userId) {
    const res = await toggleFollow(userId)
    if (res.ok) {
      const friend = friends.value.find(f => f.id === userId)
      if (friend) {
        friend.following = res.following
        friend.followers = res.followers
      }
    }
  }

  function goBack () {
    router.push('/apps/ironforge')
  }

  onMounted(async () => {
    await store.bootstrap()
    const [postsRes, friendsRes] = await Promise.all([
      fetchCommunityPosts(),
      fetchFriends(),
    ])
    posts.value = postsRes.posts || []
    friends.value = friendsRes.friends || []
  })
</script>

<style scoped>
.community-page {
  --bg: #080c14;
  --bg-card: #0d1520;
  --ink: #f0f4ff;
  --ink-secondary: #c8d4e8;
  --line: rgba(61, 123, 191, 0.1);
  --brand-ember: #c94000;
  --brand-flame: #e85a1b;
  --brand-glow: #ffb380;
  --brand-spark: #ff7a3d;
  --brand-steel: #3d7bbf;
  --brand-steel-light: #6ab0f0;
  --text-secondary: #8a9bbf;
  --text-muted: #5a6a8a;
  --font-numeric: 'SF Mono', 'Roboto Mono', 'Consolas', monospace;
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 20px;
  --shadow-card: 0 4px 20px rgba(0, 0, 0, 0.5), 0 2px 8px rgba(61, 123, 191, 0.06);
  min-height: calc(100vh - 24px);
  padding: 18px;
  padding-bottom: 80px;
  color: var(--ink);
  background: var(--bg);
  background-image:
    radial-gradient(ellipse at 20% 0%, rgba(61, 123, 191, 0.08) 0%, transparent 50%),
    radial-gradient(ellipse at 80% 100%, rgba(232, 90, 27, 0.06) 0%, transparent 50%);
  font-family: 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.community-header {
  background: linear-gradient(160deg, #0a0f1a 0%, #0d1520 40%, #0a1018 100%);
  border: 1px solid rgba(61, 123, 191, 0.3);
  box-shadow: 0 8px 40px rgba(0, 0, 0, 0.7);
  padding: 14px 18px;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 12px;
  border-radius: var(--radius-xl);
  position: relative;
  overflow: hidden;
}

.community-header::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--brand-steel), var(--brand-flame), var(--brand-glow), var(--brand-flame), var(--brand-steel));
  background-size: 200% 100%;
  animation: shimmer 2.5s ease-in-out infinite;
}

@keyframes shimmer {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}

.icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: var(--radius-md);
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(232, 124, 58, 0.25);
  color: rgba(247, 233, 191, 0.8);
  cursor: pointer;
  transition: all 0.2s ease;
  flex-shrink: 0;
}

.icon-btn:hover {
  background: rgba(232, 124, 58, 0.15);
  border-color: rgba(232, 124, 58, 0.4);
  color: #ffd493;
  transform: scale(1.05);
}

.icon-btn svg {
  width: 22px;
  height: 22px;
}

.header-center {
  display: grid;
  justify-items: center;
  gap: 4px;
}

h1 {
  margin: 0;
  font-size: clamp(18px, 3.5vw, 26px);
  font-weight: 800;
  background: linear-gradient(135deg, #ffd493 0%, #ffffff 40%, #ffd493 100%);
  background-size: 200% 100%;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  animation: textShine 4s ease-in-out infinite;
}

@keyframes textShine {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}

.subline {
  margin: 0;
  font-size: 11px;
  color: var(--text-secondary);
}

.create-post-card {
  margin-top: 18px;
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 16px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
  position: relative;
  overflow: hidden;
}

.create-post-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--brand-ember), var(--brand-spark), var(--brand-glow));
}

.post-textarea {
  width: 100%;
  padding: 12px;
  border-radius: var(--radius-sm);
  border: 1px solid rgba(61, 123, 191, 0.2);
  background: rgba(26, 18, 8, 0.9);
  color: var(--ink);
  font-family: inherit;
  font-size: 14px;
  resize: none;
  min-height: 80px;
}

.post-textarea:focus {
  outline: none;
  border-color: var(--brand-spark);
}

.post-meta-row {
  margin-top: 10px;
  display: flex;
  gap: 10px;
  align-items: center;
}

.small-select {
  flex: 1;
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid rgba(61, 123, 191, 0.2);
  background: rgba(26, 18, 8, 0.9);
  color: var(--ink);
  font-family: inherit;
  font-size: 13px;
  min-height: 40px;
}

.primary-btn.small {
  padding: 8px 20px;
  font-size: 13px;
  min-height: 40px;
}

.primary-btn {
  font-family: inherit;
  cursor: pointer;
  padding: 10px 24px;
  min-height: 44px;
  font-size: 14px;
  font-weight: 600;
  border-radius: var(--radius-md);
  background: linear-gradient(145deg, #ff6b35 0%, #e85a1b 40%, #c94000 100%);
  color: #fff;
  border: 1px solid rgba(255, 179, 128, 0.3);
  box-shadow: 0 4px 16px rgba(232, 90, 27, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.primary-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.friends-strip {
  margin-top: 18px;
}

.friends-strip h2 {
  margin: 0 0 10px;
  font-size: 14px;
  font-weight: 700;
  color: var(--ink);
}

.friends-scroll {
  display: flex;
  gap: 10px;
  overflow-x: auto;
  padding-bottom: 4px;
}

.friend-chip {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 12px 14px;
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
  min-width: 100px;
  flex-shrink: 0;
}

.friend-avatar {
  font-size: 28px;
}

.friend-name {
  font-size: 12px;
  font-weight: 600;
  color: var(--ink);
}

.follow-btn {
  padding: 4px 10px;
  border-radius: 12px;
  border: 1px solid rgba(232, 124, 58, 0.3);
  background: rgba(232, 90, 27, 0.1);
  color: var(--brand-spark);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.2s ease;
}

.follow-btn.following {
  background: rgba(74, 140, 106, 0.15);
  border-color: rgba(74, 140, 106, 0.3);
  color: #4a8c6a;
}

.posts-list {
  margin-top: 18px;
  display: grid;
  gap: 14px;
}

.post-card {
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 18px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
}

.post-author {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.author-avatar {
  font-size: 32px;
  flex-shrink: 0;
}

.author-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.author-info strong {
  font-size: 14px;
  color: var(--ink);
}

.post-time {
  font-size: 11px;
  color: var(--text-muted);
}

.post-workout-tag {
  padding: 4px 10px;
  border-radius: 12px;
  background: rgba(61, 123, 191, 0.15);
  color: var(--brand-steel-light);
  font-size: 11px;
  font-weight: 600;
  font-family: var(--font-numeric);
  white-space: nowrap;
}

.post-content {
  margin: 0 0 12px;
  font-size: 14px;
  line-height: 1.6;
  color: var(--ink-secondary);
}

.post-actions {
  display: flex;
  gap: 20px;
  padding-top: 10px;
  border-top: 1px solid rgba(61, 123, 191, 0.1);
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  background: none;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  padding: 6px 10px;
  border-radius: var(--radius-sm);
  transition: all 0.2s ease;
}

.action-btn svg {
  width: 18px;
  height: 18px;
}

.action-btn:hover {
  color: var(--ink);
  background: rgba(255, 255, 255, 0.05);
}

.like-btn.liked {
  color: #ef5350;
}

.like-btn.liked svg {
  fill: rgba(239, 83, 80, 0.3);
}

.comments-section {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid rgba(61, 123, 191, 0.1);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.comment-row {
  font-size: 13px;
  color: var(--text-secondary);
}

.comment-user {
  font-weight: 700;
  color: var(--brand-spark);
  margin-right: 4px;
}

.comment-input-row {
  display: flex;
  gap: 8px;
  margin-top: 4px;
}

.comment-input {
  flex: 1;
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid rgba(61, 123, 191, 0.2);
  background: rgba(26, 18, 8, 0.9);
  color: var(--ink);
  font-family: inherit;
  font-size: 13px;
  min-height: 38px;
}

.comment-input:focus {
  outline: none;
  border-color: var(--brand-spark);
}

.send-btn {
  padding: 8px 16px;
  border-radius: var(--radius-sm);
  background: var(--brand-ember);
  color: #fff;
  border: none;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.btn-spinner {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2.5px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.ironforge-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  background: linear-gradient(145deg, #e86830 0%, #c94000 100%);
  color: #fff;
  border: 1px solid rgba(255, 179, 128, 0.3);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  animation: toastSlideIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  max-width: 90vw;
}

@keyframes toastSlideIn {
  from { opacity: 0; transform: translateX(-50%) translateY(-20px); }
  to { opacity: 1; transform: translateX(-50%) translateY(0); }
}
</style>
