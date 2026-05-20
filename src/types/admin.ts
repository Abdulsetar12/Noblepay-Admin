/** Logged-in admin user persisted from `/admin/login` (`data.user`). */
export type AdminAuthUser = {
  id: number
  full_name: string
  email: string
  user_type: string
}
