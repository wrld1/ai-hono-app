import { z } from "zod";
import type { UserInfo } from "../types/food-analyze.types.js";

export const userInfoSchema: z.ZodType<UserInfo> = z.object({
  age: z.string().optional(),
  gender: z.string().optional(),
  allergies: z.array(z.string()).optional(),
  concerns: z.array(z.string()).optional(),
});
