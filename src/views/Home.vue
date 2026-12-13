<template>
  <div class="container home">
    <section class="welcome">
      <div>
        <h1>{{ $t('home.heroTitle') }}</h1>
        <p>{{ $t('home.heroSubtitle') }}</p>
        <div class="actions">
          <router-link v-if="showcase && auth.isVolunteer && featured" :to="'/announcement/' + featured.id" class="btn btn-primary">
            {{ $t('showcase.try') }}
          </router-link>
          <router-link v-else to="/map" class="btn btn-primary">{{ $t('home.findFood') }}</router-link>
          <router-link v-if="auth.isOrganization" to="/announcement/create" class="btn btn-secondary">
            {{ $t('dashboard.createNew') }}
          </router-link>
          <router-link v-else-if="showcase && featured" to="/map" class="btn btn-secondary">{{ $t('nav.map') }}</router-link>
          <router-link v-else-if="auth.isVolunteer" to="/bookings" class="btn btn-secondary">{{ $t('nav.bookings') }}</router-link>
          <router-link v-else-if="demo" to="/blog" class="btn btn-secondary">{{ $t('nav.blog') }}</router-link>
          <button v-else class="btn btn-secondary" @click="register = true">{{ $t('nav.signup') }}</button>
        </div>
      </div>

      <router-link v-if="featured" :to="'/announcement/' + featured.id" class="pickup">
        <img :src="featured.image" alt="" />
        <div>
          <span><strong>{{ featured.title }}</strong>{{ featured.organization.name }}</span>
          <span class="view">{{ $t('common.view') }} →</span>
        </div>
      </router-link>
      <img v-else class="illustration" src="/bread.svg" alt="" />
    </section>

    <section class="steps">
      <h2>{{ $t('home.howItWorksTitle') }}</h2>
      <ol>
        <li v-for="i in 3" :key="i">
          <h3>{{ $t('home.step' + i) }}</h3>
          <p>{{ $t('home.step' + i + 'Desc') }}</p>
        </li>
      </ol>
    </section>

    <section v-if="stats" id="activity" ref="activity" class="activity" :class="{ compact: stats.chartData.length < 2 }">
      <div>
        <h2>{{ $t(showcase ? 'showcase.activity' : 'home.statsTitle') }}</h2>
        <dl>
          <div><dt>{{ $t('map.availableFood') }}</dt><dd>{{ stats.announcements.active }}</dd></div>
          <div><dt>{{ $t('home.statsOrgs') }}</dt><dd>{{ stats.users.organizations }}</dd></div>
          <div><dt>{{ $t('home.statsPickups') }}</dt><dd>{{ stats.reservations.completed }}</dd></div>
          <div v-if="stats.reservations.recordedKg != null">
            <dt>{{ $t('home.recordedWeight') }}</dt>
            <dd>{{ stats.reservations.recordedKg.toLocaleString($i18n.locale) }} {{ $t('home.kg') }}</dd>
          </div>
        </dl>
      </div>
      <div v-if="stats.chartData.length >= 2">
        <h3>{{ $t('home.chartTitle') }}</h3>
        <StatsChart :data="stats.chartData" :labels="stats.chartLabels" color="#31875f" />
      </div>
    </section>
    <p v-else-if="statsError" role="status">{{ $t('home.unavailable') }}</p>

    <section class="mission">
      <div>
        <h2>{{ $t('home.missionTitle') }}</h2>
        <p>{{ $t('home.missionText1') }}</p>
        <router-link to="/contact">{{ $t('nav.contact') }}</router-link>
      </div>
      <MissionGlobe />
    </section>
    <section class="faq">
      <h2>{{ $t('home.faqTitle') }}</h2>
      <details v-for="i in 4" :key="i">
        <summary>{{ $t('home.faq' + i + 'Q') }}</summary>
        <p>{{ $t('home.faq' + i + 'A') }}</p>
      </details>
    </section>
    <AuthModal :is-open="register" initial-mode="register" @close="register = false" />
  </div>
</template>

<script setup>
import { showcase } from '../demo'
import { useRoute } from 'vue-router'
import { computed, ref, onMounted, nextTick } from 'vue'
import AuthModal from '../components/common/AuthModal.vue'
import MissionGlobe from '../components/common/MissionGlobe.vue'
import StatsChart from '../components/common/StatsChart.vue'
import { publicAPI } from '../services/api'
import { useAuthStore } from '../stores/auth'
import { useAnnouncementsStore } from '../stores/announcements'

const route = useRoute()
const activity = ref(null)
const auth = useAuthStore()
const listings = useAnnouncementsStore()
const demo = import.meta.env.DEV && !!import.meta.env.VITE_DEMO_PASSWORD
const register = ref(false)
const stats = ref(null)
const statsError = ref(false)
const featured = computed(() => listings.announcements.find(a => a.status === 'active'))

onMounted(async () => {
  listings.loadAnnouncements()
  try {
    stats.value = (await publicAPI.getStats()).data
    if (route.hash === '#activity') {
      await nextTick()
      activity.value?.scrollIntoView()
    }
  } catch {
    statsError.value = true
  }
})
</script>

<style scoped>
section { padding: 56px 0; }
section + section { border-top: 1px solid var(--border-color); }
.welcome, .activity, .mission {
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: center;
  gap: clamp(24px, 6vw, 88px);
}
.activity { scroll-margin-top: 80px; }
.activity.compact { display: block; }
.welcome { padding: clamp(36px, 6vw, 84px) 0; }
h1 { font-size: clamp(2.6rem, 5.2vw, 4.6rem); letter-spacing: -.05em; line-height: 1.02; text-wrap: balance; }
h2 { font-size: clamp(1.65rem, 3vw, 2.25rem); letter-spacing: -.035em; margin-bottom: 26px; }
h3 { font-size: 1.25rem; margin-bottom: 8px; }
p { color: var(--text-secondary); line-height: 1.6; font-size: 1.07rem; }
.welcome p { font-size: 1.22rem; margin: 24px 0 30px; max-width: 42ch; }
.actions { display: flex; flex-wrap: wrap; gap: 12px; }
.pickup, .illustration { display: block; width: 100%; border-radius: 24px; overflow: hidden; }
.pickup { background: var(--bg-secondary); text-decoration: none; color: var(--text-primary); min-width: 0; }
.pickup img, .illustration { display: block; width: 100%; aspect-ratio: 1.75; object-fit: cover; }
.pickup div, dl div { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 18px 22px; }
.pickup strong { display: block; font-size: 1.28rem; margin-bottom: 4px; overflow-wrap: anywhere; }
.view, .mission a { color: var(--accent-primary); font-weight: 700; white-space: nowrap; }
.pickup:hover .view { text-decoration: underline; }
ol { display: grid; grid-template-columns: repeat(3, 1fr); gap: 32px; list-style: none; counter-reset: steps; }
li { counter-increment: steps; padding-left: 54px; position: relative; }
li::before {
  content: counter(steps);
  position: absolute;
  top: 0; left: 0;
  background: #e0f1e5; color: #13543f;
  text-align: center; width: 38px; line-height: 38px; border-radius: 50%; font-weight: 700;
}
dl div { padding: 12px 0; border-bottom: 1px solid var(--border-color); }
dd { white-space: nowrap; font-size: 1.6rem; font-weight: 700; }
.mission { display: flex; justify-content: space-evenly; flex-wrap: wrap; }
.mission p { max-width: 54ch; margin-bottom: 20px; }
details { border-top: 1px solid var(--border-color); padding: 20px 0; }
summary { font-size: 1.125rem; font-weight: 600; cursor: pointer; }
details p { margin-top: 12px; max-width: 72ch; }
@media (max-width: 800px) {
  .welcome, .activity, ol { grid-template-columns: minmax(0, 1fr); }
  section { padding: 32px 0; }
  .welcome p { font-size: 1.08rem; }
  .btn { padding: 12px 16px; }
}
</style>
