import { Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import type { PaginationMeta } from '@/types/models';

type PaginationProps = {
    meta: PaginationMeta;
    links: {
        prev: string | null;
        next: string | null;
    };
};

export function Pagination({ meta, links }: PaginationProps) {
    if (meta.total === 0) {
        return null;
    }

    return (
        <div className="flex flex-wrap items-center justify-between gap-4 border-t px-4 py-3 text-sm text-muted-foreground">
            <div>
                Showing <span className="font-medium text-foreground">{meta.from ?? 0}</span> to{' '}
                <span className="font-medium text-foreground">{meta.to ?? 0}</span> of{' '}
                <span className="font-medium text-foreground">{meta.total}</span> results
            </div>

            <div className="flex items-center gap-2">
                {links.prev ? (
                    <Button variant="outline" size="sm" asChild>
                        <Link href={links.prev} preserveScroll preserveState>
                            Previous
                        </Link>
                    </Button>
                ) : (
                    <Button variant="outline" size="sm" disabled>
                        Previous
                    </Button>
                )}

                <span className="px-2 text-xs">
                    Page {meta.current_page} of {meta.last_page}
                </span>

                {links.next ? (
                    <Button variant="outline" size="sm" asChild>
                        <Link href={links.next} preserveScroll preserveState>
                            Next
                        </Link>
                    </Button>
                ) : (
                    <Button variant="outline" size="sm" disabled>
                        Next
                    </Button>
                )}
            </div>
        </div>
    );
}
