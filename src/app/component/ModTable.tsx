import type { ApiSchema } from "@/schema";
import { Link } from "react-router-dom";
import TimeAgo from "react-timeago";

export function ModTable({ mods }: { mods: ApiSchema.Mods }) {
    return <>
        <table style={{ width: "100%" }}>
            <thead>
                <tr style={{ textAlign: "left" }}>
                    <th style={{ width: "10rem" }}>Uploader</th>
                    <th>Name</th>
                    <th style={{ width: "7rem" }}>Downloads</th>
                    <th style={{ width: "5rem" }}>Upvotes</th>
                    <th style={{ width: "5rem" }}>Versions</th>
                    <th style={{ width: "8rem" }}>Last Updated</th>
                </tr>
            </thead>
            {
                mods.mods.length > 0 && <tbody>
                    { mods.mods.map(mod => (
                        <tr key={mod.mod_id}>
                            <td><Link to={"/user/" + mod.author_id}>{mod.author_name}</Link></td>
                            <td><Link to={"/mod/" + mod.mod_id}>{mod.mod_name}</Link></td>
                            <td>{mod.downloads}</td>
                            <td>{mod.upvotes}</td>
                            <td>{mod.version_count}</td>
                            <td>{mod.last_updated ? <TimeAgo date={mod.last_updated} /> : <i>Never</i>}</td>
                        </tr>
                    )) }
                </tbody>
            }        
        </table>
        {
            mods.mods.length === 0 && <p style={{ textAlign: "center" }}>
                <i>No mods found matching the query</i>
            </p>
        }
    </>
}