import { ApiSchema, type DatabaseSchema } from "@/schema";
import { Link } from "react-router-dom";
import { useNetworkJsonResource } from "react-zod-networking";

export function Home({ session, user }: { session?: ApiSchema.UnencryptedSession, user?: DatabaseSchema.User }) {
    const newMods = useNetworkJsonResource({
        url: "/api/mods",
        schema: ApiSchema.Mods
    });

    return (
        <div className="modal" style={{ margin: "0.5rem", padding: "0.5rem" }}>
            <p>Home page</p>

            <p>
                { user && <Link to="/new-mod">Create a new mod</Link> }
            </p>

            { newMods.result && <ul>
                { newMods.result.mods.map(mod => (
                    <li key={mod.mod_id}><Link to={"/mod/" + mod.mod_id}>{mod.mod_name}</Link> by {mod.author_name}</li>
                )) }
            </ul> }
        </div>
    )
}