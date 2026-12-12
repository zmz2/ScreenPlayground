<template>
  <v-main class="tooling-main">
    <router-view />
  </v-main>
</template>

<style scoped>
.tooling-main {
  min-height: 100vh;
  background:
    radial-gradient(circle at top left, rgba(38, 74, 118, 0.22), transparent 36%),
    radial-gradient(circle at bottom right, rgba(26, 58, 72, 0.22), transparent 30%),
    #0f1723;
}
</style>
