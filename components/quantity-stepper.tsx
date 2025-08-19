"use client"

import { Minus, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type Props = {
  value?: number
  onChange?: (v: number) => void
  min?: number
  max?: number
  className?: string
  ariaLabelDecrement?: string
  ariaLabelIncrement?: string
}

export default function QuantityStepper({
  value = 0,
  onChange = () => {},
  min = 0,
  max = 99,
  className,
  ariaLabelDecrement = "Zmniejsz ilość",
  ariaLabelIncrement = "Zwiększ ilość",
}: Props) {
  const decDisabled = value <= min
  const incDisabled = value >= max

  function dec() {
    if (!decDisabled) onChange(value - 1)
  }
  function inc() {
    if (!incDisabled) onChange(value + 1)
  }

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={ariaLabelDecrement}
        onClick={dec}
        disabled={decDisabled}
        className="h-9 w-9 hover:bg-gray-100 hover:border-gray-300 transition-colors bg-transparent"
      >
        <Minus className="h-4 w-4" />
      </Button>
      <div
        aria-live="polite"
        aria-atomic="true"
        className="min-w-10 select-none text-center text-base font-semibold tabular-nums"
      >
        {value}
      </div>
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={ariaLabelIncrement}
        onClick={inc}
        disabled={incDisabled}
        className="h-9 w-9 hover:bg-gray-100 hover:border-gray-300 transition-colors bg-transparent"
      >
        <Plus className="h-4 w-4" />
      </Button>
    </div>
  )
}
