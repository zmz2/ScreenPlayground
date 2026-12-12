<template>
  <div class="win95-sub-page">
    <header class="win95-sub-header">
      <button class="win95-back-btn" type="button" @click="$router.push('/apps/win-convert95')">← Back to Convert</button>
      <h1>About Unit Converter 95</h1>
    </header>

    <main class="win95-sub-content">
      <div class="about-section">
        <h3>Version Info</h3>
        <p><strong>Version:</strong> v1.0.0 (Build 1995)</p>
        <p><strong>Design:</strong> Windows 95 Classic Style</p>
        <p><strong>Features:</strong> Length, Weight, Temperature, Area, Volume, Speed, Time, Data, Currency, Energy, Pressure, Angle Conversion</p>
      </div>

      <div class="about-section">
        <h3>How to Use</h3>
        <ul>
          <li>Select the unit type and category from the left</li>
          <li>Enter a value to see the conversion result in real time</li>
          <li>Click "Add to Favorites" to save common combinations</li>
          <li>Use Batch Convert to process multiple values at once</li>
          <li>Supports history recovery and export</li>
        </ul>
      </div>

      <div class="about-section">
        <h3>Keyboard Shortcuts</h3>
        <div class="shortcut-list">
          <div class="shortcut-row">
            <kbd>Enter</kbd>
            <span>Perform Conversion</span>
          </div>
          <div class="shortcut-row">
            <kbd>Esc</kbd>
            <span>Clear Input</span>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
</script>

<style scoped>
.win95-sub-page {
  min-height: 100vh;
  background: #c0c0c0;
  font-family: 'MS Sans Serif', 'Segoe UI', sans-serif;
}

.win95-sub-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  background: #c0c0c0;
  border-bottom: 2px solid #808080;
}

.win95-back-btn {
  padding: 4px 10px;
  border: 1px solid #000;
  border-top-color: #fff;
  border-left-color: #fff;
  border-right-color: #5a5a5a;
  border-bottom-color: #5a5a5a;
  background: #c0c0c0;
  color: #111;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  font-size: 12px;
}

.win95-back-btn:hover {
  background: #d4d0c8;
}

.win95-sub-header h1 {
  margin: 0;
  font-size: 14px;
  color: #000;
  flex: 1;
}

.win95-sub-content {
  padding: 12px;
  max-width: 900px;
  margin: 0 auto;
}

.about-section {
  margin-bottom: 16px;
  border: 1px solid #666;
  background: #fff;
  padding: 12px;
}

.about-section h3 {
  margin: 0 0 10px 0;
  font-size: 14px;
  background: #000080;
  color: #fff;
  padding: 4px 8px;
  margin: -12px -12px 10px -12px;
}

.about-section p {
  margin: 6px 0;
  font-size: 13px;
  color: #333;
}

.about-section ul {
  margin: 8px 0;
  padding-left: 20px;
}

.about-section li {
  margin: 6px 0;
  font-size: 13px;
  color: #333;
}

.shortcut-list {
  display: grid;
  gap: 8px;
}

.shortcut-row {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 13px;
  color: #333;
}

kbd {
  padding: 4px 8px;
  border: 1px solid #666;
  background: #e8e8e8;
  border-radius: 2px;
  font-family: monospace;
  font-size: 12px;
}
</style>
