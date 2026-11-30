import { ApiError } from "@/errors";
import { ApiSchema, DatabaseSchema } from "@/schema";
import { useEffect } from "react";
import { FormField, useFormData } from "react-lean-forms";
import { useNavigate, useParams } from "react-router-dom";
import { NetworkResource, useNetworkJsonResource } from "react-zod-networking";

export function EditModVersion({ session, user }: { session?: ApiSchema.UnencryptedSession, user?: DatabaseSchema.User }) {
    const navigate = useNavigate();
    const { modId, versionId } = useParams();

    const mod = useNetworkJsonResource({
        url: "/api/mod/" + modId,
        schema: ApiSchema.Mod
    });
    const version = useNetworkJsonResource({
        url: "/api/mod/" + modId + "/version/" + encodeURIComponent(versionId ?? ""),
        schema: ApiSchema.ModVersion
    });

    const form = useFormData({
        file_url: ""
    });

    useEffect(() => {
        if(version.result) {
            form.fields.file_url.setValue(version.result.file_url);
        }
    }, [ version.result ]);

    if(!version.result) return <></>;
    
    return (
        <div className="modal" style={{ margin: "0.5rem", padding: "0.5rem" }}>
            {mod.result && version.result && <>
                <h2>Edit Version {version.result.version} for {mod.result.name}</h2>

                <form
                    onSubmit={async event => {
                        event.preventDefault();

                        const response = await NetworkResource.patch("/api/mod/" + modId + "/version/" + encodeURIComponent(version.result!.version), {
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
                    <FormField field={form.fields.file_url} displayName="File URL" type="url" required />
                    <input type="submit" value="Update" />
                </form>
            </>}
        </div>
    )
}