import { ApiError } from "@/errors";
import { ApiSchema } from "@/schema";
import { Link, useNavigate } from "react-router-dom";
import { FormField, FormSubmit, useFormData } from "react-lean-forms";
import { NetworkResource } from "react-zod-networking";

export function Login({ onSessionCreated }: { onSessionCreated: (session: ApiSchema.UnencryptedSession) => void }) {
    const navigate = useNavigate();

    const form = useFormData({
        username: "",
        password: ""
    });

    return <div className="page">
        <form
            onSubmit={async e => {
                e.preventDefault();
                form.clearErrors();
                const data = form.toJson();

                const response = await NetworkResource.post("/api/login", { data });


                if(response.error) {
                    const { type, error } = response.error;

                    if(type === ApiError.VALIDATION) {
                        form.getField(error.path[0])?.setError(error.message ?? "Error");
                    } else if(type === ApiError.USER_NOT_FOUND) {
                        form.fields.username.setError("Cannot find username or email");
                        return;
                    } else if(type === ApiError.NO_PASSWORD_SET) {
                        form.fields.password.setError("Account does not have a password set");
                        return;
                    } else if(type === ApiError.INCORRECT_PASSWORD) {
                        form.fields.password.setError("Incorrect password");
                        return;
                    }

                    console.error(response);
                } else {
                    const session = ApiSchema.UnencryptedSession.parse(response.content);
                    
                    onSessionCreated(session);
                    navigate("/");
                }
            }}
        >
            <h1>Log into an existing account</h1>
            <FormField type="text" displayName="Username or Email" field={form.fields.username} required />
            <FormField type="text" displayName="Password" field={form.fields.password} required />
            <FormSubmit text="Login" />
            <div>Don't have an account? <Link to="/register">Register</Link></div>
        </form>
    </div>
}