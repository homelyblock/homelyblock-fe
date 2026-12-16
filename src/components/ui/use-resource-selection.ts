"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Single-row selection for toolbar CRUD.
 * Clears when the selected id leaves the current page/result set.
 */
export function useResourceSelection<T>(
  rows: T[],
  getRowId: (row: T) => string,
) {
  const [selected, setSelected] = useState<T | null>(null);
  const getRowIdRef = useRef(getRowId);
  getRowIdRef.current = getRowId;

  useEffect(() => {
    setSelected((current) => {
      if (!current) return null;
      const id = getRowIdRef.current(current);
      return rows.find((row) => getRowIdRef.current(row) === id) ?? null;
    });
  }, [rows]);

  const clearSelection = useCallback(() => setSelected(null), []);
  const selectedId = selected ? getRowIdRef.current(selected) : null;

  return {
    selected,
    selectedId,
    setSelected,
    clearSelection,
    hasSelection: selectedId !== null,
  };
}
