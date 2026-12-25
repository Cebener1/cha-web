import { z } from 'zod';

export const enquirySchema = z.object({
  parent_name: z.string().trim().min(2, 'Please enter the parent or guardian name.').max(200),
  phone: z
    .string()
    .trim()
    .min(7, 'Please enter a valid phone number.')
    .max(40)
    .regex(/^[0-9+()\-\s]+$/, 'Please enter a valid phone number.'),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address.')
    .max(320)
    .optional()
    .or(z.literal('')),
  student_name: z.string().trim().min(2, "Please enter the student's name.").max(200),
  intended_class: z.string().trim().max(120).optional().or(z.literal('')),
  message: z.string().trim().max(4000).optional().or(z.literal('')),
  // Honeypot: hidden field humans never fill. Non-empty values are silently discarded by the API.
  website: z.string().max(500).optional(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(200),
  email: z.string().trim().email('Please enter a valid email address.').max(320),
  phone: z
    .string()
    .trim()
    .max(40)
    .regex(/^[0-9+()\-\s]*$/, 'Please enter a valid phone number.')
    .optional()
    .or(z.literal('')),
  subject: z.string().trim().max(200).optional().or(z.literal('')),
  message: z.string().trim().min(5, 'Please enter a message.').max(5000),
  website: z.string().max(500).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

export const ROLE_VALUES = [
  'super_admin',
  'website_admin',
  'content_editor',
  'school_admin',
  'registrar',
  'accountant',
  'teacher',
  'librarian',
  'parent',
  'student',
] as const;

export const roleSchema = z.enum(ROLE_VALUES);
export const portalRoleSchema = z.enum([
  'school_admin',
  'registrar',
  'accountant',
  'teacher',
  'librarian',
  'parent',
  'student',
]);

export const newsSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug can only contain lowercase letters, numbers and hyphens.'),
  title: z.string().trim().min(2).max(240),
  excerpt: z.string().trim().max(600).optional().or(z.literal('')),
  body: z.string().trim().max(60000).optional().or(z.literal('')),
  category: z.string().trim().max(80).optional().or(z.literal('')),
  status: z.enum(['draft', 'scheduled', 'published']),
});
