import { defineStore } from 'pinia'
import { fetchMerchantDetail } from '@/apps/takeout/services/mockApi'

export const useMerchantDetailStore = defineStore('merchantDetail', {
  state: () => ({
    loading: false,
    error: '',
    merchant: null,
    categoryId: '',
  }),
  getters: {
    categories: state => state.merchant?.categories ?? [],
    activeCategory: state => state.categories.find(item => item.id === state.categoryId) ?? null,
  },
  actions: {
    async fetchMerchant (id) {
      if (!id) {
        return
      }
      this.loading = true
      this.error = ''
      try {
        const detail = await fetchMerchantDetail(id)
        this.merchant = detail
        this.categoryId = detail.categories[0]?.id ?? ''
      } catch (error) {
        this.error = error.message || 'Failed to load merchant'
      } finally {
        this.loading = false
      }
    },
    setCategory (id) {
      this.categoryId = id
    },
  },
})
