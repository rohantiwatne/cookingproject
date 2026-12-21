"use server";

export type CustomerRegistrationState = {
  status?: "error" | "success";
  message?: string;
  fieldErrors?: Partial<
    Record<
      "fullName" | "email" | "password" | "confirmPassword",
      string[] | undefined
    >
  >;
};

export async function registerCustomer(
  _previousState: CustomerRegistrationState,
  _formData: FormData,
): Promise<CustomerRegistrationState> {
  void _previousState;
  void _formData;
  return {
    status: "error",
    message:
      "Customer registration now uses phone verification. Reload and try again.",
  };
}
