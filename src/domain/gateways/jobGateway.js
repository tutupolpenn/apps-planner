/**
 * JobGateway contract (domain port):
 * - listAll(): Promise<Job[]>
 * - listByEquipmentId(equipmentId: string): Promise<Job[]>
 * - create(input): Promise<Job>
 * - update(jobId: string, patch): Promise<Job>
 * - completeToHistory(jobId: string, details): Promise<RepairHistory>
 * - subscribe(callback: () => void): () => void
 */
export {}
