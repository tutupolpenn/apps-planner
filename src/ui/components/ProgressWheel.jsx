import { useRef } from 'react'
import { JOB_STATUS } from '../../domain/entities/job.js'
import {
  clampProgress,
  computeWheelProgress,
  stepProgress,
} from './progressWheelMath.js'

const TICK_COUNT = 20
const TICK_ANGLES = Array.from({ length: TICK_COUNT }, (_, index) => (index * 360) / TICK_COUNT)

function resolveWheelColors(value, status) {
  if (value >= 100 || status === JOB_STATUS.DONE) {
    return {
      stroke: '#059669',
      track: '#d1fae5',
      tick: '#a7f3d0',
      textClass: 'text-emerald-700',
    }
  }
  if (status === JOB_STATUS.WAITING_PART) {
    return {
      stroke: '#d97706',
      track: '#fef3c7',
      tick: '#fde68a',
      textClass: 'text-amber-700',
    }
  }
  return {
    stroke: '#1d4ed8',
    track: '#dbeafe',
    tick: '#bfdbfe',
    textClass: 'text-blue-700',
  }
}

export function ProgressWheel({
  value = 0,
  status = '',
  size = 68,
  interactive = false,
  step = 5,
  onChange,
  label = 'Progres',
}) {
  const clamped = clampProgress(value)
  const isInteractive = interactive && typeof onChange === 'function'
  const colors = resolveWheelColors(clamped, status)

  const draggingRef = useRef(false)
  const lastValueRef = useRef(clamped)

  const viewSize = isInteractive ? 196 : 80
  const center = viewSize / 2
  const strokeWidth = isInteractive ? 14 : 7.5
  const thumbRadius = isInteractive ? 11 : 0
  const radius = center - Math.max(strokeWidth / 2, thumbRadius) - 5
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - clamped / 100)

  const angleRad = ((clamped / 100) * 360 - 90) * (Math.PI / 180)
  const thumbX = center + radius * Math.cos(angleRad)
  const thumbY = center + radius * Math.sin(angleRad)

  const tickOuter = radius - strokeWidth / 2 - (isInteractive ? 4 : 2)
  const tickInner = tickOuter - (isInteractive ? 6 : 3)

  function updateFromPointer(event, isDragging) {
    const rect = event.currentTarget.getBoundingClientRect()
    const dx = event.clientX - (rect.left + rect.width / 2)
    const dy = event.clientY - (rect.top + rect.height / 2)
    const next = computeWheelProgress({
      dx,
      dy,
      step,
      prevValue: lastValueRef.current,
      isDragging,
    })
    lastValueRef.current = next
    onChange(next)
  }

  function handlePointerDown(event) {
    if (!isInteractive) return
    event.preventDefault()
    draggingRef.current = true
    lastValueRef.current = clamped
    event.currentTarget.setPointerCapture?.(event.pointerId)
    updateFromPointer(event, false)
  }

  function handlePointerMove(event) {
    if (!isInteractive || !draggingRef.current) return
    event.preventDefault()
    updateFromPointer(event, true)
  }

  function handlePointerEnd() {
    draggingRef.current = false
  }

  function handleKeyDown(event) {
    if (!isInteractive) return
    let next = null
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      next = stepProgress(clamped, step)
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      next = stepProgress(clamped, -step)
    } else if (event.key === 'Home') {
      next = 0
    } else if (event.key === 'End') {
      next = 100
    }
    if (next !== null) {
      event.preventDefault()
      lastValueRef.current = next
      onChange(next)
    }
  }

  const interactiveProps = isInteractive
    ? {
        role: 'slider',
        tabIndex: 0,
        'aria-label': label,
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuenow': clamped,
        'aria-valuetext': `${clamped}%`,
        onPointerDown: handlePointerDown,
        onPointerMove: handlePointerMove,
        onPointerUp: handlePointerEnd,
        onPointerCancel: handlePointerEnd,
        onKeyDown: handleKeyDown,
      }
    : {
        role: 'progressbar',
        'aria-label': label,
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuenow': clamped,
      }

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40 ${
        isInteractive ? 'cursor-grab touch-none select-none active:cursor-grabbing' : ''
      }`}
      {...interactiveProps}
    >
      <svg viewBox={`0 0 ${viewSize} ${viewSize}`} className="h-full w-full overflow-visible">
        <g aria-hidden="true">
          {TICK_ANGLES.map((deg, idx) => {
            const rad = ((deg - 90) * Math.PI) / 180
            const isMajor = idx % 5 === 0
            const inner = isMajor ? tickInner - (isInteractive ? 2 : 1) : tickInner
            return (
              <line
                key={deg}
                x1={center + inner * Math.cos(rad)}
                y1={center + inner * Math.sin(rad)}
                x2={center + tickOuter * Math.cos(rad)}
                y2={center + tickOuter * Math.sin(rad)}
                stroke={isMajor ? colors.track : colors.tick}
                strokeWidth={isInteractive ? (isMajor ? 2.5 : 1.5) : 1.2}
                strokeLinecap="round"
              />
            )
          })}
        </g>

        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={colors.track}
          strokeWidth={strokeWidth}
        />

        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={colors.stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${center} ${center})`}
          className={
            isInteractive
              ? 'transition-[stroke] duration-150'
              : 'transition-[stroke-dashoffset,stroke] duration-300 ease-out'
          }
        />

        {isInteractive ? (
          <circle
            cx={thumbX}
            cy={thumbY}
            r={thumbRadius}
            fill="#ffffff"
            stroke={colors.stroke}
            strokeWidth={4}
            style={{ filter: 'drop-shadow(0 2px 4px rgba(15, 23, 42, 0.22))' }}
          />
        ) : null}
      </svg>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span
          className={`font-mono font-extrabold leading-none tabular-nums ${colors.textClass} ${
            isInteractive ? 'text-3xl tracking-tight' : 'text-sm'
          }`}
        >
          {clamped}%
        </span>
        {isInteractive ? (
          <span className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {label}
          </span>
        ) : null}
      </div>
    </div>
  )
}
