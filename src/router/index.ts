import { createRouter, createWebHashHistory } from 'vue-router'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/poster-layers/index.vue'),
      meta: { title: '剧元宇宙 DramaVerse' },
    },
    {
      path: '/home',
      redirect: '/',
    },
    {
      path: '/full',
      redirect: '/',
    },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

router.afterEach((to) => {
  const title = (to.meta.title as string) || '剧元宇宙 DramaVerse'
  document.title = title
})

export default router
