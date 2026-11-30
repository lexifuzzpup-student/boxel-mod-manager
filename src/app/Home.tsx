import type { ApiSchema, DatabaseSchema } from "@/schema";
import { Link } from "react-router-dom";

export function Home({ session, user }: { session?: ApiSchema.UnencryptedSession, user?: DatabaseSchema.User }) {
    return (
        <div className="modal" style={{ margin: "0.5rem", padding: "0.5rem" }}>
            <p>Home page</p>

            <p>
                { user && <Link to="/new-mod">Create a new mod</Link> }
            </p>
        </div>
    )
}