/**
 * Fragmentos SQL compartidos por los repositorios de vacunas y desparasitaciones.
 * `tenant` sale siempre de la sesión validada (nunca del request).
 */

/**
 * JOINs para obtener el nombre de la sucursal y del veterinario de un registro con
 * alias `r` (columnas branch_id y vet_user_id).
 * El nombre del usuario vive en CONFIG_MAIN.users, por eso se filtra por la empresa
 * de la sesión (`$tenantParam` = tenant_id) para no cruzar datos entre empresas.
 */
export function branchAndVetJoins(tenant: string, tenantParam: string): string {
  return `
    LEFT JOIN "${tenant}".branch b ON b.id = r.branch_id
    LEFT JOIN "${tenant}".users tu ON tu.id = r.vet_user_id
    LEFT JOIN LATERAL (
      SELECT cu.first_name, cu.last_name
      FROM "CONFIG_MAIN".users cu
      INNER JOIN "CONFIG_MAIN".user_company uc ON uc.user_id = cu.id
      INNER JOIN "CONFIG_MAIN".company c ON c.id = uc.company_id AND c.tenant_id = ${tenantParam}
      WHERE cu.rut = tu.rut AND cu.dv = tu.dv
      LIMIT 1
    ) vu ON TRUE`;
}

/** Columnas calculadas que acompañan a branchAndVetJoins */
export const BRANCH_AND_VET_COLUMNS = `
    b.name AS branch_name,
    NULLIF(TRIM(CONCAT(vu.first_name, ' ', vu.last_name)), '') AS vet_name`;

/** Subconsulta que resuelve el id del usuario de la sesión en el schema del tenant */
export function sessionUserIdSubquery(tenant: string, rutParam: string, dvParam: string): string {
  return `(SELECT id FROM "${tenant}".users WHERE rut = ${rutParam} AND dv = ${dvParam} LIMIT 1)`;
}

/**
 * LEFT JOIN LATERAL que resuelve el nombre de un usuario del tenant (columna `userIdExpr`)
 * en la columna `<alias>_name`. Filtra CONFIG_MAIN por la empresa de la sesión.
 */
export function userNameJoin(tenant: string, tenantParam: string, userIdExpr: string, alias: string): string {
  return `
    LEFT JOIN LATERAL (
      SELECT NULLIF(TRIM(CONCAT(cu.first_name, ' ', cu.last_name)), '') AS name
      FROM "${tenant}".users tu2
      INNER JOIN "CONFIG_MAIN".users cu ON cu.rut = tu2.rut AND cu.dv = tu2.dv
      INNER JOIN "CONFIG_MAIN".user_company uc ON uc.user_id = cu.id
      INNER JOIN "CONFIG_MAIN".company c ON c.id = uc.company_id AND c.tenant_id = ${tenantParam}
      WHERE tu2.id = ${userIdExpr}
      LIMIT 1
    ) ${alias} ON TRUE`;
}

/** Formato de fecha-hora que devuelven los repositorios: YYYY-MM-DDTHH:mm */
export const DATETIME_FMT = `'YYYY-MM-DD"T"HH24:MI'`;

/**
 * Arma el SET de un UPDATE parcial: solo las claves de `data` que no son undefined
 * y que están en `columns` (lista blanca clave DTO → columna). Los valores van como $n
 * empezando en `startIndex`.
 */
export function buildSetClause<T extends object>(
  data: T,
  columns: Partial<Record<keyof T, string>>,
  startIndex = 1,
): { sets: string[]; values: unknown[] } {
  const sets: string[] = [];
  const values: unknown[] = [];
  for (const [key, column] of Object.entries(columns) as [keyof T, string][]) {
    if (data[key] === undefined) continue;
    values.push(data[key]);
    sets.push(`${column} = $${startIndex + values.length - 1}`);
  }
  return { sets, values };
}
