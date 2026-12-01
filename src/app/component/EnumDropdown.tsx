import { useMemo } from "react";
import { titleCase } from "title-case";
import { $enum } from "ts-enum-util";
import type { StringKeyOf } from "ts-enum-util/dist/types/types";

function enumToTitleCase(text: string) {
    return titleCase(text.replaceAll("_", " ").toLocaleLowerCase());
}

export function EnumDropdown<T extends Record<StringKeyOf<T>, string>> (
    {
        enumType,
        value,
        onChange
    }:
    {
        enumType: T,
        value?: T[StringKeyOf<T>],
        onChange?: (value: T[StringKeyOf<T>]) => void
    }
) {
    const enumKeys = useMemo(() => [...$enum(enumType).keys()], [ enumType ]);
    const valueNames = useMemo(() => enumKeys.map(enumToTitleCase), [ enumKeys ]);

    return <select
        value={value && valueNames[enumKeys.indexOf($enum(enumType).getKeyOrThrow(value))]}
        onChange={event => {
            const key = enumKeys[event.target.selectedIndex]!;
            onChange?.(enumType[key]);
        }}
    > { enumKeys.map((name, i) => (
        <option key={name}>{valueNames[i]}</option>
    ) ) } </select>
}