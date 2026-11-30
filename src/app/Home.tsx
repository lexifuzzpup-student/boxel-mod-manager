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
            <p>
                { user && <Link to="/new-mod">Create a new mod</Link> }
            </p>

            <h2>Mods</h2>
            <table style={{ width: "100%" }}>
                <thead>
                    <tr style={{ textAlign: "left" }}>
                        <th style={{ width: "10rem" }}>Uploader</th>
                        <th>Name</th>
                        <th style={{ width: "5rem" }}>Versions</th>
                    </tr>
                </thead>
                <tbody>
                    { newMods.result && newMods.result.mods.map(mod => (
                        <tr key={mod.mod_id}>
                            <td>{mod.author_name}</td>
                            <td><Link to={"/mod/" + mod.mod_id}>{mod.mod_name}</Link></td>
                            <td>{mod.version_count}</td>
                        </tr>
                    )) }
                </tbody>
            </table>
        </div>
    )
}