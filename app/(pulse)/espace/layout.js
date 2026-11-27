'use client';
// Espace personnel : toutes les pages sous /espace exigent une session valide (KAN-65, KAN-70).
import { SessionProvider } from '@/components/pulse/SessionProvider';
import { AppShell } from '@/components/pulse/AppShell';

export default function EspaceLayout({ children }) {
  return (
    <SessionProvider>
      <AppShell>{children}</AppShell>
    </SessionProvider>
  );
}
