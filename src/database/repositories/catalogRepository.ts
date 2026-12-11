import {
  mapPlanRow,
  mapServiceRow,
  type PlanRow,
  type ServiceRow,
} from "@/database/repositories/mappers";
import type { DatabaseExecutor } from "@/database/types";
import type { Plan, Service } from "@/domain/entities";

export const catalogRepository = {
  async findAllServices(db: DatabaseExecutor): Promise<Service[]> {
    const rows = await db.getAllAsync<ServiceRow>(
      `SELECT id, name, category_id, is_custom, created_at
       FROM services
       ORDER BY is_custom ASC, name ASC;`,
    );
    return rows.map(mapServiceRow);
  },

  async findServiceById(
    db: DatabaseExecutor,
    id: string,
  ): Promise<Service | null> {
    const row = await db.getFirstAsync<ServiceRow>(
      `SELECT id, name, category_id, is_custom, created_at
       FROM services
       WHERE id = ?;`,
      [id],
    );
    return row ? mapServiceRow(row) : null;
  },

  async findPlansByServiceId(
    db: DatabaseExecutor,
    serviceId: string,
  ): Promise<Plan[]> {
    const rows = await db.getAllAsync<PlanRow>(
      `SELECT id, service_id, name, default_amount_cents, created_at
       FROM plans
       WHERE service_id = ?
       ORDER BY default_amount_cents ASC, name ASC;`,
      [serviceId],
    );
    return rows.map(mapPlanRow);
  },

  async findPlanById(db: DatabaseExecutor, id: string): Promise<Plan | null> {
    const row = await db.getFirstAsync<PlanRow>(
      `SELECT id, service_id, name, default_amount_cents, created_at
       FROM plans
       WHERE id = ?;`,
      [id],
    );
    return row ? mapPlanRow(row) : null;
  },
};
