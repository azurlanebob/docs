import { execSync } from 'node:child_process'
import { withMermaid } from 'vitepress-plugin-mermaid'

let hasGit = false
try {
  execSync('git --version', { stdio: 'ignore' })
  hasGit = true
} catch {
  hasGit = false
}

const techSidebar = [
  {
    text: '系統架構與決策 (ADR)',
    items: [
      { text: 'ADR-0001 系統架構與多倉庫規劃', link: '/adr/0001-system-architecture-and-polyrepo' },
      { text: 'ADR-0002 雙引擎熱點壓測對照', link: '/adr/0002-dual-engine-hotpath-benchmark' },
      { text: 'ADR-0003 多 NPC 動態場景導演引擎', link: '/adr/0003-multi-npc-ai-scene-engine' },
      { text: 'ADR-0004 無狀態 WorldPack 多題材引擎', link: '/adr/0004-stateless-worldpack-multi-tenant' },
    ],
  },
  {
    text: 'API 契約與壓測',
    items: [
      { text: 'OpenAPI 3.1 互動規格', link: '/specs/' },
      { text: 'k6 壓測與效能報告', link: '/benchmarks/' },
    ],
  },
]

export default withMermaid({
  lang: 'zh-TW',
  title: 'Taleweaving',
  description: 'Taleweaving 中世紀劍與魔法角色扮演冒險者指南與系統架構文件站',
  srcDir: '.',
  srcExclude: [
    '.agents/**',
    '.antigravity/**',
    '.worktrees/**',
    '.github/**',
    'repos/**',
    'node_modules/**',
    'dist/**',
    'public/**',
    'README.md',
  ],
  cleanUrls: true,
  lastUpdated: hasGit,
  sitemap: {
    hostname: 'https://docs.azurlane.uk',
  },
  rewrites: {
    'player-guide/README.md': 'player-guide/index.md',
    'benchmarks/README.md': 'benchmarks/index.md',
  },
  head: [
    ['meta', { name: 'theme-color', content: '#9a6b32' }],
  ],
  themeConfig: {
    siteTitle: 'Taleweaving',
    nav: [
      { text: '冒險者指南', link: '/player-guide/' },
      {
        text: '酒館引路人（AI 問答）',
        link: 'https://notebook.google.com/notebook/727900b8-5efa-4ec7-a016-a0a97619ac06',
      },
      { text: '系統架構與契約', link: '/adr/0001-system-architecture-and-polyrepo' },
      { text: 'API 規格', link: '/specs/' },
    ],
    sidebar: {
      '/player-guide/': [
        {
          text: '冒險者指南',
          items: [
            { text: '總目錄與引路人', link: '/player-guide/' },
            { text: '01｜認識 Taleweaving 與世界觀', link: '/player-guide/01-getting-started' },
            { text: '02｜創角指南與角色身份卡', link: '/player-guide/02-character-creation' },
            { text: '03｜書寫技巧與指令大全', link: '/player-guide/03-writing-and-commands' },
            { text: '04｜NPC 互動與世界法則', link: '/player-guide/04-npcs-and-interactions' },
            { text: '05｜星歷時間、天氣與輿圖', link: '/player-guide/05-world-travel-and-time' },
            { text: '06｜金錢、交易與物品命運', link: '/player-guide/06-economy-items-and-fate' },
            { text: '07｜同場偶遇與冒險回憶錄', link: '/player-guide/07-multiplayer-and-memoir' },
            { text: '08｜常見問題與實戰範例', link: '/player-guide/08-faq-and-examples' },
            { text: '09｜元素魔法、相剋與技能體系', link: '/player-guide/09-elements-and-skills' },
            { text: '10｜裝備材質、防禦耐久與魔物', link: '/player-guide/10-equipment-combat-and-crafting' },
          ],
        },
        {
          text: '互動協助',
          items: [
            {
              text: '酒館引路人（AI 問答）',
              link: 'https://notebook.google.com/notebook/727900b8-5efa-4ec7-a016-a0a97619ac06',
            },
            { text: '前往開始冒險', link: 'https://app.azurlane.uk' },
          ],
        },
      ],
      '/adr/': techSidebar,
      '/specs/': techSidebar,
      '/benchmarks/': techSidebar,
    },
    search: {
      provider: 'local',
      options: {
        translations: {
          button: {
            buttonText: '搜尋指南',
            buttonAriaLabel: '搜尋指南',
          },
          modal: {
            noResultsText: '找不到相關內容',
            resetButtonTitle: '清除搜尋',
            footer: {
              selectText: '選擇',
              navigateText: '切換',
              closeText: '關閉',
            },
          },
        },
      },
    },
    outline: {
      label: '本頁目錄',
      level: [2, 3],
    },
    docFooter: {
      prev: '上一篇',
      next: '下一篇',
    },
    darkModeSwitchLabel: '外觀主題',
    sidebarMenuLabel: '章節目錄',
    returnToTopLabel: '回到頂部',
    socialLinks: [
      { icon: 'github', link: 'https://github.com/azurlanebob' },
    ],
  },
  mermaid: {
    theme: 'neutral',
  },
})
