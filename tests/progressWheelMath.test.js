import test from 'node:test'
import assert from 'node:assert/strict'
import {
  clampProgress,
  computeWheelProgress,
  stepProgress,
} from '../src/ui/components/progressWheelMath.js'

test('clampProgress bounds values cleanly to integer 0..100', () => {
  assert.equal(clampProgress(-15), 0)
  assert.equal(clampProgress(0), 0)
  assert.equal(clampProgress(42.6), 43)
  assert.equal(clampProgress(120), 100)
  assert.equal(clampProgress(Number.NaN), 0)
})

test('computeWheelProgress maps 12/3/6/9 o-clock positions and snaps to step', () => {
  assert.equal(computeWheelProgress({ dx: 0, dy: -50, step: 5 }), 0)
  assert.equal(computeWheelProgress({ dx: 50, dy: 0, step: 5 }), 25)
  assert.equal(computeWheelProgress({ dx: 0, dy: 50, step: 5 }), 50)
  assert.equal(computeWheelProgress({ dx: -50, dy: 0, step: 5 }), 75)
  // Slightly clockwise past 12 o'clock snaps to 5%
  assert.equal(computeWheelProgress({ dx: 15, dy: -48, step: 5 }), 5)
})

test('computeWheelProgress guards wrap-around while dragging but allows direct tap', () => {
  // Dragging clockwise past 12 o'clock from 95% sticks at 100%
  assert.equal(
    computeWheelProgress({ dx: 15, dy: -48, step: 5, prevValue: 95, isDragging: true }),
    100,
  )
  // Dragging counter-clockwise past 12 o'clock from 5% sticks at 0%
  assert.equal(
    computeWheelProgress({ dx: -15, dy: -48, step: 5, prevValue: 5, isDragging: true }),
    0,
  )
  // Direct tap (not dragging) jumps directly to tapped angle
  assert.equal(
    computeWheelProgress({ dx: 15, dy: -48, step: 5, prevValue: 95, isDragging: false }),
    5,
  )
})

test('stepProgress increments and decrements within 0..100', () => {
  assert.equal(stepProgress(25, 5), 30)
  assert.equal(stepProgress(95, 10), 100)
  assert.equal(stepProgress(0, -5), 0)
})
