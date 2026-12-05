import { useStore } from './store'

const dict = {
  en: {
    newChat: 'New chat', search: 'Search', searchChats: 'Search chats', projects: 'Projects', pinned: 'Pinned',
    recents: 'Recents', settings: 'Settings', askAnything: 'Ask anything', message: 'Message',
    howCanIHelp: 'How can I help you today?', good: 'Good', morning: 'morning', afternoon: 'afternoon', evening: 'evening',
    hello: 'Hello', share: 'Share', allChats: 'All chats', library: 'Library', demo: 'Demo mode',
    noResults: 'No conversations found', newProject: 'New project',
  },
  es: {
    newChat: 'Nuevo chat', search: 'Buscar', searchChats: 'Buscar chats', projects: 'Proyectos', pinned: 'Fijados',
    recents: 'Recientes', settings: 'Ajustes', askAnything: 'Pregunta lo que quieras', message: 'Mensaje',
    howCanIHelp: '¿En qué puedo ayudarte hoy?', good: 'Buenas', morning: 'días', afternoon: 'tardes', evening: 'noches',
    hello: 'Hola', share: 'Compartir', allChats: 'Todos los chats', library: 'Biblioteca', demo: 'Modo demo',
    noResults: 'No se encontraron conversaciones', newProject: 'Nuevo proyecto',
  },
  fr: {
    newChat: 'Nouvelle discussion', search: 'Rechercher', searchChats: 'Rechercher', projects: 'Projets', pinned: 'Épinglés',
    recents: 'Récents', settings: 'Paramètres', askAnything: 'Demandez ce que vous voulez', message: 'Message',
    howCanIHelp: "Comment puis-je vous aider aujourd'hui ?", good: 'Bon', morning: 'matin', afternoon: 'après-midi', evening: 'soir',
    hello: 'Bonjour', share: 'Partager', allChats: 'Toutes les discussions', library: 'Bibliothèque', demo: 'Mode démo',
    noResults: 'Aucune conversation trouvée', newProject: 'Nouveau projet',
  },
  de: {
    newChat: 'Neuer Chat', search: 'Suchen', searchChats: 'Chats durchsuchen', projects: 'Projekte', pinned: 'Angeheftet',
    recents: 'Zuletzt', settings: 'Einstellungen', askAnything: 'Frag mich etwas', message: 'Nachricht',
    howCanIHelp: 'Wobei kann ich heute helfen?', good: 'Guten', morning: 'Morgen', afternoon: 'Tag', evening: 'Abend',
    hello: 'Hallo', share: 'Teilen', allChats: 'Alle Chats', library: 'Bibliothek', demo: 'Demo-Modus',
    noResults: 'Keine Unterhaltungen gefunden', newProject: 'Neues Projekt',
  },
  ja: {
    newChat: '新しいチャット', search: '検索', searchChats: 'チャットを検索', projects: 'プロジェクト', pinned: 'ピン留め',
    recents: '最近', settings: '設定', askAnything: '何でも聞いてください', message: 'メッセージ',
    howCanIHelp: '今日は何をお手伝いしましょうか？', good: '', morning: 'おはようございます', afternoon: 'こんにちは', evening: 'こんばんは',
    hello: 'こんにちは', share: '共有', allChats: 'すべてのチャット', library: 'ライブラリ', demo: 'デモモード',
    noResults: '会話が見つかりません', newProject: '新規プロジェクト',
  },
} as const

export type TKey = keyof (typeof dict)['en']

export const LANGUAGES = [
  { id: 'en', label: 'English' },
  { id: 'es', label: 'Español' },
  { id: 'fr', label: 'Français' },
  { id: 'de', label: 'Deutsch' },
  { id: 'ja', label: '日本語' },
] as const

export function useT() {
  const lang = useStore((s) => s.prefs.language)
  return (k: TKey) => dict[lang]?.[k] ?? dict.en[k]
}
