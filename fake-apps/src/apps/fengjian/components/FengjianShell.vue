<template>
  <section class="feng-shell" :class="`view-${activeView}`" data-testid="feng-shell">

    <!-- Guide Strip - Fixed Top Area -->
    <div v-if="!store.locked && showGuide" class="guide-strip" data-testid="feng-guide-strip">
      <div class="guide-strip-inner">
        <span class="guide-strip-icon">✉️</span>
        <div class="guide-strip-content">
          <strong>Fengjian Mail: Receive → Read → Process → Compose → Tag & Organize</strong>
          <small>Current Stage: {{ currentGuideStep }} | Unread emails bold | Stars for quick search</small>
        </div>
        <button class="guide-strip-btn" type="button" @click="dismissGuide">Dismiss</button>
      </div>
    </div>

    <section v-if="store.locked" class="lock-screen" data-testid="feng-lock-screen">
      <article class="lock-card">
        <h1>Fengjian</h1>
        <p>Enter password to view emails.</p>
        <input
          v-model="unlockPassword"
          data-testid="feng-unlock-input"
          placeholder="Enter unlock password"
          type="password"
          @keydown.enter="unlock"
        >
        <button data-testid="feng-unlock-btn" type="button" @click="unlock">Unlock</button>
        <small v-if="safeUnlockHint">Hint: {{ safeUnlockHint }}</small>
        <p v-if="store.unlockError" class="error-text">{{ store.unlockError }}</p>
      </article>
    </section>

    <nav v-if="!store.locked" class="route-switch" data-testid="feng-view-nav">
      <button class="route-switch-btn" :class="{ active: activeView === 'mail' }" type="button" @click="navigateToView('mail')">
        Inbox
      </button>
      <button class="route-switch-btn" :class="{ active: activeView === 'compose' }" type="button" @click="navigateToView('compose')">
        Compose
      </button>
      <button class="route-switch-btn" :class="{ active: activeView === 'settings' }" type="button" @click="navigateToView('settings')">
        Settings
      </button>
      <p class="route-switch-meta">Current: {{ activeViewLabel }}</p>
    </nav>

    <section v-if="!store.locked && activeView === 'mail'" class="mail-space">
      <aside class="sidebar" :class="{ open: sidebarOpen }">
        <div class="sidebar-head">
          <h2>Fengjian</h2>
          <button class="ghost" type="button" @click="sidebarOpen = false">Collapse</button>
        </div>

        <div class="section-block">
          <h3>Accounts</h3>
          <button
            v-for="account in store.accountOptions"
            :key="account.id"
            class="item-btn"
            :class="{ active: store.currentAccountId === account.id }"
            type="button"
            @click="selectAccount(account.id)"
          >
            <span>{{ account.label }}</span>
            <em v-if="account.id !== 'all'">{{ store.unreadCountByAccount.get(account.id) || 0 }}</em>
          </button>
        </div>

        <div class="section-block">
          <h3>Folders</h3>
          <button
            v-for="folder in store.currentFolders"
            :key="folder.id"
            class="item-btn"
            :class="{ active: store.currentFolderPath === folder.path }"
            type="button"
            @click="selectFolder(folder.path)"
          >
            {{ folder.name }}
          </button>
          <div class="inline-row">
            <input v-model="newFolderName" placeholder="New folder name" type="text">
            <button class="ghost" type="button" @click="createFolder">Add</button>
          </div>
        </div>

        <div class="section-block">
          <h3>Smart Groups</h3>
          <button
            v-for="folder in store.smartFolders"
            :key="folder.key"
            class="item-btn"
            :class="{ active: store.currentFolderPath === folder.key }"
            type="button"
            @click="selectFolder(folder.key)"
          >
            <span>{{ folder.name }}</span>
            <em>{{ folder.count }}</em>
          </button>
        </div>

        <div class="section-block">
          <h3>Tags</h3>
          <button
            v-for="tag in store.tags"
            :key="tag.id"
            class="item-btn"
            :class="{ active: store.currentFolderPath === `__tag_${tag.id}` }"
            type="button"
            @click="selectFolder(`__tag_${tag.id}`)"
          >
            <span class="tag-dot" :style="{ backgroundColor: tag.color }" />
            {{ tag.name }}
          </button>
          <div class="inline-row">
            <input v-model="newTagName" placeholder="Tag name" type="text">
            <input v-model="newTagColor" class="color-input" type="color">
            <button class="ghost" type="button" @click="createTag">Add</button>
          </div>
        </div>

        <div class="section-block">
          <h3>Drafts</h3>
          <button
            v-for="draft in draftPreviewList"
            :key="draft.id"
            class="item-btn"
            :data-testid="`feng-draft-item-${draft.id}`"
            type="button"
            @click="openDraft(draft.id)"
          >
            <span>{{ draft.subject || '(No Subject Draft)' }}</span>
            <em>{{ formatDateTime(draft.updatedAt) }}</em>
          </button>
          <p v-if="draftPreviewList.length === 0" class="empty-item">No Drafts</p>
        </div>

        <div class="section-block">
          <h3>Recent Activity</h3>
          <ul class="mini-log-list">
            <li v-for="row in recentSecurityLogs" :key="row.id">
              <strong>{{ renderSecurityAction(row.action) }}</strong>
              <small>{{ formatDateTime(row.at) }}</small>
            </li>
            <li v-if="recentSecurityLogs.length === 0" class="empty-item">No Recent Activity</li>
          </ul>
        </div>

        <div class="side-actions">
          <button class="primary" data-testid="feng-compose-btn" type="button" @click="openCompose()">Compose</button>
          <button class="ghost" type="button" @click="openSettings">Settings</button>
          <button class="ghost" type="button" @click="store.lockApp('Manual Lock')">Lock</button>
        </div>
      </aside>

      <button
        v-if="isMobileViewport"
        class="mobile-compose-fab"
        data-testid="feng-mobile-compose-fab"
        type="button"
        @click="openCompose()"
      >
        Compose
      </button>

      <section class="main-content">
        <header class="topbar" :class="{ mobile: isMobileViewport }">
          <button class="ghost mobile-only" type="button" @click="sidebarOpen = !sidebarOpen">Menu</button>
          <button class="ghost mobile-only" data-testid="feng-mobile-settings-btn" type="button" @click="openSettings">Settings</button>
          <input
            data-testid="feng-search-input"
            :placeholder="isMobileViewport ? 'Search' : 'Search subject / sender / body'"
            type="search"
            :value="store.searchQuery"
            @input="event => store.setSearchQuery(event.target.value)"
          >
          <button
            v-if="isMobileViewport"
            class="ghost mobile-only"
            data-testid="feng-mobile-filter-toggle"
            type="button"
            @click="mobileFiltersOpen = !mobileFiltersOpen"
          >
            {{ mobileFiltersOpen ? 'Hide Filters' : 'Filter' }}
          </button>
          <button
            class="ghost sync-btn"
            data-testid="feng-sync-btn"
            :disabled="store.syncing || syncingMail"
            type="button"
            @click="handleSync"
          >
            <span v-if="syncingMail" class="btn-spinner" />
            {{ syncButtonText }}
          </button>
          <select
            v-show="!isMobileViewport || mobileFiltersOpen"
            class="filter-field"
            :value="store.filterAttachment"
            @change="event => store.setFilterAttachment(event.target.value)"
          >
            <option value="all">All Attachments</option>
            <option value="with">With Attachments</option>
            <option value="without">Without Attachments</option>
          </select>
          <select
            v-show="!isMobileViewport || mobileFiltersOpen"
            class="filter-field"
            :value="store.filterRead"
            @change="event => store.setFilterRead(event.target.value)"
          >
            <option value="all">All Status</option>
            <option value="unread">Unread Only</option>
            <option value="read">Read Only</option>
          </select>
          <select
            v-show="!isMobileViewport || mobileFiltersOpen"
            class="filter-field"
            :value="store.sortBy"
            @change="event => store.setSortBy(event.target.value)"
          >
            <option value="date-desc">By Time</option>
            <option value="from-asc">By Sender</option>
            <option value="subject-asc">By Subject</option>
          </select>
          <small class="status-inline" :class="{ compact: isMobileViewport && !mobileFiltersOpen }">{{ statusInlineText }}</small>
        </header>

        <section class="workspace">
          <article
            v-show="!isMobileViewport || mobileWorkspacePane === 'list'"
            class="list-pane"
            data-testid="feng-mail-list-pane"
          >
            <header>
              <h3>{{ listTitle }}</h3>
              <div class="inline-row">
                <button class="ghost" type="button" @click="store.toggleMultiSelect">
                  {{ store.multiSelect ? 'Exit Multi-select' : 'Multi-select' }}
                </button>
                <button v-if="store.multiSelect && store.selectedCount" class="ghost" type="button" @click="batchActionsOpen = !batchActionsOpen">
                  Batch Action ({{ store.selectedCount }})
                </button>
              </div>
            </header>

            <div v-if="batchActionsOpen && store.selectedCount" class="batch-bar">
              <button type="button" @click="store.batchMarkRead(true)">Mark Read</button>
              <button type="button" @click="store.batchMarkRead(false)">Mark Unread</button>
              <button type="button" @click="store.batchArchive">Archive</button>
              <button class="danger" type="button" @click="askBatchDelete">Delete</button>
            </div>

            <template v-if="store.currentFolderPath !== SMART_FOLDERS.QUEUE">
              <!-- Guide: Mail List Badge Explanation -->
              <div v-if="showBadgeGuide" class="badge-guide">
                <small>📎 Attachment = has files&nbsp; ⭐ Star = important email&nbsp; 🧵 Thread = multiple emails same subject</small>
                <button class="ghost small" type="button" @click="showBadgeGuide = false">Got it</button>
              </div>
              <ul class="mail-list" data-testid="feng-mail-list">
                <li
                  v-for="mail in paginatedMails"
                  :key="mail.id"
                  class="mail-item"
                  :class="{ active: store.selectedMailId === mail.id, unread: !mail.isRead, swiped: swipedMailId === mail.id }"
                  @click="openMail(mail.id)"
                  @mousedown="event => onMailPressStart(event, mail.id)"
                  @mouseleave="onMailPressEnd"
                  @mouseup="onMailPressEnd"
                  @touchend="event => onMailTouchEnd(event, mail.id)"
                  @touchstart="event => onMailTouchStart(event, mail.id)"
                >
                  <label v-if="store.multiSelect" class="select-box" @click.stop>
                    <input
                      :checked="store.selectedMailIds.includes(mail.id)"
                      type="checkbox"
                      @change.stop="store.toggleMailSelected(mail.id)"
                    >
                  </label>
                  <div class="mail-core">
                    <p class="mail-line">
                      <strong>{{ mail.from }}</strong>
                      <span>{{ formatDateTime(mail.date) }}</span>
                    </p>
                    <p class="mail-account">Account: {{ mail.accountLabel }}</p>
                    <p class="mail-subject">{{ mail.subject }}</p>
                    <p class="mail-preview">{{ mail.preview }}</p>
                    <div class="mail-meta">
                      <span v-if="mail.hasAttachment" class="badge">Attachment</span>
                      <span v-if="mail.isStarred" class="badge star">Starred</span>
                      <span v-if="mail.threadCount > 1" class="badge">Thread {{ mail.threadCount }}</span>
                      <span v-for="tag in mail.tagEntities" :key="tag.id" class="badge" :style="{ borderColor: tag.color, color: tag.color }">
                        {{ tag.name }}
                      </span>
                    </div>
                  </div>
                  <div class="mail-actions" @click.stop>
                    <button class="ghost" type="button" @click="store.toggleRead(mail.id)">
                      {{ mail.isRead ? 'Unread' : 'Read' }}
                    </button>
                    <button class="ghost" type="button" @click="store.toggleStar(mail.id)">
                      {{ mail.isStarred ? 'Unstar' : 'Star' }}
                    </button>
                    <button class="ghost" type="button" @click="store.archiveMail(mail.id)">Archive</button>
                    <button class="ghost danger" type="button" @click="askDeleteMail(mail.id)">Delete</button>
                  </div>
                </li>
                <li v-if="store.visibleMails.length === 0" class="empty-item">No emails under current conditions.</li>
              </ul>
              <div v-if="store.visibleMails.length > mailPageSize" class="list-pagination">
                <div class="pagination-controls">
                  <button class="ghost" :disabled="currentPage === 1" type="button" @click="prevPage">Previous</button>
                  <div class="pagination-summary">{{ paginationSummary }}</div>
                  <button class="ghost" :disabled="currentPage === totalPages" type="button" @click="nextPage">Next</button>
                </div>
                <div class="page-indicators">
                  <button
                    v-for="page in pageButtons"
                    :key="page"
                    :class="{ active: page === currentPage }"
                    type="button"
                    @click="gotoPage(page)"
                  >
                    {{ page }}
                  </button>
                </div>
              </div>
            </template>

            <ul v-else class="mail-list" data-testid="feng-queue-list">
              <li v-for="item in store.queueItems" :key="item.id" class="queue-item">
                <div>
                  <p><strong>{{ item.subject || '(No Subject)' }}</strong></p>
                  <small>To: {{ item.toList.join(', ') || '--' }}</small>
                  <small>Status: {{ item.status === 'scheduled' ? 'Scheduled' : 'Pending' }} · {{ formatDateTime(item.queuedAt) }}</small>
                </div>
              </li>
              <li v-if="store.queueItems.length === 0" class="empty-item">Send queue is empty.</li>
            </ul>
          </article>

          <article
            v-show="!isMobileViewport || mobileWorkspacePane === 'reader'"
            class="reader-pane"
            data-testid="feng-reader-pane"
          >
            <template v-if="store.selectedMail">
              <header>
                <h3>{{ store.selectedMail.subject }}</h3>
                <div class="inline-row">
                  <button v-if="isMobileViewport" class="ghost" type="button" @click="mobileWorkspacePane = 'list'">Back to List</button>
                  <button class="ghost" type="button" @click="replyCurrent">Reply</button>
                  <button class="ghost" type="button" @click="forwardCurrent">Forward</button>
                  <button class="ghost" type="button" @click="store.archiveMail(store.selectedMail.id)">Archive</button>
                  <button class="ghost danger" type="button" @click="askDeleteMail(store.selectedMail.id)">Delete</button>
                </div>
              </header>
              <!-- Mail Action Hints - Elder Perspective -->
              <div class="reader-hints">
                <small class="hint-chip">💡 Reply: Send reply to sender</small>
                <small class="hint-chip">📤 Forward: Forward email to others</small>
                <small class="hint-chip">📁 Archive: Move to archive folder</small>
              </div>
              <div class="mail-info">
                <p><strong>From: </strong>{{ store.selectedMail.from }}</p>
                <p><strong>Account: </strong>{{ store.selectedMail.accountLabel }}</p>
                <p><strong>To: </strong>{{ store.selectedMail.toList.join(', ') || '--' }}</p>
                <p><strong>CC: </strong>{{ store.selectedMail.ccList.join(', ') || '--' }}</p>
                <p><strong>Time: </strong>{{ formatDateTime(store.selectedMail.date) }}</p>
                <label class="burn-switch">
                  <input
                    :checked="store.selectedMail.isBurnAfterRead"
                    type="checkbox"
                    @change="event => store.setReadAfterBurn(store.selectedMail.id, event.target.checked)"
                  >
                  <span>Burn After Read</span>
                </label>
              </div>

              <article class="mail-body">
                <p v-if="store.selectedMail.bodyText">{{ store.selectedMail.bodyText }}</p>
                <p v-else>(Empty body)</p>
              </article>

              <section class="sub-block">
                <header>
                  <h4>Thread Emails</h4>
                </header>
                <ul class="thread-list">
                  <li v-for="row in store.threadMails" :key="row.id" @click="openMail(row.id)">
                    <strong>{{ row.subject }}</strong>
                    <small>{{ formatDateTime(row.date) }}</small>
                  </li>
                  <li v-if="store.threadMails.length === 0" class="empty-item">No thread history.</li>
                </ul>
              </section>

              <section class="sub-block">
                <header>
                  <h4>Attachments</h4>
                  <button class="ghost" type="button" @click="exportSelectedAsEml">Export EML</button>
                </header>
                <ul class="att-list">
                  <li v-for="att in store.selectedMailAttachments" :key="att.id">
                    <div>
                      <strong>{{ att.fileName }}</strong>
                      <small>{{ formatFileSize(att.fileSize) }} · {{ att.mimeType }}</small>
                    </div>
                    <button class="ghost" type="button" @click="previewAttachment(att)">Preview</button>
                  </li>
                  <li v-if="store.selectedMailAttachments.length === 0" class="empty-item">No attachments</li>
                </ul>
              </section>
            </template>
            <template v-else>
              <p class="empty-item">Please select an email to view details.</p>
              <button v-if="isMobileViewport" class="ghost" type="button" @click="mobileWorkspacePane = 'list'">Back to List</button>
            </template>
          </article>
        </section>
      </section>
    </section>

    <section v-if="!store.locked && activeView === 'compose'" class="compose-space">
      <article class="compose-card">
        <header>
          <h3>{{ composeTitle }}</h3>
          <div class="inline-row">
            <button class="ghost" type="button" @click="minimizeCompose">Minimize</button>
            <button class="ghost" type="button" @click="closeCompose">Close</button>
          </div>
        </header>

        <form class="compose-form" @submit.prevent="sendCompose">
          <div class="form-grid">
            <label>
              <span>From Account</span>
              <select v-model="composeForm.accountId" required>
                <option v-for="item in store.accounts" :key="item.id" :value="item.id">
                  {{ item.displayName || item.email }}
                </option>
              </select>
            </label>
            <label>
              <span>To</span>
              <input v-model="composeForm.toText" placeholder="Separate multiple recipients with commas" required type="text">
            </label>
            <label>
              <span>CC</span>
              <input v-model="composeForm.ccText" placeholder="Optional" type="text">
            </label>
            <label>
              <span>BCC</span>
              <input v-model="composeForm.bccText" placeholder="Optional" type="text">
            </label>
            <label class="span-full">
              <span>Subject</span>
              <input v-model="composeForm.subject" placeholder="e.g., Next Week's Meeting Schedule" type="text">
            </label>
            <label>
              <span>Content Format</span>
              <select v-model="composeForm.bodyMode">
                <option value="plain">Plain Text</option>
                <option value="rich">Rich Text (Simplified)</option>
              </select>
            </label>
            <label>
              <span>Schedule Date</span>
              <input v-model="composeForm.scheduleDate" type="date">
            </label>
            <label>
              <span>Schedule Time</span>
              <input v-model="composeForm.scheduleTime" type="time">
            </label>
            <label class="span-full">
              <span>Body</span>
              <textarea v-model="composeForm.body" placeholder="Write your message here" rows="8" />
            </label>
          </div>

          <div class="format-row">
            <button class="ghost" type="button" @click="insertSnippet('**bold**')">Insert Bold</button>
            <button class="ghost" type="button" @click="insertSnippet('- list item')">Insert List</button>
            <button class="ghost" type="button" @click="insertSnippet('> quoted content')">Insert Quote</button>
            <button class="ghost" type="button" @click="saveDraftNow">Save Draft</button>
          </div>

          <div class="drop-zone" @dragover.prevent @drop.prevent="handleDropAttachment">
            <p>Drag files here, or use button to select</p>
            <div class="drop-actions">
              <button class="ghost" type="button" @click="pickComposeAttachment">Select Files</button>
              <small>{{ composeForm.attachments.length }} attachments added</small>
            </div>
            <input
              ref="attachInputRef"
              hidden
              multiple
              type="file"
              @change="onAttachmentInputChange"
            >
          </div>

          <ul class="att-list">
            <li v-for="att in composeForm.attachments" :key="att.id">
              <div>
                <strong>{{ att.fileName }}</strong>
                <small>{{ formatFileSize(att.fileSize) }} · {{ att.mimeType }}</small>
              </div>
              <button class="ghost danger" type="button" @click="removeComposeAttachment(att.id)">Remove</button>
            </li>
            <li v-if="composeForm.attachments.length === 0" class="empty-item">No attachments</li>
          </ul>

          <div class="form-actions">
            <button :disabled="sendingMail" type="submit">
              <span v-if="sendingMail" class="btn-spinner" />{{ sendingMail ? 'Sending...' : 'Send' }}
            </button>
            <button class="ghost" type="button" @click="saveDraftNow">Save Draft</button>
          </div>
        </form>
      </article>
    </section>

    <section v-if="!store.locked && activeView === 'settings'" class="settings-space">
      <article class="settings-card">
        <header class="settings-head">
          <h3>Settings & Security</h3>
          <button class="ghost" type="button" @click="closeSettings">Close</button>
        </header>

        <nav class="settings-tabs" :class="{ vertical: !isMobileViewport }">
          <button :class="{ active: settingsTab === 'account' }" type="button" @click="settingsTab = 'account'">Account</button>
          <button :class="{ active: settingsTab === 'security' }" type="button" @click="settingsTab = 'security'">Security</button>
          <button :class="{ active: settingsTab === 'rule' }" type="button" @click="settingsTab = 'rule'">Rules</button>
          <button :class="{ active: settingsTab === 'data' }" type="button" @click="settingsTab = 'data'">Data</button>
        </nav>

        <div class="settings-grid">
          <section v-if="settingsTab === 'account'" class="set-block" data-testid="feng-settings-account">
            <h4>Email Account</h4>
            <ul class="simple-list">
              <li v-for="account in store.accounts" :key="account.id">
                <div>
                  <strong>{{ account.displayName || account.email }}</strong>
                  <small>{{ account.email }} · IMAP {{ account.imapHost }}:{{ account.imapPort }}</small>
                </div>
                <div class="inline-row">
                  <button class="ghost" type="button" @click="loadAccountForm(account)">Edit</button>
                  <button class="ghost danger" type="button" @click="askDeleteAccount(account.id)">Delete</button>
                </div>
              </li>
            </ul>

            <form class="inline-form" @submit.prevent="submitAccount">
              <div class="form-grid">
                <label>Display Name<input v-model="accountForm.displayName" required type="text"></label>
                <label>Email Address<input v-model="accountForm.email" required type="email"></label>
                <label>IMAP Server<input v-model="accountForm.imapHost" required type="text"></label>
                <label>IMAP Port<input v-model.number="accountForm.imapPort" min="1" required type="number"></label>
                <label>SMTP Server<input v-model="accountForm.smtpHost" required type="text"></label>
                <label>SMTP Port<input v-model.number="accountForm.smtpPort" min="1" required type="number"></label>
                <label>Username<input v-model="accountForm.username" required type="text"></label>
                <label>Password<input v-model="accountForm.passwordPlain" placeholder="Leave blank to keep current password" type="password"></label>
                <label>
                  Sync Mode
                  <select v-model="accountForm.syncMode">
                    <option value="manual">Manual Sync</option>
                    <option value="interval">Interval Sync</option>
                    <option value="on-open">Sync on Open</option>
                  </select>
                </label>
                <label>Sync Days<input v-model.number="accountForm.syncDays" min="7" type="number"></label>
                <label>
                  Wi-Fi Only Sync
                  <select v-model="accountForm.wifiOnlyText">
                    <option value="true">Yes</option>
                    <option value="false">No</option>
                  </select>
                </label>
                <label>
                  Default Account
                  <select v-model="accountForm.defaultText">
                    <option value="false">No</option>
                    <option value="true">Yes</option>
                  </select>
                </label>
                <label class="span-full">Signature<textarea v-model="accountForm.signature" rows="3" /></label>
              </div>
              <div class="form-actions">
                <button type="submit">Save Account</button>
                <button class="ghost" type="button" @click="resetAccountForm">Clear</button>
              </div>
            </form>
          </section>

          <section v-if="settingsTab === 'security'" class="set-block" data-testid="feng-settings-security">
            <h4>Security & Privacy</h4>
            <label class="switch-row">
              <input :checked="store.settings.lockEnabled" type="checkbox" @change="event => store.setLockEnabled(event.target.checked)">
              <span>Enable App Lock</span>
            </label>
            <label>Unlock Hint<input v-model="securityForm.hint" placeholder="e.g., Your commonly used 4-digit code" type="text"></label>
            <label>New Unlock Password<input v-model="securityForm.password" placeholder="At least 4 characters" type="password"></label>
            <button class="ghost" type="button" @click="updateLockPassword">Update Password</button>
            <label>
              Theme Mode
              <select :value="store.settings.themeMode" @change="event => store.setThemeMode(event.target.value)">
                <option value="auto">Follow System</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </label>
          </section>

          <section v-if="settingsTab === 'rule'" class="set-block" data-testid="feng-settings-rule">
            <h4>Auto-Organize Rules</h4>
            <ul class="simple-list">
              <li v-for="rule in store.rules" :key="rule.id">
                <div>
                  <strong>{{ rule.name }}</strong>
                  <small>{{ renderRule(rule) }}</small>
                </div>
                <button class="ghost danger" type="button" @click="askDeleteRule(rule.id)">Delete</button>
              </li>
            </ul>
            <form class="inline-form" @submit.prevent="submitRule">
              <div class="form-grid">
                <label>Rule Name<input v-model="ruleForm.name" required type="text"></label>
                <label>
                  Check Field
                  <select v-model="ruleForm.field">
                    <option value="from">From</option>
                    <option value="subject">Subject</option>
                    <option value="body">Body</option>
                  </select>
                </label>
                <label>
                  Match Type
                  <select v-model="ruleForm.operator">
                    <option value="contains">Contains</option>
                    <option value="equals">Equals</option>
                    <option value="startsWith">Starts With</option>
                    <option value="endsWith">Ends With</option>
                  </select>
                </label>
                <label>Condition Value<input v-model="ruleForm.value" required type="text"></label>
                <label>Target Folder<input v-model="ruleForm.targetFolder" placeholder="e.g., Custom/Legal" type="text"></label>
                <label>
                  Target Tag
                  <select v-model="ruleForm.targetTag">
                    <option value="">None</option>
                    <option v-for="tag in store.tags" :key="tag.id" :value="tag.id">{{ tag.name }}</option>
                  </select>
                </label>
              </div>
              <div class="form-actions">
                <button type="submit">Save Rule</button>
                <button class="ghost" type="button" @click="store.applySmartRulesAll">Apply All Rules</button>
              </div>
            </form>
          </section>

          <section v-if="settingsTab === 'data'" class="set-block" data-testid="feng-settings-data">
            <h4>Attachment Center</h4>
            <div class="att-groups">
              <article>
                <h5>Images ({{ store.attachmentGroups.image.length }})</h5>
                <p>{{ store.attachmentGroups.image.map(item => item.fileName).join(', ') || 'None' }}</p>
              </article>
              <article>
                <h5>Documents ({{ store.attachmentGroups.document.length }})</h5>
                <p>{{ store.attachmentGroups.document.map(item => item.fileName).join(', ') || 'None' }}</p>
              </article>
              <article>
                <h5>Archives ({{ store.attachmentGroups.archive.length }})</h5>
                <p>{{ store.attachmentGroups.archive.map(item => item.fileName).join(', ') || 'None' }}</p>
              </article>
            </div>
          </section>

          <section v-if="settingsTab === 'data'" class="set-block" data-testid="feng-settings-backup">
            <h4>Import/Export & Backup</h4>
            <div class="quick-actions">
              <button type="button" @click="store.exportCsvReport">Export CSV</button>
              <button class="ghost" type="button" @click="store.exportBackupFile">Export .feng Backup</button>
              <button class="ghost" type="button" @click="pickImportAccounts">Import Accounts CSV</button>
              <button class="ghost" type="button" @click="pickImportMails">Import Mails CSV</button>
              <button class="ghost" type="button" @click="pickRestoreBackup">Restore Backup</button>
            </div>
            <input
              ref="importAccountsRef"
              accept=".csv,text/csv"
              hidden
              type="file"
              @change="onImportAccounts"
            >
            <input
              ref="importMailsRef"
              accept=".csv,text/csv"
              hidden
              type="file"
              @change="onImportMails"
            >
            <input
              ref="restoreBackupRef"
              accept=".feng,.json,application/json,text/plain"
              hidden
              type="file"
              @change="onRestoreBackup"
            >
            <button class="text-danger" type="button" @click="askReset">Reset All Data</button>
          </section>
        </div>
      </article>
    </section>

    <section v-if="statusToast.visible" class="status-toast" data-testid="feng-status-toast">
      {{ statusToast.text }}
    </section>

    <section v-if="confirmDialog.visible" class="modal-mask" data-testid="feng-confirm-modal">
      <article class="confirm-card">
        <h3>{{ confirmDialog.title }}</h3>
        <p>{{ confirmDialog.message }}</p>
        <div class="form-actions">
          <button type="button" @click="confirmAction">Confirm</button>
          <button class="ghost" type="button" @click="closeConfirm">Cancel</button>
        </div>
      </article>
    </section>
  </section>
</template>

<script setup>
  import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
  import { useRouter } from 'vue-router'
  import { useFengjianStore } from '@/apps/fengjian/stores/fengjian'

  const SMART_FOLDERS = {
    STARRED: '__smart_starred__',
    ATTACHMENTS: '__smart_attachments__',
    TODAY: '__smart_today__',
    UNREAD: '__smart_unread__',
    QUEUE: '__smart_queue__',
  }

  const store = useFengjianStore()
  const router = useRouter()
  const props = defineProps({
    initialView: {
      type: String,
      default: 'mail',
    },
  })
  const viewPaths = {
    mail: '/apps/fengjian',
    compose: '/apps/fengjian/compose',
    settings: '/apps/fengjian/settings',
  }
  const activeView = ref(props.initialView || 'mail')

  const sidebarOpen = ref(false)
  const batchActionsOpen = ref(false)
  const swipedMailId = ref('')
  const sendingMail = ref(false)
  const syncingMail = ref(false)
  const touchStartX = ref(0)
  const pressTimer = ref(null)
  const unlockPassword = ref('')
  const isMobileViewport = ref(false)
  const mobileFiltersOpen = ref(false)
  const mobileWorkspacePane = ref('list')

  const settingsVisible = ref(false)
  const settingsTab = ref('account')
  const composeVisible = ref(false)

  // Newbie guide state - localStorage persistence
  const GUIDE_STORAGE_KEY = 'fengjian:guide:v1'
  const showGuide = ref(false)

  const currentGuideStep = computed(() => {
    if (activeView.value === 'compose') return 'Compose Stage'
    if (activeView.value === 'settings') return 'Settings Stage'
    if (store.selectedMail) return 'Reading Email'
    return 'Receive & Process Stage'
  })

  const statusToast = reactive({
    visible: false,
    text: '',
  })

  const composeForm = reactive({
    draftId: '',
    accountId: '',
    toText: '',
    ccText: '',
    bccText: '',
    subject: '',
    body: '',
    bodyMode: 'plain',
    scheduleDate: '',
    scheduleTime: '',
    attachments: [],
  })

  const composeDirty = ref(false)
  const composeSnapshot = ref('')
  let autosaveTimer = null
  let toastTimer = null
  let sendTimer = null

  const newFolderName = ref('')
  const newTagName = ref('')
  const newTagColor = ref('#4f7fd1')

  const accountForm = reactive({
    id: '',
    displayName: '',
    email: '',
    imapHost: '',
    imapPort: 993,
    smtpHost: '',
    smtpPort: 465,
    username: '',
    passwordPlain: '',
    signature: '',
    syncMode: 'manual',
    syncDays: 30,
    wifiOnlyText: 'true',
    defaultText: 'false',
  })

  const securityForm = reactive({
    hint: '',
    password: '',
  })

  const ruleForm = reactive({
    id: '',
    name: '',
    field: 'subject',
    operator: 'contains',
    value: '',
    targetFolder: '',
    targetTag: '',
  })

  const confirmDialog = reactive({
    visible: false,
    title: '',
    message: '',
    action: null,
  })

  // Elder perspective: persistence state storage key
  const PERSIST_KEY = 'fengjian:context:v1'
  // Newbie guide: badge explanation display state
  const showBadgeGuide = ref(true)

  const attachInputRef = ref(null)
  const importAccountsRef = ref(null)
  const importMailsRef = ref(null)
  const restoreBackupRef = ref(null)

  const listTitle = computed(() => {
    if (store.currentFolderPath === SMART_FOLDERS.STARRED) return 'Starred Emails'
    if (store.currentFolderPath === SMART_FOLDERS.ATTACHMENTS) return 'Emails with Attachments'
    if (store.currentFolderPath === SMART_FOLDERS.TODAY) return 'Today\'s Emails'
    if (store.currentFolderPath === SMART_FOLDERS.UNREAD) return 'Unread Emails'
    if (store.currentFolderPath === SMART_FOLDERS.QUEUE) return 'Send Queue'
    if (store.currentFolderPath.startsWith('__tag_')) {
      const tagId = store.currentFolderPath.replace('__tag_', '')
      const tag = store.tags.find(item => item.id === tagId)
      return tag ? `Tag: ${tag.name}` : 'Tagged Emails'
    }
    const folder = store.currentFolders.find(item => item.path === store.currentFolderPath)
    return folder?.name || 'Email List'
  })

  const composeTitle = computed(() => composeForm.draftId ? 'Edit Draft' : 'New Email')
  const syncButtonText = computed(() => {
    if (store.syncing || syncingMail.value) return isMobileViewport.value ? 'Syncing' : 'Syncing...'
    return isMobileViewport.value ? 'Sync' : 'Manual Sync'
  })
  const statusInlineText = computed(() => {
    if (store.queueItems.length > 0) {
      return `Send queue ${store.queueItems.length} emails pending`
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return 'Network unavailable, will resume sending when connection is restored'
    }
    const text = String(store.statusText || '').trim()
    if (text.length <= 20) return text
    return `${text.slice(0, 20)}...`
  })
  const mailPageSize = 7
  const currentPage = ref(1)
  const visibleCount = computed(() => store.visibleMails.length)
  const totalPages = computed(() => Math.max(1, Math.ceil(visibleCount.value / mailPageSize)))
  const paginatedMails = computed(() => {
    const start = (currentPage.value - 1) * mailPageSize
    return store.visibleMails.slice(start, start + mailPageSize)
  })
  const pageButtons = computed(() => {
    const total = totalPages.value
    const display = Math.min(total, 5)
    let start = Math.max(1, currentPage.value - 2)
    const maxStart = Math.max(1, total - display + 1)
    if (start > maxStart) {
      start = maxStart
    }
    return Array.from({ length: display }, (_, index) => start + index)
  })
  const paginationSummary = computed(() => `${visibleCount.value} emails · Page ${currentPage.value}/${totalPages.value}`)
  const activeViewLabel = computed(() => {
    if (activeView.value === 'compose') return 'Compose Stage'
    if (activeView.value === 'settings') return 'Settings Stage'
    return 'Receive & Process Stage'
  })
  const routeStageHint = computed(() => {
    if (activeView.value === 'compose') return 'Fill in recipients and body before sending'
    if (activeView.value === 'settings') return 'Adjust accounts, security and data'
    return 'Process inbox first, then decide to reply or compose'
  })
  const inboxStageTitle = computed(() => {
    if (store.queueItems.length > 0) {
      return `You have ${store.queueItems.length} emails pending to send`
    }
    if (draftPreviewList.value.length > 0) {
      return `${draftPreviewList.value.length} drafts available to continue`
    }
    return 'Inbox is ready'
  })
  const inboxStageCopy = computed(() => {
    if (store.selectedMail) {
      return `Viewing: ${store.selectedMail.subject || '(No Subject)'}`
    }
    return 'Select an email from the left, then proceed to compose stage.'
  })
  const stageMetrics = computed(() => [
    { label: 'Unread', value: `${store.unreadCountAll}` },
    { label: 'Drafts', value: `${store.drafts.length}` },
    { label: 'Pending', value: `${store.queueItems.length}` },
    { label: 'Accounts', value: `${store.accounts.length}` },
  ])
  const safeUnlockHint = computed(() => {
    return String(store.settings.unlockHint || '').trim() || 'Default password: localpass'
  })
  const draftPreviewList = computed(() => store.drafts
    .slice()
    .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
    .slice(0, 8))
  const recentSecurityLogs = computed(() => store.securityLogs.slice(0, 8))

  watch(
    () => [
      composeVisible.value,
      composeForm.draftId,
      composeForm.accountId,
      composeForm.toText,
      composeForm.ccText,
      composeForm.bccText,
      composeForm.subject,
      composeForm.body,
      composeForm.bodyMode,
      composeForm.scheduleDate,
      composeForm.scheduleTime,
      composeForm.attachments
        .map(item => `${item.id}|${item.fileName}|${item.fileSize}|${item.mimeType}|${item.localPath}`)
        .join('||'),
    ],
    () => {
      if (!composeVisible.value) return
      composeDirty.value = createComposeSnapshot() !== composeSnapshot.value
    },
    { flush: 'post' },
  )

  watch(
    () => store.statusText,
    text => {
      const content = String(text || '').trim()
      if (!content) return
      statusToast.text = content
      statusToast.visible = true
      if (toastTimer) {
        clearTimeout(toastTimer)
      }
      toastTimer = setTimeout(() => {
        statusToast.visible = false
      }, 2200)
    },
  )

  watch(
    () => props.initialView,
    value => {
      navigateToView(value, { skipRoute: true })
    },
    { immediate: true },
  )

  watch(totalPages, value => {
    if (currentPage.value > value) {
      currentPage.value = value
    }
  })

  watch(
    [
      () => store.currentFolderPath,
      () => store.currentAccountId,
      () => store.searchQuery,
      () => store.filterAttachment,
      () => store.filterRead,
      () => store.filterStarred,
      () => store.sortBy,
      () => visibleCount.value,
    ],
    () => {
      resetPagination()
    },
  )

  onMounted(async () => {
    await store.hydrate()
    store.markViewed()
    securityForm.hint = store.settings.unlockHint || ''
    refreshViewport()
    sidebarOpen.value = !isMobileViewport.value

    // Newbie guide check
    checkGuide()
    // Elder perspective: restore context
    restoreContext()

    window.addEventListener('resize', refreshViewport)
    window.addEventListener('online', onNetworkChange)
    window.addEventListener('offline', onNetworkChange)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('resize', refreshViewport)
    window.removeEventListener('online', onNetworkChange)
    window.removeEventListener('offline', onNetworkChange)
    stopAutosave()
    if (toastTimer) {
      clearTimeout(toastTimer)
      toastTimer = null
    }
  })

  function refreshViewport () {
    isMobileViewport.value = window.innerWidth < 960
    if (isMobileViewport.value) {
      mobileFiltersOpen.value = false
      sidebarOpen.value = false
    } else {
      mobileFiltersOpen.value = false
      mobileWorkspacePane.value = 'list'
      sidebarOpen.value = true
    }
  }

  // Newbie guide: check and show first-time use guide
  function checkGuide () {
    try {
      const storage = typeof window === 'undefined' ? null : (window.parent.localStorage ?? window.localStorage)
      const dismissed = storage?.getItem(GUIDE_STORAGE_KEY)
      showGuide.value = !dismissed
    } catch {
      showGuide.value = true
    }
  }

  // Newbie guide: close guide
  function dismissGuide () {
    try {
      const storage = typeof window === 'undefined' ? null : (window.parent.localStorage ?? window.localStorage)
      storage?.setItem(GUIDE_STORAGE_KEY, '1')
    } catch {}
    showGuide.value = false
  }

  // Elder perspective: save context to localStorage
  function saveContext () {
    try {
      const storage = typeof window === 'undefined' ? null : (window.parent.localStorage ?? window.localStorage)
      if (!storage) return
      const context = {
        selectedMailId: store.selectedMailId,
        currentFolderPath: store.currentFolderPath,
        currentAccountId: store.currentAccountId,
        searchQuery: store.searchQuery,
        savedAt: Date.now(),
      }
      storage.setItem(PERSIST_KEY, JSON.stringify(context))
    } catch {}
  }

  // Elder perspective: restore context from localStorage
  function restoreContext () {
    try {
      const storage = typeof window === 'undefined' ? null : (window.parent.localStorage ?? window.localStorage)
      if (!storage) return
      const raw = storage.getItem(PERSIST_KEY)
      if (!raw) return
      const context = JSON.parse(raw)
      // Valid for 7 days
      if (Date.now() - context.savedAt > 7 * 24 * 60 * 60 * 1000) {
        storage.removeItem(PERSIST_KEY)
        return
      }
      if (context.currentAccountId && context.currentAccountId !== store.currentAccountId) {
        store.setCurrentAccount(context.currentAccountId)
      }
      if (context.currentFolderPath && context.currentFolderPath !== store.currentFolderPath) {
        store.setCurrentFolder(context.currentFolderPath)
      }
      if (context.searchQuery) {
        store.setSearchQuery(context.searchQuery)
      }
    } catch {}
  }

  function onNetworkChange () {
    if (navigator.onLine) {
      store.flushSendQueue()
    }
  }

  function resetPagination () {
    currentPage.value = 1
  }

  function gotoPage (page = 1) {
    const target = Math.min(Math.max(1, Number(page) || 1), totalPages.value)
    currentPage.value = target
  }

  function prevPage () {
    gotoPage(currentPage.value - 1)
  }

  function nextPage () {
    gotoPage(currentPage.value + 1)
  }

  function normalizeView (view = 'mail') {
    return ['mail', 'compose', 'settings'].includes(view) ? view : 'mail'
  }

  function navigateToView (view = 'mail', { skipRoute = false } = {}) {
    const next = normalizeView(view)

    if (activeView.value === 'compose' && next !== 'compose' && composeVisible.value) {
      if (composeDirty.value) {
        saveDraftNow(true)
      }
      resetComposeState()
    }

    if (next === 'compose') {
      if (!composeVisible.value) {
        openCompose({}, { skipRoute: true })
      }
    } else {
      composeVisible.value = false
    }

    if (next === 'settings') {
      settingsVisible.value = true
      settingsTab.value = 'account'
      securityForm.hint = store.settings.unlockHint || ''
    } else {
      settingsVisible.value = false
    }

    activeView.value = next

    if (skipRoute) return
    const targetPath = viewPaths[next] || viewPaths.mail
    if (router.currentRoute.value.path !== targetPath) {
      router.push(targetPath)
    }
  }

  function unlock () {
    const input = String(unlockPassword.value || '').trim() || 'localpass'
    const ok = store.unlockApp(input)
    if (ok) {
      unlockPassword.value = ''
    }
  }

  function formatDateTime (value = '') {
    const text = String(value || '')
    if (!text) return '--'
    return text.replace('T', ' ').slice(0, 16)
  }

  function formatFileSize (value = 0) {
    const bytes = Number(value || 0)
    if (bytes < 1024) return `${bytes}B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`
    return `${(bytes / 1024 / 1024).toFixed(2)}MB`
  }

  function renderSecurityAction (action = '') {
    const map = {
      unlock_success: 'Unlock successful',
      unlock_failed: 'Unlock failed',
      app_lock: 'App locked',
      password_reset: 'Password updated',
    }
    return map[action] || 'System status updated'
  }

  function selectAccount (accountId = 'all') {
    store.setCurrentAccount(accountId)
    if (isMobileViewport.value) {
      mobileWorkspacePane.value = 'list'
    }
    sidebarOpen.value = !isMobileViewport.value
    // Elder perspective: save context
    saveContext()
  }

  function selectFolder (path = 'INBOX') {
    store.setCurrentFolder(path)
    if (isMobileViewport.value) {
      mobileWorkspacePane.value = 'list'
    }
    sidebarOpen.value = !isMobileViewport.value
    // Elder perspective: save context
    saveContext()
  }

  function openMail (mailId = '') {
    store.openMail(mailId)
    if (isMobileViewport.value) {
      mobileWorkspacePane.value = 'reader'
    }
    // Elder perspective: save selection context
    saveContext()
  }

  function onMailTouchStart (event) {
    touchStartX.value = Number(event.changedTouches?.[0]?.clientX || 0)
  }

  function onMailTouchEnd (event, mailId) {
    const end = Number(event.changedTouches?.[0]?.clientX || 0)
    const delta = touchStartX.value - end
    if (delta > 32) {
      swipedMailId.value = mailId
    } else if (delta < -24) {
      swipedMailId.value = ''
    }
  }

  function onMailPressStart (event, mailId) {
    if (event.button !== 0) return
    clearTimeout(pressTimer.value)
    pressTimer.value = setTimeout(() => {
      if (!store.multiSelect) {
        store.toggleMultiSelect()
      }
      store.toggleMailSelected(mailId)
    }, 420)
  }

  function onMailPressEnd () {
    clearTimeout(pressTimer.value)
  }

  function askDeleteMail (mailId = '') {
    openConfirm({
      title: 'Delete Email',
      message: 'Confirm delete this email? If already in trash, it will be permanently deleted.',
      action: () => store.deleteMail(mailId),
    })
  }

  function askBatchDelete () {
    openConfirm({
      title: 'Batch Delete',
      message: `Confirm delete the selected ${store.selectedCount} emails?`,
      action: () => store.batchDelete(),
    })
  }

  function replyCurrent () {
    const mail = store.selectedMail
    if (!mail) return
    openCompose({
      accountId: mail.accountId,
      toText: mail.from,
      subject: `Re: ${mail.subject}`,
      body: `\n\n--- Original Email ---\n${mail.bodyText || ''}`,
    })
  }

  function forwardCurrent () {
    const mail = store.selectedMail
    if (!mail) return
    openCompose({
      accountId: mail.accountId,
      subject: `Fwd: ${mail.subject}`,
      body: `\n\n--- Forwarded Content ---\n${mail.bodyText || ''}`,
      attachments: store.selectedMailAttachments.map(item => ({
        id: item.id,
        fileName: item.fileName,
        fileSize: item.fileSize,
        mimeType: item.mimeType,
        localPath: item.localPath,
      })),
    })
  }

  function previewAttachment (att) {
    store.statusText = `Previewing: ${att.fileName}`
  }

  async function handleSync () {
    if (syncingMail.value || store.syncing) return
    syncingMail.value = true
    try {
      await store.manualSync()
    } finally {
      setTimeout(() => {
        syncingMail.value = false
      }, 500)
    }
  }

  function exportSelectedAsEml () {
    if (store.multiSelect && store.selectedCount > 0) {
      store.exportMailsAsEml(store.selectedMailIds)
      return
    }
    store.exportMailsAsEml([store.selectedMailId].filter(Boolean))
  }

  function openCompose (payload = {}, options = {}) {
    const { skipRoute = false } = options
    composeVisible.value = true
    composeForm.draftId = payload.draftId || ''
    composeForm.accountId = payload.accountId || store.currentAccount?.id || store.accounts[0]?.id || ''
    composeForm.toText = payload.toText || ''
    composeForm.ccText = payload.ccText || ''
    composeForm.bccText = payload.bccText || ''
    composeForm.subject = payload.subject || ''
    composeForm.body = payload.body || ''
    composeForm.bodyMode = payload.bodyMode || 'plain'
    const schedule = isoToLocalDateTimeInput(payload.scheduleAt || payload.scheduleLocal || '')
    composeForm.scheduleDate = payload.scheduleDate || schedule.date
    composeForm.scheduleTime = payload.scheduleTime || schedule.time
    composeForm.attachments = Array.isArray(payload.attachments) ? payload.attachments.map(item => ({ ...item })) : []
    markComposeClean()
    startAutosave()
    activeView.value = 'compose'
    if (!skipRoute && router.currentRoute.value.path !== viewPaths.compose) {
      router.push(viewPaths.compose)
    }
  }

  function openQueueOverview () {
    selectFolder(SMART_FOLDERS.QUEUE)
    if (router.currentRoute.value.path !== viewPaths.mail) {
      router.push(viewPaths.mail)
    }
  }

  function openDraft (draftId = '') {
    const draft = store.drafts.find(item => item.id === draftId)
    if (!draft) return
    openCompose({
      draftId: draft.id,
      accountId: draft.accountId,
      toText: (draft.toList || []).join(', '),
      ccText: (draft.ccList || []).join(', '),
      bccText: (draft.bccList || []).join(', '),
      subject: draft.subject,
      body: draft.body,
      bodyMode: draft.bodyMode,
      scheduleAt: draft.scheduleAt,
      attachments: draft.attachments || [],
    })
  }

  function resetComposeState () {
    composeVisible.value = false
    composeForm.draftId = ''
    composeForm.toText = ''
    composeForm.ccText = ''
    composeForm.bccText = ''
    composeForm.subject = ''
    composeForm.body = ''
    composeForm.bodyMode = 'plain'
    composeForm.scheduleDate = ''
    composeForm.scheduleTime = ''
    composeForm.attachments = []
    composeSnapshot.value = ''
    composeDirty.value = false
    stopAutosave()
  }

  function closeCompose (options = {}) {
    const { skipRoute = false } = options
    resetComposeState()
    activeView.value = 'mail'
    if (!skipRoute && router.currentRoute.value.path !== viewPaths.mail) {
      router.push(viewPaths.mail)
    }
  }

  function minimizeCompose () {
    saveDraftNow(true)
    closeCompose()
  }

  function toAddressList (text = '') {
    return String(text || '')
      .split(/[，,;|]/)
      .map(item => String(item || '').trim())
      .filter(Boolean)
  }

  function scheduleLocalToIso (dateText = '', timeText = '') {
    const date = String(dateText || '').trim()
    const time = String(timeText || '').trim()
    if (!date || !time) return ''
    const parsed = new Date(`${date}T${time}`)
    if (Number.isNaN(parsed.getTime())) return ''
    return parsed.toISOString()
  }

  function isoToLocalDateTimeInput (value = '') {
    const text = String(value || '').trim()
    if (!text) return { date: '', time: '' }
    const date = new Date(text)
    if (Number.isNaN(date.getTime())) return { date: '', time: '' }
    const offset = date.getTimezoneOffset()
    const localDate = new Date(date.getTime() - offset * 60_000)
    const iso = localDate.toISOString()
    return {
      date: iso.slice(0, 10),
      time: iso.slice(11, 16),
    }
  }

  function buildComposePayload () {
    return {
      draftId: composeForm.draftId,
      accountId: composeForm.accountId,
      toList: toAddressList(composeForm.toText),
      ccList: toAddressList(composeForm.ccText),
      bccList: toAddressList(composeForm.bccText),
      subject: composeForm.subject,
      body: composeForm.body,
      bodyMode: composeForm.bodyMode,
      scheduleAt: scheduleLocalToIso(composeForm.scheduleDate, composeForm.scheduleTime),
      attachments: composeForm.attachments,
    }
  }

  function createComposeSnapshot () {
    return JSON.stringify({
      draftId: composeForm.draftId || '',
      accountId: composeForm.accountId || '',
      toText: composeForm.toText || '',
      ccText: composeForm.ccText || '',
      bccText: composeForm.bccText || '',
      subject: composeForm.subject || '',
      body: composeForm.body || '',
      bodyMode: composeForm.bodyMode || 'plain',
      scheduleDate: composeForm.scheduleDate || '',
      scheduleTime: composeForm.scheduleTime || '',
      attachments: composeForm.attachments.map(item => ({
        id: item.id || '',
        fileName: item.fileName || '',
        fileSize: Number(item.fileSize || 0),
        mimeType: item.mimeType || '',
        localPath: item.localPath || '',
      })),
    })
  }

  function markComposeClean () {
    composeSnapshot.value = createComposeSnapshot()
    composeDirty.value = false
  }

  function saveDraftNow (minimized = false) {
    const payload = buildComposePayload()
    const id = store.saveDraft({
      id: composeForm.draftId,
      accountId: payload.accountId,
      toList: payload.toList,
      ccList: payload.ccList,
      bccList: payload.bccList,
      subject: payload.subject,
      body: payload.body,
      bodyMode: payload.bodyMode,
      attachments: payload.attachments,
      scheduleAt: payload.scheduleAt,
      createdAt: composeForm.draftId ? undefined : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      minimized,
    })
    composeForm.draftId = id
    markComposeClean()
  }

  function sendCompose () {
    if (sendTimer || sendingMail.value) return
    sendingMail.value = true
    sendTimer = setTimeout(() => {
      sendTimer = null
    }, 1000)
    const payload = buildComposePayload()
    const result = store.sendFromCompose(payload)
    if (result.ok) {
      sendingMail.value = false
      closeCompose()
    } else if (result.reason === 'missing_recipient') {
      sendingMail.value = false
      store.statusText = 'Please fill in recipients'
    } else if (result.reason === 'missing_account') {
      sendingMail.value = false
      store.statusText = 'Please select sending account'
    }
  }

  function insertSnippet (text = '') {
    composeForm.body = `${composeForm.body}${composeForm.body ? '\n' : ''}${text}`
    composeDirty.value = true
  }

  function startAutosave () {
    stopAutosave()
    autosaveTimer = setInterval(() => {
      if (!composeVisible.value) return
      if (!composeDirty.value) return
      saveDraftNow(true)
      store.statusText = 'Draft auto-saved (every 30 seconds)'
    }, 30_000)
  }

  function stopAutosave () {
    if (autosaveTimer) {
      clearInterval(autosaveTimer)
      autosaveTimer = null
    }
  }

  function pickComposeAttachment () {
    attachInputRef.value?.click()
  }

  function onAttachmentInputChange (event) {
    const files = Array.from(event?.target?.files || [])
    if (files.length === 0) return
    for (const file of files) {
      composeForm.attachments.push({
        id: `att-compose-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type || 'application/octet-stream',
        localPath: `local://uploads/${file.name}`,
      })
    }
    composeDirty.value = true
    event.target.value = ''
  }

  function handleDropAttachment (event) {
    const files = Array.from(event?.dataTransfer?.files || [])
    if (files.length === 0) return
    for (const file of files) {
      composeForm.attachments.push({
        id: `att-drop-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type || 'application/octet-stream',
        localPath: `local://uploads/${file.name}`,
      })
    }
    composeDirty.value = true
  }

  function removeComposeAttachment (id = '') {
    composeForm.attachments = composeForm.attachments.filter(item => item.id !== id)
    composeDirty.value = true
  }

  function openSettings () {
    settingsVisible.value = true
    settingsTab.value = 'account'
    securityForm.hint = store.settings.unlockHint || ''
    activeView.value = 'settings'
    if (router.currentRoute.value.path !== viewPaths.settings) {
      router.push(viewPaths.settings)
    }
  }

  function closeSettings () {
    settingsVisible.value = false
    activeView.value = 'mail'
    if (router.currentRoute.value.path !== viewPaths.mail) {
      router.push(viewPaths.mail)
    }
  }

  function showSettingSection (section = '') {
    if (!isMobileViewport.value) return true
    if (section === 'data') return settingsTab.value === 'data'
    return settingsTab.value === section
  }

  function resetAccountForm () {
    accountForm.id = ''
    accountForm.displayName = ''
    accountForm.email = ''
    accountForm.imapHost = ''
    accountForm.imapPort = 993
    accountForm.smtpHost = ''
    accountForm.smtpPort = 465
    accountForm.username = ''
    accountForm.passwordPlain = ''
    accountForm.signature = ''
    accountForm.syncMode = 'manual'
    accountForm.syncDays = 30
    accountForm.wifiOnlyText = 'true'
    accountForm.defaultText = 'false'
  }

  function loadAccountForm (account) {
    accountForm.id = account.id
    accountForm.displayName = account.displayName
    accountForm.email = account.email
    accountForm.imapHost = account.imapHost
    accountForm.imapPort = account.imapPort
    accountForm.smtpHost = account.smtpHost
    accountForm.smtpPort = account.smtpPort
    accountForm.username = account.username
    accountForm.passwordPlain = ''
    accountForm.signature = account.signature
    accountForm.syncMode = account.syncPolicy.mode
    accountForm.syncDays = account.syncPolicy.days
    accountForm.wifiOnlyText = account.syncPolicy.wifiOnly ? 'true' : 'false'
    accountForm.defaultText = account.isDefault ? 'true' : 'false'
  }

  function submitAccount () {
    const id = store.saveAccount({
      id: accountForm.id,
      displayName: accountForm.displayName,
      email: accountForm.email,
      imapHost: accountForm.imapHost,
      imapPort: accountForm.imapPort,
      imapSecurity: 'SSL/TLS',
      smtpHost: accountForm.smtpHost,
      smtpPort: accountForm.smtpPort,
      smtpSecurity: 'SSL/TLS',
      username: accountForm.username,
      passwordPlain: accountForm.passwordPlain,
      signature: accountForm.signature,
      syncPolicy: {
        wifiOnly: accountForm.wifiOnlyText === 'true',
        mode: accountForm.syncMode,
        intervalMinutes: 30,
        days: accountForm.syncDays,
      },
      isDefault: accountForm.defaultText === 'true',
    })
    if (id) {
      resetAccountForm()
    }
  }

  function askDeleteAccount (accountId = '') {
    openConfirm({
      title: 'Delete Account',
      message: 'Confirm delete this account and all its mail data?',
      action: () => store.deleteAccount(accountId),
    })
  }

  function updateLockPassword () {
    if (!securityForm.password) return
    const result = store.setLockPassword(securityForm.password, securityForm.hint)
    if (!result.ok) {
      store.statusText = 'Password too short, at least 4 characters'
      return
    }
    securityForm.password = ''
  }

  function renderRule (rule) {
    if (rule.conditions.length === 0) return 'No conditions'
    return rule.conditions
      .map(item => `${item.field} ${item.operator} ${item.value}`)
      .join(' AND ')
  }

  function submitRule () {
    store.saveRule({
      id: ruleForm.id,
      name: ruleForm.name,
      conditions: [
        {
          field: ruleForm.field,
          operator: ruleForm.operator,
          value: ruleForm.value,
        },
      ],
      targetFolder: ruleForm.targetFolder,
      targetTag: ruleForm.targetTag,
    })

    ruleForm.id = ''
    ruleForm.name = ''
    ruleForm.field = 'subject'
    ruleForm.operator = 'contains'
    ruleForm.value = ''
    ruleForm.targetFolder = ''
    ruleForm.targetTag = ''
  }

  function askDeleteRule (ruleId = '') {
    openConfirm({
      title: 'Delete Rule',
      message: 'Confirm delete this smart rule?',
      action: () => store.deleteRule(ruleId),
    })
  }

  function createFolder () {
    const name = newFolderName.value
    if (!name) {
      store.statusText = 'Please enter folder name'
      return
    }
    const accountId = store.currentAccountId === 'all'
      ? store.accounts.find(item => item.isDefault)?.id || store.accounts[0]?.id
      : store.currentAccountId
    const result = store.createFolder(accountId, name)
    if (result.ok) {
      newFolderName.value = ''
    } else if (result.reason === 'exists') {
      store.statusText = `Folder "${name}" already exists`
    }
  }

  function createTag () {
    if (!newTagName.value) {
      store.statusText = 'Please enter tag name'
      return
    }
    store.saveTag({
      name: newTagName.value,
      color: newTagColor.value,
    })
    newTagName.value = ''
    newTagColor.value = '#4f7fd1'
  }

  function pickImportAccounts () {
    importAccountsRef.value?.click()
  }

  function pickImportMails () {
    importMailsRef.value?.click()
  }

  function pickRestoreBackup () {
    restoreBackupRef.value?.click()
  }

  async function readFileText (file) {
    if (!file) return ''
    return file.text()
  }

  async function onImportAccounts (event) {
    const file = event?.target?.files?.[0]
    if (!file) return
    const text = await readFileText(file)
    const result = store.importAccountsFromCsvText(text)
    if (!result.ok) {
      openConfirm({
        title: 'Import Failed',
        message: 'Account CSV format is incorrect or no valid data.',
        action: null,
      })
    }
    event.target.value = ''
  }

  async function onImportMails (event) {
    const file = event?.target?.files?.[0]
    if (!file) return
    const text = await readFileText(file)
    const result = store.importMailsFromCsvText(text)
    if (!result.ok) {
      openConfirm({
        title: 'Import Failed',
        message: 'Mail CSV format is incorrect or no valid data.',
        action: null,
      })
    }
    event.target.value = ''
  }

  async function onRestoreBackup (event) {
    const file = event?.target?.files?.[0]
    if (!file) return
    const text = await readFileText(file)
    const result = await store.restoreFromBackupText(text)
    if (!result.ok) {
      openConfirm({
        title: 'Restore Failed',
        message: 'Backup file format error, please check .feng or JSON file.',
        action: null,
      })
    }
    event.target.value = ''
  }

  function askReset () {
    openConfirm({
      title: 'Reset All Data',
      message: 'Confirm clear all accounts and emails and restore initial mail data?',
      action: () => store.resetAllData(),
    })
  }

  function openConfirm ({ title = 'Hint', message = '', action = null }) {
    confirmDialog.visible = true
    confirmDialog.title = title
    confirmDialog.message = message
    confirmDialog.action = action
  }

  function closeConfirm () {
    confirmDialog.visible = false
    confirmDialog.title = ''
    confirmDialog.message = ''
    confirmDialog.action = null
  }

  async function confirmAction () {
    const action = confirmDialog.action
    closeConfirm()
    if (typeof action === 'function') {
      await action()
    }
  }
</script>

<style scoped>
.feng-shell {
  --bg: #eef2f7;
  --panel: #ffffff;
  --line: #bcc9dc;
  --text: #152235;
  --muted: #4d5f79;
  --blue: #2f66c7;
  --blue-soft: #e5efff;
  --danger: #bf3f3f;

  min-height: calc(100vh - 24px);
  background:
    radial-gradient(circle at 10% 0%, rgba(58, 114, 216, 0.12), transparent 32%),
    radial-gradient(circle at 90% -8%, rgba(120, 130, 145, 0.08), transparent 30%),
    var(--bg);
  color: var(--text);
  font-family: 'Source Han Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  padding: 10px;
}

/* Newbie guide strip - fixed top area */
.guide-strip {
  position: sticky;
  top: 0;
  z-index: 50;
  margin-bottom: 10px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: linear-gradient(135deg, #e5efff 0%, #f0f5ff 100%);
  box-shadow: 0 4px 12px rgba(47, 102, 199, 0.1);
}

.guide-strip-inner {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
}

.guide-strip-icon {
  font-size: 22px;
  flex-shrink: 0;
}

.guide-strip-content {
  flex: 1;
}

.guide-strip-content strong {
  display: block;
  font-size: 15px;
  color: #1a3060;
  font-weight: 700;
}

.guide-strip-content small {
  display: block;
  font-size: 12px;
  color: #5c748f;
  margin-top: 2px;
}

.guide-strip-btn {
  border: 1px solid var(--line);
  border-radius: 10px;
  background: #fff;
  color: #2f66c7;
  padding: 6px 14px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
}

.guide-strip-btn:hover {
  background: #f0f5ff;
}

/* Newbie guide overlay styles (Legacy) */
.guide-overlay {
  position: fixed;
  inset: 0;
  background: rgba(12, 20, 33, 0.6);
  display: grid;
  place-items: center;
  z-index: 60;
  padding: 16px;
}

.guide-card {
  width: min(580px, 100%);
  border: 1px solid var(--line);
  border-radius: 18px;
  background: #fff;
  padding: 24px;
  box-shadow: 0 16px 40px rgba(20, 30, 46, 0.22);
}

.guide-card h2 {
  margin: 0 0 6px;
  font-size: 22px;
  color: #1a3060;
}

.guide-subtitle {
  margin: 0 0 18px;
  color: var(--muted);
  font-size: 14px;
}

.guide-steps {
  margin: 0 0 18px;
  padding: 0 0 0 20px;
  display: grid;
  gap: 10px;
}

.guide-steps li {
  font-size: 14px;
  line-height: 1.5;
  color: #2e4364;
}

.guide-steps li strong {
  color: #1a3060;
}

.guide-tips {
  background: #f5f8ff;
  border: 1px solid #d6e2f5;
  border-radius: 12px;
  padding: 12px 14px;
  margin-bottom: 18px;
  display: grid;
  gap: 8px;
}

.guide-tips p {
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
  color: #3a4f7a;
}

.tip-icon {
  margin-right: 4px;
}

.guide-actions {
  display: flex;
  justify-content: center;
}

.guide-actions button {
  min-width: 160px;
}

.lock-screen {
  min-height: calc(100vh - 44px);
  display: grid;
  place-items: center;
}

.route-switch {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 10px;
}

.route-switch-meta {
  margin: 0;
  align-self: center;
  color: var(--muted);
  font-size: 12px;
}

.route-switch-btn {
  min-height: 40px;
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 0 14px;
  font-size: 13px;
  background: #fff;
  color: #5f708d;
  cursor: pointer;
}

.route-switch-btn.active {
  border-color: #b4c7ea;
  background: var(--blue-soft);
  color: #2e5da5;
}

.lock-card {
  width: min(420px, 100%);
  border: 1px solid var(--line);
  border-radius: 16px;
  background: var(--panel);
  box-shadow: 0 12px 24px rgba(20, 30, 46, 0.1);
  padding: 18px;
  display: grid;
  gap: 10px;
}

.lock-card h1 {
  margin: 0;
  font-size: 32px;
}

.lock-card p,
.lock-card small {
  margin: 0;
  color: var(--muted);
  line-height: 1.5;
}

.lock-card input,
.lock-card button,
.topbar input,
.topbar select,
.sidebar input,
.sidebar select,
.compose-form input,
.compose-form select,
.compose-form textarea,
.inline-form input,
.inline-form select,
.inline-form textarea,
.settings-card input,
.settings-card select,
.settings-card textarea {
  min-height: 40px;
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 0 10px;
  font-size: 14px;
  color: var(--text);
  background: #fff;
}

.compose-form textarea,
.inline-form textarea,
.settings-card textarea {
  min-height: 68px;
  padding-top: 8px;
  resize: vertical;
}

button,
.primary,
.ghost {
  min-height: 40px;
  border: 1px solid #c8d4ec;
  border-radius: 10px;
  padding: 0 12px;
  font-size: 13px;
  background: #fff;
  color: var(--text);
  cursor: pointer;
}

.primary {
  background: var(--blue);
  color: #fff;
  border-color: var(--blue);
}

.ghost {
  background: #f8faff;
  color: #5f708d;
  border-color: var(--line);
}

button.danger,
.text-danger {
  color: var(--danger);
  border-color: #f1cdcd;
  background: #fff7f7;
}

.mail-space {
  min-height: calc(100vh - 44px);
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  gap: 10px;
}

.sidebar {
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--panel);
  padding: 10px;
  display: grid;
  gap: 10px;
  align-content: start;
  max-height: calc(100vh - 44px);
  overflow: auto;
}

.sidebar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.sidebar-head h2 {
  margin: 0;
  font-size: 20px;
}

.section-block {
  display: grid;
  gap: 6px;
  border-top: 1px solid #edf1f7;
  padding-top: 8px;
}

.section-block h3 {
  margin: 0;
  font-size: 13px;
  color: var(--muted);
}

.item-btn {
  width: 100%;
  min-height: 34px;
  border: 1px solid transparent;
  background: transparent;
  text-align: left;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  color: #374760;
}

.item-btn.active {
  border-color: #b4c7ea;
  background: var(--blue-soft);
  color: #2e5da5;
}

.item-btn em {
  font-style: normal;
  color: var(--muted);
  font-size: 12px;
}

.mini-log-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 6px;
}

.mini-log-list li {
  border: 1px solid #e2e9f4;
  background: #f9fbff;
  border-radius: 10px;
  padding: 7px 8px;
  display: grid;
  gap: 2px;
}

.mini-log-list strong {
  font-size: 12px;
  color: #2e4364;
}

.mini-log-list small {
  color: var(--muted);
  font-size: 11px;
}

.tag-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  display: inline-block;
  margin-right: 6px;
}

.inline-row {
  display: flex;
  gap: 6px;
  align-items: center;
}

.inline-row input {
  flex: 1;
}

.color-input {
  width: 40px;
  min-width: 40px;
  padding: 0;
}

.side-actions {
  position: sticky;
  bottom: 0;
  margin-top: 6px;
  padding-top: 8px;
  border-top: 1px solid #dce6f5;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.72), #fff 24%);
  display: grid;
  gap: 6px;
  z-index: 1;
}

.main-content {
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--panel);
  display: grid;
  grid-template-rows: auto 1fr;
  min-height: calc(100vh - 44px);
}

.stage-strip {
  border-bottom: 1px solid #edf1f7;
  padding: 12px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  gap: 10px;
  align-items: center;
  background: linear-gradient(90deg, rgba(47, 102, 199, 0.08), rgba(47, 102, 199, 0));
}

.stage-strip-main h2 {
  margin: 0;
  font-size: 19px;
  color: #152843;
}

.stage-strip-main p {
  margin: 4px 0 0;
  color: var(--muted);
  font-size: 13px;
}

.stage-strip-metrics {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.metric-chip {
  border: 1px solid #d7e2f5;
  border-radius: 10px;
  background: #fff;
  min-width: 60px;
  padding: 6px 8px;
  display: grid;
  justify-items: center;
}

.metric-chip strong {
  font-size: 14px;
  color: #20375a;
}

.metric-chip small {
  font-size: 11px;
  color: var(--muted);
}

.stage-strip-actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}

.stage-strip-actions button {
  white-space: nowrap;
}

.topbar {
  border-bottom: 1px solid #edf1f7;
  padding: 10px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 120px 120px 120px 110px auto;
  gap: 8px;
  align-items: center;
}

.topbar small {
  color: var(--muted);
  font-size: 12px;
  white-space: nowrap;
}

.status-inline {
  max-width: 260px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sync-btn {
  white-space: nowrap;
}

.filter-field {
  min-width: 0;
}

.mobile-only {
  display: none;
}

.workspace {
  display: grid;
  grid-template-columns: minmax(360px, 44%) minmax(0, 1fr);
  min-height: 0;
}

.list-pane,
.reader-pane {
  min-height: 0;
  overflow: auto;
  padding: 10px;
}

.list-pane {
  border-right: 1px solid #edf1f7;
}

.list-pagination {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid #edf1f7;
  display: grid;
  gap: 8px;
}

.pagination-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.pagination-summary {
  flex: 1;
  font-size: 12px;
  color: var(--muted);
  text-align: center;
}

.page-indicators {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  justify-content: center;
}

.page-indicators button {
  width: 36px;
  height: 36px;
  border-radius: 36px;
  font-size: 13px;
  padding: 0;
  border-color: #dfe6f3;
  background: #fff;
}

.page-indicators button.active {
  background: var(--blue);
  color: #fff;
  border-color: var(--blue);
}

.list-pane header,
.reader-pane header,
.sub-block header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}

.list-pane h3,
.reader-pane h3,
.sub-block h4 {
  margin: 0;
  font-size: 15px;
}

.batch-bar {
  margin-bottom: 8px;
  border: 1px solid #d6e0f4;
  background: #f4f8ff;
  border-radius: 10px;
  padding: 8px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.mail-list,
.thread-list,
.att-list,
.simple-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 8px;
}

.mail-item,
.queue-item,
.thread-list li,
.att-list li,
.simple-list li {
  border: 1px solid var(--line);
  border-radius: 12px;
  background: #fff;
  padding: 8px;
}

.mail-item {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 8px;
  align-items: start;
}

.mail-item.active {
  border-color: #aec3ea;
  box-shadow: 0 0 0 3px rgba(58, 114, 216, 0.12);
  /* Elder perspective: enhanced selection highlight - more prominent left border indicator */
  border-left: 4px solid #2f66c7;
  background: linear-gradient(90deg, #f0f5ff 0%, #fff 100%);
}

/* Elder perspective: selection state persistence indicator */
.mail-item.context-restored {
  animation: contextPulse 0.6s ease;
}

@keyframes contextPulse {
  0% { box-shadow: 0 0 0 0 rgba(47, 102, 199, 0.4); }
  50% { box-shadow: 0 0 0 6px rgba(47, 102, 199, 0.2); }
  100% { box-shadow: 0 0 0 3px rgba(58, 114, 216, 0.12); }
}

.mail-item.unread .mail-subject {
  font-weight: 700;
}

.mail-item.swiped .mail-actions {
  opacity: 1;
  transform: translateX(0);
  pointer-events: auto;
}

.select-box {
  display: grid;
  place-items: center;
}

.mail-core {
  display: grid;
  gap: 4px;
}

.mail-line,
.mail-subject,
.mail-preview {
  margin: 0;
}

.mail-line {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.mail-line strong {
  font-size: 13px;
}

.mail-line span,
.mail-preview {
  color: var(--muted);
  font-size: 12px;
}

.mail-subject {
  font-size: 14px;
}

.mail-account {
  margin: 0;
  color: #345278;
  font-size: 12px;
}

.mail-meta {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.badge {
  border: 1px solid #d6dfef;
  border-radius: 999px;
  padding: 2px 8px;
  color: #5e6e87;
  font-size: 11px;
}

.badge.star {
  border-color: #f0cb76;
  color: #b08328;
  background: #fff9e7;
}

.mail-actions {
  display: grid;
  gap: 4px;
  opacity: 0;
  transform: translateX(8px);
  pointer-events: none;
  transition: all 0.18s ease;
}

.mail-item:hover .mail-actions,
.mail-item.active .mail-actions {
  opacity: 1;
  transform: translateX(0);
  pointer-events: auto;
}

.reader-pane {
  display: grid;
  gap: 10px;
  align-content: start;
}

/* Elder perspective: mail reader action hints */
.reader-hints {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 8px 10px;
  background: #f5f8ff;
  border: 1px solid #d6e2f5;
  border-radius: 10px;
}

.hint-chip {
  font-size: 11px;
  color: #3a5278;
  white-space: nowrap;
}

/* Newbie guide: badge explanation bar */
.badge-guide {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  background: #fff9e7;
  border: 1px solid #f0d58c;
  border-radius: 10px;
  margin-bottom: 8px;
}

.badge-guide small {
  font-size: 12px;
  color: #6b5520;
}

.badge-guide .small {
  min-height: 28px;
  font-size: 12px;
  padding: 0 10px;
}

.mail-info p,
.mail-body p,
.simple-list small,
.thread-list small,
.att-list small {
  margin: 0;
  color: #5e6e87;
  font-size: 13px;
  line-height: 1.5;
}

.mail-info {
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 8px;
  display: grid;
  gap: 6px;
}

.burn-switch {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  color: var(--muted);
}

.mail-body {
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 10px;
  background: #fcfdff;
}

.sub-block {
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 8px;
  background: #fff;
}

.thread-list li,
.att-list li,
.simple-list li {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
  align-items: center;
}

.thread-list li strong,
.att-list li strong,
.simple-list li strong {
  font-size: 13px;
}

.modal-mask {
  position: fixed;
  inset: 0;
  background: rgba(12, 20, 33, 0.42);
  display: grid;
  place-items: center;
  padding: 12px;
  z-index: 40;
}

.compose-card,
.settings-card,
.confirm-card {
  width: min(980px, 100%);
  max-height: 92vh;
  overflow: auto;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: #fff;
  padding: 12px;
}

.stage-page {
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--panel);
  margin-top: 10px;
  min-height: calc(100vh - 96px);
  display: grid;
  grid-template-rows: auto 1fr;
}

.stage-header {
  border-bottom: 1px solid #e4ebf7;
  padding: 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.stage-eyebrow {
  margin: 0 0 4px;
  font-size: 11px;
  color: #4f678c;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.stage-header h2 {
  margin: 0;
  font-size: 20px;
}

.stage-header small {
  color: var(--muted);
  font-size: 12px;
}

.stage-body {
  padding: 10px;
  display: grid;
  gap: 10px;
}

.compose-stage-grid,
.settings-stage-grid {
  grid-template-columns: 280px minmax(0, 1fr);
}

.stage-rail {
  display: grid;
  gap: 8px;
  align-content: start;
}

.rail-card {
  border: 1px solid #dfe8f8;
  border-radius: 12px;
  background: #f9fbff;
  padding: 10px;
  display: grid;
  gap: 8px;
}

.rail-card h4 {
  margin: 0;
  font-size: 14px;
}

.rail-card .item-btn {
  border-color: #e2e8f5;
  background: #fff;
}

.rail-muted {
  margin: 0;
  color: var(--muted);
  font-size: 12px;
}

.stage-card {
  width: 100%;
  max-height: none;
}

.compose-card header,
.settings-card header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.compose-card h3,
.settings-card h3,
.confirm-card h3 {
  margin: 0;
  font-size: 16px;
}

.compose-form,
.inline-form {
  display: grid;
  gap: 8px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.form-grid label {
  display: grid;
  gap: 5px;
  color: var(--muted);
  font-size: 12px;
}

.form-grid .span-full {
  grid-column: span 2;
}

.format-row {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.drop-zone {
  border: 1px dashed #b7c7e3;
  border-radius: 10px;
  background: #f8fbff;
  padding: 10px;
  text-align: center;
}

.drop-zone p {
  margin: 0 0 8px;
  color: var(--muted);
  font-size: 13px;
}

.drop-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  flex-wrap: wrap;
}

.drop-actions small {
  color: var(--muted);
  font-size: 12px;
}

.settings-grid {
  display: grid;
  gap: 10px;
}

.settings-tabs {
  margin-bottom: 10px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: #f7faff;
  padding: 4px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
}

.settings-tabs button {
  min-height: 34px;
  border: 1px solid transparent;
  background: transparent;
  border-radius: 8px;
  color: var(--muted);
}

.settings-tabs button.active {
  background: var(--blue-soft);
  border-color: #b4c7ea;
  color: #224f9e;
  font-weight: 600;
}

.settings-tabs.vertical {
  margin-bottom: 0;
  grid-template-columns: 1fr;
}

.set-block {
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 10px;
  display: grid;
  gap: 8px;
}

.set-block h4 {
  margin: 0;
  font-size: 14px;
}

.switch-row {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #4d5f7b;
  font-size: 13px;
}

.att-groups {
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.att-groups article {
  border: 1px solid var(--line);
  border-radius: 10px;
  background: #fafcff;
  padding: 8px;
}

.att-groups h5 {
  margin: 0 0 4px;
  font-size: 13px;
}

.att-groups p {
  margin: 0;
  font-size: 12px;
  color: var(--muted);
}

.quick-actions {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.form-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.confirm-card p {
  color: var(--muted);
  line-height: 1.5;
}

.empty-item {
  margin: 0;
  border: 1px dashed #cfd8e8;
  border-radius: 10px;
  padding: 10px;
  color: var(--muted);
  text-align: center;
  font-size: 13px;
}

.error-text {
  margin: 0;
  color: var(--danger);
  font-size: 13px;
}

.lock-meta {
  margin-top: 4px;
  padding-top: 12px;
  border-top: 1px solid var(--line);
  display: grid;
  gap: 4px;
  color: var(--muted);
  font-size: 13px;
}

.lock-meta p {
  margin: 0;
}

.mobile-compose-fab {
  display: none;
}

.btn-spinner {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  margin-right: 6px;
  vertical-align: middle;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

button:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

button:disabled .btn-spinner {
  border-color: rgba(95, 112, 141, 0.3);
  border-top-color: #5f708d;
}

.status-toast {
  position: fixed;
  left: 50%;
  bottom: calc(var(--app-footer-safe-bottom, 118px) + 12px);
  transform: translateX(-50%);
  z-index: 50;
  background: rgba(21, 34, 53, 0.92);
  color: #f4f7fc;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 10px;
  padding: 10px 14px;
  font-size: 12px;
  max-width: min(90vw, 520px);
  text-align: center;
  box-shadow: 0 8px 22px rgba(8, 17, 31, 0.24);
}

@media (max-width: 1200px) {
  .topbar {
    grid-template-columns: minmax(0, 1fr) 108px 108px 108px 100px auto;
  }

  .topbar small {
    grid-column: 1 / -1;
  }
}

@media (max-width: 960px) {
  .mail-space {
    grid-template-columns: 1fr;
  }

  .sidebar {
    position: fixed;
    top: 8px;
    left: 8px;
    bottom: calc(var(--app-footer-safe-bottom, 146px) + 8px);
    width: min(320px, calc(100vw - 16px));
    z-index: 30;
    transform: translateX(-110%);
    transition: transform 0.22s ease;
  }

  .sidebar.open {
    transform: translateX(0);
  }

  .main-content {
    min-height: calc(100vh - 44px);
  }

  .mobile-only {
    display: inline-flex;
  }

  .mobile-compose-fab {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    position: fixed;
    right: 16px;
    bottom: calc(var(--app-footer-safe-bottom, 146px) + 12px);
    z-index: 35;
    border-radius: 999px;
    min-width: 82px;
    min-height: 44px;
    border: 1px solid #2f66c7;
    background: #2f66c7;
    color: #fff;
    font-weight: 600;
    box-shadow: 0 8px 20px rgba(23, 61, 129, 0.32);
  }

  .topbar {
    grid-template-columns: 54px 54px minmax(0, 1fr) 60px 74px;
  }

  .topbar .filter-field {
    grid-column: 1 / -1;
  }

  .topbar .status-inline {
    grid-column: 1 / -1;
    max-width: 100%;
  }

  .topbar .status-inline.compact {
    max-width: 100%;
  }

  .workspace {
    grid-template-columns: 1fr;
  }

  .list-pane {
    border-right: 0;
    border-bottom: 1px solid #edf1f7;
  }

  .mail-actions {
    opacity: 0;
    transform: translateX(10px);
    pointer-events: none;
    transition: all 0.2s ease;
  }

  .mail-item.swiped .mail-actions {
    opacity: 1;
    transform: translateX(0);
    pointer-events: auto;
  }

  .att-groups {
    grid-template-columns: 1fr;
  }

  .stage-strip {
    grid-template-columns: 1fr;
    align-items: stretch;
  }

  .stage-strip-metrics,
  .stage-strip-actions {
    justify-content: flex-start;
  }

  .compose-stage-grid,
  .settings-stage-grid {
    grid-template-columns: 1fr;
  }

  .list-pagination {
    padding-top: 8px;
  }
}

@media (max-width: 720px) {
  .route-switch {
    display: grid;
    grid-template-columns: 1fr;
  }

  .route-switch-meta {
    margin-top: -2px;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  .form-grid .span-full {
    grid-column: span 1;
  }

  .thread-list li,
  .att-list li,
  .simple-list li,
  .mail-item {
    grid-template-columns: 1fr;
  }

  .mail-actions {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .settings-tabs {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .stage-header {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
