import { ApiError } from "@/errors";
import { ApiSchema, DatabaseSchema } from "@/schema";
import { useEffect } from "react";
import { FormField, useFormData } from "react-lean-forms";
import { useNavigate, useParams } from "react-router-dom";
import { NetworkResource, useNetworkJsonResource } from "react-zod-networking";

export function ModVersionUpload({ session, user }: { session?: ApiSchema.UnencryptedSession, user?: DatabaseSchema.User }) {
    const navigate = useNavigate();
    const { modId } = useParams();

    const mod = useNetworkJsonResource({
        url: "/api/mod/" + (modId ?? ""),
        schema: ApiSchema.Mod
    });

    const form = useFormData({
        version: "",
        file_url: ""
    });

    useEffect(() => {
        if(!session) navigate("/");
    }, [ session ]);
    
    return <div className="page">
        {mod.result && <>
            <h2>Upload version for {mod.result.name}</h2>

            <form
                onSubmit={async event => {
                    event.preventDefault();

                    const response = await NetworkResource.post("/api/mod/" + modId + "/version/" + form.fields.version.value, {
                        authorization: session?.token,
                        data: {
                            file_url: form.fields.file_url.value
                        }
                    });

                    if(response.error) {
                        const { type, error } = response.error;

                        if(type === ApiError.VALIDATION) {
                            form.getField(error.path[0])?.setError(error.message ?? "Error");
                        }
                    } else {
                        navigate("/mod/" + modId);
                    }
                }}
            >
                <FormField field={form.fields.version} displayName="Version" placeholder="1.0.0" type="text" required />
                <FormField field={form.fields.file_url} displayName="File URL" placeholder="https://example.com" type="url" required />
                <input type="submit" value="Create Version" />
            </form>
        </>}
    </div>
}