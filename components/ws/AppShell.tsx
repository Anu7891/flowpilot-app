'use client';
import { ReactNode } from 'react';
import Sidebar from './Sidebar';
import { ToastProvider } from './ui';
import { DateFormatProvider } from './dateContext';

export default function AppShell({ slug, children }: { slug: string; children: ReactNode }) {
  return (
    <ToastProvider>
      <DateFormatProvider slug={slug}>
      <div className="pg-flow pg-ws shell">
        <Sidebar slug={slug} />
        <main className="main">{children}</main>
      </div>
      </DateFormatProvider>
    </ToastProvider>
  );
}
