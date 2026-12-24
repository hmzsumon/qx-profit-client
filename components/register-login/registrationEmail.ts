import { z } from "zod";

const message = "Use a valid @gmail.com address to register.";

export const registrationEmail = z
  .string()
  .trim()
  .toLowerCase()
  .email(message)
  .endsWith("@gmail.com", message);
