import { createRouter, createWebHashHistory } from 'vue-router'
import { trackUserVisit } from '@/utils/analytics'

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
      path: '/install',
      name: 'install',
      component: () => import('@/views/poster-layers/index.vue'),
      meta: { title: '安装剧元宇宙' },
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
  trackUserVisit(to.fullPath, title)
})

export default router
