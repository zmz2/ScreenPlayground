import { defineStore } from 'pinia'
import { generateProduct, generateStoreData } from '@/apps/second-hand/data/generator'
import { eventBus } from '@/shared/controller'

const STORAGE_KEY = 'second-hand-store'

function lsGet () {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    return v ? JSON.parse(v) : null
  } catch {
    return null
  }
}

function lsSet (state) {
  try {
    const toSave = {
      products: state.products,
      currentUser: state.currentUser,
      sellers: state.sellers,
      purchasedList: state.purchasedList,
      comments: state.comments,
      reviews: state.reviews,
      bargainRequests: state.bargainRequests,
      favorites: state.favorites,
      creditScore: state.creditScore,
      reports: state.reports,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave))
  } catch {}
}

function createInitialState () {
  const saved = lsGet()
  let data
  data = saved && saved.products && saved.currentUser && saved.products.length > 0
    ? {
        products: saved.products,
        currentUser: saved.currentUser,
        sellers: saved.sellers || [],
        purchasedList: saved.purchasedList || [],
        comments: saved.comments || [],
        reviews: saved.reviews || [],
        bargainRequests: saved.bargainRequests || [],
        favorites: saved.favorites || [],
        creditScore: saved.creditScore ?? 60,
        reports: saved.reports || [],
      }
    : generateStoreData()
  return {
    products: data.products,
    currentUser: data.currentUser,
    sellers: data.sellers,
    purchasedList: data.purchasedList,
    searchKeyword: '',
    sortBy: 'default',
    selectedCategory: 'All',
    selectedProduct: null,
    showToast: false,
    toastMessage: '',
    toastType: 'success',

    comments: data.comments || [],
    reviews: data.reviews || [],
    bargainRequests: data.bargainRequests || [],
    favorites: data.favorites || [],
    creditScore: data.creditScore ?? 60,
    reports: data.reports || [],
    lastPublishedProductId: '',
  }
}

export const useSecondHandStore = defineStore('second-hand', {
  state: () => createInitialState(),

  getters: {
    onSaleProducts (state) {
      return state.products.filter(p => p.status === 'on_sale')
    },

    filteredProducts (state) {
      let list = state.products.filter(p => p.status === 'on_sale')

      if (state.selectedCategory && state.selectedCategory !== 'All') {
        list = list.filter(p => p.category === state.selectedCategory)
      }

      if (state.searchKeyword) {
        const kw = state.searchKeyword.toLowerCase()
        list = list.filter(p =>
          p.title.toLowerCase().includes(kw)
          || p.description.toLowerCase().includes(kw)
          || p.sellerName.toLowerCase().includes(kw),
        )
      }

      switch (state.sortBy) {
        case 'price_asc': {
          list.sort((a, b) => a.price - b.price)
          break
        }
        case 'price_desc': {
          list.sort((a, b) => b.price - a.price)
          break
        }
        case 'newest': {
          list.sort((a, b) => b.createdAt - a.createdAt)
          break
        }
      }

      return list
    },

    myPublishedProducts (state) {
      return state.products.filter(p => p.sellerId === state.currentUser.userId)
    },

    myOnSaleProducts (state) {
      return state.products.filter(p => p.sellerId === state.currentUser.userId && p.status === 'on_sale')
    },

    myOffShelfProducts (state) {
      return state.products.filter(p => p.sellerId === state.currentUser.userId && p.status === 'off_shelf')
    },

    totalOnSaleCount (state) {
      return state.products.filter(p => p.sellerId === state.currentUser.userId && p.status === 'on_sale').length
    },

    totalSalesCount (state) {
      return state.purchasedList.length
    },

    getProductComments (state) {
      return productId => {
        return state.comments
          .filter(c => c.productId === productId)
          .sort((a, b) => b.createdAt - a.createdAt)
      }
    },

    isProductFavorited (state) {
      return productId => {
        return state.favorites.some(f => f.product.productId === productId)
      }
    },

    canFollowUp (state) {
      return reviewId => {
        const review = state.reviews.find(r => r.id === reviewId)
        if (!review || !review.createdAt) {
          return false
        }
        const thirtyDays = 30 * 24 * 60 * 60 * 1000
        return (Date.now() - review.createdAt) > thirtyDays && !review.followUp
      }
    },

    getBargainRequestsForProduct (state) {
      return productId => {
        return state.bargainRequests.filter(b => b.productId === productId && b.status === 'pending')
      }
    },

    getSellerRating (state) {
      return sellerId => {
        const sellerReviews = state.reviews.filter(r => r.toUserId === sellerId && r.role === 'buyer')
        if (sellerReviews.length === 0) {
          return null
        }
        const avgMatch = sellerReviews.reduce((sum, r) => sum + r.starMatch, 0) / sellerReviews.length
        const avgService = sellerReviews.reduce((sum, r) => sum + r.starService, 0) / sellerReviews.length
        const avgLogistics = sellerReviews.reduce((sum, r) => sum + r.starLogistics, 0) / sellerReviews.length
        return {
          match: avgMatch.toFixed(1),
          service: avgService.toFixed(1),
          logistics: avgLogistics.toFixed(1),
          count: sellerReviews.length,
        }
      }
    },

    getUserReportCount (state) {
      return userId => {
        return state.reports.filter(r => r.reportedUserId === userId).length
      }
    },

    isDisputedUser (state) {
      return userId => {
        return this.getUserReportCount(userId) > 3
      }
    },

    creditBadge (state) {
      if (state.creditScore >= 80) {
        return 'High Credit'
      }
      if (state.creditScore < 40) {
        return 'Low Credit'
      }
      return null
    },
  },

  actions: {
    showToastMsg (message, type = 'success') {
      this.toastMessage = message
      this.toastType = type
      this.showToast = true
      setTimeout(() => {
        this.showToast = false
      }, 2500)
    },

    $onAction ({ name, after }) {
      const persistActions = [
        'buyProduct', 'publishProduct', 'editProduct', 'offShelfProduct',
        'addComment', 'toggleFavorite', 'submitReview', 'submitFollowUp',
        'submitBargainRequest', 'respondToBargain', 'relistProduct',
        'submitReport', 'resetMarket',
      ]
      if (persistActions.includes(name)) {
        after(() => {
          lsSet(this.$state)
        })
      }
    },

    resetMarket () {
      const data = generateStoreData()
      this.products = data.products
      this.currentUser = data.currentUser
      this.sellers = data.sellers
      this.purchasedList = data.purchasedList
      this.searchKeyword = ''
      this.sortBy = 'default'
      this.selectedProduct = null

      this.comments = []
      this.reviews = []
      this.bargainRequests = []
      this.favorites = []
      this.creditScore = 60
      this.reports = []

      this.showToastMsg('Market reset, new random data generated', 'success')
      eventBus.emit('apps:second-hand:reset')
    },

    setSearchKeyword (keyword) {
      this.searchKeyword = keyword
      eventBus.emit('apps:second-hand:search_by_brand', { action: 'search' })
      eventBus.emit('apps:second-hand:verify_listing_searchable', { action: 'verify_listing_searchable' })
    },

    setSortBy (sort) {
      this.sortBy = sort
      if (sort === 'price_desc') {
        eventBus.emit('apps:second-hand:sort_by_price_desc', { sort })
      }
    },

    setSelectedCategory (category) {
      this.selectedCategory = category
      eventBus.emit('apps:second-hand:apply_category_filter', { category })
      eventBus.emit('apps:second-hand:apply_condition_filter', { category })
      eventBus.emit('apps:second-hand:filter_qualifying_listings', {
        category,
        count: this.filteredProducts.length,
      })
    },

    selectProduct (product) {
      if (!product?.id) {
        this.selectedProduct = null
        return
      }
      const active = this.products.filter(item => item.status === 'on_sale')
      const minimumPrice = Math.min(...active.map(item => Number(item.price)))
      if (Number(product.price) === minimumPrice) {
        eventBus.emit('apps:second-hand:find_cheapest_listing', { productId: product.id, price: Number(product.price) })
      }
      const ownActive = active.filter(item => item.sellerId === this.currentUser.userId)
      const ownMinimum = Math.min(...ownActive.map(item => Number(item.price)))
      if (product.sellerId === this.currentUser.userId && Number(product.price) === ownMinimum) {
        eventBus.emit('apps:second-hand:find_own_cheapest_listing', { productId: product.id, price: Number(product.price) })
      }
      this.selectedProduct = product
      eventBus.emit('apps:second-hand:open_listing_details', { productId: product.id })
    },

    closeProductDetail () {
      this.selectedProduct = null
    },

    buyProduct (productId) {
      const product = this.products.find(p => p.id === productId)
      if (!product) {
        this.showToastMsg('Product not found', 'error')
        return false
      }

      if (product.sellerId === this.currentUser.userId) {
        this.showToastMsg('Cannot buy your own product', 'error')
        return false
      }

      if (product.status !== 'on_sale') {
        this.showToastMsg('This product has been sold or delisted', 'error')
        return false
      }

      this.purchasedList.unshift({
        id: `purchase_${Date.now()}`,
        productTitle: product.title,
        price: product.price,
        sellerName: product.sellerName,
        sellerId: product.sellerId,
        boughtAt: Date.now(),
        productId: product.id,
        description: product.description,
        imageColor: product.imageColor,
      })

      this.products = this.products.filter(p => p.id !== productId)

      this.selectedProduct = null
      this.showToastMsg(`Purchase successful! "${product.title}" added to Purchased`, 'success')

      this.onProductBought()
      this.updateFavoritesForSoldProducts()

      eventBus.emit('apps:second-hand:buy', { productId, title: product.title })
      return true
    },

    publishProduct (formData) {
      const newProduct = generateProduct(
        this.currentUser.userId,
        this.currentUser.nickname,
      )
      newProduct.title = formData.title
      newProduct.description = formData.description || 'No description'
      newProduct.price = Number(formData.price)
      newProduct.category = formData.category || 'Other'

      this.products.unshift(newProduct)
      this.lastPublishedProductId = newProduct.id
      this.showToastMsg('Published! Product is now listed', 'success')
      eventBus.emit('apps:second-hand:publish', { productId: newProduct.id })
      return newProduct.id
    },

    editProduct (productId, updates) {
      const product = this.products.find(p => p.id === productId)
      if (!product) {
        this.showToastMsg('Product not found', 'error')
        return false
      }

      if (product.sellerId !== this.currentUser.userId) {
        this.showToastMsg('You can only edit your own products', 'error')
        return false
      }

      if (updates.title !== undefined) {
        product.title = updates.title
      }
      if (updates.description !== undefined) {
        product.description = updates.description
      }
      const previousPrice = Number(product.price)
      if (updates.price !== undefined) {
        product.price = Number(updates.price)
      }

      this.showToastMsg('Product updated', 'success')
      eventBus.emit('apps:second-hand:edit', { productId })
      if (updates.price !== undefined) {
        eventBus.emit('apps:second-hand:edit_listing_price', {
          productId,
          previousPrice,
          newPrice: Number(product.price),
        })
      }
      return true
    },

    offShelfProduct (productId) {
      const product = this.products.find(p => p.id === productId)
      if (!product) {
        this.showToastMsg('Product not found', 'error')
        return false
      }

      if (product.sellerId !== this.currentUser.userId) {
        this.showToastMsg('You can only delist your own products', 'error')
        return false
      }

      if (product.status !== 'on_sale') {
        this.showToastMsg('This product has been delisted or sold', 'error')
        return false
      }

      product.status = 'off_shelf'
      this.showToastMsg('Product delisted', 'success')
      eventBus.emit('apps:second-hand:off_shelf', { productId })
      return true
    },

    addComment (productId, content) {
      if (!content || content.trim().length === 0) {
        this.showToastMsg('Comment cannot be empty', 'error')
        return false
      }
      if (content.length > 100) {
        this.showToastMsg('Comment cannot exceed 100 characters', 'error')
        return false
      }

      const product = this.products.find(p => p.id === productId)
      if (!product) {
        this.showToastMsg('Product not found', 'error')
        return false
      }

      const newComment = {
        id: `comment_${Date.now()}`,
        productId,
        userId: this.currentUser.userId,
        userName: this.currentUser.nickname,
        content: content.trim(),
        createdAt: Date.now(),
      }

      this.comments.push(newComment)
      this.showToastMsg('Comment posted', 'success')
      eventBus.emit('apps:second-hand:comment', { productId, commentId: newComment.id })
      return true
    },

    toggleFavorite (product) {
      const existingIndex = this.favorites.findIndex(f => f.product.productId === product.id)

      if (existingIndex === -1) {
        const newFavorite = {
          id: `fav_${Date.now()}`,
          userId: this.currentUser.userId,
          product: {
            productId: product.id,
            title: product.title,
            price: product.price,
            sellerName: product.sellerName,
            sellerId: product.sellerId,
          },
          productSnapshot: `${product.title} - ¥${product.price} - Seller: ${product.sellerName}`,
          createdAt: Date.now(),
        }
        this.favorites.unshift(newFavorite)
        this.showToastMsg('Added to favorites', 'success')
        eventBus.emit('apps:second-hand:favorite', { productId: product.id })
        eventBus.emit('apps:second-hand:add_to_favorites', { productId: product.id })
        return true
      } else {
        this.favorites.splice(existingIndex, 1)
        this.showToastMsg('Removed from favorites', 'success')
        eventBus.emit('apps:second-hand:unfavorite', { productId: product.id })
        return false
      }
    },

    updateFavoritesForSoldProducts () {
      const soldProductIds = new Set(this.purchasedList.map(p => p.productId))
      for (const fav of this.favorites) {
        if (soldProductIds.has(fav.product.productId)) {
          fav.isExpired = true
        }
      }
    },

    submitReview (reviewData) {
      const { purchaseId, fromUserId, toUserId, role, starMatch, starService, starLogistics, comment } = reviewData

      const existingReview = this.reviews.find(r => r.purchaseId === purchaseId && r.role === role)
      if (existingReview) {
        this.showToastMsg('You have already submitted a review', 'error')
        return false
      }

      const newReview = {
        id: `review_${Date.now()}`,
        purchaseId,
        fromUserId,
        toUserId,
        role,
        starMatch: Number(starMatch),
        starService: Number(starService),
        starLogistics: Number(starLogistics),
        comment: comment || '',
        followUp: '',
        followUpCreatedAt: null,
        createdAt: Date.now(),
      }

      this.reviews.push(newReview)

      const purchase = this.purchasedList.find(p => p.id === purchaseId)
      if (purchase) {
        purchase.rated = true
      }

      const avgRating = (starMatch + starService + starLogistics) / 3
      if (role === 'buyer' && avgRating >= 4) {
        this.creditScore = Math.min(100, this.creditScore + 2)
      } else if (role === 'buyer' && avgRating < 3) {
        this.creditScore = Math.max(0, this.creditScore - 5)
      }

      this.showToastMsg('Review submitted!', 'success')
      eventBus.emit('apps:second-hand:review', { reviewId: newReview.id })
      return true
    },

    submitFollowUp (reviewId, followUpContent) {
      const review = this.reviews.find(r => r.id === reviewId)
      if (!review) {
        this.showToastMsg('Review not found', 'error')
        return false
      }

      if (review.followUp) {
        this.showToastMsg('You have already submitted a follow-up', 'error')
        return false
      }

      const thirtyDays = 30 * 24 * 60 * 60 * 1000
      if (Date.now() - review.createdAt < thirtyDays) {
        this.showToastMsg('You must wait 30 days before submitting a follow-up', 'error')
        return false
      }

      review.followUp = followUpContent
      review.followUpCreatedAt = Date.now()

      this.creditScore = Math.min(100, this.creditScore + 1)

      this.showToastMsg('Follow-up submitted', 'success')
      eventBus.emit('apps:second-hand:follow_up', { reviewId })
      return true
    },

    submitBargainRequest (productId, offeredPrice) {
      const product = this.products.find(p => p.id === productId)
      if (!product) {
        this.showToastMsg('Product not found', 'error')
        return false
      }

      if (offeredPrice >= product.price) {
        this.showToastMsg('Offer must be lower than the current price', 'error')
        return false
      }

      if (offeredPrice < 1) {
        this.showToastMsg('Offer must be at least ¥1', 'error')
        return false
      }

      if (product.sellerId === this.currentUser.userId) {
        this.showToastMsg('Cannot bargain on your own product', 'error')
        return false
      }

      const existingRequest = this.bargainRequests.find(
        b => b.productId === productId && b.fromUserId === this.currentUser.userId && b.status === 'pending',
      )
      if (existingRequest) {
        this.showToastMsg('You already have a pending bargain request', 'error')
        return false
      }

      const newBargain = {
        id: `bargain_${Date.now()}`,
        productId,
        fromUserId: this.currentUser.userId,
        fromUserName: this.currentUser.nickname,
        toUserId: product.sellerId,
        offeredPrice: Number(offeredPrice),
        originalPrice: product.price,
        status: 'pending',
        expiresAt: Date.now() + 24 * 60 * 60 * 1000,
      }

      this.bargainRequests.push(newBargain)
      this.showToastMsg('Bargain request sent', 'success')
      eventBus.emit('apps:second-hand:bargain', { bargainId: newBargain.id })
      return true
    },

    respondToBargain (bargainId, action, counterPrice = null) {
      const bargain = this.bargainRequests.find(b => b.id === bargainId)
      if (!bargain) {
        this.showToastMsg('Bargain request not found', 'error')
        return false
      }

      if (bargain.toUserId !== this.currentUser.userId) {
        this.showToastMsg('You can only handle your own bargain requests', 'error')
        return false
      }

      if (action === 'accept') {
        bargain.status = 'accepted'

        const product = this.products.find(p => p.id === bargain.productId)
        if (product) {
          product.price = bargain.offeredPrice
          product.bargainAccepted = true
          product.bargainExpiresAt = bargain.expiresAt
        }

        this.showToastMsg('Bargain accepted. Buyer can purchase within 24 hours', 'success')
      } else if (action === 'reject') {
        bargain.status = 'rejected'
        this.showToastMsg('Bargain rejected', 'success')
      } else if (action === 'counter' && counterPrice) {
        bargain.originalPrice = bargain.offeredPrice
        bargain.offeredPrice = Number(counterPrice)
        bargain.fromUserId = this.currentUser.userId
        bargain.fromUserName = this.currentUser.nickname
        this.showToastMsg('Counter-offer sent', 'success')
      }

      eventBus.emit('apps:second-hand:bargain_response', { bargainId, action })
      return true
    },

    relistProduct (purchase) {
      if (purchase.relisted) {
        this.showToastMsg('This product has already been relisted', 'error')
        return false
      }

      const newProduct = generateProduct(
        this.currentUser.userId,
        this.currentUser.nickname,
      )
      newProduct.title = purchase.productTitle
      newProduct.description = `Resale: ${purchase.description || 'No description'}`
      newProduct.price = Math.round(purchase.price * 1.2)
      newProduct.category = 'Other'
      newProduct.relistedFromPurchase = purchase.id

      this.products.unshift(newProduct)
      purchase.relisted = true

      this.creditScore = Math.min(100, this.creditScore + 5)

      this.showToastMsg('Relisted! Product is now listed', 'success')
      eventBus.emit('apps:second-hand:relist', { productId: newProduct.id })
      return newProduct.id
    },

    submitReport (targetId, targetType, reason) {
      if (!reason || reason.trim().length === 0) {
        this.showToastMsg('Report reason cannot be empty', 'error')
        return false
      }

      let reportedUserId = null
      if (targetType === 'product') {
        const product = this.products.find(p => p.id === targetId)
        if (product) {
          reportedUserId = product.sellerId
        }
      } else if (targetType === 'comment') {
        const comment = this.comments.find(c => c.id === targetId)
        if (comment) {
          reportedUserId = comment.userId
        }
      }

      if (!reportedUserId) {
        this.showToastMsg('Report target not found', 'error')
        return false
      }

      const newReport = {
        id: `report_${Date.now()}`,
        targetId,
        targetType,
        reportedUserId,
        reporterId: this.currentUser.userId,
        reason: reason.trim(),
        createdAt: Date.now(),
      }

      this.reports.push(newReport)

      this.creditScore = Math.max(0, this.creditScore - 10)

      this.showToastMsg('Report submitted', 'success')
      eventBus.emit('apps:second-hand:report', { reportId: newReport.id })
      return true
    },

    onProductBought () {
      this.creditScore = Math.min(100, this.creditScore + 3)
    },
    navigateToMarketplace () {
      eventBus.emit('apps:second-hand:navigate_to_marketplace', { target: 'marketplace' })
    },
    findCheapestListing () {
      const cheapest = [...this.onSaleProducts].sort((a, b) => a.price - b.price)[0]
      eventBus.emit('apps:second-hand:find_cheapest_listing', { productId: cheapest?.id })
      return cheapest
    },
    openListingDetails (productId) {
      this.selectProduct(this.products.find(p => p.id === productId))
      eventBus.emit('apps:second-hand:open_listing_details', { productId })
    },
    navigateToPublish () {
      eventBus.emit('apps:second-hand:navigate_to_publish', { target: 'publish' })
    },
    calculateAveragePrice () {
      const list = this.onSaleProducts
      const avg = list.reduce((sum, p) => sum + p.price, 0) / (list.length || 1)
      eventBus.emit('apps:second-hand:calculate_average_price', { average: Math.round(avg * 100) / 100 })
      return avg
    },
    fillListingDetails () {
      eventBus.emit('apps:second-hand:fill_listing_details', {})
    },
    uploadPhotos () {
      eventBus.emit('apps:second-hand:upload_photos', {})
    },
    publishListing (formData) {
      const id = this.publishProduct(formData)
      eventBus.emit('apps:second-hand:publish_listing', { productId: id })
      return id
    },
    contactSeller (sellerId) {
      eventBus.emit('apps:second-hand:contact_seller', { sellerId })
    },
    findHighestCreditSeller () {
      const sellers = [...this.sellers].sort((a, b) => (b.credit || 0) - (a.credit || 0))
      eventBus.emit('apps:second-hand:find_highest_credit_seller', { sellerId: sellers[0]?.id })
      return sellers[0]
    },
    purchaseItem (productId) {
      const result = this.buyProduct(productId)
      if (result) {
        eventBus.emit('apps:second-hand:purchase_item', { productId })
      }
      return result
    },
    confirmReceipt (purchaseId) {
      eventBus.emit('apps:second-hand:confirm_receipt', { purchaseId })
    },
    findOwnCheapestListing () {
      const mine = this.myOnSaleProducts
      const cheapest = [...mine].sort((a, b) => a.price - b.price)[0]
      eventBus.emit('apps:second-hand:find_own_cheapest_listing', { productId: cheapest?.id })
      return cheapest
    },
    editListingPrice (productId, newPrice) {
      const result = this.editProduct(productId, { price: newPrice })
      eventBus.emit('apps:second-hand:edit_listing_price', { productId, newPrice })
      return result
    },
    deleteListing (productId) {
      this.products = this.products.filter(p => p.id !== productId)
      eventBus.emit('apps:second-hand:delete_listing', { productId })
    },
    calculateMedianPrice () {
      const prices = this.onSaleProducts.map(p => p.price).sort((a, b) => a - b)
      const mid = Math.floor(prices.length / 2)
      const median = prices.length % 2 ? prices[mid] : (prices[mid - 1] + prices[mid]) / 2
      eventBus.emit('apps:second-hand:calculate_median_price', { median })
      return median
    },
    publishMedianPricedListing (formData) {
      const median = this.calculateMedianPrice()
      const id = this.publishProduct({ ...formData, price: median })
      eventBus.emit('apps:second-hand:publish_median_priced_listing', { productId: id })
      return id
    },
    findCategoryMostExpensive (category) {
      const catProducts = this.onSaleProducts.filter(p => p.category === category)
      const mostExpensive = catProducts.sort((a, b) => b.price - a.price)[0]
      eventBus.emit('apps:second-hand:find_category_most_expensive', { productId: mostExpensive?.id, category })
      return mostExpensive
    },
    favoriteTradeTarget (sellerId) {
      eventBus.emit('apps:second-hand:favorite_trade_target', { sellerId })
    },
    sendTradeProposal (sellerId) {
      eventBus.emit('apps:second-hand:send_trade_proposal', { sellerId })
    },
    calculatePlatformAverage () {
      const avg = this.onSaleProducts.reduce((sum, p) => sum + p.price, 0) / (this.onSaleProducts.length || 1)
      eventBus.emit('apps:second-hand:calculate_platform_average', { average: Math.round(avg * 100) / 100 })
      return avg
    },
    purchaseFirstItem (productId) {
      const result = this.buyProduct(productId)
      eventBus.emit('apps:second-hand:purchase_first_item', { productId })
      return result
    },
    purchaseSecondItem (productId) {
      const result = this.buyProduct(productId)
      eventBus.emit('apps:second-hand:purchase_second_item', { productId })
      return result
    },
    purchaseThirdItem (productId) {
      const result = this.buyProduct(productId)
      eventBus.emit('apps:second-hand:purchase_third_item', { productId })
      return result
    },
    rateAllTransactions () {
      eventBus.emit('apps:second-hand:rate_all_transactions', {})
    },
    verifyCreditIncrease () {
      eventBus.emit('apps:second-hand:verify_credit_increase', { creditScore: this.creditScore })
      return this.creditScore
    },
    publishDiscountedListing (formData) {
      const id = this.publishProduct(formData)
      eventBus.emit('apps:second-hand:publish_discounted_listing', { productId: id })
      return id
    },
    identifyMostActiveSeller () {
      const sellers = [...this.sellers].sort((a, b) => (b.listingsCount || 0) - (a.listingsCount || 0))
      eventBus.emit('apps:second-hand:identify_most_active_seller', { sellerId: sellers[0]?.id })
      return sellers[0]
    },
    purchaseFromActiveSeller (productId) {
      const result = this.buyProduct(productId)
      eventBus.emit('apps:second-hand:purchase_from_active_seller', { productId })
      return result
    },
    checkOwnInquiries () {
      eventBus.emit('apps:second-hand:check_own_inquiries', {})
    },
    respondToInquiry () {
      eventBus.emit('apps:second-hand:respond_to_inquiry', {})
    },
    writeCreditReview () {
      eventBus.emit('apps:second-hand:write_credit_review', {})
    },

  },
})
