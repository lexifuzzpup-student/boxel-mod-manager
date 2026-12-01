import { ApiError } from "@/errors";
import { ApiSchema, DatabaseSchema } from "@/schema";
import { useEffect } from "react";
import { FormField, useFormData } from "react-lean-forms";
import { useNavigate } from "react-router-dom";
import { NetworkResource } from "react-zod-networking";

export function NewMod({ session, user }: { session?: ApiSchema.UnencryptedSession, user?: DatabaseSchema.User }) {
    const navigate = useNavigate();

    const form = useFormData({
        name: "",
        description: ""
    });
    
    useEffect(() => {
        if(!session) navigate("/");
    }, [ session ]);
    
    return <div className="page">
        <h2>Create a new mod</h2>

        <form
            onSubmit={async (event) => {
                event.preventDefault();

                const response = await NetworkResource.post("/api/mod/create", {
                    authorization: session?.token,
                    data: form.toJson()
                })

                if(response.error) {
                    const { type, error } = response.error;
                    
                    if(type === ApiError.VALIDATION) {
                        form.getField(error.path[0])?.setError(error.message ?? "Error");
                    }
                } else {
                    const mod = DatabaseSchema.Mod.parse(response.content);

                    console.log(mod);
                    navigate("/mod/" + mod.mod_id);
                }
            }}
        >
            <FormField type="text" displayName="Name" placeholder="Cool Mod" field={form.fields.name} required />
            <FormField type="textarea" displayName="Description" placeholder="Adds cool things to the game" field={form.fields.description} />
            <input type="submit" value="Create mod" />
        </form>
    </div>
}