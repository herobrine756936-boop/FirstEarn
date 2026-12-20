import { z } from "zod";
export const skillsSchema = z.array(z.enum(["html", "css", "javascript"])).max(3)
  .refine(values => new Set(values).size === values.length, "Skills must be distinct.");
export const loginSchema = z.object({ email: z.email(), password: z.string().min(1).max(1024) }).strict();
export const profileSchema = z.object({ skills: skillsSchema }).strict();
export const newGigSchema = z.object({
  title: z.string().trim().min(1), description: z.string().trim().min(1),
  amountInr: z.number().int().positive().max(2147483647),
  skills: skillsSchema.refine(values => values.length > 0, "At least one skill is required."),
  firstOnly: z.boolean(),
}).strict();
export const emptySchema = z.object({}).strict();
export async function body<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  return schema.parse(await request.json());
}
