import { z } from "zod";

export function sanitizeText(input: string, maxLen = 2000): string {
  return input
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, maxLen);
}

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, limit = 30, windowMs = 60_000): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1 };
  }
  if (entry.count >= limit) {
    return { allowed: false, remaining: 0 };
  }
  entry.count += 1;
  return { allowed: true, remaining: limit - entry.count };
}

export const registerSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(8).max(128),
  firstName: z.string().min(1).max(80),
  lastName: z.string().min(1).max(80),
  phone: z.string().max(30).optional(),
});

export const loginSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(1).max(128),
});

export const addressSchema = z.object({
  label: z.string().max(60).optional(),
  firstName: z.string().min(1).max(80),
  lastName: z.string().min(1).max(80),
  company: z.string().max(120).optional(),
  line1: z.string().min(2).max(200),
  line2: z.string().max(200).optional(),
  city: z.string().min(1).max(100),
  state: z.string().min(1).max(100),
  postalCode: z.string().min(2).max(30),
  country: z.string().min(2).max(80).default("US"),
  phone: z.string().max(30).optional(),
  isDefault: z.boolean().optional(),
});

export const checkoutSchema = z.object({
  email: z.string().email().max(255),
  phone: z.string().min(5).max(30),
  shippingAddress: addressSchema,
  billingSameAsShipping: z.boolean().default(true),
  billingAddress: addressSchema.optional(),
  shippingMethod: z.enum(["standard", "express"]).default("standard"),
  couponCode: z.string().max(40).optional(),
  paymentMethod: z.enum(["card", "sandbox"]).default("card"),
  notes: z.string().max(500).optional(),
});

export const reviewSchema = z.object({
  productId: z.string().min(1),
  authorName: z.string().min(1).max(80),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(120).optional(),
  body: z.string().min(5).max(2000),
  fitFeedback: z.enum(["RUNS_SMALL", "TRUE_TO_SIZE", "RUNS_LARGE"]).default("TRUE_TO_SIZE"),
});
