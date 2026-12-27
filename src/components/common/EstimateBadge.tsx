interface EstimateBadgeProps {
  label?: string;
}

export function EstimateBadge({ label = 'estimated' }: EstimateBadgeProps) {
  return <span className="estimate-badge">{label}</span>;
}
