import { useRef, useState } from 'react';

// Уменьшаем картинку до 128px и сжимаем в JPEG, чтобы аватар-лого был лёгким.
function resizeImage(file: File, max = 128): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('no ctx'));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.75));
      };
      img.onerror = reject;
      img.src = reader.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function ProfileEditor({
  currentName,
  currentAvatar,
  onSave,
  onClose,
}: {
  currentName: string;
  currentAvatar: string;
  onSave: (name: string, avatar: string) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(currentName);
  const [avatar, setAvatar] = useState(currentAvatar);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      setAvatar(await resizeImage(file));
    } catch {
      /* ignore */
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-zinc-700 bg-zinc-900 p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-1 text-lg font-medium">Профиль</h2>
        <p className="mb-4 text-xs text-zinc-500">
          Лого — своя картинка. Портрет в игре подбирается автоматически по характеристикам.
        </p>

        <div className="flex items-center gap-4">
          <div className="h-16 w-16 overflow-hidden rounded-full border border-zinc-700 bg-zinc-800">
            {avatar ? (
              <img src={avatar} alt="лого" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-2xl text-zinc-500">
                {name.trim()[0]?.toUpperCase() || '?'}
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <button
              onClick={() => fileRef.current?.click()}
              disabled={busy}
              className="rounded-lg border border-zinc-600 px-3 py-1.5 text-sm hover:bg-zinc-800 disabled:opacity-50"
            >
              {busy ? 'Загрузка…' : 'Загрузить лого'}
            </button>
            {avatar && (
              <button
                onClick={() => setAvatar('')}
                className="text-xs text-zinc-500 hover:text-red-400"
              >
                Убрать
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/*" onChange={onFile} className="hidden" />
          </div>
        </div>

        <label className="mt-4 block">
          <span className="mb-1 block text-sm text-zinc-400">Имя</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={24}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 outline-none focus:border-emerald-500"
          />
        </label>

        <div className="mt-6 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-lg border border-zinc-700 px-4 py-2 text-sm hover:bg-zinc-800"
          >
            Отмена
          </button>
          <button
            onClick={() => {
              if (name.trim()) onSave(name.trim(), avatar);
              onClose();
            }}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500"
          >
            Сохранить
          </button>
        </div>
      </div>
    </div>
  );
}
