import { useId } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export function FilterSelect({ label, value, options, onChange, name }: {
  label: string; name?: string; value: string; options: { value: string; label: string }[]; onChange: (value: string) => void;
}) {
  const id = useId();
  return <div className="filter-select"><label htmlFor={id}>{label}</label><Select {...(name?{name}:{})} value={value} onValueChange={onChange}>
    <SelectTrigger id={id} className="filter-select-trigger" aria-label={label}><SelectValue/></SelectTrigger>
    <SelectContent className="filter-select-menu" position="popper">{options.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
  </Select></div>;
}