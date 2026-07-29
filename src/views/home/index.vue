<script setup lang="ts"></script>

<template>
  <main class="home">
    <h1 class="home__brand">Drama AI</h1>
    <p class="home__desc">Official website — coming soon.</p>
  </main>
</template>

<style scoped>
.home {
  min-height: 100svh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px 20px;
  box-sizing: border-box;
}

.home__brand {
  margin: 0;
  font-size: 32px;
  font-weight: 600;
  letter-spacing: -0.5px;
  color: var(--text-h);
}

.home__desc {
  margin: 12px 0 0;
  font-size: 15px;
  color: var(--text);
}
</style>
