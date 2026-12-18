/**
 * EquipmentGateway contract (domain port):
 * - listAll(): Promise<Equipment[]>
 * - findByTagNumber(tagNumber: string): Promise<Equipment | null>
 * - create(input: { tagNumber: string, name: string, area: string }): Promise<Equipment>
 * - update(id: string, patch: { tagNumber: string, name: string, area: string }): Promise<Equipment>
 * - delete(id: string): Promise<void>
 */
export {}
