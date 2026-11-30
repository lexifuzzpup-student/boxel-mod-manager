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
                <table style={{ width: "100%" }}>
                    <thead style={{ textAlign: "left" }}>
                        <tr>
                            <th style={{ width: "100%" }}>Version</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        { mod.result.versions.map(version => (
                            <tr key={version.version}>
                                <td>{version.version}</td>
                                
                                <td style={{ display: "flex", flexDirection: "row", gap: "0.5rem" }}>
                                    <a href={version.file_url} target="_blank">Download</a>
                                    { isAuthor && <Link to={"/mod/" + modId + "/version/" + encodeURIComponent(version.version)}>Edit</Link> }
                                </td>
                            </tr>
                        )) }
                    </tbody>
                </table>

                {isAuthor && <>
                    <Link to={"/mod/" + modId + "/upload-version"}>Add version</Link>
                </>}
            </>}
        </div>
    )
}