import { useRef, useState } from "react";
import { assetUrl, deleteAvatar, uploadAvatar } from "../api";
import { fileToAvatar } from "../imageUtils";

const CameraIcon = () => (
  <svg viewBox="0 0 24 24" width="46" height="46" aria-hidden="true" fill="#fff">
    <path d="M9 3 7.2 5H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.2L15 3H9zm3 5.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z" />
  </svg>
);

/**
 * Profil rasmi. `editable` bo'lsa, rasm ustiga kursor olib borilganda kamera belgisi chiqadi,
 * bosilganda kompyuterdagi rasm tanlash oynasi ochiladi.
 *  profile   — { username, avatar }
 *  onUpdated — (yangi foydalanuvchi) => void
 */
export default function AvatarPicker({ profile, editable = false, onUpdated }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const src = assetUrl(profile.avatar);

  async function onFile(e) {
    const file = e.target.files?.[0];
    e.target.value = ""; // bir xil faylni qayta tanlash mumkin bo'lishi uchun
    if (!file) return;
    setError(""); setBusy(true);
    try {
      const image = await fileToAvatar(file);
      const d = await uploadAvatar(image);
      onUpdated?.(d.user);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  async function remove() {
    setError(""); setBusy(true);
    try { const d = await deleteAvatar(); onUpdated?.(d.user); } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  const face = src ? <img src={src} alt="" /> : <span className="avp-letter">{profile.username[0].toUpperCase()}</span>;
  return (
    <div className="avp">
      <div className="profile-avatar avp-frame">
        {editable ? (
          <button type="button" className="avp-btn" disabled={busy} onClick={() => inputRef.current?.click()} aria-label="Profil rasmini o'zgartirish" title="Rasm tanlash">
            {face}
            <span className="avp-cam">{busy ? <i className="avp-spin" /> : <CameraIcon />}</span>
          </button>
        ) : face}
      </div>
      {editable && (
        <>
          <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={onFile} />
          {profile.avatar && <button type="button" className="avp-remove" disabled={busy} onClick={remove}>Rasmni o'chirish</button>}
        </>
      )}
      {error && <div className="avp-error" role="alert">{error}</div>}
    </div>
  );
}
