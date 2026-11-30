import { ApiSchema, type DatabaseSchema } from "@/schema";
import { Link } from "react-router-dom";
import { useNetworkJsonResource } from "react-zod-networking";
import { ModTable } from "./component/ModTable";

export function Home({ session, user }: { session?: ApiSchema.UnencryptedSession, user?: DatabaseSchema.User }) {
    const newMods = useNetworkJsonResource({
        url: "/api/mods",
        schema: ApiSchema.Mods
    });

    return <div className="page">
        <h1>Boxel Mod Manager</h1>
        <p>
            { user && <Link to="/new-mod">Create a new mod</Link> }
        </p>

        <h2>Mods</h2>
        { newMods.result && <ModTable mods={newMods.result} /> }
    </div>
}