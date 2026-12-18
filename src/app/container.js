import { isSupabaseConfigured, supabase } from '../lib/supabase.js'
import { createInMemoryGateways } from '../infrastructure/memory/inMemoryGateways.js'
import { createSupabaseGateways } from '../infrastructure/supabase/supabaseGateways.js'

import { registerUser } from '../usecases/auth/registerUser.js'
import { loadDashboard } from '../usecases/dashboard/loadDashboard.js'
import { loadEquipments } from '../usecases/equipmentList/searchEquipments.js'
import { getEquipmentDetail } from '../usecases/equipmentDetail/getEquipmentDetail.js'
import { createJob } from '../usecases/jobProgress/createJob.js'
import { updateJobProgress } from '../usecases/jobProgress/updateJobProgress.js'
import { completeJobToHistory } from '../usecases/jobProgress/completeJobToHistory.js'
import { loadAllBom } from '../usecases/bom/searchBom.js'
import { addBomItem } from '../usecases/bom/addBomItem.js'
import { addRepairHistory } from '../usecases/repairHistory/addRepairHistory.js'
import { loadAdminOverview } from '../usecases/admin/loadAdminOverview.js'
import { updateUserAccess } from '../usecases/admin/updateUserAccess.js'
import {
  createEquipment,
  deleteEquipment,
  updateEquipment,
} from '../usecases/admin/manageEquipment.js'
import { updateAppSettings } from '../usecases/admin/updateAppSettings.js'

export function createAppContainer({ mode, seed } = {}) {
  const resolvedMode = mode || (isSupabaseConfigured ? 'supabase' : 'memory')
  const gateways =
    resolvedMode === 'supabase' && supabase
      ? createSupabaseGateways(supabase)
      : createInMemoryGateways({ seed })

  return {
    mode: resolvedMode,
    gateways,
    useCases: {
      registerUser: (input) => registerUser(input, gateways),
      loadDashboard: () => loadDashboard(gateways),
      loadEquipments: () => loadEquipments(gateways),
      getEquipmentDetail: (tagNumber) => getEquipmentDetail(tagNumber, gateways),
      createJob: (input) => createJob(input, gateways),
      updateJobProgress: (jobId, patch) => updateJobProgress(jobId, patch, gateways),
      completeJobToHistory: (jobId, details) => completeJobToHistory(jobId, details, gateways),
      loadAllBom: () => loadAllBom(gateways),
      addBomItem: (input) => addBomItem(input, gateways),
      addRepairHistory: (input) => addRepairHistory(input, gateways),
      loadAdminOverview: () => loadAdminOverview(gateways),
      updateUserAccess: (input) => updateUserAccess(input, gateways),
      createEquipment: (input) => createEquipment(input, gateways),
      updateEquipment: (id, input) => updateEquipment(id, input, gateways),
      deleteEquipment: (id) => deleteEquipment(id, gateways),
      updateAppSettings: (patch) => updateAppSettings(patch, gateways),
    },
  }
}

export const appContainer = createAppContainer()
