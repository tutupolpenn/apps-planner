let fallbackCounter = 0

function createId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID()
  }
  fallbackCounter += 1
  return `id-${Date.now()}-${fallbackCounter}`
}

function cloneRecord(value) {
  return structuredClone(value)
}

/**
 * Clone-safe generic in-memory store (mirrors CleanCodeCaseStudy GatewayUtilities).
 * Mutating returned entities never modifies stored state until save() is called.
 */
export class GatewayStore {
  constructor(initialItems = []) {
    this._items = new Map()
    for (const item of initialItems) {
      this.save(item)
    }
  }

  getAll() {
    return Array.from(this._items.values(), (item) => cloneRecord(item))
  }

  findById(id) {
    const found = this._items.get(id)
    return found ? cloneRecord(found) : null
  }

  findOne(predicate) {
    for (const item of this._items.values()) {
      if (predicate(item)) {
        return cloneRecord(item)
      }
    }
    return null
  }

  filter(predicate) {
    const results = []
    for (const item of this._items.values()) {
      if (predicate(item)) {
        results.push(cloneRecord(item))
      }
    }
    return results
  }

  save(entity) {
    const copy = cloneRecord(entity)
    if (!copy.id) {
      copy.id = createId()
    }
    this._items.set(copy.id, copy)
    return cloneRecord(copy)
  }

  delete(id) {
    return this._items.delete(id)
  }
}
