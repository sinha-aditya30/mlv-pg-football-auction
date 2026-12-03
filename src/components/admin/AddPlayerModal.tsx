import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Camera, Loader2, UserPlus, X } from 'lucide-react';
import { PHOTO_UPLOAD_HELPER_TEXT, compressPlayerPhoto } from '../../lib/image';
import {
  PLAYING_STYLES_BY_POSITION,
  TOURNAMENT_RULES,
  mapPositionToCategory,
} from '../../lib/rulebook';
import { auctionService } from '../../services/auctionService';
import {
  REGISTRATION_BUILDING_OPTIONS,
  type PitchPosition,
  type PlayerStatus,
  type PreferredFoot,
} from '../../types/auction';

interface AddPlayerModalProps {
  open: boolean;
  onClose: () => void;
  onAdded: () => Promise<void>;
}

const POSITIONS: PitchPosition[] = ['Goalkeeper', 'Defender', 'Midfielder', 'Forward'];

export function AddPlayerModal({ open, onClose, onAdded }: AddPlayerModalProps) {
  const [fullName, setFullName] = useState('');
  const [pitchPosition, setPitchPosition] = useState<PitchPosition>('Midfielder');
  const [preferredFoot, setPreferredFoot] = useState<PreferredFoot>('Right');
  const [playStyle, setPlayStyle] = useState<string>(PLAYING_STYLES_BY_POSITION.Midfielder[0]);
  const [buildingName, setBuildingName] = useState<string>(REGISTRATION_BUILDING_OPTIONS[0]);
  const [customBuilding, setCustomBuilding] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [basePrice, setBasePrice] = useState(String(TOURNAMENT_RULES.DEFAULT_BASE_PRICE));
  const [initialStatus, setInitialStatus] = useState<PlayerStatus>('approved');
  const [bio, setBio] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null);
  const [photoFilePath, setPhotoFilePath] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPlayStyle(PLAYING_STYLES_BY_POSITION[pitchPosition][0]);
  }, [pitchPosition]);

  if (!open) return null;

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    if (!file) return;
    setError(null);
    setPhotoError(null);
    setCompressing(true);
    try {
      const res = await compressPlayerPhoto(file, fullName || 'player', 'circle');
      setPhotoDataUrl(res.dataUrl);
      setPhotoBlob(res.blob);
      setPhotoFilePath(res.filePath);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to compress photo.';
      setPhotoError(msg);
      setPhotoDataUrl(null);
      setPhotoBlob(null);
      setPhotoFilePath(null);
      setPhotoError(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      inputEl.value = '';
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedBase = Math.round(Number(basePrice));
    if (!Number.isFinite(parsedBase) || parsedBase < TOURNAMENT_RULES.MIN_BASE_PRICE) {
      setError(`Base price must be at least ${TOURNAMENT_RULES.MIN_BASE_PRICE} PTS.`);
      return;
    }

    const resolvedBuilding =
      buildingName === 'Others' ? customBuilding.trim() || 'Others' : buildingName;

    setSubmitting(true);
    try {
      const created = await auctionService.registerPlayer({
        full_name: fullName,
        building_name: resolvedBuilding,
        room_number: roomNumber,
        phone: phone.trim() || '0000000000',
        pitch_position: pitchPosition,
        preferred_foot: preferredFoot,
        play_style: playStyle,
        bio,
        crop_mode: 'circle',
        photoDataUrl,
        photoBlob,
        photoFilePath,
        bypassRegistrationClosed: true,
      });

      if (initialStatus !== 'pending' || parsedBase !== TOURNAMENT_RULES.DEFAULT_BASE_PRICE) {
        await auctionService.updatePlayer(created.id, {
          status: initialStatus,
          base_price: parsedBase,
        });
      }

      setFullName('');
      setCustomBuilding('');
      setRoomNumber('');
      setPhone('');
      setBio('');
      setPhotoDataUrl(null);
      setPhotoBlob(null);
      setPhotoFilePath(null);
      setPhotoError(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await onAdded();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add player.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#0D0C1D] border border-amber-500/45 shadow-goldGlow"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 px-5 py-4 bg-[#0D0C1D]/95 backdrop-blur border-b border-amber-500/20 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <UserPlus className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="font-display text-lg font-extrabold uppercase tracking-wide text-white">
                Admin Quick Add Player
              </h3>
              <p className="text-[11px] text-slate-400">
                Add directly to Verified Pool or Pending Queue
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3.5 py-2.5 flex items-center gap-2 text-xs text-rose-200">
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-200">Full Name *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Player full name"
                className="w-full rounded-lg bg-[#090814] border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-200">
                Position ({mapPositionToCategory(pitchPosition)})
              </label>
              <select
                value={pitchPosition}
                onChange={(e) => setPitchPosition(e.target.value as PitchPosition)}
                className="w-full rounded-lg bg-[#090814] border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
              >
                {POSITIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-200">Building *</label>
              <select
                value={buildingName}
                onChange={(e) => setBuildingName(e.target.value)}
                className="w-full rounded-lg bg-[#090814] border border-slate-700 px-3 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-400"
              >
                {REGISTRATION_BUILDING_OPTIONS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-200">Room Number *</label>
              <input
                type="text"
                required
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                placeholder="e.g. 204"
                className="w-full rounded-lg bg-[#090814] border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-200">Phone *</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile"
                className="w-full rounded-lg bg-[#090814] border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          {buildingName === 'Others' && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-200">
                Specify Building / Hostel Name (Optional)
              </label>
              <input
                type="text"
                value={customBuilding}
                onChange={(e) => setCustomBuilding(e.target.value)}
                placeholder='Leave blank to save as "Others"'
                className="w-full rounded-lg bg-[#090814] border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-200">Preferred Foot</label>
              <select
                value={preferredFoot}
                onChange={(e) => setPreferredFoot(e.target.value as PreferredFoot)}
                className="w-full rounded-lg bg-[#090814] border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
              >
                <option value="Right">Right Foot</option>
                <option value="Left">Left Foot</option>
                <option value="Both">Both Feet</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-200">Playing Style</label>
              <select
                value={playStyle}
                onChange={(e) => setPlayStyle(e.target.value)}
                className="w-full rounded-lg bg-[#090814] border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
              >
                {PLAYING_STYLES_BY_POSITION[pitchPosition].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-200">Base Price (PTS)</label>
              <input
                type="number"
                min={TOURNAMENT_RULES.MIN_BASE_PRICE}
                step={100}
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                className="w-full rounded-lg bg-[#090814] border border-slate-700 px-3 py-2 font-mono text-sm text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-200">Initial Status</label>
              <select
                value={initialStatus}
                onChange={(e) => setInitialStatus(e.target.value as PlayerStatus)}
                className="w-full rounded-lg bg-[#090814] border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
              >
                <option value="approved">Verified / Approved (Ready for Stage)</option>
                <option value="pending">Pending Verification</option>
              </select>
            </div>
          </div>

          <div className="space-y-2 rounded-xl bg-[#090814] border border-slate-800 p-3">
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-xs font-bold text-amber-200 cursor-pointer flex-shrink-0">
                {compressing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Camera className="w-3.5 h-3.5" />
                )}
                <span>{photoDataUrl ? 'Change Photo' : 'Upload Photo (Optional)'}</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </label>
              {photoDataUrl && (
                <img
                  src={photoDataUrl}
                  alt="Preview"
                  className="w-10 h-10 rounded-full object-cover border border-amber-400 flex-shrink-0"
                />
              )}
              <input
                type="text"
                maxLength={140}
                value={bio}
                onChange={(e) => setBio(e.target.value.slice(0, 140))}
                placeholder="Short bio / achievement (optional)"
                className="flex-1 bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none min-w-0"
              />
            </div>
            <p className="text-[11px] text-slate-400">{PHOTO_UPLOAD_HELPER_TEXT}</p>
            {photoError && (
              <p className="text-xs font-semibold text-rose-400 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{photoError}</span>
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || compressing}
              className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-xs uppercase tracking-wider disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Save Player'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
