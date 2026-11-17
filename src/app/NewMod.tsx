import { ApiSchema, DatabaseSchema } from "@/schema";
import { useNavigate } from "react-router-dom";
import { FormField, useFormData } from "./component/forms";
import { useLocalStorageJson } from "./hook/localStorage";
import { API } from "./api";
import { ApiError } from "@/errors";

export function NewMod() {
    const navigate = useNavigate();
    const [ session, setSession ] = useLocalStorageJson("session", ApiSchema.UnencryptedSession);

    const form = useFormData({
        name: "",
        description: ""
    });
    
    return (
        <div className="modal" style={{ margin: "0.5rem", padding: "0.5rem" }}>
            <h2>Create a new mod</h2>

            <form
                onSubmit={async (event) => {
                    event.preventDefault();

                    const response = await API.post("/api/mod/create", {
                        authorization: session?.token,
                        data: form.toJson()
                    })

                    if(response.error) {
                        const { type, error } = response.error;
                        
                        if(type === ApiError.VALIDATION) {
                            const fieldName = error.path.join(".");
                            const field = form.getField(fieldName);
    
                            if(field != null) {
                                field.setError(error.message ?? "Error");
                                return;
                            }
                        }
                    } else {
                        const mod = DatabaseSchema.Mod.parse(response.content);

                        console.log(mod);
                        navigate("/mod/" + mod.mod_id);
                    }
                }}
            >
                <FormField type="text" displayName="Name" field={form.fields.name} required />
                <FormField type="textarea" displayName="Description" field={form.fields.description} />
                <input type="submit" value="Create mod" />
            </form>
        </div>
    )
}