import test from 'node:test'
import assert from 'node:assert/strict'
import { createAppContainer } from '../src/app/container.js'
import {
  EQUIPMENT_HEALTH,
  deriveEquipmentHealth,
  normalizeTagNumber,
} from '../src/domain/entities/equipment.js'
import { JOB_STATUS } from '../src/domain/entities/job.js'
import { filterDashboardJobs } from '../src/usecases/dashboard/loadDashboard.js'
import { filterBomItems } from '../src/usecases/bom/searchBom.js'

test('deriveEquipmentHealth prioritizes Tunggu Part > Dalam Perbaikan > Normal and ignores archived jobs', () => {
  assert.equal(deriveEquipmentHealth([]), EQUIPMENT_HEALTH.NORMAL)
  assert.equal(
    deriveEquipmentHealth([{ status: JOB_STATUS.DONE, archivedToHistory: false }]),
    EQUIPMENT_HEALTH.NORMAL,
  )
  assert.equal(
    deriveEquipmentHealth([{ status: JOB_STATUS.WAITING_PART, archivedToHistory: true }]),
    EQUIPMENT_HEALTH.NORMAL,
  )
  assert.equal(
    deriveEquipmentHealth([
      { status: JOB_STATUS.IN_PROGRESS, archivedToHistory: false },
      { status: JOB_STATUS.DONE, archivedToHistory: false },
    ]),
    EQUIPMENT_HEALTH.IN_REPAIR,
  )
  assert.equal(
    deriveEquipmentHealth([
      { status: JOB_STATUS.IN_PROGRESS, archivedToHistory: false },
      { status: JOB_STATUS.WAITING_PART, archivedToHistory: false },
    ]),
    EQUIPMENT_HEALTH.WAITING_PART,
  )
})

test('normalizeTagNumber extracts tag from raw text or equipment URLs', () => {
  assert.equal(normalizeTagNumber(' pmp-101 '), 'PMP-101')
  assert.equal(normalizeTagNumber('https://maintplan.app/equipment/cmp-204'), 'CMP-204')
  assert.equal(normalizeTagNumber('/equipment/blr-01?tab=bom'), 'BLR-01')
  assert.equal(normalizeTagNumber(''), '')
})

test('loadDashboard counts KPIs properly and excludes archived jobs unless Selesai filter is active', async () => {
  const container = createAppContainer({ mode: 'memory' })
  const dashboard = await container.useCases.loadDashboard()

  assert.deepEqual(dashboard.kpis, {
    dikerjakan: 2,
    tungguPart: 2,
    selesai: 2, // 1 active at 100% + 1 archivedToHistory
  })

  const activeList = filterDashboardJobs(dashboard.jobs)
  assert.equal(activeList.length, 5)
  assert.ok(activeList.every((job) => !job.archivedToHistory))

  const selesaiList = filterDashboardJobs(dashboard.jobs, { statusFilter: JOB_STATUS.DONE })
  assert.equal(selesaiList.length, 2)
  assert.ok(selesaiList.some((job) => job.archivedToHistory))
})

test('updateJobProgress updates progress, status, and remarks', async () => {
  const container = createAppContainer({ mode: 'memory' })
  const updated = await container.useCases.updateJobProgress(
    '22222222-2222-4222-8222-222222222201',
    {
      progress: 100,
      status: JOB_STATUS.DONE,
      remarks: 'Uji jalan selesai tanpa kebocoran',
    },
  )

  assert.equal(updated.progress, 100)
  assert.equal(updated.status, JOB_STATUS.DONE)
  assert.equal(updated.remarks, 'Uji jalan selesai tanpa kebocoran')
})

test('completeJobToHistory atomically archives job and creates repair history record', async () => {
  const container = createAppContainer({ mode: 'memory' })
  const targetJobId = '22222222-2222-4222-8222-222222222203'

  const history = await container.useCases.completeJobToHistory(targetJobId, {
    type: 'CM',
    problem: 'Belt kendor',
    action: 'Tensioning & ganti roller #4',
    pic: 'Budi',
  })

  assert.equal(history.type, 'CM')
  assert.equal(history.pic, 'Budi')

  const detail = await container.useCases.getEquipmentDetail('CNV-302')
  assert.equal(detail.activeJobs.length, 0)
  assert.equal(detail.archivedJobsCount, 1)
  assert.equal(detail.repairHistories[0].action, 'Tensioning & ganti roller #4')

  const dashboard = await container.useCases.loadDashboard()
  assert.equal(dashboard.kpis.selesai, 2)
})

test('searchBom filters by part number, equipment tag, and stock status', async () => {
  const container = createAppContainer({ mode: 'memory' })
  const { bomItems } = await container.useCases.loadAllBom()

  const byPart = filterBomItems(bomItems, { query: 'SKF-6308' })
  assert.equal(byPart.length, 1)
  assert.equal(byPart[0].equipmentTag, 'PMP-101')

  const byEmptyStock = filterBomItems(bomItems, { stockStatus: 'Kosong' })
  assert.equal(byEmptyStock.length, 2)
})
