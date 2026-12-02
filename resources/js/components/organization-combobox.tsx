import { Check, ChevronsUpDown, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { OrganizationOption } from '@/types/models';

type OrganizationComboboxProps = {
    organizations: OrganizationOption[];
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    allowAll?: boolean;
    allLabel?: string;
    className?: string;
};

export function OrganizationCombobox({
    organizations,
    value,
    onChange,
    placeholder = 'Select organization...',
    allowAll = false,
    allLabel = 'All organizations',
    className,
}: OrganizationComboboxProps) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('');
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target as Node)
            ) {
                setOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const selectedOrg = useMemo(
        () => organizations.find((org) => String(org.id) === value) ?? null,
        [organizations, value],
    );

    const filteredOrgs = useMemo(() => {
        const term = search.trim().toLowerCase();
        if (!term) {
            return organizations;
        }
        return organizations.filter((org) =>
            org.name.toLowerCase().includes(term),
        );
    }, [organizations, search]);

    const displayLabel = selectedOrg
        ? selectedOrg.name
        : allowAll && !value
          ? allLabel
          : placeholder;

    return (
        <div ref={containerRef} className={cn('relative w-full', className)}>
            <Button
                type="button"
                variant="outline"
                role="combobox"
                aria-expanded={open}
                onClick={() => setOpen((prev) => !prev)}
                className={cn(
                    'w-full justify-between font-normal',
                    !selectedOrg && !allowAll && 'text-muted-foreground',
                )}
            >
                <span className="truncate">{displayLabel}</span>
                <div className="flex items-center gap-1">
                    {value && allowAll && (
                        <X
                            className="size-3.5 opacity-60 hover:opacity-100"
                            onClick={(e) => {
                                e.stopPropagation();
                                onChange('');
                            }}
                        />
                    )}
                    <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
                </div>
            </Button>

            {open && (
                <div className="absolute z-50 mt-1 w-full rounded-md border bg-popover text-popover-foreground shadow-md">
                    <div className="flex items-center border-b px-2.5 py-2">
                        <Search className="mr-2 size-4 shrink-0 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search organization..."
                            className="h-7 border-0 bg-transparent p-0 text-sm shadow-none focus-visible:ring-0"
                            autoFocus
                        />
                    </div>

                    <div className="max-h-56 overflow-y-auto p-1">
                        {allowAll && (
                            <button
                                type="button"
                                onClick={() => {
                                    onChange('');
                                    setOpen(false);
                                    setSearch('');
                                }}
                                className={cn(
                                    'flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent hover:text-accent-foreground',
                                    !value && 'bg-accent/60 font-medium',
                                )}
                            >
                                <span>{allLabel}</span>
                                {!value && <Check className="size-4" />}
                            </button>
                        )}

                        {filteredOrgs.length === 0 ? (
                            <div className="px-2 py-4 text-center text-xs text-muted-foreground">
                                No organizations found.
                            </div>
                        ) : (
                            filteredOrgs.map((org) => {
                                const isSelected = String(org.id) === value;
                                return (
                                    <button
                                        key={org.id}
                                        type="button"
                                        onClick={() => {
                                            onChange(String(org.id));
                                            setOpen(false);
                                            setSearch('');
                                        }}
                                        className={cn(
                                            'flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent hover:text-accent-foreground',
                                            isSelected && 'bg-accent/60 font-medium',
                                        )}
                                    >
                                        <span className="truncate">{org.name}</span>
                                        {isSelected && <Check className="size-4 shrink-0" />}
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
