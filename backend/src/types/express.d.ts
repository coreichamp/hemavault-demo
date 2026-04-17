export {}

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string
        email: string
        role: string
      }
      device?: {
        id: string
        ownerId: string
        name: string
      }
    }
  }
}
