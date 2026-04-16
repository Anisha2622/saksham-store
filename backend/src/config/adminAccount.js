const DEFAULT_ADMIN_NAME = 'Saksham Admin'
const DEFAULT_ADMIN_EMAIL = 'admin@sakshamstore.com'
const DEFAULT_ADMIN_PASSWORD = 'ChangeMe123'

export function getSingleAdminAccount() {
  return {
    name: process.env.ADMIN_NAME?.trim() || DEFAULT_ADMIN_NAME,
    email: (process.env.ADMIN_EMAIL?.trim() || DEFAULT_ADMIN_EMAIL).toLowerCase(),
    password: process.env.ADMIN_PASSWORD || DEFAULT_ADMIN_PASSWORD,
  }
}
