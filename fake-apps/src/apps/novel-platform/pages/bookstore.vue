<template>
  <div class="bookstore-page">
    <!-- Search & Filter -->
    <section class="search-section">
      <div class="search-bar">
        <input
          v-model="searchText"
          class="search-input"
          data-testid="search-input"
          placeholder="Search by title or author"
          @focus="onSearchFocus"
          @keyup.enter="onSearch"
        >
        <button class="search-btn" data-testid="btn-search" @click="onSearch">Search</button>
      </div>
      <div class="filter-bar">
        <select v-model="genreFilter" class="filter-select" data-testid="select-genre" @change="onFilter">
          <option value="">All Genres</option>
          <option v-for="g in genres" :key="g" :value="g">{{ g }}</option>
        </select>
        <select v-model="statusFilter" class="filter-select" data-testid="select-status" @change="onFilter">
          <option value="">All Status</option>
          <option value="serializing" data-testid="status-serializing">Ongoing</option>
          <option value="completed" data-testid="status-completed">Completed</option>
        </select>
        <select v-model="sortFilter" class="filter-select" data-testid="select-sort" @change="onFilter">
          <option value="hot" data-testid="sort-hot">By Popularity</option>
          <option value="rating" data-testid="sort-rating">By Rating</option>
          <option value="words" data-testid="sort-words">By Word Count</option>
          <option value="release_date" data-testid="sort-release_date">By Release Date</option>
        </select>
      </div>
      <div class="quick-nav">
        <button class="quick-nav-btn" data-testid="nav-categories" @click="store.navigateToCategories()">Categories</button>
        <button class="quick-nav-btn" data-testid="nav-search" @click="store.navigateToSearch()">Search</button>
        <button class="quick-nav-btn" data-testid="nav-reviews" @click="store.navigateToReviews()">Reviews</button>
        <button class="quick-nav-btn" data-testid="tab-trending" @click="store.navigateToTrending()">Trending</button>
        <button class="quick-nav-btn" data-testid="btn-highest-rated" @click="store.selectHighestRated()">Highest Rated</button>
        <button class="quick-nav-btn" data-testid="btn-most-reviewed" @click="store.identifyMostReviewed()">Most Reviewed</button>
        <button class="quick-nav-btn" data-testid="btn-multi-chapter" @click="store.selectMultiChapterBook()">Multi Chapter</button>
        <button class="quick-nav-btn" data-testid="btn-best-unread" @click="store.findHighestRatedUnread()">Best Unread</button>
        <button class="quick-nav-btn" data-testid="btn-rating-filter" @click="store.applyRatingFilter()">Rating Filter</button>
      </div>
    </section>

    <!-- Banner -->
    <section class="banner-section">
      <div class="banner-scroll">
        <div
          v-for="book in bannerBooks"
          :key="book.id"
          class="banner-card"
          :style="{ background: book.cover }"
          @click="openBook(book)"
        >
          <span class="banner-emoji">{{ book.coverEmoji }}</span>
          <div class="banner-info">
            <h3 class="banner-title">{{ book.title }}</h3>
            <p class="banner-author">{{ book.author }}</p>
            <p class="banner-desc">{{ book.intro.slice(0, 40) }}...</p>
          </div>
        </div>
      </div>
      <div class="banner-dots">
        <span
          v-for="(b, i) in bannerBooks"
          :key="i"
          class="dot"
          :class="{ active: currentBanner === i }"
          @click="currentBanner = i"
        />
      </div>
    </section>

    <!-- Genre Quick Entry -->
    <section class="genre-section">
      <h3 class="section-title">Browse by Genre</h3>
      <div class="genre-grid">
        <button
          v-for="g in genres.slice(0, 8)"
          :key="g"
          class="genre-btn"
          :data-testid="`genre-${genreTestId(g)}`"
          @click="selectGenre(g)"
        >
          {{ g }}
        </button>
      </div>
    </section>

    <!-- Trending Analysis Section -->
    <section v-if="store.viewMode === 'trending'" class="trending-section">
      <div class="section-header">
        <h3 class="section-title">Trending Books Analysis</h3>
      </div>
      <div class="analysis-actions">
        <button class="analysis-btn" data-testid="btn-retrieve-trending" @click="store.retrieveTrendingBooksData()">Load Trending Data</button>
        <button class="analysis-btn" data-testid="btn-calc-engagement" @click="store.calculateEngagementScores()">Calc Engagement</button>
        <button class="analysis-btn" data-testid="btn-identify-top" @click="store.identifyTopEngagementBook()">Find Top Book</button>
        <button class="analysis-btn" data-testid="btn-categorize-sentiment" @click="store.categorizeReviewsBySentiment()">Sentiment Analysis</button>
        <button class="analysis-btn" data-testid="btn-calc-distribution" @click="store.calculateSentimentDistribution()">Calc Distribution</button>
        <button class="analysis-btn" data-testid="btn-compare-average" @click="store.compareWithCategoryAverage()">Compare</button>
        <button class="analysis-btn" data-testid="btn-generate-summary" @click="store.generateAnalysisSummary()">Summarize</button>
        <button class="analysis-btn" data-testid="btn-save-analysis-note" @click="saveAnalysisNote()">Save Note</button>
      </div>
      <div class="book-grid">
        <div v-for="book in store.trendingBooks" :key="book.id" class="book-card" data-testid="book-card" @click="openBook(book)">
          <div class="book-cover" :style="{ background: book.cover }">
            <span class="cover-emoji">{{ book.coverEmoji }}</span>
          </div>
          <div class="book-info">
            <h4 class="book-title">{{ book.title }}</h4>
            <p class="book-author">{{ book.author }}</p>
            <p class="book-stats">
              <span class="rating-highlight">{{ book.rating.toFixed(1) }} pts</span>
              <span>{{ formatFollowers(book.followers) }} followers</span>
            </p>
            <div class="book-actions">
              <span class="book-tag">{{ book.statusLabel }}</span>
              <button class="action-btn add-shelf-btn" data-testid="btn-add-bookshelf" @click.stop="store.toggleBookshelf(book.id)">Add to Library</button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Filtered Results (shown when filter is active) -->
    <section v-if="hasactiveFilter && store.viewMode !== 'trending'" class="filtered-section">
      <div class="section-header">
        <h3 class="section-title">
          Filter Results
          <span v-if="store.selectedGenre" class="filter-tag">{{ store.selectedGenre }}</span>
          <span v-if="store.selectedStatus" class="filter-tag">{{ store.selectedStatus === 'completed' ? 'Completed ' : 'Ongoing' }}</span>
          <span v-if="store.searchKeyword" class="filter-tag">Search: {{ store.searchKeyword }}</span>
        </h3>
        <span class="section-subtitle">{{ store.filteredBooks.length }} </span>
      </div>
      <div class="book-grid large-grid">
        <div v-for="book in store.filteredBooks" :key="book.id" class="book-card" data-testid="book-card" @click="openBook(book)">
          <div class="book-cover" :style="{ background: book.cover }">
            <span class="cover-emoji">{{ book.coverEmoji }}</span>
          </div>
          <div class="book-info">
            <h4 class="book-title">{{ book.title }}</h4>
            <p class="book-author">{{ book.author }}</p>
            <p class="book-stats">
              <span>{{ book.genre }}</span>
              <span>{{ book.totalWordsLabel }}</span>
              <span>{{ book.rating.toFixed(1) }} pts</span>
              <span>{{ formatFollowers(book.followers) }} followers</span>
            </p>
            <span class="book-tag">{{ book.statusLabel }}</span>
            <button class="shelf-btn" data-testid="btn-add-bookshelf" @click.stop="addToShelf(book)">Add to Library</button>
            <button class="review-btn" data-testid="btn-review" @click.stop="store.openReviewDialog(book.id)">Write Review</button>
          </div>
        </div>
      </div>
    </section>

    <!-- Default Rank Sections (shown when no filter is active) -->
    <template v-if="!hasactiveFilter && store.viewMode !== 'trending'">
      <!-- Hot Rank -->
      <section class="rank-section">
        <div class="section-header">
          <h3 class="section-title">Hot List</h3>
          <span class="section-subtitle">Top 6 by Followers</span>
        </div>
        <div class="book-grid">
          <div v-for="(book, idx) in store.hotRank" :key="book.id" class="book-card" data-testid="book-card" @click="openBook(book)">
            <div class="book-cover" :style="{ background: book.cover }">
              <span class="cover-emoji">{{ book.coverEmoji }}</span>
              <span class="rank-badge" :class="getRankClass(idx)">{{ idx + 1 }}</span>
            </div>
            <div class="book-info">
              <h4 class="book-title">{{ book.title }}</h4>
              <p class="book-author">{{ book.author }}</p>
              <p class="book-stats">
                <span>{{ book.rating.toFixed(1) }} pts</span>
                <span>{{ formatFollowers(book.followers) }} followers</span>
                <span v-if="avgRating(book.id) > 0" class="user-rating">Your: {{ avgRating(book.id).toFixed(1) }}</span>
              </p>
              <div class="book-actions">
                <span class="book-tag">{{ book.statusLabel }}</span>
                <button class="action-btn add-shelf-btn" data-testid="btn-add-bookshelf" @click.stop="store.toggleBookshelf(book.id)">Add to Library</button>
              </div>
              <button class="review-btn" data-testid="btn-review" @click.stop="store.openReviewDialog(book.id)">Write Review</button>
            </div>
          </div>
        </div>
      </section>

      <!-- New Rank -->
      <section class="rank-section">
        <div class="section-header">
          <h3 class="section-title">New Releases</h3>
          <span class="section-subtitle">Newly Added</span>
        </div>
        <div class="book-grid">
          <div v-for="(book, idx) in store.newRank" :key="book.id" class="book-card" data-testid="book-card" @click="openBook(book)">
            <div class="book-cover" :style="{ background: book.cover }">
              <span class="cover-emoji">{{ book.coverEmoji }}</span>
              <span class="rank-badge" :class="getRankClass(idx)">{{ idx + 1 }}</span>
            </div>
            <div class="book-info">
              <h4 class="book-title">{{ book.title }}</h4>
              <p class="book-author">{{ book.author }}</p>
              <p class="book-stats">
                <span>{{ book.genre }}</span>
                <span>{{ book.totalWordsLabel }}</span>
              </p>
              <div class="book-actions">
                <span class="book-tag">{{ book.statusLabel }}</span>
                <button class="action-btn add-shelf-btn" data-testid="btn-add-bookshelf" @click.stop="store.toggleBookshelf(book.id)">Add to Library</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- High Rank -->
      <section class="rank-section">
        <div class="section-header">
          <h3 class="section-title">Top Rated</h3>
          <span class="section-subtitle">Top 6 by Rating</span>
        </div>
        <div class="book-grid">
          <div v-for="(book, idx) in store.highRank" :key="book.id" class="book-card" data-testid="book-card" @click="openBook(book)">
            <div class="book-cover" :style="{ background: book.cover }">
              <span class="cover-emoji">{{ book.coverEmoji }}</span>
              <span class="rank-badge" :class="getRankClass(idx)">{{ idx + 1 }}</span>
            </div>
            <div class="book-info">
              <h4 class="book-title">{{ book.title }}</h4>
              <p class="book-author">{{ book.author }}</p>
              <p class="book-stats">
                <span class="rating-highlight">{{ book.rating.toFixed(1) }} pts</span>
              </p>
              <div class="book-actions">
                <span class="book-tag">{{ book.statusLabel }}</span>
                <button class="action-btn add-shelf-btn" data-testid="btn-add-bookshelf" @click.stop="store.toggleBookshelf(book.id)">Add to Library</button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </template>

    <!-- Review Dialog -->
    <div v-if="store.showReviewDialog" class="dialog-overlay" @click.self="store.closeReviewDialog">
      <div class="dialog-box">
        <h3>Write Review</h3>
        <div class="form-group">
          <label class="form-label">Rating</label>
          <div class="star-rating">
            <span
              v-for="s in 5"
              :key="s"
              class="star"
              :data-testid="`star-${s}`"
              :class="{ active: reviewForm.rating >= s }"
              @click="setRating(s)"
            >★</span>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Review</label>
          <textarea v-model="reviewForm.content" class="form-textarea" data-testid="input-review-content" placeholder="Write your review here..." rows="4" @input="onReviewInput" />
        </div>
        <div class="dialog-actions">
          <button class="btn-cancel" @click="store.closeReviewDialog">Cancel</button>
          <button class="btn-confirm" data-testid="btn-submit-review" :disabled="!reviewForm.rating || !reviewForm.content.trim()" @click="submitReview">Submit</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { getAvailableGenres } from '@/apps/novel-platform/data/generator'
  import { useNovelPlatformStore } from '@/apps/novel-platform/stores/novel'

  const store = useNovelPlatformStore()
  const genres = getAvailableGenres()

  const searchText = ref(store.searchKeyword)
  const genreFilter = ref(store.selectedGenre)
  const statusFilter = ref(store.selectedStatus)
  const sortFilter = ref(store.sortBy)
  const currentBanner = ref(0)

  const reviewForm = ref({ rating: 0, content: '' })

  function submitReview () {
    const book = store.bookById(store.currentReviewBookId)
    if (!book || !reviewForm.value.rating || !reviewForm.value.content.trim()) return
    store.addReview({
      bookId: book.id,
      bookTitle: book.title,
      rating: reviewForm.value.rating,
      content: reviewForm.value.content,
    })
    store.submitReview()
    reviewForm.value = { rating: 0, content: '' }
    store.closeReviewDialog()
  }

  const bannerBooks = computed(() => store.bannerBooks)
  const hasactiveFilter = computed(() =>
    !!store.selectedGenre
    || !!store.selectedStatus
    || !!store.searchKeyword.trim(),
  )

  function avgRating (bookId) {
    return store.getAverageRating(bookId)
  }

  function onSearch () {
    store.setSearchKeyword(searchText.value)
  }

  function onSearchFocus () {
    store.navigateToSearch()
  }

  function onReviewInput () {
    store.writeReviewText()
  }

  function setRating (s) {
    reviewForm.value.rating = s
    store.assignStarRating()
  }

  function genreTestId (g) {
    return String(g).toLowerCase().replace(/[^a-z0-9]+/g, '-')
  }

  function saveAnalysisNote () {
    store.saveAsPersonalNote()
    store.addNote({
      bookId: store.trendingBooks[0]?.id || '',
      bookTitle: store.trendingBooks[0]?.title || 'Trending Analysis',
      chapterIndex: 0,
      chapterTitle: 'Analysis Summary',
      content: 'Trending books analysis summary saved.',
      highlight: '',
    })
  }

  function onFilter () {
    store.setSelectedGenre(genreFilter.value)
    store.setSelectedStatus(statusFilter.value)
    store.setSortBy(sortFilter.value)
  }

  function selectGenre (g) {
    if (genreFilter.value === g) {
      genreFilter.value = ''
      store.setSelectedGenre('')
    } else {
      genreFilter.value = g
      store.setSelectedGenre(g)
    }
  }

  function openBook (book) {
    store.selectBook(book.id)
    store.openReader(book.id, 0, 0)
    store.setactiveTab('reader')
  }

  function getRankClass (idx) {
    if (idx === 0) return 'rank-1'
    if (idx === 1) return 'rank-2'
    if (idx === 2) return 'rank-3'
    return ''
  }

  function formatFollowers (count) {
    if (count >= 10_000) {
      return (count / 10_000).toFixed(1) + 'k'
    }
    return count
  }

  function addToShelf (book) {
    store.toggleBookshelf(book.id)
  }
</script>

<style scoped>
.bookstore-page {
  padding: 16px;
}

.search-section {
  margin-bottom: 16px;
}

.search-bar {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
}

.search-input {
  flex: 1;
  padding: 10px 14px;
  border: 1px solid #ddd;
  border-radius: 12px;
  font-size: 0.95rem;
  background: white;
}

.search-btn {
  padding: 10px 18px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
  border: none;
  border-radius: 12px;
  font-weight: 600;
  cursor: pointer;
}

.filter-bar {
  display: flex;
  gap: 8px;
}

.quick-nav {
  display: flex;
  gap: 6px;
  margin-top: 8px;
  flex-wrap: wrap;
}

.quick-nav-btn {
  padding: 6px 12px;
  background: #f0f0ff;
  color: #667eea;
  border: 1px solid #d8d8f0;
  border-radius: 8px;
  font-size: 0.8rem;
  cursor: pointer;
}

.quick-nav-btn:hover {
  background: #e4e4ff;
}

.trending-section {
  margin-bottom: 24px;
}

.analysis-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 14px;
}

.analysis-btn {
  padding: 8px 12px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 0.8rem;
  cursor: pointer;
}

.filter-select {
  flex: 1;
  padding: 8px 10px;
  border: 1px solid #ddd;
  border-radius: 10px;
  background: white;
  font-size: 0.85rem;
}

.banner-section {
  margin-bottom: 20px;
  position: relative;
}

.banner-scroll {
  display: flex;
  gap: 12px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
}

.banner-scroll::-webkit-scrollbar {
  display: none;
}

.banner-card {
  flex: 0 0 85%;
  scroll-snap-align: start;
  border-radius: 16px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  cursor: pointer;
  min-height: 100px;
}

.banner-emoji {
  font-size: 2.5rem;
}

.banner-info {
  flex: 1;
}

.banner-title {
  margin: 0;
  font-size: 1.1rem;
  color: white;
  font-weight: 700;
}

.banner-author {
  margin: 4px 0 8px;
  font-size: 0.85rem;
  color: rgba(255, 255, 255, 0.85);
}

.banner-desc {
  margin: 0;
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.75);
  line-height: 1.4;
}

.banner-dots {
  display: flex;
  justify-content: center;
  gap: 6px;
  margin-top: 10px;
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #ccc;
  cursor: pointer;
}

.dot.active {
  width: 16px;
  background: #667eea;
  border-radius: 3px;
}

.genre-section {
  margin-bottom: 24px;
}

.section-title {
  margin: 0 0 12px;
  font-size: 1.05rem;
  font-weight: 600;
  color: #333;
}

.genre-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}

.genre-btn {
  padding: 12px 8px;
  background: white;
  border: 1px solid #eee;
  border-radius: 12px;
  font-size: 0.9rem;
  cursor: pointer;
  text-align: center;
  transition: all 0.2s;
}

.genre-btn:hover {
  background: #f0f0ff;
  border-color: #667eea;
}

.rank-section {
  margin-bottom: 28px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.section-subtitle {
  font-size: 0.8rem;
  color: #999;
}

.book-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.book-card {
  background: white;
  border-radius: 14px;
  overflow: hidden;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  transition: transform 0.2s;
}

.book-card:hover {
  transform: translateY(-2px);
}

.book-cover {
  height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

.cover-emoji {
  font-size: 3rem;
}

.rank-badge {
  position: absolute;
  top: 8px;
  left: 8px;
  width: 24px;
  height: 24px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.8rem;
  font-weight: 700;
  color: white;
  background: rgba(0, 0, 0, 0.4);
}

.rank-badge.rank-1 {
  background: linear-gradient(135deg, #ff6b35, #f7c59f);
}

.rank-badge.rank-2 {
  background: linear-gradient(135deg, #c0c0c0, #e8e8e8);
  color: #666;
}

.rank-badge.rank-3 {
  background: linear-gradient(135deg, #cd7f32, #e8a87c);
}

.book-info {
  padding: 12px;
}

.book-title {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 600;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.book-author {
  margin: 4px 0 6px;
  font-size: 0.8rem;
  color: #888;
}

.book-stats {
  display: flex;
  justify-content: space-between;
  font-size: 0.75rem;
  color: #666;
  margin-bottom: 6px;
}

.rating-highlight {
  color: #ff6b35;
  font-weight: 600;
}

.book-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
}

.action-btn {
  padding: 4px 10px;
  border: none;
  border-radius: 6px;
  font-size: 0.7rem;
  cursor: pointer;
  transition: opacity 0.2s;
}

.add-shelf-btn {
  background: linear-gradient(135deg, #4caf50, #81c784);
  color: white;
}

.add-shelf-btn:hover {
  opacity: 0.85;
}

.book-tag {
  font-size: 0.7rem;
  padding: 2px 6px;
  border-radius: 4px;
  background: #f0f0ff;
  color: #667eea;
}

.user-rating {
  color: #4caf50;
  font-weight: 600;
}

.review-btn {
  margin-top: 6px;
  padding: 4px 10px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 0.7rem;
  cursor: pointer;
}

.shelf-btn {
  margin-top: 6px;
  padding: 4px 10px;
  background: linear-gradient(135deg, #4caf50, #81c784);
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 0.7rem;
  cursor: pointer;
}

.book-info {
  position: relative;
}

.dialog-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 500;
}

.dialog-box {
  background: white;
  border-radius: 20px;
  padding: 24px;
  width: 90%;
  max-width: 400px;
  max-height: 80vh;
  overflow-y: auto;
}

.dialog-box h3 {
  margin: 0 0 16px;
  text-align: center;
}

.form-group {
  margin-bottom: 14px;
}

.form-label {
  display: block;
  font-size: 0.85rem;
  color: #666;
  margin-bottom: 6px;
}

.form-textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 10px;
  font-size: 0.95rem;
  box-sizing: border-box;
  resize: vertical;
  line-height: 1.6;
}

.star-rating {
  display: flex;
  gap: 4px;
}

.star {
  font-size: 1.8rem;
  color: #ddd;
  cursor: pointer;
  transition: color 0.2s;
}

.star.active {
  color: #ffc107;
}

.dialog-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  margin-top: 16px;
}

.btn-cancel {
  padding: 10px 20px;
  background: #f5f5f5;
  border: none;
  border-radius: 10px;
  cursor: pointer;
}

.btn-confirm {
  padding: 10px 20px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  font-weight: 600;
}

.btn-confirm:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

@media (max-width: 480px) {
  .book-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }

  .genre-grid {
    grid-template-columns: repeat(4, 1fr);
  }
}
</style>
