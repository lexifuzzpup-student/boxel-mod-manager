import type { DatabaseSchema } from "@/schema";
import { Link } from "react-router-dom";

export function Home({ user }: { user: DatabaseSchema.User | null }) {
    return (
        <div className="modal" style={{ margin: "0.5rem", padding: "0.5rem" }}>
            <p>Home page</p>

            <p>
                { user && <Link to="/new-mod">Create a new mod</Link> }
            </p>
        </div>
    )
}