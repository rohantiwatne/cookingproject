"use client";

import { useActionState, useState } from "react";
import { LoaderCircle, Save } from "lucide-react";
import {
  updateCustomerProfile,
  type CustomerProfileState,
} from "@/app/actions/customer-profile";

const initialState: CustomerProfileState = {};

const fieldClassName =
  "border-border bg-background focus:border-primary focus-visible:outline-primary/30 mt-2 w-full rounded-xl border px-4 py-3 text-base outline-none transition-colors focus-visible:outline-2";

export function CustomerProfileForm({
  initialFullName,
  email,
}: {
  initialFullName: string;
  email: string | null;
}) {
  const [fullName, setFullName] = useState(initialFullName);
  const [state, action, pending] = useActionState(
    updateCustomerProfile,
    initialState,
  );
  const fullNameError = state.fieldErrors?.fullName?.[0];

  return (
    <div className="mt-8 max-w-lg">
      <p className="text-muted-foreground leading-relaxed">
        Review your name, then continue to your customer dashboard.
      </p>

      <form action={action} aria-busy={pending} className="mt-6 space-y-5">
        {state.message && (
          <p
            role={state.status === "error" ? "alert" : "status"}
            className={`rounded-xl border px-4 py-3 text-sm leading-relaxed ${
              state.status === "error"
                ? "border-red-300 bg-red-50 text-red-900"
                : "border-primary/30 bg-card text-foreground"
            }`}
          >
            {state.message}
          </p>
        )}

        <div>
          <label htmlFor="fullName" className="text-sm font-bold">
            Your name
          </label>
          <input
            id="fullName"
            name="fullName"
            type="text"
            autoComplete="name"
            value={fullName}
            required
            minLength={2}
            maxLength={100}
            aria-invalid={Boolean(fullNameError)}
            aria-describedby={fullNameError ? "fullName-error" : undefined}
            className={fieldClassName}
            onChange={(event) => setFullName(event.target.value)}
          />
          {fullNameError && (
            <p id="fullName-error" className="mt-1 text-sm text-red-800">
              {fullNameError}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="sign-in-method" className="text-sm font-bold">
            {email ? "Email address" : "Sign-in method"}
          </label>
          <input
            id="sign-in-method"
            type={email ? "email" : "text"}
            value={email ?? "Mobile number"}
            readOnly
            aria-describedby="sign-in-method-note"
            className={`${fieldClassName} bg-muted text-muted-foreground`}
          />
          <p
            id="sign-in-method-note"
            className="text-muted-foreground mt-1 text-sm leading-relaxed"
          >
            {email
              ? "This email is used to sign in and can’t be changed here."
              : "You sign in with a one-time code sent to your WhatsApp."}
          </p>
        </div>

        <button
          type="submit"
          disabled={pending}
          className="bg-primary text-on-primary hover:bg-foreground focus-visible:outline-primary/50 inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-wait disabled:opacity-70"
        >
          {pending ? (
            <>
              Saving changes
              <LoaderCircle
                size={18}
                aria-hidden="true"
                className="animate-spin"
              />
            </>
          ) : (
            <>
              Save changes
              <Save size={18} aria-hidden="true" />
            </>
          )}
        </button>
      </form>
    </div>
  );
}
