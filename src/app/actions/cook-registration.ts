"use server";

export type CookRegistrationState = {
  status?: "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export async function registerCook(
  _previousState: CookRegistrationState,
  _formData: FormData,
): Promise<CookRegistrationState> {
  void _previousState;
  void _formData;
  return {
    status: "error",
    message:
      "Cook registration now uses phone verification. Reload and try again.",
  };
}
