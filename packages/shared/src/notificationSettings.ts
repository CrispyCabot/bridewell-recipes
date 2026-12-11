import { z } from 'zod';

export const NotificationSettingsSchema = z.object({
  myRecipes: z.boolean(),
  replies: z.boolean(),
  monthlyDigest: z.boolean(),
  everything: z.boolean(),
  phoneInsteadOfEmail: z.boolean(),
});

export type NotificationSettings = z.infer<typeof NotificationSettingsSchema>;

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  myRecipes: true,
  replies: true,
  monthlyDigest: true,
  everything: false,
  phoneInsteadOfEmail: false,
};
