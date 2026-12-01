import { ApiSchema, ModFilter, type DatabaseSchema } from "@/schema";
import { Link } from "react-router-dom";
import { useNetworkJsonResource } from "react-zod-networking";
import { ModTable } from "./component/ModTable";
import { ModFilterBar, type ModFilterQuery } from "./component/ModFilterBar";
import { useState } from "react";

export function Home({ session, user }: { session?: ApiSchema.UnencryptedSession, user?: DatabaseSchema.User }) {
    const [ modFilterQuery, setModFilterQuery ] = useState<ModFilterQuery>({
        order: ModFilter.Order.LAST_MODIFIED,
        direction: ModFilter.Direction.DESCENDING,
        name: ""
    });

    const newMods = useNetworkJsonResource({
        url: "/api/mods",
        schema: ApiSchema.Mods,
        data: {
            ...modFilterQuery
        },
        cachePrevious: true
    });

    return <div className="page">
        <h1>Boxel Mod Manager</h1>
        <p>
            { user && <Link to="/new-mod">Create a new mod</Link> }
        </p>

        <h2>Mods</h2>
        <ModFilterBar query={modFilterQuery} onSetQuery={setModFilterQuery} />
        { newMods.result && <ModTable mods={newMods.result} /> }
    </div>
}