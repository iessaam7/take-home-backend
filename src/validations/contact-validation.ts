import { z } from 'zod';

export const ContactSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.email('Invalid email format'),
});

export const ContactImportRequestSchema = z.object({
  source: z.string().min(1, 'Source is required'),
  data: z.array(ContactSchema).min(1, 'At least one contact is required'),
});

export type ContactImportRequest = z.infer<typeof ContactImportRequestSchema>;