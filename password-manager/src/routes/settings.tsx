import { createFileRoute } from '@tanstack/react-router'
import SettingsPage from '../pages/SettingsPage'
import { z } from 'zod'

const settingsSearchSchema = z.object({
  section: z.string().optional().default('security'),
})

export const Route = createFileRoute('/settings')({
  validateSearch: settingsSearchSchema,
  component: SettingsPage,
})