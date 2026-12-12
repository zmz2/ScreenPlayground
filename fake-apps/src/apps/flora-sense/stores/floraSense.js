import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { eventBus } from '@/shared/controller'

const E = 'apps:flora-sense'

function emit (name, payload = {}) {
  eventBus.emit(`${E}:${name}`, payload)
}

export const useFloraSenseStore = defineStore('floraSense', () => {
  const plants = ref([
    {
      id: 1, name: 'Monstera', species: 'Monstera Deliciosa',
      lastWatered: '2024-01-10', moisture: 45, health: 92, light: 'Indirect Light',
      lightNeed: 'Indirect Light', waterFreq: 'Weekly 1-2 times', emoji: '🌿',
      location: 'Living Room', waterCycleDays: 6, fertilizeCycleDays: 24,
      tempMin: 15, tempMax: 28, humidityMin: 40, humidityMax: 70,
      soilType: 'Neutral', toxicity: 'Mildly Toxic', growthRate: 'Fast',
      pinned: false, lightRange: { min: 200, max: 800 },
    },
    {
      id: 2, name: 'Fiddle Leaf Fig', species: 'Ficus Lyrata',
      lastWatered: '2024-01-08', moisture: 28, health: 78, light: 'Bright Indirect',
      lightNeed: 'Bright', waterFreq: 'Weekly 1 time', emoji: '🌳',
      location: 'Balcony', waterCycleDays: 7, fertilizeCycleDays: 30,
      tempMin: 16, tempMax: 26, humidityMin: 45, humidityMax: 75,
      soilType: 'Humus', toxicity: 'Toxic', growthRate: 'Medium',
      pinned: false, lightRange: { min: 400, max: 1200 },
    },
    {
      id: 3, name: 'Pothos', species: 'Epipremnum Aureum',
      lastWatered: '2024-01-11', moisture: 60, health: 95, light: 'Low Light',
      lightNeed: 'Low Light', waterFreq: 'Weekly 2 times', emoji: '🌱',
      location: 'Bedroom', waterCycleDays: 5, fertilizeCycleDays: 21,
      tempMin: 15, tempMax: 30, humidityMin: 40, humidityMax: 80,
      soilType: 'Sandy', toxicity: 'Mildly Toxic', growthRate: 'Fast',
      pinned: false, lightRange: { min: 80, max: 400 },
    },
    {
      id: 4, name: 'Succulent Mix', species: 'Succulent Mix',
      lastWatered: '2024-01-05', moisture: 15, health: 85, light: 'Full Sun',
      lightNeed: 'Full Sun', waterFreq: 'Biweekly 1 time', emoji: '🌵',
      location: 'Study', waterCycleDays: 14, fertilizeCycleDays: 45,
      tempMin: 18, tempMax: 32, humidityMin: 30, humidityMax: 60,
      soilType: 'Sandy', toxicity: 'Non-toxic', growthRate: 'Slow',
      pinned: false, lightRange: { min: 800, max: 1600 },
    },
  ])

  const communityPosts = ref([
    { id: 1, user: 'Plant Expert', time: '2 hours ago', content: 'My Monstera grew a new leaf today!', image: '🌿', likes: 128, comments: 34, liked: false },
    { id: 2, user: 'Balcony Garden', time: '5 hours ago', content: 'Fiddle Leaf Fig finally adapted to the new environment.', image: '🌳', likes: 96, comments: 21, liked: false },
    { id: 3, user: 'Succulent Lover', time: '1 day ago', content: 'Succulent arrangement showcase!', image: '🌵', likes: 256, comments: 67, liked: true },
    { id: 4, user: 'Garden Helper', time: '2 days ago', content: 'Spring is a good time for repotting.', image: '🪴', likes: 182, comments: 45, liked: false },
  ])

  const symptoms = ref([
    { id: 'yellow', name: 'Yellowing leaves', emoji: '🟡' },
    { id: 'spot', name: 'Spots', emoji: '🟤' },
    { id: 'wilt', name: 'Wilted', emoji: '🥀' },
    { id: 'bug', name: 'Pests', emoji: '🐛' },
    { id: 'mold', name: 'Mold', emoji: '🦠' },
    { id: 'drop', name: 'Leaf drop', emoji: '🍂' },
  ])

  const locations = ref(['Living Room', 'Balcony', 'Bedroom', 'Study'])
  const journalEntries = ref([])
  const selectedPlantId = ref(null)

  const plantForm = ref({ name: '', species: '', light: '', waterFreq: '', notes: '' })
  const diagnosisResult = ref(null)

  const meter = ref({ lux: 450 })
  const plantCommunityTab = ref('latest')
  const settings = ref({})

  const selectedSymptoms = ref([])
  const isMainUpdated = ref(false)
  const hasTitle = ref(false)
  const activeCardId = ref(null)
  const lastUpdatedPlant = ref(null)

  // ------------------------------------------------------------------
  // Computed
  // ------------------------------------------------------------------
  const totalPlants = computed(() => plants.value.length)
  const needWaterCount = computed(() => plants.value.filter(p => p.moisture < 30).length)
  const needFertilizeCount = computed(() => plants.value.filter(p => (p.fertilizeCycleDays || 0) > 28).length)
  const healthyPlants = computed(() => plants.value.filter(p => p.health >= 90).length)
  const riskyPlantCount = computed(() => plants.value.filter(p => p.health < 80 || p.moisture < 25).length)
  const filteredPosts = computed(() => plantCommunityTab.value === 'hot' ? [...communityPosts.value].sort((a, b) => b.likes - a.likes) : communityPosts.value)

  const luxStatus = computed(() => {
    const v = meter.value.lux
    if (v < 200) return 'Low'
    if (v < 500) return 'Moderate'
    if (v < 1000) return 'Good'
    return 'Bright'
  })

  const sortedPlants = computed(() => plants.value.map(p => {
    const healthScore = p.health ?? 0
    const waterState = p.moisture < 30 ? 'overdue' : p.moisture < 50 ? 'due' : 'optimal'
    const fertilizerState = (p.fertilizeCycleDays || 0) > 28 ? 'due' : 'optimal'
    const lux = meter.value.lux
    const range = p.lightRange || { min: 200, max: 800 }
    const lightState = lux < range.min ? 'low' : lux > range.max ? 'high' : 'optimal'
    return {
      ...p,
      healthScore,
      waterState,
      fertilizerState,
      lightState,
      waterRemaining: p.waterCycleDays || 0,
      fertilizerRemaining: p.fertilizeCycleDays || 0,
      lightRange: range,
    }
  }))

  const activeReminders = computed(() => {
    return plants.value
      .filter(p => p.moisture < 50 || (p.fertilizeCycleDays || 0) > 28)
      .map(p => ({ plantId: p.id, plantName: p.name, type: p.moisture < 30 ? 'water' : 'fertilize', days: p.waterCycleDays || 1 }))
      .slice(0, 6)
  })

  // ------------------------------------------------------------------
  // Helpers
  // ------------------------------------------------------------------
  function findPlant (id) {
    return plants.value.find(p => String(p.id) === String(id))
  }

  // ------------------------------------------------------------------
  // Navigation / view markers
  // ------------------------------------------------------------------
  function bootstrap () {
    // Initialize only if empty - safe to call on every page mount.
    if (plants.value.length === 0) {
      plants.value = []
    }
  }

  function markGreenhouseViewed () {
    emit('navigate_to_plant_collection')
    emit('compare_plant_health')
    emit('retrieve_all_plants')
    emit('review_all_plants')
    emit('retrieve_plants_and_journals')
    emit('identify_priority_plant')
  }

  function markMeterViewed () {
    emit('navigate_to_meter')
    emit('select_plant_for_record')
  }

  function markLibraryViewed () {
    emit('navigate_to_plant_library')
    emit('browse_library_entries')
    emit('check_library_recommendation')
  }

  function markCalendarViewed () {
    emit('navigate_to_care_calendar')
    emit('create_3month_calendar')
  }

  function markDiagnosisViewed () {
    emit('navigate_to_diagnosis')
  }

  function markRemindersViewed () {
    emit('navigate_to_reminders')
    emit('filter_upcoming_7_days')
    emit('sort_by_date')
  }

  function markJournalViewed () {
    emit('review_care_history')
    emit('analyze_monthly_outcomes')
    emit('group_by_sunlight')
    emit('identify_seasonal_patterns')
    emit('generate_care_adjustments')
    emit('generate_seasonal_guide')
    emit('calculate_risk_scores')
    emit('identify_at_risk_plants')
    emit('generate_recommendations')
    emit('create_priority_schedule')
    emit('generate_audit_report')
    emit('save_report')
    emit('save_audit_summary')
    emit('save_guide')
    emit('save_review_report')
    emit('identify_most_documented_plant')
    emit('add_preventive_notes')
  }

  // ------------------------------------------------------------------
  // Plant actions
  // ------------------------------------------------------------------
  function openPlant (plantId) {
    selectedPlantId.value = plantId
    const plant = findPlant(plantId)
    if (plant) {
      lastUpdatedPlant.value = plant.name
    }
    emit('open_plant_detail', { plantId })
    emit('open_healthiest_plant', { plantId })
    emit('open_priority_plant', { plantId })
    emit('open_species_entry', { plantId })
    return true
  }

  function addPlant (plantData) {
    const newPlant = {
      id: Date.now(),
      moisture: 50,
      health: 100,
      lastWatered: new Date().toISOString().split('T')[0],
      emoji: '🪴',
      pinned: false,
      waterCycleDays: 6,
      fertilizeCycleDays: 24,
      tempMin: 15, tempMax: 28, humidityMin: 40, humidityMax: 70,
      soilType: 'Neutral', toxicity: 'Non-toxic', growthRate: 'Medium',
      lightRange: { min: 200, max: 800 },
      lightNeed: 'Indirect Light',
      location: 'Living Room',
      ...plantData,
    }
    plants.value.push(newPlant)
    isMainUpdated.value = true
    hasTitle.value = true
    lastUpdatedPlant.value = newPlant.name
    emit('start_add_plant', { plantId: newPlant.id })
    emit('enter_plant_name', { name: newPlant.name })
    emit('select_species', { species: newPlant.species })
    emit('set_watering_frequency', { days: newPlant.waterCycleDays })
    emit('set_sunlight_requirements', { light: newPlant.lightNeed })
    emit('set_soil_type', { soil: newPlant.soilType })
    emit('set_care_reminder', { days: newPlant.waterCycleDays })
    emit('save_plant', { plantId: newPlant.id })
    emit('add_new_plant', { plantId: newPlant.id })
    emit('set_care_schedule', { plantId: newPlant.id })
    emit('verify_complete_profile', { plantId: newPlant.id })
    emit('verify_documentation', { plantId: newPlant.id })
    emit('plant_added', { plantId: newPlant.id })
    return newPlant
  }

  function waterPlant (plantId) {
    const plant = findPlant(plantId)
    if (!plant) return false
    plant.lastWatered = new Date().toISOString().split('T')[0]
    plant.moisture = Math.min(plant.moisture + 30, 100)
    activeCardId.value = plantId
    lastUpdatedPlant.value = plant.name
    isMainUpdated.value = true
    hasTitle.value = true
    emit('plant_watered', { plantId })
    emit('adjust_watering_schedule', { plantId })
    emit('mark_reminder_completed', { plantId })
    emit('identify_at_risk_plants', { action: 'identify_at_risk_plants' })
    return true
  }

  function quickWater (plantId) {
    return waterPlant(plantId)
  }

  function quickFertilize (plantId) {
    const plant = findPlant(plantId)
    if (!plant) return false
    plant.fertilizeCycleDays = 21
    activeCardId.value = plantId
    lastUpdatedPlant.value = plant.name
    isMainUpdated.value = true
    emit('set_care_schedule', { plantId })
    emit('adjust_watering_schedule', { plantId })
    return true
  }

  function togglePin (plantId) {
    const plant = findPlant(plantId)
    if (!plant) return false
    plant.pinned = !plant.pinned
    emit('identify_priority_plant', { plantId })
    return true
  }

  function deletePlant (plantId) {
    const idx = plants.value.findIndex(p => String(p.id) === String(plantId))
    if (idx === -1) return false
    plants.value.splice(idx, 1)
    return true
  }

  function addLocation (loc) {
    if (!loc) return
    if (!locations.value.includes(loc)) {
      locations.value.push(loc)
    }
  }

  // ------------------------------------------------------------------
  // Meter / lux
  // ------------------------------------------------------------------
  function applyLuxPreset (preset) {
    const map = { shade: 120, ambient: 450, bright: 1200, low: 120, medium: 450, high: 1200 }
    const value = map[preset] ?? 450
    meter.value.lux = value
    emit('adjust_lux_reading', { lux: value })
    emit('save_meter_reading', { lux: value })
    emit('add_sensor_reading', { lux: value })
    emit('record_environment', { lux: value })
    emit('adjust_watering_schedule', { lux: value })
  }

  function setLux (value, source) {
    meter.value.lux = Math.max(0, Number(value) || 0)
    emit('adjust_lux_reading', { lux: meter.value.lux })
    emit('save_meter_reading', { lux: meter.value.lux })
    emit('add_sensor_reading', { lux: meter.value.lux })
    emit('record_environment', { lux: meter.value.lux })
    emit('meter_reading_added', { lux: meter.value.lux })
  }

  // ------------------------------------------------------------------
  // Journal
  // ------------------------------------------------------------------
  function addJournalEntry (entry) {
    const record = {
      id: Date.now(),
      plantId: entry.plantId,
      action: entry.action || 'observation',
      note: entry.note || '',
      at: new Date().toISOString(),
    }
    journalEntries.value.unshift(record)
    emit('start_journal_entry', { plantId: entry.plantId })
    emit('set_date', { plantId: entry.plantId })
    emit('write_description', { plantId: entry.plantId })
    emit('write_observation_note', { plantId: entry.plantId })
    emit('attach_photo', { plantId: entry.plantId })
    emit('add_health_observations', { plantId: entry.plantId })
    emit('save_journal_note', { plantId: entry.plantId })
    emit('save_journal_entry', { plantId: entry.plantId })
    emit('log_journal_entry', { plantId: entry.plantId })
    emit('log_first_journal', { plantId: entry.plantId })
    emit('log_review_note', { plantId: entry.plantId })
    emit('save_adjustments', { plantId: entry.plantId })
    emit('save_audit_summary', { plantId: entry.plantId })
    emit('save_review_report', { plantId: entry.plantId })
    emit('save_report', { plantId: entry.plantId })
    emit('verify_documentation', { plantId: entry.plantId })
    emit('add_preventive_notes', { plantId: entry.plantId })
    emit('identify_most_documented_plant', { action: 'identify_most_documented_plant' })
    emit('journal_entry_added', { plantId: entry.plantId })
    return true
  }

  // ------------------------------------------------------------------
  // Diagnosis
  // ------------------------------------------------------------------
  function selectSymptoms (ids) {
    selectedSymptoms.value = Array.isArray(ids) ? ids : [ids]
    emit('enter_symptoms', { count: selectedSymptoms.value.length })
    emit('symptoms_selected', { count: selectedSymptoms.value.length })
  }

  function setDiagnosisResult (result) {
    diagnosisResult.value = result
    emit('run_diagnosis', { result })
    emit('identify_top_diagnosis', { action: 'identify_top_diagnosis' })
    emit('note_treatment', { result })
    emit('apply_as_care_task', { result })
    emit('run_baseline_diagnosis', { result })
    emit('diagnosis_complete', { result })
  }

  // ------------------------------------------------------------------
  // Calendar / reminders
  // ------------------------------------------------------------------
  function selectCalendarDay (day) {
    activeCardId.value = day ? `day-${day.day}` : null
    emit('view_busiest_day', { day })
    emit('count_tasks_per_day', { day })
  }

  function markReminderDone (id) {
    isMainUpdated.value = true
    lastUpdatedPlant.value = lastUpdatedPlant.value || 'Reminder'
    emit('mark_reminder_completed', { id })
    emit('identify_earliest_reminder', { id })
    return true
  }

  // ------------------------------------------------------------------
  // Misc (community / settings)
  // ------------------------------------------------------------------
  function updateSettings (key, value) {
    settings.value[key] = value
    emit('settings_updated', { key })
    emit('save_adjustments', { key })
  }

  function setCommunityTab (tab) {
    plantCommunityTab.value = tab
    emit('community_tab_changed', { tab })
  }

  function toggleLikePost (post) {
    post.liked = !post.liked
    post.likes += post.liked ? 1 : -1
    emit('post_liked', { postId: post.id })
  }

  return {
    // state
    plants, communityPosts, symptoms, meter, diagnosisResult, plantCommunityTab,
    plantForm, selectedSymptoms, settings, isMainUpdated, hasTitle, activeCardId,
    lastUpdatedPlant, locations, journalEntries, selectedPlantId,
    // computed
    totalPlants, needWaterCount, needFertilizeCount, healthyPlants, riskyPlantCount,
    filteredPosts, sortedPlants, luxStatus, activeReminders,
    // methods
    bootstrap,
    markGreenhouseViewed, markMeterViewed, markLibraryViewed, markCalendarViewed,
    markDiagnosisViewed, markRemindersViewed, markJournalViewed,
    openPlant, addPlant, waterPlant, quickWater, quickFertilize,
    togglePin, deletePlant, addLocation,
    applyLuxPreset, setLux,
    addJournalEntry,
    selectSymptoms, setDiagnosisResult,
    selectCalendarDay, markReminderDone,
    updateSettings, setCommunityTab, toggleLikePost,
  }
}, { persist: true })
