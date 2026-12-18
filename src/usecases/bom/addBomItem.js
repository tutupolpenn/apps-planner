import { validateBomItemInput } from '../../domain/entities/bomItem.js'

/**
 * Add a new BOM sparepart item to an equipment.
 */
export async function addBomItem(input, { bomGateway }) {
  const validated = validateBomItemInput(input)
  return bomGateway.create(validated)
}
