import { ApiSchema, DatabaseSchema } from "@/schema";
import { useNavigate, useParams } from "react-router-dom";
import { useNetworkJsonResource } from "react-zod-networking";
import { ModTable } from "./component/ModTable";

export function UserDashboard({ session, user }: { session?: ApiSchema.UnencryptedSession, user?: DatabaseSchema.User }) {
    const navigate = useNavigate();
    const { userId } = useParams();

    const viewingUser = useNetworkJsonResource({
        url: "/api/user/" + userId,
        schema: ApiSchema.User
    })

    const userMods = useNetworkJsonResource({
        url: "/api/mods",
        query: {
            author: viewingUser.result?.user_id
        },
        autoFetch: viewingUser.result != null
    })

    if(!viewingUser.result) return <></>;

    const isOwnPage = user && user.user_id === viewingUser.result.user_id;
    
    return <div className="page">
        { isOwnPage
            ? <>
                <h1>Your user page ({viewingUser.result.username})</h1>
                <h2>My Mods</h2>
            </>
            : <>
                <h1>User page for {viewingUser.result.username}</h1>
                <h2>Uploaded Mods</h2>
            </>
        }
        { userMods.result && <ModTable mods={userMods.result} /> }
    </div>
}