export function clampProgress(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return 0
  return Math.max(0, Math.min(100, Math.round(num)))
}

export function computeWheelProgress({
  dx,
  dy,
  step = 5,
  prevValue = 0,
  isDragging = false,
}) {
  const safeStep = Number.isFinite(step) && step > 0 ? step : 1
  const deg = ((Math.atan2(dy, dx) * 180) / Math.PI + 90 + 360) % 360
  const raw = (deg / 360) * 100
  let next = Math.round(raw / safeStep) * safeStep

  if (isDragging) {
    const prev = clampProgress(prevValue)
    if (prev >= 80 && next <= 20) return 100
    if (prev <= 20 && next >= 80) return 0
  }

  return clampProgress(next)
}

export function stepProgress(current, delta) {
  return clampProgress(Number(current || 0) + Number(delta || 0))
}
