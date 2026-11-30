import { ApiError } from "@/errors";
import { ApiSchema } from "@/schema";
import { useNavigate } from "react-router-dom";
import { API } from "./api";
import { FormField, useFormData } from "./component/forms";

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

                const response = await API.post("/api/register", { data });


                if(response.error) {
                    const { type, error } = response.error;

                    if(type === ApiError.VALIDATION) {
                        const fieldName = error.path.join(".");
                        const field = form.getField(fieldName);

                        if(field != null) {
                            field.setError(error.message ?? "Error");
                            return;
                        }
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