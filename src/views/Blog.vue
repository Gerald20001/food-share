<template>
  <article class="container guide">
    <h1>{{ $t('nav.blog') }}</h1>
    <p>{{ $t('blog.intro') }}</p>
    <p v-if="showcase">{{ $t('showcase.guide') }}</p>
    <p v-else-if="demo">{{ $t('blog.demo') }}</p>
    <h2>{{ $t('demo.volunteer') }}</h2>
    <p>{{ $t('blog.volunteer') }}</p>
    <h2>{{ $t('demo.organization') }}</h2>
    <p>{{ $t('blog.organization') }}</p>
    <router-link to="/map" class="btn btn-primary">{{ $t('home.findFood') }}</router-link>
  </article>
</template>

<script setup>
import { showcase } from '../demo'
const demo = import.meta.env.DEV && !!import.meta.env.VITE_DEMO_PASSWORD
</script>
