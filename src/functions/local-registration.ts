import { createServerFn } from "@tanstack/react-start";
import { registrationSchema } from "@/config/registration";

export const submitLocalApplication = createServerFn({ method: "POST" })
  .validator(registrationSchema)
  .handler(async ({ data }) => {
    if (!import.meta.env.DEV)
      throw new Error("The test registration endpoint is available only in development.");
    const { saveLocalRegistration } = await import("@/services/local-registration.server");
    return saveLocalRegistration(data);
  });
