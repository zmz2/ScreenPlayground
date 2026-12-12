<template>
  <div class="second-hand-app">
    <!-- Header -->
    <header class="app-header">
      <div class="header-left">
        <v-icon color="primary" icon="mdi-shopping-outline" size="24" />
        <span class="app-title">Second-hand Market</span>
      </div>
      <div class="header-right">
        <div class="user-badge">
          <v-avatar :color="store.currentUser?.avatarColor || '#1976d2'" size="28">
            <span class="user-avatar-text">{{ (store.currentUser?.nickname || 'U').charAt(0) }}</span>
          </v-avatar>
          <span class="user-name">{{ store.currentUser?.nickname || 'User' }}</span>
        </div>
      </div>
    </header>

    <!-- Main Content Area -->
    <main class="app-content">
      <!-- Home - Product List -->
      <div v-if="activeTab === 'home'" class="tab-content">
        <!-- Search Sort Bar -->
        <div class="search-bar">
          <v-text-field
            v-model="searchKeyword"
            class="search-field"
            density="compact"
            hide-details
            placeholder="Search product name, description or seller"
            prepend-inner-icon="mdi-magnify"
            variant="outlined"
            @update:model-value="store.setSearchKeyword"
          />
          <v-select
            v-model="selectedCategory"
            class="category-field"
            density="compact"
            hide-details
            :items="categoryFilterOptions"
            style="min-width: 120px"
            variant="outlined"
            @update:model-value="store.setSelectedCategory"
          />
          <v-select
            v-model="sortBy"
            class="sort-field"
            density="compact"
            hide-details
            :items="sortOptions"
            style="min-width: 120px"
            variant="outlined"
            @update:model-value="store.setSortBy"
          />
        </div>

        <!-- Product Grid -->
        <div v-if="store.filteredProducts.length > 0" class="product-grid">
          <div
            v-for="product in store.filteredProducts"
            :key="product.id"
            class="product-card"
            @click="openProductDetail(product)"
          >
            <div class="product-image" :style="{ background: product.imageColor }">
              <v-icon color="white" icon="mdi-image-outline" size="48" />
            </div>
            <div class="product-info">
              <p class="product-title">{{ product.title }}</p>
              <p class="product-price">¥ {{ product.price.toLocaleString() }}</p>
              <div class="product-meta">
                <span class="product-seller">{{ product.sellerName }}</span>
                <v-chip :color="product.status === 'on_sale' ? 'success' : 'grey'" size="x-small" variant="tonal">
                  {{ product.status === 'on_sale' ? 'On Sale' : product.status === 'sold' ? 'Sold' : 'Delisted' }}
                </v-chip>
              </div>
            </div>
          </div>
        </div>

        <!-- Empty State -->
        <div v-else class="empty-state">
          <v-icon color="grey-lighten-1" icon="mdi-package-variant" size="64" />
          <p>{{ searchKeyword ? 'No matching products found ' : 'No products on sale' }}</p>
          <v-btn v-if="searchKeyword" size="small" variant="text" @click="clearSearch">Clear Search</v-btn>
        </div>
      </div>

      <!-- Publish Page -->
      <div v-if="activeTab === 'publish'" class="tab-content">
        <div class="publish-form-wrapper">
          <h2 class="publish-title">List Your Item</h2>
          <p class="publish-subtitle">Fill in product info to list quickly</p>

          <v-form ref="formRef" v-model="formValid" class="publish-form" @submit.prevent="submitPublish">
            <v-text-field
              v-model="form.title"
              :counter="30"
              label="Product Title"
              :max-length="30"
              required
              :rules="[v => !!v || 'Title cannot be empty', v => (v && v.length <= 30) || 'Title cannot exceed 30 characters']"
              variant="outlined"
            />

            <v-textarea
              v-model="form.description"
              auto-grow
              :counter="200"
              label="Description (optional)"
              :max-length="200"
              rows="3"
              :rules="[v => !v || v.length <= 200 || 'Description cannot exceed 200 characters']"
              variant="outlined"
            />

            <v-text-field
              v-model.number="form.price"
              label="Price (¥)"
              prefix="¥"
              required
              :rules="[v => !!v || 'Price cannot be empty', v => v > 0 || 'Price must be a positive number', v => v <= 9999 || 'Price cannot exceed ¥9999']"
              type="number"
              variant="outlined"
            />

            <v-select
              v-model="form.category"
              :items="categoryOptions"
              label="Category"
              variant="outlined"
            />

            <!-- Image Preview Placeholder -->
            <div class="image-preview" :style="{ background: previewColor }">
              <v-icon color="white" icon="mdi-camera-outline" size="48" />
              <p class="preview-text">Auto-generated colorful cover</p>
            </div>

            <v-btn
              block
              class="submit-btn"
              color="primary"
              :disabled="!formValid || publishLoading"
              :loading="publishLoading"
              size="large"
              type="submit"
            >
              Publish Now
            </v-btn>
          </v-form>
        </div>
      </div>

      <!-- Profile Center -->
      <div v-if="activeTab === 'profile'" class="tab-content">
        <!-- User Info Card -->
        <div class="profile-header">
          <v-avatar :color="store.currentUser?.avatarColor || '#1976d2'" size="56">
            <span class="profile-avatar-text">{{ (store.currentUser?.nickname || 'U').charAt(0) }}</span>
          </v-avatar>
          <div class="profile-info">
            <h3 class="profile-name">{{ store.currentUser?.nickname || 'User' }}</h3>
            <p class="profile-id">User ID: {{ store.currentUser?.userId || '' }}</p>
            <v-chip v-if="store.creditBadge" :color="store.creditBadge === 'High Credit' ? 'success' : 'warning'" size="small" style="margin-top: 6px">
              <v-icon :icon="store.creditBadge === 'High Credit' ? 'mdi-shield-check' : 'mdi-alert-circle'" size="12" start />
              {{ store.creditBadge }}
            </v-chip>
          </div>
        </div>

        <!-- Credit Score Card -->
        <div class="credit-score-card">
          <div class="credit-header">
            <v-icon icon="mdi-speedometer" size="20" />
            <span>Credit Score</span>
          </div>
          <div class="credit-value" :style="{ color: store.creditScore >= 80 ? '#4caf50' : store.creditScore < 40 ? '#f44336' : '#ff9800' }">
            {{ store.creditScore }}
          </div>
          <div class="credit-bar">
            <div class="credit-fill" :style="{ width: `${store.creditScore}%`, backgroundColor: store.creditScore >= 80 ? '#4caf50' : store.creditScore < 40 ? '#f44336' : '#ff9800' }" />
          </div>
          <p class="credit-hint">Max 100 · Successful trades and good reviews improve credit</p>
        </div>

        <!-- Stats Cards -->
        <div class="stats-row">
          <div class="stat-card">
            <p class="stat-value">{{ store.myOnSaleProducts.length }}</p>
            <p class="stat-label">On Sale</p>
          </div>
          <div class="stat-card">
            <p class="stat-value">{{ store.totalSalesCount }}</p>
            <p class="stat-label">Purchased</p>
          </div>
          <div class="stat-card">
            <p class="stat-value">{{ store.favorites.length }}</p>
            <p class="stat-label">Favorites</p>
          </div>
        </div>

        <!-- My Favorites -->
        <v-expansion-panels v-model="profilePanel" variant="accordion">
          <v-expansion-panel>
            <v-expansion-panel-title>
              <v-icon icon="mdi-heart-outline" start />
              My Favorites
              <v-spacer />
              <v-chip :color="store.favorites.length > 0 ? 'warning' : 'grey'" size="small">
                {{ store.favorites.length }} items
              </v-chip>
            </v-expansion-panel-title>
            <v-expansion-panel-text>
              <div v-if="store.favorites.length > 0" class="favorites-list">
                <div v-for="fav in store.favorites" :key="fav.id" class="favorite-item">
                  <div class="favorite-main">
                    <div class="favorite-image" :style="{ background: (fav.productSnapshot || '').includes('Resale') ? '#96CEB4' : '#FF6B6B' }">
                      <v-icon color="white" :icon="fav.isExpired ? 'mdi-close-circle-outline' : 'mdi-heart-outline'" size="24" />
                    </div>
                    <div class="favorite-info">
                      <p class="favorite-title">{{ fav.product?.title || 'Unknown Product' }}</p>
                      <p class="favorite-detail">¥ {{ fav.product?.price?.toLocaleString() || 0 }} · {{ fav.product?.sellerName || '' }}</p>
                      <p class="favorite-time">{{ formatTime(fav.createdAt) }}</p>
                    </div>
                  </div>
                  <v-chip v-if="fav.isExpired" color="grey" size="x-small" variant="tonal">Expired</v-chip>
                  <v-btn v-else size="small" variant="text" @click="openProductDetail({ id: fav.product?.productId })">View</v-btn>
                </div>
              </div>
              <div v-else class="empty-list">
                <v-icon color="grey-lighten-1" icon="mdi-heart-outline" size="40" />
                <p>No favorites yet</p>
                <v-btn size="small" variant="text" @click="activeTab = 'home'">Browse</v-btn>
                <v-btn size="small" variant="text" @click="activeTab = 'publish'">Sell Now</v-btn>
              </div>
            </v-expansion-panel-text>
          </v-expansion-panel>

          <!-- My Listings -->
          <v-expansion-panel>
            <v-expansion-panel-title>
              <v-icon icon="mdi-package-variant-closed" start />
              My Listings
              <v-spacer />
              <v-chip :color="store.myPublishedProducts.length > 0 ? 'primary' : 'grey'" size="small">
                {{ store.myPublishedProducts.length }} items
              </v-chip>
            </v-expansion-panel-title>
            <v-expansion-panel-text>
              <div v-if="store.myPublishedProducts.length > 0" class="my-products-list">
                <div v-for="product in store.myPublishedProducts" :key="product.id" class="my-product-item">
                  <div class="my-product-main">
                    <div class="my-product-image" :style="{ background: product.imageColor }">
                      <v-icon color="white" icon="mdi-image-outline" size="24" />
                    </div>
                    <div class="my-product-info">
                      <p class="my-product-title">{{ product.title }}</p>
                      <p class="my-product-price">¥ {{ product.price.toLocaleString() }}</p>
                      <v-chip
                        :color="product.status === 'on_sale' ? 'success' : 'grey'"
                        size="x-small"
                        style="margin-top: 4px"
                        variant="tonal"
                      >
                        {{ product.status === 'on_sale' ? 'On Sale ' : 'Delisted' }}
                      </v-chip>
                    </div>
                  </div>
                  <div class="my-product-actions">
                    <v-btn
                      v-if="product.status === 'on_sale'"
                      size="small"
                      variant="text"
                      @click="openEditDialog(product)"
                    >
                      Edit
                    </v-btn>
                    <v-btn
                      v-if="product.status === 'on_sale'"
                      color="warning"
                      size="small"
                      variant="text"
                      @click="confirmOffShelf(product)"
                    >
                      Delist
                    </v-btn>
                    <span v-else class="off-shelf-note">Delisted, no actions available</span>
                  </div>
                </div>
              </div>
              <div v-else class="empty-list">
                <v-icon color="grey-lighten-1" icon="mdi-package-variant" size="40" />
                <p>No listings yet</p>
                <v-btn size="small" variant="text" @click="activeTab = 'publish'">Sell Now</v-btn>
              </div>
            </v-expansion-panel-text>
          </v-expansion-panel>

          <!-- My Purchases -->
          <v-expansion-panel>
            <v-expansion-panel-title>
              <v-icon icon="mdi-cart-outline" start />
              My Purchases
              <v-spacer />
              <v-chip :color="store.purchasedList.length > 0 ? 'success' : 'grey'" size="small">
                {{ store.purchasedList.length }} items
              </v-chip>
            </v-expansion-panel-title>
            <v-expansion-panel-text>
              <div v-if="store.purchasedList.length > 0" class="purchased-list">
                <div v-for="item in store.purchasedList" :key="item.id" class="purchased-item">
                  <div class="purchased-main">
                    <div class="purchased-image" :style="{ background: item.imageColor }">
                      <v-icon color="white" icon="mdi-check-circle-outline" size="24" />
                    </div>
                    <div class="purchased-info">
                      <p class="purchased-title">{{ item.productTitle }}</p>
                      <p class="purchased-detail">Seller: {{ item.sellerName }} · ¥ {{ item.price.toLocaleString() }}</p>
                      <p class="purchased-time">{{ formatTime(item.boughtAt) }}</p>
                      <div class="purchased-actions">
                        <v-btn
                          v-if="!item.rated"
                          color="warning"
                          size="x-small"
                          style="padding-left: 0"
                          variant="text"
                          @click="openReviewDialog(item)"
                        >
                          <v-icon icon="mdi-star" size="12" start />
                          Rate
                        </v-btn>
                        <v-btn
                          v-else
                          color="primary"
                          size="x-small"
                          style="padding-left: 0"
                          variant="text"
                          @click="openFollowUpDialog(item)"
                        >
                          <v-icon icon="mdi-plus" size="12" start />
                          Follow-up
                        </v-btn>
                        <v-btn
                          v-if="!item.relisted"
                          color="primary"
                          size="x-small"
                          style="padding-left: 0; margin-left: 8px"
                          variant="text"
                          @click="doRelist(item)"
                        >
                          <v-icon icon="mdi-refresh" size="12" start />
                          Relist
                        </v-btn>
                        <span v-else size="x-small" style="font-size: 0.7rem; color: #999">Relisted</span>
                      </div>
                    </div>
                  </div>
                  <v-chip color="success" size="x-small" variant="tonal">Purchased</v-chip>
                </div>
              </div>
              <div v-else class="empty-list">
                <v-icon color="grey-lighten-1" icon="mdi-cart-outline" size="40" />
                <p>No purchases yet</p>
                <v-btn size="small" variant="text" @click="activeTab = 'home'">Browse</v-btn>
              </div>
            </v-expansion-panel-text>
          </v-expansion-panel>
        </v-expansion-panels>
      </div>
    </main>

    <!-- Floating Publish Button -->
    <v-btn
      v-if="activeTab !== 'publish'"
      class="floating-publish-btn"
      color="primary"
      fab
      icon="mdi-plus"
      size="large"
      @click="activeTab = 'publish'"
    />

    <!-- Bottom Navigation -->
    <nav class="bottom-nav">
      <button
        class="nav-item"
        :class="{ active: activeTab === 'home' }"
        type="button"
        @click="activeTab = 'home'"
      >
        <v-icon :icon="activeTab === 'home' ? 'mdi-home' : 'mdi-home-outline'" size="22" />
        <span>Home</span>
      </button>
      <button
        class="nav-item"
        :class="{ active: activeTab === 'publish' }"
        type="button"
        @click="activeTab = 'publish'"
      >
        <v-icon :icon="activeTab === 'publish' ? 'mdi-plus-circle' : 'mdi-plus-circle-outline'" size="22" />
        <span>Sell</span>
      </button>
      <button
        class="nav-item"
        :class="{ active: activeTab === 'profile' }"
        type="button"
        @click="activeTab = 'profile'"
      >
        <v-icon :icon="activeTab === 'profile' ? 'mdi-account' : 'mdi-account-outline'" size="22" />
        <span>Profile</span>
      </button>
    </nav>

    <!-- Product Detail Dialog -->
    <v-dialog v-model="showDetailDialog" max-width="520" scrollable>
      <v-card v-if="detailProduct" class="detail-dialog">
        <v-card-text>
          <div class="detail-image" :style="{ background: detailProduct.imageColor }">
            <v-icon color="white" icon="mdi-image-outline" size="80" />
            <v-btn
              class="favorite-btn"
              :color="store.isProductFavorited(detailProduct.id) ? 'warning' : 'grey'"
              icon
              size="small"
              @click="store.toggleFavorite(detailProduct)"
            >
              <v-icon :icon="store.isProductFavorited(detailProduct.id) ? 'mdi-heart' : 'mdi-heart-outline'" />
            </v-btn>
          </div>
          <div class="detail-info">
            <h2 class="detail-title">{{ detailProduct.title }}</h2>
            <p class="detail-price">¥ {{ detailProduct.price.toLocaleString() }}</p>
            <div class="detail-meta-row">
              <span class="detail-seller">
                <v-icon icon="mdi-account-outline" size="16" />
                {{ detailProduct.sellerName }}
              </span>
              <v-chip :color="detailProduct.status === 'on_sale' ? 'success' : 'grey'" size="small" variant="tonal">
                {{ detailProduct.status === 'on_sale' ? 'On Sale ' : 'Sold' }}
              </v-chip>
            </div>
            <p class="detail-desc">{{ detailProduct.description }}</p>
            <p class="detail-time">Published {{ formatTime(detailProduct.createdAt) }}</p>

            <!-- Seller Rating -->
            <div v-if="sellerRating" class="seller-rating">
              <p class="rating-title">
                <v-icon color="warning" icon="mdi-star" size="14" />
                Seller Rating
              </p>
              <div class="rating-items">
                <span>Accuracy: {{ sellerRating.match }}⭐</span>
                <span>Service: {{ sellerRating.service }}⭐</span>
                <span>Communication: {{ sellerRating.logistics }}⭐</span>
                <span class="rating-count">({{ sellerRating.count }} reviews)</span>
              </div>
            </div>

            <!-- Credit Badge -->
            <v-chip v-if="store.creditBadge" :color="store.creditBadge === 'High Credit' ? 'success' : 'warning'" size="small" style="margin-top: 8px">
              <v-icon :icon="store.creditBadge === 'High Credit' ? 'mdi-shield-check ' : 'mdi-alert-circle start'" size="14" />
              {{ store.creditBadge }}
            </v-chip>

            <!-- Comments Section -->
            <div class="comments-section">
              <p class="comments-title">
                <v-icon icon="mdi-message-text-outline" size="16" />
                Comments ({{ productComments.length }})
              </p>
              <div class="comments-list">
                <div v-for="comment in productComments" :key="comment.id" class="comment-item">
                  <div class="comment-header">
                    <span class="comment-user">{{ comment.userName }}</span>
                    <span class="comment-time">{{ formatTime(comment.createdAt) }}</span>
                  </div>
                  <p class="comment-content">{{ comment.content }}</p>
                </div>
                <p v-if="productComments.length === 0" class="no-comments">No comments yet</p>
              </div>
              <v-form class="comment-form" @submit.prevent="submitComment">
                <v-text-field
                  v-model="commentContent"
                  :counter="100"
                  density="compact"
                  hide-details
                  label="Write a comment (max 100 chars)"
                  :max-length="100"
                  variant="outlined"
                />
                <v-btn color="primary" size="small" type="submit">
                  <v-icon icon="mdi-send" size="14" start />
                  Send
                </v-btn>
              </v-form>
            </div>
          </div>
        </v-card-text>
        <v-card-actions class="detail-actions">
          <v-btn variant="outlined" @click="showDetailDialog = false">Close</v-btn>
          <v-btn
            v-if="detailProduct.status === 'on_sale' && detailProduct.sellerId !== store.currentUser.userId"
            variant="text"
            @click="openBargainDialog"
          >
            <v-icon icon="mdi-tag-minus" size="16" start />
            Bargain
          </v-btn>
          <v-btn
            v-if="detailProduct.status === 'on_sale' && detailProduct.sellerId !== store.currentUser.userId"
            block
            class="buy-btn"
            color="primary"
            @click="confirmBuy"
          >
            <v-icon icon="mdi-cart-outline" start />
            Buy Now
          </v-btn>
          <v-btn v-else-if="detailProduct.sellerId === store.currentUser.userId" disabled variant="outlined">
            Your own product
          </v-btn>
          <v-btn v-else disabled variant="outlined">Product sold</v-btn>
          <v-btn
            v-if="detailProduct.sellerId !== store.currentUser.userId"
            color="error"
            size="small"
            variant="text"
            @click="openReportDialog('product', detailProduct.id)"
          >
            <v-icon icon="mdi-flag" size="14" start />
            Report
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Buy Confirm Dialog -->
    <v-dialog v-model="showBuyConfirm" max-width="360">
      <v-card>
        <v-card-title>Confirm Purchase</v-card-title>
        <v-card-text>
          <p>Are you sure you want to buy <strong>{{ detailProduct?.title }}</strong>?</p>
          <p class="confirm-price">Price: ¥ {{ detailProduct?.price?.toLocaleString() }}</p>
        </v-card-text>
        <v-card-actions>
          <v-btn variant="text" @click="showBuyConfirm = false">Cancel</v-btn>
          <v-btn color="primary" variant="flat" @click="doBuy">Confirm</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Edit Product Dialog -->
    <v-dialog v-model="showEditDialog" max-width="480">
      <v-card v-if="editProduct">
        <v-card-title>Edit Product</v-card-title>
        <v-card-text>
          <v-form ref="editFormRef" v-model="editFormValid">
            <v-text-field
              v-model="editForm.title"
              :counter="30"
              label="Product Title"
              :max-length="30"
              required
              :rules="[v => !!v || 'Title cannot be empty']"
              variant="outlined"
            />
            <v-textarea
              v-model="editForm.description"
              auto-grow
              :counter="200"
              label="Description"
              :max-length="200"
              rows="2"
              variant="outlined"
            />
            <v-text-field
              v-model.number="editForm.price"
              label="Price (¥)"
              prefix="¥"
              required
              :rules="[v => v > 0 || 'Price must be a positive number']"
              type="number"
              variant="outlined"
            />
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-btn variant="text" @click="showEditDialog = false">Cancel</v-btn>
          <v-btn color="primary" variant="flat" @click="saveEdit">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Confirm Delist Dialog -->
    <v-dialog v-model="showOffShelfConfirm" max-width="360">
      <v-card>
        <v-card-title>Confirm Delist</v-card-title>
        <v-card-text>
          <p>Are you sure you want to delist <strong>{{ offShelfProduct?.title }}</strong>?</p>
          <p class="confirm-note">Once delisted, the product will no longer be visible in the marketplace and cannot be relisted.</p>
        </v-card-text>
        <v-card-actions>
          <v-btn variant="text" @click="showOffShelfConfirm = false">Cancel</v-btn>
          <v-btn color="warning" variant="flat" @click="doOffShelf">Confirm Delist</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Review Dialog -->
    <v-dialog v-model="showReviewDialog" max-width="480">
      <v-card v-if="reviewPurchase">
        <v-card-title>Rate Transaction</v-card-title>
        <v-card-text>
          <p class="review-product">{{ reviewPurchase.productTitle }}</p>
          <v-form ref="reviewFormRef">
            <p class="rating-label">Item as Described</p>
            <v-rating v-model="reviewForm.starMatch" color="warning" :length="5" :size="28" />

            <p class="rating-label">Service Attitude</p>
            <v-rating v-model="reviewForm.starService" color="warning" :length="5" :size="28" />

            <p class="rating-label">Logistics / Communication</p>
            <v-rating v-model="reviewForm.starLogistics" color="warning" :length="5" :size="28" />

            <v-textarea
              v-model="reviewForm.comment"
              auto-grow
              :counter="200"
              label="Written review (optional)"
              :max-length="200"
              rows="2"
              variant="outlined"
            />
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-btn variant="text" @click="showReviewDialog = false">Cancel</v-btn>
          <v-btn color="primary" variant="flat" @click="doSubmitReview">Submit</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Follow-up Dialog -->
    <v-dialog v-model="showFollowUpDialog" max-width="480">
      <v-card v-if="followUpReview">
        <v-card-title>Follow-up Review</v-card-title>
        <v-card-text>
          <p class="review-product">Previous review: {{ followUpReview.comment || 'No written review' }}</p>
          <v-textarea
            v-model="followUpContent"
            auto-grow
            :counter="200"
            label="Follow-up Content"
            :max-length="200"
            rows="3"
            variant="outlined"
          />
        </v-card-text>
        <v-card-actions>
          <v-btn variant="text" @click="showFollowUpDialog = false">Cancel</v-btn>
          <v-btn color="primary" variant="flat" @click="doSubmitFollowUp">Submit Follow-up</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Bargain Dialog -->
    <v-dialog v-model="showBargainDialog" max-width="400">
      <v-card v-if="bargainProduct">
        <v-card-title>Bargain</v-card-title>
        <v-card-text>
          <p class="bargain-product">{{ bargainProduct.title }}</p>
          <p class="bargain-original-price">Original price: ¥ {{ bargainProduct.price.toLocaleString() }}</p>
          <v-text-field
            v-model.number="bargainPrice"
            label="Expected Price"
            prefix="¥"
            required
            :rules="[v => !!v || 'Price cannot be empty', v => v < bargainProduct.price || 'Must be lower than original', v => v >= 1 || 'Minimum ¥1']"
            type="number"
            variant="outlined"
          />
        </v-card-text>
        <v-card-actions>
          <v-btn variant="text" @click="showBargainDialog = false">Cancel</v-btn>
          <v-btn color="primary" variant="flat" @click="doSubmitBargain">Start Bargain</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Report Dialog -->
    <v-dialog v-model="showReportDialog" max-width="400">
      <v-card>
        <v-card-title>Report</v-card-title>
        <v-card-text>
          <v-select
            v-model="reportType"
            :items="reportTypeOptions"
            label="Report Type"
            variant="outlined"
          />
          <v-select
            v-model="reportReason"
            :items="reportReasonOptions"
            label="Reason"
            variant="outlined"
          />
          <v-textarea
            v-model="reportDetail"
            auto-grow
            :counter="200"
            label="Details (optional)"
            :max-length="200"
            rows="2"
            variant="outlined"
          />
        </v-card-text>
        <v-card-actions>
          <v-btn variant="text" @click="showReportDialog = false">Cancel</v-btn>
          <v-btn color="error" variant="flat" @click="doSubmitReport">Submit Report</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Toast -->
    <v-snackbar v-model="store.showToast" :color="store.toastType === 'success' ? 'success' : 'error'" location="top" timeout="2500">
      <v-icon :icon="store.toastType === 'success' ? 'mdi-check-circle' : 'mdi-alert-circle'" start />
      {{ store.toastMessage }}
    </v-snackbar>
  </div>
</template>

<script setup>
  import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
  import { CATEGORIES } from '@/apps/second-hand/data/generator'
  import { useSecondHandStore } from '@/apps/second-hand/stores/secondHand'

  const store = useSecondHandStore()
  const activeTab = ref('home')
  const profilePanel = ref(null)
  const isPageAlive = ref(true)

  onMounted(() => {
    isPageAlive.value = true
  })

  onUnmounted(() => {
    isPageAlive.value = false
  })

  // Search and Sort
  const searchKeyword = ref('')
  const selectedCategory = ref('All')
  const categoryFilterOptions = ['All', 'Electronics', 'Fashion', 'Home', 'Sports', 'Books', 'Instruments', 'Other']
  const sortBy = ref('default')
  const sortOptions = [
    { title: 'Default', value: 'default' },
    { title: 'Price Ascending', value: 'price_asc' },
    { title: 'Price Descending', value: 'price_desc' },
    { title: 'Newest', value: 'newest' },
  ]

  // Product Details and Comments
  const commentContent = ref('')
  const productComments = computed(() => {
    if (!detailProduct.value) return []
    return store.getProductComments(detailProduct.value.id)
  })
  const sellerRating = computed(() => {
    if (!detailProduct.value) return null
    return store.getSellerRating(detailProduct.value.sellerId)
  })

  function submitComment () {
    if (!commentContent.value.trim()) return
    if (store.addComment(detailProduct.value.id, commentContent.value)) {
      commentContent.value = ''
    }
  }

  // Publish Form
  const formRef = ref(null)
  const formValid = ref(false)
  const publishLoading = ref(false)
  const form = reactive({
    title: '',
    description: '',
    price: '',
    category: 'Other',
  })
  const categoryOptions = ['Other', ...CATEGORIES.filter(c => c !== 'Other')]
  const previewColor = computed(() => {
    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#F7DC6F', '#BB8FCE']
    return colors[Math.floor(Math.random() * colors.length)]
  })

  function clearSearch () {
    searchKeyword.value = ''
    store.setSearchKeyword('')
  }

  function submitPublish () {
    if (!formValid.value) return
    publishLoading.value = true
    setTimeout(() => {
      store.publishProduct({ ...form })
      publishLoading.value = false
      form.title = ''
      form.description = ''
      form.price = ''
      form.category = 'Other'
      activeTab.value = 'home'
    }, 500)
  }

  // ProductDetails
  const showDetailDialog = ref(false)
  const detailProduct = ref(null)
  const showBuyConfirm = ref(false)

  function openProductDetail (product) {
    if (!product || !product.id) return
    const fullProduct = store.products.find(p => p.id === product.id)
    detailProduct.value = fullProduct || product
    store.selectProduct(detailProduct.value)
    showDetailDialog.value = true
  }

  function confirmBuy () {
    showDetailDialog.value = false
    showBuyConfirm.value = true
  }

  function doBuy () {
    showBuyConfirm.value = false
    if (detailProduct.value) {
      store.buyProduct(detailProduct.value.id)
    }
  }

  // EditProduct
  const showEditDialog = ref(false)
  const editProduct = ref(null)
  const editFormRef = ref(null)
  const editFormValid = ref(false)
  const editForm = reactive({
    title: '',
    description: '',
    price: '',
  })

  function openEditDialog (product) {
    editProduct.value = product
    store.selectProduct(product)
    editForm.title = product.title
    editForm.description = product.description
    editForm.price = product.price
    showEditDialog.value = true
  }

  function saveEdit () {
    if (!editFormValid.value) return
    store.editProduct(editProduct.value.id, { ...editForm })
    showEditDialog.value = false
  }

  // UnlistProduct
  const showOffShelfConfirm = ref(false)
  const offShelfProduct = ref(null)

  function confirmOffShelf (product) {
    offShelfProduct.value = product
    store.selectProduct(product)
    showOffShelfConfirm.value = true
  }

  function doOffShelf () {
    showOffShelfConfirm.value = false
    if (offShelfProduct.value) {
      store.offShelfProduct(offShelfProduct.value.id)
    }
  }

  // One-click Relist
  function doRelist (purchase) {
    if (store.relistProduct(purchase)) {
      activeTab.value = 'home'
    }
  }

  // Review functionality
  const showReviewDialog = ref(false)
  const reviewPurchase = ref(null)
  const reviewFormRef = ref(null)
  const reviewForm = reactive({
    starMatch: 5,
    starService: 5,
    starLogistics: 5,
    comment: '',
  })

  function openReviewDialog (purchase) {
    reviewPurchase.value = purchase
    reviewForm.starMatch = 5
    reviewForm.starService = 5
    reviewForm.starLogistics = 5
    reviewForm.comment = ''
    showReviewDialog.value = true
  }

  function doSubmitReview () {
    if (!reviewPurchase.value) return
    const success = store.submitReview({
      purchaseId: reviewPurchase.value.id,
      fromUserId: store.currentUser.userId,
      toUserId: reviewPurchase.value.sellerId,
      role: 'buyer',
      starMatch: reviewForm.starMatch,
      starService: reviewForm.starService,
      starLogistics: reviewForm.starLogistics,
      comment: reviewForm.comment,
    })
    if (success) {
      showReviewDialog.value = false
    }
  }

  // Follow-up Feature
  const showFollowUpDialog = ref(false)
  const followUpReview = ref(null)
  const followUpContent = ref('')

  function openFollowUpDialog (purchase) {
    const review = store.reviews.find(r => r.purchaseId === purchase.id && r.role === 'buyer')
    if (!review) {
      store.showToastMsg('No review to follow up', 'error')
      return
    }
    followUpReview.value = review
    followUpContent.value = ''
    showFollowUpDialog.value = true
  }

  function doSubmitFollowUp () {
    if (!followUpReview.value || !followUpContent.value.trim()) return
    const success = store.submitFollowUp(followUpReview.value.id, followUpContent.value.trim())
    if (success) {
      showFollowUpDialog.value = false
    }
  }

  // BargainFeature
  const showBargainDialog = ref(false)
  const bargainProduct = ref(null)
  const bargainPrice = ref('')

  function openBargainDialog () {
    bargainProduct.value = detailProduct.value
    bargainPrice.value = ''
    showBargainDialog.value = true
  }

  function doSubmitBargain () {
    if (!bargainProduct.value || !bargainPrice.value) return
    const success = store.submitBargainRequest(bargainProduct.value.id, bargainPrice.value)
    if (success) {
      showBargainDialog.value = false
    }
  }

  // ReportFeature
  const showReportDialog = ref(false)
  const reportType = ref('product')
  const reportTargetId = ref('')
  const reportReason = ref('')
  const reportDetail = ref('')
  const reportTypeOptions = [
    { title: 'Product Report', value: 'product' },
    { title: 'Comment Report', value: 'comment' },
  ]
  const reportReasonOptions = [
    'False information',
    'Inappropriate content',
    'Malicious bargaining',
    'Abusive language',
  ]

  function openReportDialog (type, targetId) {
    reportType.value = type
    reportTargetId.value = targetId
    reportReason.value = ''
    reportDetail.value = ''
    showReportDialog.value = true
  }

  function doSubmitReport () {
    if (!reportTargetId.value || !reportReason.value) return
    const success = store.submitReport(reportTargetId.value, reportType.value, reportReason.value + (reportDetail.value ? ' : ' + reportDetail.value : ''))
    if (success) {
      showReportDialog.value = false
    }
  }

  // Utility functions
  function formatTime (timestamp) {
    if (!timestamp) return ''
    const now = Date.now()
    const diff = now - timestamp
    const minutes = Math.floor(diff / 60_000)
    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    const days = Math.floor(hours / 24)
    if (days < 7) return `${days}d ago`
    return new Date(timestamp).toLocaleDateString('en-US')
  }
</script>

<style scoped>
.second-hand-app {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #f5f7fa;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: white;
  border-bottom: 1px solid #e8e8e8;
  flex-shrink: 0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.app-title {
  font-size: 1.2rem;
  font-weight: 700;
  color: #1a1a2e;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.user-badge {
  display: flex;
  align-items: center;
  gap: 8px;
}

.user-avatar-text {
  font-size: 14px;
  font-weight: 700;
  color: white;
}

.user-name {
  font-size: 0.85rem;
  font-weight: 600;
  color: #333;
}

.app-content {
  flex: 1;
  overflow-y: auto;
  padding-bottom: 70px;
}

.tab-content {
  padding: 16px;
}

.search-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
}

.search-field {
  flex: 1;
}

.category-field {
  min-width: 120px;
}

.product-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 12px;
}

.product-card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
  transition: box-shadow 0.2s ease, transform 0.2s ease;
  border: 1px solid #eee;
}

.product-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  transform: translateY(-2px);
}

.product-image {
  height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.product-info {
  padding: 12px;
}

.product-title {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 600;
  color: #333;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-price {
  margin: 4px 0 8px;
  font-size: 1rem;
  font-weight: 700;
  color: #e74c3c;
}

.product-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.product-seller {
  font-size: 0.75rem;
  color: #888;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 48px;
  color: #888;
}

/* Publish page styles */
.publish-form-wrapper {
  max-width: 480px;
  margin: 0 auto;
  background: white;
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.publish-title {
  margin: 0 0 4px;
  font-size: 1.3rem;
  font-weight: 700;
  color: #1a1a2e;
}

.publish-subtitle {
  margin: 0 0 20px;
  font-size: 0.9rem;
  color: #888;
}

.publish-form {
  display: grid;
  gap: 16px;
}

.image-preview {
  height: 120px;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.preview-text {
  color: rgba(255, 255, 255, 0.9);
  font-size: 0.85rem;
}

.submit-btn {
  margin-top: 8px;
}

/* Profile center styles */
.profile-header {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: white;
  border-radius: 16px;
  margin-bottom: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.profile-avatar-text {
  font-size: 24px;
  font-weight: 700;
  color: white;
}

.profile-info {
  flex: 1;
}

.profile-name {
  margin: 0;
  font-size: 1.2rem;
  font-weight: 700;
  color: #1a1a2e;
}

.profile-id {
  margin: 4px 0 0;
  font-size: 0.8rem;
  color: #888;
}

.stats-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-bottom: 16px;
}

.stat-card {
  background: white;
  border-radius: 12px;
  padding: 16px;
  text-align: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.stat-value {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 800;
  color: #1a1a2e;
}

.stat-label {
  margin: 4px 0 0;
  font-size: 0.8rem;
  color: #888;
}

.my-products-list,
.purchased-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 0;
}

.my-product-item,
.purchased-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 10px;
  border-radius: 10px;
  background: #f9f9f9;
}

.my-product-main,
.purchased-main {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  min-width: 0;
}

.my-product-image,
.purchased-image {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.my-product-info,
.purchased-info {
  flex: 1;
  min-width: 0;
}

.my-product-title,
.purchased-title {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 600;
  color: #333;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.my-product-price {
  margin: 2px 0 0;
  font-size: 0.85rem;
  color: #e74c3c;
  font-weight: 600;
}

.purchased-detail {
  margin: 2px 0 0;
  font-size: 0.8rem;
  color: #888;
}

.purchased-time {
  margin: 2px 0 0;
  font-size: 0.75rem;
  color: #aaa;
}

.my-product-actions {
  display: flex;
  gap: 4px;
}

.off-shelf-note {
  font-size: 0.75rem;
  color: #999;
  padding: 0 8px;
}

.reset-warn-list {
  margin: 12px 0 8px;
  padding-left: 20px;
  color: #d32f2f;
  font-size: 0.9rem;
  line-height: 1.6;
}

.reset-warn-list li {
  margin-bottom: 4px;
}

.empty-list {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 24px;
  color: #888;
}

.reset-btn {
  margin-top: 16px;
  border-radius: 12px;
}

/* Credit score card */
.credit-score-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.credit-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.95rem;
  font-weight: 600;
  color: #333;
  margin-bottom: 12px;
}

.credit-value {
  font-size: 2.5rem;
  font-weight: 800;
  text-align: center;
  margin-bottom: 8px;
}

.credit-bar {
  height: 8px;
  background: #f0f0f0;
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 8px;
}

.credit-fill {
  height: 100%;
  border-radius: 4px;
  transition: width 0.3s ease;
}

.credit-hint {
  margin: 0;
  font-size: 0.8rem;
  color: #999;
  text-align: center;
}

/* Favorite List */
.favorites-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 0;
}

.favorite-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 10px;
  border-radius: 10px;
  background: #f9f9f9;
}

.favorite-main {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  min-width: 0;
}

.favorite-image {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.favorite-info {
  flex: 1;
  min-width: 0;
}

.favorite-title {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 600;
  color: #333;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.favorite-detail {
  margin: 2px 0 0;
  font-size: 0.8rem;
  color: #888;
}

.favorite-time {
  margin: 2px 0 0;
  font-size: 0.75rem;
  color: #aaa;
}

/* Floating publish button */
.floating-publish-btn {
  position: fixed;
  bottom: 80px;
  right: 20px;
  z-index: 10;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

/* Bottom navigation */
.bottom-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  justify-content: space-around;
  background: white;
  border-top: 1px solid #e8e8e8;
  padding: 8px 0 4px;
  z-index: 10;
}

.nav-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 6px 16px;
  border: none;
  background: none;
  color: #888;
  cursor: pointer;
  border-radius: 8px;
  transition: color 0.2s ease;
}

.nav-item span {
  font-size: 0.72rem;
}

.nav-item.active {
  color: #1976d2;
}

.nav-item:hover {
  background: #f0f4ff;
}

/* Product detail dialog */
.detail-dialog .v-card-text {
  padding: 0;
}

.detail-image {
  height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

.favorite-btn {
  position: absolute;
  top: 12px;
  right: 12px;
}

.seller-rating {
  margin-top: 16px;
  padding: 12px;
  background: #f9f9f9;
  border-radius: 8px;
}

.rating-title {
  margin: 0 0 8px;
  font-size: 0.9rem;
  font-weight: 600;
  color: #333;
}

.rating-items {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 0.85rem;
  color: #666;
}

.rating-count {
  color: #999;
}

.comments-section {
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid #eee;
}

.comments-title {
  margin: 0 0 12px;
  font-size: 0.95rem;
  font-weight: 600;
  color: #333;
}

.comments-list {
  max-height: 200px;
  overflow-y: auto;
  margin-bottom: 12px;
}

.comment-item {
  padding: 10px;
  border-bottom: 1px solid #f0f0f0;
}

.comment-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 4px;
}

.comment-user {
  font-size: 0.85rem;
  font-weight: 600;
  color: #333;
}

.comment-time {
  font-size: 0.75rem;
  color: #999;
}

.comment-content {
  margin: 0;
  font-size: 0.9rem;
  color: #555;
  line-height: 1.4;
}

.no-comments {
  text-align: center;
  color: #999;
  padding: 20px;
  font-size: 0.9rem;
}

.comment-form {
  display: flex;
  gap: 8px;
  align-items: center;
}

.comment-form .v-text-field {
  flex: 1;
}

/* Review and follow-up dialogs */
.review-product,
.bargain-product {
  margin: 0 0 8px;
  font-size: 1rem;
  font-weight: 600;
  color: #333;
}

.bargain-original-price {
  margin: 0 0 16px;
  font-size: 0.9rem;
  color: #888;
  text-decoration: line-through;
}

.rating-label {
  margin: 12px 0 4px;
  font-size: 0.9rem;
  font-weight: 600;
  color: #333;
}

.purchased-actions {
  display: flex;
  gap: 4px;
  margin-top: 4px;
}

.detail-info {
  padding: 20px;
}

.detail-title {
  margin: 0;
  font-size: 1.3rem;
  font-weight: 700;
  color: #1a1a2e;
}

.detail-price {
  margin: 8px 0 12px;
  font-size: 1.5rem;
  font-weight: 800;
  color: #e74c3c;
}

.detail-meta-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.detail-seller {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.9rem;
  color: #555;
}

.detail-desc {
  margin: 0 0 12px;
  font-size: 0.95rem;
  color: #555;
  line-height: 1.6;
}

.detail-time {
  margin: 0;
  font-size: 0.8rem;
  color: #aaa;
}

.detail-actions {
  padding: 12px 20px;
  border-top: 1px solid #eee;
}

.buy-btn {
  border-radius: 10px;
}

.confirm-price {
  margin: 12px 0 0;
  font-size: 1.2rem;
  font-weight: 700;
  color: #e74c3c;
}

.confirm-note {
  margin: 8px 0 0;
  font-size: 0.85rem;
  color: #888;
}

@media (max-width: 600px) {
  .product-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .search-bar {
    flex-direction: column;
  }

  .sort-field {
    min-width: unset;
  }
}

</style>
