// The database stores French domain values; the API exposes English ones.

const ROLE_DB_TO_APP = { client: 'client', locateur: 'owner', admin: 'admin' };
const ROLE_APP_TO_DB = { client: 'client', owner: 'locateur', admin: 'admin' };

const PROPERTY_TYPE_DB_TO_APP = { habitation: 'residential', commerciale: 'commercial' };
const PROPERTY_TYPE_APP_TO_DB = { residential: 'habitation', commercial: 'commerciale' };

export const toAppRole = (dbRole) => ROLE_DB_TO_APP[dbRole] ?? 'client';
export const toDbRole = (appRole) => ROLE_APP_TO_DB[appRole];

export const toAppPropertyType = (dbType) => PROPERTY_TYPE_DB_TO_APP[dbType] ?? dbType;
export const toDbPropertyType = (appType) => PROPERTY_TYPE_APP_TO_DB[appType];

export const toPropertyDto = (row) => ({ ...row, type: toAppPropertyType(row.type) });

export const toUserDto = (row) => ({
  id: row.uuid,
  name: row.nom,
  email: row.email,
  role: toAppRole(row.type),
  created_at: row.created_at,
});
