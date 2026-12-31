import crypto from 'node:crypto'

export function createEntityId(prefix) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`
}
