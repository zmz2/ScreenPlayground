<template>
  <v-container class="py-6 planner-home" data-testid="tp-shell">
    <!-- Hero Header with gradient accent -->
    <section class="home-top mb-5">
      <div class="header-brand">
        <div class="brand-icon">
          <svg fill="none" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
            <rect
              fill="#0e9490"
              height="22"
              opacity="0.15"
              rx="3"
              width="28"
              x="2"
              y="6"
            />
            <rect
              height="22"
              rx="3"
              stroke="#0e9490"
              stroke-width="1.5"
              width="28"
              x="2"
              y="6"
            />
            <rect
              fill="#0e9490"
              height="2"
              rx="1"
              width="8"
              x="6"
              y="12"
            />
            <rect
              fill="#0e9490"
              height="2"
              opacity="0.6"
              rx="1"
              width="12"
              x="6"
              y="17"
            />
            <rect
              fill="#0e9490"
              height="2"
              opacity="0.4"
              rx="1"
              width="6"
              x="6"
              y="22"
            />
            <circle
              cx="22"
              cy="17"
              fill="#e87c5a"
              opacity="0.9"
              r="6"
            />
            <path
              d="M20 17l2 2 4-4"
              stroke="white"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="1.5"
            />
          </svg>
        </div>
        <div class="header-text">
          <h1 class="text-h5 font-weight-bold mb-1">TodayArrange tasks in executable order first</h1>
          <p class="text-body-2 mb-0" style="color: #475569;">
            Focus on priorities first, then Focus, then wrap up with Archive.
          </p>
        </div>
      </div>
      <div class="top-actions">
        <v-btn
          class="action-btn-primary"
          color="primary"
          data-testid="tp-add-task-trigger"
          min-height="44"
          variant="flat"
          @click="openQuickCreate"
        >
          <v-icon size="18" start>mdi-plus</v-icon>
          New Task
        </v-btn>
        <v-btn
          class="nav-btn"
          data-testid="tp-open-calendar"
          min-height="44"
          variant="text"
          @click="router.push('/apps/task-planner/calendar')"
        >
          <v-icon size="18" start>mdi-calendar</v-icon>
          Calendar
        </v-btn>
        <v-btn
          class="nav-btn"
          min-height="44"
          variant="text"
          @click="router.push('/apps/task-planner/review')"
        >
          <v-icon size="18" start>mdi-chart-line</v-icon>
          Weekly Review
        </v-btn>
        <v-btn
          class="nav-btn"
          data-testid="tp-open-recent-actions"
          min-height="44"
          variant="text"
          @click="router.push('/apps/task-planner/activity')"
        >
          <v-icon size="18" start>mdi-history</v-icon>
          Recent Activity
        </v-btn>
      </div>
    </section>

    <v-alert v-if="store.error" class="mb-3" type="error" variant="tonal">{{ store.error }}</v-alert>
    <v-alert v-if="store.validationMessage" class="mb-3" type="warning" variant="tonal">{{ store.validationMessage }}</v-alert>

    <!-- Context Status Bar -->
    <div v-if="showContextBar" class="context-status-bar mb-4">
      <div class="context-status-item" :class="{ 'status-active': store.focusTimer.running }">
        <span class="context-status-icon">⏱️</span>
        <span class="context-status-label">Focus</span>
        <span class="context-status-value">{{ store.focusTimer.running ? 'In Progress' : 'Not Started' }}</span>
      </div>
      <div class="context-status-divider" />
      <div class="context-status-item">
        <span class="context-status-icon">📋</span>
        <span class="context-status-label">Todo</span>
        <span class="context-status-value">{{ store.tasks.length }} items</span>
      </div>
      <div class="context-status-divider" />
      <div class="context-status-item" :class="{ 'status-warning': store.doingCount >= store.wipLimit }">
        <span class="context-status-icon">🔄</span>
        <span class="context-status-label">In Progress</span>
        <span class="context-status-value">{{ store.doingCount }}/{{ store.wipLimit }}</span>
      </div>
      <div class="context-status-divider" />
      <div class="context-status-item" :class="{ 'status-success': store.doneCount > 0 }">
        <span class="context-status-icon">✅</span>
        <span class="context-status-label">Completed</span>
        <span class="context-status-value">{{ store.doneCount }} items</span>
      </div>
      <button class="context-status-dismiss" type="button" @click="showContextBar = false">
        Hide
      </button>
    </div>

    <!-- Onboarding Guide Banner -->
    <v-expand-transition>
      <v-card v-if="showOnboarding" class="onboarding-card mb-4" elevation="0">
        <div class="onboarding-header">
          <div class="onboarding-badge">New User Guide</div>
          <h3 class="onboarding-title">Three-Step Task Planning</h3>
          <p class="onboarding-desc">Break complex tasks into three phases: Confirm, Focus, Wrap-up</p>
        </div>
        <div class="onboarding-steps">
          <div class="onboarding-step">
            <div class="step-number">1</div>
            <div class="step-content">
              <strong>Confirm Primary Task</strong>
              <span>Select a task from the left Todo list and set it to In Progress</span>
            </div>
          </div>
          <div class="onboarding-step">
            <div class="step-number">2</div>
            <div class="step-content">
              <strong>Start a Focus Time</strong>
              <span>Select a task and click StartFocus, stay focused during the timer</span>
            </div>
          </div>
          <div class="onboarding-step">
            <div class="step-number">3</div>
            <div class="step-content">
              <strong>Wrap Up and Clear</strong>
              <span>After completion, click Done and regularly Archive to keep the list clean</span>
            </div>
          </div>
        </div>
        <div class="onboarding-actions">
          <v-btn
            color="primary"
            min-height="44"
            variant="flat"
            @click="handleStartOnboarding"
          >
            Start Using
          </v-btn>
          <v-btn
            color="secondary"
            min-height="44"
            variant="text"
            @click="showOnboarding = false"
          >
            Later
          </v-btn>
        </div>
      </v-card>
    </v-expand-transition>

    <v-row class="mb-4" dense>
      <v-col cols="12" md="7">
        <v-card class="pa-4 h-100 quick-card" elevation="0">
          <div class="d-flex align-center justify-space-between flex-wrap gap-2 mb-4">
            <div class="section-header">
              <div class="section-icon">
                <v-icon color="primary" size="20">mdi-playlist-check</v-icon>
              </div>
              <div>
                <div class="text-subtitle-1 font-weight-bold">Task Entry</div>
                <div class="text-caption" style="color: #475569;">Split today into three steps for task execution</div>
              </div>
            </div>
            <v-tooltip location="bottom">
              <template #activator="{ props }">
                <v-chip
                  v-bind="props"
                  class="focus-chip"
                  color="primary"
                  size="small"
                  variant="tonal"
                >
                  <v-icon size="14" start>mdi-timer</v-icon>
                  Focus {{ store.focusMinutesToday }} min
                </v-chip>
              </template>
              <span>Today total Focus duration</span>
            </v-tooltip>
          </div>

          <div class="entry-grid">
            <article class="entry-card">
              <div class="entry-number">1</div>
              <div class="entry-content">
                <strong>Confirm Primary Task</strong>
                <p>{{ primaryTask ? primaryTask.title : 'No Todo yet. Add a new task.。' }}</p>
              </div>
              <v-btn
                v-if="primaryTask"
                class="entry-action-btn"
                color="primary"
                min-height="44"
                size="small"
                variant="tonal"
                @click="setTaskDoing(primaryTask.id)"
              >Set as In Progress</v-btn>
              <v-btn
                v-else
                class="entry-action-btn"
                color="primary"
                min-height="44"
                size="small"
                variant="tonal"
                @click="openQuickCreate"
              >New Task</v-btn>
            </article>

            <article class="entry-card">
              <div class="entry-number">2</div>
              <div class="entry-content">
                <strong>Start a Focus Time</strong>
                <p>{{ store.focusTimer.running ? 'Focus in progress. Duration will be counted after completion.' : 'Select a task to StartFocus.' }}</p>
              </div>
              <div class="d-flex flex-wrap gap-2">
                <v-btn
                  class="entry-action-btn"
                  color="primary"
                  data-testid="tp-start-focus"
                  :disabled="!focusTargetId || store.focusTimer.running"
                  min-height="44"
                  size="small"
                  variant="flat"
                  @click="handleStartFocus"
                >
                  <v-icon size="16" start>mdi-play</v-icon>
                  StartFocus
                </v-btn>
                <v-btn
                  class="entry-action-btn"
                  color="secondary"
                  data-testid="tp-complete-focus"
                  :disabled="!store.focusTimer.running"
                  min-height="44"
                  size="small"
                  variant="outlined"
                  @click="handleCompleteFocus"
                >
                  <v-icon size="16" start>mdi-check</v-icon>
                  Done
                </v-btn>
              </div>
            </article>

            <article class="entry-card">
              <div class="entry-number">3</div>
              <div class="entry-content">
                <strong>Wrap Up and ClearCompleted</strong>
                <p>Completed {{ store.doneCount }} items. Archiving keeps the list clean.</p>
              </div>
              <div class="d-flex flex-wrap gap-2">
                <v-btn
                  class="entry-action-btn"
                  color="success"
                  data-testid="tp-auto-archive"
                  :disabled="store.doneCount === 0"
                  min-height="44"
                  size="small"
                  variant="tonal"
                  @click="handleAutoArchive"
                >
                  <v-icon size="16" start>mdi-archive</v-icon>
                  Archive Done
                </v-btn>
                <v-btn
                  class="entry-action-btn"
                  color="secondary"
                  data-testid="tp-undo-action"
                  :disabled="store.actionHistory.length === 0"
                  min-height="44"
                  size="small"
                  variant="text"
                  @click="handleUndoAction"
                >
                  <v-icon size="16" start>mdi-undo</v-icon>
                  Undo
                </v-btn>
              </div>
            </article>
          </div>
        </v-card>
      </v-col>

      <v-col cols="12" md="5">
        <v-card class="pa-4 h-100 progress-card" elevation="0">
          <div class="text-subtitle-1 font-weight-bold mb-1 d-flex align-center gap-2">
            <v-icon color="primary" size="20">mdi-gauge</v-icon>
            Today Progress
          </div>
          <p class="text-caption mb-3" style="color: #94a3b8; margin-top: 0;">Data range: Today</p>
          <div class="metric-grid mb-3">
            <div class="metric-item">
              <div class="metric-icon metric-icon-total">
                <v-icon color="primary" size="16">mdi-format-list-checks</v-icon>
              </div>
              <div class="metric-content">
                <span>Total Tasks</span>
                <strong>{{ store.tasks.length }}</strong>
              </div>
            </div>
            <div class="metric-item" :class="{ 'wip-full': store.doingCount >= store.wipLimit }">
              <div class="metric-icon metric-icon-doing">
                <v-icon :color="store.doingCount >= store.wipLimit ? 'error' : 'warning'" size="16">mdi-progress-clock</v-icon>
              </div>
              <div class="metric-content">
                <span>In Progress</span>
                <strong>{{ store.doingCount }}/{{ store.wipLimit }}</strong>
              </div>
            </div>
            <div class="metric-item">
              <div class="metric-icon metric-icon-urgent">
                <v-icon color="error" size="16">mdi-alert-circle</v-icon>
              </div>
              <div class="metric-content">
                <span>Due Today</span>
                <strong>{{ store.dueSoon }}</strong>
              </div>
            </div>
            <div class="metric-item">
              <div class="metric-icon metric-icon-done">
                <v-icon color="success" size="16">mdi-check-circle</v-icon>
              </div>
              <div class="metric-content">
                <span>Completed</span>
                <strong>{{ store.doneCount }}</strong>
              </div>
            </div>
          </div>

          <v-select
            v-model="focusTargetId"
            data-testid="tp-focus-task-select"
            density="compact"
            item-title="title"
            item-value="id"
            :items="focusCandidates"
            label="Current Focus Task"
            prepend-inner-icon="mdi-target"
          />

          <div class="text-subtitle-2 mt-4 mb-2 d-flex align-center gap-2">
            <v-icon color="primary" size="16">mdi-fire</v-icon>
            Today Priority
            <v-tooltip location="right" text="High=Urgent Important, Med=Normal, Low=Can defer" width="220">
              <template #activator="{ props }">
                <v-icon v-bind="props" color="grey" size="14">mdi-help-circle-outline</v-icon>
              </template>
            </v-tooltip>
          </div>
          <v-alert v-if="urgentTasks.length === 0" density="compact" type="info" variant="tonal">
            No urgent tasks. Just proceed in Todo order.
          </v-alert>
          <div v-else class="urgent-list">
            <article v-for="task in urgentTasks" :key="task.id" class="urgent-item">
              <div class="urgent-indicator" :class="'priority-' + task.priority" />
              <div class="urgent-content">
                <strong>{{ task.title }}</strong>
                <div class="urgent-meta">
                  <v-tooltip location="top" :text="task.priority === 'High' ? 'Urgent & Important' : task.priority === 'Med' ? 'Normal Priority' : 'Can Defer'">
                    <template #activator="{ props }">
                      <v-chip v-bind="props" :color="priorityColor(task.priority)" size="x-small" variant="flat">{{ task.priority }}</v-chip>
                    </template>
                  </v-tooltip>
                  <span class="due-text">{{ task.due }}</span>
                </div>
              </div>
              <v-btn
                min-height="44"
                min-width="52"
                size="small"
                variant="text"
                @click="openTaskDetails(task.id)"
              >Details</v-btn>
            </article>
          </div>
        </v-card>
      </v-col>
    </v-row>

    <v-row align="center" class="mb-3" dense>
      <v-col cols="12" md="7">
        <v-text-field
          v-model="store.search"
          bg-color="white"
          clearable
          data-testid="tp-search-input"
          density="compact"
          label="Search Tasks"
          prepend-inner-icon="mdi-magnify"
          @update:model-value="store.setSearch"
        />
      </v-col>
      <v-col class="d-flex flex-wrap align-center gap-2" cols="12" md="5">
        <v-chip-group
          v-model="store.filter"
          selected-class="bg-primary text-white"
          @update:model-value="store.setFilter"
        >
          <v-chip value="all" variant="tonal">All</v-chip>
          <v-chip v-for="p in priorities" :key="p" :value="p" variant="tonal">{{ p }}</v-chip>
        </v-chip-group>
      </v-col>
    </v-row>

    <v-alert v-if="filteredTasks.length === 0" class="mb-4" type="info" variant="tonal">
      No matching tasks. Try broadening the filter.
    </v-alert>

    <v-row dense>
      <v-col cols="12" md="6">
        <v-card class="pa-4 lane-card lane-card-backlog" elevation="0">
          <div class="lane-header">
            <div class="lane-title">
              <div class="lane-indicator lane-indicator-backlog" />
              <h3 class="text-subtitle-1 font-weight-bold mb-0">To Start</h3>
            </div>
            <v-chip color="primary" size="small" variant="tonal">{{ backlogTasks.length }}</v-chip>
          </div>
          <div v-if="backlogTasks.length === 0" class="empty-state-box">
            <svg class="empty-state-icon" fill="none" viewBox="0 0 80 60" xmlns="http://www.w3.org/2000/svg">
              <rect
                fill="#f0fdfa"
                height="44"
                rx="6"
                stroke="#0e9490"
                stroke-dasharray="4 2"
                stroke-width="1.5"
                width="64"
                x="8"
                y="8"
              />
              <path
                d="M30 30h20M30 38h12"
                opacity="0.4"
                stroke="#0e9490"
                stroke-linecap="round"
                stroke-width="2"
              />
              <circle
                cx="58"
                cy="42"
                fill="#d1fae5"
                r="10"
                stroke="#10b981"
                stroke-width="1.5"
              />
              <path
                d="M54 42l3 3 6-6"
                stroke="#10b981"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="1.5"
              />
            </svg>
            <span class="empty-state-text">No tasks to start</span>
            <span class="empty-state-hint">Pick one from the right to Start</span>
          </div>
          <div v-else class="lane-list">
            <article
              v-for="(task, index) in backlogTasks"
              :key="task.id"
              class="lane-item"
              :data-testid="index === 0 ? 'tp-home-backlog-first' : undefined"
            >
              <div class="task-priority-bar" :class="'bar-' + task.priority" />
              <div class="task-content">
                <div class="d-flex align-center gap-2 mb-1">
                  <v-checkbox-btn
                    density="compact"
                    hide-details
                    :model-value="task.done"
                    @click="store.toggleTask(task.id)"
                  />
                  <v-tooltip location="top" :text="task.priority === 'High' ? 'Urgent & Important' : task.priority === 'Med' ? 'Normal Priority' : 'Can Defer'">
                    <template #activator="{ props }">
                      <v-chip
                        v-bind="props"
                        :color="priorityColor(task.priority)"
                        size="x-small"
                        variant="flat"
                      >{{ task.priority }}</v-chip>
                    </template>
                  </v-tooltip>
                </div>
                <strong class="task-title">{{ task.title }}</strong>
                <div class="task-meta">
                  <v-icon size="12">mdi-clock-outline</v-icon>
                  {{ task.due }}
                </div>
              </div>
              <div class="item-actions">
                <v-btn
                  color="primary"
                  min-height="44"
                  min-width="52"
                  size="small"
                  variant="flat"
                  @click="setTaskDoing(task.id)"
                >Start</v-btn>
                <v-btn
                  min-height="44"
                  min-width="52"
                  size="small"
                  variant="text"
                  @click="openTaskDetails(task.id)"
                >Details</v-btn>
              </div>
            </article>
          </div>
        </v-card>
      </v-col>

      <v-col cols="12" md="6">
        <v-card class="pa-4 lane-card lane-card-doing" elevation="0">
          <div class="lane-header">
            <div class="lane-title">
              <div class="lane-indicator lane-indicator-doing" />
              <h3 class="text-subtitle-1 font-weight-bold mb-0">In Progress</h3>
            </div>
            <v-chip color="warning" size="small" variant="tonal">{{ doingTasks.length }}</v-chip>
          </div>
          <div v-if="doingTasks.length === 0" class="empty-state-box">
            <svg class="empty-state-icon" fill="none" viewBox="0 0 80 60" xmlns="http://www.w3.org/2000/svg">
              <circle
                cx="40"
                cy="28"
                fill="#fef3c7"
                r="18"
                stroke="#f59e0b"
                stroke-width="1.5"
              />
              <path d="M40 20v10l6 4" stroke="#f59e0b" stroke-linecap="round" stroke-width="2" />
              <circle
                cx="60"
                cy="12"
                fill="#dbeafe"
                r="8"
                stroke="#3b82f6"
                stroke-width="1.5"
              />
              <path d="M57 12h6M60 9v6" stroke="#3b82f6" stroke-linecap="round" stroke-width="1.5" />
              <rect
                fill="#f8fafc"
                height="10"
                rx="3"
                stroke="#e2e8f0"
                stroke-width="1"
                width="60"
                x="10"
                y="42"
              />
            </svg>
            <span class="empty-state-text">No tasks in Progress</span>
            <span class="empty-state-hint">Pick one from the left to Start</span>
          </div>
          <div v-else class="lane-list">
            <article v-for="task in doingTasks" :key="task.id" class="lane-item lane-item-doing">
              <div class="task-priority-bar" :class="'bar-' + task.priority" />
              <div class="task-content">
                <div class="d-flex align-center gap-2 mb-1">
                  <v-checkbox-btn
                    density="compact"
                    hide-details
                    :model-value="task.done"
                    @click="store.toggleTask(task.id)"
                  />
                  <v-tooltip location="top" :text="task.priority === 'High' ? 'Urgent & Important' : task.priority === 'Med' ? 'Normal Priority' : 'Can Defer'">
                    <template #activator="{ props }">
                      <v-chip
                        v-bind="props"
                        :color="priorityColor(task.priority)"
                        size="x-small"
                        variant="flat"
                      >{{ task.priority }}</v-chip>
                    </template>
                  </v-tooltip>
                </div>
                <strong class="task-title">{{ task.title }}</strong>
                <div class="task-meta">
                  <v-icon size="12">mdi-clock-outline</v-icon>
                  {{ task.due }}
                </div>
              </div>
              <div class="item-actions">
                <v-btn
                  color="success"
                  min-height="44"
                  min-width="52"
                  size="small"
                  variant="flat"
                  @click="setTaskDone(task.id)"
                >
                  <v-icon size="16" start>mdi-check</v-icon>
                  Done
                </v-btn>
                <v-btn
                  :disabled="store.focusTimer.running"
                  min-height="44"
                  min-width="52"
                  size="small"
                  variant="outlined"
                  @click="handleStartFocusFor(task.id)"
                >
                  <v-icon size="16" start>mdi-timer</v-icon>
                  Focus
                </v-btn>
              </div>
            </article>
          </div>

          <div v-if="doneTasks.length > 0" class="d-flex align-center justify-space-between mt-4 done-footer">
            <div class="text-caption" style="color: #475569;">
              <v-icon class="mr-1" size="14">mdi-check-circle</v-icon>
              Done Today {{ doneTasks.length }} items
            </div>
            <v-btn min-height="44" size="small" variant="text" @click="router.push('/apps/task-planner/review')">
              Go to Weekly Review
              <v-icon end size="14">mdi-arrow-right</v-icon>
            </v-btn>
          </div>
        </v-card>
      </v-col>
    </v-row>

    <!-- Advanced Tools Card -->
    <v-card class="pa-4 mb-4 advanced-tools-card" elevation="0">
      <div class="d-flex align-center justify-space-between mb-3">
        <div class="section-header">
          <div class="section-icon">
            <v-icon color="primary" size="20">mdi-tools</v-icon>
          </div>
          <div>
            <div class="text-subtitle-1 font-weight-bold">Advanced Tools</div>
            <div class="text-caption" style="color: #475569;">Sort, WIP limit, suggestions, templates, bulk ops, saved views</div>
          </div>
        </div>
      </div>

      <v-row dense>
        <v-col cols="12" md="4">
          <div class="text-caption mb-1" style="color: #475569;">Sort & WIP Limit</div>
          <v-select
            v-model="sortByValue"
            data-testid="tp-sort-select"
            density="compact"
            hide-details
            :items="sortOptions"
            label="Sort By"
            @update:model-value="store.setSort(sortByValue)"
          />
          <div class="d-flex gap-2 mt-2">
            <v-text-field
              v-model.number="wipValue"
              data-testid="tp-wip-input"
              density="compact"
              hide-details
              label="WIP Limit"
              min="1"
              max="8"
              style="max-width: 120px;"
              type="number"
            />
            <v-btn
              color="primary"
              data-testid="tp-set-wip"
              min-height="44"
              size="small"
              variant="tonal"
              @click="store.setWipLimit(wipValue)"
            >Set WIP</v-btn>
          </div>
        </v-col>

        <v-col cols="12" md="4">
          <div class="text-caption mb-1" style="color: #475569;">Suggestions & Templates</div>
          <div class="d-flex flex-wrap gap-2">
            <v-btn
              color="primary"
              data-testid="tp-view-suggestions"
              min-height="44"
              size="small"
              variant="tonal"
              @click="store.viewTodaySuggestions()"
            >
              <v-icon size="16" start>mdi-lightbulb</v-icon>
              View Suggestions
            </v-btn>
            <v-btn
              color="secondary"
              data-testid="tp-accept-suggestion"
              :disabled="store.todaySuggestions.length === 0"
              min-height="44"
              size="small"
              variant="outlined"
              @click="handleAcceptTopSuggestion"
            >Accept Top</v-btn>
            <v-btn
              color="secondary"
              data-testid="tp-apply-template"
              min-height="44"
              size="small"
              variant="outlined"
              @click="store.applyTemplate('daily-default')"
            >Apply Template</v-btn>
          </div>
        </v-col>

        <v-col cols="12" md="4">
          <div class="text-caption mb-1" style="color: #475569;">Bulk Operations</div>
          <div class="d-flex flex-wrap gap-2">
            <v-btn
              color="warning"
              data-testid="tp-bulk-priority"
              :disabled="undoneTaskIds.length === 0"
              min-height="44"
              size="small"
              variant="tonal"
              @click="store.bulkSetPriority(undoneTaskIds, 'High')"
            >Bulk High Priority</v-btn>
            <v-btn
              color="success"
              data-testid="tp-bulk-complete"
              :disabled="highPriorityUndoneIds.length === 0"
              min-height="44"
              size="small"
              variant="flat"
              @click="store.bulkComplete(highPriorityUndoneIds)"
            >Bulk Complete High</v-btn>
            <v-btn
              color="secondary"
              data-testid="tp-bulk-backlog"
              :disabled="nonBacklogTaskIds.length === 0"
              min-height="44"
              size="small"
              variant="outlined"
              @click="store.bulkMoveBacklog(nonBacklogTaskIds)"
            >Bulk to Backlog</v-btn>
          </div>
        </v-col>
      </v-row>

      <v-divider class="my-3" />

      <v-row dense>
        <v-col cols="12" md="6">
          <div class="text-caption mb-1" style="color: #475569;">Saved View Management</div>
          <div class="d-flex flex-wrap gap-2 align-center">
            <v-text-field
              v-model="newViewName"
              data-testid="tp-view-name"
              density="compact"
              hide-details
              label="View Name"
              style="max-width: 180px;"
            />
            <v-btn
              color="primary"
              data-testid="tp-save-view"
              :disabled="!newViewName.trim()"
              min-height="44"
              size="small"
              variant="flat"
              @click="handleSaveView"
            >Save View</v-btn>
            <v-btn
              color="secondary"
              data-testid="tp-apply-view"
              :disabled="store.savedViews.length === 0"
              min-height="44"
              size="small"
              variant="tonal"
              @click="store.applySavedView(store.savedViews[0]?.id)"
            >Apply View</v-btn>
            <v-btn
              color="secondary"
              data-testid="tp-pin-view"
              :disabled="store.savedViews.length === 0"
              min-height="44"
              size="small"
              variant="outlined"
              @click="store.pinSavedView(store.savedViews[0]?.id)"
            >Pin View</v-btn>
          </div>
          <div class="text-caption mt-1" style="color: #94a3b8;">
            Saved: {{ store.savedViews.length }} | Pinned: {{ store.pinnedViewIds.length }} | Active: {{ store.activeSavedViewId ? 'Yes' : 'No' }}
          </div>
        </v-col>
        <v-col cols="12" md="6">
          <div class="text-caption mb-1" style="color: #475569;">Suggestion Status</div>
          <div class="text-body-2" style="color: #334155;">
            Suggestions viewed: {{ store.suggestionViewCount }} | Accepted: {{ store.suggestionAcceptCount }} | Timeline viewed: {{ store.timelineViewedCount }}
          </div>
        </v-col>
      </v-row>
    </v-card>

    <!-- Quick Create Modal -->
    <v-dialog v-model="quickCreateOpen" content-class="quick-create-dialog" max-width="460">
      <v-card class="pa-5" elevation="0">
        <div class="d-flex align-center justify-space-between mb-4">
          <div class="d-flex align-center">
            <v-icon class="mr-2" color="primary" size="20">mdi-plus-circle</v-icon>
            <span class="text-h6 font-weight-bold">New Task</span>
          </div>
          <v-btn
            icon
            min-height="44"
            size="small"
            variant="text"
            @click="quickCreateOpen = false"
          >
            <v-icon size="18">mdi-close</v-icon>
          </v-btn>
        </div>
        <v-text-field
          v-model="newTitle"
          autofocus
          bg-color="white"
          class="mb-3"
          data-testid="tp-new-task-title"
          density="comfortable"
          hide-details="auto"
          label="Task Title"
          placeholder="e.g. Confirm next week delivery list"
        />
        <div class="d-flex flex-wrap gap-3 mb-4">
          <v-select
            v-model="newPriority"
            density="compact"
            hide-details
            :items="priorities"
            label="Priority"
            style="min-width: 130px;"
          />
          <v-select
            v-model="newDue"
            density="compact"
            hide-details
            :items="dueOptions"
            label="Due Date"
            style="min-width: 130px;"
          />
        </div>
        <div class="d-flex justify-end gap-2">
          <v-btn min-height="44" size="small" variant="text" @click="quickCreateOpen = false">Cancel</v-btn>
          <v-btn
            color="primary"
            data-testid="tp-save-task"
            :disabled="!canCreate || store.submitting"
            min-height="44"
            size="small"
            variant="flat"
            @click="handleCreate"
          >
            {{ store.submitting ? 'Saving...' : 'Save Task' }}
          </v-btn>
        </div>
      </v-card>
    </v-dialog>

    <!-- Toast Notification -->
    <transition name="toast-fade">
      <aside v-if="toastText" class="toast">
        <v-icon class="mr-1" size="16">mdi-check-circle</v-icon>
        {{ toastText }}
      </aside>
    </transition>
  </v-container>
</template>

<script setup>
  import { computed, nextTick, onMounted, ref, watch } from 'vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'
  import { useTaskPlannerStore } from '@/apps/task-planner/stores/taskPlanner'

  // Empty state icon SVG (checklist with sparkles)
  const emptyStateIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" fill="none">
    <rect x="12" y="16" width="40" height="52" rx="4" fill="#e0f2fe" stroke="#0e9490" stroke-width="2"/>
    <rect x="18" y="26" width="20" height="3" rx="1.5" fill="#0e9490" opacity="0.4"/>
    <rect x="18" y="34" width="28" height="3" rx="1.5" fill="#0e9490" opacity="0.4"/>
    <rect x="18" y="42" width="24" height="3" rx="1.5" fill="#0e9490" opacity="0.4"/>
    <rect x="18" y="50" width="16" height="3" rx="1.5" fill="#0e9490" opacity="0.4"/>
    <circle cx="60" cy="24" r="12" fill="#fef3c7" stroke="#f59e0b" stroke-width="2"/>
    <path d="M56 24l3 3 5-6" stroke="#f59e0b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="66" cy="50" r="6" fill="#d1fae5"/>
    <circle cx="66" cy="50" r="3" fill="#10b981"/>
  </svg>`

  const router = useRouter()
  const store = useTaskPlannerStore()

  const priorities = ['High', 'Med', 'Low']
  const dueOptions = ['Today', 'Tomorrow', 'This Week', 'Next Week']

  const newTitle = ref('')
  const newPriority = ref('Med')
  const newDue = ref('This Week')
  const quickCreateOpen = ref(false)
  const focusTargetId = ref('')
  const toastText = ref('')
  const showOnboarding = ref(false)
  const showContextBar = ref(true)
  let toastTimer = null

  const sortOptions = ['recent', 'priority', 'status']
  const sortByValue = ref('recent')
  const wipValue = ref(3)
  const newViewName = ref('')

  const undoneTaskIds = computed(() => store.tasks.filter(t => !t.done).map(t => t.id))
  const highPriorityUndoneIds = computed(() => store.tasks.filter(t => t.priority === 'High' && !t.done).map(t => t.id))
  const nonBacklogTaskIds = computed(() => store.tasks.filter(t => t.status !== 'backlog').map(t => t.id))

  function handleAcceptTopSuggestion () {
    const top = store.todaySuggestions[0]
    if (top) {
      store.acceptTodaySuggestion(top.id)
    }
  }

  function handleSaveView () {
    const name = newViewName.value.trim()
    if (!name) return
    store.saveCurrentView(name, { statusesAny: ['backlog'], minPriority: 3 })
    newViewName.value = ''
  }

  function showToast (message, duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  onMounted(async () => {
    if (!store.sessionActive) {
      await store.startSession()
      return
    }
    if (store.tasks.length === 0) {
      await store.loadBoard()
    }
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/task-planner')) {
      store.endSession()
    }
  })

  const filteredTasks = computed(() => store.effectiveTasks)
  const backlogTasks = computed(() => (store.groupedByStatus.backlog || []).slice(0, 6))
  const doingTasks = computed(() => (store.groupedByStatus.doing || []).slice(0, 6))
  const doneTasks = computed(() => (store.groupedByStatus.done || []).slice(0, 8))
  const focusCandidates = computed(() =>
    store.tasks
      .filter(task => !task.done)
      .map(task => ({ id: task.id, title: task.title })),
  )
  const canCreate = computed(() => newTitle.value.trim().length > 0)
  const primaryTask = computed(() =>
    store.tasks.find(task => task.status === 'doing' && !task.done)
    || store.tasks.find(task => task.priority === 'High' && !task.done)
    || store.tasks.find(task => task.due === 'Today' && !task.done)
    || store.tasks.find(task => !task.done)
    || null,
  )
  const urgentTasks = computed(() =>
    store.tasks
      .filter(task => !task.done)
      .filter(task => task.priority === 'High' || task.due === 'Today' || task.status === 'doing')
      .slice(0, 4),
  )

  watch(focusCandidates, candidates => {
    const currentStillExists = candidates.some(item => item.id === focusTargetId.value)
    if (!currentStillExists) {
      focusTargetId.value = candidates[0]?.id || ''
    }
  }, { immediate: true })

  function priorityColor (priority) {
    if (priority === 'High') return 'error'
    if (priority === 'Med') return 'warning'
    return 'success'
  }

  async function handleCreate () {
    const result = await store.addTask({ title: newTitle.value, priority: newPriority.value, due: newDue.value })
    if (!result?.ok) return
    showToast('Task added')
    newTitle.value = ''
    quickCreateOpen.value = false
    focusTargetId.value = result.id || focusCandidates.value[0]?.id || ''
  }

  function openQuickCreate () {
    quickCreateOpen.value = true
  }

  function closeQuickCreate () {
    quickCreateOpen.value = false
  }

  function handleStartFocus () {
    const targetId = focusTargetId.value || focusCandidates.value[0]?.id || ''
    if (!targetId) return
    focusTargetId.value = targetId
    const ok = store.startFocusTimer(targetId)
    if (!ok) {
      showToast('Failed to start Focus timer. Please try again later', 'error')
    }
  }

  function handleStartFocusFor (taskId) {
    if (!taskId) return
    focusTargetId.value = taskId
    const ok = store.startFocusTimer(taskId)
    if (!ok) {
      showToast('Failed to start Focus timer. Please try again later', 'error')
    }
  }

  function handleCompleteFocus () {
    store.completeFocusTimer()
  }

  function handleAutoArchive () {
    store.autoArchiveDone()
  }

  function handleUndoAction () {
    store.undoLastAction()
  }

  function handleStartOnboarding () {
    showOnboarding.value = false
    openQuickCreate()
  }

  function setTaskDoing (taskId) {
    if (!taskId) return
    const ok = store.setStatus(taskId, 'doing')
    if (!ok) return
    showToast('Task started')
  }

  function setTaskDone (taskId) {
    if (!taskId) return
    const ok = store.setStatus(taskId, 'done')
    if (!ok) return
    showToast('Task completed')
  }

  function openTaskDetails (taskId) {
    if (!taskId) return
    router.push(`/apps/task-planner/task/${taskId}`)
  }
</script>

<style scoped>
.planner-home {
  max-width: 1320px;
}

/* Header Brand Section */
.home-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  padding-bottom: 18px;
  border-bottom: 1px solid rgba(100, 116, 139, 0.2);
  position: relative;
}

.home-top::after {
  content: '';
  position: absolute;
  bottom: -1px;
  left: 0;
  width: 120px;
  height: 2px;
  background: linear-gradient(90deg, #0e9490, #e87c5a);
  border-radius: 2px;
}

.header-brand {
  display: flex;
  align-items: center;
  gap: 14px;
}

.brand-icon {
  width: 48px;
  height: 48px;
  background: linear-gradient(135deg, rgba(14, 148, 144, 0.1), rgba(232, 124, 90, 0.08));
  border-radius: 12px;
  padding: 8px;
  border: 1px solid rgba(14, 148, 144, 0.2);
}

.brand-icon svg {
  width: 100%;
  height: 100%;
}

.header-text h1 {
  color: #0f172a;
}

.top-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

/* Primary Action Button */
.action-btn-primary {
  background: linear-gradient(135deg, #0e9490, #14b8a6) !important;
  color: white !important;
  box-shadow: 0 2px 8px rgba(14, 148, 144, 0.3);
}

.action-btn-primary:hover {
  box-shadow: 0 4px 12px rgba(14, 148, 144, 0.4) !important;
  transform: translateY(-1px);
}

/* Navigation Button - text style, consistent */
.nav-btn {
  color: #475569 !important;
  font-weight: 500;
}

.nav-btn:hover {
  color: #0e9490 !important;
  background: rgba(14, 148, 144, 0.08) !important;
}

.nav-btn .v-icon {
  color: #64748b;
}

.nav-btn:hover .v-icon {
  color: #0e9490;
}

/* Enhanced button focus states - 44px touch target */
:deep(.v-btn) {
  min-height: 44px;
  transition: transform 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
}

:deep(.v-btn):focus-visible {
  outline: 2px solid #0e9490;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(14, 148, 144, 0.2);
}

:deep(.v-btn:hover) {
  transform: translateY(-1px);
}

/* Section Header */
.section-header {
  display: flex;
  align-items: center;
  gap: 10px;
}

.section-icon {
  width: 36px;
  height: 36px;
  background: linear-gradient(135deg, rgba(14, 148, 144, 0.15), rgba(14, 148, 144, 0.05));
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Focus Chip */
.focus-chip {
  background: linear-gradient(135deg, rgba(14, 148, 144, 0.12), rgba(20, 184, 166, 0.08)) !important;
  border: 1px solid rgba(14, 148, 144, 0.25) !important;
}

/* Quick Card */
.quick-card {
  border: 1px solid rgba(14, 116, 144, 0.18);
  background: linear-gradient(145deg, rgba(14, 116, 144, 0.04), rgba(255, 255, 255, 0.98));
  border-radius: 16px;
  transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.quick-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(14, 116, 144, 0.12), 0 2px 8px rgba(0, 0, 0, 0.04);
  border-color: rgba(14, 116, 144, 0.3);
}

/* Entry Grid */
.entry-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.entry-card {
  border: 1px solid rgba(148, 163, 184, 0.25);
  border-radius: 14px;
  padding: 16px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(248, 250, 252, 0.5));
  display: flex;
  flex-direction: column;
  gap: 10px;
  transition: transform 0.25s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.25s ease, border-color 0.25s ease, background 0.25s ease;
  cursor: default;
  position: relative;
  overflow: hidden;
}

.entry-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, #0e9490, #14b8a6);
  opacity: 0;
  transition: opacity 0.25s ease;
}

.entry-card:hover {
  transform: translateY(-3px) scale(1.01);
  box-shadow: 0 12px 28px rgba(14, 116, 144, 0.12), 0 4px 10px rgba(0, 0, 0, 0.06);
  border-color: rgba(14, 116, 144, 0.4);
  background: #ffffff;
}

.entry-card:hover::before {
  opacity: 1;
}

.entry-number {
  width: 28px;
  height: 28px;
  background: linear-gradient(135deg, #0e9490, #14b8a6);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 14px;
  font-weight: 700;
}

.entry-content {
  flex: 1;
}

.entry-content strong {
  display: block;
  font-size: 14px;
  color: #1e293b;
  margin-bottom: 6px;
}

.entry-content p {
  margin: 0;
  font-size: 12px;
  color: #64748b;
  line-height: 1.5;
}

.entry-action-btn {
  margin-top: auto;
}

/* Progress Card */
.progress-card {
  border: 1px solid rgba(232, 124, 90, 0.15);
  background: linear-gradient(145deg, rgba(232, 124, 90, 0.03), rgba(255, 255, 255, 0.98));
  border-radius: 16px;
  transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.progress-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(232, 124, 90, 0.1), 0 2px 8px rgba(0, 0, 0, 0.04);
  border-color: rgba(232, 124, 90, 0.25);
}

/* Metric Grid */
.metric-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.metric-item {
  border: 1px solid rgba(148, 163, 184, 0.25);
  border-radius: 12px;
  padding: 12px;
  background: linear-gradient(135deg, #f8fafc, #ffffff);
  transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  gap: 10px;
}

.metric-item::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, #0e9490, #14b8a6);
  opacity: 0;
  transition: opacity 0.25s ease;
}

.metric-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.06);
  border-color: rgba(14, 116, 144, 0.3);
}

.metric-item:hover::before {
  opacity: 1;
}

.metric-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.metric-icon-total {
  background: rgba(14, 148, 144, 0.1);
}

.metric-icon-doing {
  background: rgba(245, 158, 11, 0.1);
}

.metric-icon-urgent {
  background: rgba(232, 124, 90, 0.1);
}

.metric-icon-done {
  background: rgba(16, 185, 129, 0.1);
}

.metric-item.wip-full .metric-icon-doing {
  background: rgba(239, 68, 68, 0.15);
  animation: wip-pulse 1.5s ease-in-out infinite;
}

.metric-item.wip-full .metric-content strong {
  color: #dc2626;
}

@keyframes wip-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}

.metric-content {
  flex: 1;
  min-width: 0;
}

.metric-content span {
  display: block;
  font-size: 11px;
  color: #64748b;
  font-weight: 500;
}

.metric-content strong {
  display: block;
  font-size: 20px;
  color: #0f172a;
  font-weight: 700;
  line-height: 1.2;
}

/* Urgent List */
.urgent-list {
  display: grid;
  gap: 8px;
}

.urgent-item {
  border: 1px solid rgba(148, 163, 184, 0.25);
  border-radius: 10px;
  background: linear-gradient(135deg, #f8fafc, #ffffff);
  padding: 10px 12px;
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: center;
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease, background 0.2s ease;
  position: relative;
}

.urgent-indicator {
  width: 4px;
  height: 100%;
  min-height: 36px;
  border-radius: 4px;
  position: absolute;
  left: 0;
  top: 0;
}

.urgent-indicator.priority-High {
  background: linear-gradient(180deg, #e87c5a, #f59e0b);
}

.urgent-indicator.priority-Med {
  background: linear-gradient(180deg, #f59e0b, #eab308);
}

.urgent-indicator.priority-Low {
  background: linear-gradient(180deg, #10b981, #14b8a6);
}

.urgent-content {
  flex: 1;
  min-width: 0;
  padding-left: 10px;
}

.urgent-content strong {
  display: block;
  font-size: 13px;
  color: #1e293b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.urgent-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
}

.due-text {
  font-size: 11px;
  color: #64748b;
}

/* Lane Cards */
.lane-card {
  height: 100%;
  border-radius: 16px;
  transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.lane-card-backlog {
  border: 1px solid rgba(14, 148, 144, 0.15);
  background: linear-gradient(145deg, rgba(14, 148, 144, 0.03), rgba(255, 255, 255, 0.98));
}

.lane-card-doing {
  border: 1px solid rgba(245, 158, 11, 0.15);
  background: linear-gradient(145deg, rgba(245, 158, 11, 0.03), rgba(255, 255, 255, 0.98));
}

.lane-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
}

.lane-card-backlog:hover {
  border-color: rgba(14, 148, 144, 0.3);
}

.lane-card-doing:hover {
  border-color: rgba(245, 158, 11, 0.3);
}

.lane-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.2);
}

.lane-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.lane-indicator {
  width: 4px;
  height: 20px;
  border-radius: 4px;
}

.lane-indicator-backlog {
  background: linear-gradient(180deg, #0e9490, #14b8a6);
}

.lane-indicator-doing {
  background: linear-gradient(180deg, #f59e0b, #eab308);
}

/* Lane List */
.lane-list {
  display: grid;
  gap: 10px;
}

.lane-item {
  border: 1px solid rgba(148, 163, 184, 0.25);
  border-radius: 12px;
  background: linear-gradient(135deg, #f8fafc, #ffffff);
  padding: 12px;
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
  transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease, background 0.25s ease;
  position: relative;
  overflow: hidden;
}

.task-priority-bar {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 4px;
}

.task-priority-bar.bar-High {
  background: linear-gradient(180deg, #e87c5a, #f59e0b);
}

.task-priority-bar.bar-Med {
  background: linear-gradient(180deg, #f59e0b, #eab308);
}

.task-priority-bar.bar-Low {
  background: linear-gradient(180deg, #10b981, #14b8a6);
}

.task-content {
  flex: 1;
  min-width: 0;
  padding-left: 10px;
}

.task-title {
  display: block;
  font-size: 14px;
  color: #1e293b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-top: 4px;
}

.task-meta {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 4px;
  font-size: 11px;
  color: #64748b;
}

.lane-item:hover {
  transform: translateX(4px);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.08);
  border-color: rgba(14, 116, 144, 0.3);
  background: #ffffff;
}

.lane-item-doing {
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.04), #ffffff);
}

.lane-item-doing:hover {
  border-color: rgba(245, 158, 11, 0.3);
}

.item-actions {
  display: grid;
  gap: 6px;
}

/* Done Footer */
.done-footer {
  padding-top: 12px;
  border-top: 1px solid rgba(148, 163, 184, 0.2);
}

/* Quick Create Dialog */
:deep(.quick-create-dialog) {
  border-radius: 20px !important;
}

:deep(.quick-create-dialog .v-card) {
  border-radius: 20px !important;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12), 0 2px 8px rgba(0, 0, 0, 0.06) !important;
}

/* Enhanced focus-visible states */
:deep(.v-btn):focus-visible {
  outline: 2px solid #0e9490;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(14, 148, 144, 0.2);
}

:deep(.v-text-field):focus-within,
:deep(.v-select):focus-within {
  box-shadow: 0 0 0 3px rgba(14, 148, 144, 0.15) !important;
  border-color: #0e9490 !important;
}

:deep(.v-text-field input),
:deep(.v-select input) {
  color: #1e293b;
}

/* Input field styling - clear interactive look */
:deep(.quick-create-dialog .v-text-field) {
  border-radius: 10px;
  background: #ffffff;
}

:deep(.quick-create-dialog .v-text-field .v-field) {
  border: 1.5px solid #cbd5e1 !important;
  border-radius: 10px;
  background: #ffffff;
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.04);
}

:deep(.quick-create-dialog .v-text-field .v-field:hover) {
  border-color: #94a3b8 !important;
}

:deep(.quick-create-dialog .v-text-field .v-field__input) {
  color: #1e293b;
  font-size: 15px;
}

:deep(.quick-create-dialog .v-text-field .v-field__input::placeholder) {
  color: #94a3b8 !important;
  opacity: 1;
}

:deep(.quick-create-dialog .v-text-field--focused .v-field) {
  border-color: #0e9490 !important;
  box-shadow: 0 0 0 3px rgba(14, 148, 144, 0.15), inset 0 1px 3px rgba(0, 0, 0, 0.04) !important;
}

:deep(.quick-create-dialog .v-select .v-field) {
  border: 1.5px solid #cbd5e1 !important;
  border-radius: 10px;
  background: #ffffff;
}

:deep(.quick-create-dialog .v-select .v-field:hover) {
  border-color: #94a3b8 !important;
}

/* Warmer warning colors */
:deep(.v-alert--variant.tonal[type="warning"]),
:deep(.v-alert[type="warning"]) {
  background-color: rgba(232, 124, 90, 0.1) !important;
  border-left: 3px solid #e87c5a;
}

:deep(.v-alert--variant.tonal[type="error"]),
:deep(.v-alert[type="error"]) {
  background-color: rgba(232, 124, 90, 0.1) !important;
  border-left: 3px solid #e87c5a;
}

/* Priority chip color override */
:deep(.v-chip.bg-error) {
  background-color: #e87c5a !important;
}

/* Empty state box */
.empty-state-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 28px 20px;
  background: linear-gradient(135deg, #f8fafc, rgba(248, 250, 252, 0.5));
  border: 1px dashed rgba(148, 163, 184, 0.4);
  border-radius: 14px;
  text-align: center;
  min-height: 140px;
}

.empty-state-box .empty-state-icon {
  width: 72px;
  height: 54px;
  margin-bottom: 12px;
  opacity: 0.85;
}

.empty-state-box .empty-state-text {
  color: #64748b;
  font-size: 13px;
  font-weight: 500;
}

.empty-state-box .empty-state-hint {
  color: #94a3b8;
  font-size: 12px;
  margin-top: 4px;
}

@media (max-width: 960px) {
  .home-top {
    flex-direction: column;
  }

  .header-brand {
    width: 100%;
  }

  .top-actions {
    width: 100%;
    justify-content: flex-start;
  }

  .entry-grid {
    grid-template-columns: 1fr;
  }

  .metric-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

/* Toast Notification */
.toast {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: linear-gradient(135deg, #0e9490, #14b8a6);
  color: white;
  padding: 12px 20px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 500;
  display: flex;
  align-items: center;
  box-shadow: 0 4px 16px rgba(14, 148, 144, 0.35);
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

/* Context Status Bar */
.context-status-bar {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px 20px;
  background: linear-gradient(135deg, rgba(14, 148, 144, 0.08) 0%, rgba(255, 255, 255, 0.98) 60%);
  border: 1px solid rgba(14, 148, 144, 0.15);
  border-radius: 14px;
  box-shadow: 0 2px 12px rgba(14, 148, 144, 0.08);
  flex-wrap: wrap;
}

.context-status-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.context-status-icon {
  font-size: 1rem;
}

.context-status-label {
  font-size: 0.75rem;
  font-weight: 600;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.context-status-value {
  font-size: 0.95rem;
  font-weight: 700;
  color: #0f172a;
}

.context-status-divider {
  width: 1px;
  height: 20px;
  background: rgba(14, 148, 144, 0.15);
}

.context-status-item.status-active .context-status-value {
  color: #0e9490;
  animation: status-pulse 1.5s ease-in-out infinite;
}

.context-status-item.status-warning .context-status-value {
  color: #f59e0b;
}

.context-status-item.status-success .context-status-value {
  color: #10b981;
}

@keyframes status-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}

.context-status-dismiss {
  margin-left: auto;
  padding: 6px 12px;
  border: none;
  background: rgba(14, 148, 144, 0.08);
  color: #64748b;
  border-radius: 8px;
  font-size: 0.75rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.context-status-dismiss:hover {
  background: rgba(14, 148, 144, 0.15);
  color: #0e9490;
}

/* Onboarding Card */
.onboarding-card {
  border: 1px solid rgba(14, 148, 144, 0.2);
  background: linear-gradient(145deg, rgba(14, 148, 144, 0.04), rgba(255, 255, 255, 0.98));
  border-radius: 16px;
  padding: 20px;
  animation: onboarding-slide-in 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes onboarding-slide-in {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

.onboarding-header {
  text-align: center;
  margin-bottom: 20px;
}

.onboarding-badge {
  display: inline-block;
  padding: 4px 14px;
  background: linear-gradient(135deg, #0e9490, #14b8a6);
  color: white;
  border-radius: 20px;
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  margin-bottom: 10px;
}

.onboarding-title {
  margin: 0 0 6px;
  font-size: 1.15rem;
  font-weight: 700;
  color: #0f172a;
}

.onboarding-desc {
  margin: 0;
  font-size: 0.88rem;
  color: #64748b;
}

.onboarding-steps {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 20px;
}

.onboarding-step {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px;
  background: rgba(255, 255, 255, 0.8);
  border: 1px solid rgba(14, 148, 144, 0.12);
  border-radius: 12px;
  transition: all 0.25s ease;
}

.onboarding-step:hover {
  background: rgba(255, 255, 255, 0.98);
  border-color: rgba(14, 148, 144, 0.25);
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(14, 148, 144, 0.1);
}

.step-number {
  width: 28px;
  height: 28px;
  background: linear-gradient(135deg, #0e9490, #14b8a6);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 0.85rem;
  font-weight: 700;
  flex-shrink: 0;
}

.step-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.step-content strong {
  font-size: 0.9rem;
  color: #0f172a;
  font-weight: 600;
}

.step-content span {
  font-size: 0.78rem;
  color: #64748b;
  line-height: 1.4;
}

.onboarding-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  padding-top: 8px;
  border-top: 1px solid rgba(14, 148, 144, 0.1);
}

@media (max-width: 768px) {
  .onboarding-steps {
    grid-template-columns: 1fr;
  }

  .context-status-bar {
    padding: 10px 14px;
    gap: 10px;
  }

  .context-status-dismiss {
    width: 100%;
    margin-top: 8px;
  }
}
</style>
