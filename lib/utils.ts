import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// The DS type roles (text-h1, text-body-sm, ...) are custom font-size
// utilities defined in app/globals.css. Without this, tailwind-merge reads
// them as text colours and drops whichever of `text-body-sm text-foreground`
// comes first.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: [
        "display",
        "h1",
        "h2",
        "h3",
        "h4",
        "h5",
        "eyebrow",
        "body",
        "body-sm",
        "body-xs",
      ],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
