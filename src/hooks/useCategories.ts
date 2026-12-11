import { useCallback, useEffect, useState } from "react";

import type { Category } from "@/domain/entities";
import { listCategories } from "@/services/catalog";

export interface UseCategoriesResult {
  categories: Category[];
  isLoading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
}

export function useCategories(): UseCategoriesResult {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await listCategories();
      setCategories(data);
    } catch (err) {
      const normalized =
        err instanceof Error
          ? err
          : new Error("Não foi possível carregar as categorias.");
      setError(normalized);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      try {
        const data = await listCategories();
        if (isMounted) {
          setCategories(data);
          setError(null);
        }
      } catch (err) {
        if (isMounted) {
          const normalized =
            err instanceof Error
              ? err
              : new Error("Não foi possível carregar as categorias.");
          setError(normalized);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void load();

    return () => {
      isMounted = false;
    };
  }, []);

  return {
    categories,
    isLoading,
    error,
    refresh,
  };
}
