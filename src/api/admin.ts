import { apiRequestJson } from './client'

export type AdminLoginPayload = {
  email: string
  password: string
}

export type AdminLoginApiUser = {
  id: number
  full_name: string
  email: string
  user_type: string
  kyc_status?: string
  is_verified?: boolean
  created_at?: string
  updated_at?: string
}

export type AdminLoginData = {
  user: AdminLoginApiUser
  accessToken: string
  refreshToken: string
}

export type ListedEndUser = {
  id: number
  full_name: string
  email: string
  phone_number: string | null
  country_code: string | null
  kyc_status: string
  kyc_submitted_at?: string | null
  profile_image_url?: string | null
  created_at: string
}

export type Pagination = {
  page: number
  limit: number
  total: number
  totalPages: number
}

export type GetAllUsersBody = {
  full_name?: string
  email?: string
  phone_number?: string
  /** Omit to let the server apply its documented default (`Submitted`). */
  kyc_status?: string | null
  page?: number
  limit?: number
}

export type GetAllUsersData = {
  users: ListedEndUser[]
  pagination: Pagination
}

export type ViewEndUserDetail = {
  id: number
  full_name: string
  email: string
  phone_number: string | null
  country_code: string | null
  kyc_status: string
  kyc_document_number?: string | null
  kyc_submitted_at?: string | null
  profile_image_url?: string | null
  created_at: string
  updated_at?: string | null
}

export type ViewKycDocument = {
  id: number
  user_id: number
  document_type: string | null
  document_number: string | null
  document_front_image: string | null
  document_selfie_image: string | null
  document_back_image: string | null
  date_of_birth: string | null
  address: string | null
  city: string | null
  state: string | null
  zip_code: string | null
  country: string | null
  document_front_image_url: string | null
  document_selfie_image_url: string | null
  document_back_image_url: string | null
  created_at: string
  updated_at: string | null
}

export type ViewUserData = {
  user: ViewEndUserDetail
  kyc: ViewKycDocument | null
}

export type UpdateKycDecisionUser = {
  id: number
  full_name: string
  kyc_status: string
  kyc_approved?: boolean
  kyc_approved_at?: string | null
  kyc_rejection_reason?: string | null
  kyc_rejected_at?: string | null
}

export async function postAdminLogin(body: AdminLoginPayload, signal?: AbortSignal) {
  const env = await apiRequestJson<AdminLoginData>('/admin/login', {
    method: 'POST',
    auth: false,
    signal,
    jsonBody: body,
  })
  return env.data
}

export async function patchGetAllUsers(body: GetAllUsersBody, signal?: AbortSignal) {
  const env = await apiRequestJson<GetAllUsersData>('/admin/getAllUsers', {
    method: 'PATCH',
    signal,
    jsonBody: body,
  })
  return env.data
}

export async function getViewUser(userId: number, signal?: AbortSignal) {
  const env = await apiRequestJson<ViewUserData>(`/admin/viewUser/${userId}`, {
    method: 'GET',
    signal,
  })
  return env.data
}

export async function getApproveKyc(userId: number, signal?: AbortSignal) {
  const env = await apiRequestJson<UpdateKycDecisionUser>(`/admin/approveKyc/${userId}`, {
    method: 'GET',
    signal,
  })
  return env.data
}

export async function patchRejectKyc(userId: number, reject_reason: string, signal?: AbortSignal) {
  const env = await apiRequestJson<UpdateKycDecisionUser>(`/admin/rejectKyc/${userId}`, {
    method: 'PATCH',
    signal,
    jsonBody: { reject_reason },
  })
  return env.data
}
