<template>
  <footer>
    <div class="container">
      <strong>Food Share</strong>
      <router-link to="/map">{{ $t('nav.map') }}</router-link>
      <router-link to="/blog">{{ $t('nav.blog') }}</router-link>
      <router-link to="/contact">{{ $t('nav.contact') }}</router-link>
      <a href="https://github.com/Gerald20001/food-share">GitHub</a>
    </div>
  </footer>
</template>

<style scoped>
footer { border-top: 1px solid var(--border-color); padding: 30px 0; background: var(--bg-secondary); }
.container { display: flex; flex-wrap: wrap; gap: 24px; }
strong { margin-right: auto; }
a { color: var(--text-primary); }
</style>
