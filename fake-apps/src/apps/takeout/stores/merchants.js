import { defineStore } from 'pinia'
import { fetchMerchants } from '@/apps/takeout/services/mockApi'

function defaultFilters () {
  return {
    deliveryFee: null,
    minOrder: null,
    rating: null,
    open: true,
  }
}

export const useMerchantsStore = defineStore('merchants', {
  state: () => ({
    list: [],
    loading: false,
    error: '',
    keyword: '',
    sort: 'composite',
    filters: defaultFilters(),
    page: 1,
    pageSize: 6,
    hasMore: false,
  }),
  getters: {
    isEmpty: state => !state.loading && state.list.length === 0,
  },
  actions: {
    async load ({ reset = false } = {}) {
      if (this.loading) {
        return
      }
      if (reset) {
        this.page = 1
        this.list = []
        this.hasMore = false
      }
      this.loading = true
      this.error = ''
      try {
        const { list, page } = await fetchMerchants({
          keyword: this.keyword,
          sort: this.sort,
          filters: this.filters,
          page: this.page,
          pageSize: this.pageSize,
        })
        this.list = reset ? list : [...this.list, ...list]
        this.hasMore = page.hasMore
        this.page = page.page + 1
      } catch (error) {
        this.error = error.message || 'Failed to get merchants'
      } finally {
        this.loading = false
      }
    },
    setKeyword (value) {
      this.keyword = value
    },
    setSort (sort) {
      this.sort = sort
    },
    updateFilter (key, value) {
      this.filters = {
        ...this.filters,
        [key]: value,
      }
    },
    resetFilters () {
      this.filters = defaultFilters()
    },
  },
})
