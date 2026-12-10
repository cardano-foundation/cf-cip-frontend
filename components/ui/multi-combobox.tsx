'use client'

import {
  KeyboardEvent,
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react'
import { ChevronsUpDown, Check, Search, X } from 'lucide-react'
import { Tag } from '@/components/ui/tag'
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Command, CommandItem, CommandList } from '@/components/ui/command'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'

type Option = { label: string; value: string }

export const MultiCombobox = forwardRef<
  HTMLButtonElement,
  {
    options: Option[]
    value?: string[]
    onChange?: (values: string[]) => void
    placeholder?: string
    className?: string
    onClose?: () => void
    onOpenChange?: (open: boolean) => void
  }
>(
  (
    {
      options,
      value = [],
      onChange,
      placeholder = 'Select...',
      className,
      onClose,
      onOpenChange,
    },
    ref,
  ) => {
    const [open, setOpen] = useState(false)
    const [search, setSearch] = useState('')
    const [selectedIndex, setSelectedIndex] = useState(0)
    const listRef = useRef<HTMLDivElement>(null)
    const triggerRef = useRef<HTMLButtonElement>(null)
    const inputRef = useRef<HTMLInputElement>(null)
    // Callers (the palette's Cmd+Shift+C / S) click the trigger through ref
    useImperativeHandle(ref, () => triggerRef.current as HTMLButtonElement)

    // The search field is the combobox; the options are a listbox it points
    // into with aria-activedescendant, so DOM focus stays in the field
    const listboxId = useId()
    const optionId = (index: number) => `${listboxId}-opt-${index}`

    const selectedOptions = options.filter((option) =>
      value.includes(option.value),
    )

    const filteredOptions = useMemo(() => {
      if (!search) return options
      return options.filter((option) =>
        option.label.toLowerCase().includes(search.toLowerCase()),
      )
    }, [options, search])

    useEffect(() => {
      setSelectedIndex(0)
    }, [filteredOptions])

    useEffect(() => {
      if (!open) {
        setSearch('')
        setSelectedIndex(0)
      } else {
        const timer = setTimeout(() => inputRef.current?.focus(), 0)
        return () => clearTimeout(timer)
      }
    }, [open])

    // No `behavior`: the ScrollArea viewport is smooth unless reduced motion
    useEffect(() => {
      if (selectedIndex >= 0 && open) {
        document
          .getElementById(`${listboxId}-opt-${selectedIndex}`)
          ?.scrollIntoView({ block: 'nearest' })
      }
    }, [selectedIndex, open, listboxId])

    const handleSelect = useCallback(
      (optionValue: string) => {
        const newValue = value.includes(optionValue)
          ? value.filter((v) => v !== optionValue)
          : [...value, optionValue]
        onChange?.(newValue)
      },
      [value, onChange],
    )

    const handleOpenChange = useCallback(
      (newOpen: boolean) => {
        setOpen(newOpen)
        onOpenChange?.(newOpen)
        if (!newOpen && onClose) {
          setTimeout(() => onClose(), 0)
        }
      },
      [onClose, onOpenChange],
    )

    const handleKeyDown = useCallback(
      (e: KeyboardEvent) => {
        if (!open) return

        switch (e.key) {
          case 'ArrowDown':
            e.preventDefault()
            setSelectedIndex((prev) =>
              Math.min(prev + 1, filteredOptions.length - 1),
            )
            break
          case 'ArrowUp':
            e.preventDefault()
            setSelectedIndex((prev) => Math.max(prev - 1, 0))
            break
          case 'Enter':
            e.preventDefault()
            if (filteredOptions[selectedIndex]) {
              handleSelect(filteredOptions[selectedIndex].value)
            }
            break
          case 'Escape':
            // preventDefault keeps the palette / popover Escape handlers from
            // also acting. Focus the trigger before the field unmounts, or
            // focus falls to <body>.
            e.preventDefault()
            triggerRef.current?.focus()
            handleOpenChange(false)
            break
        }
      },
      [open, filteredOptions, selectedIndex, handleSelect, handleOpenChange],
    )

    const getDisplayText = () => {
      if (selectedOptions.length === 0) {
        return <span className="text-muted-foreground">{placeholder}</span>
      }
      if (selectedOptions.length === 1) {
        return selectedOptions[0].label
      }
      return `${selectedOptions.length} selected`
    }

    return (
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger>
          {/* DS select field: Input look (page surface, hairline, radius md) */}
          {/* Opens a dialog that holds the editable combobox (the search
              field), so this is a plain disclosure button */}
          <button
            ref={triggerRef}
            type="button"
            aria-expanded={open}
            aria-haspopup="dialog"
            aria-label={
              selectedOptions.length > 0
                ? `${placeholder}: ${selectedOptions.map((o) => o.label).join(', ')}`
                : placeholder
            }
            className={cn(
              'flex h-10 w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-md border border-border bg-page px-3 text-body-sm font-normal text-foreground transition-colors duration-(--site-duration-fast) ease-site hover:border-ring focus-visible:outline-offset-0 aria-expanded:border-ring',
              className,
            )}
          >
            <span className="truncate">{getDisplayText()}</span>
            <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          matchTriggerWidth
          aria-label={`${placeholder} filter`}
          className="p-0"
        >
          <Command>
            {/* Search Input */}
            <div className="border-b p-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  ref={inputRef}
                  placeholder="Search..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={handleKeyDown}
                  aria-label={`Search ${placeholder.toLowerCase()}`}
                  role="combobox"
                  aria-expanded={true}
                  aria-controls={listboxId}
                  aria-autocomplete="list"
                  aria-activedescendant={
                    filteredOptions[selectedIndex]
                      ? optionId(selectedIndex)
                      : undefined
                  }
                  className="h-9 w-full pr-3 pl-9 sm:text-body-sm"
                  data-multi-combobox-search
                />
              </div>
            </div>

            <ScrollArea className="h-[200px]" maskHeight={0}>
              <CommandList
                ref={listRef}
                id={listboxId}
                role="listbox"
                aria-multiselectable="true"
                aria-label={placeholder}
                className="max-h-none overflow-visible p-1"
              >
                {filteredOptions.map((opt, index) => {
                  const checked = value.includes(opt.value)
                  return (
                    <CommandItem
                      key={opt.value}
                      id={optionId(index)}
                      role="option"
                      aria-selected={checked}
                      // Focus stays in the search field (activedescendant);
                      // Tab leaves the panel instead of walking every option
                      tabIndex={-1}
                      onMouseDown={(e) => e.preventDefault()}
                      onSelect={() => handleSelect(opt.value)}
                      active={index === selectedIndex}
                      className={cn(
                        'mb-0.5 gap-2 last:mb-0',
                        checked && 'font-semibold',
                      )}
                    >
                      <Check
                        aria-hidden="true"
                        className={cn(
                          'size-4 shrink-0 text-accent-text',
                          checked ? 'opacity-100' : 'opacity-0',
                        )}
                      />
                      <span className="min-w-0 truncate">{opt.label}</span>
                    </CommandItem>
                  )
                })}
              </CommandList>
              {/* Outside the listbox (a listbox holds options only) */}
              <div role="status">
                {filteredOptions.length === 0 && search && (
                  <div className="py-6 text-center text-body-sm text-muted-foreground">
                    No results found.
                  </div>
                )}
              </div>
            </ScrollArea>

            {/* Selected items display */}
            {selectedOptions.length > 0 && (
              <div className="border-t p-2">
                <div className="flex flex-wrap gap-1">
                  {selectedOptions.map((option) => (
                    <Tag
                      key={option.value}
                      variant="filled"
                      size="sm"
                      className="pr-1"
                    >
                      <span className="truncate">{option.label}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${option.label}`}
                        onClick={(e) => {
                          e.stopPropagation()
                          handleSelect(option.value)
                          // The tag (and this button) unmounts: keep focus
                          // in the panel
                          inputRef.current?.focus()
                        }}
                        className="grid size-4 cursor-pointer place-items-center rounded-full hover:bg-(--site-border-on-inverse) focus-visible:outline-on-brand"
                      >
                        <X className="size-3" />
                      </button>
                    </Tag>
                  ))}
                </div>
              </div>
            )}
          </Command>
        </PopoverContent>
      </Popover>
    )
  },
)

MultiCombobox.displayName = 'MultiCombobox'
