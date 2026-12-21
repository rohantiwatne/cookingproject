"use client";

import { useActionState } from "react";
import { LoaderCircle, Save, UserRound } from "lucide-react";
import { updateCookProfile } from "@/app/actions/cook-portal";
import type { Database } from "@/types/database";

type CookProfile = Database["public"]["Tables"]["cook_profiles"]["Row"];

type CookProfileSettingsProps = {
  profile: Pick<CookProfile, "display_name" | "experience_years" | "bio">;
};

export function CookProfileSettings({ profile }: CookProfileSettingsProps) {
  const [state, action, pending] = useActionState(updateCookProfile, {});

  return (
    <form
      action={action}
      className="border-border bg-card mt-8 max-w-3xl space-y-5 rounded-2xl border p-5 sm:p-7"
    >
      <div className="flex items-start gap-4">
        <span className="bg-sage-soft text-primary grid size-11 shrink-0 place-items-center rounded-full">
          <UserRound size={20} aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-serif text-2xl">Public cook profile</h2>
          <p className="text-muted-foreground mt-1 text-sm leading-relaxed">
            Customers see this information during cook selection.
          </p>
        </div>
      </div>

      {state.message && (
        <p
          role={state.status === "error" ? "alert" : "status"}
          className={`rounded-xl border px-4 py-3 text-sm ${
            state.status === "error"
              ? "border-red-300 bg-red-50 text-red-900"
              : "border-primary/20 bg-sage-soft/35"
          }`}
        >
          {state.message}
        </p>
      )}

      <div>
        <label htmlFor="cook-full-name" className="text-sm font-bold">
          Display name
        </label>
        <input
          id="cook-full-name"
          name="fullName"
          defaultValue={profile.display_name}
          required
          minLength={2}
          maxLength={100}
          autoComplete="name"
          className="border-border bg-background focus:border-primary mt-2 min-h-12 w-full rounded-xl border px-4 py-3 outline-none"
        />
      </div>

      <div className="max-w-xs">
        <label htmlFor="cook-experience" className="text-sm font-bold">
          Years of experience{" "}
          <span className="text-muted-foreground font-normal">(optional)</span>
        </label>
        <input
          id="cook-experience"
          name="experienceYears"
          type="number"
          min={0}
          max={60}
          inputMode="numeric"
          defaultValue={profile.experience_years ?? ""}
          className="border-border bg-background focus:border-primary mt-2 min-h-12 w-full rounded-xl border px-4 py-3 outline-none"
        />
      </div>

      <div>
        <label htmlFor="cook-bio" className="text-sm font-bold">
          Introduction{" "}
          <span className="text-muted-foreground font-normal">(optional)</span>
        </label>
        <textarea
          id="cook-bio"
          name="bio"
          rows={5}
          maxLength={1000}
          defaultValue={profile.bio ?? ""}
          placeholder="Tell customers about your cooking experience and specialties."
          className="border-border bg-background focus:border-primary mt-2 w-full resize-y rounded-xl border px-4 py-3 outline-none"
        />
        <p className="text-muted-foreground mt-1 text-sm">
          Do not include your phone number, email, or home address.
        </p>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="bg-primary text-primary-foreground inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-3 font-bold disabled:opacity-60"
      >
        {pending ? (
          <LoaderCircle className="animate-spin" size={17} aria-hidden="true" />
        ) : (
          <Save size={17} aria-hidden="true" />
        )}
        {pending ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}
