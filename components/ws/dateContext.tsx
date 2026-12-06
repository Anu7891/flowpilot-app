'use client';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { formatDueDate, formatMoment, toDateFormat, type DateFormat } from '@/src/shared/dateFormat';
import { useSettings } from './hooks';

type Fmt = { day: (iso: string, withYear?: boolean) => string; moment: (iso: string) => string };

const build = (format: DateFormat, tz: string): Fmt => ({
  day: (iso, withYear = true) => formatDueDate(iso, format, withYear),
  moment: (iso) => formatMoment(iso, tz, format),
});
const Ctx = createContext<Fmt>(build('DD MMM YYYY', 'UTC'));

/** Formats dates with the workspace's dateFormat + timezone settings. */
export const useDateFormat = () => useContext(Ctx);

export function DateFormatProvider({ slug, children }: { slug: string; children: ReactNode }) {
  const { data } = useSettings(slug);
  const value = useMemo(() => build(toDateFormat(data?.dateFormat), data?.timezone ?? 'UTC'), [data?.dateFormat, data?.timezone]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
