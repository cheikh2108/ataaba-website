'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { ADMIN_COOKIE, isAdmin } from '@/lib/admin-auth'

export async function logout() {
  cookies().delete(ADMIN_COOKIE)
  redirect('/admin/login')
}

/** À appeler en tête de chaque page et action de l'admin. */
export async function requireAdmin() {
  if (!isAdmin()) redirect('/admin/login')
}
