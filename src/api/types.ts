export type Role = 'ADMIN' | 'USER'

export interface User {
  id: string
  username: string
  role: Role
}

export interface TokenResponse {
  accessToken: string
  expiresIn: number
  tokenType: string
  user: User
  redirectTo?: string
}

export interface Video {
  id: string
  title: string
  description: string
  contentType: string | null
  cloudinary: { secureUrl: string | null } | null
  uploadDate: string | null
  userId: string
}

export interface CustomMessage {
  message: string
  success: boolean
}

export interface CursorPage<T> {
  items: T[]
  nextPageToken: string | null
}
