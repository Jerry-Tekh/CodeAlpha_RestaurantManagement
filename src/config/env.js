import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

export const env = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4002),
  MONGODB_URI: z.string().min(1)
}).parse(process.env);
