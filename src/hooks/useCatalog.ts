import { useCallback, useEffect, useState } from "react";

import type { Category, Plan, Service } from "@/domain/entities";
import {
  listCatalogServices,
  listCategories,
  listServicePlans,
  listVariableCategories,
} from "@/services/catalog";

export interface UseCatalogResult {
  categories: Category[];
  variableCategories: Category[];
  services: Service[];
  isLoading: boolean;
  error: Error | null;
  loadPlansForService: (serviceId: string) => Promise<Plan[]>;
}

export function useCatalog(): UseCatalogResult {
  const [categories, setCategories] = useState<Category[]>([]);
  const [variableCategories, setVariableCategories] = useState<Category[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      try {
        const [allCats, varCats, allServices] = await Promise.all([
          listCategories(),
          listVariableCategories(),
          listCatalogServices(),
        ]);

        if (isMounted) {
          setCategories(allCats);
          setVariableCategories(varCats);
          setServices(allServices);
          setError(null);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error
              ? err
              : new Error("Não foi possível carregar categorias e serviços."),
          );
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

  const loadPlansForService = useCallback(async (serviceId: string) => {
    return listServicePlans(serviceId);
  }, []);

  return {
    categories,
    variableCategories,
    services,
    isLoading,
    error,
    loadPlansForService,
  };
}
