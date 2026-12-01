import { Link, Route, Routes, useNavigate } from "react-router-dom"
import { Home } from "./Home"
import { Register } from "./Register"
import { Login } from "./Login"
import { useLocalStorageJson } from "react-zod-localstorage"
import { ApiSchema, DatabaseSchema } from "@/schema"
import { useNetworkJsonResource } from "react-zod-networking"
import { NewMod } from "./NewMod"
import { ModDashboard } from "./ModDashboard"
import { ModVersionUpload } from "./ModVersionUpload"
import { EditModVersion } from "./EditModVersion"
import { UserDashboard } from "./UserDashboard"

export function App() {
    const [ session, setSession ] = useLocalStorageJson("session", ApiSchema.UnencryptedSession);
    const user = useNetworkJsonResource({ url: "/api/user/me", schema: DatabaseSchema.User, authorization: session?.token });

    return <>
        <nav>
            <Link to="/">Home</Link>
            <div className="spacer"></div>
            { user.result
                ? <span>
                    Logged in as <Link to={"/user/" + user.result.user_id}>{user.result.username}</Link>.
                    {" "}
                    <button onClick={() => setSession(undefined)}>Log out</button>
                  </span>
                : <span>Not logged in. <Link to="/login">Login</Link></span>
            }
        </nav>
        <Routes>
            <Route path="/" element={<Home session={session} user={user.result} />} />
            <Route path="/register" element={<Register onSessionCreated={session => setSession(session)} />} />
            <Route path="/login" element={<Login onSessionCreated={session => setSession(session)} />} />
            <Route path="/new-mod" element={<NewMod session={session} user={user.result} />} />
            <Route path="/mod/:modId" element={<ModDashboard session={session} user={user.result} />} />
            <Route path="/mod/:modId/upload-version" element={<ModVersionUpload session={session} user={user.result} />} />
            <Route path="/mod/:modId/version/:versionId" element={<EditModVersion session={session} user={user.result} />} />
            <Route path="/user/:userId" element={<UserDashboard session={session} user={user.result} />} />
        </Routes>
    </>
}