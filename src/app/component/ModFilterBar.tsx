import { ModFilter } from "@/schema";
import { EnumDropdown } from "./EnumDropdown";

export type ModFilterQuery = {
    order: ModFilter.Order,
    direction: ModFilter.Direction
}

export function ModFilterBar({ query, onSetQuery }: { query: ModFilterQuery, onSetQuery: (query: ModFilterQuery) => void }) {
    return <div>
        <EnumDropdown
            enumType={ModFilter.Order}
            value={query.order}
            onChange={order => onSetQuery({ ...query, order })}
        />
        <EnumDropdown
            enumType={ModFilter.Direction}
            value={query.direction}
            onChange={direction => onSetQuery({ ...query, direction })}
        />
    </div>
}