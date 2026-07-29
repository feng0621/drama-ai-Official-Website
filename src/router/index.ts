import { createRouter, createWebHashHistory } from 'vue-router'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      name: 'poster-layers',
      component: () => import('@/views/poster-layers/index.vue'),
      meta: { title: '剧元宇宙 · 图层拼装' },
    },
    {
      path: '/full',
      name: 'poster-full',
      component: () => import('@/views/poster-full/index.vue'),
      meta: { title: '剧元宇宙 · 全图合成' },
    },
    {
      path: '/home',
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
