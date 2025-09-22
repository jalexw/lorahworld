"use client"

import { useState } from "react"
import { Button, Input } from "@schemavaults/ui"
import { Popover, PopoverContent, PopoverTrigger } from "@schemavaults/ui"

interface ColorPickerProps {
  color: string
  onChange: (color: string) => void
  presets?: string[]
}

export function ColorPicker({ color, onChange, presets = [] }: ColorPickerProps) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" className="w-full justify-start text-left font-normal bg-transparent">
          <div className="w-4 h-4 rounded border mr-2" style={{ backgroundColor: color }} />
          {color}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64">
        <div className="space-y-3">
          <div>
            <label className="text-sm font-medium mb-2 block">Custom Color</label>
            <div className="flex gap-2">
              <Input
                type="color"
                value={color}
                onChange={(e) => onChange(e.target.value)}
                className="w-12 h-10 p-1 border rounded"
              />
              <Input
                type="text"
                value={color}
                onChange={(e) => onChange(e.target.value)}
                className="flex-1"
                placeholder="#000000"
              />
            </div>
          </div>

          {presets.length > 0 && (
            <div>
              <label className="text-sm font-medium mb-2 block">Presets</label>
              <div className="grid grid-cols-5 gap-2">
                {presets.map((preset) => (
                  <button
                    key={preset}
                    className="w-8 h-8 rounded border-2 hover:scale-110 transition-transform"
                    style={{
                      backgroundColor: preset,
                      borderColor: color === preset ? "#3b82f6" : "#e5e7eb",
                    }}
                    onClick={() => {
                      onChange(preset)
                      setIsOpen(false)
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}


export default ColorPicker;
