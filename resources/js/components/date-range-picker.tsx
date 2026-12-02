import { format, parseISO } from 'date-fns';
import { Calendar as CalendarIcon, X } from 'lucide-react';
import type { DateRange } from 'react-day-picker';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

type DateRangePickerProps = {
    from?: string;
    to?: string;
    onChange: (range: { from: string; to: string }) => void;
    placeholder?: string;
    className?: string;
};

export function DateRangePicker({
    from,
    to,
    onChange,
    placeholder = 'Pick a date range',
    className,
}: DateRangePickerProps) {
    const selected: DateRange | undefined =
        from || to
            ? {
                  from: from ? parseISO(from) : undefined,
                  to: to ? parseISO(to) : undefined,
              }
            : undefined;

    const label = selected?.from
        ? selected.to
            ? `${format(selected.from, 'MMM d, yyyy')} – ${format(selected.to, 'MMM d, yyyy')}`
            : format(selected.from, 'MMM d, yyyy')
        : placeholder;

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    data-empty={!selected?.from}
                    className={cn(
                        'w-full justify-between text-left font-normal data-[empty=true]:text-muted-foreground',
                        className,
                    )}
                >
                    <span className="flex items-center gap-2 truncate">
                        <CalendarIcon className="size-4 shrink-0" />
                        <span className="truncate">{label}</span>
                    </span>
                    {(from || to) && (
                        <X
                            className="size-3.5 shrink-0 opacity-60 hover:opacity-100"
                            onClick={(e) => {
                                e.stopPropagation();
                                onChange({ from: '', to: '' });
                            }}
                        />
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                    mode="range"
                    selected={selected}
                    numberOfMonths={1}
                    onSelect={(range) =>
                        onChange({
                            from: range?.from ? format(range.from, 'yyyy-MM-dd') : '',
                            to: range?.to ? format(range.to, 'yyyy-MM-dd') : '',
                        })
                    }
                />
            </PopoverContent>
        </Popover>
    );
}
