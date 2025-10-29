
// A utility function to merge Tailwind CSS classes, inspired by shadcn/ui.
// In a real project, this would use `clsx` and `tailwind-merge`.
// For this environment, we use a simplified version.
export function cn(...inputs: (string | undefined | null | false)[]) {
  return inputs.filter(Boolean).join(' ');
}
