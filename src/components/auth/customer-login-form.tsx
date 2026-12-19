"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowRight, LoaderCircle, LockKeyhole } from "lucide-react";
import {
  signInCustomer,
  type CustomerLoginState,
} from "@/app/actions/customer-login";

const initialState: CustomerLoginState = {};
const emptyCredentials = { email: "", password: "" };

const fieldClassName =
  "border-border bg-background focus:border-primary focus-visible:outline-primary/30 mt-2 w-full rounded-xl border px-4 py-3 text-base outline-none transition-colors focus-visible:outline-2";

export function CustomerLoginForm() {
  const [credentials, setCredentials] = useState(emptyCredentials);
  const [state, action, pending] = useActionState(
    async (previousState: CustomerLoginState, formData: FormData) => {
      const result = await signInCustomer(previousState, formData);
      setCredentials((current) => ({ ...current, password: "" }));
      return result;
    },
    initialState,
  );

  const emailError = state.fieldErrors?.email?.[0];
  const passwordError = state.fieldErrors?.password?.[0];

  return (
    <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16">
      <section>
        <h1 className="max-w-xl font-serif text-4xl leading-tight text-balance sm:text-5xl">
          Welcome back to RasoiGo.
        </h1>
        <p className="text-muted-foreground mt-4 max-w-lg leading-relaxed">
          Sign in to continue to your customer account.
        </p>

        <form
          action={action}
          aria-busy={pending}
          className="mt-8 max-w-lg space-y-5"
        >
          {state.message && (
            <p
              role="alert"
              className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm leading-relaxed text-red-900"
            >
              {state.message}
            </p>
          )}

          <div>
            <label htmlFor="email" className="text-sm font-bold">
              Email address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={credentials.email}
              required
              maxLength={254}
              aria-invalid={Boolean(emailError)}
              aria-describedby={emailError ? "email-error" : undefined}
              className={fieldClassName}
              onChange={(event) =>
                setCredentials((current) => ({
                  ...current,
                  email: event.target.value,
                }))
              }
            />
            {emailError && (
              <p id="email-error" className="mt-1 text-sm text-red-800">
                {emailError}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="password" className="text-sm font-bold">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={credentials.password}
              required
              maxLength={128}
              aria-invalid={Boolean(passwordError)}
              aria-describedby={passwordError ? "password-error" : undefined}
              className={fieldClassName}
              onChange={(event) =>
                setCredentials((current) => ({
                  ...current,
                  password: event.target.value,
                }))
              }
            />
            {passwordError && (
              <p id="password-error" className="mt-1 text-sm text-red-800">
                {passwordError}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={pending}
            className="bg-primary text-on-primary hover:bg-foreground focus-visible:outline-primary/50 inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-4 font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-wait disabled:opacity-70"
          >
            {pending ? (
              <>
                Signing you in
                <LoaderCircle
                  size={18}
                  aria-hidden="true"
                  className="animate-spin"
                />
              </>
            ) : (
              <>
                Sign in
                <ArrowRight size={18} aria-hidden="true" />
              </>
            )}
          </button>
        </form>

        <p className="text-muted-foreground mt-5 text-sm">
          New to RasoiGo?{" "}
          <Link
            href="/register"
            className="text-primary font-bold underline underline-offset-4"
          >
            Create an account
          </Link>
        </p>
      </section>

      <aside className="bg-primary text-on-primary rounded-[2rem] p-7 sm:p-10 lg:p-12">
        <span className="bg-background/15 grid size-12 place-items-center rounded-2xl">
          <LockKeyhole size={22} aria-hidden="true" />
        </span>
        <h2 className="mt-7 max-w-md font-serif text-3xl leading-tight sm:text-4xl">
          Your home. Your kitchen. Your cook.
        </h2>
        <p className="text-on-primary-soft mt-5 leading-relaxed">
          Your customer account is ready when you are. Booking features are
          still being built.
        </p>
      </aside>
    </div>
  );
}
