<template>
  <section class="legacy-shell" data-testid="job-simulator-legacy-shell">
    <h2>Old Single-Page Version Discontinued</h2>
    <p>Switched to multi-page structure. Please continue from the job entry point.</p>
    <div class="actions">
      <RouterLink class="job-btn" to="/apps/job-simulator">Go to Job Entry</RouterLink>
      <RouterLink class="job-btn ghost" to="/apps/job-simulator/history">View Progress Records</RouterLink>
    </div>
  </section>
</template>

<style scoped>
.legacy-shell {
  min-height: 100vh;
  padding: 24px;
  display: grid;
  place-content: center;
  gap: 10px;
  background: #f5f8fc;
  color: #162236;
}

h2 {
  margin: 0;
  font-size: 26px;
}

p {
  margin: 0;
  color: #5f6f86;
}

.actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.job-btn {
  border: 1px solid transparent;
  background: #1e69ff;
  color: #fff;
  border-radius: 999px;
  padding: 8px 14px;
  line-height: 1.2;
  text-decoration: none;
}

.job-btn.ghost {
  border-color: #cfd9e8;
  color: #2b466d;
  background: #fff;
}
</style>
