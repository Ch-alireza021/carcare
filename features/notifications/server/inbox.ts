import "server-only";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { addDays, upcomingDays, upcomingKm } from "@/features/maintenance/due";
import { getDatabase } from "@/server/db";
import {
  maintenanceSchedules, maintenanceTypes, notifications, spareParts, users, userSettings,
  vehicleDocuments, vehicleParts, vehicles,
} from "@/server/db/schema";

export async function refreshInbox(userId?: string) {
  const today = new Date().toISOString().slice(0, 10);
  const soon = addDays(today, upcomingDays);

  await getDatabase().execute(sql`
    with targets as (
      select u.id, coalesce(s.notify_service, true) as service,
        coalesce(s.notify_documents, true) as documents, coalesce(s.notify_parts, true) as parts
      from ${users} u left join ${userSettings} s on s.user_id = u.id
      where ${userId ? sql`u.id = ${userId}` : sql`true`}
    ),
    sources as (
      select v.user_id, v.id as vehicle_id, 'service' as source, s.id as source_id,
        mt.name_en as label_en, mt.name_fa as label_fa, s.due_on, s.due_mileage, v.current_mileage
      from ${maintenanceSchedules} s
      join targets t on t.id = s.user_id and t.service
      join ${vehicles} v on v.id = s.vehicle_id and v.user_id = s.user_id and v.deleted_at is null
      join ${maintenanceTypes} mt on mt.id = s.type_id
      where s.deleted_at is null
      union all
      select v.user_id, v.id, 'document', d.id, d.title, d.title, d.expires_on, null::integer, v.current_mileage
      from ${vehicleDocuments} d
      join targets t on t.id = d.user_id and t.documents
      join ${vehicles} v on v.id = d.vehicle_id and v.user_id = d.user_id and v.deleted_at is null
      where d.deleted_at is null and d.kind in ('insurance', 'inspection')
      union all
      select v.user_id, v.id, 'part', p.id, sp.name, sp.name, p.replacement_on, p.replacement_mileage, v.current_mileage
      from ${vehicleParts} p
      join targets t on t.id = p.user_id and t.parts
      join ${vehicles} v on v.id = p.vehicle_id and v.user_id = p.user_id and v.deleted_at is null
      join ${spareParts} sp on sp.id = p.spare_part_id and sp.user_id = p.user_id and sp.deleted_at is null
      where p.deleted_at is null
    ),
    candidates as (
      select user_id, vehicle_id, source, source_id, label_en, label_fa, due_on, due_mileage,
        case when due_on < ${today}::date or due_mileage < current_mileage then 'overdue' else 'upcoming' end as status
      from sources
      where due_on <= ${soon}::date or due_mileage <= current_mileage::bigint + ${upcomingKm}
    ),
    upserted as (
      insert into ${notifications} as existing
        (user_id, vehicle_id, source, source_id, label_en, label_fa, due_on, due_mileage, status)
      select user_id, vehicle_id, source, source_id, label_en, label_fa, due_on, due_mileage, status
      from candidates order by user_id, source, source_id
      on conflict (user_id, source, source_id) do update set
        label_en = excluded.label_en, label_fa = excluded.label_fa,
        due_on = excluded.due_on, due_mileage = excluded.due_mileage, status = excluded.status,
        read_at = case
          when (existing.due_on, existing.due_mileage, existing.status) is distinct from
            (excluded.due_on, excluded.due_mileage, excluded.status) then null
          else existing.read_at
        end,
        updated_at = now()
      where (existing.label_en, existing.label_fa, existing.due_on, existing.due_mileage, existing.status) is distinct from
        (excluded.label_en, excluded.label_fa, excluded.due_on, excluded.due_mileage, excluded.status)
    )
    delete from ${notifications} n using targets t
      where n.user_id = t.id and not exists (
        select 1 from candidates c where c.user_id = n.user_id and c.source = n.source and c.source_id = n.source_id
      )
  `);
}

export async function readInbox(userId: string) {
  await refreshInbox(userId);
  return getDatabase().select({
    id: notifications.id, vehicleId: vehicles.id, vehicle: vehicles.name,
    source: notifications.source, labelEn: notifications.labelEn, labelFa: notifications.labelFa,
    status: notifications.status, dueOn: notifications.dueOn, dueMileage: notifications.dueMileage,
    readAt: notifications.readAt,
  }).from(notifications).innerJoin(vehicles, and(eq(vehicles.id, notifications.vehicleId),
    eq(vehicles.userId, userId), isNull(vehicles.deletedAt)))
    .where(eq(notifications.userId, userId))
    .orderBy(sql`case when ${notifications.readAt} is null then 0 else 1 end`,
      sql`case when ${notifications.status} = 'overdue' then 0 else 1 end`,
      desc(notifications.updatedAt), desc(notifications.id));
}

export async function markNotificationRead(userId: string, id: string) {
  const [record] = await getDatabase().update(notifications)
    .set({ readAt: sql`coalesce(${notifications.readAt}, now())`, updatedAt: notifications.updatedAt })
    .where(and(eq(notifications.userId, userId), eq(notifications.id, id)))
    .returning({ id: notifications.id });
  return Boolean(record);
}
