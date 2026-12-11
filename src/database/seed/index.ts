import { runInTransaction } from "@/database/client";
import type { DatabaseConnection } from "@/database/types";
import {
  CATEGORY_TYPE,
  type CategoryType,
} from "@/domain/constants/expense";

export interface SeedCategory {
  id: string;
  name: string;
  type: CategoryType;
}

export interface SeedService {
  id: string;
  name: string;
  categoryId: string;
  isCustom: boolean;
}

export interface SeedPlan {
  id: string;
  serviceId: string;
  name: string;
  defaultAmountCents: number;
}

export const CATEGORY_IDS = {
  SUPERMERCADO: "cat_supermercado",
  ALIMENTACAO: "cat_alimentacao",
  TRANSPORTE: "cat_transporte",
  LAZER: "cat_lazer",
  EDUCACAO: "cat_educacao",
  CONTAS_CONSUMO: "cat_contas_consumo",
  ASSINATURAS: "cat_assinaturas",
  STREAMING: "cat_streaming",
} as const;

export const CUSTOM_SERVICE_ID = "srv_custom";

export const SEED_CATEGORIES: readonly SeedCategory[] = [
  {
    id: CATEGORY_IDS.SUPERMERCADO,
    name: "Supermercado",
    type: CATEGORY_TYPE.VARIABLE,
  },
  {
    id: CATEGORY_IDS.ALIMENTACAO,
    name: "Alimentação",
    type: CATEGORY_TYPE.VARIABLE,
  },
  {
    id: CATEGORY_IDS.TRANSPORTE,
    name: "Transporte",
    type: CATEGORY_TYPE.VARIABLE,
  },
  {
    id: CATEGORY_IDS.LAZER,
    name: "Lazer",
    type: CATEGORY_TYPE.VARIABLE,
  },
  {
    id: CATEGORY_IDS.EDUCACAO,
    name: "Educação",
    type: CATEGORY_TYPE.VARIABLE,
  },
  {
    id: CATEGORY_IDS.CONTAS_CONSUMO,
    name: "Contas de consumo",
    type: CATEGORY_TYPE.VARIABLE,
  },
  {
    id: CATEGORY_IDS.ASSINATURAS,
    name: "Assinaturas",
    type: CATEGORY_TYPE.SYSTEM,
  },
  {
    id: CATEGORY_IDS.STREAMING,
    name: "Streaming",
    type: CATEGORY_TYPE.SYSTEM,
  },
];

export const SEED_SERVICES: readonly SeedService[] = [
  {
    id: "srv_netflix",
    name: "Netflix",
    categoryId: CATEGORY_IDS.STREAMING,
    isCustom: false,
  },
  {
    id: "srv_amazon_prime",
    name: "Amazon Prime",
    categoryId: CATEGORY_IDS.STREAMING,
    isCustom: false,
  },
  {
    id: "srv_spotify",
    name: "Spotify",
    categoryId: CATEGORY_IDS.STREAMING,
    isCustom: false,
  },
  {
    id: "srv_youtube_premium",
    name: "YouTube Premium",
    categoryId: CATEGORY_IDS.STREAMING,
    isCustom: false,
  },
  {
    id: "srv_hbo_max",
    name: "HBO Max",
    categoryId: CATEGORY_IDS.STREAMING,
    isCustom: false,
  },
  {
    id: "srv_disney_plus",
    name: "Disney+",
    categoryId: CATEGORY_IDS.STREAMING,
    isCustom: false,
  },
  {
    id: "srv_globoplay",
    name: "Globoplay",
    categoryId: CATEGORY_IDS.STREAMING,
    isCustom: false,
  },
  {
    id: "srv_apple_tv_plus",
    name: "Apple TV+",
    categoryId: CATEGORY_IDS.STREAMING,
    isCustom: false,
  },
  {
    id: "srv_paramount_plus",
    name: "Paramount+",
    categoryId: CATEGORY_IDS.STREAMING,
    isCustom: false,
  },
  {
    id: "srv_crunchyroll",
    name: "Crunchyroll",
    categoryId: CATEGORY_IDS.STREAMING,
    isCustom: false,
  },
  {
    id: CUSTOM_SERVICE_ID,
    name: "Outro serviço",
    categoryId: CATEGORY_IDS.ASSINATURAS,
    isCustom: true,
  },
];

export const SEED_PLANS: readonly SeedPlan[] = [
  {
    id: "pln_netflix_ads",
    serviceId: "srv_netflix",
    name: "Padrão com anúncios",
    defaultAmountCents: 2090,
  },
  {
    id: "pln_netflix_standard",
    serviceId: "srv_netflix",
    name: "Padrão",
    defaultAmountCents: 4490,
  },
  {
    id: "pln_netflix_premium",
    serviceId: "srv_netflix",
    name: "Premium",
    defaultAmountCents: 5990,
  },
  {
    id: "pln_amazon_prime_monthly",
    serviceId: "srv_amazon_prime",
    name: "Mensal",
    defaultAmountCents: 1990,
  },
  {
    id: "pln_spotify_student",
    serviceId: "srv_spotify",
    name: "Universitário",
    defaultAmountCents: 1290,
  },
  {
    id: "pln_spotify_individual",
    serviceId: "srv_spotify",
    name: "Individual",
    defaultAmountCents: 2390,
  },
  {
    id: "pln_spotify_duo",
    serviceId: "srv_spotify",
    name: "Duo",
    defaultAmountCents: 3190,
  },
  {
    id: "pln_spotify_family",
    serviceId: "srv_spotify",
    name: "Família",
    defaultAmountCents: 4090,
  },
  {
    id: "pln_youtube_student",
    serviceId: "srv_youtube_premium",
    name: "Estudante",
    defaultAmountCents: 1690,
  },
  {
    id: "pln_youtube_individual",
    serviceId: "srv_youtube_premium",
    name: "Individual",
    defaultAmountCents: 2690,
  },
  {
    id: "pln_youtube_family",
    serviceId: "srv_youtube_premium",
    name: "Família",
    defaultAmountCents: 5390,
  },
  {
    id: "pln_hbo_basic_ads",
    serviceId: "srv_hbo_max",
    name: "Básico com anúncios",
    defaultAmountCents: 2990,
  },
  {
    id: "pln_hbo_standard",
    serviceId: "srv_hbo_max",
    name: "Standard",
    defaultAmountCents: 4490,
  },
  {
    id: "pln_hbo_platinum",
    serviceId: "srv_hbo_max",
    name: "Platinum",
    defaultAmountCents: 5590,
  },
  {
    id: "pln_disney_standard_ads",
    serviceId: "srv_disney_plus",
    name: "Padrão com anúncios",
    defaultAmountCents: 2990,
  },
  {
    id: "pln_disney_standard",
    serviceId: "srv_disney_plus",
    name: "Padrão",
    defaultAmountCents: 4990,
  },
  {
    id: "pln_disney_premium",
    serviceId: "srv_disney_plus",
    name: "Premium",
    defaultAmountCents: 6990,
  },
  {
    id: "pln_globoplay_standard",
    serviceId: "srv_globoplay",
    name: "Padrão",
    defaultAmountCents: 2290,
  },
  {
    id: "pln_globoplay_premium",
    serviceId: "srv_globoplay",
    name: "Premium",
    defaultAmountCents: 3990,
  },
  {
    id: "pln_apple_tv_monthly",
    serviceId: "srv_apple_tv_plus",
    name: "Mensal",
    defaultAmountCents: 3490,
  },
  {
    id: "pln_paramount_standard",
    serviceId: "srv_paramount_plus",
    name: "Padrão",
    defaultAmountCents: 3490,
  },
  {
    id: "pln_paramount_premium",
    serviceId: "srv_paramount_plus",
    name: "Premium",
    defaultAmountCents: 4490,
  },
  {
    id: "pln_crunchyroll_fan",
    serviceId: "srv_crunchyroll",
    name: "Fan",
    defaultAmountCents: 1990,
  },
  {
    id: "pln_crunchyroll_mega_fan",
    serviceId: "srv_crunchyroll",
    name: "Mega Fan",
    defaultAmountCents: 2490,
  },
];

/**
 * Popula categorias, serviços e planos iniciais de forma 100% idempotente.
 */
export async function seedDatabase(db: DatabaseConnection): Promise<void> {
  const now = new Date().toISOString();

  await runInTransaction(db, async (tx) => {
    for (const category of SEED_CATEGORIES) {
      await tx.runAsync(
        `INSERT OR IGNORE INTO categories (id, name, type, created_at)
         VALUES (?, ?, ?, ?);`,
        [category.id, category.name, category.type, now],
      );
    }

    for (const service of SEED_SERVICES) {
      await tx.runAsync(
        `INSERT OR IGNORE INTO services (id, name, category_id, is_custom, created_at)
         VALUES (?, ?, ?, ?, ?);`,
        [
          service.id,
          service.name,
          service.categoryId,
          service.isCustom ? 1 : 0,
          now,
        ],
      );
    }

    for (const plan of SEED_PLANS) {
      await tx.runAsync(
        `INSERT OR IGNORE INTO plans (id, service_id, name, default_amount_cents, created_at)
         VALUES (?, ?, ?, ?, ?);`,
        [plan.id, plan.serviceId, plan.name, plan.defaultAmountCents, now],
      );
    }
  });
}
