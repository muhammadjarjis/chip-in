import { createHash } from 'node:crypto'
import { nanoid } from 'nanoid'

export const newToken = () => nanoid(32)
export const newBillId = () => nanoid(12)
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')
