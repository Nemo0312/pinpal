import { useMemo } from 'react';
import type { CollectionName, RecordOf } from '@/db/collections';
import { useAppStore } from './index';

/** All records in a collection as an array (stable between renders until it changes). */
export function useCollection<C extends CollectionName>(collection: C): RecordOf<C>[] {
  const map = useAppStore((s) => s.data[collection]);
  return useMemo(() => Object.values(map) as RecordOf<C>[], [map]);
}

/** One record by id. */
export function useRecord<C extends CollectionName>(
  collection: C,
  id: string | undefined,
): RecordOf<C> | undefined {
  return useAppStore((s) => (id ? (s.data[collection][id] as RecordOf<C> | undefined) : undefined));
}
