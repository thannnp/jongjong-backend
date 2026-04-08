import { z } from 'zod';
import { PermissionScope } from '@/app/generated/prisma/enums'; 

const scopes = Object.values(PermissionScope) as [string, ...string[]];

export const permissionSchema = z.object({
  scope: z.enum(scopes, "Scope must be either 'platform' or 'merchant'"),
  slug: z
    .string()
    .min(3, 'Slug must be at least 3 characters')
    .regex(
      /^[a-z0-9._]+$/,
      'Slug allows only lowercase, numbers, dots (.), and underscores (_)',
    ),
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional().nullable(),
});

// Type for Update (all fields optional)
export const updatePermissionSchema = permissionSchema.partial();
