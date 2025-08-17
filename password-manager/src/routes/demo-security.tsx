import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/demo-security')({
  component: () => <div>SecuritySettingsPage</div>,
});
