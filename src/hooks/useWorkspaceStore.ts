import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  DEFAULT_INTERESTS,
  DEFAULT_NOTES,
  DEFAULT_PROFILE,
  DEFAULT_TASKS,
} from '../data/knowledgeBase';
import type {
  ChatMediaItem,
  ChatMessage,
  Conversation,
  DailyTask,
  KnowledgeNote,
  UserInterest,
  UserProfile,
} from '../types/assistant';
import { LIMITS, sanitizeText } from '../utils/assistantContext';
import { resolveAssetUrl } from '../utils/assetUrl';
import { makeConversationTitle } from '../utils/sidurisParser';

const LOCAL_KEYS = {
  profile: 'siduris_profile_v1',
  interests: 'siduris_interests_v1',
  tasks: 'siduris_tasks_v1',
  notes: 'siduris_notes_v1',
  conversations: 'siduris_conversations_v1',
  activeConversationId: 'siduris_active_conv_v1',
  chat: 'siduris_chat_v1',
};

const LEGACY_KEYS = {
  profile: 'krono_profile_v1',
  interests: 'krono_interests_v1',
  tasks: 'krono_tasks_v1',
  notes: 'krono_notes_v1',
  chat: 'krono_chat_v1',
};

function loadLocal<T>(key: string, fallback: T, legacyKey?: string): T {
  try {
    const raw = localStorage.getItem(key) ?? (legacyKey ? localStorage.getItem(legacyKey) : null);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveLocal<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`;
}

function createInitialConversation(ownerId = 'local-guest'): Conversation {
  const now = Date.now();
  return {
    id: 'conv-initial',
    ownerId,
    title: 'Novi razgovor',
    createdAtMs: now,
    updatedAtMs: now,
  };
}

function serializeMediaForFirestore(media: ChatMediaItem[] | undefined): string {
  if (!media || media.length === 0) return '[]';
  const compact = media.map((item) => ({
    ...item,
    imageDataUrl:
      item.imageDataUrl && item.imageDataUrl.length < 3000 ? item.imageDataUrl : undefined,
    fileDataUrl:
      item.fileDataUrl && item.fileDataUrl.length < 3000 ? item.fileDataUrl : undefined,
  }));
  let json = JSON.stringify(compact);
  if (json.length > 11500) {
    const stripped = compact.map(
      ({ imageDataUrl: _dropImg, fileDataUrl: _dropFile, ...rest }) => rest
    );
    json = JSON.stringify(stripped).slice(0, 11800);
  }
  return json;
}

function parseMediaJson(raw: unknown): ChatMediaItem[] {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ChatMediaItem[]) : [];
  } catch {
    return [];
  }
}

const REFERENCE_MEDIA: ChatMediaItem[] = [
  {
    id: 'ref-rc-dac',
    type: 'schematic',
    title: 'RC niskopropusni filtar za DAC (22.6 kHz)',
    schematic: {
      kind: 'rc',
      title: 'RC niskopropusni filtar za DAC (22.6 kHz)',
      type: 'lowpass',
      resistanceOhms: 1500,
      capacitanceNf: 4.7,
    },
    createdAtMs: 0,
  },
  {
    id: 'ref-555-lfo',
    type: 'schematic',
    title: 'NE555 Astabilni LFO oscilator',
    schematic: {
      kind: 'timer555',
      title: 'NE555 Astabilni LFO oscilator',
      r1Ohms: 1000,
      r2Ohms: 10000,
      capacitanceUf: 10,
    },
    createdAtMs: 0,
  },
  {
    id: 'ref-opamp-pre',
    type: 'schematic',
    title: 'TL072 / NE5532 Neinvertirajuće pretpojačalo',
    schematic: {
      kind: 'opamp',
      title: 'TL072 / NE5532 Neinvertirajuće pretpojačalo',
      topology: 'noninverting',
      rInOhms: 10000,
      rFeedbackOhms: 47000,
      vInVolts: 1,
      vSupplyVolts: 12,
    },
    createdAtMs: 0,
  },
  {
    id: 'ref-img-lab',
    type: 'image',
    title: 'Elektronički radni stol i osciloskop',
    imageDataUrl: resolveAssetUrl('/src/assets/images/electronics_lab_bench_1796580886902.jpg'),
    createdAtMs: 0,
  },
  {
    id: 'ref-img-synth',
    type: 'image',
    title: 'Analogni modularni sintisajzer studio',
    imageDataUrl: resolveAssetUrl('/src/assets/images/analog_synth_studio_1796580894428.jpg'),
    createdAtMs: 0,
  },
];

export function useWorkspaceStore() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile>(() =>
    loadLocal(LOCAL_KEYS.profile, DEFAULT_PROFILE, LEGACY_KEYS.profile)
  );
  const [interests, setInterests] = useState<UserInterest[]>(() =>
    loadLocal(LOCAL_KEYS.interests, DEFAULT_INTERESTS, LEGACY_KEYS.interests)
  );
  const [tasks, setTasks] = useState<DailyTask[]>(() =>
    loadLocal(LOCAL_KEYS.tasks, DEFAULT_TASKS, LEGACY_KEYS.tasks)
  );
  const [notes, setNotes] = useState<KnowledgeNote[]>(() =>
    loadLocal(LOCAL_KEYS.notes, DEFAULT_NOTES, LEGACY_KEYS.notes)
  );
  const [conversations, setConversations] = useState<Conversation[]>(() => {
    const loaded = loadLocal<Conversation[]>(LOCAL_KEYS.conversations, []);
    return loaded.length > 0 ? loaded : [createInitialConversation()];
  });
  const [activeConversationId, setActiveConversationId] = useState<string>(() => {
    const savedId = loadLocal<string>(LOCAL_KEYS.activeConversationId, '');
    return savedId || 'conv-initial';
  });
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => {
    const loaded = loadLocal<ChatMessage[]>(LOCAL_KEYS.chat, [], LEGACY_KEYS.chat);
    return loaded.map((m) => ({
      ...m,
      conversationId: m.conversationId || 'conv-initial',
    }));
  });

  // Ensure activeConversationId always points to an existing conversation
  useEffect(() => {
    if (conversations.length === 0) {
      const fresh = createInitialConversation(user?.uid || 'local-guest');
      setConversations([fresh]);
      setActiveConversationId(fresh.id);
      return;
    }
    if (!conversations.some((c) => c.id === activeConversationId)) {
      setActiveConversationId(conversations[0].id);
    }
  }, [conversations, activeConversationId, user]);

  // Persist local mode changes automatically
  useEffect(() => {
    if (!user) saveLocal(LOCAL_KEYS.profile, profile);
  }, [profile, user]);

  useEffect(() => {
    if (!user) saveLocal(LOCAL_KEYS.interests, interests);
  }, [interests, user]);

  useEffect(() => {
    if (!user) saveLocal(LOCAL_KEYS.tasks, tasks);
  }, [tasks, user]);

  useEffect(() => {
    if (!user) saveLocal(LOCAL_KEYS.notes, notes);
  }, [notes, user]);

  useEffect(() => {
    if (!user) saveLocal(LOCAL_KEYS.conversations, conversations.slice(0, 30));
  }, [conversations, user]);

  useEffect(() => {
    saveLocal(LOCAL_KEYS.activeConversationId, activeConversationId);
  }, [activeConversationId]);

  useEffect(() => {
    if (!user) saveLocal(LOCAL_KEYS.chat, chatMessages.slice(-80));
  }, [chatMessages, user]);

  const loadUserFromFirestore = useCallback(async (firebaseUser: User) => {
    const uid = firebaseUser.uid;
    setSyncing(true);
    try {
      const userDocRef = doc(db, 'users', uid);
      let userSnap;
      try {
        userSnap = await getDoc(userDocRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }

      if (!userSnap.exists()) {
        const batch = writeBatch(db);
        const initialProfile: Record<string, unknown> = {
          ownerId: uid,
          displayName: sanitizeText(
            firebaseUser.displayName || 'Prijatelj',
            LIMITS.displayNameMax
          ),
          communicationStyle: DEFAULT_PROFILE.communicationStyle,
          unitsPreference: DEFAULT_PROFILE.unitsPreference,
          skillLevelElectronics: DEFAULT_PROFILE.skillLevelElectronics,
          skillLevelMusic: DEFAULT_PROFILE.skillLevelMusic,
          customRules: DEFAULT_PROFILE.customRules,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (firebaseUser.email) {
          initialProfile.email = firebaseUser.email.slice(0, 160);
        }
        batch.set(userDocRef, initialProfile);

        for (const item of DEFAULT_INTERESTS) {
          batch.set(doc(db, 'users', uid, 'interests', item.id), {
            ownerId: uid,
            name: item.name,
            category: item.category,
            detail: item.detail,
            weight: item.weight,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const task of DEFAULT_TASKS) {
          batch.set(doc(db, 'users', uid, 'tasks', task.id), {
            ownerId: uid,
            title: task.title,
            category: task.category,
            priority: task.priority,
            completed: task.completed,
            dueLabel: task.dueLabel,
            notes: task.notes,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const note of DEFAULT_NOTES) {
          batch.set(doc(db, 'users', uid, 'notes', note.id), {
            ownerId: uid,
            domain: note.domain,
            title: note.title,
            summary: note.summary,
            specLine: note.specLine,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        batch.set(doc(db, 'users', uid, 'conversations', 'conv-initial'), {
          ownerId: uid,
          title: 'Novi razgovor',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        try {
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
        }
      }

      try {
        const freshProfile = await getDoc(userDocRef);
        if (freshProfile.exists()) {
          const d = freshProfile.data();
          setProfile({
            ownerId: uid,
            displayName: String(d.displayName || 'Prijatelj'),
            email: typeof d.email === 'string' ? d.email : undefined,
            communicationStyle: d.communicationStyle || 'direct',
            unitsPreference: d.unitsPreference || 'metric_e24',
            skillLevelElectronics: d.skillLevelElectronics || 'intermediate',
            skillLevelMusic: d.skillLevelMusic || 'producer',
            customRules: String(d.customRules || ''),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }

      try {
        const intSnap = await getDocs(
          query(
            collection(db, 'users', uid, 'interests'),
            where('ownerId', '==', uid),
            limit(50)
          )
        );
        setInterests(
          intSnap.docs.map((docItem) => {
            const d = docItem.data();
            return {
              id: docItem.id,
              ownerId: uid,
              name: String(d.name || ''),
              category: d.category || 'electronics',
              detail: String(d.detail || ''),
              weight: d.weight || 'primary',
            };
          })
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/interests`);
      }

      try {
        const taskSnap = await getDocs(
          query(
            collection(db, 'users', uid, 'tasks'),
            where('ownerId', '==', uid),
            limit(50)
          )
        );
        setTasks(
          taskSnap.docs.map((docItem) => {
            const d = docItem.data();
            return {
              id: docItem.id,
              ownerId: uid,
              title: String(d.title || ''),
              category: d.category || 'personal',
              priority: d.priority || 'medium',
              completed: Boolean(d.completed),
              dueLabel: String(d.dueLabel || ''),
              notes: String(d.notes || ''),
            };
          })
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/tasks`);
      }

      try {
        const noteSnap = await getDocs(
          query(
            collection(db, 'users', uid, 'notes'),
            where('ownerId', '==', uid),
            limit(50)
          )
        );
        setNotes(
          noteSnap.docs.map((docItem) => {
            const d = docItem.data();
            return {
              id: docItem.id,
              ownerId: uid,
              domain: d.domain || 'electronics',
              title: String(d.title || ''),
              summary: String(d.summary || ''),
              specLine: String(d.specLine || ''),
            };
          })
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/notes`);
      }

      try {
        const convSnap = await getDocs(
          query(
            collection(db, 'users', uid, 'conversations'),
            where('ownerId', '==', uid),
            orderBy('updatedAt', 'desc'),
            limit(30)
          )
        );
        if (convSnap.empty) {
          const initial = createInitialConversation(uid);
          setConversations([initial]);
          setActiveConversationId(initial.id);
        } else {
          const loadedConvs = convSnap.docs.map((docItem) => {
            const d = docItem.data();
            return {
              id: docItem.id,
              ownerId: uid,
              title: String(d.title || 'Razgovor'),
              createdAtMs: d.createdAt?.toMillis?.() ?? Date.now(),
              updatedAtMs: d.updatedAt?.toMillis?.() ?? Date.now(),
            };
          });
          setConversations(loadedConvs);
          setActiveConversationId(loadedConvs[0].id);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/conversations`);
      }

      try {
        const chatSnap = await getDocs(
          query(
            collection(db, 'users', uid, 'chatMessages'),
            where('ownerId', '==', uid),
            orderBy('createdAt', 'asc'),
            limit(80)
          )
        );
        setChatMessages(
          chatSnap.docs.map((docItem) => {
            const d = docItem.data();
            return {
              id: docItem.id,
              ownerId: uid,
              conversationId: String(d.conversationId || 'conv-initial'),
              role: d.role || 'user',
              mode: d.mode || 'unified',
              content: String(d.content || ''),
              media: parseMediaJson(d.mediaJson),
              modelUsed: String(d.modelUsed || 'gemini-4-hydrogen'),
              createdAtMs: d.createdAt?.toMillis?.() ?? Date.now(),
            };
          })
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/chatMessages`);
      }
    } finally {
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        void loadUserFromFirestore(firebaseUser);
      } else {
        setProfile(loadLocal(LOCAL_KEYS.profile, DEFAULT_PROFILE, LEGACY_KEYS.profile));
        setInterests(
          loadLocal(LOCAL_KEYS.interests, DEFAULT_INTERESTS, LEGACY_KEYS.interests)
        );
        setTasks(loadLocal(LOCAL_KEYS.tasks, DEFAULT_TASKS, LEGACY_KEYS.tasks));
        setNotes(loadLocal(LOCAL_KEYS.notes, DEFAULT_NOTES, LEGACY_KEYS.notes));
        const localConvs = loadLocal<Conversation[]>(LOCAL_KEYS.conversations, []);
        setConversations(localConvs.length > 0 ? localConvs : [createInitialConversation()]);
        setChatMessages(
          loadLocal<ChatMessage[]>(LOCAL_KEYS.chat, [], LEGACY_KEYS.chat).map((m) => ({
            ...m,
            conversationId: m.conversationId || 'conv-initial',
          }))
        );
      }
    });
    return unsub;
  }, [loadUserFromFirestore]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Prijava nije uspjela.';
      setAuthError(msg);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const updateProfile = useCallback(
    async (updates: Partial<UserProfile>) => {
      const next: UserProfile = {
        ...profile,
        ...updates,
        displayName:
          sanitizeText(
            updates.displayName ?? profile.displayName,
            LIMITS.displayNameMax
          ) || 'Prijatelj',
        customRules: sanitizeText(
          updates.customRules ?? profile.customRules,
          LIMITS.customRulesMax
        ),
      };
      setProfile(next);
      if (user) {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            displayName: next.displayName,
            communicationStyle: next.communicationStyle,
            unitsPreference: next.unitsPreference,
            skillLevelElectronics: next.skillLevelElectronics,
            skillLevelMusic: next.skillLevelMusic,
            customRules: next.customRules,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [profile, user]
  );

  const addInterest = useCallback(
    async (input: Omit<UserInterest, 'id' | 'ownerId'>) => {
      const id = makeId('int');
      const ownerId = user ? user.uid : 'local-guest';
      const item: UserInterest = {
        id,
        ownerId,
        name: sanitizeText(input.name, LIMITS.interestNameMax),
        category: input.category,
        detail: sanitizeText(input.detail, LIMITS.interestDetailMax),
        weight: input.weight,
        createdAtMs: Date.now(),
      };
      setInterests((prev) => [item, ...prev]);

      if (user) {
        const path = `users/${user.uid}/interests/${id}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'interests', id), {
            ownerId: user.uid,
            name: item.name,
            category: item.category,
            detail: item.detail,
            weight: item.weight,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      return item;
    },
    [user]
  );

  const deleteInterest = useCallback(
    async (id: string) => {
      setInterests((prev) => prev.filter((item) => item.id !== id));
      if (user) {
        const path = `users/${user.uid}/interests/${id}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'interests', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
    },
    [user]
  );

  const addTask = useCallback(
    async (input: Omit<DailyTask, 'id' | 'ownerId'>) => {
      const id = makeId('task');
      const ownerId = user ? user.uid : 'local-guest';
      const task: DailyTask = {
        id,
        ownerId,
        title: sanitizeText(input.title, LIMITS.taskTitleMax),
        category: input.category,
        priority: input.priority,
        completed: input.completed,
        dueLabel: sanitizeText(input.dueLabel, LIMITS.taskDueLabelMax),
        notes: sanitizeText(input.notes, LIMITS.taskNotesMax),
        createdAtMs: Date.now(),
      };
      setTasks((prev) => [task, ...prev]);

      if (user) {
        const path = `users/${user.uid}/tasks/${id}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'tasks', id), {
            ownerId: user.uid,
            title: task.title,
            category: task.category,
            priority: task.priority,
            completed: task.completed,
            dueLabel: task.dueLabel,
            notes: task.notes,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      return task;
    },
    [user]
  );

  const toggleTask = useCallback(
    async (id: string) => {
      const target = tasks.find((t) => t.id === id);
      if (!target) return;
      const nextCompleted = !target.completed;
      setTasks((prev) =>
        prev.map((t) => (t.id === id ? { ...t, completed: nextCompleted } : t))
      );

      if (user) {
        const path = `users/${user.uid}/tasks/${id}`;
        try {
          await updateDoc(doc(db, 'users', user.uid, 'tasks', id), {
            completed: nextCompleted,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [tasks, user]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      setTasks((prev) => prev.filter((t) => t.id !== id));
      if (user) {
        const path = `users/${user.uid}/tasks/${id}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'tasks', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
    },
    [user]
  );

  const addNote = useCallback(
    async (input: Omit<KnowledgeNote, 'id' | 'ownerId'>) => {
      const id = makeId('note');
      const ownerId = user ? user.uid : 'local-guest';
      const note: KnowledgeNote = {
        id,
        ownerId,
        domain: input.domain,
        title: sanitizeText(input.title, LIMITS.noteTitleMax),
        summary: sanitizeText(input.summary, LIMITS.noteSummaryMax),
        specLine: sanitizeText(input.specLine, LIMITS.noteSpecLineMax),
        createdAtMs: Date.now(),
      };
      setNotes((prev) => [note, ...prev]);

      if (user) {
        const path = `users/${user.uid}/notes/${id}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'notes', id), {
            ownerId: user.uid,
            domain: note.domain,
            title: note.title,
            summary: note.summary,
            specLine: note.specLine,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      return note;
    },
    [user]
  );

  const deleteNote = useCallback(
    async (id: string) => {
      setNotes((prev) => prev.filter((n) => n.id !== id));
      if (user) {
        const path = `users/${user.uid}/notes/${id}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'notes', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
    },
    [user]
  );

  const createConversation = useCallback(
    async (titleHint?: string) => {
      const id = makeId('conv');
      const now = Date.now();
      const ownerId = user ? user.uid : 'local-guest';
      const nextConv: Conversation = {
        id,
        ownerId,
        title: makeConversationTitle(titleHint || '') || 'Novi razgovor',
        createdAtMs: now,
        updatedAtMs: now,
      };
      setConversations((prev) => [nextConv, ...prev]);
      setActiveConversationId(id);

      if (user) {
        const path = `users/${user.uid}/conversations/${id}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'conversations', id), {
            ownerId: user.uid,
            title: nextConv.title,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      return nextConv;
    },
    [user]
  );

  const selectConversation = useCallback((id: string) => {
    setActiveConversationId(id);
  }, []);

  const deleteConversation = useCallback(
    async (id: string) => {
      const remaining = conversations.filter((c) => c.id !== id);
      const msgsToDelete = chatMessages.filter((m) => m.conversationId === id);

      if (remaining.length === 0) {
        const fresh = createInitialConversation(user?.uid || 'local-guest');
        setConversations([fresh]);
        setActiveConversationId(fresh.id);
        if (user) {
          try {
            await setDoc(doc(db, 'users', user.uid, 'conversations', fresh.id), {
              ownerId: user.uid,
              title: fresh.title,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/conversations/${fresh.id}`);
          }
        }
      } else {
        setConversations(remaining);
        if (activeConversationId === id) {
          setActiveConversationId(remaining[0].id);
        }
      }

      setChatMessages((prev) => prev.filter((m) => m.conversationId !== id));

      if (user) {
        const batch = writeBatch(db);
        batch.delete(doc(db, 'users', user.uid, 'conversations', id));
        for (const m of msgsToDelete) {
          batch.delete(doc(db, 'users', user.uid, 'chatMessages', m.id));
        }
        try {
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/conversations/${id}`);
        }
      }
    },
    [activeConversationId, chatMessages, conversations, user]
  );

  const appendChatMessage = useCallback(
    async (msg: Omit<ChatMessage, 'id' | 'ownerId' | 'createdAtMs'>) => {
      const id = makeId('msg');
      const ownerId = user ? user.uid : 'local-guest';
      const now = Date.now();
      const targetConvId = msg.conversationId || activeConversationId;

      const entry: ChatMessage = {
        id,
        ownerId,
        conversationId: targetConvId,
        role: msg.role,
        mode: msg.mode || 'unified',
        content: sanitizeText(msg.content, LIMITS.chatMessageMax),
        media: msg.media,
        modelUsed: msg.modelUsed.slice(0, 64),
        createdAtMs: now,
      };
      setChatMessages((prev) => [...prev, entry]);

      let resolvedTitle = 'Razgovor';
      setConversations((prev) => {
        const currentConv = prev.find((c) => c.id === targetConvId);
        const shouldRetitle =
          msg.role === 'user' &&
          (!currentConv || currentConv.title === 'Novi razgovor');
        resolvedTitle = shouldRetitle
          ? makeConversationTitle(entry.content)
          : currentConv?.title || 'Razgovor';

        const updatedList = currentConv
          ? prev.map((c) =>
              c.id === targetConvId
                ? { ...c, title: resolvedTitle, updatedAtMs: now }
                : c
            )
          : [
              {
                id: targetConvId,
                ownerId,
                title: resolvedTitle,
                createdAtMs: now,
                updatedAtMs: now,
              },
              ...prev,
            ];
        return [...updatedList].sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      });

      if (user) {
        const msgPath = `users/${user.uid}/chatMessages/${id}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'chatMessages', id), {
            ownerId: user.uid,
            conversationId: targetConvId,
            role: entry.role,
            mode: entry.mode,
            content: entry.content,
            mediaJson: serializeMediaForFirestore(entry.media),
            modelUsed: entry.modelUsed,
            createdAt: serverTimestamp(),
          });
          await setDoc(
            doc(db, 'users', user.uid, 'conversations', targetConvId),
            {
              ownerId: user.uid,
              title: resolvedTitle,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, msgPath);
        }
      }
      return entry;
    },
    [activeConversationId, user]
  );

  const clearConversationMessages = useCallback(
    async (convId?: string) => {
      const targetId = convId || activeConversationId;
      const toDelete = chatMessages.filter((m) => m.conversationId === targetId);
      setChatMessages((prev) => prev.filter((m) => m.conversationId !== targetId));
      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetId ? { ...c, title: 'Novi razgovor', updatedAtMs: Date.now() } : c
        )
      );

      if (user && toDelete.length > 0) {
        const batch = writeBatch(db);
        for (const m of toDelete) {
          batch.delete(doc(db, 'users', user.uid, 'chatMessages', m.id));
        }
        try {
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/chatMessages`);
        }
      }
    },
    [activeConversationId, chatMessages, user]
  );

  const activeMessages = useMemo(
    () => chatMessages.filter((m) => m.conversationId === activeConversationId),
    [chatMessages, activeConversationId]
  );

  const allVisualMedia = useMemo(() => {
    const chatVisuals: ChatMediaItem[] = [];
    for (let i = chatMessages.length - 1; i >= 0; i--) {
      const msg = chatMessages[i];
      if (!msg.media) continue;
      for (const item of msg.media) {
        if (
          item.type === 'schematic' ||
          item.type === 'image' ||
          item.type === 'pdf'
        ) {
          chatVisuals.push(item);
        }
      }
    }
    return [...chatVisuals, ...REFERENCE_MEDIA];
  }, [chatMessages]);

  const allVideoAndLinks = useMemo(() => {
    const seen = new Set<string>();
    const results: ChatMediaItem[] = [];
    for (let i = chatMessages.length - 1; i >= 0; i--) {
      const msg = chatMessages[i];
      if (!msg.media) continue;
      for (const item of msg.media) {
        if (item.type === 'video_file' && !seen.has(item.id)) {
          seen.add(item.id);
          results.push(item);
        } else if (
          (item.type === 'video' || item.type === 'link') &&
          item.url &&
          !seen.has(item.url)
        ) {
          seen.add(item.url);
          results.push(item);
        }
      }
    }
    return results;
  }, [chatMessages]);

  return {
    user,
    authReady,
    syncing,
    authError,
    signInWithGoogle,
    signOutUser,
    profile,
    updateProfile,
    interests,
    addInterest,
    deleteInterest,
    tasks,
    addTask,
    toggleTask,
    deleteTask,
    notes,
    addNote,
    deleteNote,
    conversations,
    activeConversationId,
    createConversation,
    selectConversation,
    deleteConversation,
    chatMessages,
    activeMessages,
    allVisualMedia,
    allVideoAndLinks,
    appendChatMessage,
    clearConversationMessages,
  };
}
