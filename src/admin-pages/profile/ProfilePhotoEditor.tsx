import { AdminIcon } from "../../shared/components/Icon.tsx";
import { removeProfilePhoto, uploadProfilePhoto } from "../../lib/profile-admin.ts";
import type { ProfileActionRunner } from "./profile-shared.ts";

export function ProfilePhotoEditor({
  photoUrl,
  storagePath,
  cleanupPending,
  busy,
  fetching,
  photoAction,
  setPhotoAction,
  run,
  confirm,
  onRetry,
}: {
  photoUrl: string;
  storagePath: string | null;
  cleanupPending: number;
  busy: boolean;
  fetching: boolean;
  photoAction: string;
  setPhotoAction: (value: string) => void;
  run: ProfileActionRunner;
  confirm: (message: string, confirmLabel?: string) => Promise<boolean>;
  onRetry: () => void;
}) {
  const upload = (file: File) => {
    setPhotoAction("Uploading profile photo…");
    void run(
      () => uploadProfilePhoto(file),
      (result) =>
        (result as { cleanupPending?: boolean }).cleanupPending
          ? "Profile photo saved. The previous image is queued for cleanup."
          : "Profile photo uploaded.",
    ).finally(() => setPhotoAction(""));
  };

  const remove = async () => {
    if (
      !(await confirm(
        "Remove the profile photo? The bundled placeholder will be used.",
        "Remove photo",
      ))
    )
      return;
    setPhotoAction("Removing profile photo…");
    void run(
      () => removeProfilePhoto(),
      (result) =>
        (result as { cleanupPending?: boolean }).cleanupPending
          ? "Profile photo removed. Its file is queued for cleanup."
          : "Profile photo removed.",
    ).finally(() => setPhotoAction(""));
  };

  return (
    <section className="grid content-start gap-[0.85rem] min-w-0 rounded-[4px] border border-border bg-surface p-4 [&>h2]:m-0 [&>h2]:text-[1.2rem]" aria-labelledby="profile-photo-title">
      <h2 className="font-mono font-medium leading-[1.25] text-text mt-0 mb-4 text-xl" id="profile-photo-title">Profile photo</h2>
      <div className="grid justify-items-start gap-3">
        <img className="h-40 w-32 rounded-[4px] border border-border object-cover" src={photoUrl} alt="Portrait of Tekeste Birhanu" onError={(event) => { event.currentTarget.src = "/profile-placeholder.jpg"; }} />
        <div className="flex items-center justify-start gap-2">
          <label className="relative inline-flex min-h-11 items-center overflow-hidden rounded-[4px] border border-accent px-4 py-[0.55rem] font-mono text-accent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] focus-within:outline-2 focus-within:outline-accent focus-within:outline-offset-[3px]">
            <span>Upload</span>
            <input className="absolute inset-0 h-full w-full cursor-pointer opacity-0" aria-label="Upload profile photo" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || Boolean(photoAction)} onChange={(event) => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (file) upload(file); }} />
          </label>
          {storagePath && <button className="grid h-11 w-11 place-items-center rounded-[4px] border border-accent bg-transparent text-error hover:bg-[color-mix(in_srgb,var(--color-error)_14%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed" type="button" disabled={busy || Boolean(photoAction)} onClick={() => void remove()} aria-label="Remove profile photo" title="Remove photo"><AdminIcon name="trash" /></button>}
        </div>
        {photoAction && <p className="m-0 text-muted" role="status" aria-live="polite">{photoAction}</p>}
      </div>
      {cleanupPending > 0 && <p className="m-0 text-muted" role="status">{cleanupPending} old profile image {cleanupPending === 1 ? "file is" : "files are"} still queued for cleanup. <button className="border-0 bg-transparent p-0 font-mono text-accent underline cursor-pointer" type="button" disabled={busy || fetching} onClick={onRetry}>Retry cleanup</button></p>}
    </section>
  );
}
