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
        file: ""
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

                    const formData = new FormData(event.target, event.submitter);

                    const response = await NetworkResource.post("/api/mod/" + modId + "/version/" + form.fields.version.value, {
                        authorization: session?.token,
                        data: formData
                    });

                    if(response.error) {
                        const { type, error } = response.error;

                        if(type === ApiError.VALIDATION) {
                            form.getField(error.path[0])?.setError(error.message ?? "Error");
                        } else if(type === ApiError.VERSION_ALREADY_EXISTS) {
                            form.fields.version.setError("Version already exists");
                        }
                    } else {
                        navigate("/mod/" + modId);
                    }
                }}
            >
                <FormField field={form.fields.version} displayName="Version" placeholder="1.0.0" type="text" required />
                <div className={"form-field" + (form.fields.file.error ? " error" : "")}>
                    <label>Mod Archive File (.zip)</label>
                    <input type="file" name="file" accept=".zip" required/>
                    <span className="error">{form.fields.file.error}</span>
                </div>
                <input type="submit" value="Create Version" />
            </form>
        </>}
    </div>
}