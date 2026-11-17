import { ApiSchema, DatabaseSchema } from "@/schema";
import { useNavigate, useParams } from "react-router-dom";
import { useNetworkJsonResource } from "./hook/networkResource";

export function ModDashboard({ session, user }: { session: ApiSchema.UnencryptedSession | null, user: DatabaseSchema.User | null }) {
    const navigate = useNavigate();
    const { modId } = useParams();

    const mod = useNetworkJsonResource({
        url: "/api/mod/" + (modId ?? ""),
        schema: ApiSchema.Mod
    });
    
    return (
        <div className="modal" style={{ margin: "0.5rem", padding: "0.5rem" }}>
            {mod.result && <>
                <h2>{mod.result.name}</h2>
                <p>by {mod.result.author.username}{mod.result.author_id === user?.user_id ? <> (you!)</> : <></>}</p>
                
                <p>{mod.result.description}</p>
            </>}
        </div>
    )
}