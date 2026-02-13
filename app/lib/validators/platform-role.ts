import { z } from 'zod';

export const platformRoleSchema = z.object({
  name: z.string().min(1, "Role name is required"),
  description: z.string().optional().nullable(),
  
  // Array of Permission ID (Int)
  // .optional() if not want to update permission
  permissionIds: z.array(z.number().int()).optional(), 
});

// Schema for Update (Partial)
export const updatePlatformRoleSchema = platformRoleSchema.partial();