import { ApiError } from "@/errors";
import { ApiSchema } from "@/schema";
import { FormField, useFormData } from "react-lean-forms";
import { useNavigate } from "react-router-dom";
import { NetworkResource } from "react-zod-networking";

export function Register({ onSessionCreated }: { onSessionCreated: (session: ApiSchema.UnencryptedSession) => void }) {
    const navigate = useNavigate();

    const form = useFormData({
        username: "",
        email: "",
        password: "",
        passwordConfirm: ""
    });

    return <>
        <form
            onSubmit={async e => {
                e.preventDefault();
                form.clearErrors();
                const data = form.toJson();

                const response = await NetworkResource.post("/api/register", { data });


                if(response.error) {
                    const { type, error } = response.error;

                    if(type === ApiError.VALIDATION) {
                        form.getField(error.path[0])?.setError(error.message ?? "Error");
                    } else if(type === ApiError.USERNAME_TAKEN) {
                        form.fields.username.setError("Username taken");
                        return;
                    } else if(type === ApiError.EMAIL_TAKEN) {
                        form.fields.email.setError("Email taken");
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
            <h1>Register a new account</h1>
            <FormField type="text" displayName="Username" field={form.fields.username} required />
            <FormField type="text" displayName="Email" field={form.fields.email} />
            <FormField type="text" displayName="Password" field={form.fields.password} required />
            <FormField type="text" displayName="Confirm Password" field={form.fields.passwordConfirm} required />
            <input type="submit" value="Register" />
        </form>
    </>
}