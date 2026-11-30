import { ApiSchema, DatabaseSchema } from "@/schema";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useNetworkJsonResource } from "react-zod-networking";

export function ModDashboard({ session, user }: { session?: ApiSchema.UnencryptedSession, user?: DatabaseSchema.User }) {
    const navigate = useNavigate();
    const { modId } = useParams();

    const mod = useNetworkJsonResource({
        url: "/api/mod/" + (modId ?? ""),
        schema: ApiSchema.Mod
    });

    const isAuthor = mod.result && user && mod.result.author?.user_id === user.user_id;
    
    return (
        <div className="modal" style={{ margin: "0.5rem", padding: "0.5rem" }}>
            {mod.result && <>
                <h2>{mod.result.name}</h2>
                <p>by {mod.result.author?.username}</p>
                
                <p>{mod.result.description}</p>

                <h2>Versions</h2>
                <ul>
                    { mod.result.versions.map(version => (
                        <li key={version.version}>
                            <span>{version.version}</span>
                            {" \u2014 "}
                            { isAuthor && <>
                                <Link to={"/mod/" + modId + "/version/" + encodeURIComponent(version.version)}>Edit</Link>
                                {" "}
                            </> }
                            <button>Download</button>
                        </li>
                    )) }
                </ul>

                {isAuthor && <>
                    <Link to={"/mod/" + modId + "/upload-version"}>Add version</Link>
                </>}
            </>}
        </div>
    )
}