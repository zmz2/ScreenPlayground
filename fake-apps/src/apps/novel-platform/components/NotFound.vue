<template>
  <div class="not-found-page">
    <div class="not-found-content">
      <h1 class="not-found-title">404</h1>
      <h2 class="not-found-subtitle">Page Not Found</h2>
      <p class="not-found-text">The page you requested does not exist or has been removed.</p>
    </div>
  </div>
</template>

<style scoped>
.not-found-page {
  min-height: 60vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f5f7;
}

.not-found-content {
  padding: 40px;
  text-align: center;
}

.not-found-title {
  font-size: 6rem;
  font-weight: 900;
  color: #1a237e;
  margin: 0;
  line-height: 1;
}

.not-found-subtitle {
  font-size: 1.5rem;
  color: #333;
  margin: 16px 0 8px;
}

.not-found-text {
  color: #666;
  font-size: 1rem;
  margin-bottom: 24px;
}
</style>
