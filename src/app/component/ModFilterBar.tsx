import { ModFilter } from "@/schema";
import { EnumDropdown } from "./EnumDropdown";

export type ModFilterQuery = {
    order: ModFilter.Order,
    direction: ModFilter.Direction,
    name: string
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
        <input
            type="text"
            placeholder="Search in title"
            value={query.name}
            onChange={e => onSetQuery({ ...query, name: e.target.value })}
        />
    </div>
}