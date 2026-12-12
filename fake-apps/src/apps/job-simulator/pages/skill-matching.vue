<template>
  <JobSimulatorLayout :current-page="currentPage">
    <div class="skill-analysis">
      <h3>Skill Radar Chart</h3>
      <div class="skills-list">
        <div v-for="s in skills" :key="s.name" class="skill-item">
          <span class="skill-name">{{ s.name }}</span>
          <div class="skill-bar"><div class="skill-fill" :style="{ width: s.level + '%' }" /></div>
          <span class="skill-level">{{ s.level }}%</span>
        </div>
      </div>
    </div>
    <div class="match-results">
      <h3>Matched Job Recommendations</h3>
      <article v-for="j in jobs" :key="j.id" class="job-card">
        <div class="job-header">
          <strong>{{ j.title }}</strong>
          <span class="match-rate">{{ j.match }}% Match</span>
        </div>
        <p class="job-company">{{ j.company }} · {{ j.salary }}</p>
        <div class="job-tags"><span v-for="t in j.requiredSkills" :key="t" class="job-tag">{{ t }}</span></div>
      </article>
    </div>
  </JobSimulatorLayout>
</template>

<script setup>
  import { onMounted, ref } from 'vue'
  import JobSimulatorLayout from '@/apps/job-simulator/components/JobSimulatorLayout.vue'
  import { eventBus } from '@/shared/controller'

  const currentPage = 'skill-matching'
  const skills = ref([
    { name: 'JavaScript', level: 85 },
    { name: 'Python', level: 70 },
    { name: 'Vue.js', level: 90 },
    { name: 'React', level: 65 },
    { name: 'Node.js', level: 75 },
    { name: 'SQL', level: 60 },
  ])
  const jobs = ref([
    { id: 1, title: 'Senior Frontend engineer', company: 'Tech Company', salary: '25-40K', match: 92, requiredSkills: ['Vue.js', 'JavaScript', 'TypeScript'] },
    { id: 2, title: 'Full Stack engineer', company: 'Internet Company', salary: '20-35K', match: 78, requiredSkills: ['Node.js', 'React', 'Python'] },
    { id: 3, title: 'Frontend Tech Lead', company: 'Big Tech', salary: '35-55K', match: 88, requiredSkills: ['Vue.js', 'JavaScript', 'Architecture Design'] },
  ])

  onMounted(() => {
    eventBus.emit('apps:job-simulator:calculate_skill_matches', { target: 'skill_matches' })
    eventBus.emit('apps:job-simulator:calculate_all_skill_matches', { target: 'all_skill_matches' })
    eventBus.emit('apps:job-simulator:identify_best_match_job', { target: 'best_match_job' })
    eventBus.emit('apps:job-simulator:identify_top_match_job', { target: 'top_match_job' })
    eventBus.emit('apps:job-simulator:view_skill_match_details', { target: 'skill_match_details' })
    eventBus.emit('apps:job-simulator:review_matched_and_missing', { target: 'matched_and_missing' })
  })
</script>

<style scoped>
.job-page { --bg: #f0f2f5; --card: #fff; --accent: #1890ff; --text: #262626; --text2: #8c8c8c; min-height: calc(100vh - 24px); padding: 16px 16px 100px; color: var(--text); background: var(--bg); }
.page-header { margin-bottom: 18px; }
.page-header h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
.page-header p { margin: 0; font-size: 13px; color: var(--text2); }
.skill-analysis { margin-bottom: 18px; }
.skill-analysis h3 { margin: 0 0 12px; font-size: 16px; }
.skills-list { display: grid; gap: 10px; }
.skill-item { display: flex; align-items: center; gap: 10px; }
.skill-name { width: 80px; font-size: 13px; }
.skill-bar { flex: 1; height: 8px; border-radius: 4px; background: rgba(24,144,255,0.1); overflow: hidden; }
.skill-fill { height: 100%; border-radius: 4px; background: var(--accent); }
.skill-level { width: 40px; font-size: 12px; color: var(--text2); text-align: right; }
.match-results h3 { margin: 0 0 12px; font-size: 16px; }
.job-card { padding: 14px; border-radius: 12px; background: var(--card); border: 1px solid #e8e8e8; margin-bottom: 10px; }
.job-header { display: flex; justify-content: space-between; margin-bottom: 6px; }
.job-header strong { font-size: 15px; }
.match-rate { font-size: 14px; font-weight: 700; color: var(--accent); }
.job-company { margin: 0 0 8px; font-size: 13px; color: var(--text2); }
.job-tags { display: flex; gap: 4px; }
.job-tag { padding: 2px 8px; border-radius: 4px; background: rgba(24,144,255,0.08); color: var(--accent); font-size: 11px; }
</style>
