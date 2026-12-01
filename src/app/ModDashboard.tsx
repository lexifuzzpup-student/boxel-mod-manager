import { ApiSchema, DatabaseSchema } from "@/schema";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { NetworkResource, useNetworkJsonResource } from "react-zod-networking";

export function ModDashboard({ session, user }: { session?: ApiSchema.UnencryptedSession, user?: DatabaseSchema.User }) {
    const navigate = useNavigate();
    const { modId } = useParams();

    const mod = useNetworkJsonResource({
        url: "/api/mod/" + modId,
        schema: ApiSchema.Mod,
        authorization: session?.token
    });

    const isAuthor = mod.result && user && mod.result.author?.user_id === user.user_id;

    const [ editing, setEditing ] = useState(false);
    const [ modName, setModName ] = useState("");
    const [ modDescription, setModDescription ] = useState("");
    const [ isUpvoted, setIsUpvoted ] = useState(false);
    const [ upvotes, setUpvotes ] = useState(0);

    const upvoteResource = useNetworkJsonResource({
        url: "/api/mod/" + modId + "/upvote",
        method: "POST",
        authorization: session?.token,
        schema: ApiSchema.Upvote,
        cachePrevious: true
    })

    useEffect(() => mod.result && (
        setModDescription(mod.result.description ?? ""),
        setModName(mod.result.name ?? ""),
        setIsUpvoted(mod.result.is_upvoted ?? ""),
        setUpvotes(mod.result.upvotes ?? "")
    ), [ mod.result ]);

    useEffect(() => upvoteResource.result && (
        setUpvotes(upvoteResource.result.count)
    ), [ upvoteResource.result ]);
    
    return <div className="page">
        {mod.result && <>
            {
                editing ? <>
                    <div>
                        <input
                            style={{ width: "100%", fontSize: "150%" }}
                            value={modName}
                            onChange={(e) => setModName(e.target.value)}
                        ></input>
                    </div>
                </>
                : <h2>{modName}</h2>
            }
            <p>by {mod.result.author?.username}</p>
            
            {
                editing ? <>
                    <div>
                        <textarea
                            style={{ width: "100%", resize: "vertical" }}
                            value={modDescription}
                            onChange={(e) => setModDescription(e.target.value)}
                        ></textarea>
                    </div>
                </>
                : <p>{
                    modDescription
                    ? <span>{modDescription}</span>
                    : <i>&lt;No description specified&gt;</i>
                }</p>
            }

            <p>
                <span>Upvotes: {upvotes}</span>
                <br />
                {
                    isUpvoted
                    ? <button
                        disabled={upvoteResource.loading}
                        onClick={async () => {
                            const success = await upvoteResource.fetch({ vote: false });
                            if(success) {
                                setIsUpvoted(false);
                            }
                        }}
                    >Remove Upvote</button>
                    : <button
                        disabled={upvoteResource.loading}
                        onClick={async () => {
                            const success = await upvoteResource.fetch({ vote: true });
                            if(success) {
                                setIsUpvoted(true);
                            }
                        }}
                    >Upvote</button>
                }
            </p>
            

            { isAuthor && (
                editing ? <>
                    <button onClick={async () => {
                        setModName(mod.result?.name ?? "");
                        setModDescription(mod.result?.description ?? "");
                        setEditing(false);
                    }}>Cancel</button>

                    <button onClick={async () => {
                        await NetworkResource.patch("/api/mod/" + modId, {
                            data: {
                                name: modName,
                                description: modDescription
                            },
                            authorization: session?.token,
                        })
                        setEditing(false);
                    }}>Save</button>
                </> : <>
                    <button onClick={() => {
                        setEditing(true);
                    }}>Edit</button>
                </>
            ) }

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
}