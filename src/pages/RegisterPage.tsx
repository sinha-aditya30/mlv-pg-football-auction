import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Loader2,
  Lock,
  Shield,
  Sparkles,
  Upload,
  User,
  UserPlus,
} from 'lucide-react';
import { PlayerCardModal } from '../components/PlayerCardModal';
import { PHOTO_UPLOAD_HELPER_TEXT, compressPlayerPhoto } from '../lib/image';
import {
  PLAYING_STYLES_BY_POSITION,
  mapPositionToCategory,
} from '../lib/rulebook';
import { auctionService } from '../services/auctionService';
import {
  REGISTRATION_BUILDING_OPTIONS,
  type CropMode,
  type PitchPosition,
  type Player,
  type PreferredFoot,
  type PublicPlayer,
} from '../types/auction';

interface RegisterPageProps {
  registrationOpen: boolean;
  onRegistered: () => Promise<void>;
}

const POSITIONS: PitchPosition[] = ['Goalkeeper', 'Defender', 'Midfielder', 'Forward'];

export function RegisterPage({ registrationOpen, onRegistered }: RegisterPageProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [cropMode, setCropMode] = useState<CropMode>('circle');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null);
  const [photoFilePath, setPhotoFilePath] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);

  const [fullName, setFullName] = useState('');
  const [pitchPosition, setPitchPosition] = useState<PitchPosition>('Midfielder');
  const [preferredFoot, setPreferredFoot] = useState<PreferredFoot>('Right');
  const [playStyle, setPlayStyle] = useState<string>(PLAYING_STYLES_BY_POSITION.Midfielder[0]);
  const [buildingName, setBuildingName] = useState<string>(REGISTRATION_BUILDING_OPTIONS[0]);
  const [customBuildingName, setCustomBuildingName] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [registeredCard, setRegisteredCard] = useState<PublicPlayer | null>(null);

  useEffect(() => {
    setPlayStyle(PLAYING_STYLES_BY_POSITION[pitchPosition][0]);
  }, [pitchPosition]);

  // Re-compress if user toggles crop mode after picking a file
  useEffect(() => {
    if (!photoFile) return;
    let active = true;
    setCompressing(true);
    void compressPlayerPhoto(photoFile, fullName || 'player', cropMode)
      .then((res) => {
        if (!active) return;
        setPhotoBlob(res.blob);
        setPhotoDataUrl(res.dataUrl);
        setPhotoFilePath(res.filePath);
      })
      .catch((err) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : 'Failed to process photo.';
        setPhotoError(msg);
        setPhotoFile(null);
        setPhotoBlob(null);
        setPhotoDataUrl(null);
        setPhotoFilePath(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
      })
      .finally(() => {
        if (active) setCompressing(false);
      });
    return () => {
      active = false;
    };
  }, [cropMode, photoFile]);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    if (!file) return;
    setError(null);
    setPhotoError(null);
    setCompressing(true);
    try {
      const res = await compressPlayerPhoto(file, fullName || 'player', cropMode);
      setPhotoFile(file);
      setPhotoBlob(res.blob);
      setPhotoDataUrl(res.dataUrl);
      setPhotoFilePath(res.filePath);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to process photo.';
      setPhotoError(msg);
      setPhotoFile(null);
      setPhotoBlob(null);
      setPhotoDataUrl(null);
      setPhotoFilePath(null);
      inputEl.value = '';
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!registrationOpen) {
      setError('Registrations are currently closed by the organizer.');
      return;
    }

    if (!photoDataUrl) {
      setError('Mandatory Player Profile Photo is required before submitting.');
      return;
    }

    const digitsOnly = phone.replace(/\D/g, '');
    if (digitsOnly.length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    const resolvedBuildingName =
      buildingName === 'Others' ? customBuildingName.trim() || 'Others' : buildingName;

    setSubmitting(true);
    try {
      const created: Player = await auctionService.registerPlayer({
        full_name: fullName,
        building_name: resolvedBuildingName,
        room_number: roomNumber,
        phone,
        pitch_position: pitchPosition,
        preferred_foot: preferredFoot,
        play_style: playStyle,
        bio,
        crop_mode: cropMode,
        photoDataUrl,
        photoBlob,
        photoFilePath,
      });

      setRegisteredCard(created);
      setFullName('');
      setBuildingName(REGISTRATION_BUILDING_OPTIONS[0]);
      setCustomBuildingName('');
      setRoomNumber('');
      setPhone('');
      setBio('');
      setPhotoFile(null);
      setPhotoDataUrl(null);
      setPhotoBlob(null);
      setPhotoFilePath(null);
      setPhotoError(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await onRegistered();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="space-y-2">
        <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-wide text-amber-300">
          PLAYER REGISTRATION PORTAL
        </h2>
        <p className="text-xs sm:text-sm text-slate-400">
          Register once with your photo, position, and room contact. Submissions are stored for Admin verification before entering the 7-a-Side auction pool.
        </p>
        <div>
          {registrationOpen ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-cyan-950/80 text-cyan-300 border border-cyan-500/40">
              <Sparkles className="w-3.5 h-3.5" />
              REGISTRATIONS OPEN
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-rose-950/80 text-rose-300 border border-rose-500/40">
              <Lock className="w-3.5 h-3.5" />
              REGISTRATIONS CLOSED
            </span>
          )}
        </div>
      </div>

      {!registrationOpen ? (
        <div className="rounded-2xl bg-[#0D0C1D] border border-amber-500/35 p-8 text-center space-y-3">
          <Lock className="w-10 h-10 text-amber-300 mx-auto" />
          <h3 className="font-display text-2xl font-bold uppercase text-white">
            Registrations Are Closed
          </h3>
          <p className="text-sm text-slate-400">
            The tournament organizer has locked new player entries. Check Live Stage or Squads to follow the Season 2026 auction.
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-[#0D0C1D] border border-amber-500/45 p-5 sm:p-7 shadow-goldGlow space-y-5"
        >
          {error && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-4 py-3 flex items-start gap-2.5 text-sm text-rose-200">
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Mandatory Photo Section with Circle/Square Crop Toggle */}
          <div className="rounded-xl bg-[#090814]/90 border border-slate-800 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-white">
                <Camera className="w-4 h-4 text-slate-300" />
                <span>Player Profile Photo</span>
                <span className="text-rose-400">* Mandatory</span>
              </div>

              <div className="inline-flex rounded-lg bg-[#0D0C1D] border border-slate-700 p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setCropMode('circle')}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    cropMode === 'circle'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Circle Stage Crop
                </button>
                <button
                  type="button"
                  onClick={() => setCropMode('square')}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    cropMode === 'square'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Square Card Crop
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-5">
              <div
                className={`w-28 h-28 flex-shrink-0 border-2 border-amber-400/75 bg-[#0D0C1D] overflow-hidden flex flex-col items-center justify-center text-slate-400 ${
                  cropMode === 'circle' ? 'rounded-full' : 'rounded-2xl'
                }`}
              >
                {photoDataUrl ? (
                  <img
                    src={photoDataUrl}
                    alt="Cropped player preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <>
                    <User className="w-7 h-7 text-slate-500" />
                    <span className="text-[10px] mt-1">Photo Required</span>
                  </>
                )}
              </div>

              <div className="flex-1 w-full space-y-2">
                <label className="w-full rounded-xl border border-dashed border-amber-500/45 hover:border-amber-400 bg-[#0D0C1D]/70 px-4 py-4 flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-amber-100 cursor-pointer transition-colors">
                  {compressing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                      <span>Compressing Photo...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 text-amber-300" />
                      <span>
                        {photoDataUrl
                          ? 'Change Player Photo (PNG / JPG / WebP)'
                          : 'Upload Player Photo (PNG / JPG / WebP)'}
                      </span>
                    </>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/*"
                    onChange={handlePhotoSelect}
                    className="hidden"
                  />
                </label>
                <p className="text-[11px] text-slate-400">{PHOTO_UPLOAD_HELPER_TEXT}</p>
                {photoError && (
                  <p className="text-xs font-semibold text-rose-400 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>{photoError}</span>
                  </p>
                )}
              </div>
            </div>

            {buildingName === 'Others' && (
              <div className="space-y-1 pt-1">
                <label className="text-[11px] font-semibold text-slate-300">
                  Specify Building / Hostel Name (Optional)
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={customBuildingName}
                  onChange={(e) => setCustomBuildingName(e.target.value)}
                  placeholder='Leave blank to save as "Others"'
                  className="w-full rounded-lg bg-[#0D0C1D] border border-slate-700 px-3 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
            )}
          </div>

          {/* Full Name */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-200">
              Full Name <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter player's full name"
              className="w-full rounded-lg bg-[#090814] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          {/* Primary Playing Role */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-200">
                Primary Playing Role <span className="text-rose-400">*</span>
              </label>
              <span className="text-[11px] text-cyan-300 font-medium">
                Squad Category: {mapPositionToCategory(pitchPosition)}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {POSITIONS.map((pos) => {
                const active = pitchPosition === pos;
                return (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => setPitchPosition(pos)}
                    className={`py-2.5 px-3 rounded-lg text-xs font-bold border transition-all ${
                      active
                        ? 'bg-cyan-950/60 border-cyan-400 text-white shadow-[0_0_14px_rgba(6,182,212,0.3)]'
                        : 'bg-[#090814] border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {pos}
                  </button>
                );
              })}
            </div>

            {buildingName === 'Others' && (
              <div className="space-y-1 pt-1">
                <label className="text-[11px] font-semibold text-slate-300">
                  Specify Building / Hostel Name (Optional)
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={customBuildingName}
                  onChange={(e) => setCustomBuildingName(e.target.value)}
                  placeholder='Leave blank to save as "Others"'
                  className="w-full rounded-lg bg-[#0D0C1D] border border-slate-700 px-3 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
            )}
          </div>

          {/* Preferred Foot & Playing Style */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-200">Preferred Foot</label>
              <select
                value={preferredFoot}
                onChange={(e) => setPreferredFoot(e.target.value as PreferredFoot)}
                className="w-full rounded-lg bg-[#090814] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
              >
                <option value="Right">Right Foot</option>
                <option value="Left">Left Foot</option>
                <option value="Both">Both Feet</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-200">Playing Style</label>
              <select
                value={playStyle}
                onChange={(e) => setPlayStyle(e.target.value)}
                className="w-full rounded-lg bg-[#090814] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
              >
                {PLAYING_STYLES_BY_POSITION[pitchPosition].map((style) => (
                  <option key={style} value={style}>
                    {style}
                  </option>
                ))}
              </select>
            </div>

            {buildingName === 'Others' && (
              <div className="space-y-1 pt-1">
                <label className="text-[11px] font-semibold text-slate-300">
                  Specify Building / Hostel Name (Optional)
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={customBuildingName}
                  onChange={(e) => setCustomBuildingName(e.target.value)}
                  placeholder='Leave blank to save as "Others"'
                  className="w-full rounded-lg bg-[#0D0C1D] border border-slate-700 px-3 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
            )}
          </div>

          {/* Hostel & Contact Details (Admin Only) */}
          <div className="rounded-xl bg-[#090814]/90 border border-slate-800 p-4 space-y-3">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <Shield className="w-3.5 h-3.5 text-cyan-400" />
              <span>HOSTEL &amp; CONTACT DETAILS (STRICTLY VISIBLE TO ADMIN ONLY)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300">
                  Hostel / Building <span className="text-rose-400">*</span>
                </label>
                <select
                  value={buildingName}
                  onChange={(e) => setBuildingName(e.target.value)}
                  className="w-full rounded-lg bg-[#0D0C1D] border border-slate-700 px-3 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-400"
                >
                  {REGISTRATION_BUILDING_OPTIONS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300">
                  Room Number <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                  placeholder="e.g. 204"
                  className="w-full rounded-lg bg-[#0D0C1D] border border-slate-700 px-3 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300">
                  Phone Number (Unique) <span className="text-rose-400">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full rounded-lg bg-[#0D0C1D] border border-slate-700 px-3 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            {buildingName === 'Others' && (
              <div className="space-y-1 pt-1">
                <label className="text-[11px] font-semibold text-slate-300">
                  Specify Building / Hostel Name (Optional)
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={customBuildingName}
                  onChange={(e) => setCustomBuildingName(e.target.value)}
                  placeholder='Leave blank to save as "Others"'
                  className="w-full rounded-lg bg-[#0D0C1D] border border-slate-700 px-3 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
            )}
          </div>

          {/* Short Bio */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label className="font-semibold text-slate-200">
                Short Bio / Past Achievements (Optional)
              </label>
              <span className="font-mono text-slate-400">{bio.length}/140</span>
            </div>
            <input
              type="text"
              maxLength={140}
              value={bio}
              onChange={(e) => setBio(e.target.value.slice(0, 140))}
              placeholder="e.g. Golden Boot MLV 2025 • Set-piece specialist"
              className="w-full rounded-lg bg-[#090814] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || compressing}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-display font-extrabold text-base uppercase tracking-wider shadow-goldGlow flex items-center justify-center gap-2 transition-all disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                SUBMITTING REGISTRATION...
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                SUBMIT PLAYER REGISTRATION
              </>
            )}
          </button>
        </form>
      )}

      <PlayerCardModal
        player={registeredCard}
        onClose={() => setRegisteredCard(null)}
        title="Registration Confirmed — Season 2026 Pass"
      />
    </div>
  );
}
