import { z } from "zod";

export const CONTACT_LIMITS = {
  nameMin: 2,
  nameMax: 80,
  emailMax: 254,
  companyMax: 100,
  messageMin: 20,
  messageMax: 3000,
  honeypotMax: 200,
  tokenMax: 2000,
  maxBodyBytes: 12_000,
} as const;

const nameSchema = z
  .string()
  .trim()
  .min(CONTACT_LIMITS.nameMin, "Please enter your name.")
  .max(CONTACT_LIMITS.nameMax, "Name must be 80 characters or fewer.");

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(CONTACT_LIMITS.emailMax, "Email must be 254 characters or fewer.")
  .pipe(z.email({ error: "Enter a valid email address." }));

const companySchema = z
  .string()
  .trim()
  .max(CONTACT_LIMITS.companyMax, "Company or role must be 100 characters or fewer.")
  .optional()
  .default("");

const messageSchema = z
  .string()
  .trim()
  .min(
    CONTACT_LIMITS.messageMin,
    "Please include at least 20 characters so Mahesh has enough context.",
  )
  .max(
    CONTACT_LIMITS.messageMax,
    "Message must be 3,000 characters or fewer.",
  );

/** Fields validated in the browser before the request is sent. */
export const contactFormSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  company: companySchema,
  message: messageSchema,
});

/** Full server payload, including anti-spam fields. */
export const contactRequestSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    company: companySchema,
    message: messageSchema,
    website: z.string().max(CONTACT_LIMITS.honeypotMax).optional().default(""),
    formToken: z
      .string()
      .trim()
      .min(10, "The form session is invalid. Please reload the page.")
      .max(CONTACT_LIMITS.tokenMax, "The form session is invalid."),
  })
  .strict();

export type ContactFormValues = z.input<typeof contactFormSchema>;
export type ContactFormData = z.output<typeof contactFormSchema>;
export type ContactRequestData = z.output<typeof contactRequestSchema>;

export type ContactFieldName = "name" | "email" | "company" | "message";

export function extractContactFieldErrors(
  issues: ReadonlyArray<{ path: ReadonlyArray<PropertyKey>; message: string }>,
): Partial<Record<ContactFieldName, string>> {
  const fields: Partial<Record<ContactFieldName, string>> = {};
  for (const issue of issues) {
    const key = issue.path[0];
    if (
      (key === "name" ||
        key === "email" ||
        key === "company" ||
        key === "message") &&
      !fields[key]
    ) {
      fields[key] = issue.message;
    }
  }
  return fields;
}
