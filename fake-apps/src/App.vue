<template>
  <v-app>
    <v-locale-provider locale="zhHans">
      <router-view />
    </v-locale-provider>
  </v-app>
</template>

<script setup>
  //
</script>

<style>
body {
  background-color: #f5f5f7;
}

/* Screen reader only utility class for accessibility */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border-width: 0;
}
</style>
