import { ApiSchema, DatabaseSchema } from "@/schema";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import TimeAgo from "react-timeago";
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
    const [ downloads, setDownloads ] = useState(0);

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
        setUpvotes(mod.result.upvotes ?? 0),
        setDownloads(mod.result.downloads ?? 0)
    ), [ mod.result ]);

    useEffect(() => upvoteResource.result && (
        setUpvotes(upvoteResource.result.count)
    ), [ upvoteResource.result ]);

    const [ versionTableNonce, setVersionTableNonce ] = useState(0);
    const clickDownloadVersion = useCallback((version: ApiSchema.ModVersion) => {
        version.downloads++;
        setDownloads(downloads => downloads + 1);
        setVersionTableNonce(nonce => nonce + 1);
    }, []);

    const stopEditing = useCallback(() => {
        setModName(mod.result?.name ?? "");
        setModDescription(mod.result?.description ?? "");
        setEditing(false);
    }, [ mod.result ]);

    useEffect(() => {
        if(!isAuthor) stopEditing();
    }, [ isAuthor ]);
    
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
            <p>by <Link to={"/user/" + mod.result.author?.user_id}>{mod.result.author?.username}</Link></p>
            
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
                <span>Last updated: { mod.result.last_updated ? <TimeAgo date={mod.result.last_updated} /> : <i>Never</i> }</span> <br />
                <span>Downloads: {downloads}</span> <br />
                <span>Upvotes: {upvotes}</span>
                { session && <>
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
                </>}
            </p>            

            { isAuthor && (
                editing ? <>
                    <button onClick={() => stopEditing()}>Cancel</button>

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
                    <button onClick={() => setEditing(true)}>Edit</button>
                </>
            ) }

            <h2>Versions</h2>
            <table style={{ width: "100%" }} key={versionTableNonce}>
                <thead style={{ textAlign: "left" }}>
                    <tr>
                        <th>Version</th>
                        <th style={{ width: "8rem" }}>Downloads</th>
                        <th style={{ width: "4rem" }}>Action</th>
                    </tr>
                </thead>
                <tbody>
                    { mod.result.versions.map(version => (
                        <tr key={version.version}>
                            <td>{version.version}</td>
                            <td>{version.downloads}</td>
                            
                            <td style={{ display: "flex", flexDirection: "row", gap: "0.5rem" }}>
                                <a
                                    href={"/api/mod/" + mod.result?.mod_id + "/version/" + encodeURIComponent(version.version) + "/download"}
                                    target="_blank"
                                    onClick={() => clickDownloadVersion(version)}
                                    onAuxClick={() => clickDownloadVersion(version) }
                                >Download</a>
                                { isAuthor && <Link to={"/mod/" + modId + "/version/" + encodeURIComponent(version.version)}>Edit</Link> }
                            </td>
                        </tr>
                    )) }
                </tbody>
            </table>

            {
                mod.result.versions.length === 0 && <p style={{ textAlign: "center" }}>
                    <i>No versions found</i>
                </p>
            }

            {isAuthor && <>
                <Link to={"/mod/" + modId + "/upload-version"}>Add version</Link>
            </>}
        </>}
    </div>
}