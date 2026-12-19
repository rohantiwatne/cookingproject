"use client";

import { useActionState, useState } from "react";
import { LoaderCircle, Pencil, Plus, Star, Trash2 } from "lucide-react";
import {
  addCustomerAddress,
  editCustomerAddress,
  makeCustomerAddressDefault,
  removeCustomerAddress,
  type CustomerAddressActionState,
} from "@/app/actions/customer-addresses";
import type { CustomerAddress } from "@/lib/database/customer-addresses";
import type { CustomerAddressField } from "@/lib/validation/customer-address";

const initialState: CustomerAddressActionState = {};
const emptyValues: AddressFormValues = {
  label: "",
  addressLine1: "",
  addressLine2: "",
  landmark: "",
  city: "",
  state: "",
  postalCode: "",
};

const fields: {
  name: CustomerAddressField;
  label: string;
  required: boolean;
  maxLength: number;
  autoComplete?: string;
  inputMode?: "numeric";
  wide?: boolean;
}[] = [
  { name: "label", label: "Address label", required: true, maxLength: 40 },
  {
    name: "addressLine1",
    label: "House, flat, or building",
    required: true,
    maxLength: 200,
    autoComplete: "address-line1",
    wide: true,
  },
  {
    name: "addressLine2",
    label: "Street or area",
    required: false,
    maxLength: 200,
    autoComplete: "address-line2",
    wide: true,
  },
  {
    name: "landmark",
    label: "Landmark",
    required: false,
    maxLength: 100,
    wide: true,
  },
  {
    name: "city",
    label: "City",
    required: true,
    maxLength: 100,
    autoComplete: "address-level2",
  },
  {
    name: "state",
    label: "State",
    required: true,
    maxLength: 100,
    autoComplete: "address-level1",
  },
  {
    name: "postalCode",
    label: "PIN code",
    required: true,
    maxLength: 6,
    autoComplete: "postal-code",
    inputMode: "numeric",
  },
];

type AddressFormValues = Record<CustomerAddressField, string>;

function valuesFromAddress(address: CustomerAddress): AddressFormValues {
  return {
    label: address.label,
    addressLine1: address.address_line_1,
    addressLine2: address.address_line_2 ?? "",
    landmark: address.landmark ?? "",
    city: address.city,
    state: address.state,
    postalCode: address.postal_code,
  };
}

function ActionMessage({ state }: { state: CustomerAddressActionState }) {
  if (!state.message) {
    return null;
  }

  return (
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
  );
}

function AddressForm({ address }: { address?: CustomerAddress }) {
  const [values, setValues] = useState(
    address ? valuesFromAddress(address) : emptyValues,
  );
  const serverAction = address
    ? editCustomerAddress.bind(null, address.id)
    : addCustomerAddress;
  const [state, action, pending] = useActionState(
    async (previousState: CustomerAddressActionState, formData: FormData) => {
      const result = await serverAction(previousState, formData);
      if (!address && result.status === "success") {
        setValues(emptyValues);
      }
      return result;
    },
    initialState,
  );
  const formId = address ? `address-${address.id}` : "new-address";

  return (
    <form action={action} aria-busy={pending} className="mt-5 space-y-5">
      <ActionMessage state={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        {fields.map((field) => {
          const fieldId = `${formId}-${field.name}`;
          const error = state.fieldErrors?.[field.name]?.[0];

          return (
            <div
              key={field.name}
              className={field.wide ? "sm:col-span-2" : undefined}
            >
              <label htmlFor={fieldId} className="text-sm font-bold">
                {field.label}
                {!field.required && (
                  <span className="text-muted-foreground font-normal">
                    {" "}
                    (optional)
                  </span>
                )}
              </label>
              <input
                id={fieldId}
                name={field.name}
                type="text"
                value={values[field.name]}
                required={field.required}
                maxLength={field.maxLength}
                autoComplete={field.autoComplete}
                inputMode={field.inputMode}
                pattern={field.name === "postalCode" ? "[0-9]{6}" : undefined}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${fieldId}-error` : undefined}
                className="border-border bg-background focus:border-primary focus-visible:outline-primary/30 mt-2 w-full rounded-xl border px-4 py-3 text-base transition-colors outline-none focus-visible:outline-2"
                onChange={(event) =>
                  setValues((current) => ({
                    ...current,
                    [field.name]: event.target.value,
                  }))
                }
              />
              {error && (
                <p
                  id={`${fieldId}-error`}
                  className="mt-1 text-sm text-red-800"
                >
                  {error}
                </p>
              )}
            </div>
          );
        })}
      </div>
      {!address && (
        <p className="text-muted-foreground text-sm leading-relaxed">
          We check PIN-code format only; this doesn’t confirm service
          availability yet.
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="bg-primary text-on-primary hover:bg-foreground focus-visible:outline-primary/50 inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? (
          <>
            Saving address
            <LoaderCircle
              size={18}
              aria-hidden="true"
              className="animate-spin"
            />
          </>
        ) : address ? (
          <>
            Save changes
            <Pencil size={18} aria-hidden="true" />
          </>
        ) : (
          <>
            Add address
            <Plus size={18} aria-hidden="true" />
          </>
        )}
      </button>
    </form>
  );
}

function AddressCard({ address }: { address: CustomerAddress }) {
  const [defaultState, defaultAction, defaultPending] = useActionState(
    makeCustomerAddressDefault.bind(null, address.id),
    initialState,
  );
  const [deleteState, deleteAction, deletePending] = useActionState(
    removeCustomerAddress.bind(null, address.id),
    initialState,
  );

  return (
    <li>
      <article
        aria-labelledby={`address-title-${address.id}`}
        className="border-border bg-background rounded-2xl border p-5 sm:p-6"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h3
                id={`address-title-${address.id}`}
                className="text-lg font-bold"
              >
                {address.label}
              </h3>
              {address.is_default && (
                <span className="bg-muted text-primary inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold">
                  <Star size={13} aria-hidden="true" />
                  Default
                </span>
              )}
            </div>
            <div className="text-muted-foreground mt-3 space-y-1 text-sm leading-relaxed">
              <p>{address.address_line_1}</p>
              {address.address_line_2 && <p>{address.address_line_2}</p>}
              {address.landmark && <p>Near {address.landmark}</p>}
              <p>
                {address.city}, {address.state} {address.postal_code}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-3">
            {!address.is_default && (
              <form action={defaultAction} aria-busy={defaultPending}>
                <button
                  type="submit"
                  disabled={defaultPending}
                  className="text-primary hover:text-foreground text-sm font-bold underline underline-offset-4 disabled:cursor-wait disabled:opacity-70"
                >
                  {defaultPending ? "Updating…" : "Make default"}
                </button>
              </form>
            )}
            <details>
              <summary className="text-primary hover:text-foreground cursor-pointer text-sm font-bold underline underline-offset-4">
                Edit
              </summary>
              <AddressForm address={address} />
            </details>
            <form
              action={deleteAction}
              aria-busy={deletePending}
              onSubmit={(event) => {
                if (!window.confirm(`Delete "${address.label}"?`)) {
                  event.preventDefault();
                }
              }}
            >
              <button
                type="submit"
                disabled={deletePending}
                className="text-muted-foreground inline-flex items-center gap-1 text-sm font-bold hover:text-red-800 disabled:cursor-wait disabled:opacity-70"
              >
                <Trash2 size={15} aria-hidden="true" />
                {deletePending ? "Deleting" : "Delete"}
              </button>
            </form>
          </div>
        </div>
        <div className="mt-4 space-y-2">
          <ActionMessage state={defaultState} />
          <ActionMessage state={deleteState} />
        </div>
      </article>
    </li>
  );
}

export function CustomerAddressBook({
  addresses,
}: {
  addresses: CustomerAddress[];
}) {
  return (
    <div className="mt-8 max-w-3xl space-y-10">
      <section aria-labelledby="add-address-heading">
        <h2 id="add-address-heading" className="font-serif text-2xl">
          Add an address
        </h2>
        <p className="text-muted-foreground mt-2 leading-relaxed">
          Save a home or workplace for future cooking visits.
        </p>
        <AddressForm />
      </section>

      <section aria-labelledby="saved-addresses-heading">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="saved-addresses-heading" className="font-serif text-2xl">
            Saved addresses
          </h2>
          {addresses.length > 0 && (
            <span className="text-muted-foreground text-sm">
              {addresses.length}{" "}
              {addresses.length === 1 ? "address" : "addresses"}
            </span>
          )}
        </div>
        {addresses.length === 0 ? (
          <p className="text-muted-foreground mt-3 leading-relaxed">
            No saved addresses yet. Add one above to get started.
          </p>
        ) : (
          <ul className="mt-5 space-y-4">
            {addresses.map((address) => (
              <AddressCard key={address.id} address={address} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
