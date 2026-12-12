<template>
  <v-container class="learning-home" data-testid="learning-home-page" fluid>
    <!-- Decorative background -->
    <div class="bg-grid" />
    <div class="bg-orb bg-orb--1" />
    <div class="bg-orb bg-orb--2" />

    <!-- First-time User Guide Strip (Non-blocking) -->
    <div v-if="showGuide" class="lh-guide-strip">
      <div class="guide-strip-inner">
        <span class="guide-strip-icon">&#127891;</span>
        <div class="guide-strip-content">
          <strong>Learning Hub: Select Course → Learn Module → Review → Take Quiz</strong>
          <small>Current step: {{ currentGuideStep }} | 80%+ mastery to quiz | Red review items are priority</small>
        </div>
        <button class="guide-strip-btn" type="button" @click="dismissGuide">Collapse</button>
      </div>
    </div>

    <!-- Top Progress Status Bar (elder: always visible current course progress) -->
    <div class="top-progress-bar" :class="{ 'top-progress-bar--active': !!currentFocusContext }">
      <div class="top-progress-bar__left">
        <svg class="top-progress-bar__icon" fill="none" viewBox="0 0 16 16"><path d="M8 1L9.8 5.1L14 5.7L11 8.9L11.8 13L8 11L4.2 13L5 8.9L2 5.7L6.2 5.1L8 1Z" fill="#E8634A" /></svg>
        <span class="top-progress-bar__label">Current Course</span>
        <span class="top-progress-bar__title">{{ currentFocusContext?.title || 'No course selected' }}</span>
      </div>
      <div class="top-progress-bar__stats">
        <div class="top-stat">
          <span class="top-stat__val">{{ currentFocusContext?.progress || 0 }}%</span>
          <span class="top-stat__lbl">Progress</span>
        </div>
        <div class="top-stat-div" />
        <div class="top-stat">
          <span class="top-stat__val">{{ currentFocusContext?.mastery || 0 }}%</span>
          <span class="top-stat__lbl">Mastery</span>
        </div>
        <div class="top-stat-div" />
        <div class="top-stat">
          <span class="top-stat__val">{{ currentFocusContext?.reviewBacklog || 0 }}</span>
          <span class="top-stat__lbl">To Review</span>
        </div>
      </div>
    </div>

    <!-- Feature Intro Strip (newbie: always-visible on-page guide) -->
    <div v-if="!introDismissed" class="feature-intro-strip">
      <div class="feature-intro-strip__icon">
        <svg fill="none" viewBox="0 0 20 20"><circle
          cx="10"
          cy="10"
          r="8"
          stroke="#E8634A"
          stroke-width="1.5"
        /><path d="M10 6v5M10 13.5v.5" stroke="#E8634A" stroke-linecap="round" stroke-width="1.5" /></svg>
      </div>
      <div class="feature-intro-strip__body">
        <p class="feature-intro-strip__title">Beginner's Guide</p>
        <p class="feature-intro-strip__sub">Select course to start learning → Complete modules to progress → Review → Take quiz to test</p>
      </div>
      <div class="feature-intro-strip__actions">
        <button class="feature-intro-btn feature-intro-btn--primary" type="button" @click="dismissIntro">Got it</button>
        <button class="feature-intro-btn feature-intro-btn--ghost" type="button" @click="showGuide = true">View Details</button>
      </div>
    </div>

    <v-row align="center" class="mb-4" justify="space-between">
      <div class="hero-header">
        <div class="hero-badge">
          <div class="hero-badge__icon">
            <svg fill="none" viewBox="0 0 20 20">
              <path d="M10 2L12.4 7.3L18 8.2L14 12.3L14.9 18L10 15.3L5.1 18L6 12.3L2 8.2L7.6 7.3L10 2Z" fill="currentColor" />
            </svg>
          </div>
          <span class="hero-badge__text">Learning Hub</span>
          <div class="hero-badge__edu">
            <svg fill="none" viewBox="0 0 16 16"><path d="M8 1L1 4.5V7C1 10.5 4 13.5 8 14.5C12 13.5 15 10.5 15 7V4.5L8 1Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.2" /></svg>
          </div>
        </div>
        <h1 class="page-title">
          <span class="page-title__icon">
            <svg fill="none" viewBox="0 0 24 24">
              <path d="M12 3L1 9L5 11.5L12 14L19 11.5L21 10.5L12 17V21H9V17L4 13L3 14L12 21V17L21 11L19 9L12 12L5 9L1 9L12 3Z" fill="currentColor" opacity="0.9" />
              <circle
                cx="12"
                cy="8"
                fill="white"
                opacity="0.9"
                r="2"
              />
            </svg>
          </span>
          What to Learn Today
        </h1>
        <div class="hero-meta">
          <span class="hero-meta__item">
            <svg class="hero-meta__icon" fill="none" viewBox="0 0 12 12"><path
              d="M2 6l3 3 5-5"
              stroke="currentColor"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="1.2"
            /></svg>
            {{ store.studyPath }}
          </span>
          <span class="hero-meta__sep">·</span>
          <span class="hero-meta__item">Goal {{ store.goal }} min</span>
          <span v-if="store.streakDays > 0" class="hero-meta__streak">
            <svg class="hero-meta__streak-icon" fill="none" viewBox="0 0 14 14"><path d="M7 1.5C7 1.5 4 4.5 4 7.5C4 9.4 5.3 11 7 11.5C8.7 11 10 9.4 10 7.5C10 4.5 7 1.5 7 1.5Z" fill="#F5A623" /><path d="M7 6.5C7 6.5 5.5 8 5.5 9C5.5 9.8 6.2 10.5 7 10.5C7.8 10.5 8.5 9.8 8.5 9C8.5 8 7 6.5 7 6.5Z" fill="#FF5722" /></svg>
            {{ store.streakDays }} day streak
          </span>
        </div>
      </div>
      <div class="d-flex ga-3 header-actions">
        <v-btn class="btn-challenge" data-testid="learning-home-open-challenge" variant="flat" @click="router.push('/apps/learning-hub/challenge')">
          <svg fill="none" style="width:14px;height:14px;margin-right:4px" viewBox="0 0 16 16"><path d="M8 1l1.8 4L14 2.8 11 6l.8 4.5L8 8.5l-3.8 2 1-4.5-3-3.2 4.2-.3L8 1z" fill="currentColor" /></svg>
          Weekly Challenge
        </v-btn>
        <v-btn class="btn-feature-nav" size="small" variant="outlined" @click="router.push('/apps/learning-hub/add-course')">
          <svg fill="none" style="width:14px;height:14px;margin-right:3px" viewBox="0 0 16 16"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" /></svg>
          Add Course
        </v-btn>
        <v-btn class="btn-feature-nav" size="small" variant="outlined" @click="router.push('/apps/learning-hub/notes')">
          <svg fill="none" style="width:14px;height:14px;margin-right:3px" viewBox="0 0 16 16"><path d="M4 3h8v10H5l-1 1V3z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.2" /></svg>
          Notes
        </v-btn>
        <v-btn class="btn-feature-nav" size="small" variant="outlined" @click="router.push('/apps/learning-hub/discussions')">
          <svg fill="none" style="width:14px;height:14px;margin-right:3px" viewBox="0 0 16 16"><path d="M2 2h12v9H5l-3 3V2z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.2" /></svg>
          Discussions
        </v-btn>
        <v-btn data-testid="learning-home-open-history" variant="outlined" @click="router.push('/apps/learning-hub/history')">
          <svg fill="none" style="width:14px;height:14px;margin-right:4px" viewBox="0 0 16 16"><circle
            cx="8"
            cy="8"
            r="6"
            stroke="currentColor"
            stroke-width="1.2"
          /><path d="M8 4v4l2.5 1.5" stroke="currentColor" stroke-linecap="round" stroke-width="1.2" /></svg>
          Learning History
        </v-btn>
      </div>
    </v-row>

    <v-alert
      v-if="store.validationMessage"
      class="mb-4 lh-alert"
      density="comfortable"
      type="info"
      variant="tonal"
    >
      {{ store.validationMessage }}
    </v-alert>

    <!-- Learning Health Banner -->
    <div class="health-banner" :class="healthBannerClass">
      <div class="health-banner__left">
        <div class="health-banner__icon">
          <svg fill="none" viewBox="0 0 20 20"><path d="M10 2L12.4 7.3L18 8.2L14 12.3L14.9 18L10 15.3L5.1 18L6 12.3L2 8.2L7.6 7.3L10 2Z" fill="currentColor" /></svg>
        </div>
        <div>
          <p class="health-banner__title">{{ healthBannerTitle }}</p>
          <p class="health-banner__sub">{{ healthBannerSub }}</p>
        </div>
      </div>
      <div class="health-banner__stats">
        <div class="health-stat">
          <span class="health-stat__val">{{ store.studyHealth.progress }}%</span>
          <span class="health-stat__lbl">Overall Progress</span>
        </div>
        <div class="health-stat-div" />
        <div class="health-stat">
          <span class="health-stat__val">{{ store.studyHealth.mastery }}%</span>
          <span class="health-stat__lbl">Mastery</span>
        </div>
        <div class="health-stat-div" />
        <div class="health-stat">
          <span class="health-stat__val">{{ store.studyHealth.completedModules }}/{{ store.studyHealth.totalModules }}</span>
          <span class="health-stat__lbl">Modules Completed</span>
        </div>
      </div>
    </div>

    <!-- Goal Strip -->
    <section class="goal-strip">
      <article v-for="(card, idx) in summaryCards" :key="card.label" class="goal-card" :class="'goal-card--' + (idx + 1)">
        <div class="goal-card__accent-bar" />
        <div class="goal-card__icon-wrap">
          <v-icon :color="card.iconColor" size="18">{{ card.icon }}</v-icon>
        </div>
        <div class="goal-card__body">
          <span class="goal-card__label">{{ card.label }}</span>
          <strong class="goal-card__value">{{ card.value }}</strong>
          <p class="goal-card__note">{{ card.note }}</p>
        </div>
        <div v-if="idx === 3 && store.challenge?.progress >= store.challenge?.target" class="goal-card__done-badge">
          <svg fill="none" viewBox="0 0 10 10"><path
            d="M2 5l2.5 2.5L8 2.5"
            stroke="white"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="1.5"
          /></svg>
        </div>
      </article>
    </section>

    <v-row class="mt-4" dense>
      <v-col cols="12" lg="8">
        <div class="section-header">
          <div class="section-header__title">
            <div class="section-header__icon">
              <svg fill="none" viewBox="0 0 20 20"><rect
                height="12"
                rx="3"
                stroke="currentColor"
                stroke-width="1.5"
                width="16"
                x="2"
                y="4"
              /><path
                d="M6 9l3 2.5L14 7"
                stroke="#E8634A"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="1.5"
              /></svg>
            </div>
            <span>Today's Courses</span>
            <span class="section-header__count">{{ todayCourses.length }}</span>
          </div>
          <p class="section-header__sub">Select the most important course and complete at least one module</p>
        </div>

        <!-- Course Cards -->
        <div class="course-cards">
          <div
            v-for="(course, cidx) in todayCourses"
            :key="course.id"
            class="course-card"
            :class="{ 'course-card--highlight': course.reviewBacklog > 3, 'course-card--done': course.progress === 100 }"
            :style="{ '--entrance-delay': cidx * 60 + 'ms', '--path-color': pathColor(course.path) }"
            @click="openCourse(course.id)"
          >
            <div class="course-card__glow-dot" />
            <div class="course-card__accent-bar" />
            <div class="course-card__body">
              <div class="course-card__header">
                <div class="course-card__meta">
                  <div class="course-card__path-badge" :style="{ background: pathColorBg(course.path), color: pathColor(course.path), borderColor: pathColor(course.path) + '30' }">
                    <svg class="path-badge__icon" fill="none" viewBox="0 0 10 10"><rect
                      height="8"
                      rx="2"
                      stroke="currentColor"
                      stroke-width="1.2"
                      width="8"
                      x="1"
                      y="1"
                    /><path d="M3 5h4M5 3v4" stroke="currentColor" stroke-linecap="round" stroke-width="1.2" /></svg>
                    {{ course.path }}
                  </div>
                  <span class="course-card__level">{{ course.level || 'Basic' }}</span>
                  <span v-if="course.progress === 100" class="course-card__done-badge">
                    <svg fill="none" viewBox="0 0 10 10"><path
                      d="M2 5l2 2 4-4"
                      stroke="currentColor"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="1.5"
                    /></svg>
                    Completed
                  </span>
                </div>
                <div class="course-card__progress-ring">
                  <svg viewBox="0 0 52 52">
                    <circle
                      class="ring-bg"
                      cx="26"
                      cy="26"
                      fill="none"
                      r="22"
                      stroke-width="3.5"
                    />
                    <circle
                      class="ring-fill"
                      cx="26"
                      cy="26"
                      fill="none"
                      r="22"
                      :stroke-dasharray="`${course.progress * 1.38}, 138`"
                      stroke-width="3.5"
                    />
                  </svg>
                  <span class="ring-text">{{ course.progress }}%</span>
                </div>
              </div>
              <h3 class="course-card__title">{{ course.title }}</h3>
              <div class="course-card__next">
                <svg class="next-icon" fill="none" viewBox="0 0 16 16"><path
                  d="M3 8h10M9 4l4 4-4 4"
                  stroke="currentColor"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="1.5"
                /></svg>
                <span>Next: {{ nextModuleTitle(course) }}</span>
              </div>
              <div class="course-card__stats">
                <div class="stat-pill stat-pill--review">
                  <svg class="stat-icon" fill="none" viewBox="0 0 14 14"><path d="M7 1L8.8 5.1L13 5.7L10 8.9L10.7 13L7 11L3.3 13L4 8.9L1 5.7L5.2 5.1L7 1Z" fill="currentColor" /></svg>
                  <span>Review</span>
                  <strong>{{ course.reviewBacklog }}</strong>
                </div>
                <div class="stat-pill stat-pill--progress">
                  <svg class="stat-icon" fill="none" viewBox="0 0 14 14"><circle
                    cx="7"
                    cy="7"
                    r="6"
                    stroke="currentColor"
                    stroke-width="1.5"
                  /><path d="M7 4v3.5l2 1.5" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" /></svg>
                  <span>Learned</span>
                  <strong>{{ course.progress }}%</strong>
                </div>
                <div class="stat-pill stat-pill--mastery">
                  <svg class="stat-icon" fill="none" viewBox="0 0 14 14"><path
                    d="M2 7l3 3 7-7"
                    stroke="currentColor"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                  /></svg>
                  <span>Mastery</span>
                  <strong>{{ course.mastery || 0 }}%</strong>
                </div>
              </div>
              <div class="mastery-bar">
                <div class="mastery-bar__track">
                  <div class="mastery-bar__fill" :style="{ width: (course.mastery || 0) + '%', background: pathColor(course.path) }" />
                </div>
                <span class="mastery-bar__lbl">Mastery {{ course.mastery || 0 }}%</span>
              </div>
            </div>
            <div class="course-card__action">
              <v-btn
                class="btn-start"
                :class="{ 'btn-start--done': course.progress === 100 }"
                data-testid="learning-home-open-course"
                :disabled="openingCourseId !== ''"
                :loading="openingCourseId === course.id"
                size="large"
                :style="{ '--accent': pathColor(course.path) }"
                @click.stop="openCourse(course.id)"
              >
                <svg v-if="openingCourseId !== course.id" class="btn-icon" fill="none" viewBox="0 0 20 20"><path d="M6 4l11 6-11 6V4z" fill="currentColor" /></svg>
                {{ openingCourseId === course.id ? 'Opening...' : (course.progress === 0 ? 'Start Learning' : (course.progress === 100 ? 'View Review' : 'Continue')) }}
              </v-btn>
            </div>
          </div>

          <div v-if="todayCourses.length === 0" class="course-cards__empty">
            <svg class="empty-art" fill="none" viewBox="0 0 80 80">
              <circle
                cx="40"
                cy="40"
                fill="rgba(232,99,74,0.06)"
                r="36"
                stroke="rgba(232,99,74,0.15)"
                stroke-width="2"
              />
              <path d="M28 30h24M28 40h18M28 50h12" stroke="rgba(232,99,74,0.3)" stroke-linecap="round" stroke-width="3" />
              <circle cx="56" cy="50" fill="rgba(232,99,74,0.15)" r="8" />
              <path d="M53 50h6M56 47v6" stroke="rgba(232,99,74,0.5)" stroke-linecap="round" stroke-width="2" />
            </svg>
            <p class="empty-title">No courses yet</p>
            <p class="empty-sub">Refresh page to load today's learning plan</p>
          </div>
        </div>
      </v-col>

      <v-col cols="12" lg="4">
        <div class="section-header">
          <div class="section-header__title">
            <div class="section-header__icon section-header__icon--review">
              <svg fill="none" viewBox="0 0 20 20"><path d="M10 3C10 3 5 7 5 11C5 13.8 7.2 16 10 16.5C12.8 16 15 13.8 15 11C15 7 10 3 10 3Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5" /><path d="M10 7v4l2.5 1.5" stroke="#E8634A" stroke-linecap="round" stroke-width="1.5" /></svg>
            </div>
            <span>Today's Review</span>
            <v-chip
              v-if="pendingReviews.length > 0"
              class="ml-2"
              color="orange"
              size="x-small"
              variant="flat"
            >{{ pendingReviews.length }}</v-chip>
          </div>
          <p class="section-header__sub">Sorted by urgency, prioritize red alerts</p>
        </div>

        <div class="review-cards">
          <div
            v-for="(item, ridx) in pendingReviews"
            :key="item.id"
            class="review-card"
            :class="[`review-card--${item.priority || 'normal'}`, { 'review-card--urgent': item.priority === 'high' }]"
            :style="{ '--entrance-delay': ridx * 50 + 'ms' }"
          >
            <div class="review-card__icon" :title="item.priority === 'high' ? 'Based on forgetting curve, this needs urgent review' : 'Regular review item, review as scheduled'">
              <svg v-if="item.priority === 'high'" fill="none" viewBox="0 0 20 20"><path d="M10 2L12.4 7.3L18 8.2L14 12.3L14.9 18L10 15.3L5.1 18L6 12.3L2 8.2L7.6 7.3L10 2Z" fill="#E8634A" /></svg>
              <svg v-else fill="none" viewBox="0 0 20 20"><circle
                cx="10"
                cy="10"
                r="7"
                stroke="#4A90D9"
                stroke-width="1.5"
              /><path d="M10 6.5v4l2.5 1.5" stroke="#4A90D9" stroke-linecap="round" stroke-width="1.5" /></svg>
            </div>
            <div class="review-card__body">
              <p class="review-card__title">{{ item.title }}</p>
              <p class="review-card__reason">{{ item.reason }}</p>
              <div class="review-card__due">
                <svg class="due-icon" fill="none" viewBox="0 0 14 14"><circle
                  cx="7"
                  cy="7"
                  r="6"
                  stroke="currentColor"
                  stroke-width="1.5"
                /><path d="M7 4v3.5l2 1" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" /></svg>
                <span>Due: {{ item.dueLabel }}</span>
                <span v-if="item.priority === 'high'" class="urgent-tag" title="Forgetting curve shows this is at critical point, please prioritize">Urgent</span>
                <span v-else class="normal-tag" title="Review on time, no need to rush">Normal</span>
              </div>
            </div>
            <v-btn
              class="btn-complete"
              :color="item.priority === 'high' ? 'error' : 'orange'"
              :data-testid="`learning-home-complete-review-${item.id}`"
              :disabled="completingReviewId !== ''"
              :loading="completingReviewId === item.id"
              size="small"
              :title="item.priority === 'high' ? 'Click to confirm this review is complete' : 'Click to confirm this item has been reviewed'"
              variant="flat"
              @click="handleCompleteReview(item.id)"
            >
              {{ completingReviewId === item.id ? 'Processing...' : 'Complete' }}
            </v-btn>
          </div>

          <div v-if="pendingReviews.length === 0" class="review-cards__empty">
            <svg class="review-empty-icon" fill="none" viewBox="0 0 48 48">
              <circle
                cx="24"
                cy="24"
                fill="rgba(43,140,111,0.1)"
                r="20"
                stroke="rgba(43,140,111,0.25)"
                stroke-width="2"
              />
              <path
                d="M14 24l7 7 13-14"
                stroke="#2B8C6F"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2.5"
              />
            </svg>
            <p class="review-empty-title">Review queue cleared</p>
            <p class="review-empty-sub">Go to course page to progress a new module</p>
          </div>
        </div>

        <!-- Streak Card -->
        <v-card v-if="store.streakDays > 0" class="mt-3 streak-card" elevation="0">
          <div class="streak-card__glow" />
          <div class="streak-card__top-accent" />
          <div class="streak-card__body">
            <div class="streak-card__flame-wrap">
              <svg class="streak-flame" fill="none" viewBox="0 0 24 24">
                <path d="M12 2C12 2 7 7 7 12C7 15.5 9 18 12 19.5C15 18 17 15.5 17 12C17 7 12 2 12 2Z" fill="#F5A623" />
                <path d="M12 8C12 8 9.5 11 9.5 13.5C9.5 15.4 10.7 17 12 17.5C13.3 17 14.5 15.4 14.5 13.5C14.5 11 12 8 12 8Z" fill="#FF5722" />
                <path d="M12 12.5C12 12.5 10.8 14 10.8 15C10.8 15.8 11.4 16.4 12 16.5C12.6 16.4 13.2 15.8 13.2 15C13.2 14 12 12.5 12 12.5Z" fill="#FFD54F" />
              </svg>
            </div>
            <div class="streak-card__info">
              <p class="streak-card__title">{{ store.streakDays }} Day Learning Streak</p>
              <p class="streak-card__sub">Keep the rhythm, progress is visible</p>
              <div class="streak-dots">
                <span v-for="n in 7" :key="n" class="streak-dot" :class="{ 'streak-dot--active': n <= (store.streakDays % 7 || 7) }" />
              </div>
            </div>
          </div>
        </v-card>

        <!-- Resume Card -->
        <v-card class="mt-3 resume-card" data-testid="learning-home-resume" elevation="0">
          <div class="resume-card__glow" />
          <div class="resume-card__shine" />
          <div class="resume-card__top-accent" />
          <v-card-title class="resume-card__title">
            <div class="resume-card__icon-wrap">
              <svg fill="none" viewBox="0 0 16 16"><path d="M4 3l9 5-9 5V3z" fill="white" /></svg>
            </div>
            <div>
              <span>Continue Learning</span>
              <div v-if="store.streakDays > 0" class="resume-card__streak">
                <svg class="mini-flame" fill="none" viewBox="0 0 12 12"><path d="M6 1C6 1 3 4 3 6.5C3 8.4 4.3 9.5 6 10C7.7 9.5 9 8.4 9 6.5C9 4 6 1 6 1Z" fill="#F5A623" /><path d="M6 5C6 5 4.5 6.5 4.5 7.5C4.5 8.3 5.2 9 6 9C6.8 9 7.5 8.3 7.5 7.5C7.5 6.5 6 5 6 5Z" fill="#FF5722" /></svg>
                {{ store.streakDays }} day streak
              </div>
            </div>
          </v-card-title>
          <v-card-text>
            <p class="resume-course-title"><strong>{{ store.focusCourse?.title || 'No focused course' }}</strong></p>
            <p class="resume-hint">{{ resumeHint }}</p>
            <div class="resume-progress">
              <div class="resume-progress__fill" :style="{ width: (store.focusCourse?.progress || 0) + '%' }" />
            </div>
            <p class="resume-progress-label">{{ store.focusCourse?.progress || 0 }}% completed</p>
            <v-btn
              block
              class="btn-resume"
              color="orange"
              data-testid="learning-home-resume-course"
              :disabled="!store.focusCourse?.id || openingCourseId !== ''"
              :loading="openingCourseId === store.focusCourse?.id"
              size="large"
              variant="flat"
              @click="openCourse(store.focusCourse?.id)"
            >
              <svg v-if="openingCourseId !== store.focusCourse?.id" fill="none" style="width:16px;height:16px;margin-right:4px" viewBox="0 0 20 20"><path d="M6 4l11 6-11 6V4z" fill="currentColor" /></svg>
              {{ openingCourseId === store.focusCourse?.id ? 'Opening...' : 'Continue' }}
            </v-btn>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Toast Notification -->
    <transition name="toast-fade">
      <aside v-if="toastText" class="toast">
        <svg fill="none" height="16" viewBox="0 0 24 24" width="16">
          <path d="M12 6v6l4 2m4-4a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" stroke-linecap="round" stroke-width="2" />
        </svg>
        {{ toastText }}
      </aside>
    </transition>
  </v-container>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useLearningHubStore } from '@/apps/learning-hub/stores/learningHub'
  import { fetchCourses, fetchDiscussionTopics, fetchHeatmap, fetchLearningDashboard, fetchQuiz, fetchReviewQueue, learningMeta, resetLearningHubMockSession, saveProgress } from '../services/mockApi'

  const store = useLearningHubStore()
  const router = useRouter()
  const toastText = ref('')
  let toastTimer = null
  const openCourseTimer = null

  // Loading states for anxious users
  const completingReviewId = ref('')
  const openingCourseId = ref('')

  function showToast (message, duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  const pathColorMap = {
    'System Improvement': { color: '#E8634A', bg: 'rgba(232,99,74,0.1)' },
    'Certification Prep': { color: '#4A90D9', bg: 'rgba(74,144,217,0.1)' },
    'Hobbies': { color: '#9C27B0', bg: 'rgba(156,39,176,0.1)' },
    'Career Advancement': { color: '#2B8C6F', bg: 'rgba(43,140,111,0.1)' },
    'default': { color: '#E8634A', bg: 'rgba(232,99,74,0.1)' },
  }

  function pathColor (path = '') {
    return pathColorMap[path]?.color || pathColorMap.default.color
  }

  function pathColorBg (path = '') {
    return pathColorMap[path]?.bg || pathColorMap.default.bg
  }

  const todayCourses = computed(() => {
    return (store.courses || [])
      .slice()
      .sort((left, right) => {
        const leftWeight = Number(left.reviewBacklog || 0) * 4 + (100 - Number(left.progress || 0))
        const rightWeight = Number(right.reviewBacklog || 0) * 4 + (100 - Number(right.progress || 0))
        return rightWeight - leftWeight
      })
      .slice(0, 8)
  })

  const pendingReviews = computed(() => (store.reviewQueue || []).filter(item => item.status !== 'done').slice(0, 6))

  const summaryCards = computed(() => [
    { label: 'Today\'s Courses', value: todayCourses.value.length, note: `Recommended to start with ${store.studyPath}`, icon: 'mdi-book-open-page-variant', iconColor: '#E8634A' },
    { label: 'To Review', value: pendingReviews.value.length, note: `Completed ${store.reviewCompletedCount} items today`, icon: 'mdi-sync', iconColor: '#4A90D9' },
    { label: 'Mastery', value: `${store.studyHealth.mastery}%`, note: `Overall progress ${store.studyHealth.progress}%`, icon: 'mdi-school', iconColor: '#2B8C6F' },
    { label: 'Weekly Challenge', value: `${store.challenge?.progress || 0}/${store.challenge?.target || 0}`, note: `${store.challenge?.daysLeft || 0} days left`, icon: 'mdi-trophy', iconColor: '#F5A623', accent: true },
  ])

  const resumeHint = computed(() => {
    const focus = store.focusCourse
    if (!focus) return 'Today\'s courses are listed on the left, select one to start.'
    return `${focus.path} · ${focus.progress}% completed · Push a bit more for progress`
  })

  const healthBannerClass = computed(() => {
    const h = store.studyHealth
    if (h.mastery >= 80) return 'health-banner--great'
    if (h.mastery >= 50) return 'health-banner--good'
    return 'health-banner--low'
  })

  const healthBannerTitle = computed(() => {
    const h = store.studyHealth
    if (h.mastery >= 80) return 'Learning status is excellent'
    if (h.mastery >= 50) return 'Learning progress is good'
    return 'Need to catch up'
  })

  const healthBannerSub = computed(() => {
    const h = store.studyHealth
    if (h.mastery >= 80) return 'Mastery leads peers, keep it up!'
    if (h.mastery >= 50) return 'Overall progress steadily advancing, keep going!'
    return 'Clear the review queue to activate learning rhythm.'
  })

  function nextModuleTitle (course = {}) {
    const module = (course.modules || []).find(item => item.status !== 'done')
    return module?.title || 'Course modules completed'
  }

  function openCourse (courseId = '') {
    if (!courseId) return
    if (openingCourseId.value) return
    openingCourseId.value = courseId
    store.startCourse(courseId)
    const course = store.courses?.find(c => c.id === courseId)
    showToast(course ? `Opening "${course.title}"...` : 'Opening course...')
    setTimeout(() => {
      router.push(`/apps/learning-hub/course/${courseId}`)
      setTimeout(() => {
        openingCourseId.value = ''
      }, 500)
    }, 300)
  }

  function handleCompleteReview (reviewId) {
    if (completingReviewId.value) return
    completingReviewId.value = reviewId
    const ok = store.completeReview(reviewId)
    if (!ok) {
      showToast(store.validationMessage || 'Failed to complete review item', 'error')
    }
    setTimeout(() => {
      completingReviewId.value = ''
    }, 400)
  }

  onMounted(async () => {
    await store.prepareEntry()
    checkFirstTimeUser()
  })

  // First-time user guide state
  const showGuide = ref(false)
  const guideDismissedKey = 'lh_guide_dismissed_v3'

  const currentGuideStep = computed(() => {
    if (!currentFocusContext.value) return 'Select course'
    return 'Continue learning'
  })

  // Feature intro strip state (newbie: inline, non-overlay)
  const introDismissed = ref(false)
  const introDismissedKey = 'lh_intro_dismissed_v1'

  function checkFirstTimeUser () {
    try {
      const dismissed = localStorage.getItem(guideDismissedKey)
      if (!dismissed) {
        showGuide.value = true
      }
      const intro = localStorage.getItem(introDismissedKey)
      if (intro) {
        introDismissed.value = true
      }
    } catch {}
  }

  function dismissGuide () {
    showGuide.value = false
    try {
      localStorage.setItem(guideDismissedKey, 'true')
    } catch {}
  }

  function dismissIntro () {
    introDismissed.value = true
    try {
      localStorage.setItem(introDismissedKey, 'true')
    } catch {}
  }

  // Elder Context: current focus course context for remembering where user left off
  const currentFocusContext = computed(() => {
    const focus = store.focusCourse
    if (!focus) return null
    return {
      id: focus.id,
      title: focus.title,
      progress: focus.progress || 0,
      mastery: focus.mastery || 0,
      reviewBacklog: focus.reviewBacklog || 0,
    }
  })
</script>

<style scoped>
.learning-home {
  position: relative;
  max-width: 1240px;
  margin: 0 auto;
  padding: 18px 14px 24px;
  background:
    radial-gradient(circle at 95% 5%, rgba(232, 99, 74, 0.08) 0%, transparent 40%),
    radial-gradient(circle at 5% 90%, rgba(74, 144, 217, 0.06) 0%, transparent 35%),
    radial-gradient(circle at 50% 0%, rgba(43, 140, 111, 0.05) 0%, transparent 50%),
    linear-gradient(180deg, #FFF9F6 0%, #FFFCF9 50%, #F7F4F0 100%);
  min-height: 100vh;
  overflow: hidden;
}

/* Background grid */
.bg-grid {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  background-image:
    linear-gradient(rgba(232,99,74,0.022) 1px, transparent 1px),
    linear-gradient(90deg, rgba(232,99,74,0.022) 1px, transparent 1px);
  background-size: 40px 40px;
  mask-image: radial-gradient(ellipse at center, black 0%, transparent 70%);
  -webkit-mask-image: radial-gradient(ellipse at center, black 0%, transparent 70%);
}

.bg-orb {
  position: fixed;
  border-radius: 50%;
  pointer-events: none;
  z-index: 0;
  animation: orb-float 8s ease-in-out infinite;
}

.bg-orb--1 {
  top: -80px;
  right: -80px;
  width: 320px;
  height: 320px;
  background: radial-gradient(circle, rgba(232,99,74,0.07) 0%, transparent 70%);
}

.bg-orb--2 {
  bottom: 40px;
  left: -60px;
  width: 240px;
  height: 240px;
  background: radial-gradient(circle, rgba(74,144,217,0.06) 0%, transparent 70%);
  animation-delay: -3s;
  animation-duration: 10s;
}

@keyframes orb-float {
  0%, 100% { transform: translate(0, 0) scale(1); }
  33% { transform: translate(8px, -12px) scale(1.03); }
  66% { transform: translate(-6px, 8px) scale(0.97); }
}

/* Alert */
.lh-alert {
  border-radius: 14px !important;
  border: 1px solid rgba(74,144,217,0.15) !important;
  font-size: 0.85rem !important;
  position: relative;
  z-index: 1;
}

/* Health Banner */
.health-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 20px;
  border-radius: 20px;
  margin-bottom: 20px;
  position: relative;
  z-index: 1;
  overflow: hidden;
  animation: slide-in 0.4s ease-out both;
}

@keyframes slide-in {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

.health-banner--great {
  background: linear-gradient(135deg, rgba(43,140,111,0.12) 0%, rgba(43,140,111,0.04) 100%);
  border: 1.5px solid rgba(43,140,111,0.25);
}

.health-banner--good {
  background: linear-gradient(135deg, rgba(74,144,217,0.1) 0%, rgba(74,144,217,0.04) 100%);
  border: 1.5px solid rgba(74,144,217,0.2);
}

.health-banner--low {
  background: linear-gradient(135deg, rgba(232,99,74,0.1) 0%, rgba(232,99,74,0.04) 100%);
  border: 1.5px solid rgba(232,99,74,0.2);
}

.health-banner__left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.health-banner__icon {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: rgba(255,255,255,0.7);
  flex-shrink: 0;
  animation: star-pulse 2s ease-in-out infinite;
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
}

.health-banner__icon svg { width: 20px; height: 20px; }
.health-banner--great .health-banner__icon svg { color: #2B8C6F; }
.health-banner--great .health-banner__icon { background: rgba(43,140,111,0.12); }
.health-banner--good .health-banner__icon svg { color: #4A90D9; }
.health-banner--good .health-banner__icon { background: rgba(74,144,217,0.12); }
.health-banner--low .health-banner__icon svg { color: #E8634A; }
.health-banner--low .health-banner__icon { background: rgba(232,99,74,0.12); }

@keyframes star-pulse {
  0%, 100% { transform: scale(1) rotate(0deg); }
  50% { transform: scale(1.12) rotate(5deg); }
}

.health-banner__title {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 800;
  color: #2B2420;
  letter-spacing: -0.01em;
}

.health-banner__sub {
  margin: 3px 0 0;
  font-size: 0.76rem;
  color: rgba(43,36,32,0.55);
}

.health-banner__stats {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-shrink: 0;
}

.health-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.health-stat__val {
  font-size: 1.05rem;
  font-weight: 900;
  color: #2B2420;
  letter-spacing: -0.02em;
  text-shadow: 0 1px 2px rgba(0,0,0,0.05);
}

.health-stat__lbl {
  font-size: 0.65rem;
  color: rgba(43,36,32,0.5);
  font-weight: 600;
  margin-top: 2px;
  letter-spacing: 0.02em;
}

.health-stat-div {
  width: 1px;
  height: 24px;
  background: rgba(43,36,32,0.12);
}

/* Hero */
.hero-header {
  position: relative;
  z-index: 1;
}

.hero-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px 5px 6px;
  border-radius: 999px;
  background: rgba(232,99,74,0.08);
  border: 1px solid rgba(232,99,74,0.18);
  color: #E8634A;
  font-size: 0.74rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  margin-bottom: 10px;
  box-shadow: 0 2px 8px rgba(232,99,74,0.1);
}

.hero-badge__icon {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  background: rgba(232,99,74,0.15);
  border-radius: 6px;
}

.hero-badge__icon svg {
  width: 14px;
  height: 14px;
  color: #E8634A;
  animation: star-spin 8s linear infinite;
}

.hero-badge__text {
  color: #E8634A;
}

.hero-badge__edu {
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  background: rgba(43,140,111,0.12);
  border-radius: 5px;
}

.hero-badge__edu svg {
  width: 12px;
  height: 12px;
  color: #2B8C6F;
}

@keyframes star-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.page-title {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  font-size: 1.85rem;
  font-weight: 900;
  color: #2B2420;
  letter-spacing: -0.02em;
  line-height: 1.15;
}

.page-title__icon {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(232,99,74,0.12), rgba(74,144,217,0.1));
  border: 1px solid rgba(232,99,74,0.15);
  animation: title-icon-pulse 3s ease-in-out infinite;
}

.page-title__icon svg {
  width: 22px;
  height: 22px;
  color: #E8634A;
}

@keyframes title-icon-pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.08); }
}

.hero-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  flex-wrap: wrap;
}

.hero-meta__item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.82rem;
  color: rgba(43,36,32,0.5);
  font-weight: 500;
}

.hero-meta__icon {
  width: 12px;
  height: 12px;
  color: #2B8C6F;
}

.hero-meta__sep {
  color: rgba(43,36,32,0.3);
}

.hero-meta__streak {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.75rem;
  font-weight: 700;
  color: #F5A623;
  background: rgba(245,166,35,0.1);
  border: 1px solid rgba(245,166,35,0.25);
  padding: 2px 8px;
  border-radius: 999px;
}

.hero-meta__streak-icon {
  width: 12px;
  height: 12px;
}

.header-actions {
  flex-shrink: 0;
  position: relative;
  z-index: 1;
}

.header-actions .v-btn:focus-visible {
  outline: 2.5px solid #FF5722;
  outline-offset: 3px;
  box-shadow: 0 0 0 5px rgba(255,112,67,0.25) !important;
}

/* Buttons */
.btn-challenge {
  background: linear-gradient(135deg, #FF7043 0%, #FF5722 100%) !important;
  color: white !important;
  font-weight: 600;
  border-radius: 999px !important;
  box-shadow: 0 3px 12px rgba(255,112,67,0.35) !important;
  min-height: 44px !important;
}

.btn-challenge:focus-visible {
  outline: 2.5px solid #FF5722;
  outline-offset: 3px;
  box-shadow: 0 0 0 5px rgba(255,112,67,0.25) !important;
}

.btn-complete {
  font-weight: 700 !important;
  border-radius: 999px !important;
  font-size: 0.82rem !important;
  min-height: 44px !important;
  min-width: 72px !important;
  padding: 0 16px !important;
}

.btn-complete:focus-visible {
  outline: 2.5px solid #E8634A;
  outline-offset: 3px;
  box-shadow: 0 0 0 5px rgba(232,99,74,0.2) !important;
}

.btn-resume {
  background: linear-gradient(135deg, #FF7043 0%, #FF5722 100%) !important;
  color: white !important;
  font-weight: 700;
  font-size: 0.92rem;
  box-shadow: 0 4px 16px rgba(255,112,67,0.4);
  border-radius: 999px !important;
  height: 44px !important;
  transition: box-shadow 0.2s, transform 0.2s !important;
}

.btn-resume:hover:not(:disabled) {
  box-shadow: 0 6px 22px rgba(255,112,67,0.55) !important;
  transform: translateY(-2px);
}

.btn-resume:focus-visible {
  outline: 2.5px solid #FF5722;
  outline-offset: 3px;
  box-shadow: 0 0 0 5px rgba(255,112,67,0.25) !important;
}

/* Goal Strip */
.goal-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 24px;
  position: relative;
  z-index: 1;
}

.goal-card {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 18px 16px 18px 18px;
  border-radius: 20px;
  background: rgba(255,255,255,0.97);
  border: 1px solid rgba(232,99,74,0.08);
  box-shadow: 0 4px 20px rgba(232,99,74,0.07);
  overflow: hidden;
  transition: transform 0.24s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.24s;
  animation: goal-entrance 0.5s ease-out both;
}

@keyframes goal-entrance {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}

.goal-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 10px 32px rgba(232,99,74,0.14);
}

.goal-card:focus-visible {
  outline: 2.5px solid #E8634A;
  outline-offset: 2px;
}

.goal-card--1 { animation-delay: 0ms; }
.goal-card--2 { animation-delay: 60ms; }
.goal-card--3 { animation-delay: 120ms; }
.goal-card--4 { animation-delay: 180ms; }

.goal-card__accent-bar {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
}

.goal-card--1 .goal-card__accent-bar { background: linear-gradient(90deg, #E8634A, #FF7043); }
.goal-card--2 .goal-card__accent-bar { background: linear-gradient(90deg, #4A90D9, #6BA3E0); }
.goal-card--3 .goal-card__accent-bar { background: linear-gradient(90deg, #2B8C6F, #4CAF82); }
.goal-card--4 .goal-card__accent-bar { background: linear-gradient(90deg, #F5A623, #FFC107); }

.goal-card--1 .goal-card__icon-wrap { background: rgba(232,99,74,0.12); }
.goal-card--2 .goal-card__icon-wrap { background: rgba(74,144,217,0.12); }
.goal-card--3 .goal-card__icon-wrap { background: rgba(43,140,111,0.12); }
.goal-card--4 .goal-card__icon-wrap { background: rgba(245,166,35,0.12); }

.goal-card__icon-wrap {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  flex-shrink: 0;
}

.goal-card__body {
  flex: 1;
  min-width: 0;
}

.goal-card__label {
  display: block;
  font-size: 0.72rem;
  color: rgba(43,36,32,0.5);
  font-weight: 600;
  letter-spacing: 0.03em;
}

.goal-card__value {
  display: block;
  margin-top: 5px;
  font-size: 1.55rem;
  font-weight: 900;
  line-height: 1;
  color: #2B2420;
  letter-spacing: -0.03em;
  text-shadow: 0 1px 3px rgba(0,0,0,0.06);
}

.goal-card__note {
  margin: 5px 0 0;
  font-size: 0.7rem;
  color: rgba(43,36,32,0.45);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.goal-card__done-badge {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #2B8C6F;
  display: grid;
  place-items: center;
}

.goal-card__done-badge svg { width: 10px; height: 10px; }

/* Section Header */
.section-header {
  margin-bottom: 16px;
  position: relative;
  z-index: 1;
}

.section-header__title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 1.05rem;
  font-weight: 800;
  color: #2B2420;
  letter-spacing: -0.01em;
}

.section-header__icon {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(232,99,74,0.12), rgba(232,99,74,0.06));
  border: 1px solid rgba(232,99,74,0.18);
  box-shadow: 0 2px 6px rgba(232,99,74,0.1);
}

.section-header__icon svg { width: 16px; height: 16px; color: #E8634A; }
.section-header__icon--review { background: linear-gradient(135deg, rgba(74,144,217,0.12), rgba(74,144,217,0.06)); border-color: rgba(74,144,217,0.18); box-shadow: 0 2px 6px rgba(74,144,217,0.1); }
.section-header__icon--review svg { color: #4A90D9; }

.section-header__count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 5px;
  border-radius: 999px;
  background: rgba(232,99,74,0.1);
  border: 1px solid rgba(232,99,74,0.2);
  color: #E8634A;
  font-size: 0.68rem;
  font-weight: 800;
  margin-left: 2px;
}

.section-header__sub {
  margin: 5px 0 0;
  font-size: 0.8rem;
  color: rgba(43,36,32,0.45);
}

/* Course Cards */
.course-cards {
  display: flex;
  flex-direction: column;
  gap: 14px;
  position: relative;
  z-index: 1;
}

.course-card {
  position: relative;
  display: flex;
  align-items: stretch;
  background: rgba(255,255,255,0.97);
  border-radius: 20px;
  border: 1.5px solid rgba(0,0,0,0.06);
  box-shadow: 0 4px 24px rgba(0,0,0,0.06), 0 1px 4px rgba(0,0,0,0.04);
  overflow: hidden;
  cursor: pointer;
  transition: transform 0.26s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.26s, border-color 0.22s;
  animation: course-entrance 0.45s ease-out both;
  animation-delay: var(--entrance-delay, 0ms);
}

@keyframes course-entrance {
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: translateY(0); }
}

.course-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 14px 44px rgba(0,0,0,0.12), 0 4px 12px rgba(0,0,0,0.06);
  border-color: var(--path-color, #E8634A);
}

.course-card:focus-visible {
  outline: 2.5px solid var(--path-color, #E8634A);
  outline-offset: 2px;
}

.course-card--highlight {
  background: linear-gradient(135deg, rgba(255,255,255,0.99) 0%, rgba(255,243,237,0.5) 100%);
}

.course-card--done { opacity: 0.85; }

.course-card__glow-dot {
  position: absolute;
  top: 12px;
  right: 14px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--path-color, #E8634A);
  opacity: 0.4;
  animation: glow-pulse 2s ease-in-out infinite;
}

@keyframes glow-pulse {
  0%, 100% { opacity: 0.3; transform: scale(1); }
  50% { opacity: 0.7; transform: scale(1.3); }
}

.course-card__accent-bar {
  position: absolute;
  top: 0;
  left: 0;
  width: 5px;
  height: 100%;
  background: linear-gradient(180deg, var(--path-color, #E8634A), color-mix(in srgb, var(--path-color, #E8634A) 60%, white));
  border-radius: 3px 0 0 3px;
}

.course-card__body {
  flex: 1;
  min-width: 0;
  padding: 18px 16px 14px 20px;
}

.course-card__header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
  gap: 10px;
}

.course-card__meta {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.course-card__path-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 9px;
  border-radius: 999px;
  border: 1px solid;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.path-badge__icon { width: 9px; height: 9px; }

.course-card__level {
  display: inline-block;
  padding: 3px 8px;
  border-radius: 999px;
  background: rgba(74,144,217,0.08);
  border: 1px solid rgba(74,144,217,0.18);
  color: #4A90D9;
  font-size: 0.66rem;
  font-weight: 600;
}

.course-card__done-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 3px 8px;
  border-radius: 999px;
  background: rgba(43,140,111,0.1);
  border: 1px solid rgba(43,140,111,0.25);
  color: #2B8C6F;
  font-size: 0.66rem;
  font-weight: 700;
}

.course-card__done-badge svg { width: 9px; height: 9px; }

.course-card__progress-ring {
  position: relative;
  width: 56px;
  height: 56px;
  flex-shrink: 0;
}

.course-card__progress-ring svg {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.ring-bg { stroke: rgba(0,0,0,0.06); }

.ring-fill {
  stroke: var(--path-color, #E8634A);
  stroke-linecap: round;
  transition: stroke-dasharray 0.6s ease;
  filter: drop-shadow(0 0 6px color-mix(in srgb, var(--path-color, #E8634A) 60%, transparent));
  animation: ring-glow 2s ease-in-out infinite;
}

@keyframes ring-glow {
  0%, 100% { filter: drop-shadow(0 0 4px color-mix(in srgb, var(--path-color, #E8634A) 50%, transparent)); }
  50% { filter: drop-shadow(0 0 10px color-mix(in srgb, var(--path-color, #E8634A) 70%, transparent)); }
}

.ring-text {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-size: 0.7rem;
  font-weight: 800;
  color: var(--path-color, #E8634A);
  letter-spacing: -0.02em;
}

.course-card__title {
  margin: 0 0 8px;
  font-weight: 800;
  font-size: 1.08rem;
  color: #2B2420;
  letter-spacing: -0.01em;
  line-height: 1.3;
}

.course-card__next {
  display: flex;
  align-items: center;
  gap: 5px;
  margin: 0 0 14px;
  font-size: 0.78rem;
  color: rgba(43,36,32,0.55);
  font-weight: 500;
}

.next-icon {
  width: 14px;
  height: 14px;
  color: var(--path-color, #E8634A);
  flex-shrink: 0;
}

.course-card__stats {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.stat-pill {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(43,36,32,0.04);
  border: 1px solid rgba(43,36,32,0.08);
  font-size: 0.66rem;
  color: rgba(43,36,32,0.5);
  font-weight: 500;
  transition: transform 0.2s, box-shadow 0.2s;
}

.stat-pill:hover {
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
}

.stat-pill strong {
  font-size: 0.76rem;
  font-weight: 700;
  color: #2B2420;
}

.stat-icon { width: 12px; height: 12px; flex-shrink: 0; }

.stat-pill--review { color: #E8634A; }
.stat-pill--review .stat-icon { fill: #E8634A; }
.stat-pill--progress { color: #4A90D9; }
.stat-pill--progress .stat-icon { stroke: #4A90D9; }
.stat-pill--mastery { color: #2B8C6F; background: rgba(43,140,111,0.08); border-color: rgba(43,140,111,0.2); }
.stat-pill--mastery .stat-icon { stroke: #2B8C6F; }

/* Mastery bar */
.mastery-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
}

.mastery-bar__track {
  flex: 1;
  height: 6px;
  border-radius: 999px;
  background: rgba(0,0,0,0.06);
  overflow: hidden;
  box-shadow: inset 0 1px 3px rgba(0,0,0,0.08);
}

.mastery-bar__fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.8s ease;
  opacity: 0.85;
  position: relative;
  background: linear-gradient(90deg, var(--path-color, #E8634A), color-mix(in srgb, var(--path-color, #E8634A) 70%, #FFB74D));
  box-shadow: 0 0 8px color-mix(in srgb, var(--path-color, #E8634A) 50%, transparent);
}

.mastery-bar__fill::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 50%;
  background: linear-gradient(180deg, rgba(255,255,255,0.3), transparent);
  border-radius: 999px 999px 0 0;
}

.mastery-bar__lbl {
  font-size: 0.65rem;
  color: rgba(43,36,32,0.4);
  font-weight: 600;
  white-space: nowrap;
  min-width: 68px;
  text-align: right;
}

.course-card__action {
  display: flex;
  align-items: center;
  padding: 16px 18px 16px 0;
  flex-shrink: 0;
}

/* Btn Start */
.btn-start {
  background: linear-gradient(135deg, var(--accent, #FF7043) 0%, color-mix(in srgb, var(--accent, #FF7043) 80%, #FF5722) 100%) !important;
  color: white !important;
  font-weight: 700;
  font-size: 0.88rem;
  box-shadow: 0 4px 16px rgba(0,0,0,0.15) !important;
  border-radius: 999px !important;
  padding: 0 20px !important;
  min-height: 44px !important;
  min-width: 120px !important;
  transition: box-shadow 0.2s, transform 0.2s, filter 0.2s !important;
  white-space: nowrap;
}

.btn-icon {
  width: 14px;
  height: 14px;
  margin-right: 4px;
  flex-shrink: 0;
}

.btn-start:hover {
  box-shadow: 0 6px 24px rgba(0,0,0,0.2) !important;
  transform: translateY(-2px);
  filter: brightness(1.05);
}

.btn-start:active {
  transform: translateY(0px);
  filter: brightness(0.95);
}

.btn-start:focus-visible {
  outline: 2.5px solid var(--accent, #FF7043);
  outline-offset: 3px;
  box-shadow: 0 0 0 5px rgba(255,112,67,0.25) !important;
}

.btn-start--done {
  background: linear-gradient(135deg, #2B8C6F 0%, #3CAF82 100%) !important;
}

/* Empty state */
.course-cards__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48px 24px;
  background: rgba(255,255,255,0.7);
  border-radius: 20px;
  border: 1px dashed rgba(232,99,74,0.2);
}

.empty-art { width: 80px; height: 80px; margin-bottom: 12px; }
.empty-title { margin: 0 0 4px; font-size: 1rem; font-weight: 700; color: rgba(43,36,32,0.6); }
.empty-sub { margin: 0; font-size: 0.82rem; color: rgba(43,36,32,0.4); }

/* Review Cards */
.review-cards {
  display: flex;
  flex-direction: column;
  gap: 10px;
  position: relative;
  z-index: 1;
}

.review-card {
  display: flex;
  align-items: center;
  gap: 12px;
  background: rgba(255,255,255,0.97);
  border-radius: 16px;
  border: 1.5px solid rgba(0,0,0,0.06);
  box-shadow: 0 2px 12px rgba(0,0,0,0.04);
  padding: 13px 14px;
  transition: transform 0.22s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.22s, border-color 0.2s;
  animation: review-entrance 0.4s ease-out both;
  animation-delay: var(--entrance-delay, 0ms);
}

@keyframes review-entrance {
  from { opacity: 0; transform: translateX(-10px); }
  to { opacity: 1; transform: translateX(0); }
}

.review-card:hover {
  transform: translateX(5px);
  box-shadow: 0 6px 20px rgba(0,0,0,0.08);
}

.review-card:focus-visible {
  outline: 2px solid #E8634A;
  outline-offset: 2px;
}

.review-card--high {
  border-color: rgba(232,99,74,0.2);
  background: linear-gradient(135deg, rgba(255,255,255,0.99) 0%, rgba(255,243,237,0.4) 100%);
}

.review-card--urgent {
  border-color: rgba(232,99,74,0.35);
  box-shadow: 0 4px 16px rgba(232,99,74,0.1);
}

.review-card__icon {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 12px;
  background: rgba(232,99,74,0.1);
  flex-shrink: 0;
}

.review-card__icon svg { width: 18px; height: 18px; }

.review-card__body {
  flex: 1;
  min-width: 0;
}

.review-card__title {
  margin: 0 0 3px;
  font-size: 0.85rem;
  font-weight: 700;
  color: #2B2420;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.review-card__reason {
  margin: 0 0 4px;
  font-size: 0.7rem;
  color: rgba(43,36,32,0.52);
}

.review-card__due {
  display: flex;
  align-items: center;
  gap: 4px;
}

.due-icon {
  width: 11px;
  height: 11px;
  color: rgba(43,36,32,0.4);
}

.review-card__due span {
  font-size: 0.68rem;
  color: rgba(43,36,32,0.4);
  font-weight: 500;
}

.urgent-tag {
  font-size: 0.6rem;
  font-weight: 800;
  color: #E8634A;
  background: rgba(232,99,74,0.12);
  border: 1px solid rgba(232,99,74,0.25);
  padding: 1px 5px;
  border-radius: 999px;
  margin-left: 4px;
  letter-spacing: 0.04em;
}

.normal-tag {
  font-size: 0.6rem;
  font-weight: 700;
  color: #4A90D9;
  background: rgba(74,144,217,0.1);
  border: 1px solid rgba(74,144,217,0.2);
  padding: 1px 5px;
  border-radius: 999px;
  margin-left: 4px;
  letter-spacing: 0.04em;
}

/* Review empty */
.review-cards__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 36px 20px;
  background: linear-gradient(180deg, rgba(255,255,255,0.98), rgba(240,253,244,0.6));
  border-radius: 18px;
  border: 1px solid rgba(43,140,111,0.2);
}

.review-empty-icon { width: 56px; height: 56px; margin-bottom: 10px; }
.review-empty-title { margin: 0 0 4px; font-size: 0.92rem; font-weight: 700; color: #2B8C6F; }
.review-empty-sub { margin: 0; font-size: 0.78rem; color: rgba(43,140,111,0.7); }

/* Streak Card */
.streak-card {
  position: relative;
  border-radius: 20px;
  border: 1.5px solid rgba(245,166,35,0.25);
  background: linear-gradient(135deg, rgba(255,255,255,0.98), rgba(255,250,235,0.7));
  overflow: hidden;
  margin-top: 14px;
}

.streak-card__glow {
  position: absolute;
  top: -20px;
  right: -20px;
  width: 100px;
  height: 100px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(245,166,35,0.2) 0%, transparent 70%);
  pointer-events: none;
}

.streak-card__top-accent {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, #F5A623, #FFD54F, #F5A623);
}

.streak-card__body {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px;
}

.streak-flame {
  width: 40px;
  height: 40px;
  animation: flame-bounce 1.5s ease-in-out infinite;
}

@keyframes flame-bounce {
  0%, 100% { transform: translateY(0) scale(1); }
  50% { transform: translateY(-3px) scale(1.05); }
}

.streak-card__title {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 800;
  color: #2B2420;
}

.streak-card__sub {
  margin: 3px 0 8px;
  font-size: 0.76rem;
  color: rgba(43,36,32,0.5);
}

.streak-dots {
  display: flex;
  gap: 4px;
}

.streak-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgba(245,166,35,0.2);
  border: 1px solid rgba(245,166,35,0.3);
  transition: background 0.3s;
}

.streak-dot--active {
  background: #F5A623;
  border-color: #F5A623;
  animation: dot-pop 0.3s ease-out;
}

@keyframes dot-pop {
  0% { transform: scale(0.7); }
  50% { transform: scale(1.2); }
  100% { transform: scale(1); }
}

/* Resume Card */
.resume-card {
  position: relative;
  border: 2px solid rgba(255,112,67,0.2);
  background: linear-gradient(135deg, rgba(255,255,255,0.98), rgba(255,243,237,0.7));
  border-radius: 20px;
  margin-top: 14px;
  overflow: hidden;
}

.resume-card__glow {
  position: absolute;
  top: -24px;
  right: -24px;
  width: 120px;
  height: 120px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255,112,67,0.2) 0%, transparent 70%);
  pointer-events: none;
}

.resume-card__shine {
  position: absolute;
  top: 0;
  left: -60%;
  width: 50%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent);
  transform: skewX(-15deg);
  pointer-events: none;
  animation: resume-shine 3s ease-in-out infinite;
}

@keyframes resume-shine {
  0% { left: -60%; }
  50%, 100% { left: 120%; }
}

.resume-card__title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 700;
  color: #2B2420;
  padding-bottom: 0;
}

.resume-card__icon-wrap {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 10px;
  background: linear-gradient(135deg, #FF7043, #FF5722);
  flex-shrink: 0;
}

.resume-course-title {
  margin: 0 0 5px;
  font-size: 1rem;
  font-weight: 700;
  color: #2B2420;
}

.resume-hint {
  margin: 0 0 12px;
  font-size: 0.8rem;
  color: rgba(43,36,32,0.5);
}

.resume-progress {
  height: 6px;
  border-radius: 999px;
  background: rgba(232,99,74,0.1);
  margin-bottom: 5px;
  overflow: hidden;
  box-shadow: inset 0 1px 3px rgba(0,0,0,0.06);
}

.resume-progress__fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #FF7043, #FF8A65, #FFB74D);
  transition: width 0.6s ease;
  position: relative;
  box-shadow: 0 0 8px rgba(255,112,67,0.4);
}

.resume-progress__fill::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 50%;
  background: linear-gradient(180deg, rgba(255,255,255,0.35), transparent);
  border-radius: 999px 999px 0 0;
}

.resume-progress-label {
  margin: 0 0 14px;
  font-size: 0.72rem;
  color: rgba(43,36,32,0.45);
  font-weight: 600;
}

.resume-card__streak {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.68rem;
  font-weight: 700;
  color: #F5A623;
  margin-top: 2px;
}

.mini-flame {
  width: 10px;
  height: 10px;
  animation: flame-flicker 0.8s ease-in-out infinite alternate;
}

@keyframes flame-flicker {
  from { transform: scaleY(1) scaleX(1); }
  to { transform: scaleY(1.1) scaleX(0.9); }
}

/* Responsive */
@media (max-width: 980px) {
  .goal-strip { grid-template-columns: 1fr 1fr; }
  .course-card { flex-direction: column; }
  .course-card__action { padding: 0 16px 16px; width: 100%; }
  .course-card__action .v-btn { width: 100%; }
  .health-banner { flex-direction: column; align-items: flex-start; }
  .health-banner__stats { width: 100%; justify-content: space-around; }
}

@media (max-width: 600px) {
  .goal-strip { grid-template-columns: 1fr; }
  .hero-meta { gap: 6px; }
}

/* Toast Notification */
.toast {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: linear-gradient(135deg, #E8634A, #FF7043);
  color: white;
  padding: 12px 20px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 4px 16px rgba(232, 99, 74, 0.4);
  z-index: 9999;
}

.toast-fade-enter-active,
.toast-fade-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(10px);
}

/* ===== First-time User Guide (Non-blocking) ===== */
.lh-guide-strip {
  position: sticky;
  top: 0;
  z-index: 50;
  margin-bottom: 12px;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(232, 99, 74, 0.18) 0%, rgba(232, 99, 74, 0.08) 100%);
  border: 1px solid rgba(232, 99, 74, 0.3);
  box-shadow: 0 4px 14px rgba(232, 99, 74, 0.1);
}

.guide-strip-inner {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
}

.guide-strip-icon {
  font-size: 24px;
  flex-shrink: 0;
}

.guide-strip-content {
  flex: 1;
}

.guide-strip-content strong {
  display: block;
  font-size: 18px;
  color: rgba(232, 99, 74, 0.92);
  font-weight: 700;
}

.guide-strip-content small {
  display: block;
  font-size: 14px;
  color: rgba(100, 70, 60, 0.75);
  margin-top: 2px;
}

.guide-strip-btn {
  border: 1px solid rgba(232, 99, 74, 0.25);
  border-radius: 10px;
  background: rgba(232, 99, 74, 0.08);
  color: rgba(232, 99, 74, 0.92);
  padding: 8px 16px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  min-height: 44px;
  flex-shrink: 0;
  transition: all 0.2s ease;
}

.guide-strip-btn:hover {
  background: rgba(232, 99, 74, 0.15);
}

/* ===== Top Progress Status Bar (elder) ===== */
.top-progress-bar {
  display: none;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 10px 20px;
  border-radius: 16px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.97), rgba(255, 249, 246, 0.95));
  border: 1.5px solid rgba(232, 99, 74, 0.2);
  box-shadow: 0 4px 20px rgba(232, 99, 74, 0.1);
  margin-bottom: 16px;
  position: relative;
  z-index: 1;
  animation: slide-in 0.3s ease-out;
}

.top-progress-bar--active {
  display: flex;
}

.top-progress-bar__left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.top-progress-bar__icon {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

.top-progress-bar__label {
  font-size: 0.7rem;
  font-weight: 700;
  color: #E8634A;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.top-progress-bar__title {
  font-size: 0.88rem;
  font-weight: 700;
  color: #2B2420;
}

.top-progress-bar__stats {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.top-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.top-stat__val {
  font-size: 0.9rem;
  font-weight: 800;
  color: #2B2420;
  letter-spacing: -0.02em;
}

.top-stat__lbl {
  font-size: 0.62rem;
  color: rgba(43, 36, 32, 0.5);
  font-weight: 600;
  margin-top: 1px;
}

.top-stat-div {
  width: 1px;
  height: 24px;
  background: rgba(232, 99, 74, 0.15);
}

/* ===== Feature Intro Strip (newbie) ===== */
.feature-intro-strip {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 18px;
  border-radius: 16px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.98), rgba(255, 249, 246, 0.9));
  border: 1.5px solid rgba(232, 99, 74, 0.2);
  box-shadow: 0 4px 20px rgba(232, 99, 74, 0.08);
  margin-bottom: 16px;
  position: relative;
  z-index: 1;
  animation: slide-in 0.35s ease-out;
}

.feature-intro-strip__icon {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: rgba(232, 99, 74, 0.08);
  border: 1px solid rgba(232, 99, 74, 0.15);
  flex-shrink: 0;
}

.feature-intro-strip__icon svg {
  width: 18px;
  height: 18px;
}

.feature-intro-strip__body {
  flex: 1;
  min-width: 0;
}

.feature-intro-strip__title {
  margin: 0;
  font-size: 0.82rem;
  font-weight: 800;
  color: #2B2420;
}

.feature-intro-strip__sub {
  margin: 2px 0 0;
  font-size: 0.72rem;
  color: rgba(43, 36, 32, 0.5);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.feature-intro-strip__actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}

.feature-intro-btn {
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s;
  font-family: inherit;
  min-height: 36px;
  padding: 0 14px;
}

.feature-intro-btn--primary {
  background: linear-gradient(135deg, #FF7043 0%, #FF5722 100%);
  border: none;
  color: white;
  box-shadow: 0 3px 12px rgba(255, 112, 67, 0.3);
}

.feature-intro-btn--primary:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 16px rgba(255, 112, 67, 0.4);
}

.feature-intro-btn--ghost {
  background: transparent;
  border: 1.5px solid rgba(232, 99, 74, 0.25);
  color: #E8634A;
}

.feature-intro-btn--ghost:hover {
  background: rgba(232, 99, 74, 0.06);
}
</style>
