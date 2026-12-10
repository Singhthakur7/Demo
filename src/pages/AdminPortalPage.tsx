import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Lock,
  Plus,
  Edit3,
  Trash2,
  ExternalLink,
  Check,
  X,
  Upload,
  Image as ImageIcon,
  MessageSquare,
  Settings,
  FileText,
  Flame,
  LogOut,
  RefreshCw,
  Copy,
  Eye,
} from 'lucide-react';
import { ADMIN_PASSWORD } from '../config/firebase';
import {
  type Memorial,
  type SiteSettings,
  type PosterTheme,
  POSTER_HEADER_PRESETS,
} from '../types/memorial';
import {
  saveMemorial,
  deleteMemorial,
  generateSlug,
  generateInviteCode,
  addGalleryPhoto,
  removeGalleryPhoto,
  updateTributeStatus,
  deleteTribute,
  adjustMemorialCandleCount,
  saveSiteSettings,
} from '../services/memorialService';
import { MemorialPosterGenerator } from '../components/MemorialPosterGenerator';
import {
  calculateAge,
  fileToDataUrl,
  formatReadableDate,
  buildMemorialShareUrl,
} from '../utils/formatters';

interface AdminPortalPageProps {
  memorials: Memorial[];
  settings: SiteSettings;
}

const ADMIN_AUTH_SESSION_KEY = 'er_admin_authenticated_v1';

function createEmptyMemorial(defaultPosterHeader: string): Memorial {
  return {
    id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    slug: '',
    fullName: '',
    photoUrl: '',
    birthDate: '',
    passingDate: new Date().toISOString().slice(0, 10),
    age: '',
    place: '',
    parishOrCommunity: '',
    biography: '',
    familyMembers: '',
    funeralDate: '',
    funeralTime: '',
    funeralVenue: '',
    funeralMapLink: '',
    prayerMeetDate: '',
    prayerMeetTime: '',
    prayerMeetVenue: '',
    isPrivate: false,
    inviteCode: generateInviteCode(),
    posterHeaderTitle: defaultPosterHeader || 'In Loving Memory Of',
    posterTheme: 'classic-ivory',
    candleCount: 0,
    candles: {},
    tributes: {},
    photos: {},
    isFeatured: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export const AdminPortalPage: React.FC<AdminPortalPageProps> = ({
  memorials,
  settings,
}) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(ADMIN_AUTH_SESSION_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState(false);

  const [activeSection, setActiveSection] = useState<
    'obituaries' | 'editor' | 'albums' | 'moderation' | 'settings'
  >('obituaries');

  // Obituary Form State
  const [editingMemorial, setEditingMemorial] = useState<Memorial>(() =>
    createEmptyMemorial(settings.defaultPosterHeader)
  );
  const [isExistingEdit, setIsExistingEdit] = useState(false);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [isSavingMemorial, setIsSavingMemorial] = useState(false);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Photo Album Manager State
  const [selectedAlbumMemorialId, setSelectedAlbumMemorialId] = useState<string>('');
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [newPhotoCaption, setNewPhotoCaption] = useState('');
  const [newPhotoAlbumName, setNewPhotoAlbumName] = useState('Cherished Memories');
  const [isAddingPhoto, setIsAddingPhoto] = useState(false);

  // Tributes & Candles Moderation State
  const [tributeFilter, setTributeFilter] = useState<'all' | 'pending' | 'approved'>('all');
  const [candleEditValues, setCandleEditValues] = useState<Record<string, string>>({});

  // Site Settings Form State
  const [settingsForm, setSettingsForm] = useState<SiteSettings>(settings);
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  useEffect(() => {
    if (!selectedAlbumMemorialId && memorials.length > 0) {
      setSelectedAlbumMemorialId(memorials[0].id);
    }
  }, [memorials, selectedAlbumMemorialId]);

  const showToast = (msg: string) => {
    setStatusToast(msg);
    setTimeout(() => setStatusToast(null), 3500);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === ADMIN_PASSWORD) {
      setIsAuthenticated(true);
      setLoginError(false);
      try {
        sessionStorage.setItem(ADMIN_AUTH_SESSION_KEY, 'true');
      } catch {
        // ignore
      }
    } else {
      setLoginError(true);
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setPasswordInput('');
    try {
      sessionStorage.removeItem(ADMIN_AUTH_SESSION_KEY);
    } catch {
      // ignore
    }
  };

  // Start Creating New Obituary
  const handleStartNewObituary = () => {
    setEditingMemorial(createEmptyMemorial(settings.defaultPosterHeader));
    setIsExistingEdit(false);
    setSlugManuallyEdited(false);
    setActiveSection('editor');
  };

  // Start Editing Existing Obituary
  const handleEditObituary = (mem: Memorial) => {
    setEditingMemorial({
      ...mem,
      inviteCode: mem.inviteCode || generateInviteCode(),
      posterHeaderTitle:
        mem.posterHeaderTitle || settings.defaultPosterHeader || 'In Loving Memory Of',
      posterTheme: mem.posterTheme || 'classic-ivory',
    });
    setIsExistingEdit(true);
    setSlugManuallyEdited(true);
    setActiveSection('editor');
  };

  const handleNameOrPlaceChange = (field: 'fullName' | 'place', value: string) => {
    setEditingMemorial((prev) => {
      const updated = { ...prev, [field]: value };
      if (!slugManuallyEdited) {
        updated.slug = generateSlug(
          field === 'fullName' ? value : prev.fullName,
          field === 'place' ? value : prev.place
        );
      }
      return updated;
    });
  };

  const handleDateChange = (field: 'birthDate' | 'passingDate', value: string) => {
    setEditingMemorial((prev) => {
      const updated = { ...prev, [field]: value };
      const computedAge = calculateAge(
        field === 'birthDate' ? value : prev.birthDate,
        field === 'passingDate' ? value : prev.passingDate
      );
      if (computedAge) {
        updated.age = computedAge;
      }
      return updated;
    });
  };

  const handlePortraitUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      setEditingMemorial((prev) => ({ ...prev, photoUrl: dataUrl }));
    } catch {
      // ignore
    }
  };

  const handleSaveObituaryForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMemorial.fullName.trim() || isSavingMemorial) return;

    setIsSavingMemorial(true);
    try {
      const finalSlug =
        editingMemorial.slug.trim() ||
        generateSlug(editingMemorial.fullName, editingMemorial.place);
      const toSave: Memorial = {
        ...editingMemorial,
        slug: finalSlug,
        inviteCode: editingMemorial.inviteCode || generateInviteCode(),
      };
      await saveMemorial(toSave);
      setEditingMemorial(toSave);
      setIsExistingEdit(true);
      showToast(
        isExistingEdit
          ? `Updated memorial for ${toSave.fullName}`
          : `Published memorial for ${toSave.fullName}`
      );
      setActiveSection('obituaries');
    } finally {
      setIsSavingMemorial(false);
    }
  };

  const handleConfirmDeleteMemorial = async (id: string) => {
    await deleteMemorial(id);
    setDeleteConfirmId(null);
    showToast('Obituary deleted from database.');
  };

  // Photo Album Upload Handlers
  const selectedAlbumMemorial = memorials.find(
    (m) => m.id === selectedAlbumMemorialId
  );

  const handleGalleryFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      setNewPhotoUrl(dataUrl);
    } catch {
      // ignore
    }
  };

  const handleAddPhotoToMemorial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAlbumMemorial || !newPhotoUrl.trim() || isAddingPhoto) return;
    setIsAddingPhoto(true);
    try {
      await addGalleryPhoto(selectedAlbumMemorial.id, {
        url: newPhotoUrl.trim(),
        caption: newPhotoCaption,
        albumName: newPhotoAlbumName,
      });
      setNewPhotoUrl('');
      setNewPhotoCaption('');
      showToast('Photograph added to memorial gallery.');
    } finally {
      setIsAddingPhoto(false);
    }
  };

  const handleSaveSiteSettingsForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    try {
      await saveSiteSettings(settingsForm);
      showToast('Portal A-to-Z Site Settings saved live.');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleLogoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      setSettingsForm((prev) => ({ ...prev, logoUrl: dataUrl }));
    } catch {
      // ignore
    }
  };

  // Collect all tributes across all memorials for moderation
  const allTributesList = memorials
    .flatMap((m) =>
      Object.values(m.tributes || {}).map((t) => ({
        ...t,
        memorialId: m.id,
        memorialName: m.fullName,
        memorialSlug: m.slug,
      }))
    )
    .filter((t) => {
      if (tributeFilter === 'pending') return t.status === 'pending';
      if (tributeFilter === 'approved') return t.status === 'approved';
      return true;
    })
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  // ADMIN LOGIN SCREEN
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#FBF9F5] flex items-center justify-center p-4">
        <div className="bg-white border border-[#E5DEC9] rounded-2xl max-w-md w-full p-8 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-[#F6F2EA] border border-[#D8C39A] flex items-center justify-center text-[#8C6D32] mb-5">
            <Lock className="w-5 h-5" />
          </div>
          <div className="text-xs uppercase tracking-widest text-[#8C6D32] font-semibold">
            Restricted Management Console
          </div>
          <h1 className="text-2xl font-bold text-[#1C1917] font-serif-editorial mt-1">
            {settings.portalName} — Admin Portal
          </h1>
          <p className="text-xs text-[#57534E] mt-2 leading-relaxed">
            Enter your administrator credentials to manage obituaries, memorial posters,
            photo albums, tributes, and portal settings.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#44403C] mb-1.5">
                Administrator Password
              </label>
              <input
                type="password"
                required
                value={passwordInput}
                onChange={(e) => {
                  setPasswordInput(e.target.value);
                  setLoginError(false);
                }}
                placeholder="Enter admin password..."
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#8C6D32]"
              />
            </div>

            {loginError && (
              <p className="text-xs text-[#B91C1C]">
                Invalid administrator password. Check VITE_ADMIN_PASSWORD in your
                configuration (default: admin123).
              </p>
            )}

            <button
              type="submit"
              className="w-full py-2.5 bg-[#1C1917] text-[#FBF9F5] text-xs font-medium rounded-lg hover:bg-[#332E2A] transition-colors cursor-pointer"
            >
              Sign In to Admin Portal
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F2EA] text-[#1C1917] flex flex-col">
      {/* Top Admin Header */}
      <header className="bg-[#1C1917] text-[#FBF9F5] border-b border-[#332E2A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-lg font-bold font-serif-editorial tracking-tight">
              {settings.portalName} — A-to-Z Admin Portal
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 text-[#FBF9F5] text-xs font-medium rounded-lg hover:bg-white/20 transition-colors whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              View Public Portal
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#8C6D32] text-white text-xs font-medium rounded-lg hover:bg-[#745926] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="bg-white border-b border-[#E5DEC9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4 overflow-x-auto py-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveSection('obituaries')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeSection === 'obituaries'
                  ? 'bg-[#1C1917] text-[#FBF9F5]'
                  : 'text-[#57534E] hover:bg-[#F6F2EA] hover:text-[#1C1917]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              All Obituaries ({memorials.length})
            </button>

            <button
              type="button"
              onClick={handleStartNewObituary}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeSection === 'editor'
                  ? 'bg-[#8C6D32] text-white'
                  : 'text-[#8C6D32] bg-[#FBF8F1] border border-[#D8C39A] hover:bg-[#F3ECE0]'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              {isExistingEdit && activeSection === 'editor'
                ? 'Editing Obituary & Poster'
                : 'Create New Obituary'}
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('albums')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeSection === 'albums'
                  ? 'bg-[#1C1917] text-[#FBF9F5]'
                  : 'text-[#57534E] hover:bg-[#F6F2EA] hover:text-[#1C1917]'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              Photo Album Manager
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('moderation')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeSection === 'moderation'
                  ? 'bg-[#1C1917] text-[#FBF9F5]'
                  : 'text-[#57534E] hover:bg-[#F6F2EA] hover:text-[#1C1917]'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Tributes & Candles Moderation
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('settings')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeSection === 'settings'
                  ? 'bg-[#1C1917] text-[#FBF9F5]'
                  : 'text-[#57534E] hover:bg-[#F6F2EA] hover:text-[#1C1917]'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              A-to-Z Site Settings
            </button>
          </div>
        </div>
      </div>

      {/* Toast Feedback Banner */}
      {statusToast && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-4 w-full">
          <div className="bg-[#15803D] text-white text-xs font-medium px-4 py-2.5 rounded-lg flex items-center justify-between shadow-xs">
            <span className="flex items-center gap-2">
              <Check className="w-4 h-4" />
              {statusToast}
            </span>
            <button
              type="button"
              onClick={() => setStatusToast(null)}
              className="text-white/80 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex-1 w-full">
        {/* SECTION 1: ALL OBITUARIES LIST */}
        {activeSection === 'obituaries' && (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h1 className="text-2xl font-bold text-[#1C1917] font-serif-editorial">
                  Published Obituaries & Online Memorials
                </h1>
                <p className="text-xs text-[#57534E] mt-0.5">
                  Create, edit, download posters, copy private invite links, or remove
                  memorials
                </p>
              </div>
              <button
                type="button"
                onClick={handleStartNewObituary}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1C1917] text-[#FBF9F5] text-xs font-medium rounded-lg hover:bg-[#332E2A] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                Create New Obituary
              </button>
            </div>

            {memorials.length === 0 ? (
              <div className="bg-white border border-[#E5DEC9] rounded-xl p-12 text-center max-w-xl mx-auto my-6">
                <h2 className="text-xl font-semibold text-[#1C1917] font-serif-editorial">
                  No Obituaries in Database Yet
                </h2>
                <p className="text-xs text-[#57534E] mt-2 leading-relaxed">
                  Click “Create New Obituary” to publish your first memorial page and
                  automatically generate its downloadable “In Loving Memory” poster.
                </p>
                <button
                  type="button"
                  onClick={handleStartNewObituary}
                  className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 bg-[#8C6D32] text-white text-xs font-medium rounded-lg hover:bg-[#745926] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Create First Obituary
                </button>
              </div>
            ) : (
              <div className="bg-white border border-[#E5DEC9] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E5DEC9] bg-[#FBF9F5] text-[11px] uppercase tracking-wider text-[#78716C]">
                        <th className="py-3.5 px-4 font-semibold">Person & Place</th>
                        <th className="py-3.5 px-4 font-semibold">URL Slug & Access</th>
                        <th className="py-3.5 px-4 font-semibold">Funeral Schedule</th>
                        <th className="py-3.5 px-4 font-semibold">Engagement</th>
                        <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F2ECE1] text-xs">
                      {memorials.map((mem) => {
                        const tributeCount = Object.keys(mem.tributes || {}).length;
                        const photoCount = Object.keys(mem.photos || {}).length;
                        const shareLink = buildMemorialShareUrl(
                          mem.slug,
                          mem.inviteCode,
                          mem.isPrivate
                        );

                        return (
                          <tr key={mem.id} className="hover:bg-[#FBF9F5]/60">
                            <td className="py-4 px-4">
                              <div className="flex items-center gap-3">
                                <div className="w-11 h-11 rounded-full overflow-hidden border border-[#D8C39A] bg-[#F4EFE4] shrink-0 flex items-center justify-center">
                                  {mem.photoUrl ? (
                                    <img
                                      src={mem.photoUrl}
                                      alt={mem.fullName}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <span className="font-serif-editorial font-semibold text-sm text-[#8C6D32]">
                                      {mem.fullName.charAt(0)}
                                    </span>
                                  )}
                                </div>
                                <div>
                                  <div className="font-semibold text-sm text-[#1C1917] font-serif-editorial">
                                    {mem.fullName}
                                  </div>
                                  <div className="text-[#78716C] tabular-nums">
                                    {formatReadableDate(mem.passingDate)}
                                    {mem.age ? ` · Age ${mem.age}` : ''}
                                    {mem.place ? ` · ${mem.place}` : ''}
                                  </div>
                                </div>
                              </div>
                            </td>

                            <td className="py-4 px-4">
                              <div className="font-mono text-[11px] text-[#44403C]">
                                /memorial/{mem.slug}
                              </div>
                              <div className="mt-1 flex items-center gap-2 text-[11px]">
                                {mem.isPrivate ? (
                                  <span className="text-[#8C6D32] font-medium">
                                    Private (Invite Code: {mem.inviteCode})
                                  </span>
                                ) : (
                                  <span className="text-[#15803D]">Public</span>
                                )}
                                {mem.isFeatured && (
                                  <>
                                    <span>·</span>
                                    <span className="text-[#8C6D32] font-medium">
                                      Featured
                                    </span>
                                  </>
                                )}
                              </div>
                            </td>

                            <td className="py-4 px-4 text-[#44403C]">
                              {mem.funeralDate ? (
                                <div>
                                  <div className="font-medium text-[#1C1917]">
                                    {formatReadableDate(mem.funeralDate)}
                                    {mem.funeralTime ? ` at ${mem.funeralTime}` : ''}
                                  </div>
                                  {mem.funeralVenue && (
                                    <div className="text-[#78716C] truncate max-w-[200px]">
                                      {mem.funeralVenue}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <span className="text-[#78716C]">Not specified</span>
                              )}
                            </td>

                            <td className="py-4 px-4 tabular-nums text-[#44403C]">
                              <div>{mem.candleCount || 0} Candles</div>
                              <div className="text-[#78716C]">
                                {tributeCount} Tributes · {photoCount} Photos
                              </div>
                            </td>

                            <td className="py-4 px-4 text-right">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <Link
                                  to={
                                    mem.isPrivate
                                      ? `/memorial/${mem.slug}?invite=${mem.inviteCode}`
                                      : `/memorial/${mem.slug}`
                                  }
                                  target="_blank"
                                  className="p-2 rounded-lg border border-[#D6CEBE] bg-white text-[#1C1917] hover:bg-[#F6F2EA] transition-colors"
                                  title="View Memorial Page"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </Link>

                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(shareLink);
                                    showToast('Copied direct memorial link.');
                                  }}
                                  className="p-2 rounded-lg border border-[#D6CEBE] bg-white text-[#1C1917] hover:bg-[#F6F2EA] transition-colors cursor-pointer"
                                  title="Copy Share / Invite Link"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleEditObituary(mem)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1C1917] text-[#FBF9F5] hover:bg-[#332E2A] transition-colors cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  Edit & Poster
                                </button>

                                {deleteConfirmId === mem.id ? (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleConfirmDeleteMemorial(mem.id)}
                                      className="px-2 py-1.5 rounded-lg bg-[#B91C1C] text-white text-[11px] font-medium cursor-pointer"
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeleteConfirmId(null)}
                                      className="px-2 py-1.5 rounded-lg bg-[#E5DEC9] text-[#1C1917] text-[11px] cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setDeleteConfirmId(mem.id)}
                                    className="p-2 rounded-lg border border-[#D6CEBE] bg-white text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                                    title="Delete Obituary"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SECTION 2: CREATE / EDIT OBITUARY + LIVE POSTER PREVIEW */}
        {activeSection === 'editor' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
            {/* Form Column (7 cols) */}
            <form
              onSubmit={handleSaveObituaryForm}
              className="xl:col-span-7 bg-white border border-[#E5DEC9] rounded-xl p-6 sm:p-8 space-y-6"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#E5DEC9]">
                <div>
                  <h2 className="text-2xl font-bold text-[#1C1917] font-serif-editorial">
                    {isExistingEdit
                      ? `Edit Obituary: ${editingMemorial.fullName}`
                      : 'Create New Obituary & Online Memorial'}
                  </h2>
                  <p className="text-xs text-[#78716C] mt-0.5">
                    As you type or upload a photo, the “In Loving Memory” poster preview
                    updates automatically
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection('obituaries')}
                  className="text-xs text-[#78716C] hover:text-[#1C1917] cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              {/* Portrait Photo Upload (Base64 / URL) */}
              <div className="p-4 bg-[#FBF9F5] border border-[#E5DEC9] rounded-xl flex flex-col sm:flex-row items-center gap-5">
                <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-[#B89758] bg-[#F4EFE4] shrink-0 flex items-center justify-center">
                  {editingMemorial.photoUrl ? (
                    <img
                      src={editingMemorial.photoUrl}
                      alt="Portrait Preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="w-8 h-8 text-[#C7BFA8]" />
                  )}
                </div>
                <div className="flex-1 w-full space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1C1917] text-[#FBF9F5] text-xs font-medium rounded-lg hover:bg-[#332E2A] transition-colors cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      Upload Portrait Photo
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePortraitUpload}
                        className="hidden"
                      />
                    </label>
                    {editingMemorial.photoUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingMemorial((prev) => ({ ...prev, photoUrl: '' }))
                        }
                        className="px-3 py-2 text-xs text-[#B91C1C] hover:underline cursor-pointer"
                      >
                        Remove Photo
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={editingMemorial.photoUrl}
                    onChange={(e) =>
                      setEditingMemorial((prev) => ({
                        ...prev,
                        photoUrl: e.target.value,
                      }))
                    }
                    placeholder="Or paste direct image URL / Base64 data URI..."
                    className="w-full px-3 py-2 text-xs bg-white border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#8C6D32]"
                  />
                </div>
              </div>

              {/* Identity & URL Slug */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#44403C] mb-1">
                    Full Name of the Deceased *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingMemorial.fullName}
                    onChange={(e) => handleNameOrPlaceChange('fullName', e.target.value)}
                    placeholder="e.g., Thomas Mathew (Kunjumon)"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#8C6D32]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">
                    City / District / Hometown *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingMemorial.place}
                    onChange={(e) => handleNameOrPlaceChange('place', e.target.value)}
                    placeholder="e.g., Kochi, Ernakulam"
                    className="w-full px-3.5 py-2 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#8C6D32]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">
                    Parish / House Name / Community
                  </label>
                  <input
                    type="text"
                    value={editingMemorial.parishOrCommunity}
                    onChange={(e) =>
                      setEditingMemorial((prev) => ({
                        ...prev,
                        parishOrCommunity: e.target.value,
                      }))
                    }
                    placeholder="e.g., St. Mary's Cathedral Parish"
                    className="w-full px-3.5 py-2 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#8C6D32]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#44403C] mb-1">
                    Unique Shareable URL Slug (`/memorial/:slug`)
                  </label>
                  <div className="flex items-center">
                    <span className="px-3 py-2 text-xs bg-[#EAE3D2] border border-r-0 border-[#D6CEBE] rounded-l-lg text-[#57534E] font-mono">
                      /memorial/
                    </span>
                    <input
                      type="text"
                      value={editingMemorial.slug}
                      onChange={(e) => {
                        setSlugManuallyEdited(true);
                        setEditingMemorial((prev) => ({
                          ...prev,
                          slug: generateSlug(e.target.value),
                        }));
                      }}
                      placeholder="thomas-mathew-kochi"
                      className="flex-1 px-3 py-2 text-xs font-mono bg-[#FBF9F5] border border-[#D6CEBE] rounded-r-lg text-[#1C1917] focus:outline-none focus:border-[#8C6D32]"
                    />
                  </div>
                </div>
              </div>

              {/* Lifespan Dates & Age */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">
                    Birth Date
                  </label>
                  <input
                    type="date"
                    value={editingMemorial.birthDate}
                    onChange={(e) => handleDateChange('birthDate', e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#8C6D32]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">
                    Passing Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={editingMemorial.passingDate}
                    onChange={(e) => handleDateChange('passingDate', e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#8C6D32]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">
                    Age (Years)
                  </label>
                  <input
                    type="text"
                    value={editingMemorial.age}
                    onChange={(e) =>
                      setEditingMemorial((prev) => ({ ...prev, age: e.target.value }))
                    }
                    placeholder="e.g., 78"
                    className="w-full px-3 py-2 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#8C6D32]"
                  />
                </div>
              </div>

              {/* Structured Funeral Service & Prayer Meet Details */}
              <div className="pt-4 border-t border-[#E5DEC9] space-y-4">
                <h3 className="text-base font-semibold text-[#1C1917] font-serif-editorial">
                  Funeral Service & Prayer Meet Schedule
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Funeral Date
                    </label>
                    <input
                      type="date"
                      value={editingMemorial.funeralDate}
                      onChange={(e) =>
                        setEditingMemorial((prev) => ({
                          ...prev,
                          funeralDate: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#8C6D32]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Funeral Time
                    </label>
                    <input
                      type="text"
                      value={editingMemorial.funeralTime}
                      onChange={(e) =>
                        setEditingMemorial((prev) => ({
                          ...prev,
                          funeralTime: e.target.value,
                        }))
                      }
                      placeholder="e.g., 10:30 AM"
                      className="w-full px-3 py-2 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#8C6D32]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Church / Residence / Funeral Venue Address
                    </label>
                    <input
                      type="text"
                      value={editingMemorial.funeralVenue}
                      onChange={(e) =>
                        setEditingMemorial((prev) => ({
                          ...prev,
                          funeralVenue: e.target.value,
                        }))
                      }
                      placeholder="e.g., St. George Forane Church, Edappally, Kochi"
                      className="w-full px-3 py-2 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#8C6D32]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Google Maps Link (Optional)
                    </label>
                    <input
                      type="url"
                      value={editingMemorial.funeralMapLink}
                      onChange={(e) =>
                        setEditingMemorial((prev) => ({
                          ...prev,
                          funeralMapLink: e.target.value,
                        }))
                      }
                      placeholder="https://maps.google.com/?q=..."
                      className="w-full px-3 py-2 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#8C6D32]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Prayer Meet Date (Optional)
                    </label>
                    <input
                      type="date"
                      value={editingMemorial.prayerMeetDate}
                      onChange={(e) =>
                        setEditingMemorial((prev) => ({
                          ...prev,
                          prayerMeetDate: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#8C6D32]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Prayer Meet Time & Location (Optional)
                    </label>
                    <input
                      type="text"
                      value={editingMemorial.prayerMeetVenue}
                      onChange={(e) =>
                        setEditingMemorial((prev) => ({
                          ...prev,
                          prayerMeetVenue: e.target.value,
                        }))
                      }
                      placeholder="e.g., 5:00 PM at Family Residence"
                      className="w-full px-3 py-2 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#8C6D32]"
                    />
                  </div>
                </div>
              </div>

              {/* Biography & Family Members */}
              <div className="pt-4 border-t border-[#E5DEC9] space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">
                    Biography & Life Tribute
                  </label>
                  <textarea
                    rows={4}
                    value={editingMemorial.biography}
                    onChange={(e) =>
                      setEditingMemorial((prev) => ({
                        ...prev,
                        biography: e.target.value,
                      }))
                    }
                    placeholder="Write a respectful biography, career highlights, and cherished qualities..."
                    className="w-full px-3.5 py-2.5 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#8C6D32]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">
                    Bereaved Family Members & Relatives
                  </label>
                  <textarea
                    rows={3}
                    value={editingMemorial.familyMembers}
                    onChange={(e) =>
                      setEditingMemorial((prev) => ({
                        ...prev,
                        familyMembers: e.target.value,
                      }))
                    }
                    placeholder="e.g., Wife: Mariamma Thomas&#10;Children: Dr. Arun Thomas (USA), Anitha Varghese (Kottayam)..."
                    className="w-full px-3.5 py-2.5 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#8C6D32]"
                  />
                </div>
              </div>

              {/* Privacy (Public vs Private Invitation-Only) & Featured Toggle */}
              <div className="pt-4 border-t border-[#E5DEC9] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-[#FBF9F5] border border-[#E5DEC9] rounded-xl">
                  <div>
                    <div className="text-xs font-semibold text-[#1C1917]">
                      Memorial Visibility Mode
                    </div>
                    <div className="text-[11px] text-[#78716C] mt-0.5">
                      Choose between Public listing or Private (Invitation-Only with access
                      code)
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-1 p-1 bg-[#EAE3D2] rounded-lg">
                    <button
                      type="button"
                      onClick={() =>
                        setEditingMemorial((prev) => ({ ...prev, isPrivate: false }))
                      }
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        !editingMemorial.isPrivate
                          ? 'bg-white text-[#1C1917] shadow-2xs'
                          : 'text-[#57534E]'
                      }`}
                    >
                      Public
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingMemorial((prev) => ({
                          ...prev,
                          isPrivate: true,
                          inviteCode: prev.inviteCode || generateInviteCode(),
                        }))
                      }
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        editingMemorial.isPrivate
                          ? 'bg-[#8C6D32] text-white shadow-2xs'
                          : 'text-[#57534E]'
                      }`}
                    >
                      Private (Invitation-Only)
                    </button>
                  </div>
                </div>

                {editingMemorial.isPrivate && (
                  <div className="p-4 bg-[#F6F2EA] border border-[#D8C39A] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-[#1C1917]">
                        Private Invitation Access Code
                      </div>
                      <div className="text-[11px] text-[#57534E]">
                        Visitors can enter this code or open{' '}
                        <code className="font-mono">
                          /memorial/{editingMemorial.slug || 'slug'}?invite=
                          {editingMemorial.inviteCode}
                        </code>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editingMemorial.inviteCode}
                        onChange={(e) =>
                          setEditingMemorial((prev) => ({
                            ...prev,
                            inviteCode: e.target.value.toUpperCase(),
                          }))
                        }
                        className="w-28 px-3 py-1.5 text-xs font-mono uppercase text-center bg-white border border-[#D6CEBE] rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEditingMemorial((prev) => ({
                            ...prev,
                            inviteCode: generateInviteCode(),
                          }))
                        }
                        className="p-2 bg-white border border-[#D6CEBE] rounded-lg hover:bg-[#FBF9F5] cursor-pointer"
                        title="Generate new code"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-[#8C6D32]" />
                      </button>
                    </div>
                  </div>
                )}

                <label className="flex items-center gap-2.5 text-xs text-[#1C1917] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingMemorial.isFeatured)}
                    onChange={(e) =>
                      setEditingMemorial((prev) => ({
                        ...prev,
                        isFeatured: e.target.checked,
                      }))
                    }
                    className="rounded border-[#D6CEBE]"
                  />
                  <span>
                    Highlight in “Featured Memorial Announcements” on the public homepage
                  </span>
                </label>
              </div>

              <div className="pt-4 border-t border-[#E5DEC9] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setActiveSection('obituaries')}
                  className="px-4 py-2.5 text-xs font-medium text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingMemorial}
                  className="px-6 py-2.5 bg-[#1C1917] text-[#FBF9F5] text-xs font-medium rounded-lg hover:bg-[#332E2A] transition-colors cursor-pointer"
                >
                  {isSavingMemorial
                    ? 'Saving to Database...'
                    : isExistingEdit
                    ? 'Save Changes & Update Memorial'
                    : 'Publish Obituary & Memorial'}
                </button>
              </div>
            </form>

            {/* Right Column (5 cols): Live Auto-Generated Memorial Poster Preview & Download */}
            <div className="xl:col-span-5 sticky top-6">
              <MemorialPosterGenerator
                fullName={editingMemorial.fullName || 'Honored Name'}
                photoUrl={editingMemorial.photoUrl}
                birthDate={editingMemorial.birthDate}
                passingDate={editingMemorial.passingDate}
                age={editingMemorial.age}
                place={editingMemorial.place}
                parishOrCommunity={editingMemorial.parishOrCommunity}
                funeralDate={editingMemorial.funeralDate}
                funeralTime={editingMemorial.funeralTime}
                funeralVenue={editingMemorial.funeralVenue}
                headerTitle={editingMemorial.posterHeaderTitle}
                theme={editingMemorial.posterTheme}
                portalName={settings.portalName}
                memorialUrl={buildMemorialShareUrl(
                  editingMemorial.slug || 'memorial',
                  editingMemorial.inviteCode,
                  editingMemorial.isPrivate
                )}
                onChangeHeaderTitle={(title) =>
                  setEditingMemorial((prev) => ({ ...prev, posterHeaderTitle: title }))
                }
                onChangeTheme={(newTheme: PosterTheme) =>
                  setEditingMemorial((prev) => ({ ...prev, posterTheme: newTheme }))
                }
                compactControls
              />
            </div>
          </div>
        )}

        {/* SECTION 3: PHOTO ALBUM MANAGER */}
        {activeSection === 'albums' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-[#1C1917] font-serif-editorial">
                Photo Album & Memorial Slideshow Manager
              </h1>
              <p className="text-xs text-[#57534E] mt-0.5">
                Add or remove gallery photographs and organize albums for any memorial’s
                interactive slideshow
              </p>
            </div>

            {memorials.length === 0 ? (
              <div className="bg-white border border-[#E5DEC9] rounded-xl p-10 text-center">
                <p className="text-sm text-[#57534E]">
                  Please create an obituary first before adding photo album items.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Add Photo Form */}
                <form
                  onSubmit={handleAddPhotoToMemorial}
                  className="lg:col-span-5 bg-white border border-[#E5DEC9] rounded-xl p-6 space-y-4"
                >
                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Select Memorial *
                    </label>
                    <select
                      value={selectedAlbumMemorialId}
                      onChange={(e) => setSelectedAlbumMemorialId(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917]"
                    >
                      {memorials.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.fullName} ({m.place || 'Memorial'})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Upload Photograph or Paste URL *
                    </label>
                    <div className="flex items-center gap-2 mb-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#1C1917] text-[#FBF9F5] text-xs font-medium rounded-lg hover:bg-[#332E2A] cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        Choose Image File
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleGalleryFileSelect}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      required
                      value={newPhotoUrl}
                      onChange={(e) => setNewPhotoUrl(e.target.value)}
                      placeholder="Or paste image URL..."
                      className="w-full px-3 py-2 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Album Category Name
                    </label>
                    <input
                      type="text"
                      value={newPhotoAlbumName}
                      onChange={(e) => setNewPhotoAlbumName(e.target.value)}
                      placeholder="e.g., Family Gatherings, Early Years, Service"
                      className="w-full px-3 py-2 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Photo Caption (Displayed in Slideshow)
                    </label>
                    <input
                      type="text"
                      value={newPhotoCaption}
                      onChange={(e) => setNewPhotoCaption(e.target.value)}
                      placeholder="e.g., Golden Wedding Anniversary in Kottayam (2018)"
                      className="w-full px-3 py-2 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isAddingPhoto || !newPhotoUrl.trim()}
                    className="w-full py-2.5 bg-[#8C6D32] text-white text-xs font-medium rounded-lg hover:bg-[#745926] transition-colors cursor-pointer"
                  >
                    {isAddingPhoto ? 'Adding Photograph...' : 'Add Photograph to Album'}
                  </button>
                </form>

                {/* Existing Gallery Photos for Selected Memorial */}
                <div className="lg:col-span-7 bg-white border border-[#E5DEC9] rounded-xl p-6">
                  <h2 className="text-lg font-semibold text-[#1C1917] font-serif-editorial mb-4">
                    Gallery Photos for {selectedAlbumMemorial?.fullName}
                  </h2>

                  {!selectedAlbumMemorial?.photos ||
                  Object.keys(selectedAlbumMemorial.photos).length === 0 ? (
                    <div className="py-12 text-center border border-dashed border-[#D6CEBE] rounded-lg">
                      <p className="text-xs text-[#78716C]">
                        No additional album photos uploaded for this memorial yet.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {Object.values(selectedAlbumMemorial.photos).map((photo) => (
                        <div
                          key={photo.id}
                          className="border border-[#E5DEC9] rounded-lg overflow-hidden bg-[#FBF9F5] flex flex-col justify-between"
                        >
                          <div className="aspect-4/3 bg-[#F3EFE6] overflow-hidden">
                            <img
                              src={photo.url}
                              alt={photo.caption || 'Memorial photo'}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="p-3 flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-[#1C1917] truncate">
                                {photo.caption || 'Untitled Photograph'}
                              </div>
                              <div className="text-[11px] text-[#78716C]">
                                Album: {photo.albumName}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                removeGalleryPhoto(selectedAlbumMemorial.id, photo.id)
                              }
                              className="p-1.5 text-[#B91C1C] hover:bg-[#FEF2F2] rounded-md cursor-pointer shrink-0"
                              title="Delete photograph"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* SECTION 4: TRIBUTES & CANDLES MODERATION */}
        {activeSection === 'moderation' && (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-[#1C1917] font-serif-editorial">
                  Condolence Tributes & Virtual Candles Moderation
                </h1>
                <p className="text-xs text-[#57534E] mt-0.5">
                  Review, approve, or delete visitor tributes and manage virtual candle
                  settings
                </p>
              </div>

              {/* Quick Moderation Toggles */}
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-[#E5DEC9] rounded-lg text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.requireTributeApproval}
                    onChange={async (e) => {
                      const updated = {
                        ...settings,
                        requireTributeApproval: e.target.checked,
                      };
                      await saveSiteSettings(updated);
                      showToast(
                        e.target.checked
                          ? 'Tribute pre-moderation enabled.'
                          : 'Tributes now publish immediately.'
                      );
                    }}
                  />
                  <span>Require Approval for New Tributes</span>
                </label>

                <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-[#E5DEC9] rounded-lg text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.candlesEnabled}
                    onChange={async (e) => {
                      const updated = {
                        ...settings,
                        candlesEnabled: e.target.checked,
                      };
                      await saveSiteSettings(updated);
                      showToast(
                        e.target.checked
                          ? 'Virtual candles enabled.'
                          : 'Virtual candles hidden.'
                      );
                    }}
                  />
                  <span>Enable Virtual Candle Lighting</span>
                </label>
              </div>
            </div>

            {/* Tributes Moderation List */}
            <div className="bg-white border border-[#E5DEC9] rounded-xl p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-[#E5DEC9]">
                <h2 className="text-lg font-semibold text-[#1C1917] font-serif-editorial">
                  Condolence Messages ({allTributesList.length})
                </h2>

                <div className="inline-flex items-center gap-1 p-1 bg-[#F6F2EA] rounded-lg">
                  {(['all', 'pending', 'approved'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setTributeFilter(f)}
                      className={`px-3 py-1 text-xs font-medium rounded-md capitalize cursor-pointer ${
                        tributeFilter === f
                          ? 'bg-[#1C1917] text-[#FBF9F5]'
                          : 'text-[#57534E]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {allTributesList.length === 0 ? (
                <p className="text-xs text-[#78716C] py-8 text-center">
                  No condolence messages match the selected filter.
                </p>
              ) : (
                <div className="divide-y divide-[#F2ECE1]">
                  {allTributesList.map((t) => (
                    <div
                      key={t.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="text-xs text-[#8C6D32] font-medium">
                          Memorial: {t.memorialName} · Status:{' '}
                          <span className="uppercase font-semibold">{t.status}</span>
                        </div>
                        <p className="text-sm text-[#1C1917] font-serif-editorial italic">
                          “{t.message}”
                        </p>
                        <div className="text-xs text-[#78716C]">
                          By <strong className="text-[#1C1917]">{t.authorName}</strong>
                          {t.relationship ? ` (${t.relationship})` : ''}
                          {t.location ? ` · ${t.location}` : ''}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {t.status === 'pending' ? (
                          <button
                            type="button"
                            onClick={() =>
                              updateTributeStatus(t.memorialId, t.id, 'approved')
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#15803D] text-white text-xs font-medium rounded-lg hover:bg-[#166534] cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Approve
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              updateTributeStatus(t.memorialId, t.id, 'pending')
                            }
                            className="px-3 py-1.5 bg-[#F6F2EA] border border-[#D6CEBE] text-[#57534E] text-xs font-medium rounded-lg hover:text-[#1C1917] cursor-pointer"
                          >
                            Unpublish
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => deleteTribute(t.memorialId, t.id)}
                          className="p-2 text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                          title="Delete tribute"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Virtual Candle Counts Adjustment */}
            {memorials.length > 0 && (
              <div className="bg-white border border-[#E5DEC9] rounded-xl p-6">
                <h2 className="text-lg font-semibold text-[#1C1917] font-serif-editorial mb-4">
                  Virtual Candle Counter Adjustment
                </h2>
                <div className="divide-y divide-[#F2ECE1]">
                  {memorials.map((m) => {
                    const val =
                      candleEditValues[m.id] !== undefined
                        ? candleEditValues[m.id]
                        : String(m.candleCount || 0);
                    return (
                      <div
                        key={m.id}
                        className="py-3 flex flex-wrap items-center justify-between gap-4 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <Flame className="w-4 h-4 text-[#D97706]" />
                          <span className="font-semibold text-[#1C1917]">
                            {m.fullName}
                          </span>
                          <span className="text-[#78716C]">
                            (Current: {m.candleCount || 0} candles)
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min={0}
                            value={val}
                            onChange={(e) =>
                              setCandleEditValues((prev) => ({
                                ...prev,
                                [m.id]: e.target.value,
                              }))
                            }
                            className="w-24 px-2.5 py-1.5 bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-center tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              await adjustMemorialCandleCount(m.id, Number(val) || 0);
                              showToast(`Updated candle count for ${m.fullName}`);
                            }}
                            className="px-3 py-1.5 bg-[#1C1917] text-[#FBF9F5] rounded-lg hover:bg-[#332E2A] cursor-pointer"
                          >
                            Update Count
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* SECTION 5: A-TO-Z SITE SETTINGS */}
        {activeSection === 'settings' && (
          <form
            onSubmit={handleSaveSiteSettingsForm}
            className="bg-white border border-[#E5DEC9] rounded-xl p-6 sm:p-8 max-w-3xl space-y-6"
          >
            <div className="pb-4 border-b border-[#E5DEC9]">
              <h1 className="text-2xl font-bold text-[#1C1917] font-serif-editorial">
                A-to-Z Portal Configuration & Site Settings
              </h1>
              <p className="text-xs text-[#57534E] mt-0.5">
                Customize branding, contact details, default poster language, and footer
                copyright live without touching code
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#44403C] mb-1">
                  Portal Name *
                </label>
                <input
                  type="text"
                  required
                  value={settingsForm.portalName}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({ ...prev, portalName: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#44403C] mb-1">
                  Default Poster Language / Header Preset
                </label>
                <select
                  value={settingsForm.defaultPosterHeader}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({
                      ...prev,
                      defaultPosterHeader: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg"
                >
                  {POSTER_HEADER_PRESETS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#44403C] mb-1">
                  Portal Tagline / Subtitle
                </label>
                <input
                  type="text"
                  value={settingsForm.tagline}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({ ...prev, tagline: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#44403C] mb-1">
                  Portal Logo URL (or Upload Image)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={settingsForm.logoUrl}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, logoUrl: e.target.value }))
                    }
                    placeholder="Paste logo URL or upload file..."
                    className="flex-1 px-3.5 py-2 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#1C1917] text-[#FBF9F5] text-xs font-medium rounded-lg cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    Upload Logo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#44403C] mb-1">
                  Contact Phone Number
                </label>
                <input
                  type="text"
                  value={settingsForm.contactPhone}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({
                      ...prev,
                      contactPhone: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#44403C] mb-1">
                  WhatsApp Desk Number (with Country Code)
                </label>
                <input
                  type="text"
                  value={settingsForm.contactWhatsApp}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({
                      ...prev,
                      contactWhatsApp: e.target.value,
                    }))
                  }
                  placeholder="e.g., 919847000000"
                  className="w-full px-3.5 py-2 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#44403C] mb-1">
                  Contact Email Address
                </label>
                <input
                  type="email"
                  value={settingsForm.contactEmail}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({
                      ...prev,
                      contactEmail: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#44403C] mb-1">
                  Footer Copyright Text
                </label>
                <input
                  type="text"
                  value={settingsForm.footerCopyright}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({
                      ...prev,
                      footerCopyright: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-[#E5DEC9] flex justify-end">
              <button
                type="submit"
                disabled={isSavingSettings}
                className="px-6 py-2.5 bg-[#1C1917] text-[#FBF9F5] text-xs font-medium rounded-lg hover:bg-[#332E2A] transition-colors cursor-pointer"
              >
                {isSavingSettings ? 'Saving Settings...' : 'Save Site Settings'}
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
};
