import { useEffect, useRef, useState } from 'react';
import {
  BookmarkCheck,
  Calculator,
  ChevronDown,
  Cpu,
  ExternalLink,
  FileText,
  Film,
  Image as ImageIcon,
  ListTodo,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  MessageSquarePlus,
  Moon,
  Play,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import { AssistantView } from './components/AssistantView';
import { CalculatorModal } from './components/CalculatorModal';
import { ElectronicsView } from './components/ElectronicsView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MediaModal } from './components/MediaModal';
import { MusicView } from './components/MusicView';
import {
  OfflineIndicator,
  PWAInstallBanner,
  PWAInstallButton,
} from './components/PWAInstallBanner';
import { ProfileView } from './components/ProfileView';
import { TasksView } from './components/TasksView';
import { useWorkspaceStore } from './hooks/useWorkspaceStore';
import type { AssistantMode, ChatMediaItem } from './types/assistant';
import { resolveAssetUrl } from './utils/assetUrl';

type SidebarSection = 'chats' | 'visuals' | 'videos';
type DrawerKind = null | 'memory' | 'tools';

const QUICK_IDEA_ITEMS: Array<{
  tag: string;
  title: string;
  prompt: string;
}> = [
  {
    tag: 'Dan i organizacija',
    title: 'Posloži mi današnje zadatke i prioritete',
    prompt:
      'Pogledaj moje otvorene zadatke i interese pa mi složi realan, konkretan plan za danas bez gubljenja vremena.',
  },
  {
    tag: 'Elektronika i shema',
    title: 'Izračunaj RC filtar i nacrtaj shemu',
    prompt:
      'Trebam niskopropusni RC filtar na ~18 kHz za DAC izlaz. Daj mi točne E24 vrijednosti, preporuku kondenzatora i interaktivnu shemu sklopa.',
  },
  {
    tag: 'Fizika, ET i računarstvo',
    title: 'Hladnjak za 8 W regulator i MCU ADC uzorkovanje',
    prompt:
      'Linearno napajanje disipira 8 W na LM317 pri 30°C okoline — izračunaj maksimalni R_θSA hladnjaka za T_J < 105°C i objasni anti-aliasing na 48 kHz ADC-u.',
  },
  {
    tag: 'Povijest glazbe i video',
    title: 'Moog ladder filtar, TR-808 i video primjeri',
    prompt:
      'Objasni mi točno kako radi tranzistorski ladder filtar u Minimoogu, poveži ga s TR-808 sklopom i pronađi korisne video linkove za slušanje i proučavanje.',
  },
];

function WorkspaceApp() {
  const store = useWorkspaceStore();
  const [sidebarSection, setSidebarSection] = useState<SidebarSection>('chats');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeDrawer, setActiveDrawer] = useState<DrawerKind>(null);
  const [memorySubTab, setMemorySubTab] = useState<'tasks' | 'profile'>('tasks');
  const [toolsSubTab, setToolsSubTab] = useState<'stem' | 'music'>('stem');
  const [inspectedMedia, setInspectedMedia] = useState<ChatMediaItem | null>(null);
  const [ideasOpen, setIdeasOpen] = useState(false);
  const [calcOpen, setCalcOpen] = useState(false);
  const ideasDropdownRef = useRef<HTMLDivElement | null>(null);

  const [darkMode, setDarkMode] = useState(() => {
    try {
      return (
        (localStorage.getItem('siduris_theme') ??
          localStorage.getItem('krono_theme')) === 'dark'
      );
    } catch {
      return false;
    }
  });

  const [pendingDraft, setPendingDraft] = useState<{
    prompt: string;
    mode?: AssistantMode;
    contextLabel?: string;
    autoSend?: boolean;
  } | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('siduris_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  useEffect(() => {
    if (!ideasOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        ideasDropdownRef.current &&
        !ideasDropdownRef.current.contains(e.target as Node)
      ) {
        setIdeasOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIdeasOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [ideasOpen]);

  const sendToAssistant = (
    prompt: string,
    mode: AssistantMode = 'unified',
    contextLabel?: string,
    autoSend = false
  ) => {
    setPendingDraft({ prompt, mode, contextLabel, autoSend });
    setActiveDrawer(null);
    setMobileNavOpen(false);
    setIdeasOpen(false);
  };

  const openTasksCount = store.tasks.filter((t) => !t.completed).length;
  const activeConversation =
    store.conversations.find((c) => c.id === store.activeConversationId) ??
    store.conversations[0];

  const renderSidebarBody = (onCloseMobile?: () => void) => (
    <div className="flex flex-col h-full min-h-0">
      {/* Brand + New Chat */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-blue-500/25 shrink-0">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setSidebarSection('chats');
          }}
          className="flex items-center gap-2.5 text-xl font-bold tracking-tight font-display text-slate-950 dark:text-white whitespace-nowrap"
        >
          <img
            src={resolveAssetUrl('/src/assets/images/screaming_speaker_logo_1796593224667.jpg')}
            alt="Siduris zvučnik"
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-full object-cover ring-2 ring-blue-600 dark:ring-blue-400 shrink-0"
          />
          <span>Siduris</span>
        </a>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              void store.createConversation();
              setSidebarSection('chats');
              onCloseMobile?.();
            }}
            className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors flex items-center gap-1 whitespace-nowrap"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            <span>Novi</span>
          </button>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Zatvori bočnu traku"
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Sidebar Section Switcher: Razgovori | Slike/PDF | Video */}
      <div className="px-3 pt-3 pb-2 shrink-0">
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
          <button
            type="button"
            onClick={() => setSidebarSection('chats')}
            className={`py-1.5 px-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap flex items-center justify-center gap-1 ${
              sidebarSection === 'chats'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <MessageSquare className="w-3 h-3 shrink-0" />
            <span>Razgovori</span>
          </button>
          <button
            type="button"
            onClick={() => setSidebarSection('visuals')}
            className={`py-1.5 px-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap flex items-center justify-center gap-1 ${
              sidebarSection === 'visuals'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <ImageIcon className="w-3 h-3 shrink-0" />
            <span>Slike ({store.allVisualMedia.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSidebarSection('videos')}
            className={`py-1.5 px-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap flex items-center justify-center gap-1 ${
              sidebarSection === 'videos'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Video className="w-3 h-3 shrink-0" />
            <span>Video ({store.allVideoAndLinks.length})</span>
          </button>
        </div>
      </div>

      {/* Scrollable Sidebar List */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1.5 min-h-0">
        {sidebarSection === 'chats' && (
          <ul data-testid="conversation-list" className="space-y-1">
            {store.conversations.map((conv) => {
              const isActive = conv.id === store.activeConversationId;
              return (
                <li
                  key={conv.id}
                  className={`group flex items-center justify-between gap-1 rounded-lg px-2.5 py-2 text-xs transition-colors ${
                    isActive
                      ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-medium'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      store.selectConversation(conv.id);
                      onCloseMobile?.();
                    }}
                    className="flex-1 text-left truncate"
                    title={conv.title}
                  >
                    {conv.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => void store.deleteConversation(conv.id)}
                    aria-label={`Obriši razgovor '${conv.title}'`}
                    className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 text-slate-400 hover:text-rose-600 transition-opacity shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {sidebarSection === 'visuals' && (
          <div data-testid="visuals-gallery" className="space-y-2">
            {store.allVisualMedia.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setInspectedMedia(item)}
                className="w-full text-left rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 hover:border-blue-500 p-2 transition-colors flex items-center gap-2.5"
              >
                {item.type === 'image' && item.imageDataUrl ? (
                  <img
                    src={item.imageDataUrl}
                    alt={item.title}
                    className="w-11 h-11 rounded object-cover shrink-0 bg-slate-900"
                  />
                ) : item.type === 'pdf' ? (
                  <div className="w-11 h-11 rounded bg-blue-50 dark:bg-blue-950/60 border border-blue-200/70 dark:border-blue-900 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                ) : (
                  <div className="w-11 h-11 rounded bg-blue-50 dark:bg-blue-950/60 border border-blue-200/70 dark:border-blue-900 flex items-center justify-center shrink-0">
                    <Cpu className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {item.type === 'schematic'
                      ? 'Interaktivna shema · PDF'
                      : item.type === 'pdf'
                        ? 'PDF dokument'
                        : 'Slika'}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {sidebarSection === 'videos' && (
          <div data-testid="videos-links-list" className="space-y-2">
            {store.allVideoAndLinks.length === 0 ? (
              <div className="p-3 rounded-lg border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-2.5">
                <p>
                  Kratki YouTube videi, priloženi video zapisi i tehnički linkovi iz razgovora spremaju se ovdje.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    sendToAssistant(
                      'Preporuči mi 2–3 kratka i pouzdana video objašnjenja ili dokumentacije za izradu analognih filtara i sintisajzera, s točnim linkovima.',
                      'unified',
                      undefined,
                      true
                    )
                  }
                  className="text-blue-600 dark:text-blue-400 font-medium hover:underline text-left"
                >
                  Pronađi video i linkove sa Sidurisom →
                </button>
              </div>
            ) : (
              store.allVideoAndLinks.map((item) =>
                item.type === 'video' && item.videoId ? (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setInspectedMedia(item)}
                    className="w-full text-left rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 hover:border-blue-500 p-2 transition-colors flex items-center gap-2.5"
                  >
                    <div className="relative w-14 h-10 rounded overflow-hidden bg-slate-900 shrink-0">
                      <img
                        src={`https://i.ytimg.com/vi/${item.videoId}/mqdefault.jpg`}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                        <Play className="w-3.5 h-3.5 text-white fill-white" />
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        Video · {item.domain}
                      </div>
                    </div>
                  </button>
                ) : item.type === 'video_file' ? (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setInspectedMedia(item)}
                    className="w-full text-left rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 hover:border-blue-500 p-2 transition-colors flex items-center gap-2.5"
                  >
                    <div className="w-11 h-10 rounded bg-blue-50 dark:bg-blue-950/60 border border-blue-200/70 dark:border-blue-900 flex items-center justify-center shrink-0">
                      <Film className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        Priloženi video
                      </div>
                    </div>
                  </button>
                ) : (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 hover:border-blue-500 p-2.5 transition-colors flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {item.domain}
                      </div>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </a>
                )
              )
            )}
          </div>
        )}
      </div>

      {/* Subtle Bottom Drawers & Account */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            setMemorySubTab('tasks');
            setActiveDrawer('memory');
            onCloseMobile?.();
          }}
          className="w-full px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:border-blue-500 bg-slate-50/60 dark:bg-slate-950/40 flex items-center justify-between transition-colors"
        >
          <span className="flex items-center gap-2 text-slate-800 dark:text-slate-200">
            <BookmarkCheck className="w-3.5 h-3.5 text-blue-600" />
            <span>Zadaci i moj profil</span>
          </span>
          <span className="font-mono text-[11px] text-slate-500">
            {openTasksCount} akt.
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setToolsSubTab('stem');
            setActiveDrawer('tools');
            onCloseMobile?.();
          }}
          className="w-full px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:border-blue-500 bg-slate-50/60 dark:bg-slate-950/40 flex items-center justify-between transition-colors"
        >
          <span className="flex items-center gap-2 text-slate-800 dark:text-slate-200">
            <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600" />
            <span>Priručnik i test zvučnika</span>
          </span>
        </button>

        <div className="pt-1">
          {store.user ? (
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="min-w-0 text-[11px]">
                <div className="font-medium text-slate-800 dark:text-slate-200 truncate">
                  {store.user.displayName || store.profile.displayName}
                </div>
                <div className="text-slate-500 truncate">
                  {store.syncing ? 'Sinkronizacija...' : 'Sinkronizirano'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void store.signOutUser()}
                aria-label="Odjavi se"
                className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 rounded-md border border-slate-200 dark:border-slate-700"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => void store.signInWithGoogle()}
                className="w-full px-3 py-2 text-xs font-medium bg-slate-900 dark:bg-blue-600 text-white rounded-lg hover:bg-slate-800 dark:hover:bg-blue-700 flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                Prijava Googleom
              </button>
              {store.authError && (
                <p className="text-[11px] text-rose-600 dark:text-rose-400">
                  {store.authError}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
        {renderSidebarBody()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full border-r border-slate-200 dark:border-slate-800 z-10">
            {renderSidebarBody(() => setMobileNavOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Siduris Assistant Column */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        {/* Responsive Top Bar: visible speaker emblem, Novi razgovor button & unclipped mobile dropdown */}
        <header className="px-3 sm:px-6 py-2 sm:py-0 sm:h-16 border-b border-slate-200 dark:border-blue-500/25 bg-white dark:bg-slate-950 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 shrink-0 z-30">
          <div className="flex items-center justify-between sm:justify-start gap-2 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Otvori bočnu traku"
                className="lg:hidden p-1.5 -ml-1 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>
              <img
                src={resolveAssetUrl('/src/assets/images/screaming_speaker_logo_1796593224667.jpg')}
                alt="Siduris"
                referrerPolicy="no-referrer"
                className="lg:hidden w-7 h-7 rounded-full object-cover ring-2 ring-blue-600 dark:ring-blue-400 shrink-0"
              />
              <h1 className="text-sm sm:text-base font-semibold font-display text-slate-950 dark:text-white truncate">
                {activeConversation?.title || 'Siduris'}
              </h1>
            </div>

            <button
              type="button"
              onClick={() => {
                void store.createConversation();
                setSidebarSection('chats');
              }}
              aria-label="Novi razgovor"
              className="px-2.5 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-500 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm transition-colors"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span>Novi razgovor</span>
            </button>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-1.5 sm:gap-2 shrink-0">
            {/* Quick Prompts & Speaker Test Dropdown */}
            <div ref={ideasDropdownRef} className="relative">
              <button
                type="button"
                aria-expanded={ideasOpen}
                aria-haspopup="menu"
                onClick={() => setIdeasOpen((prev) => !prev)}
                className="px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-200 dark:border-blue-500/40 bg-white dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white hover:border-blue-600 flex items-center gap-1.5 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Brzi upiti</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-500 dark:text-slate-300 transition-transform ${
                    ideasOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {ideasOpen && (
                <div
                  role="menu"
                  aria-label="Brzi upiti i prečaci"
                  className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-[min(20rem,calc(100vw-1.5rem))] sm:w-80 rounded-xl border border-slate-200 dark:border-blue-500/40 bg-white dark:bg-slate-900 shadow-xl py-1.5 z-50 max-h-[70vh] overflow-y-auto"
                >
                  {QUICK_IDEA_ITEMS.map((item) => (
                    <button
                      key={item.title}
                      type="button"
                      role="menuitem"
                      onClick={() =>
                        sendToAssistant(item.prompt, 'unified', undefined, true)
                      }
                      className="w-full text-left px-3.5 py-2.5 hover:bg-blue-50/70 dark:hover:bg-blue-950/60 transition-colors"
                    >
                      <div className="text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                        {item.tag}
                      </div>
                      <div className="text-xs font-medium text-slate-950 dark:text-white leading-snug mt-0.5">
                        {item.title}
                      </div>
                    </button>
                  ))}
                  <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIdeasOpen(false);
                      setToolsSubTab('music');
                      setActiveDrawer('tools');
                    }}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-blue-50/70 dark:hover:bg-blue-950/60 transition-colors flex items-center gap-2"
                  >
                    <Volume2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <div>
                      <div className="text-xs font-medium text-slate-950 dark:text-white">
                        Test zvučnika (Izvorni PCM zvuk)
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-300">
                        Klasika, instrumental, rock, jazz i sweep
                      </div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setMemorySubTab('tasks');
                  setActiveDrawer('memory');
                }}
                className="px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-200 dark:border-blue-500/40 bg-white dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white hover:border-blue-600 flex items-center gap-1.5 whitespace-nowrap"
              >
                <ListTodo className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Zadaci ({openTasksCount})</span>
              </button>

              <button
                type="button"
                onClick={() => setCalcOpen(true)}
                aria-label="Otvori kalkulator"
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-blue-500/40 bg-white dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white hover:border-blue-600 flex items-center gap-1.5 whitespace-nowrap"
              >
                <Calculator className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span className="hidden sm:inline">Kalkulator</span>
              </button>

              <PWAInstallButton />

              <button
                type="button"
                onClick={() => setDarkMode((prev) => !prev)}
                aria-label={
                  darkMode ? 'Prebaci na svijetlu temu' : 'Prebaci na tamnu temu'
                }
                className="p-2 rounded-lg border border-slate-200 dark:border-blue-500/40 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-100 hover:border-blue-600 transition-colors"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </header>

        <main className="relative flex-1 min-h-0 flex flex-col overflow-hidden bg-white dark:bg-slate-950">
          {/* Light Mode Background (Photo 4) with bright white balance */}
          <img
            src={resolveAssetUrl('/assets/aistudio/20230226_065456_9a0cc7b1.jpg')}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="dark:hidden pointer-events-none absolute inset-0 w-full h-full object-cover object-center select-none"
          />
          <div
            aria-hidden="true"
            className="dark:hidden pointer-events-none absolute inset-0 bg-white/35"
          />

          {/* Dark Mode Background (Photo 3) with deep obsidian balance */}
          <img
            src={resolveAssetUrl('/assets/aistudio/20230121_205637_8f7a34c0.jpg')}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="hidden dark:block pointer-events-none absolute inset-0 w-full h-full object-cover object-center select-none"
          />
          <div
            aria-hidden="true"
            className="hidden dark:block pointer-events-none absolute inset-0 bg-slate-950/38"
          />

          <div className="relative z-10 flex-1 min-h-0 flex flex-col">
            <PWAInstallBanner />
            <AssistantView
              profile={store.profile}
              interests={store.interests}
              tasks={store.tasks}
              notes={store.notes}
              conversationId={store.activeConversationId}
              messages={store.activeMessages}
              pendingDraft={pendingDraft}
              onClearPendingDraft={() => setPendingDraft(null)}
              onAppendMessage={store.appendChatMessage}
              onClearConversation={() =>
                store.clearConversationMessages(store.activeConversationId)
              }
              onAddInterest={store.addInterest}
              onAddTask={store.addTask}
              onSelectMedia={setInspectedMedia}
            />
          </div>
        </main>
      </div>

      {/* Slide-Over Drawer: Tasks & Profile Memory */}
      {activeDrawer === 'memory' && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/50"
          role="dialog"
          aria-modal="true"
          aria-label="Zadaci, interesi i profil"
          onClick={() => setActiveDrawer(null)}
        >
          <div
            className="w-full max-w-4xl bg-slate-50 dark:bg-slate-950 h-full overflow-y-auto border-l border-slate-200 dark:border-slate-800 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 px-5 py-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setMemorySubTab('tasks')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                    memorySubTab === 'tasks'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Dnevni zadaci ({openTasksCount})
                </button>
                <button
                  type="button"
                  onClick={() => setMemorySubTab('profile')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                    memorySubTab === 'profile'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Interesi, profil i bilješke
                </button>
              </div>
              <button
                type="button"
                onClick={() => setActiveDrawer(null)}
                aria-label="Zatvori"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5">
              {memorySubTab === 'tasks' ? (
                <TasksView
                  tasks={store.tasks}
                  onAddTask={store.addTask}
                  onToggleTask={store.toggleTask}
                  onDeleteTask={store.deleteTask}
                  onAskAssistant={(prompt) => sendToAssistant(prompt, 'unified')}
                />
              ) : (
                <ProfileView
                  profile={store.profile}
                  interests={store.interests}
                  notes={store.notes}
                  onUpdateProfile={store.updateProfile}
                  onAddInterest={store.addInterest}
                  onDeleteInterest={store.deleteInterest}
                  onDeleteNote={store.deleteNote}
                  onAskAssistant={(prompt, label) =>
                    sendToAssistant(prompt, 'unified', label)
                  }
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Slide-Over Drawer: Reference Calculators, Audio Studio & Music Docs */}
      {activeDrawer === 'tools' && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/50"
          role="dialog"
          aria-modal="true"
          aria-label="Priručnik i test zvučnika"
          onClick={() => setActiveDrawer(null)}
        >
          <div
            className="w-full max-w-5xl bg-slate-50 dark:bg-slate-950 h-full overflow-y-auto border-l border-slate-200 dark:border-slate-800 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 px-5 py-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setToolsSubTab('stem')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                    toolsSubTab === 'stem'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Elektronika, ET, Fizika & Računarstvo
                </button>
                <button
                  type="button"
                  onClick={() => setToolsSubTab('music')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                    toolsSubTab === 'music'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Glazba & Test zvučnika (PCM)
                </button>
              </div>
              <button
                type="button"
                onClick={() => setActiveDrawer(null)}
                aria-label="Zatvori alate"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5">
              {toolsSubTab === 'stem' ? (
                <ElectronicsView
                  unitsPreference={store.profile.unitsPreference}
                  onSaveNote={store.addNote}
                  onAskAssistant={(prompt, label, modeOverride) =>
                    sendToAssistant(prompt, modeOverride ?? 'unified', label)
                  }
                />
              ) : (
                <MusicView
                  onSaveNote={store.addNote}
                  onAskAssistant={(prompt, label) =>
                    sendToAssistant(prompt, 'unified', label)
                  }
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Scientific Calculator Modal */}
      <CalculatorModal
        open={calcOpen}
        onClose={() => setCalcOpen(false)}
        onInsertIntoChat={(snippet) =>
          setPendingDraft((prev) => ({
            prompt: prev?.prompt ? `${prev.prompt} ${snippet}` : snippet,
          }))
        }
      />

      {/* Lightbox / Schematic PDF / PDF Doc / Video Modal */}
      <MediaModal item={inspectedMedia} onClose={() => setInspectedMedia(null)} />

      {/* Offline Status Toast */}
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceApp />
    </ErrorBoundary>
  );
}
