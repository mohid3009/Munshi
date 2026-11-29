export type ClassValue = string | false | null | undefined

/** Join class names without pulling in a dependency. */
export function cn(...values: ClassValue[]): string {
  return values.filter(Boolean).join(' ')
}
