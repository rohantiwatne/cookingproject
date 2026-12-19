"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, LoaderCircle, LockKeyhole } from "lucide-react";
import {
  registerCustomer,
  type CustomerRegistrationState,
} from "@/app/actions/customer-registration";

const initialState: CustomerRegistrationState = {};
const emptyFormValues = {
  fullName: "",
  email: "",
  password: "",
  confirmPassword: "",
};

const fieldClassName =
  "border-border bg-background focus:border-primary focus-visible:outline-primary/30 mt-2 w-full rounded-xl border px-4 py-3 text-base outline-none transition-colors focus-visible:outline-2";

export function CustomerRegistrationForm() {
  const [formValues, setFormValues] = useState(emptyFormValues);
  const [state, action, pending] = useActionState(
    async (previousState: CustomerRegistrationState, formData: FormData) => {
      const result = await registerCustomer(previousState, formData);
      if (result.status === "success") {
        setFormValues(emptyFormValues);
      }
      return result;
    },
    initialState,
  );

  const fullNameError = state.fieldErrors?.fullName?.[0];
  const emailError = state.fieldErrors?.email?.[0];
  const passwordError = state.fieldErrors?.password?.[0];
  const confirmPasswordError = state.fieldErrors?.confirmPassword?.[0];

  return (
    <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16">
      <section>
        <p className="text-accent text-xs font-bold tracking-[0.18em] uppercase">
          Your home, made easier
        </p>
        <h1 className="mt-4 max-w-xl font-serif text-4xl leading-tight text-balance sm:text-5xl">
          Let’s find what works for your home.
        </h1>
        <p className="text-muted-foreground mt-4 max-w-lg leading-relaxed">
          Create a customer account to get started. You can add your phone and
          home details later.
        </p>

        <form
          action={action}
          aria-busy={pending}
          className="mt-8 max-w-lg space-y-5"
        >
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
              value={formValues.fullName}
              required
              minLength={2}
              maxLength={100}
              aria-invalid={Boolean(fullNameError)}
              aria-describedby={fullNameError ? "fullName-error" : undefined}
              className={fieldClassName}
              onChange={(event) =>
                setFormValues((values) => ({
                  ...values,
                  fullName: event.target.value,
                }))
              }
            />
            {fullNameError && (
              <p id="fullName-error" className="mt-1 text-sm text-red-800">
                {fullNameError}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="email" className="text-sm font-bold">
              Email address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={formValues.email}
              required
              maxLength={254}
              aria-invalid={Boolean(emailError)}
              aria-describedby={emailError ? "email-error" : undefined}
              className={fieldClassName}
              onChange={(event) =>
                setFormValues((values) => ({
                  ...values,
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
              autoComplete="new-password"
              value={formValues.password}
              required
              minLength={8}
              maxLength={128}
              aria-invalid={Boolean(passwordError)}
              aria-describedby={
                passwordError ? "password-error" : "password-hint"
              }
              className={fieldClassName}
              onChange={(event) =>
                setFormValues((values) => ({
                  ...values,
                  password: event.target.value,
                }))
              }
            />
            <p
              id={passwordError ? "password-error" : "password-hint"}
              className={`mt-1 text-sm ${passwordError ? "text-red-800" : "text-muted-foreground"}`}
            >
              {passwordError ?? "Use at least 8 characters."}
            </p>
          </div>

          <div>
            <label htmlFor="confirmPassword" className="text-sm font-bold">
              Confirm password
            </label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              value={formValues.confirmPassword}
              required
              maxLength={128}
              aria-invalid={Boolean(confirmPasswordError)}
              aria-describedby={
                confirmPasswordError ? "confirmPassword-error" : undefined
              }
              className={fieldClassName}
              onChange={(event) =>
                setFormValues((values) => ({
                  ...values,
                  confirmPassword: event.target.value,
                }))
              }
            />
            {confirmPasswordError && (
              <p
                id="confirmPassword-error"
                className="mt-1 text-sm text-red-800"
              >
                {confirmPasswordError}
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
                Creating your account
                <LoaderCircle
                  size={18}
                  aria-hidden="true"
                  className="animate-spin"
                />
              </>
            ) : (
              <>
                Create customer account
                <ArrowRight size={18} aria-hidden="true" />
              </>
            )}
          </button>
        </form>

        <p className="text-muted-foreground mt-5 text-sm">
          Already have an account?{" "}
          <Link
            href="/login"
            className="text-primary font-bold underline underline-offset-4"
          >
            Sign in
          </Link>
        </p>
      </section>

      <aside className="bg-primary text-on-primary rounded-[2rem] p-7 sm:p-10 lg:p-12">
        <span className="bg-background/15 grid size-12 place-items-center rounded-2xl">
          <LockKeyhole size={22} aria-hidden="true" />
        </span>
        <h2 className="mt-7 max-w-md font-serif text-3xl leading-tight sm:text-4xl">
          A simple first step toward home-cooked meals.
        </h2>
        <ul className="text-on-primary-soft mt-7 space-y-4 text-sm leading-relaxed">
          <li className="flex items-start gap-3">
            <Check size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
            Your account details are stored securely.
          </li>
          <li className="flex items-start gap-3">
            <Check size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
            Your groceries stay yours.
          </li>
          <li className="flex items-start gap-3">
            <Check size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
            RasoiGo is starting in Pune.
          </li>
        </ul>
        <p className="text-on-primary-subtle border-background/20 mt-8 border-t pt-5 text-sm leading-relaxed">
          Bookings and payments aren’t active yet. This step creates your
          customer account only.
        </p>
      </aside>
    </div>
  );
}
