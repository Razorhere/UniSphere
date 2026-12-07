import { useEffect, useMemo, useState } from 'react';
import {
  AnnouncementItem,
  AssignmentItem,
  CalendarEvent,
  ChecklistTask,
  ClubItem,
  ClubMessage,
  ClubSubGroup,
  ConversationItem,
  DirectMessage,
  INSTITUTIONS,
  Institution,
  NotificationItem,
  OpportunityItem,
  PageRoute,
  ResourceItem,
  SubjectItem,
  ThemeMode,
  TimetableSlot,
  UserProfile,
} from './data/campusData';
import { useAuth } from './lib/authContext';
import {
  ConnectionRecord,
  PrivateAccountSettings,
  VerificationRecord,
  addUserTask,
  createClubSubGroup,
  deleteAnnouncement,
  deleteAssignment,
  deleteCalendarEvent,
  deleteOpportunity,
  deleteResource,
  deleteSubject,
  deleteTimetableSlot,
  deleteUserTask,
  ensureUserWorkspaceDocs,
  joinClubAtomic,
  markAllNotificationsRead,
  markNotificationRead,
  saveAnnouncement,
  saveAssignment,
  saveCalendarEvent,
  saveOpportunity,
  saveResource,
  saveSubject,
  saveTimetableSlot,
  seedOneExampleCampusData,
  sendClubGroupMessage,
  sendDirectMessage,
  startDirectConversation,
  submitVerificationRequest,
  subscribeAnnouncements,
  subscribeAssignments,
  subscribeCalendarEvents,
  subscribeCampusProfiles,
  subscribeClubMessages,
  subscribeClubSubGroups,
  subscribeClubs,
  subscribeConnections,
  subscribeConversations,
  subscribeDirectMessages,
  subscribeOpportunities,
  subscribeResources,
  subscribeSubjects,
  subscribeTimetableSlots,
  subscribeUserNotifications,
  subscribeUserTasks,
  subscribeVerifications,
  togglePeerConnection,
  updateClubDetails,
  updateOwnProfile,
  updatePrivateSettings,
  updateUserTask,
} from './lib/campusFirestore';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { AcademicsView } from './components/AcademicsView';
import { TaskProgressView } from './components/TaskProgressView';
import { CalendarView } from './components/CalendarView';
import { CampusNetworkView } from './components/CampusNetworkView';
import { MemberProfileView } from './components/MemberProfileView';
import { MyProfileView } from './components/MyProfileView';
import { MessagesView } from './components/MessagesView';
import { ClubsView } from './components/ClubsView';
import { ClubDetailView } from './components/ClubDetailView';
import { ResourcesView } from './components/ResourcesView';
import { OpportunitiesView } from './components/OpportunitiesView';
import { SignInView } from './components/SignInView';
import { OnboardingView } from './components/OnboardingView';
import { OneToOneCallView } from './components/OneToOneCallView';
import { UnisphereAIView } from './components/UnisphereAIView';
import { NotificationsView } from './components/NotificationsView';
import { SettingsView } from './components/SettingsView';
import { WorkflowStatesView } from './components/WorkflowStatesView';
import { AdminLoginView } from './components/AdminLoginView';
import { AdminPanelView } from './components/AdminPanelView';
import { AddCalendarEventModal, UploadResourceModal } from './components/Modals';

export default function App() {
  const {
    firebaseUser,
    authReady,
    isAdmin,
    signingIn,
    authError,
    clearAuthError,
    signInWithGoogle,
    signOutUser,
  } = useAuth();

  const [route, setRoute] = useState<PageRoute>('dashboard');
  const [workspaceReady, setWorkspaceReady] = useState(false);

  // User & Private Settings
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [privateAccount, setPrivateAccount] = useState<PrivateAccountSettings | null>(null);
  const [activeInstitution, setActiveInstitution] = useState<Institution>(INSTITUTIONS[0]);
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');
  const [autoDarkAfter8pm, setAutoDarkAfter8pm] = useState<boolean>(true);

  // Live Firestore Collections
  const [rawProfiles, setRawProfiles] = useState<UserProfile[]>([]);
  const [connections, setConnections] = useState<ConnectionRecord[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [timetableSlots, setTimetableSlots] = useState<TimetableSlot[]>([]);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [checklistTasks, setChecklistTasks] = useState<ChecklistTask[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [clubs, setClubs] = useState<ClubItem[]>([]);
  const [clubSubGroups, setClubSubGroups] = useState<ClubSubGroup[]>([]);
  const [clubMessages, setClubMessages] = useState<ClubMessage[]>([]);
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [directMessages, setDirectMessages] = useState<DirectMessage[]>([]);
  const [rawOpportunities, setRawOpportunities] = useState<OpportunityItem[]>([]);
  const [verifications, setVerifications] = useState<VerificationRecord[]>([]);

  // Active Selections & Modals
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [selectedClubId, setSelectedClubId] = useState<string>('');
  const [activeClubGroupId, setActiveClubGroupId] = useState<string | null>(null);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [pendingAiPrompt, setPendingAiPrompt] = useState<string | null>(null);

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<ResourceItem | null>(null);
  const [addEventModalOpen, setAddEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  const [callState, setCallState] = useState<{
    targetName: string;
    targetAvatar?: string;
    initialVideo: boolean;
  }>({
    targetName: 'Campus Peer',
    initialVideo: false,
  });

  // Apply Light / Dark / System theme to document root
  useEffect(() => {
    const applyTheme = () => {
      const systemDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
      const isNight = autoDarkAfter8pm && new Date().getHours() >= 20;
      const shouldBeDark =
        themeMode === 'dark' || (themeMode === 'system' && (systemDark || isNight));
      document.documentElement.classList.toggle('dark', shouldBeDark);
    };

    applyTheme();
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    media?.addEventListener?.('change', applyTheme);
    return () => {
      media?.removeEventListener?.('change', applyTheme);
    };
  }, [themeMode, autoDarkAfter8pm]);

  // Bootstrap User Workspace + Guarded 1-Example Admin Seed
  useEffect(() => {
    if (!authReady) return;
    if (!firebaseUser) {
      setCurrentUser(null);
      setPrivateAccount(null);
      setWorkspaceReady(false);
      return;
    }

    let cancelled = false;
    setWorkspaceReady(false);

    (async () => {
      const { profile, privateAccount: priv, isFirstTime } = await ensureUserWorkspaceDocs(
        firebaseUser,
        isAdmin
      );
      if (cancelled) return;

      setCurrentUser(profile);
      setPrivateAccount(priv);
      setThemeMode(priv.themeMode);
      setAutoDarkAfter8pm(priv.autoDarkAfter8pm);
      const matchedInst = INSTITUTIONS.find((i) => i.id === priv.institutionId) ?? INSTITUTIONS[0];
      setActiveInstitution(matchedInst);

      if (isAdmin) {
        await seedOneExampleCampusData(firebaseUser);
      }
      if (cancelled) return;

      if (isFirstTime || !profile.onboarded) {
        setRoute((cur) => (cur === 'admin-login' || cur === 'admin' ? cur : 'onboarding'));
      }
      setWorkspaceReady(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUser, isAdmin]);

  // Global Live Firestore Subscriptions (Gated on authReady && firebaseUser && workspaceReady)
  useEffect(() => {
    if (!authReady || !firebaseUser || !workspaceReady) return;
    const uid = firebaseUser.uid;

    const unsubs = [
      subscribeCampusProfiles((profiles) => {
        setRawProfiles(profiles);
        const me = profiles.find((p) => p.id === uid);
        if (me) setCurrentUser(me);
      }),
      subscribeSubjects(setSubjects),
      subscribeTimetableSlots(setTimetableSlots),
      subscribeAssignments(setAssignments),
      subscribeAnnouncements(setAnnouncements),
      subscribeUserTasks(uid, setChecklistTasks),
      subscribeUserNotifications(uid, setNotifications),
      subscribeCalendarEvents(uid, setCalendarEvents),
      subscribeResources(uid, isAdmin, setResources),
      subscribeClubs(uid, setClubs),
      subscribeConnections(uid, setConnections),
      subscribeConversations(uid, setConversations),
      subscribeOpportunities([], setRawOpportunities),
      subscribeVerifications(uid, isAdmin, setVerifications),
    ];

    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  }, [authReady, firebaseUser, isAdmin, workspaceReady]);

  // Derived Selected Club & Scoped Sub-Group / Message Listeners
  const selectedClub = useMemo(
    () => clubs.find((c) => c.id === selectedClubId) ?? clubs[0] ?? null,
    [clubs, selectedClubId]
  );

  useEffect(() => {
    if (!authReady || !firebaseUser || !workspaceReady || route !== 'club-detail' || !selectedClub) {
      setClubSubGroups([]);
      setClubMessages([]);
      return;
    }
    const unsubGroups = subscribeClubSubGroups(selectedClub.id, (groups) => {
      setClubSubGroups(groups);
      setActiveClubGroupId((prev) =>
        prev && groups.some((g) => g.id === prev) ? prev : (groups[0]?.id ?? null)
      );
    });
    return () => unsubGroups();
  }, [authReady, firebaseUser, workspaceReady, route, selectedClub?.id]);

  const canReadClubMessages = Boolean(
    selectedClub &&
      firebaseUser &&
      (selectedClub.status === 'joined' || isAdmin || selectedClub.managerUid === firebaseUser.uid)
  );

  useEffect(() => {
    if (
      !authReady ||
      !firebaseUser ||
      !workspaceReady ||
      route !== 'club-detail' ||
      !selectedClub ||
      !activeClubGroupId ||
      !canReadClubMessages
    ) {
      setClubMessages([]);
      return;
    }
    return subscribeClubMessages(selectedClub.id, activeClubGroupId, firebaseUser.uid, setClubMessages);
  }, [authReady, firebaseUser, workspaceReady, route, selectedClub?.id, activeClubGroupId, canReadClubMessages]);

  // Scoped Active Direct Conversation Listener
  const resolvedConvId = useMemo(() => {
    if (activeConvId && conversations.some((c) => c.id === activeConvId)) return activeConvId;
    return conversations[0]?.id ?? null;
  }, [activeConvId, conversations]);

  useEffect(() => {
    if (!authReady || !firebaseUser || !workspaceReady || route !== 'messages' || !resolvedConvId) {
      setDirectMessages([]);
      return;
    }
    return subscribeDirectMessages(resolvedConvId, firebaseUser.uid, setDirectMessages);
  }, [authReady, firebaseUser, workspaceReady, route, resolvedConvId]);

  // Merge live connections into profiles
  const members = useMemo<UserProfile[]>(() => {
    if (!firebaseUser) return rawProfiles;
    const uid = firebaseUser.uid;
    return rawProfiles.map((profile) => {
      if (profile.id === uid) {
        return { ...profile, connectionStatus: 'connected' };
      }
      const conn = connections.find(
        (c) => c.participantUids.includes(uid) && c.participantUids.includes(profile.id)
      );
      return {
        ...profile,
        connectionStatus: conn ? conn.status : 'connect',
      };
    });
  }, [rawProfiles, connections, firebaseUser]);

  // Merge private savedOpportunityIds into opportunities
  const opportunities = useMemo<OpportunityItem[]>(() => {
    const savedSet = new Set(privateAccount?.savedOpportunityIds ?? []);
    return rawOpportunities.map((o) => ({ ...o, saved: savedSet.has(o.id) }));
  }, [rawOpportunities, privateAccount?.savedOpportunityIds]);

  const handleNavigate = (
    nextRoute: PageRoute,
    opts?: { memberId?: string; clubId?: string; aiPrompt?: string }
  ) => {
    if (opts?.memberId) setSelectedMemberId(opts.memberId);
    if (opts?.clubId) setSelectedClubId(opts.clubId);
    if (opts?.aiPrompt) setPendingAiPrompt(opts.aiPrompt);
    if (nextRoute === 'admin' && !isAdmin) {
      setRoute('admin-login');
    } else {
      setRoute(nextRoute);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignOut = async () => {
    await signOutUser();
    setRoute('signin');
  };

  const handleSelectInstitution = async (inst: Institution) => {
    setActiveInstitution(inst);
    if (!firebaseUser) return;
    setPrivateAccount((prev) => (prev ? { ...prev, institutionId: inst.id } : prev));
    await Promise.all([
      updateOwnProfile(firebaseUser.uid, { institutionId: inst.id }),
      updatePrivateSettings(firebaseUser.uid, { institutionId: inst.id }),
    ]);
  };

  const handleChangeThemeMode = async (mode: ThemeMode) => {
    setThemeMode(mode);
    if (!firebaseUser) return;
    setPrivateAccount((prev) => (prev ? { ...prev, themeMode: mode } : prev));
    await updatePrivateSettings(firebaseUser.uid, { themeMode: mode });
  };

  const handleToggleAutoDark = async (enabled: boolean) => {
    setAutoDarkAfter8pm(enabled);
    if (!firebaseUser) return;
    setPrivateAccount((prev) => (prev ? { ...prev, autoDarkAfter8pm: enabled } : prev));
    await updatePrivateSettings(firebaseUser.uid, { autoDarkAfter8pm: enabled });
  };

  const handleUpdatePrivateSettings = async (
    updates: Partial<Omit<PrivateAccountSettings, 'uid'>>
  ) => {
    if (!firebaseUser) return;
    setPrivateAccount((prev) => (prev ? { ...prev, ...updates } : prev));
    await updatePrivateSettings(firebaseUser.uid, updates);
  };

  const handleUpdateProfile = async (updates: Partial<UserProfile>) => {
    if (!firebaseUser) return;
    setCurrentUser((prev) => (prev ? { ...prev, ...updates } : prev));
    await updateOwnProfile(firebaseUser.uid, {
      name: updates.name,
      department: updates.department,
      departmentCode: updates.departmentCode,
      program: updates.program,
      admissionYear: updates.admissionYear,
      currentYear: updates.currentYear,
      semester: updates.semester,
      role: updates.role,
      subtitle: updates.subtitle,
      bio: updates.bio,
      skills: updates.skills,
      clubs: updates.clubs,
      projects: updates.projects,
      onboarded: updates.onboarded,
    });
  };

  const handleRequestVerification = async () => {
    if (!currentUser) return;
    await submitVerificationRequest(currentUser);
  };

  const handleToggleConnect = async (memberId: string) => {
    if (!firebaseUser || memberId === firebaseUser.uid) return;
    const existing = connections.find(
      (c) => c.participantUids.includes(firebaseUser.uid) && c.participantUids.includes(memberId)
    );
    await togglePeerConnection(firebaseUser.uid, memberId, existing);
  };

  const handleToggleChecklistTask = async (taskId: string) => {
    if (!firebaseUser) return;
    const target = checklistTasks.find((t) => t.id === taskId);
    if (!target) return;
    const done = !target.done;
    await updateUserTask(firebaseUser.uid, taskId, {
      done,
      badge: done ? 'Done' : 'To do',
      badgeVariant: done ? 'success' : 'info',
    });
  };

  const handleAddChecklistTask = async (label: string) => {
    if (!firebaseUser) return;
    await addUserTask(firebaseUser.uid, label);
  };

  const handleEditChecklistTask = async (taskId: string, label: string) => {
    if (!firebaseUser) return;
    await updateUserTask(firebaseUser.uid, taskId, { label });
  };

  const handleDeleteChecklistTask = async (taskId: string) => {
    if (!firebaseUser) return;
    await deleteUserTask(firebaseUser.uid, taskId);
  };

  const handleToggleJoinClub = async (clubId: string) => {
    if (!firebaseUser || !currentUser) return;
    const club = clubs.find((c) => c.id === clubId);
    if (!club || club.status === 'joined') return;
    await joinClubAtomic(club, firebaseUser.uid, currentUser.name);
  };

  const handleSendClubMessage = async (groupId: string, text: string) => {
    if (!firebaseUser || !currentUser || !selectedClub) return;
    await sendClubGroupMessage(
      selectedClub.id,
      groupId,
      {
        uid: firebaseUser.uid,
        name: currentUser.name,
        meta: `${currentUser.name} • ${currentUser.departmentCode}`,
        avatarUrl: currentUser.avatarUrl,
      },
      text
    );
  };

  const handleCreateClubGroup = async (name: string) => {
    if (!firebaseUser || !currentUser || !selectedClub) return;
    await createClubSubGroup(selectedClub, firebaseUser.uid, currentUser.name, name);
  };

  const handleEditClub = async (updates: {
    name: string;
    category: string;
    description: string;
    icon?: string;
    meta?: string;
  }) => {
    if (!selectedClub) return;
    await updateClubDetails(selectedClub.id, updates);
  };

  const handleSendDirectMessage = async (conversationId: string, text: string) => {
    if (!firebaseUser || !currentUser) return;
    await sendDirectMessage(
      conversationId,
      {
        uid: firebaseUser.uid,
        name: currentUser.name,
        avatarUrl: currentUser.avatarUrl,
      },
      text
    );
  };

  const handleStartNewConversation = async (member: UserProfile): Promise<string> => {
    if (!firebaseUser || !currentUser) return '';
    const existing = conversations.find(
      (c) =>
        !c.isGroup &&
        c.participantUids?.includes(firebaseUser.uid) &&
        c.participantUids?.includes(member.id)
    );
    if (existing) {
      setActiveConvId(existing.id);
      return existing.id;
    }
    const newId = await startDirectConversation(currentUser, member);
    setActiveConvId(newId);
    return newId;
  };

  const handleStartCall = (targetName: string, targetAvatar?: string, initialVideo = false) => {
    setCallState({ targetName, targetAvatar, initialVideo });
    setRoute('call');
  };

  const handleToggleOpportunitySave = async (oppId: string) => {
    if (!firebaseUser || !privateAccount) return;
    const current = privateAccount.savedOpportunityIds;
    const next = current.includes(oppId)
      ? current.filter((id) => id !== oppId)
      : [...current, oppId];
    setPrivateAccount((prev) => (prev ? { ...prev, savedOpportunityIds: next } : prev));
    await updatePrivateSettings(firebaseUser.uid, { savedOpportunityIds: next });
  };

  const handleSaveResource = async (
    res: Omit<ResourceItem, 'id' | 'uploaderUid' | 'uploaderName' | 'status'>,
    opts?: { existingId?: string; publishDirect?: boolean }
  ) => {
    if (!firebaseUser || !currentUser) return;
    await saveResource(firebaseUser.uid, currentUser.name, isAdmin, res, opts);
  };

  const handleSaveCalendarEvent = async (
    ev: Omit<CalendarEvent, 'id' | 'ownerUid'>,
    existingId?: string
  ) => {
    if (!firebaseUser) return;
    await saveCalendarEvent(firebaseUser.uid, isAdmin, ev, existingId);
  };

  const handleMarkNotificationRead = async (id: string) => {
    if (!firebaseUser) return;
    await markNotificationRead(firebaseUser.uid, id);
  };

  const handleMarkAllNotificationsRead = async () => {
    if (!firebaseUser) return;
    const unreadIds = notifications.filter((n) => n.unread).map((n) => n.id);
    await markAllNotificationsRead(firebaseUser.uid, unreadIds);
  };

  // ---- Auth / Loading Gates ----
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface-container-low text-navy-900 font-body">
        <div className="flex flex-col items-center gap-gutter-sm">
          <div className="w-10 h-10 rounded-full border-2 border-light-primary border-t-transparent animate-spin" />
          <span className="font-label text-label-md text-light-on-surface-variant">
            Connecting to Unisphere...
          </span>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    if (route === 'admin-login') {
      return (
        <AdminLoginView
          institutions={INSTITUTIONS}
          signedInEmail={null}
          isAdmin={false}
          signingIn={signingIn}
          authError={authError}
          onSignInWithGoogle={async () => {
            clearAuthError();
            await signInWithGoogle();
          }}
          onSwitchAccount={async () => {
            await signOutUser();
            await signInWithGoogle();
          }}
          onEnterAdminPanel={() => setRoute('admin')}
          onNavigate={handleNavigate}
        />
      );
    }

    return (
      <SignInView
        onContinueWithGoogle={async () => {
          clearAuthError();
          await signInWithGoogle();
        }}
        onAdminSignIn={() => {
          clearAuthError();
          setRoute('admin-login');
        }}
        signingIn={signingIn}
        authError={authError}
      />
    );
  }

  if (!workspaceReady || !currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface-container-low text-navy-900 font-body">
        <div className="flex flex-col items-center gap-gutter-sm">
          <div className="w-10 h-10 rounded-full border-2 border-light-primary border-t-transparent animate-spin" />
          <span className="font-label text-label-md text-light-on-surface-variant">
            Preparing your live campus workspace...
          </span>
        </div>
      </div>
    );
  }

  // ---- Full-Screen Routes ----
  if (route === 'onboarding') {
    return (
      <OnboardingView
        currentUser={currentUser}
        institutions={INSTITUTIONS}
        activeInstitution={activeInstitution}
        onSelectInstitution={(inst) => void handleSelectInstitution(inst)}
        onSaveProfile={(updates) => void handleUpdateProfile(updates)}
        onSubmitVerification={() => void handleRequestVerification()}
        onComplete={() => {
          if (!currentUser.onboarded) {
            void handleUpdateProfile({ onboarded: true });
          }
          handleNavigate('dashboard');
        }}
        onBackToSignIn={() => void handleSignOut()}
      />
    );
  }

  if (route === 'call') {
    return (
      <OneToOneCallView
        targetName={callState.targetName}
        targetAvatar={callState.targetAvatar}
        localUserName={currentUser.name}
        localUserAvatar={currentUser.avatarUrl}
        initialVideo={callState.initialVideo}
        onEndCall={() => handleNavigate('messages')}
      />
    );
  }

  if (route === 'admin-login') {
    return (
      <AdminLoginView
        institutions={INSTITUTIONS}
        signedInEmail={firebaseUser.email || currentUser.name}
        isAdmin={isAdmin}
        signingIn={signingIn}
        authError={authError}
        onSignInWithGoogle={async () => {
          clearAuthError();
          await signInWithGoogle();
        }}
        onSwitchAccount={async () => {
          await signOutUser();
          await signInWithGoogle();
        }}
        onEnterAdminPanel={() => setRoute('admin')}
        onNavigate={handleNavigate}
      />
    );
  }

  if (route === 'admin' && isAdmin) {
    return (
      <AdminPanelView
        adminUid={firebaseUser.uid}
        adminName={currentUser.name}
        adminEmail={firebaseUser.email || ''}
        members={members}
        verifications={verifications}
        resources={resources}
        clubs={clubs}
        onSignOut={() => void handleSignOut()}
        onNavigate={handleNavigate}
      />
    );
  }

  const selectedMember =
    members.find((m) => m.id === selectedMemberId) ??
    members.find((m) => m.id !== currentUser.id) ??
    currentUser;

  const hasPendingVerification = verifications.some(
    (v) => v.studentUid === currentUser.id && v.status === 'pending'
  );

  const unreadMessagesCount = conversations.reduce((sum, c) => sum + c.unread, 0);

  return (
    <>
      <AppShell
        activeRoute={route}
        onNavigate={handleNavigate}
        currentUser={currentUser}
        institutions={INSTITUTIONS}
        activeInstitution={activeInstitution}
        onSelectInstitution={(inst) => void handleSelectInstitution(inst)}
        unreadMessagesCount={unreadMessagesCount}
        notifications={notifications}
        onMarkNotificationRead={(id) => void handleMarkNotificationRead(id)}
        onMarkAllNotificationsRead={() => void handleMarkAllNotificationsRead()}
        members={members}
        subjects={subjects}
        resources={resources}
        clubs={clubs}
        opportunities={opportunities}
        onSignOut={() => void handleSignOut()}
      >
        {route === 'dashboard' && (
          <DashboardView
            currentUser={currentUser}
            activeInstitution={activeInstitution}
            isAdmin={isAdmin}
            timetableSlots={timetableSlots}
            assignments={assignments}
            announcements={announcements}
            events={calendarEvents}
            members={members}
            onNavigate={handleNavigate}
            onToggleConnect={(id) => void handleToggleConnect(id)}
            onOpenUploadModal={() => {
              setEditingResource(null);
              setUploadModalOpen(true);
            }}
            onOpenAddEventModal={() => {
              setEditingEvent(null);
              setAddEventModalOpen(true);
            }}
            onSaveTimetableSlot={async (input, existingId) =>
              saveTimetableSlot(firebaseUser.uid, input, existingId)
            }
            onDeleteTimetableSlot={deleteTimetableSlot}
            onSaveAssignment={async (input, existingId) =>
              saveAssignment(firebaseUser.uid, input, existingId)
            }
            onDeleteAssignment={deleteAssignment}
            onSaveAnnouncement={async (input, existingId) =>
              saveAnnouncement(firebaseUser.uid, currentUser.name, input, existingId)
            }
            onDeleteAnnouncement={deleteAnnouncement}
          />
        )}

        {route === 'academics' && (
          <AcademicsView
            subjects={subjects}
            tasks={checklistTasks}
            isAdmin={isAdmin}
            onToggleTask={(id) => void handleToggleChecklistTask(id)}
            onAddTask={(label) => void handleAddChecklistTask(label)}
            onEditTask={(id, label) => void handleEditChecklistTask(id, label)}
            onDeleteTask={(id) => void handleDeleteChecklistTask(id)}
            onSaveSubject={async (input, existingId) =>
              saveSubject(firebaseUser.uid, input, existingId)
            }
            onDeleteSubject={deleteSubject}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'task' && <TaskProgressView onNavigate={handleNavigate} />}

        {route === 'calendar' && (
          <CalendarView
            events={calendarEvents}
            currentUid={firebaseUser.uid}
            isAdmin={isAdmin}
            onOpenAddEventModal={() => {
              setEditingEvent(null);
              setAddEventModalOpen(true);
            }}
            onEditEvent={(ev) => {
              setEditingEvent(ev);
              setAddEventModalOpen(true);
            }}
            onDeleteEvent={(id) => void deleteCalendarEvent(id)}
          />
        )}

        {route === 'network' && (
          <CampusNetworkView
            currentUid={firebaseUser.uid}
            members={members}
            onToggleConnect={(id) => void handleToggleConnect(id)}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'member-profile' && (
          <MemberProfileView
            member={selectedMember}
            isOwnProfile={selectedMember.id === currentUser.id}
            onBack={() => handleNavigate('network')}
            onToggleConnect={(id) => void handleToggleConnect(id)}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'profile' && (
          <MyProfileView
            currentUser={currentUser}
            activeInstitution={activeInstitution}
            resources={resources}
            hasPendingVerification={hasPendingVerification}
            onUpdateProfile={(updates) => void handleUpdateProfile(updates)}
            onRequestVerification={() => void handleRequestVerification()}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'messages' && (
          <MessagesView
            currentUid={firebaseUser.uid}
            conversations={conversations}
            activeConvId={resolvedConvId}
            onSelectConversation={setActiveConvId}
            messages={directMessages}
            members={members}
            onSendMessage={(convId, text) => void handleSendDirectMessage(convId, text)}
            onStartNewConversation={handleStartNewConversation}
            onStartCall={handleStartCall}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'clubs' && (
          <ClubsView
            clubs={clubs}
            onToggleJoinClub={(id) => void handleToggleJoinClub(id)}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'club-detail' && selectedClub && (
          <ClubDetailView
            club={selectedClub}
            currentUid={firebaseUser.uid}
            isAdmin={isAdmin}
            subGroups={clubSubGroups}
            activeGroupId={activeClubGroupId}
            onSelectGroup={setActiveClubGroupId}
            messages={clubMessages}
            onJoinClub={(id) => void handleToggleJoinClub(id)}
            onEditClub={handleEditClub}
            onSendClubMessage={(groupId, text) => void handleSendClubMessage(groupId, text)}
            onCreateGroup={(name) => void handleCreateClubGroup(name)}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'resources' && (
          <ResourcesView
            resources={resources}
            currentUid={firebaseUser.uid}
            isAdmin={isAdmin}
            onOpenUploadModal={() => {
              setEditingResource(null);
              setUploadModalOpen(true);
            }}
            onEditResource={(res) => {
              setEditingResource(res);
              setUploadModalOpen(true);
            }}
            onDeleteResource={(id) => void deleteResource(id)}
          />
        )}

        {route === 'opportunities' && (
          <OpportunitiesView
            opportunities={opportunities}
            currentUid={firebaseUser.uid}
            isAdmin={isAdmin}
            onToggleSave={(id) => void handleToggleOpportunitySave(id)}
            onSaveOpportunity={async (input, existingId) =>
              saveOpportunity(firebaseUser.uid, currentUser.name, input, existingId)
            }
            onDeleteOpportunity={deleteOpportunity}
          />
        )}

        {route === 'ai' && (
          <UnisphereAIView
            initialPrompt={pendingAiPrompt}
            onConsumeInitialPrompt={() => setPendingAiPrompt(null)}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'notifications' && (
          <NotificationsView
            notifications={notifications}
            onMarkRead={(id) => void handleMarkNotificationRead(id)}
            onMarkAllRead={() => void handleMarkAllNotificationsRead()}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'settings' && (
          <SettingsView
            currentUser={currentUser}
            privateAccount={privateAccount}
            isAdmin={isAdmin}
            institutions={INSTITUTIONS}
            activeInstitution={activeInstitution}
            themeMode={themeMode}
            autoDarkAfter8pm={autoDarkAfter8pm}
            onChangeThemeMode={(m) => void handleChangeThemeMode(m)}
            onToggleAutoDark={(e) => void handleToggleAutoDark(e)}
            onUpdatePrivateSettings={(u) => void handleUpdatePrivateSettings(u)}
            onSelectInstitution={(inst) => void handleSelectInstitution(inst)}
            onSignOut={() => void handleSignOut()}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'states' && (
          <WorkflowStatesView
            onNavigate={handleNavigate}
            onOpenUploadModal={() => {
              setEditingResource(null);
              setUploadModalOpen(true);
            }}
          />
        )}
      </AppShell>

      <UploadResourceModal
        isOpen={uploadModalOpen}
        currentUserName={currentUser.name}
        isAdmin={isAdmin}
        initialResource={editingResource}
        onClose={() => {
          setUploadModalOpen(false);
          setEditingResource(null);
        }}
        onSaveResource={(res, opts) => void handleSaveResource(res, opts)}
      />

      <AddCalendarEventModal
        isOpen={addEventModalOpen}
        isAdmin={isAdmin}
        initialEvent={editingEvent}
        onClose={() => {
          setAddEventModalOpen(false);
          setEditingEvent(null);
        }}
        onSaveEvent={(ev, existingId) => void handleSaveCalendarEvent(ev, existingId)}
      />
    </>
  );
}
