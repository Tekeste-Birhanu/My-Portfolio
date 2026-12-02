export function formatTechnologyLabel(label: string): string {
  return label.trim().toLowerCase() === "typescript" ? "TypeScript" : label;
}

export function formatContactMethodLabel(label: string): string {
  switch (label.trim().toLowerCase()) {
    case "github":
      return "GitHub";
    case "linkedin":
      return "LinkedIn";
    default:
      return label;
  }
}
