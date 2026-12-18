import { validateEquipmentInput } from '../../domain/entities/equipment.js'

export async function createEquipment(input, { equipmentGateway }) {
  const validated = validateEquipmentInput(input)
  const existing = await equipmentGateway.findByTagNumber(validated.tagNumber)
  if (existing) {
    throw new Error(`Tag Number "${validated.tagNumber}" sudah terdaftar.`)
  }
  return equipmentGateway.create(validated)
}

export async function updateEquipment(id, input, { equipmentGateway }) {
  const cleanId = String(id || '').trim()
  if (!cleanId) {
    throw new Error('ID equipment tidak valid.')
  }
  const validated = validateEquipmentInput(input)
  const existing = await equipmentGateway.findByTagNumber(validated.tagNumber)
  if (existing && existing.id !== cleanId) {
    throw new Error(`Tag Number "${validated.tagNumber}" sudah digunakan alat lain.`)
  }
  return equipmentGateway.update(cleanId, validated)
}

export async function deleteEquipment(id, { equipmentGateway }) {
  const cleanId = String(id || '').trim()
  if (!cleanId) {
    throw new Error('ID equipment tidak valid.')
  }
  await equipmentGateway.delete(cleanId)
}
