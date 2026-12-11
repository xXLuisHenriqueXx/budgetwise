import {
  catalogRepository,
  categoryRepository,
  getDatabase,
  type DatabaseConnection,
} from "@/database";
import { CATEGORY_TYPE } from "@/domain/constants/expense";
import type { Category, Plan, Service } from "@/domain/entities";

export async function listCategories(
  db?: DatabaseConnection,
): Promise<Category[]> {
  const conn = db ?? (await getDatabase());
  return categoryRepository.findAll(conn);
}

export async function listVariableCategories(
  db?: DatabaseConnection,
): Promise<Category[]> {
  const conn = db ?? (await getDatabase());
  return categoryRepository.findByType(conn, CATEGORY_TYPE.VARIABLE);
}

export async function listCatalogServices(
  db?: DatabaseConnection,
): Promise<Service[]> {
  const conn = db ?? (await getDatabase());
  return catalogRepository.findAllServices(conn);
}

export async function listServicePlans(
  serviceId: string,
  db?: DatabaseConnection,
): Promise<Plan[]> {
  const conn = db ?? (await getDatabase());
  return catalogRepository.findPlansByServiceId(conn, serviceId);
}
